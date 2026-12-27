import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { AlertTriangle, Home } from 'lucide-react';
import { FunnelView } from '../components/funnel/FunnelView';
import { DEMO_FUNNEL } from '../data/demoFunnels';
import type { Funnel, Order, PartialOrderDraft } from '../types/funnel';
import {
  flushAbandonedCartBeacon,
  getOrCreateSessionId,
  saveAbandonedCart,
} from '../utils/abandonedCart';
import { getLastOrderForSlug } from '../utils/orderSync';
import { initMetaPixel, toIsoCurrency, trackGoogleEvent, trackPixelEvent } from '../utils/pixel';
import { decodeFunnelFromQuery, getFunnelBySlug } from '../utils/storage';

export function PublicFunnelPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const [searchParams, setSearchParams] = useSearchParams();

  const funnel: Funnel | null = useMemo(() => {
    const local = getFunnelBySlug(slug);
    if (local) return local;

    const cfg = searchParams.get('cfg');
    if (cfg) {
      const decoded = decodeFunnelFromQuery(cfg);
      if (decoded) return decoded;
    }

    if (DEMO_FUNNEL.slug === slug) {
      return DEMO_FUNNEL;
    }

    return null;
  }, [slug, searchParams]);

  const sessionId = useMemo(
    () => (funnel ? getOrCreateSessionId(funnel.id) : ''),
    [funnel]
  );

  const initialOrder = useMemo<Order | null>(() => {
    if (!funnel) return null;
    const thankYouId = searchParams.get('thankyou');
    if (!thankYouId) return null;
    const last = getLastOrderForSlug(funnel.slug);
    return last && last.id === thankYouId ? last : null;
  }, [funnel, searchParams]);

  const latestDraftRef = useRef<PartialOrderDraft | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const [completed, setCompleted] = useState(Boolean(initialOrder));

  useEffect(() => {
    if (!funnel) return;
    document.title =
      funnel.slug === 'arencia-vita-c'
        ? 'سيروم ارينسيا فيتامين سي بوستر شوت الأصلي في ليبيا | Arencia Vitamin C Booster Shot — 189 د.ل'
        : `${funnel.productName} — Skin Care`;
    initMetaPixel(funnel.metaPixelId);
    const priceValue = Number(funnel.bundles?.price1 ?? funnel.price) || 0;
    const itemId = funnel.nawrisSku || funnel.slug;
    trackPixelEvent(funnel.metaPixelId, 'ViewContent', {
      content_name: funnel.productName,
      content_ids: [itemId],
      content_type: 'product',
      value: priceValue,
      currency: toIsoCurrency(funnel.currency),
    });
    trackGoogleEvent('view_item', {
      value: priceValue,
      currency: funnel.currency,
      itemId,
      itemName: funnel.productName,
    });
  }, [funnel]);

  // Flush abandoned cart if user leaves or minimizes FB in-app browser
  useEffect(() => {
    if (!funnel || completed) return;

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden' && latestDraftRef.current) {
        flushAbandonedCartBeacon(funnel, sessionId, latestDraftRef.current);
      }
    };

    const handlePageHide = () => {
      if (latestDraftRef.current) {
        flushAbandonedCartBeacon(funnel, sessionId, latestDraftRef.current);
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handlePageHide);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handlePageHide);
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, [funnel, sessionId, completed]);

  const handleDraftChange = (draft: PartialOrderDraft) => {
    if (!funnel || completed) return;
    latestDraftRef.current = draft;
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = window.setTimeout(() => {
      saveAbandonedCart(funnel, sessionId, draft);
    }, 650);
  };

  const handleOrderCompleted = (order: Order) => {
    setCompleted(true);
    latestDraftRef.current = null;
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
    }
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('thankyou', order.id);
    setSearchParams(nextParams, { replace: true });
  };

  if (!funnel) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4" dir="rtl">
        <div className="max-w-md w-full rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-lg">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
            <AlertTriangle className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-xl font-black text-slate-900">
            عذراً، هذا الفانيل غير موجود
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            تأكد من صحة الرابط أو عد إلى المتجر لتصفح جميع المنتجات.
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-extrabold text-white hover:bg-teal-800"
          >
            <Home className="h-4 w-4" />
            <span>العودة للمتجر</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <FunnelView
      funnel={funnel}
      sessionId={sessionId}
      initialOrder={initialOrder}
      onDraftChange={handleDraftChange}
      onOrderCompleted={handleOrderCompleted}
    />
  );
}

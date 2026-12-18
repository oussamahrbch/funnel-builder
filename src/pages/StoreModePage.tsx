import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ExternalLink,
  ShoppingBag,
  Sparkles,
  Store,
  Truck,
  X,
} from 'lucide-react';
import { AdminLayout } from '../components/AdminLayout';
import { OrderForm } from '../components/funnel/OrderForm';
import { ThankYouView } from '../components/funnel/ThankYouView';
import { FALLBACK_PRODUCT_SVG } from '../data/demoFunnels';
import type { Funnel, Order, PartialOrderDraft } from '../types/funnel';
import { getOrCreateSessionId, saveAbandonedCart } from '../utils/abandonedCart';
import {
  calcDiscountPercent,
  formatPrice,
  getPublicFunnelPath,
} from '../utils/format';
import { initMetaPixel, trackPixelEvent } from '../utils/pixel';
import { getFunnels } from '../utils/storage';

export function StoreModePage() {
  const [funnels, setFunnels] = useState<Funnel[]>([]);
  const [checkoutFunnel, setCheckoutFunnel] = useState<Funnel | null>(null);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);
  const [completedFunnel, setCompletedFunnel] = useState<Funnel | null>(null);

  useEffect(() => {
    setFunnels(getFunnels().filter((f) => f.status === 'active'));
  }, []);

  const openQuickCheckout = (funnel: Funnel) => {
    setCompletedOrder(null);
    setCompletedFunnel(null);
    setCheckoutFunnel(funnel);
    initMetaPixel(funnel.metaPixelId);
    trackPixelEvent(funnel.metaPixelId, 'ViewContent', {
      content_name: funnel.productName,
      value: funnel.price,
      currency: funnel.currency,
    });
  };

  const handleDraftChange = (funnel: Funnel, sessionId: string, draft: PartialOrderDraft) => {
    saveAbandonedCart(funnel, sessionId, draft);
  };

  if (completedOrder && completedFunnel) {
    return (
      <ThankYouView
        funnel={completedFunnel}
        order={completedOrder}
        onBackToFunnel={() => {
          setCompletedOrder(null);
          setCompletedFunnel(null);
        }}
      />
    );
  }

  return (
    <AdminLayout
      headerRight={
        <Link
          to="/orders"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-extrabold text-slate-700 hover:bg-slate-50"
        >
          <ShoppingBag className="h-4 w-4 text-teal-700" />
          <span>الطلبات</span>
        </Link>
      }
    >
      <div className="mb-6 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500 to-teal-700 text-white shadow-md">
            <Store className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900">
              وضع المتجر — Store Mode
            </h1>
            <p className="text-xs sm:text-sm font-medium text-slate-600">
              اطلب أي منتج مباشرة مع إرسال فوري إلى كلٍّ من الطلبات (`/orders`) و Arencia ERP (Sheet / NN / Nawris).
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs font-extrabold text-emerald-800 w-fit">
          <Truck className="h-4 w-4" />
          <span>مربوط تلقائياً بـ Arencia ERP</span>
        </span>
      </div>

      {funnels.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-white p-12 text-center">
          <Store className="mx-auto h-10 w-10 text-slate-400" />
          <h2 className="mt-3 text-lg font-extrabold text-slate-900">
            لا توجد منتجات نشطة حالياً
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            أنشئ فانيل جديد أو فعّل أحد الفانيلز لعرضه في المتجر.
          </p>
          <Link
            to="/builder"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-extrabold text-white hover:bg-teal-800"
          >
            <span>+ إنشاء فانيل جديد</span>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {funnels.map((funnel) => {
            const cover = funnel.productPhotos[0] || FALLBACK_PRODUCT_SVG;
            const discount = calcDiscountPercent(funnel.price, funnel.oldPrice);
            return (
              <div
                key={funnel.id}
                className="flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs transition hover:shadow-lg"
              >
                <div>
                  <div className="relative h-52 w-full bg-slate-100 overflow-hidden">
                    <img
                      src={cover}
                      alt={funnel.productName}
                      onError={(e) => {
                        e.currentTarget.src = FALLBACK_PRODUCT_SVG;
                      }}
                      className="h-full w-full object-cover"
                    />
                    {discount > 0 && (
                      <span
                        className="absolute top-3 right-3 rounded-full px-3 py-1 text-xs font-extrabold text-white shadow-md"
                        style={{ backgroundColor: funnel.primaryColor }}
                      >
                        خصم {discount}%
                      </span>
                    )}
                    {funnel.orderBump.enabled && (
                      <span
                        className="absolute top-3 left-3 rounded-full px-2.5 py-1 text-[11px] font-extrabold text-white shadow-md"
                        style={{ backgroundColor: funnel.secondaryColor }}
                      >
                        + عرض إضافي
                      </span>
                    )}
                  </div>

                  <div className="p-4 space-y-2">
                    <div className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
                      <Sparkles className="h-3 w-3" style={{ color: funnel.primaryColor }} />
                      <span>{funnel.name}</span>
                    </div>

                    <h2 className="text-base font-black text-slate-900 leading-snug">
                      {funnel.productName}
                    </h2>
                    <p className="text-xs font-medium text-slate-500 line-clamp-2">
                      {funnel.headline}
                    </p>

                    <div className="flex items-baseline gap-2 pt-1">
                      <span
                        className="text-2xl font-black"
                        style={{ color: funnel.primaryColor }}
                      >
                        {formatPrice(funnel.price, funnel.currency)}
                      </span>
                      {funnel.oldPrice > funnel.price && (
                        <span className="text-sm font-bold text-slate-400 line-through">
                          {formatPrice(funnel.oldPrice, funnel.currency)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="border-t border-slate-100 bg-slate-50/70 p-4 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => openQuickCheckout(funnel)}
                    className="w-full rounded-xl py-2.5 px-4 text-sm font-black text-white shadow-md transition hover:opacity-95"
                    style={{ backgroundColor: funnel.primaryColor }}
                  >
                    اطلب الآن (طلب سريع)
                  </button>
                  <Link
                    to={getPublicFunnelPath(funnel.slug)}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2 px-3 text-xs font-bold text-slate-700 hover:bg-slate-100"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>صفحة المنتج الكاملة</span>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Quick Store Checkout Modal */}
      {checkoutFunnel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-3xl bg-white shadow-2xl border border-slate-200 animate-fade-in-up">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white/95 px-5 py-3.5 backdrop-blur-xs">
              <div>
                <div className="text-[11px] font-bold text-slate-500">
                  {checkoutFunnel.name} • Store Mode
                </div>
                <div className="text-sm font-black text-slate-900">
                  {checkoutFunnel.productName}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutFunnel(null)}
                className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-100"
                aria-label="إغلاق"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-4 sm:p-5">
              <OrderForm
                funnel={checkoutFunnel}
                instanceId="top"
                sessionId={getOrCreateSessionId(checkoutFunnel.id)}
                orderMode="store"
                onDraftChange={(draft) =>
                  handleDraftChange(
                    checkoutFunnel,
                    getOrCreateSessionId(checkoutFunnel.id),
                    draft
                  )
                }
                onOrderSubmitted={(order) => {
                  setCompletedFunnel(checkoutFunnel);
                  setCompletedOrder(order);
                  setCheckoutFunnel(null);
                }}
              />
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ExternalLink,
  ShoppingCart,
  Sparkles,
  Store,
  Truck,
  X,
} from 'lucide-react';
import { OrderForm } from '../components/funnel/OrderForm';
import { ThankYouView } from '../components/funnel/ThankYouView';
import { useCart } from '../context/CartContext';
import {
  DEFAULT_PRIMARY_COLOR,
  FALLBACK_PRODUCT_SVG,
} from '../data/demoFunnels';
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
  const { itemsCount, addToCart, setCartOpen, refreshCartFunnels } = useCart();
  const [funnels, setFunnels] = useState<Funnel[]>([]);
  const [checkoutFunnel, setCheckoutFunnel] = useState<Funnel | null>(null);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);
  const [completedFunnel, setCompletedFunnel] = useState<Funnel | null>(null);

  useEffect(() => {
    document.title = 'متجر Skin Care الرسمي';
    refreshCartFunnels();
    setFunnels(getFunnels().filter((f) => f.status === 'active'));
  }, [refreshCartFunnels]);

  const openQuickCheckout = (funnel: Funnel) => {
    setCompletedOrder(null);
    setCompletedFunnel(null);
    setCheckoutFunnel(funnel);
    initMetaPixel(funnel.metaPixelId);
    trackPixelEvent(funnel.metaPixelId, 'ViewContent', {
      content_name: funnel.productName,
      value: funnel.bundles?.price1 ?? funnel.price,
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
    <div className="min-h-screen bg-[#FAF5EE] text-slate-900 flex flex-col">
      <header className="sticky top-0 z-40 border-b border-amber-900/10 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-xl text-sm font-black tracking-wide shadow-md transition group-hover:scale-105 border"
              style={{
                background: 'linear-gradient(145deg, #6E3E1D, #221107)',
                borderColor: 'rgba(201,162,39,0.65)',
                color: '#E5C76B',
              }}
            >
              SC
            </div>
            <div>
              <div className="text-lg font-black tracking-tight text-slate-900 leading-none">
                Skin Care
              </div>
              <div className="mt-1 text-[11px] font-medium text-slate-500 leading-none">
                متجر العناية بالبشرة
              </div>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-extrabold text-white">
              <Truck className="h-3.5 w-3.5" />
              <span>توصيل مجاني</span>
            </span>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-slate-800"
            >
              <ShoppingCart className="h-4 w-4 text-amber-400" />
              <span>السلة ({itemsCount})</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
      <div className="mb-6 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div
            className="flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-md"
            style={{ backgroundColor: DEFAULT_PRIMARY_COLOR }}
          >
            <Store className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900">
              متجر Skin Care الرسمي
            </h1>
            <p className="text-xs sm:text-sm font-medium text-slate-600">
              اختر منتجاتك المفضلة وأضفها للسلة أو اطلبها مباشرة مع توصيل مجاني 100% والدفع عند الاستلام.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-black text-white w-fit shadow-xs">
            <Truck className="h-4 w-4" />
            <span>توصيل مجاني لجميع المنتجات</span>
          </span>
          {itemsCount > 0 && (
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-amber-500 px-3.5 py-1.5 text-xs font-black text-white shadow-xs hover:bg-amber-600"
            >
              <ShoppingCart className="h-4 w-4" />
              <span>إتمام طلب السلة ({itemsCount})</span>
            </button>
          )}
        </div>
      </div>

      {funnels.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-white p-12 text-center">
          <Store className="mx-auto h-10 w-10 text-slate-400" />
          <h2 className="mt-3 text-lg font-extrabold text-slate-900">
            لا توجد منتجات نشطة حالياً
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            أضف منتجاً من كتالوج المنتجات ليظهر هنا في المتجر.
          </p>
          <Link
            to="/products"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-extrabold text-white hover:bg-teal-800"
          >
            <span>+ إضافة منتج</span>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {funnels.map((funnel, fIdx) => {
            const cover = funnel.productPhotos[0] || FALLBACK_PRODUCT_SVG;
            const displayPrice = Number(funnel.bundles?.price1 ?? funnel.price) || 0;
            const discount = calcDiscountPercent(displayPrice, funnel.oldPrice);
            const cardPrimary = funnel.primaryColor || DEFAULT_PRIMARY_COLOR;
            return (
              <div
                key={funnel.id}
                className="flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs transition hover:shadow-lg"
              >
                <div>
                  <Link to={getPublicFunnelPath(funnel.slug)} className="block group">
                    <div className="relative h-52 w-full bg-slate-100 overflow-hidden">
                      <img
                        src={cover}
                        alt={funnel.productName}
                        loading={fIdx < 2 ? 'eager' : 'lazy'}
                        decoding="async"
                        fetchPriority={fIdx === 0 ? 'high' : undefined}
                        onError={(e) => {
                          e.currentTarget.src = FALLBACK_PRODUCT_SVG;
                        }}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                      {discount > 0 && (
                        <span
                          className="absolute top-3 right-3 rounded-full px-3 py-1 text-xs font-extrabold text-white shadow-md"
                          style={{ backgroundColor: cardPrimary }}
                        >
                          خصم {discount}%
                        </span>
                      )}
                      <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-black text-white shadow-md">
                        <Truck className="h-3.5 w-3.5" />
                        <span>توصيل مجاني</span>
                      </span>
                    </div>
                  </Link>

                  <div className="p-4 space-y-2">
                    <div className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
                      <Sparkles className="h-3 w-3" style={{ color: cardPrimary }} />
                      <span>{funnel.name}</span>
                    </div>

                    <Link to={getPublicFunnelPath(funnel.slug)} className="block">
                      <h2 className="text-base font-black text-slate-900 leading-snug hover:underline">
                        {funnel.productName}
                      </h2>
                    </Link>
                    <p className="text-xs font-medium text-slate-500 line-clamp-2">
                      {funnel.headline}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex items-baseline gap-2">
                        <span
                          className="text-2xl font-black"
                          style={{ color: cardPrimary }}
                        >
                          {formatPrice(displayPrice, funnel.currency)}
                        </span>
                        {funnel.oldPrice > displayPrice && (
                          <span className="text-sm font-bold text-slate-400 line-through">
                            {formatPrice(funnel.oldPrice, funnel.currency)}
                          </span>
                        )}
                      </div>
                      <span className="rounded-lg bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-extrabold text-emerald-800">
                        توصيل مجاني
                      </span>
                    </div>
                  </div>
                </div>

                <div className="border-t border-slate-100 bg-slate-50/70 p-4 flex flex-col gap-2">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => openQuickCheckout(funnel)}
                      className="rounded-xl py-2.5 px-3 text-xs font-black text-white shadow-md transition hover:opacity-95"
                      style={{ backgroundColor: cardPrimary }}
                    >
                      اطلب الآن (سريع)
                    </button>
                    <button
                      type="button"
                      onClick={() => addToCart(funnel, 1, true)}
                      className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white py-2.5 px-3 text-xs font-extrabold text-slate-800 hover:bg-slate-100"
                    >
                      <ShoppingCart className="h-3.5 w-3.5" style={{ color: cardPrimary }} />
                      <span>أضف للسلة</span>
                    </button>
                  </div>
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
      </main>
      <footer className="border-t border-amber-900/10 bg-white/80 py-5 text-center text-xs font-semibold text-slate-500">
        © {new Date().getFullYear()} Skin Care — التوصيل مجاني والدفع عند الاستلام
      </footer>
    </div>
  );
}

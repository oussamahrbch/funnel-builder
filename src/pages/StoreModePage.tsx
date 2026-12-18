import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ExternalLink,
  Minus,
  Plus,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Store,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { AdminLayout } from '../components/AdminLayout';
import { OrderForm } from '../components/funnel/OrderForm';
import { ThankYouView } from '../components/funnel/ThankYouView';
import { useToast } from '../components/Toast';
import { resolveNawrisClientCode, resolveNawrisSku } from '../config/nawris';
import { FALLBACK_PRODUCT_SVG } from '../data/demoFunnels';
import {
  extractAreaCode,
  findNawrisCity,
  getNawrisAreasForCity,
  NAWRIS_CITIES,
} from '../data/nawrisLocations';
import type { Funnel, Order, PartialOrderDraft } from '../types/funnel';
import { getOrCreateSessionId, saveAbandonedCart } from '../utils/abandonedCart';
import {
  calcDiscountPercent,
  formatPrice,
  generateId,
  getPublicFunnelPath,
  isFacebookInAppBrowser,
} from '../utils/format';
import { normalizeNawrisPhone } from '../utils/nawrisValidator';
import { submitOrderTripleSave } from '../utils/orderSync';
import { initMetaPixel, trackPixelEvent } from '../utils/pixel';
import { getFunnels } from '../utils/storage';

interface CartItem {
  funnel: Funnel;
  quantity: number;
}

export function StoreModePage() {
  const { showToast } = useToast();
  const [funnels, setFunnels] = useState<Funnel[]>([]);
  const [checkoutFunnel, setCheckoutFunnel] = useState<Funnel | null>(null);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);
  const [completedFunnel, setCompletedFunnel] = useState<Funnel | null>(null);

  // Store Cart State (Free delivery = 0 always)
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [cName, setCName] = useState('');
  const [cPhone, setCPhone] = useState('');
  const [cCity, setCCity] = useState('');
  const [cCommune, setCCommune] = useState('');
  const [cStreet, setCStreet] = useState('');
  const [cNote, setCNote] = useState('');
  const [cErr, setCErr] = useState('');
  const [cSubmitting, setCSubmitting] = useState(false);

  useEffect(() => {
    setFunnels(getFunnels().filter((f) => f.status === 'active'));
  }, []);

  const cartAreas = useMemo(() => getNawrisAreasForCity(cCity), [cCity]);
  const cartItemsCount = useMemo(
    () => cart.reduce((s, item) => s + item.quantity, 0),
    [cart]
  );
  const cartTotal = useMemo(
    () =>
      cart.reduce(
        (s, item) => s + (Number(item.funnel.price) || 0) * item.quantity,
        0
      ),
    [cart]
  );
  const defaultCurrency = cart[0]?.funnel.currency || funnels[0]?.currency || 'درهم';

  const addToCart = (funnel: Funnel) => {
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.funnel.id === funnel.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + 1 };
        return copy;
      }
      return [...prev, { funnel, quantity: 1 }];
    });
    showToast(`تمت إضافة ${funnel.productName} للسلة (توصيل مجاني)`);
  };

  const updateCartQty = (funnelId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) =>
          i.funnel.id === funnelId ? { ...i, quantity: i.quantity + delta } : i
        )
        .filter((i) => i.quantity > 0)
    );
  };

  const handleCartCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setCErr('');
    if (!cart.length) return;
    if (cName.trim().length < 2) {
      setCErr('يرجى إدخال الاسم الكامل بشكل صحيح.');
      return;
    }
    const ph = normalizeNawrisPhone(cPhone);
    if (!ph.valid) {
      setCErr('رقم الهاتف غير صحيح');
      return;
    }
    const cityObj = findNawrisCity(cCity);
    if (!cityObj) {
      setCErr('يرجى اختيار المدينة من قائمة النورس.');
      return;
    }
    if (cartAreas.length > 0 && (!cCommune || !cartAreas.includes(cCommune))) {
      setCErr('يرجى اختيار المنطقة الإجبارية التابعة للمدينة.');
      return;
    }
    if (cStreet.trim().length < 3) {
      setCErr('يرجى إدخال العنوان التفصيلي الكامل.');
      return;
    }

    setCSubmitting(true);
    try {
      const wilayaCode = cCommune
        ? extractAreaCode(cityObj.name, cCommune)
        : cityObj.wilayaCode;
      const fullAddress = [cityObj.name, cCommune, cStreet.trim()]
        .filter(Boolean)
        .join(' - ');

      let lastSaved: Order | null = null;
      for (const item of cart) {
        const f = item.funnel;
        const unitPrice = Number(f.price) || 0;
        const itemTotal = unitPrice * item.quantity;
        const itemProductCost = (Number(f.productCost) || 0) * item.quantity;
        const storeDeliveryCost = Number(f.deliveryCost) || 0;
        const order: Order = {
          id: generateId('ORD').toUpperCase(),
          funnelId: f.id,
          funnelName: f.name || f.productName,
          funnelSlug: f.slug,
          productName: f.productName,
          customerName: cName.trim(),
          phone: ph.normalized,
          city: cityObj.name,
          address: fullAddress,
          streetAddress: cStreet.trim(),
          wilaya: cityObj.name,
          wilayaCode,
          commune: cCommune,
          clientCode: resolveNawrisClientCode(f),
          note: cNote.trim(),
          nawrisSku: (f.nawrisSku || '').trim() || resolveNawrisSku(f),
          quantity: item.quantity,
          unitPrice,
          orderBumpIncluded: false,
          orderBumpText: '',
          orderBumpPrice: 0,
          total: itemTotal,
          productCost: itemProductCost,
          deliveryCost: storeDeliveryCost,
          profit: itemTotal - itemProductCost - storeDeliveryCost,
          currency: f.currency,
          status: 'new',
          syncStatus: 'queued',
          sheetUrl: f.sheetUrl,
          createdAt: new Date().toISOString(),
          source: isFacebookInAppBrowser() ? 'facebook_inapp' : 'web',
          orderMode: 'store',
        };
        lastSaved = await submitOrderTripleSave(f, order, getOrCreateSessionId(f.id));
      }

      if (lastSaved) {
        setCompletedFunnel(cart[0].funnel);
        setCompletedOrder({
          ...lastSaved,
          productName:
            cart.length > 1
              ? cart.map((c) => `${c.funnel.productName} (×${c.quantity})`).join(' + ')
              : lastSaved.productName,
          quantity: cartItemsCount,
          total: cartTotal,
        });
        setCart([]);
        setCartOpen(false);
      }
    } finally {
      setCSubmitting(false);
    }
  };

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
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-extrabold text-white hover:bg-slate-800"
          >
            <ShoppingCart className="h-4 w-4 text-amber-400" />
            <span>السلة ({cartItemsCount})</span>
          </button>
          <Link
            to="/orders"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-extrabold text-slate-700 hover:bg-slate-50"
          >
            <ShoppingBag className="h-4 w-4 text-teal-700" />
            <span>الطلبات</span>
          </Link>
        </div>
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
              اطلب أي منتج مباشرة مع توصيل مجاني 100% للعميل وإرسال فوري جاهز للنورس وArencia ERP.
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-black text-white w-fit shadow-xs">
          <Truck className="h-4 w-4" />
          <span>توصيل مجاني لجميع المنتجات</span>
        </span>
      </div>

      {funnels.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-white p-12 text-center">
          <Store className="mx-auto h-10 w-10 text-slate-400" />
          <h2 className="mt-3 text-lg font-extrabold text-slate-900">
            لا توجد منتجات نشطة حالياً
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            أضف منتجاً مربوطاً بكود Nawris SKU ليظهر هنا في المتجر.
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
                    <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-black text-white shadow-md">
                      <Truck className="h-3.5 w-3.5" />
                      <span>توصيل مجاني</span>
                    </span>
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

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex items-baseline gap-2">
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
                      style={{ backgroundColor: funnel.primaryColor }}
                    >
                      اطلب الآن (سريع)
                    </button>
                    <button
                      type="button"
                      onClick={() => addToCart(funnel)}
                      className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white py-2.5 px-3 text-xs font-extrabold text-slate-800 hover:bg-slate-100"
                    >
                      <ShoppingCart className="h-3.5 w-3.5 text-teal-700" />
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

      {/* Store Cart Modal (Free delivery = 0) */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-3xl bg-white shadow-2xl border border-slate-200 animate-fade-in-up">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
              <div className="flex items-center gap-2">
                <ShoppingCart className="h-5 w-5 text-teal-700" />
                <h2 className="text-base font-black text-slate-900">
                  سلة المتجر ({cartItemsCount})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-100"
                aria-label="إغلاق"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {cart.length === 0 ? (
                <div className="py-8 text-center text-sm font-bold text-slate-500">
                  السلة فارغة — أضف منتجات من المتجر للطلب بتوصيل مجاني.
                </div>
              ) : (
                <>
                  <div className="space-y-2.5">
                    {cart.map((item) => (
                      <div
                        key={item.funnel.id}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3"
                      >
                        <div>
                          <div className="text-sm font-extrabold text-slate-900">
                            {item.funnel.productName}
                          </div>
                          <div className="text-xs font-bold text-teal-800">
                            {formatPrice(item.funnel.price, item.funnel.currency)} × {item.quantity}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.funnel.id, -1)}
                            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-6 text-center text-xs font-black">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.funnel.id, 1)}
                            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.funnel.id, -item.quantity)}
                            className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 space-y-1.5 text-xs">
                    <div className="flex justify-between font-bold text-emerald-800">
                      <span>التوصيل</span>
                      <span>توصيل مجاني (0 {defaultCurrency})</span>
                    </div>
                    <div className="flex justify-between text-base font-black text-slate-900 border-t border-emerald-200 pt-2">
                      <span>المجموع المطلوب من العميل</span>
                      <span className="text-teal-800">
                        {formatPrice(cartTotal, defaultCurrency)}
                      </span>
                    </div>
                  </div>

                  <form onSubmit={handleCartCheckout} className="space-y-2.5">
                    <input
                      type="text"
                      required
                      value={cName}
                      onChange={(e) => setCName(e.target.value)}
                      placeholder="الاسم الكامل *"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-bold outline-none focus:border-teal-700 focus:bg-white"
                    />
                    <input
                      type="tel"
                      dir="ltr"
                      required
                      value={cPhone}
                      onChange={(e) => setCPhone(e.target.value)}
                      placeholder="رقم الهاتف (09XXXXXXXX أو 05/06/07XXXXXXXX) *"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-right text-xs font-bold outline-none focus:border-teal-700 focus:bg-white"
                    />
                    <select
                      value={cCity}
                      onChange={(e) => {
                        setCCity(e.target.value);
                        setCCommune('');
                      }}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-bold outline-none focus:border-teal-700 focus:bg-white"
                    >
                      <option value="">اختر المدينة من قائمة النورس…</option>
                      {NAWRIS_CITIES.map((c) => (
                        <option key={c.name} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    {cartAreas.length > 0 && (
                      <select
                        value={cCommune}
                        onChange={(e) => setCCommune(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-bold outline-none focus:border-teal-700 focus:bg-white"
                      >
                        <option value="">اختر المنطقة الإجبارية…</option>
                        {cartAreas.map((a) => (
                          <option key={a} value={a}>
                            {a}
                          </option>
                        ))}
                      </select>
                    )}
                    <input
                      type="text"
                      required
                      value={cStreet}
                      onChange={(e) => setCStreet(e.target.value)}
                      placeholder="العنوان التفصيلي الكامل *"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-bold outline-none focus:border-teal-700 focus:bg-white"
                    />
                    <input
                      type="text"
                      value={cNote}
                      onChange={(e) => setCNote(e.target.value)}
                      placeholder="ملاحظات للمندوب (اختياري)"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium outline-none focus:border-teal-700 focus:bg-white"
                    />

                    {cErr && (
                      <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
                        {cErr}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={cSubmitting}
                      className="w-full rounded-xl bg-teal-700 py-3 text-sm font-black text-white hover:bg-teal-800 disabled:opacity-60"
                    >
                      {cSubmitting
                        ? 'جاري تأكيد الطلب…'
                        : `تأكيد الطلب — ${formatPrice(cartTotal, defaultCurrency)}`}
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}

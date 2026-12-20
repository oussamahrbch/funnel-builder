import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Minus,
  Plus,
  ShoppingCart,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { useToast } from '../components/Toast';
import { ThankYouView } from '../components/funnel/ThankYouView';
import { resolveNawrisClientCode, resolveNawrisSku } from '../config/nawris';
import { DEFAULT_PRIMARY_COLOR, FALLBACK_PRODUCT_SVG } from '../data/demoFunnels';
import {
  extractAreaCode,
  findNawrisCity,
  getNawrisAreasForCity,
  NAWRIS_CITIES,
} from '../data/nawrisLocations';
import type { Funnel, Order } from '../types/funnel';
import { getOrCreateSessionId } from '../utils/abandonedCart';
import { formatPrice, generateId, isFacebookInAppBrowser } from '../utils/format';
import { normalizeNawrisPhone } from '../utils/nawrisValidator';
import { submitOrderTripleSave } from '../utils/orderSync';
import { getFunnels, getOrders, safeGetItem, safeSetItem } from '../utils/storage';

const CART_STORAGE_KEY = 'fb_shared_cart_v1';

interface StoredCartRow {
  funnelId: string;
  quantity: number;
}

export interface CartItem {
  funnel: Funnel;
  quantity: number;
}

export function getBundleBaseTotal(funnel: Funnel, quantity: number): number {
  const qty = Math.max(1, Math.round(Number(quantity) || 1));
  const p1 = Number(funnel.bundles?.price1 ?? funnel.price) || 0;
  const p2 = Number(funnel.bundles?.price2) || 0;
  const p3 = Number(funnel.bundles?.price3) || 0;
  const p4 = Number(funnel.bundles?.price4) || 0;

  if (funnel.bundles?.enabled !== false) {
    if (qty === 1 && p1 > 0) return p1;
    if (qty === 2 && p2 > 0) return p2;
    if (qty === 3 && p3 > 0) return p3;
    if (qty === 4 && p4 > 0) return p4;
  }
  return p1 * qty;
}

interface CartContextValue {
  items: CartItem[];
  itemsCount: number;
  totalAmount: number;
  currency: string;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (funnel: Funnel, qty?: number, openDrawer?: boolean) => void;
  updateQty: (funnelId: string, delta: number) => void;
  setQty: (funnelId: string, qty: number) => void;
  removeItem: (funnelId: string) => void;
  clearCart: () => void;
  refreshCartFunnels: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { showToast } = useToast();
  const [rows, setRows] = useState<StoredCartRow[]>(() => {
    try {
      const raw = safeGetItem(CART_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as StoredCartRow[];
      return Array.isArray(parsed)
        ? parsed.filter((r) => r && r.funnelId && Number(r.quantity) > 0)
        : [];
    } catch {
      return [];
    }
  });
  const [funnelsSnapshot, setFunnelsSnapshot] = useState<Funnel[]>(() => getFunnels());
  const [cartOpen, setCartOpen] = useState(false);

  const refreshCartFunnels = useCallback(() => {
    setFunnelsSnapshot(getFunnels());
  }, []);

  useEffect(() => {
    try {
      safeSetItem(CART_STORAGE_KEY, JSON.stringify(rows));
    } catch {
      // Ignore storage errors in private browsing
    }
  }, [rows]);

  const items = useMemo<CartItem[]>(() => {
    const map = new Map(funnelsSnapshot.map((f) => [f.id, f]));
    return rows
      .map((r) => {
        const f = map.get(r.funnelId);
        return f ? { funnel: f, quantity: Math.max(1, r.quantity) } : null;
      })
      .filter((x): x is CartItem => x !== null);
  }, [rows, funnelsSnapshot]);

  const itemsCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const totalAmount = useMemo(
    () => items.reduce((sum, item) => sum + getBundleBaseTotal(item.funnel, item.quantity), 0),
    [items]
  );

  const currency = items[0]?.funnel.currency || funnelsSnapshot[0]?.currency || 'درهم';

  const addToCart = useCallback(
    (funnel: Funnel, qty = 1, openDrawer = false) => {
      refreshCartFunnels();
      const addQty = Math.max(1, Math.round(qty));
      setRows((prev) => {
        const idx = prev.findIndex((i) => i.funnelId === funnel.id);
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + addQty };
          return copy;
        }
        return [...prev, { funnelId: funnel.id, quantity: addQty }];
      });
      showToast(`تمت إضافة ${funnel.productName} للسلة (التوصيل مجاني)`);
      if (openDrawer) setCartOpen(true);
    },
    [refreshCartFunnels, showToast]
  );

  const updateQty = useCallback((funnelId: string, delta: number) => {
    setRows((prev) =>
      prev
        .map((i) =>
          i.funnelId === funnelId ? { ...i, quantity: i.quantity + delta } : i
        )
        .filter((i) => i.quantity > 0)
    );
  }, []);

  const setQty = useCallback((funnelId: string, qty: number) => {
    if (qty <= 0) {
      setRows((prev) => prev.filter((i) => i.funnelId !== funnelId));
      return;
    }
    setRows((prev) =>
      prev.map((i) => (i.funnelId === funnelId ? { ...i, quantity: qty } : i))
    );
  }, []);

  const removeItem = useCallback((funnelId: string) => {
    setRows((prev) => prev.filter((i) => i.funnelId !== funnelId));
  }, []);

  const clearCart = useCallback(() => {
    setRows([]);
  }, []);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      itemsCount,
      totalAmount,
      currency,
      cartOpen,
      setCartOpen,
      addToCart,
      updateQty,
      setQty,
      removeItem,
      clearCart,
      refreshCartFunnels,
    }),
    [
      items,
      itemsCount,
      totalAmount,
      currency,
      cartOpen,
      addToCart,
      updateQty,
      setQty,
      removeItem,
      clearCart,
      refreshCartFunnels,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within CartProvider');
  }
  return ctx;
}

export function CartDrawer() {
  const { items, itemsCount, totalAmount, currency, cartOpen, setCartOpen, updateQty, removeItem, clearCart } =
    useCart();

  const [cName, setCName] = useState('');
  const [cPhone, setCPhone] = useState('');
  const [cCity, setCCity] = useState('');
  const [cCommune, setCCommune] = useState('');
  const [cStreet, setCStreet] = useState('');
  const [cErr, setCErr] = useState('');
  const [cSubmitting, setCSubmitting] = useState(false);

  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);
  const [completedFunnel, setCompletedFunnel] = useState<Funnel | null>(null);

  const cartAreas = useMemo(() => getNawrisAreasForCity(cCity), [cCity]);

  if (!cartOpen && !completedOrder) return null;

  if (completedOrder && completedFunnel) {
    return (
      <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs">
        <div className="min-h-screen flex items-center justify-center p-2 sm:p-6">
          <div className="w-full max-w-2xl rounded-3xl overflow-hidden shadow-2xl bg-white">
            <ThankYouView
              funnel={completedFunnel}
              order={completedOrder}
              onBackToFunnel={() => {
                setCompletedOrder(null);
                setCompletedFunnel(null);
                setCartOpen(false);
              }}
            />
          </div>
        </div>
      </div>
    );
  }

  const handleCartCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setCErr('');
    if (!items.length) return;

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
      setCErr('يرجى اختيار المدينة من القائمة.');
      return;
    }
    if (cartAreas.length > 0 && (!cCommune || !cartAreas.includes(cCommune))) {
      setCErr('يرجى اختيار المنطقة التابعة للمدينة.');
      return;
    }
    if (cStreet.trim().length < 3) {
      setCErr('يرجى إدخال العنوان التفصيلي الكامل.');
      return;
    }

    // 24-hour duplicate order guard (same phone + same product in cart)
    const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;
    const recentOrders = getOrders();
    const dupItem = items.find((cartItem) =>
      recentOrders.some((prev) => {
        if (prev.status === 'cancelled') return false;
        const t = new Date(prev.createdAt).getTime();
        if (Number.isNaN(t) || t < oneDayAgo) return false;
        const prevPhone = normalizeNawrisPhone(prev.phone).localTenDigits;
        return (
          prevPhone === ph.localTenDigits &&
          (prev.funnelId === cartItem.funnel.id || prev.productName === cartItem.funnel.productName)
        );
      })
    );
    if (dupItem) {
      setCErr('تم تسجيل طلبك مسبقاً اليوم بنجاح — سيتواصل معك فريق التأكيد قريباً، لا داعي لإعادة الإرسال.');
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
      const firstFunnel = items[0].funnel;

      for (const item of items) {
        const f = item.funnel;
        const baseTotal = getBundleBaseTotal(f, item.quantity);
        const unitPrice = Math.round((baseTotal / item.quantity) * 100) / 100;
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
          nawrisSku: (f.nawrisSku || '').trim() || resolveNawrisSku(f),
          quantity: item.quantity,
          bundleQty: item.quantity === 1 || item.quantity === 3 || item.quantity === 4 ? item.quantity : undefined,
          unitPrice,
          baseTotal,
          orderBumpIncluded: false,
          orderBumpText: '',
          orderBumpPrice: 0,
          total: baseTotal,
          productCost: itemProductCost,
          deliveryCost: storeDeliveryCost,
          profit: baseTotal - itemProductCost - storeDeliveryCost,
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
        setCompletedFunnel(firstFunnel);
        setCompletedOrder({
          ...lastSaved,
          productName:
            items.length > 1
              ? items.map((c) => `${c.funnel.productName} (×${c.quantity})`).join(' + ')
              : lastSaved.productName,
          quantity: itemsCount,
          total: totalAmount,
        });
        clearCart();
        setCartOpen(false);
      }
    } finally {
      setCSubmitting(false);
    }
  };

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) setCartOpen(false);
      }}
    >
      <div className="relative flex h-full w-full max-w-md flex-col bg-white shadow-2xl border-r border-slate-200">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 bg-white">
          <div className="flex items-center gap-2">
            <ShoppingCart className="h-5 w-5" style={{ color: DEFAULT_PRIMARY_COLOR }} />
            <h2 className="text-base font-black text-slate-900">
              سلة المشتريات ({itemsCount})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-100"
            aria-label="إغلاق السلة"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {items.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <ShoppingCart className="mx-auto h-10 w-10 text-slate-300" />
              <div className="text-sm font-extrabold text-slate-700">
                سلة المشتريات فارغة
              </div>
              <p className="text-xs font-medium text-slate-500">
                أضف أي منتج للسلة مع توصيل مجاني 100% والدفع عند الاستلام.
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-2.5">
                {items.map((item) => {
                  const lineTotal = getBundleBaseTotal(item.funnel, item.quantity);
                  const thumb = item.funnel.productPhotos[0] || FALLBACK_PRODUCT_SVG;
                  return (
                    <div
                      key={item.funnel.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={thumb}
                          alt={item.funnel.productName}
                          onError={(e) => {
                            e.currentTarget.src = FALLBACK_PRODUCT_SVG;
                          }}
                          className="h-12 w-12 shrink-0 rounded-xl object-cover border border-slate-200 bg-white"
                        />
                        <div className="min-w-0">
                          <div className="truncate text-sm font-extrabold text-slate-900">
                            {item.funnel.productName}
                          </div>
                          <div className="text-xs font-bold" style={{ color: DEFAULT_PRIMARY_COLOR }}>
                            {formatPrice(lineTotal, item.funnel.currency)} ({item.quantity} قطعة)
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => updateQty(item.funnel.id, -1)}
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-slate-100"
                          aria-label="إنقاص الكمية"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-6 text-center text-xs font-black">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQty(item.funnel.id, 1)}
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-slate-100"
                          aria-label="زيادة الكمية"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeItem(item.funnel.id)}
                          className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                          aria-label="حذف المنتج"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 space-y-1.5 text-xs">
                <div className="flex justify-between font-bold text-emerald-800">
                  <span className="inline-flex items-center gap-1">
                    <Truck className="h-3.5 w-3.5" />
                    <span>التوصيل</span>
                  </span>
                  <span>توصيل مجاني (0 {currency})</span>
                </div>
                <div className="flex justify-between text-base font-black text-slate-900 border-t border-emerald-200 pt-2">
                  <span>المجموع النهائي</span>
                  <span style={{ color: DEFAULT_PRIMARY_COLOR }}>
                    {formatPrice(totalAmount, currency)}
                  </span>
                </div>
              </div>

              <form onSubmit={handleCartCheckout} className="space-y-2.5 pt-1">
                <div className="text-xs font-black text-slate-800">
                  أكمل بياناتك لتأكيد طلب السلة بالكامل:
                </div>
                <input
                  type="text"
                  required
                  value={cName}
                  onChange={(e) => setCName(e.target.value)}
                  placeholder="الاسم الكامل *"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-bold outline-none focus:border-amber-600 focus:bg-white"
                />
                <input
                  type="tel"
                  dir="ltr"
                  required
                  value={cPhone}
                  onChange={(e) => setCPhone(e.target.value)}
                  placeholder="رقم الهاتف (09XXXXXXXX أو 05/06/07XXXXXXXX) *"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-right text-xs font-bold outline-none focus:border-amber-600 focus:bg-white"
                />
                <select
                  value={cCity}
                  onChange={(e) => {
                    setCCity(e.target.value);
                    setCCommune('');
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-bold outline-none focus:border-amber-600 focus:bg-white"
                >
                  <option value="">اختر المدينة *</option>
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
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-bold outline-none focus:border-amber-600 focus:bg-white"
                  >
                    <option value="">اختر المنطقة *</option>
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
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-bold outline-none focus:border-amber-600 focus:bg-white"
                />

                {cErr && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
                    {cErr}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={cSubmitting}
                  className="flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-black text-white shadow-lg transition hover:opacity-95 disabled:opacity-60"
                  style={{ backgroundColor: DEFAULT_PRIMARY_COLOR }}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>
                    {cSubmitting
                      ? 'جاري تأكيد الطلب…'
                      : `تأكيد الطلب — ${formatPrice(totalAmount, currency)}`}
                  </span>
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Loader2,
  MapPin,
  Minus,
  Phone,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Truck,
  User,
} from 'lucide-react';
import type { Funnel, Order, PartialOrderDraft } from '../../types/funnel';
import { formatPrice, generateId, isFacebookInAppBrowser } from '../../utils/format';
import { normalizePhoneDigits } from '../../utils/attribution';
import { submitOrderTripleSave } from '../../utils/orderSync';
import { markAbandonedCartConverted } from '../../utils/abandonedCart';
import { trackPixelEvent } from '../../utils/pixel';

interface OrderFormProps {
  funnel: Funnel;
  instanceId: 'top' | 'bottom';
  sessionId: string;
  onOrderSubmitted: (order: Order) => void;
  onDraftChange?: (draft: PartialOrderDraft) => void;
  previewMode?: boolean;
  orderMode?: 'funnel' | 'store';
}

export function OrderForm({
  funnel,
  instanceId,
  sessionId,
  onOrderSubmitted,
  onDraftChange,
  previewMode = false,
  orderMode = 'funnel',
}: OrderFormProps) {
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [orderBumpIncluded, setOrderBumpIncluded] = useState(
    Boolean(funnel.orderBump.enabled && funnel.orderBump.checkedByDefault)
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const checkoutTrackedRef = useRef(false);

  // Sync default bump state when funnel or default setting changes
  useEffect(() => {
    setOrderBumpIncluded(Boolean(funnel.orderBump.enabled && funnel.orderBump.checkedByDefault));
  }, [funnel.id, funnel.orderBump.enabled, funnel.orderBump.checkedByDefault]);

  const emitDraft = (next: Partial<PartialOrderDraft>) => {
    if (!onDraftChange) return;
    onDraftChange({
      customerName: next.customerName ?? customerName,
      phone: next.phone ?? phone,
      city: next.city ?? city,
      quantity: next.quantity ?? quantity,
      orderBumpIncluded: next.orderBumpIncluded ?? orderBumpIncluded,
    });
  };

  const trackCheckoutOnce = () => {
    if (previewMode || checkoutTrackedRef.current) return;
    checkoutTrackedRef.current = true;
    trackPixelEvent(funnel.metaPixelId, 'InitiateCheckout', {
      content_name: funnel.productName,
      value: total,
      currency: funnel.currency,
      num_items: quantity,
    });
  };

  const unitPrice = Number(funnel.price) || 0;
  const bumpPrice =
    funnel.orderBump.enabled && orderBumpIncluded ? Number(funnel.orderBump.price) || 0 : 0;
  const subtotal = unitPrice * quantity;
  const total = subtotal + bumpPrice;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (previewMode) {
      setErrorMsg('هذا وضع المعاينة المباشرة — افتح صفحة الفانيل العامة لإرسال طلب حقيقي.');
      return;
    }

    const { nom, telephone, ville } = funnel.formFields;

    if (nom.enabled && nom.required && customerName.trim().length < 2) {
      setErrorMsg('يرجى إدخال الاسم الكامل بشكل صحيح.');
      return;
    }
    if (telephone.enabled && telephone.required && normalizePhoneDigits(phone).replace(/\D/g, '').length < 8) {
      setErrorMsg('يرجى إدخال رقم هاتف صحيح للتواصل وتأكيد الطلب.');
      return;
    }
    if (ville.enabled && ville.required && city.trim().length < 2) {
      setErrorMsg('يرجى إدخال المدينة.');
      return;
    }

    setSubmitting(true);
    try {
      const orderId = generateId('ORD').toUpperCase();
      const order: Order = {
        id: orderId,
        funnelId: funnel.id,
        funnelName: funnel.name || funnel.productName,
        funnelSlug: funnel.slug,
        productName: funnel.productName,
        customerName: customerName.trim() || 'عميل',
        phone: normalizePhoneDigits(phone) || phone.trim() || 'غير محدد',
        city: city.trim() || 'غير محددة',
        quantity,
        unitPrice,
        orderBumpIncluded: Boolean(funnel.orderBump.enabled && orderBumpIncluded),
        orderBumpText: funnel.orderBump.text,
        orderBumpPrice: funnel.orderBump.enabled && orderBumpIncluded ? Number(funnel.orderBump.price) || 0 : 0,
        total,
        currency: funnel.currency,
        status: 'new',
        syncStatus: 'queued',
        sheetUrl: funnel.sheetUrl,
        createdAt: new Date().toISOString(),
        source: isFacebookInAppBrowser() ? 'facebook_inapp' : 'web',
        orderMode,
      };

      const savedOrder = await submitOrderTripleSave(funnel, order, sessionId);
      markAbandonedCartConverted(funnel.id, sessionId);

      trackPixelEvent(
        funnel.metaPixelId,
        'Purchase',
        {
          content_name: funnel.productName,
          value: savedOrder.total,
          currency: savedOrder.currency,
          num_items: savedOrder.quantity,
        },
        savedOrder.id
      );

      onOrderSubmitted(savedOrder);
    } catch {
      setErrorMsg('حدث خطأ غير متوقع أثناء حفظ الطلب، يرجى المحاولة مرة أخرى.');
    } finally {
      setSubmitting(false);
    }
  };

  const { nom, telephone, ville, quantite } = funnel.formFields;

  return (
    <form
      id={`order-form-${instanceId}`}
      onSubmit={handleSubmit}
      className="rounded-2xl border-2 bg-white p-4 sm:p-5 shadow-lg shadow-slate-200/70"
      style={{ borderColor: `${funnel.primaryColor}33` }}
    >
      <div className="mb-4 flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <div
            className="flex h-8 w-8 items-center justify-center rounded-lg text-white"
            style={{ backgroundColor: funnel.primaryColor }}
          >
            <ShoppingBag className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              استمارة الطلب السريع
            </h2>
            <p className="text-[11px] font-semibold text-slate-500">
              أدخل معلوماتك وسنتصل بك لتأكيد الطلب
            </p>
          </div>
        </div>
        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-extrabold text-emerald-700 border border-emerald-200">
          الدفع عند الاستلام
        </span>
      </div>

      <div className="space-y-3">
        {nom.enabled && (
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              {nom.label} {nom.required && <span className="text-rose-500">*</span>}
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={customerName}
                onFocus={trackCheckoutOnce}
                onChange={(e) => {
                  const val = e.target.value;
                  setCustomerName(val);
                  emitDraft({ customerName: val });
                }}
                placeholder={nom.placeholder}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-3 pr-10 pl-3 text-sm font-semibold text-slate-900 outline-none transition focus:border-slate-900 focus:bg-white"
              />
            </div>
          </div>
        )}

        {telephone.enabled && (
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              {telephone.label} {telephone.required && <span className="text-rose-500">*</span>}
            </label>
            <div className="relative">
              <Phone className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="tel"
                inputMode="tel"
                dir="ltr"
                value={phone}
                onFocus={trackCheckoutOnce}
                onChange={(e) => {
                  const val = e.target.value;
                  setPhone(val);
                  emitDraft({ phone: val });
                }}
                placeholder={telephone.placeholder}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-3 pr-10 pl-3 text-right text-sm font-bold text-slate-900 outline-none transition focus:border-slate-900 focus:bg-white"
              />
            </div>
          </div>
        )}

        {ville.enabled && (
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              {ville.label} {ville.required && <span className="text-rose-500">*</span>}
            </label>
            <div className="relative">
              <MapPin className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={city}
                onFocus={trackCheckoutOnce}
                onChange={(e) => {
                  const val = e.target.value;
                  setCity(val);
                  emitDraft({ city: val });
                }}
                placeholder={ville.placeholder}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-3 pr-10 pl-3 text-sm font-semibold text-slate-900 outline-none transition focus:border-slate-900 focus:bg-white"
              />
            </div>
          </div>
        )}

        {quantite.enabled && (
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              {quantite.label}
            </label>
            <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const next = Math.max(1, quantity - 1);
                    setQuantity(next);
                    emitDraft({ quantity: next });
                  }}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                  aria-label="إنقاص الكمية"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-8 text-center text-base font-extrabold text-slate-900">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const next = Math.min(20, quantity + 1);
                    setQuantity(next);
                    emitDraft({ quantity: next });
                  }}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                  aria-label="زيادة الكمية"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                {[1, 2, 3].map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => {
                      setQuantity(q);
                      emitDraft({ quantity: q });
                    }}
                    className={`rounded-lg px-3 py-1.5 text-xs font-extrabold transition ${
                      quantity === q
                        ? 'text-white shadow-xs'
                        : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                    }`}
                    style={quantity === q ? { backgroundColor: funnel.primaryColor } : undefined}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Order Bump */}
      {funnel.orderBump.enabled && (
        <label
          className="mt-4 block cursor-pointer rounded-xl border-2 border-dashed p-3.5 transition"
          style={{
            borderColor: funnel.secondaryColor,
            backgroundColor: orderBumpIncluded ? `${funnel.secondaryColor}14` : '#fffbeb',
          }}
        >
          <div className="flex items-start gap-3">
            <div className="pt-0.5">
              <input
                type="checkbox"
                checked={orderBumpIncluded}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setOrderBumpIncluded(checked);
                  emitDraft({ orderBumpIncluded: checked });
                }}
                className="sr-only"
              />
              <span
                className="flex h-5 w-5 items-center justify-center rounded-md border-2 transition"
                style={{
                  borderColor: funnel.secondaryColor,
                  backgroundColor: orderBumpIncluded ? funnel.secondaryColor : '#ffffff',
                }}
              >
                {orderBumpIncluded && <Check className="h-3.5 w-3.5 text-white stroke-[3]" />}
              </span>
            </div>
            <div className="flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className="text-xs font-extrabold"
                  style={{ color: funnel.secondaryColor }}
                >
                  {funnel.orderBump.title}
                </span>
                <span
                  className="rounded-full px-2.5 py-0.5 text-xs font-extrabold text-white"
                  style={{ backgroundColor: funnel.secondaryColor }}
                >
                  + {formatPrice(funnel.orderBump.price, funnel.currency)}
                </span>
              </div>
              <p className="mt-1 text-xs font-bold text-slate-800 leading-relaxed">
                {funnel.orderBump.text}
              </p>
            </div>
          </div>
        </label>
      )}

      {/* Live Order Summary */}
      <div className="mt-4 rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-2 text-xs">
        <div className="flex items-center justify-between text-slate-600 font-semibold">
          <span>
            {funnel.productName} × {quantity}
          </span>
          <span className="font-bold text-slate-900">
            {formatPrice(subtotal, funnel.currency)}
          </span>
        </div>

        {funnel.orderBump.enabled && orderBumpIncluded && (
          <div className="flex items-center justify-between text-amber-800 font-semibold">
            <span>العرض الإضافي (Order Bump)</span>
            <span className="font-bold">+ {formatPrice(bumpPrice, funnel.currency)}</span>
          </div>
        )}

        <div className="flex items-center justify-between text-emerald-700 font-semibold">
          <span className="flex items-center gap-1">
            <Truck className="h-3.5 w-3.5" />
            التوصيل
          </span>
          <span className="font-bold">مجاني</span>
        </div>

        <div className="border-t border-slate-200 pt-2 flex items-center justify-between text-sm font-black text-slate-900">
          <span>المجموع الإجمالي</span>
          <span className="text-base" style={{ color: funnel.primaryColor }}>
            {formatPrice(total, funnel.currency)}
          </span>
        </div>
      </div>

      {errorMsg && (
        <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700">
          {errorMsg}
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl py-3.5 px-5 text-base font-black text-white shadow-lg transition hover:opacity-95 active:scale-[0.99] disabled:opacity-60"
        style={{ backgroundColor: funnel.primaryColor }}
      >
        {submitting ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin" />
            <span>جاري تأكيد الطلب...</span>
          </>
        ) : (
          <span>
            أطلب الآن — {formatPrice(total, funnel.currency)}
          </span>
        )}
      </button>

      <div className="mt-3 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-slate-500">
        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
        <span>معلوماتك محمية • لا يتطلب بطاقة بنكية</span>
      </div>
    </form>
  );
}

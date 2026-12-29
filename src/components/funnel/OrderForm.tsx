import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Home,
  Loader2,
  MapPin,
  Minus,
  Phone,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
  User,
} from 'lucide-react';
import { resolveNawrisClientCode, resolveNawrisSku } from '../../config/nawris';
import { getBundleBaseTotal } from '../../context/CartContext';
import { DEFAULT_PRIMARY_COLOR, DEFAULT_SECONDARY_COLOR } from '../../data/demoFunnels';
import {
  extractAreaCode,
  findCityInText,
  findNawrisCity,
} from '../../data/nawrisLocations';
import type { Funnel, Order, PartialOrderDraft } from '../../types/funnel';
import { formatPrice, generateId, isFacebookInAppBrowser } from '../../utils/format';
import { normalizeNawrisPhone } from '../../utils/nawrisValidator';
import { submitOrderTripleSave } from '../../utils/orderSync';
import { markAbandonedCartConverted } from '../../utils/abandonedCart';
import { toIsoCurrency, trackGoogleEvent, trackPixelEvent } from '../../utils/pixel';
import { getOrders } from '../../utils/storage';

const LIBYA_CITIES = [
  'طرابلس',
  'بنغازي',
  'مصراتة',
  'الزاوية',
  'زليتن',
  'الخمس',
  'البيضاء',
  'سبها',
  'طبرق',
  'درنة',
  'غريان',
  'أجدابيا',
  'سرت',
  'صبراتة',
  'صرمان',
  'تاجوراء',
  'جنزور',
];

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
  const commune = ''; // المنطقة تُكتب بحرية داخل العنوان
  const [streetAddress, setStreetAddress] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [orderBumpIncluded, setOrderBumpIncluded] = useState(
    Boolean(funnel.orderBump.enabled && funnel.orderBump.checkedByDefault)
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const checkoutTrackedRef = useRef(false);

  // Sync default bump state when funnel or default setting changes
  useEffect(() => {
    setOrderBumpIncluded(Boolean(funnel.orderBump.enabled && funnel.orderBump.checkedByDefault));
  }, [funnel.id, funnel.orderBump.enabled, funnel.orderBump.checkedByDefault]);

  // Same three fields as the Light Funnels page: the city is read from the address.
  const simple = funnel.slug === 'arencia-vita-c';

  const selectedCityObj = useMemo(() => findNawrisCity(city), [city]);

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
    const itemId = funnel.nawrisSku || funnel.slug;
    trackPixelEvent(funnel.metaPixelId, 'InitiateCheckout', {
      content_name: funnel.productName,
      content_ids: [itemId],
      content_type: 'product',
      value: total,
      currency: toIsoCurrency(funnel.currency),
      num_items: quantity,
    });
    trackGoogleEvent('begin_checkout', {
      value: total,
      currency: funnel.currency,
      itemId,
      itemName: funnel.productName,
      quantity,
    });
  };

  const primaryColor = funnel.primaryColor || DEFAULT_PRIMARY_COLOR;
  const secondaryColor = funnel.secondaryColor || DEFAULT_SECONDARY_COLOR;
  const price1 = Number(funnel.bundles?.price1 ?? funnel.price) || 0;
  const price2 = Number(funnel.bundles?.price2) || 0;
  const price3 = Number(funnel.bundles?.price3) || Math.round(price1 * 3 * 0.85);
  const price4 = Number(funnel.bundles?.price4) || Math.round(price1 * 4 * 0.8);
  const hasPrice2 = price2 > 0;
  const showBundles = funnel.bundles?.enabled !== false && price1 > 0;
  const bundleOptions = hasPrice2
    ? [
        { qty: 1, label: '1 قطعة', price: price1, tag: '' },
        { qty: 2, label: '2 قطع', price: price2, tag: 'الأكثر اختياراً' },
        { qty: 3, label: '3 قطع', price: price3, tag: '' },
        { qty: 4, label: '4 قطع', price: price4, tag: 'أفضل توفير' },
      ]
    : [
        { qty: 1, label: '1 قطعة', price: price1, tag: '' },
        { qty: 3, label: '3 قطع', price: price3, tag: 'الأكثر طلباً' },
        { qty: 4, label: '4 قطع', price: price4, tag: 'أفضل توفير' },
      ];
  const quickQuantities = hasPrice2 ? [1, 2, 3, 4] : [1, 3, 4];

  const bumpPrice =
    funnel.orderBump.enabled && orderBumpIncluded ? Number(funnel.orderBump.price) || 0 : 0;
  const subtotal = getBundleBaseTotal(funnel, quantity);
  const unitPrice = Math.round((subtotal / Math.max(1, quantity)) * 100) / 100;
  const total = subtotal + bumpPrice;

  const handleCityChange = (nextCity: string) => {
    setCity(nextCity);
    emitDraft({ city: nextCity });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (previewMode) {
      setErrorMsg('هذا وضع المعاينة المباشرة — افتح صفحة الفانيل العامة لإرسال طلب حقيقي.');
      return;
    }

    const { nom } = funnel.formFields;

    if (nom.enabled && nom.required && customerName.trim().length < 2) {
      setErrorMsg('يرجى إدخال الاسم الكامل بشكل صحيح.');
      return;
    }

    // Strict Nawris Phone Validation (10 digits, 05/06/07 -> +2135/6/7, 09 -> 09xxxxxxxx)
    const phoneCheck = normalizeNawrisPhone(phone);
    if (!phoneCheck.valid) {
      setErrorMsg('رقم الهاتف غير صحيح');
      return;
    }

    // City must be chosen from Nawris dropdown
    // City is typed freely; a known one also gets its Nawris code
    const typedCity = city.trim();
    if (!simple && typedCity.length < 2) {
      setErrorMsg('يرجى كتابة اسم المدينة.');
      return;
    }
    const cityObj = simple ? findCityInText(streetAddress) : findNawrisCity(typedCity);
    // An unrecognised city is flagged for the confirmation call to fill in.
    const cityName = cityObj?.name || typedCity || 'غير محدد';

    // Full address required
    if (streetAddress.trim().length < 3) {
      setErrorMsg('يرجى إدخال العنوان التفصيلي الكامل (الشارع / المعلم القريب).');
      return;
    }

    if (quantity < 1) {
      setErrorMsg('الكمية يجب أن تكون 1 على الأقل.');
      return;
    }

    // Duplicate order guard (same phone + funnel/product within last 24 hours)
    const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;
    const isDuplicate = getOrders().some((prev) => {
      if (prev.status === 'cancelled' || prev.erpSynced === false) return false;
      const t = new Date(prev.createdAt).getTime();
      if (Number.isNaN(t) || t < oneDayAgo) return false;
      const prevPhone = normalizeNawrisPhone(prev.phone).localTenDigits;
      return (
        prevPhone === phoneCheck.localTenDigits &&
        (prev.funnelId === funnel.id || prev.productName === funnel.productName)
      );
    });
    if (isDuplicate) {
      setErrorMsg('تم تسجيل طلبك مسبقاً اليوم بنجاح — سيتواصل معك فريق التأكيد قريباً، لا داعي لإعادة الإرسال.');
      return;
    }

    setSubmitting(true);
    try {
      const orderId = generateId('ORD').toUpperCase();
      const wilayaCode = commune
        ? extractAreaCode(cityName, commune)
        : cityObj?.wilayaCode || '';
      const fullAddress = [cityName, commune, streetAddress.trim()]
        .filter(Boolean)
        .join(' - ');

      const qty = Math.max(1, quantity);
      const unitCost = Number(funnel.productCost) || 0;
      const orderProductCost = unitCost * qty;
      const storeDeliveryCost = Number(funnel.deliveryCost) || 0;
      const orderProfit = total - orderProductCost - storeDeliveryCost;

      const order: Order = {
        id: orderId,
        funnelId: funnel.id,
        funnelName: funnel.name || funnel.productName,
        funnelSlug: funnel.slug,
        productName: funnel.productName,
        customerName: customerName.trim() || 'عميل',
        phone: phoneCheck.normalized,
        city: cityName,
        address: fullAddress,
        streetAddress: streetAddress.trim(),
        wilaya: cityName,
        wilayaCode,
        commune,
        clientCode: resolveNawrisClientCode(funnel),
        nawrisSku: (funnel.nawrisSku || '').trim() || resolveNawrisSku(funnel),
        quantity: qty,
        bundleQty: qty === 1 || qty === 2 || qty === 3 || qty === 4 ? qty : undefined,
        unitPrice,
        baseTotal: subtotal,
        orderBumpIncluded: Boolean(funnel.orderBump.enabled && orderBumpIncluded),
        orderBumpText: funnel.orderBump.text,
        orderBumpPrice:
          funnel.orderBump.enabled && orderBumpIncluded
            ? Number(funnel.orderBump.price) || 0
            : 0,
        total,
        productCost: orderProductCost,
        deliveryCost: storeDeliveryCost,
        profit: orderProfit,
        currency: funnel.currency,
        status: 'new',
        syncStatus: 'queued',
        sheetUrl: funnel.sheetUrl,
        createdAt: new Date().toISOString(),
        source: isFacebookInAppBrowser() ? 'facebook_inapp' : 'web',
        orderMode,
      };

      const savedOrder = await submitOrderTripleSave(funnel, order, sessionId);
      if (!savedOrder.erpSynced) {
        setErrorMsg('لم يتم إرسال طلبك، تأكد من الاتصال بالإنترنت ثم اضغط مرة أخرى.');
        return;
      }
      markAbandonedCartConverted(funnel.id, sessionId);

      trackPixelEvent(
        funnel.metaPixelId,
        'Purchase',
        {
          content_name: funnel.productName,
          content_ids: [savedOrder.nawrisSku || funnel.slug],
          content_type: 'product',
          value: savedOrder.total,
          currency: toIsoCurrency(savedOrder.currency),
          num_items: savedOrder.quantity,
        },
        // Same id as the server (Conversions API) event, so Meta counts the order once
        `purchase-${savedOrder.id}`
      );
      trackGoogleEvent('purchase', {
        value: savedOrder.total,
        currency: savedOrder.currency,
        itemId: savedOrder.nawrisSku || funnel.slug,
        itemName: funnel.productName,
        quantity: savedOrder.quantity,
        transactionId: savedOrder.id,
      });

      onOrderSubmitted(savedOrder);
    } catch {
      setErrorMsg('حدث خطأ غير متوقع أثناء حفظ الطلب، يرجى المحاولة مرة أخرى.');
    } finally {
      setSubmitting(false);
    }
  };

  const { nom, telephone, ville, quantite } = funnel.formFields;

  if (simple) {
    const bundleLabels: Record<number, string> = {
      1: 'شراء واحدة',
      2: 'شراء إثنين',
      3: 'شراء ثلاث قطع',
      4: 'اشتري اربع قطع',
    };
    const fields = [
      {
        Icon: User,
        label: 'الاسم الكامل',
        value: customerName,
        type: 'text',
        autoComplete: 'name',
        onChange: (val: string) => {
          setCustomerName(val);
          emitDraft({ customerName: val });
        },
      },
      {
        Icon: Phone,
        label: 'رقم الهاتف',
        value: phone,
        type: 'tel',
        autoComplete: 'tel',
        onChange: (val: string) => {
          setPhone(val);
          emitDraft({ phone: val });
        },
      },
      {
        Icon: MapPin,
        label: 'العنوان كامل رجاءا (المدينة والمنطقة)',
        value: streetAddress,
        type: 'text',
        autoComplete: 'street-address',
        onChange: (val: string) => setStreetAddress(val),
      },
    ];
    const perks = [
      { Icon: Truck, label: 'التوصيل مجاني' },
      { Icon: Phone, label: 'خدمة العملاء' },
      { Icon: MapPin, label: 'LIBYA' },
      { Icon: ShieldCheck, label: 'الدفع عند الاستلام' },
    ];

    return (
      <form id={`order-form-${instanceId}`} onSubmit={handleSubmit} noValidate>
        <div className="rounded-2xl bg-[#FBF1DF] p-2.5">
          <div className="px-1 pt-1 pb-2.5">
            <span className="block text-lg font-black text-[#FD8D23]">01</span>
            <h2 className="text-base font-bold text-[#483B36]">
              لطلب المنتج، يرجى إدخال معلوماتك هنا:
            </h2>
          </div>
          <div className="space-y-2.5">
            {fields.map(({ Icon, label, value, type, autoComplete, onChange }) => (
              <div key={label} className="flex items-center gap-2 rounded-lg bg-white p-2 shadow-sm">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#FFF6E5]">
                  <Icon className="h-5 w-5 text-[#483B36]" />
                </span>
                <input
                  type={type}
                  value={value}
                  dir="rtl"
                  autoComplete={autoComplete}
                  aria-label={label}
                  placeholder={label}
                  onFocus={trackCheckoutOnce}
                  onChange={(e) => onChange(e.target.value)}
                  className="h-9 w-full min-w-0 bg-transparent text-right text-base text-[#483B36] outline-none"
                />
              </div>
            ))}
          </div>
        </div>

        {showBundles && (
          <div className="mt-5 space-y-4" role="radiogroup" aria-label="اختر الباقة">
            {bundleOptions.map((b) => {
              const selected = quantity === b.qty;
              const regular = b.qty === 1 ? funnel.oldPrice : price1 * b.qty;
              return (
                <button
                  key={b.qty}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => {
                    setQuantity(b.qty);
                    emitDraft({ quantity: b.qty });
                  }}
                  className={`relative flex w-full items-center justify-between gap-2 rounded-xl border-2 p-3.5 ${
                    selected ? 'border-[#FDAF28] bg-[#FFF9EE]' : 'border-[#F1E6D4] bg-white'
                  }`}
                >
                  {b.tag && (
                    <span className="absolute -top-3 right-6 rounded-md bg-[#FDAF28] px-3 py-0.5 text-[11px] font-bold text-white">
                      {b.tag}
                    </span>
                  )}
                  <span className="flex flex-wrap items-center gap-2">
                    <span
                      className={`h-4 w-4 rounded-full border-2 ${
                        selected ? 'border-[#FDAF28] bg-[#FDAF28] ring-2 ring-inset ring-white' : 'border-[#E5D9C5]'
                      }`}
                    />
                    <span className="text-sm font-semibold text-[#483B36]">{bundleLabels[b.qty]}</span>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">
                      توصيل مجاني
                    </span>
                  </span>
                  <span className="shrink-0 text-left">
                    <span className="block text-sm font-bold text-[#483B36]">
                      {formatPrice(b.price, funnel.currency)}
                    </span>
                    {regular > b.price && (
                      <span className="block text-xs text-slate-400 line-through">
                        {formatPrice(regular, funnel.currency)}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700"
          >
            {errorMsg}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[linear-gradient(128deg,#FDAF28,#FD8723)] px-5 py-5 text-[17px] font-bold text-white shadow-lg active:scale-[0.99] disabled:opacity-60"
        >
          {submitting ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              <span>جاري التحقق وتأكيد الطلب...</span>
            </>
          ) : (
            <span>اشترِ الآن - الدفع عند التسليم</span>
          )}
        </button>

        <div className="mt-4 grid grid-cols-4 gap-2 text-center">
          {perks.map(({ Icon, label }) => (
            <div key={label} className="flex flex-col items-center gap-1.5">
              <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#FBF1DF]">
                <Icon className="h-5 w-5 text-[#483B36]" />
              </span>
              <span className="text-[11px] font-semibold text-[#483B36]">{label}</span>
            </div>
          ))}
        </div>
      </form>
    );
  }

  return (
    <form
      id={`order-form-${instanceId}`}
      onSubmit={handleSubmit}
      className="rounded-2xl border-2 bg-white p-4 sm:p-5 shadow-lg shadow-slate-200/70"
      style={{ borderColor: `${primaryColor}33` }}
    >
      <div className="mb-4 flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <div
            className="flex h-8 w-8 items-center justify-center rounded-lg text-white"
            style={{ backgroundColor: primaryColor }}
          >
            <ShoppingBag className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              استمارة الطلب السريع
            </h2>
            <p className="text-[11px] font-semibold text-slate-500">
              أدخل معلوماتك الدقيقة للتوصيل المجاني السريع لباب منزلك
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
              {telephone.label} <span className="text-rose-500">*</span>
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
                  if (phoneError) setPhoneError('');
                  emitDraft({ phone: val });
                }}
                onBlur={() => {
                  if (phone.trim().length > 0 && !normalizeNawrisPhone(phone).valid) {
                    setPhoneError('يرجى إدخال رقم ليبي صحيح يبدأ بـ 09 (10 أرقام)');
                  } else {
                    setPhoneError('');
                  }
                }}
                placeholder="09XXXXXXXX"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-3 pr-10 pl-3 text-right text-sm font-bold text-slate-900 outline-none transition focus:border-slate-900 focus:bg-white"
              />
            </div>
            {phoneError && (
              <p className="mt-1 text-[11px] font-bold text-rose-600">{phoneError}</p>
            )}
          </div>
        )}

        {/* Nawris City Dropdown ONLY (No free text) */}
        <div>
          <label className="mb-1 flex items-center justify-between text-xs font-bold text-slate-700">
            <span>
              {ville.label} <span className="text-rose-500">*</span>
            </span>
            {selectedCityObj && (
              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-600" dir="ltr">
                {selectedCityObj.wilayaCode}
              </span>
            )}
          </label>
          <div className="relative">
            <MapPin className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              list={`libya-cities-${instanceId}`}
              value={city}
              onFocus={trackCheckoutOnce}
              onChange={(e) => handleCityChange(e.target.value)}
              placeholder="اكتب أو اختر مدينتك (طرابلس، بنغازي...)"
              autoComplete="address-level2"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-3 pr-10 pl-3 text-sm font-semibold text-slate-900 outline-none transition focus:border-slate-900 focus:bg-white"
            />
            <datalist id={`libya-cities-${instanceId}`}>
              {LIBYA_CITIES.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>
        </div>


        {/* Full Street Address Required */}
        <div>
          <label className="mb-1 block text-xs font-bold text-slate-700">
            العنوان التفصيلي الكامل <span className="text-rose-500">*</span>
          </label>
          <div className="relative">
            <Home className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={streetAddress}
              onFocus={trackCheckoutOnce}
              onChange={(e) => setStreetAddress(e.target.value)}
              placeholder="المنطقة، الشارع، أقرب نقطة دالة..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-3 pr-10 pl-3 text-sm font-semibold text-slate-900 outline-none transition focus:border-slate-900 focus:bg-white"
            />
          </div>
        </div>

        {/* Bundle Selector + Quantity */}
        {showBundles && (
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
              <Sparkles className="h-3.5 w-3.5" style={{ color: secondaryColor }} />
              <span>اختر الباقة المناسبة (توصيل مجاني):</span>
            </label>
            <div className={`grid gap-2.5 ${hasPrice2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
              {bundleOptions.map((b) => {
                const selected = quantity === b.qty;
                const regular = price1 * b.qty;
                const savings = b.qty > 1 && regular > b.price ? regular - b.price : 0;
                return (
                  <button
                    key={b.qty}
                    type="button"
                    onClick={() => {
                      setQuantity(b.qty);
                      emitDraft({ quantity: b.qty });
                    }}
                    className={`relative rounded-xl border-2 p-2.5 text-center transition ${
                      selected
                        ? 'shadow-sm bg-amber-50/60'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                    style={
                      selected
                        ? { borderColor: primaryColor, backgroundColor: `${primaryColor}10` }
                        : undefined
                    }
                  >
                    {b.tag && (
                      <span
                        className="absolute -top-2.5 inset-x-2 rounded-full px-1.5 py-0.5 text-[9px] font-black text-white shadow-xs"
                        style={{ backgroundColor: secondaryColor }}
                      >
                        {b.tag}
                      </span>
                    )}
                    <div className="text-xs font-black text-slate-900 mt-0.5">{b.label}</div>
                    <div className="text-sm font-black mt-0.5" style={{ color: primaryColor }}>
                      {formatPrice(b.price, funnel.currency)}
                    </div>
                    {savings > 0 && (
                      <div className="text-[10px] font-extrabold text-emerald-700">
                        وفّر {formatPrice(savings, funnel.currency)}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {quantite.enabled && !showBundles && (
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
                {quickQuantities.map((q) => (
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
                    style={quantity === q ? { backgroundColor: primaryColor } : undefined}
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
            <bdi>{funnel.productName}</bdi> <span dir="ltr">× {quantity}</span>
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
          <span className="text-base" style={{ color: primaryColor }}>
            {formatPrice(total, funnel.currency)}
          </span>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700"
        >
          {errorMsg}
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl py-3.5 px-5 text-base font-black text-white shadow-lg transition hover:opacity-95 active:scale-[0.99] disabled:opacity-60"
        style={{ backgroundColor: primaryColor }}
      >
        {submitting ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin" />
            <span>جاري التحقق وتأكيد الطلب...</span>
          </>
        ) : (
          <span>أطلب الآن — {formatPrice(total, funnel.currency)}</span>
        )}
      </button>

      <div className="mt-3 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-slate-500">
        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
        <span>معلوماتك محمية • لا يتطلب بطاقة بنكية</span>
      </div>
    </form>
  );
}

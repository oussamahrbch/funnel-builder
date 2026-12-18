import { useState } from 'react';
import {
  Award,
  CheckCircle2,
  ChevronDown,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
  Zap,
} from 'lucide-react';
import type { Funnel, Order, PartialOrderDraft } from '../../types/funnel';
import { FALLBACK_PRODUCT_SVG } from '../../data/demoFunnels';
import {
  buildWhatsAppUrl,
  calcDiscountPercent,
  formatPrice,
} from '../../utils/format';
import { HeroVideo } from './HeroVideo';
import { OrderForm } from './OrderForm';
import { ThankYouView } from './ThankYouView';

interface FunnelViewProps {
  funnel: Funnel;
  sessionId: string;
  initialOrder?: Order | null;
  onOrderCompleted?: (order: Order) => void;
  onDraftChange?: (draft: PartialOrderDraft) => void;
  previewMode?: boolean;
}

function renderBenefitIcon(icon: string, color: string) {
  const props = { className: 'h-6 w-6', style: { color } };
  switch (icon) {
    case 'shield':
      return <ShieldCheck {...props} />;
    case 'truck':
      return <Truck {...props} />;
    case 'zap':
      return <Zap {...props} />;
    case 'award':
      return <Award {...props} />;
    default:
      return <Sparkles {...props} />;
  }
}

export function FunnelView({
  funnel,
  sessionId,
  initialOrder = null,
  onOrderCompleted,
  onDraftChange,
  previewMode = false,
}: FunnelViewProps) {
  const [submittedOrder, setSubmittedOrder] = useState<Order | null>(initialOrder);
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  if (submittedOrder) {
    return (
      <ThankYouView
        funnel={funnel}
        order={submittedOrder}
        onBackToFunnel={() => setSubmittedOrder(null)}
      />
    );
  }

  const discountPercent = calcDiscountPercent(funnel.price, funnel.oldPrice);
  const benefits = funnel.benefits.slice(0, 3);
  const reviews = funnel.reviews.slice(0, 6);
  const faqs = funnel.faqs.slice(0, 4);
  const whatsappDirectUrl = buildWhatsAppUrl(
    funnel.whatsappNumber,
    `مرحباً، لدي استفسار بخصوص ${funnel.productName}`
  );

  const handleOrder = (order: Order) => {
    setSubmittedOrder(order);
    if (onOrderCompleted) onOrderCompleted(order);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const scrollToTopForm = () => {
    const el = document.getElementById('order-form-top');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-slate-100 pb-20 sm:pb-8"
      style={
        {
          '--funnel-primary': funnel.primaryColor,
          '--funnel-secondary': funnel.secondaryColor,
        } as React.CSSProperties
      }
    >
      <div className="mx-auto max-w-lg bg-white shadow-2xl shadow-slate-300/60 min-h-screen">
        {/* 1. HERO VIDEO ON TOP */}
        <HeroVideo
          videoUrl={funnel.videoUrl}
          productPhotos={funnel.productPhotos}
          productName={funnel.productName}
          discountPercent={discountPercent}
          primaryColor={funnel.primaryColor}
        />

        {/* 2. HEADLINE + PRICE + OLD PRICE */}
        <section className="px-4 pt-5 pb-3">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-extrabold text-slate-700">
            <Sparkles className="h-3.5 w-3.5" style={{ color: funnel.primaryColor }} />
            <span>{funnel.productName || 'اسم المنتج'}</span>
          </div>

          <h1 className="mt-2.5 text-2xl sm:text-[26px] font-black leading-snug text-slate-900">
            {funnel.headline}
          </h1>

          {funnel.subheadline && (
            <p className="mt-1.5 text-sm font-medium text-slate-600 leading-relaxed">
              {funnel.subheadline}
            </p>
          )}

          {/* Price + Old Price row */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 border border-slate-200/80 px-4 py-3">
            <div className="flex items-baseline gap-2.5">
              <span
                className="text-3xl font-black tracking-tight"
                style={{ color: funnel.primaryColor }}
              >
                {formatPrice(funnel.price, funnel.currency)}
              </span>
              {funnel.oldPrice > funnel.price && (
                <span className="text-base font-bold text-slate-400 line-through">
                  {formatPrice(funnel.oldPrice, funnel.currency)}
                </span>
              )}
            </div>

            {discountPercent > 0 && (
              <span
                className="rounded-xl px-3 py-1 text-xs font-extrabold text-white"
                style={{ backgroundColor: funnel.secondaryColor }}
              >
                وفر {discountPercent}%
              </span>
            )}
          </div>

          {/* Prominent Free Delivery + COD Badges */}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <div className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3 py-2.5 text-sm font-black text-white shadow-sm">
              <Truck className="h-4 w-4 shrink-0" />
              <span>التوصيل مجاني</span>
            </div>
            <div className="flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-3 py-2.5 text-sm font-black text-white shadow-sm">
              <ShieldCheck className="h-4 w-4 shrink-0 text-amber-400" />
              <span>الدفع عند الاستلام</span>
            </div>
          </div>

          {funnel.deliveryText && (
            <div className="mt-2.5 flex items-center gap-2 rounded-xl bg-emerald-50/80 border border-emerald-200/80 px-3.5 py-2 text-xs font-bold text-emerald-800">
              <Truck className="h-4 w-4 shrink-0" />
              <span>{funnel.deliveryText}</span>
            </div>
          )}
        </section>

        {/* 3. ORDER FORM DIRECTLY UNDER VIDEO + HEADLINE/PRICE (NO SECTION BETWEEN) */}
        <section className="px-4 pb-6">
          <OrderForm
            funnel={funnel}
            instanceId="top"
            sessionId={sessionId}
            onOrderSubmitted={handleOrder}
            onDraftChange={onDraftChange}
            previewMode={previewMode}
          />
        </section>

        {/* PRODUCT PHOTOS GALLERY (if provided) */}
        {funnel.productPhotos.length > 0 && (
          <section className="border-t border-slate-100 bg-slate-50/60 px-4 py-6">
            <h2 className="mb-3 text-center text-lg font-black text-slate-900">
              صور حقيقية للمنتج
            </h2>
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <img
                src={funnel.productPhotos[activePhotoIdx] || funnel.productPhotos[0]}
                alt={funnel.productName}
                onError={(e) => {
                  e.currentTarget.src = FALLBACK_PRODUCT_SVG;
                }}
                className="h-72 w-full object-cover"
              />
            </div>
            {funnel.productPhotos.length > 1 && (
              <div className="mt-3 flex items-center justify-center gap-2">
                {funnel.productPhotos.map((photo, idx) => (
                  <button
                    key={`${photo}-${idx}`}
                    type="button"
                    onClick={() => setActivePhotoIdx(idx)}
                    className={`h-14 w-14 overflow-hidden rounded-xl border-2 transition ${
                      activePhotoIdx === idx
                        ? 'scale-105 shadow-md'
                        : 'border-slate-200 opacity-70 hover:opacity-100'
                    }`}
                    style={
                      activePhotoIdx === idx ? { borderColor: funnel.primaryColor } : undefined
                    }
                  >
                    <img
                      src={photo}
                      alt={`${funnel.productName} ${idx + 1}`}
                      onError={(e) => {
                        e.currentTarget.src = FALLBACK_PRODUCT_SVG;
                      }}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

        {/* 4. BENEFITS: 3 CARDS */}
        <section className="border-t border-slate-100 px-4 py-7">
          <div className="text-center mb-5">
            <span
              className="inline-block rounded-full px-3 py-1 text-[11px] font-extrabold"
              style={{
                backgroundColor: `${funnel.primaryColor}15`,
                color: funnel.primaryColor,
              }}
            >
              لماذا يفضله الجميع؟
            </span>
            <h2 className="mt-2 text-xl font-black text-slate-900">
              أهم مميزات {funnel.productName}
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3.5">
            {benefits.map((benefit, idx) => (
              <div
                key={benefit.id || idx}
                className="flex items-start gap-3.5 rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 transition hover:bg-white hover:shadow-md"
              >
                <div
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl"
                  style={{ backgroundColor: `${funnel.primaryColor}15` }}
                >
                  {renderBenefitIcon(benefit.icon, funnel.primaryColor)}
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">{benefit.title}</h3>
                  <p className="mt-1 text-xs font-medium text-slate-600 leading-relaxed">
                    {benefit.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 5. REVIEWS: 6 REVIEWS */}
        <section className="border-t border-slate-100 bg-slate-50/70 px-4 py-7">
          <div className="text-center mb-5">
            <div className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-800">
              <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
              <span>تقييم 4.9 / 5 من عملائنا</span>
            </div>
            <h2 className="mt-2 text-xl font-black text-slate-900">
              آراء وتجارب العملاء
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {reviews.map((review, idx) => (
              <div
                key={review.id || idx}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, starIdx) => (
                        <Star
                          key={starIdx}
                          className={`h-3.5 w-3.5 ${
                            starIdx < review.rating
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-slate-200'
                          }`}
                        />
                      ))}
                    </div>
                    {review.verified && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" />
                        شراء مؤكد
                      </span>
                    )}
                  </div>
                  <p className="mt-2.5 text-xs font-medium text-slate-700 leading-relaxed">
                    "{review.comment}"
                  </p>
                </div>

                <div className="mt-3 border-t border-slate-100 pt-2 flex items-center justify-between text-[11px] font-bold text-slate-500">
                  <span className="text-slate-900">{review.name}</span>
                  <span>{review.city}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 6. FAQ: 4 QUESTIONS */}
        <section className="border-t border-slate-100 px-4 py-7">
          <div className="text-center mb-5">
            <h2 className="text-xl font-black text-slate-900">الأسئلة الشائعة</h2>
            <p className="mt-1 text-xs font-semibold text-slate-500">
              كل ما تحتاج معرفته قبل تأكيد طلبك
            </p>
          </div>

          <div className="space-y-2.5">
            {faqs.map((faq, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div
                  key={faq.id || idx}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-right text-sm font-extrabold text-slate-900 hover:bg-slate-50"
                  >
                    <span>{faq.question}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-3 text-xs font-medium text-slate-600 leading-relaxed">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* 7. FINAL FORM AT BOTTOM */}
        <section
          className="border-t border-slate-200 px-4 py-7"
          style={{ backgroundColor: `${funnel.primaryColor}0a` }}
        >
          <div className="mb-4 text-center">
            <span
              className="inline-block rounded-full px-3 py-1 text-xs font-extrabold text-white"
              style={{ backgroundColor: funnel.secondaryColor }}
            >
              الكمية محدودة • اطلب الآن
            </span>
            <h2 className="mt-2 text-xl font-black text-slate-900">
              احجز طلبك الآن قبل انتهاء العرض
            </h2>
          </div>

          <OrderForm
            funnel={funnel}
            instanceId="bottom"
            sessionId={sessionId}
            onOrderSubmitted={handleOrder}
            onDraftChange={onDraftChange}
            previewMode={previewMode}
          />
        </section>

        {/* Minimal Footer */}
        <footer className="border-t border-slate-200 bg-slate-900 px-4 py-5 text-center text-xs text-slate-300">
          <p className="font-bold text-white">{funnel.productName}</p>
          <p className="mt-1 text-slate-400">
            الدفع عند الاستلام • توصيل سريع لجميع المدن
          </p>
          {whatsappDirectUrl && (
            <a
              href={whatsappDirectUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#25D366] px-4 py-1.5 text-xs font-extrabold text-white hover:brightness-95"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>تواصل معنا عبر واتساب</span>
            </a>
          )}
        </footer>
      </div>

      {/* Sticky Mobile Quick CTA */}
      {!previewMode && (
        <div className="fixed bottom-0 inset-x-0 z-30 border-t border-slate-200 bg-white/95 px-4 py-2.5 backdrop-blur-md sm:hidden">
          <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-bold text-slate-500 truncate max-w-[140px]">
                {funnel.productName}
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-base font-black" style={{ color: funnel.primaryColor }}>
                  {formatPrice(funnel.price, funnel.currency)}
                </span>
                {funnel.oldPrice > funnel.price && (
                  <span className="text-xs font-bold text-slate-400 line-through">
                    {formatPrice(funnel.oldPrice, funnel.currency)}
                  </span>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={scrollToTopForm}
              className="flex-1 rounded-xl py-2.5 px-4 text-sm font-black text-white shadow-md"
              style={{ backgroundColor: funnel.primaryColor }}
            >
              أطلب الآن
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

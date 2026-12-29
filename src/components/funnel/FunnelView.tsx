import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  ChevronDown,
  MessageCircle,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Star,
  Truck,
  Zap,
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import {
  DEFAULT_BACKGROUND_COLOR,
  DEFAULT_PRIMARY_COLOR,
  DEFAULT_SECONDARY_COLOR,
  DEFAULT_SECTION_ORDER,
  FALLBACK_PRODUCT_SVG,
} from '../../data/demoFunnels';
import type {
  Funnel,
  FunnelSectionId,
  Order,
  PartialOrderDraft,
} from '../../types/funnel';
import {
  calcDiscountPercent,
  formatPrice,
  getPublicFunnelPath,
} from '../../utils/format';
import { getFunnels } from '../../utils/storage';
import { SmartImage } from '../SmartImage';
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

function normalizeSectionOrder(order?: FunnelSectionId[]): FunnelSectionId[] {
  const base = Array.isArray(order) && order.length > 0 ? order : DEFAULT_SECTION_ORDER;
  const seen = new Set<FunnelSectionId>();
  const result: FunnelSectionId[] = [];
  for (const id of base) {
    if (DEFAULT_SECTION_ORDER.includes(id) && !seen.has(id)) {
      seen.add(id);
      result.push(id);
    }
  }
  for (const id of DEFAULT_SECTION_ORDER) {
    if (!seen.has(id)) {
      seen.add(id);
      result.push(id);
    }
  }
  return result;
}

export function FunnelView({
  funnel,
  sessionId,
  initialOrder = null,
  onOrderCompleted,
  onDraftChange,
  previewMode = false,
}: FunnelViewProps) {
  const { itemsCount, addToCart, setCartOpen } = useCart();
  const [submittedOrder, setSubmittedOrder] = useState<Order | null>(initialOrder);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [formInView, setFormInView] = useState(true);

  useEffect(() => {
    setSubmittedOrder(initialOrder);
  }, [funnel.id, initialOrder]);

  useEffect(() => {
    if (previewMode || submittedOrder || typeof IntersectionObserver === 'undefined') return;
    const formEl = document.getElementById('order-form-top');
    if (!formEl) return;
    const observer = new IntersectionObserver(
      ([entry]) => setFormInView(entry.isIntersecting),
      { threshold: 0.08 }
    );
    observer.observe(formEl);
    return () => observer.disconnect();
  }, [funnel.id, previewMode, submittedOrder]);

  // Arencia is the page the ads point to: it follows the Light Funnels look, without a video.
  const lfTheme = funnel.slug === 'arencia-vita-c';
  const primaryColor = lfTheme ? '#FD8D23' : funnel.primaryColor || DEFAULT_PRIMARY_COLOR;
  const secondaryColor = lfTheme ? '#FDAF28' : funnel.secondaryColor || DEFAULT_SECONDARY_COLOR;
  const backgroundColor = lfTheme ? '#FAF6EF' : funnel.backgroundColor || DEFAULT_BACKGROUND_COLOR;

  const displayPrice = Number(funnel.bundles?.price1 ?? funnel.price) || 0;
  const discountPercent = calcDiscountPercent(displayPrice, funnel.oldPrice);
  const benefits = funnel.benefits.slice(0, 3);
  const reviews = funnel.reviews.slice(0, 6);
  const faqs = funnel.faqs.slice(0, 4);
  const sectionOrder = useMemo(
    () => normalizeSectionOrder(funnel.sectionOrder),
    [funnel.sectionOrder]
  );

  const SKINCARE_SLUGS = new Set([
    'arencia-vita-c',
    'botox-bee',
    'cicaplast-cream',
    'retinal-celimax',
  ]);

  const relatedFunnels = useMemo(() => {
    const isSkincare = SKINCARE_SLUGS.has(funnel.slug);
    return getFunnels()
      .filter((f) => {
        if (f.status !== 'active' || f.id === funnel.id) return false;
        if (isSkincare) return SKINCARE_SLUGS.has(f.slug);
        return true;
      })
      .slice(0, 6);
  }, [funnel.id, funnel.slug]);

  const whatsappDigits = (funnel.whatsappNumber || '218935824129').replace(/\D/g, '') || '218935824129';
  const whatsappDisplay =
    whatsappDigits === '218935824129' ? '093-5824129' : `+${whatsappDigits}`;

  if (submittedOrder) {
    return (
      <ThankYouView
        funnel={{
          ...funnel,
          primaryColor,
          secondaryColor,
        }}
        order={submittedOrder}
        onBackToFunnel={() => setSubmittedOrder(null)}
      />
    );
  }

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
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const renderCompactHeadline = () => (
    <section className="px-4 pt-4 pb-1 text-[#483B36]" key="headline-price">
      <h1 className="text-xl font-bold leading-snug">{funnel.headline || funnel.productName}</h1>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <span className="text-2xl font-black italic">
          {formatPrice(displayPrice, funnel.currency)}
        </span>
        {funnel.oldPrice > displayPrice && (
          <span className="text-lg text-slate-400 line-through">
            {formatPrice(funnel.oldPrice, funnel.currency)}
          </span>
        )}
        {discountPercent > 0 && (
          <span className="rounded bg-[#FBF1DF] px-2 py-0.5 text-sm font-bold text-[#C77F0A]" dir="ltr">
            -{discountPercent}%
          </span>
        )}
      </div>
    </section>
  );

  const renderHeadlineAndPrice = () => lfTheme ? renderCompactHeadline() : (
    <section className="px-4 pt-5 pb-4" key="headline-price">
      <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-xs font-extrabold text-amber-800 mb-3">
        <Sparkles className="h-3.5 w-3.5" style={{ color: secondaryColor }} />
        <span>عرض خاص لفترة محدودة</span>
      </div>

      <h1 className="text-2xl sm:text-3xl font-black text-slate-900 leading-tight">
        {funnel.headline || funnel.productName}
      </h1>

      {funnel.subheadline && (
        <p className="mt-2 text-sm sm:text-base font-medium text-slate-600 leading-relaxed">
          {funnel.subheadline}
        </p>
      )}

      {/* Price + Old Price row */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 border border-slate-200/80 px-4 py-3">
        <div className="flex items-baseline gap-3">
          <span
            className="text-3xl font-black tracking-tight"
            style={{ color: primaryColor }}
          >
            {formatPrice(displayPrice, funnel.currency)}
          </span>
          {funnel.oldPrice > displayPrice && (
            <span className="text-lg font-bold text-slate-400 line-through">
              {formatPrice(funnel.oldPrice, funnel.currency)}
            </span>
          )}
        </div>

        {discountPercent > 0 && (
          <span
            className="rounded-xl px-3 py-1 text-xs font-extrabold text-white"
            style={{ backgroundColor: secondaryColor }}
          >
            وفّر {formatPrice(funnel.oldPrice - displayPrice, funnel.currency)}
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
        <div className="mt-2.5 flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200/80 px-3 py-2 text-xs font-bold text-emerald-800">
          <Truck className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{funnel.deliveryText}</span>
        </div>
      )}
    </section>
  );

  const isFormFirst = sectionOrder[0] === 'form';
  const isMediaFirst = sectionOrder[0] === 'media';

  const renderSection = (sectionId: FunnelSectionId, idx: number) => {
    switch (sectionId) {
      case 'media':
        if (lfTheme || (funnel.hideMediaSection && !isMediaFirst)) return null;
        return (
          <div key="media" data-section="media">
            <HeroVideo
              videoUrl={funnel.videoUrl}
              productPhotos={funnel.productPhotos}
              productName={funnel.productName}
              discountPercent={discountPercent}
              primaryColor={primaryColor}
              mediaMode={funnel.mediaMode}
            />
            {isMediaFirst && renderHeadlineAndPrice()}
          </div>
        );

      case 'form':
        return (
          <div key="form" data-section="form">
            {isFormFirst && renderHeadlineAndPrice()}
            <section className="px-4 pb-6 pt-2">
              <OrderForm
                funnel={{
                  ...funnel,
                  primaryColor,
                  secondaryColor,
                }}
                instanceId="top"
                sessionId={sessionId}
                onOrderSubmitted={handleOrder}
                onDraftChange={onDraftChange}
                previewMode={previewMode}
              />
            </section>
          </div>
        );

      case 'landing_images': {
        const imgs = funnel.landingImages || [];
        if (imgs.length === 0) return null;
        return (
          <section
            key="landing_images"
            data-section="landing_images"
            className="w-full bg-white p-0 m-0"
          >
            <div className="flex flex-col gap-0 w-full">
              {imgs.map((img, lIdx) => (
                <SmartImage
                  key={`${img.slice(0, 32)}-${lIdx}`}
                  src={img}
                  alt={`${funnel.productName} — ${lIdx + 1}`}
                  fallback={FALLBACK_PRODUCT_SVG}
                  className="block w-full h-auto"
                />
              ))}
            </div>
          </section>
        );
      }

      case 'benefits':
        return (
          <section
            key="benefits"
            data-section="benefits"
            className="border-t border-slate-100 px-4 py-7"
          >
            {idx === 0 && !isFormFirst && !isMediaFirst && renderHeadlineAndPrice()}
            <div className="text-center mb-5">
              <span
                className="inline-block rounded-full px-3 py-1 text-[11px] font-extrabold"
                style={{
                  backgroundColor: `${primaryColor}15`,
                  color: primaryColor,
                }}
              >
                لماذا يفضله الجميع؟
              </span>
              <h2 className="mt-2 text-xl font-black text-slate-900">
                أهم مميزات {funnel.productName}
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-3.5">
              {benefits.map((benefit, bIdx) => (
                <div
                  key={benefit.id || bIdx}
                  className="flex items-start gap-3.5 rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 transition hover:bg-white hover:shadow-md"
                >
                  <div
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl"
                    style={{ backgroundColor: `${primaryColor}15` }}
                  >
                    {renderBenefitIcon(benefit.icon, primaryColor)}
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
        );

      case 'reviews':
        return (
          <section
            key="reviews"
            data-section="reviews"
            className="border-t border-slate-100 bg-slate-50/70 px-4 py-7"
          >
            {idx === 0 && !isFormFirst && !isMediaFirst && renderHeadlineAndPrice()}
            <div className="text-center mb-5">
              <div className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-800">
                <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                <span>تقييم 4.9 / 5 من عملائنا</span>
              </div>
              <h2 className="mt-2 text-xl font-black text-slate-900">
                آراء وتجارب العملاء
              </h2>
            </div>

            {funnel.reviewImages && funnel.reviewImages.length > 0 && (
              <div className="mb-5 space-y-3">
                <p className="text-center text-xs font-bold text-slate-500">
                  لقطات حقيقية من تعليقات عملائنا
                </p>
                {funnel.reviewImages.map((img, imgIdx) => (
                  <div
                    key={`${img.slice(0, 32)}-${imgIdx}`}
                    className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs"
                  >
                    <SmartImage
                      src={img}
                      alt={`${funnel.productName} — رأي عميل ${imgIdx + 1}`}
                      fallback={FALLBACK_PRODUCT_SVG}
                      className="block w-full h-auto"
                    />
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {reviews.map((review, rIdx) => (
                <div
                  key={review.id || rIdx}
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
        );

      case 'faq':
        return (
          <React.Fragment key="faq">
            {funnel.slug === 'arencia-vita-c' && (
              <section
                data-section="seo-guide"
                className="border-t border-slate-100 bg-white px-4 py-7"
              >
                <div className="mb-5 text-center">
                  <span
                    className="inline-block rounded-full px-3 py-1 text-[11px] font-extrabold"
                    style={{
                      backgroundColor: `${primaryColor}15`,
                      color: primaryColor,
                    }}
                  >
                    دليل الشراء في ليبيا
                  </span>
                  <h2 className="mt-2 text-lg sm:text-xl font-black text-slate-900 leading-snug">
                    دليل سيروم أرينسيا فيتامين سي بوستر شوت في ليبيا
                    <span className="block text-xs font-bold text-slate-500 mt-1" dir="ltr">
                      Arencia Vitamin C Booster Shot (30ml)
                    </span>
                  </h2>
                </div>

                <div className="space-y-3 text-xs leading-relaxed text-slate-700">
                  <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
                    <h3 className="text-sm font-black text-slate-900 mb-1.5">
                      1. القوام وتجربة الاستخدام اليومي
                    </h3>
                    <ul className="space-y-1 list-disc pr-4 font-medium">
                      <li>قوام جل خفيف وسريع الامتصاص دون لزوجة مزعجة.</li>
                      <li>مناسب للبشرة الجافة والمختلطة والحساسة للاستخدام اليومي.</li>
                      <li>إمكانية المعاينة الخارجية عند الاستلام قبل دفع المبلغ للمندوب.</li>
                    </ul>
                  </div>

                  <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
                    <h3 className="text-sm font-black text-slate-900 mb-1.5">
                      2. المكونات وطريقة الاستعمال (صباحاً ومساءً)
                    </h3>
                    <p className="font-medium">
                      تركيبة تجميلية لطيفة تجمع بين فيتامين C المستقر (5%) والجلوتاثيون
                      والنياسيناميد، تساعد على منح إشراقة وترطيب عميق وتوحيد مظهر لون البشرة
                      وتقليل مظهر البقع الداكنة وآثار الإجهاد. تُوضع 2 إلى 3 قطرات على بشرة
                      نظيفة صباحاً أو مساءً قبل المرطب، مع واقي شمس نهاراً.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
                    <h3 className="text-sm font-black text-slate-900 mb-1.5">
                      3. التوصيل المجاني لجميع مدن ليبيا
                    </h3>
                    <p className="font-medium">
                      شحن مجاني بالكامل (0 د.ل) إلى طرابلس، بنغازي، مصراتة، الزاوية، زليتن،
                      الخمس، البيضاء، سبها، طبرق، غريان، أجدابيا وجميع المدن الليبية خلال
                      24–48 ساعة، مع الدفع نقداً عند الاستلام.
                    </p>
                  </div>
                </div>
              </section>
            )}

            <section
              data-section="faq"
              className="border-t border-slate-100 px-4 py-7"
            >
            {idx === 0 && !isFormFirst && !isMediaFirst && renderHeadlineAndPrice()}
            <div className="text-center mb-5">
              <h2 className="text-xl font-black text-slate-900">الأسئلة الشائعة</h2>
              <p className="mt-1 text-xs font-semibold text-slate-500">
                كل ما تحتاج معرفته قبل تأكيد طلبك
              </p>
            </div>

            <div className="space-y-2.5">
              {faqs.map((faq, fIdx) => {
                const isOpen = openFaqIdx === fIdx;
                return (
                  <div
                    key={faq.id || fIdx}
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(isOpen ? null : fIdx)}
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
          </React.Fragment>
        );

      case 'related':
        if (relatedFunnels.length === 0) return null;
        return (
          <section
            key="related"
            data-section="related"
            className="border-t border-slate-200 bg-slate-50/80 px-4 py-7"
          >
            <div className="mb-4 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-black text-slate-900">منتجات أخرى قد تعجبك</h2>
                <p className="text-[11px] font-bold text-slate-500">
                  توصيل مجاني لجميع المنتجات • اطلب أكثر من منتج في سلة واحدة
                </p>
              </div>
              {itemsCount > 0 && (
                <button
                  type="button"
                  onClick={() => setCartOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-black text-white shadow-sm"
                  style={{ backgroundColor: primaryColor }}
                >
                  <ShoppingCart className="h-3.5 w-3.5" />
                  <span>السلة ({itemsCount})</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              {relatedFunnels.map((item) => {
                const img = item.productPhotos[0] || FALLBACK_PRODUCT_SVG;
                const itemPrice = Number(item.bundles?.price1 ?? item.price) || 0;
                const itemColor = item.primaryColor || DEFAULT_PRIMARY_COLOR;
                return (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:shadow-md"
                  >
                    <Link
                      to={getPublicFunnelPath(item.slug)}
                      className="block group"
                    >
                      <div className="relative h-36 w-full bg-slate-100 overflow-hidden">
                        <img
                          src={img}
                          alt={item.productName}
                          loading="lazy"
                          decoding="async"
                          onError={(e) => {
                            e.currentTarget.src = FALLBACK_PRODUCT_SVG;
                          }}
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                        />
                        <span className="absolute bottom-2 right-2 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-black text-white shadow-xs">
                          توصيل مجاني
                        </span>
                      </div>
                      <div className="p-3 pb-1.5">
                        <h3 className="line-clamp-2 text-xs font-black text-slate-900 leading-snug">
                          {item.productName}
                        </h3>
                        <div className="mt-1.5 flex items-baseline gap-1.5">
                          <span className="text-sm font-black" style={{ color: itemColor }}>
                            {formatPrice(itemPrice, item.currency)}
                          </span>
                          {item.oldPrice > itemPrice && (
                            <span className="text-[11px] font-bold text-slate-400 line-through">
                              {formatPrice(item.oldPrice, item.currency)}
                            </span>
                          )}
                        </div>
                      </div>
                    </Link>

                    <div className="p-3 pt-2">
                      <button
                        type="button"
                        onClick={() => addToCart(item, 1, false)}
                        className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 py-2 px-2.5 text-xs font-extrabold text-slate-900 transition hover:bg-amber-50 hover:border-amber-300"
                      >
                        <ShoppingCart className="h-3.5 w-3.5" style={{ color: itemColor }} />
                        <span>أضف للسلة</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );
    }
  };

  return (
    <div
      dir="rtl"
      className="min-h-screen pb-24"
      style={
        {
          backgroundColor,
          '--funnel-primary': primaryColor,
          '--funnel-secondary': secondaryColor,
        } as React.CSSProperties
      }
    >
      <div className="mx-auto max-w-lg bg-white shadow-sm sm:my-4 sm:rounded-3xl sm:overflow-hidden sm:border sm:border-amber-900/10">
        {/* Compact Top Bar */}
        {(!lfTheme || itemsCount > 0) && <div
          className="flex items-center justify-between gap-2 px-4 py-2.5 text-white text-xs font-extrabold"
          style={{ backgroundColor: primaryColor }}
        >
          <span className="truncate">{funnel.productName}</span>
          <div className="flex items-center gap-2 shrink-0">
            <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px]">
              توصيل مجاني
            </span>
            {!previewMode && itemsCount > 0 && (
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-0.5 text-[11px] font-black text-slate-950"
              >
                <ShoppingCart className="h-3 w-3" />
                <span>{itemsCount}</span>
              </button>
            )}
          </div>
        </div>}

        {/* Dynamic Sections Based on Builder Section Order (Single Order Form) */}
        {sectionOrder.map((secId, idx) => renderSection(secId, idx))}

        {/* Compliant Store Footer */}
        <footer className="border-t border-slate-200 bg-slate-900 px-5 py-7 text-center text-xs text-slate-300 space-y-4">
          <div>
            <p className="text-sm font-black text-white">Skin Care Libya</p>
            <p className="mt-1 font-semibold text-slate-300">
              <bdi>{funnel.productName}</bdi>
            </p>
            <p className="mt-1 text-slate-400">
              الدفع عند الاستلام • توصيل مجاني لجميع مدن ليبيا (24–48 ساعة)
            </p>
          </div>

          <div className="flex justify-center">
            <a
              href={`https://wa.me/${whatsappDigits}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white transition hover:bg-emerald-500"
            >
              <MessageCircle className="h-4 w-4" />
              <span>دعم واتساب:</span>
              <span dir="ltr">{whatsappDisplay}</span>
            </a>
          </div>

          <nav
            aria-label="روابط السياسات"
            className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-t border-white/10 pt-4 text-[11px] font-bold text-slate-300"
          >
            <Link to="/privacy" className="hover:text-white underline-offset-4 hover:underline">
              سياسة الخصوصية
            </Link>
            <Link to="/shipping" className="hover:text-white underline-offset-4 hover:underline">
              الشحن والتوصيل
            </Link>
            <Link to="/returns" className="hover:text-white underline-offset-4 hover:underline">
              الاستبدال والاسترجاع
            </Link>
            <Link to="/contact" className="hover:text-white underline-offset-4 hover:underline">
              اتصل بنا
            </Link>
          </nav>

          <p className="text-[10px] text-slate-500">
            © {new Date().getFullYear()} Skin Care Libya — جميع الحقوق محفوظة
          </p>
        </footer>
      </div>

      {/* Smart Bottom Sticky Banner — hides over Order Form, appears on scroll */}
      {!previewMode && (
        <div
          dir="rtl"
          className={`fixed bottom-0 inset-x-0 z-40 border-t-2 bg-white/95 px-4 py-2.5 shadow-[0_-6px_24px_rgba(0,0,0,0.09)] backdrop-blur-md transition-all duration-200 ${
            formInView ? 'translate-y-full opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'
          }`}
          style={{ borderColor: `${primaryColor}25` }}
        >
          <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
            {/* RIGHT side in RTL: Big 'اطلب الآن' button + optional Cart badge */}
            <div className="flex flex-1 items-center gap-2">
              <button
                type="button"
                onClick={scrollToTopForm}
                className="flex-1 rounded-xl py-3 px-5 text-sm sm:text-base font-black text-white shadow-lg transition hover:opacity-95 active:scale-[0.99]"
                style={{ backgroundColor: primaryColor }}
              >
                اطلب الآن
              </button>
              {itemsCount > 0 && (
                <button
                  type="button"
                  onClick={() => setCartOpen(true)}
                  className="inline-flex h-11 items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-black text-slate-800 hover:bg-slate-100"
                  aria-label="عرض السلة"
                >
                  <ShoppingCart className="h-4 w-4" style={{ color: primaryColor }} />
                  <span>{itemsCount}</span>
                </button>
              )}
            </div>

            {/* LEFT side in RTL: 'التوصيل مجاني' + price */}
            <div className="text-left shrink-0">
              <div className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-black text-white">
                <Truck className="h-3 w-3" />
                <span>التوصيل مجاني</span>
              </div>
              <div className="mt-0.5 flex items-baseline justify-end gap-1.5">
                <span className="text-base sm:text-lg font-black" style={{ color: primaryColor }}>
                  {formatPrice(displayPrice, funnel.currency)}
                </span>
                {funnel.oldPrice > displayPrice && (
                  <span className="text-xs font-bold text-slate-400 line-through">
                    {formatPrice(funnel.oldPrice, funnel.currency)}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

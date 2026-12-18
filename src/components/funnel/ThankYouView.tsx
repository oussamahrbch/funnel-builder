import { CheckCircle2, MessageCircle, PackageCheck, Truck } from 'lucide-react';
import type { Funnel, Order } from '../../types/funnel';
import { buildWhatsAppUrl, formatPrice } from '../../utils/format';

interface ThankYouViewProps {
  funnel: Funnel;
  order: Order;
  onBackToFunnel?: () => void;
}

export function ThankYouView({ funnel, order, onBackToFunnel }: ThankYouViewProps) {
  const whatsappMessage = [
    `مرحباً، قمت بإرسال طلب جديد عبر صفحة ${funnel.productName}:`,
    `رقم الطلب: ${order.id}`,
    `الاسم: ${order.customerName}`,
    `الهاتف: ${order.phone}`,
    `المدينة: ${order.city}`,
    `الكمية: ${order.quantity}`,
    order.orderBumpIncluded
      ? `عرض إضافي: نعم (${formatPrice(order.orderBumpPrice, order.currency)})`
      : null,
    `المجموع: ${formatPrice(order.total, order.currency)}`,
  ]
    .filter(Boolean)
    .join('\n');

  const whatsappUrl = buildWhatsAppUrl(funnel.whatsappNumber, whatsappMessage);

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4">
      <div className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xl animate-fade-in-up">
        <div className="flex flex-col items-center text-center">
          <div
            className="flex h-20 w-20 items-center justify-center rounded-full text-white shadow-lg animate-check-pop"
            style={{ backgroundColor: funnel.primaryColor }}
          >
            <CheckCircle2 className="h-11 w-11" />
          </div>

          <h1 className="mt-5 text-3xl font-black text-slate-900">
            {funnel.thankYouTitle || 'شكرا طلبك تم'}
          </h1>
          <p className="mt-2 text-sm font-semibold text-slate-600 leading-relaxed">
            {funnel.thankYouSubtitle}
          </p>

          <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-slate-100 px-3.5 py-1.5 text-xs font-extrabold text-slate-700">
            <PackageCheck className="h-4 w-4 text-emerald-600" />
            <span dir="ltr">#{order.id}</span>
          </div>
        </div>

        {/* Order Summary */}
        <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 space-y-3">
          <h2 className="text-sm font-extrabold text-slate-900 border-b border-slate-200 pb-2.5">
            ملخص الطلب
          </h2>

          <div className="space-y-2 text-sm">
            <div className="flex justify-between gap-3">
              <span className="text-slate-500 font-semibold">المنتج</span>
              <span className="font-bold text-slate-900 text-left">{order.productName}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-slate-500 font-semibold">العميل</span>
              <span className="font-bold text-slate-900">{order.customerName}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-slate-500 font-semibold">رقم الهاتف</span>
              <span className="font-bold text-slate-900" dir="ltr">
                {order.phone}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-slate-500 font-semibold">المدينة والعنوان</span>
              <span className="font-bold text-slate-900 text-left">
                {order.address || order.city}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-slate-500 font-semibold">الكمية</span>
              <span className="font-bold text-slate-900">{order.quantity}</span>
            </div>

            {order.orderBumpIncluded && (
              <div className="flex justify-between gap-3 text-amber-800">
                <span className="font-semibold">العرض الإضافي</span>
                <span className="font-bold">
                  + {formatPrice(order.orderBumpPrice, order.currency)}
                </span>
              </div>
            )}

            <div className="border-t border-slate-200 pt-2.5 flex justify-between items-center text-base font-black">
              <span className="text-slate-900">المجموع عند الاستلام</span>
              <span style={{ color: funnel.primaryColor }}>
                {formatPrice(order.total, order.currency)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-bold text-emerald-800">
            <Truck className="h-4 w-4 shrink-0" />
            <span>{funnel.deliveryText}</span>
          </div>
        </div>

        {/* WhatsApp CTA */}
        <div className="mt-6 space-y-3">
          {whatsappUrl ? (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-2.5 rounded-2xl bg-[#25D366] py-3.5 px-5 text-base font-black text-white shadow-lg shadow-emerald-500/25 transition hover:brightness-95"
            >
              <MessageCircle className="h-5 w-5" />
              <span>تأكيد الطلب عبر واتساب</span>
            </a>
          ) : (
            <div className="rounded-xl bg-slate-100 px-4 py-3 text-center text-xs font-bold text-slate-600">
              سيتصل بك فريقنا على رقم هاتفك لتأكيد التوصيل.
            </div>
          )}

          {onBackToFunnel && (
            <button
              type="button"
              onClick={onBackToFunnel}
              className="w-full rounded-xl border border-slate-200 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              العودة إلى صفحة المنتج
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

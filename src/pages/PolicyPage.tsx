import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  MapPin,
  MessageCircle,
  Phone,
  RefreshCw,
  ShieldCheck,
  Truck,
} from 'lucide-react';

export type PolicyPageType = 'privacy' | 'shipping' | 'returns' | 'contact';

const WHATSAPP_DIGITS = '218935824129';
const WHATSAPP_DISPLAY = '093-5824129';
const PRIMARY_COLOR = '#55702C';

const PAGE_META: Record<PolicyPageType, { title: string; subtitle: string }> = {
  privacy: {
    title: 'سياسة الخصوصية',
    subtitle: 'كيف نحمي بياناتك الشخصية عند الطلب من متجر Skin Care Libya',
  },
  shipping: {
    title: 'سياسة الشحن والتوصيل في ليبيا',
    subtitle: 'توصيل مجاني لجميع المدن الليبية والدفع نقداً عند الاستلام',
  },
  returns: {
    title: 'سياسة الاستبدال والاسترجاع',
    subtitle: 'حق المعاينة عند الاستلام وضمان استبدال واضح عبر واتساب',
  },
  contact: {
    title: 'اتصل بنا — خدمة عملاء ليبيا',
    subtitle: 'فريقنا جاهز للرد على استفساراتك وتأكيد الطلبات يومياً',
  },
};

export function PolicyPage({ type }: { type: PolicyPageType }) {
  const meta = PAGE_META[type];

  useEffect(() => {
    document.title = `${meta.title} — Skin Care Libya`;
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [meta.title]);

  return (
    <div dir="rtl" className="min-h-screen bg-[#F6F6EC] text-slate-900">
      <div className="mx-auto max-w-2xl px-4 py-6 sm:py-10">
        {/* Top bar */}
        <header
          className="flex items-center justify-between gap-3 rounded-2xl px-4 py-3 text-white shadow-sm"
          style={{ backgroundColor: PRIMARY_COLOR }}
        >
          <span className="text-sm font-black">Skin Care Libya</span>
          <div className="flex items-center gap-2 text-xs font-bold">
            <Link
              to="/funnel/arencia-vita-c/"
              className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 hover:bg-white/25"
            >
              <ArrowRight className="h-3.5 w-3.5" />
              <span>صفحة المنتج</span>
            </Link>
            <Link
              to="/"
              className="rounded-full bg-white/15 px-3 py-1 hover:bg-white/25"
            >
              المتجر
            </Link>
          </div>
        </header>

        {/* Main Card */}
        <main className="mt-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <h1 className="text-2xl font-black text-slate-900">{meta.title}</h1>
            <p className="mt-1.5 text-sm font-medium text-slate-600">{meta.subtitle}</p>
          </div>

          {type === 'privacy' && (
            <div className="space-y-4 text-sm leading-relaxed text-slate-700">
              <div className="flex items-start gap-3 rounded-2xl bg-slate-50 p-4 border border-slate-200/80">
                <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-700 mt-0.5" />
                <p className="font-semibold">
                  نلتزم في متجر Skin Care Libya بحماية خصوصية عميلاتنا وعدم بيع أو مشاركة
                  بياناتك مع أي جهة تسويقية خارجية.
                </p>
              </div>
              <section className="space-y-2">
                <h2 className="text-base font-black text-slate-900">1. المعلومات التي نجمعها</h2>
                <p>
                  عند تقديم طلب، نجمع فقط المعلومات الضرورية لتوصيل طلبك: الاسم الكامل، رقم
                  الهاتف الليبي، المدينة، والعنوان التفصيلي.
                </p>
              </section>
              <section className="space-y-2">
                <h2 className="text-base font-black text-slate-900">2. كيف نستخدم هذه البيانات؟</h2>
                <ul className="list-disc pr-5 space-y-1">
                  <li>التواصل معكِ لتأكيد الطلب وتفاصيل العنوان.</li>
                  <li>تسليم الطلب عبر شركة التوصيل المعتمدة داخل ليبيا.</li>
                  <li>تقديم خدمة الدعم والاستبدال عند الحاجة.</li>
                </ul>
              </section>
              <section className="space-y-2">
                <h2 className="text-base font-black text-slate-900">3. الدفع الآمن</h2>
                <p>
                  لا نطلب أي بيانات بطاقات بنكية أو أرقام سرية عبر الموقع؛ جميع الطلبات بنظام
                  الدفع نقداً عند الاستلام.
                </p>
              </section>
              <section className="space-y-2">
                <h2 className="text-base font-black text-slate-900">4. ملفات تعريف الارتباط (Cookies)</h2>
                <p>
                  نستخدم ملفات تعريف الارتباط الأساسية لتحسين تجربة التصفح وقياس أداء المتجر
                  والإعلانات بشكل مجهول ومجمّع.
                </p>
              </section>
              <section className="space-y-2">
                <h2 className="text-base font-black text-slate-900">5. طلب تعديل أو حذف بياناتك</h2>
                <p>
                  يمكنكِ في أي وقت طلب تعديل أو حذف بيانات طلبكِ بالتواصل معنا عبر واتساب:{' '}
                  <a
                    href={`https://wa.me/${WHATSAPP_DIGITS}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold text-emerald-700 underline"
                    dir="ltr"
                  >
                    {WHATSAPP_DISPLAY}
                  </a>
                  .
                </p>
              </section>
            </div>
          )}

          {type === 'shipping' && (
            <div className="space-y-4 text-sm leading-relaxed text-slate-700">
              <div className="flex items-start gap-3 rounded-2xl bg-emerald-50 p-4 border border-emerald-200">
                <Truck className="h-5 w-5 shrink-0 text-emerald-700 mt-0.5" />
                <p className="font-bold text-emerald-900">
                  التوصيل مجاني بالكامل (0 د.ل) لجميع مدن ليبيا بدون أي رسوم مخفية.
                </p>
              </div>
              <section className="space-y-2">
                <h2 className="text-base font-black text-slate-900">1. المناطق المغطاة</h2>
                <p>
                  نوصّل إلى كافة المدن والمناطق الليبية: طرابلس، بنغازي، مصراتة، الزاوية،
                  زليتن، الخمس، البيضاء، سبها، طبرق، درنة، غريان، أجدابيا، سرت، صبراتة،
                  صرمان، تاجوراء، جنزور وباقي البلديات.
                </p>
              </section>
              <section className="space-y-2">
                <h2 className="text-base font-black text-slate-900">2. مدة التوصيل</h2>
                <ul className="list-disc pr-5 space-y-1">
                  <li>داخل طرابلس الكبرى: خلال 24 ساعة عادةً.</li>
                  <li>باقي المدن الليبية: خلال 24 إلى 48 ساعة عمل بعد تأكيد الطلب هاتفياً.</li>
                </ul>
              </section>
              <section className="space-y-2">
                <h2 className="text-base font-black text-slate-900">3. طريقة الدفع</h2>
                <p>
                  الدفع نقداً عند الاستلام مباشرة لمندوب التوصيل بعد وصول طلبكِ إلى باب منزلك.
                </p>
              </section>
              <section className="space-y-2">
                <h2 className="text-base font-black text-slate-900">4. متابعة الطلب</h2>
                <p>
                  للاستفسار عن حالة الشحنة أو تعديل وقت الاستلام، راسلينا على واتساب:{' '}
                  <a
                    href={`https://wa.me/${WHATSAPP_DIGITS}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold text-emerald-700 underline"
                    dir="ltr"
                  >
                    {WHATSAPP_DISPLAY}
                  </a>
                  .
                </p>
              </section>
            </div>
          )}

          {type === 'returns' && (
            <div className="space-y-4 text-sm leading-relaxed text-slate-700">
              <div className="flex items-start gap-3 rounded-2xl bg-amber-50 p-4 border border-amber-200">
                <RefreshCw className="h-5 w-5 shrink-0 text-amber-700 mt-0.5" />
                <p className="font-bold text-amber-900">
                  حقكِ مضمون: يمكنكِ معاينة المنتج خارجياً والتأكد من سلامته وختمه عند
                  الاستلام قبل الدفع.
                </p>
              </div>
              <section className="space-y-2">
                <h2 className="text-base font-black text-slate-900">1. شروط الاستبدال أو الاسترجاع</h2>
                <ul className="list-disc pr-5 space-y-1">
                  <li>
                    يمكن طلب الاستبدال أو الاسترجاع خلال 7 أيام من تاريخ الاستلام إذا وصل
                    المنتج تالفاً أو مختلفاً عن الطلب.
                  </li>
                  <li>
                    لأسباب تتعلق بالصحة والسلامة، يُشترط لمنتجات العناية بالبشرة أن تكون في
                    حالتها الأصلية وغير مفتوحة أو مستخدمة.
                  </li>
                </ul>
              </section>
              <section className="space-y-2">
                <h2 className="text-base font-black text-slate-900">2. كيف أقدّم طلب استبدال؟</h2>
                <p>
                  تواصلي معنا مباشرة عبر واتساب على الرقم{' '}
                  <a
                    href={`https://wa.me/${WHATSAPP_DIGITS}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold text-emerald-700 underline"
                    dir="ltr"
                  >
                    {WHATSAPP_DISPLAY}
                  </a>{' '}
                  مع إرسال رقم الطلب أو رقم الهاتف وصورة المنتج، وسيقوم فريقنا بالمعالجة
                  والتنسيق معكِ خلال 24 ساعة.
                </p>
              </section>
            </div>
          )}

          {type === 'contact' && (
            <div className="space-y-4 text-sm leading-relaxed text-slate-700">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-1.5">
                  <div className="flex items-center gap-2 font-black text-slate-900">
                    <Phone className="h-4 w-4 text-emerald-700" />
                    <span>الهاتف / واتساب</span>
                  </div>
                  <p className="font-extrabold text-base text-slate-900" dir="ltr">
                    +218 93-5824129
                  </p>
                  <p className="text-xs text-slate-500">محلياً: {WHATSAPP_DISPLAY}</p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-1.5">
                  <div className="flex items-center gap-2 font-black text-slate-900">
                    <Clock className="h-4 w-4 text-emerald-700" />
                    <span>ساعات العمل</span>
                  </div>
                  <p className="font-bold text-slate-800">يومياً من 09:00 إلى 22:00</p>
                  <p className="text-xs text-slate-500">بتوقيت ليبيا</p>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-1.5">
                <div className="flex items-center gap-2 font-black text-slate-900">
                  <MapPin className="h-4 w-4 text-emerald-700" />
                  <span>نطاق الخدمة</span>
                </div>
                <p className="font-medium">
                  ليبيا — شحن مجاني إلى طرابلس، بنغازي، مصراتة، الزاوية وكافة المدن الليبية.
                </p>
              </div>

              <a
                href={`https://wa.me/${WHATSAPP_DIGITS}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 py-3.5 text-sm font-black text-white shadow-md transition hover:bg-emerald-500"
              >
                <MessageCircle className="h-5 w-5" />
                <span>راسلينا الآن على واتساب</span>
              </a>
            </div>
          )}
        </main>

        {/* Footer links */}
        <footer className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs font-bold text-slate-600">
          <Link to="/privacy" className="hover:text-slate-900 hover:underline">
            سياسة الخصوصية
          </Link>
          <Link to="/shipping" className="hover:text-slate-900 hover:underline">
            الشحن والتوصيل
          </Link>
          <Link to="/returns" className="hover:text-slate-900 hover:underline">
            الاستبدال والاسترجاع
          </Link>
          <Link to="/contact" className="hover:text-slate-900 hover:underline">
            اتصل بنا
          </Link>
        </footer>
      </div>
    </div>
  );
}

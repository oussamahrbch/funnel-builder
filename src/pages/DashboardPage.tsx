import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Copy,
  Edit3,
  ExternalLink,
  Layers,
  Package,
  Plus,
  RotateCcw,
  Search,
  Share2,
  ShoppingBag,
  ShoppingCart,
  Trash2,
  TrendingUp,
  CalendarCheck,
  CheckCircle2,
  FileSpreadsheet,
} from 'lucide-react';
import { AdminLayout } from '../components/AdminLayout';
import { useToast } from '../components/Toast';
import { FALLBACK_PRODUCT_SVG } from '../data/demoFunnels';
import type { AbandonedCart, Funnel, Order } from '../types/funnel';
import {
  formatPrice,
  getFullPublicFunnelUrl,
  getPublicFunnelPath,
  isToday,
} from '../utils/format';
import {
  deleteFunnel,
  duplicateFunnel,
  encodeFunnelToQuery,
  getFunnels,
  getOrders,
  restoreDemoFunnel,
} from '../utils/storage';
import { getAbandonedCarts } from '../utils/abandonedCart';

export function DashboardPage() {
  const { showToast } = useToast();
  const [funnels, setFunnels] = useState<Funnel[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [abandonedCarts, setAbandonedCarts] = useState<AbandonedCart[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'draft'>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const reloadData = () => {
    setFunnels(getFunnels());
    setOrders(getOrders());
    setAbandonedCarts(getAbandonedCarts(false));
  };

  useEffect(() => {
    reloadData();
  }, []);

  const ordersToday = useMemo(
    () => orders.filter((o) => isToday(o.createdAt)).length,
    [orders]
  );

  const totalRevenue = useMemo(
    () => orders.reduce((sum, o) => sum + (Number(o.total) || 0), 0),
    [orders]
  );

  const defaultCurrency = funnels[0]?.currency || orders[0]?.currency || 'درهم';

  const filteredFunnels = useMemo(() => {
    const q = search.trim().toLowerCase();
    return funnels.filter((f) => {
      if (statusFilter !== 'all' && f.status !== statusFilter) return false;
      if (!q) return true;
      return (
        f.name.toLowerCase().includes(q) ||
        f.productName.toLowerCase().includes(q) ||
        f.slug.toLowerCase().includes(q)
      );
    });
  }, [funnels, search, statusFilter]);

  const handleCopySlugLink = async (slug: string) => {
    const url = getFullPublicFunnelUrl(slug);
    try {
      await navigator.clipboard.writeText(url);
      showToast('تم نسخ رابط الفانيل بنجاح');
    } catch {
      showToast(url, 'info');
    }
  };

  const handleCopyPortableLink = async (funnel: Funnel) => {
    const baseUrl = getFullPublicFunnelUrl(funnel.slug);
    const cfg = encodeFunnelToQuery(funnel);
    const url = cfg ? `${baseUrl}?cfg=${cfg}` : baseUrl;
    try {
      await navigator.clipboard.writeText(url);
      showToast('تم نسخ رابط المشاركة (يعمل على أي جهاز)');
    } catch {
      showToast('تعذر النسخ التلقائي', 'error');
    }
  };

  const handleDuplicate = (id: string) => {
    const copy = duplicateFunnel(id);
    if (copy) {
      reloadData();
      showToast(`تم تكرار الفانيل: ${copy.name}`);
    }
  };

  const handleDelete = (id: string) => {
    deleteFunnel(id);
    setConfirmDeleteId(null);
    reloadData();
    showToast('تم حذف الفانيل', 'info');
  };

  const handleRestoreDemo = () => {
    restoreDemoFunnel();
    reloadData();
    showToast('تمت استعادة الفانيل التجريبي بنجاح');
  };

  return (
    <AdminLayout
      headerRight={
        <Link
          to="/builder"
          className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-xs sm:text-sm font-extrabold text-white shadow-md shadow-teal-700/20 transition hover:bg-teal-800"
        >
          <Plus className="h-4 w-4" />
          <span>+ Create New Funnel</span>
        </Link>
      }
    >
      {/* Hero Banner */}
      <div className="mb-6 flex flex-col gap-4 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-black text-slate-900">لوحة التحكم — Funnel Builder</h1>
          <p className="mt-1 text-sm font-medium text-slate-600">
            أنشئ فانيلز مبيعات عالية التحويل لأي منتج بدون كود، وتابع الطلبات والسلات المتروكة من مكان واحد.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/products"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-100"
          >
            <Package className="h-4 w-4 text-teal-700" />
            <span>المنتجات</span>
          </Link>
          <Link
            to="/orders"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-100"
          >
            <ShoppingBag className="h-4 w-4 text-teal-700" />
            <span>عرض كل الطلبات</span>
          </Link>
          <Link
            to="/builder"
            className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-extrabold text-white shadow-lg shadow-teal-700/25 hover:bg-teal-800"
          >
            <Plus className="h-4 w-4" />
            <span>+ إنشاء فانيل جديد</span>
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="mb-7 grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">طلبات اليوم</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <CalendarCheck className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-2.5 text-3xl font-black text-slate-900" data-testid="stat-orders-today">
            {ordersToday}
          </div>
          <div className="mt-1 text-[11px] font-semibold text-emerald-700">
            محدث لحظياً من كل الفانيلز
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">إجمالي الطلبات</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
              <ShoppingBag className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-2.5 text-3xl font-black text-slate-900" data-testid="stat-total-orders">
            {orders.length}
          </div>
          <div className="mt-1 text-[11px] font-semibold text-slate-500">
            عبر {funnels.length} فانيل
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">إجمالي المبيعات</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <TrendingUp className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-2.5 text-2xl sm:text-3xl font-black text-slate-900">
            {formatPrice(totalRevenue, defaultCurrency)}
          </div>
          <div className="mt-1 text-[11px] font-semibold text-slate-500">
            قيمة الطلبات المسجلة
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">السلات المتروكة</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <ShoppingCart className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-2.5 text-3xl font-black text-slate-900">
            {abandonedCarts.length}
          </div>
          <div className="mt-1 text-[11px] font-semibold text-amber-700">
            جاهزة للاسترجاع عبر واتساب
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Layers className="h-5 w-5 text-teal-700" />
          <h2 className="text-lg font-black text-slate-900">
            قائمة الفانيلز ({filteredFunnels.length})
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:w-64">
            <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث بالاسم أو المنتج أو slug..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-9 pl-3 text-sm font-medium text-slate-900 outline-none focus:border-teal-700"
            />
          </div>

          <div className="flex rounded-xl border border-slate-200 bg-white p-1 text-xs font-bold">
            {(
              [
                { id: 'all', label: 'الكل' },
                { id: 'active', label: 'نشط' },
                { id: 'draft', label: 'مسودة' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`rounded-lg px-3 py-1.5 transition ${
                  statusFilter === tab.id
                    ? 'bg-teal-700 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Funnels Grid */}
      {filteredFunnels.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-white p-10 text-center">
          <Layers className="mx-auto h-10 w-10 text-slate-400" />
          <h3 className="mt-3 text-lg font-extrabold text-slate-900">
            لا توجد فانيلز مطابقة
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            ابدأ بإنشاء أول فانيل لمنتجك أو استعد الفانيل التجريبي للتجربة الفورية.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link
              to="/builder"
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-extrabold text-white hover:bg-teal-800"
            >
              <Plus className="h-4 w-4" />
              <span>+ إنشاء فانيل جديد</span>
            </Link>
            <button
              type="button"
              onClick={handleRestoreDemo}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-100"
            >
              <RotateCcw className="h-4 w-4" />
              <span>استعادة الفانيل التجريبي</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredFunnels.map((funnel) => {
            const funnelOrders = orders.filter(
              (o) => o.funnelId === funnel.id || o.funnelSlug === funnel.slug
            );
            const funnelAbandoned = abandonedCarts.filter(
              (c) => c.funnelId === funnel.id || c.funnelSlug === funnel.slug
            );
            const cover = funnel.productPhotos[0] || FALLBACK_PRODUCT_SVG;

            return (
              <div
                key={funnel.id}
                className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:shadow-md"
              >
                <div>
                  <div className="relative h-40 w-full bg-slate-100 overflow-hidden">
                    <img
                      src={cover}
                      alt={funnel.productName}
                      onError={(e) => {
                        e.currentTarget.src = FALLBACK_PRODUCT_SVG;
                      }}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent" />
                    <div className="absolute top-3 right-3 flex items-center gap-1.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                          funnel.status === 'active'
                            ? 'bg-emerald-500 text-white'
                            : 'bg-slate-700 text-white'
                        }`}
                      >
                        {funnel.status === 'active' ? 'نشط' : 'مسودة'}
                      </span>
                      {funnel.orderBump.enabled && (
                        <span className="rounded-full bg-amber-500 px-2.5 py-0.5 text-[11px] font-extrabold text-white">
                          Order Bump
                        </span>
                      )}
                    </div>

                    <div className="absolute bottom-3 right-3 left-3 flex items-end justify-between text-white">
                      <div>
                        <div className="text-base font-black leading-tight">{funnel.name}</div>
                        <div className="text-xs font-medium text-slate-200">
                          {funnel.productName}
                        </div>
                      </div>
                      <div className="text-left shrink-0">
                        <div className="text-base font-black">
                          {formatPrice(funnel.price, funnel.currency)}
                        </div>
                        {funnel.oldPrice > funnel.price && (
                          <div className="text-[11px] line-through text-slate-300">
                            {formatPrice(funnel.oldPrice, funnel.currency)}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="p-4 space-y-3">
                    {/* Slug link */}
                    <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 border border-slate-200/80 px-3 py-2">
                      <Link
                        to={getPublicFunnelPath(funnel.slug)}
                        dir="ltr"
                        className="truncate text-xs font-bold text-teal-700 hover:underline"
                      >
                        /funnel/{funnel.slug}
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleCopySlugLink(funnel.slug)}
                        className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-2 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                        title="نسخ رابط الفانيل"
                      >
                        <Copy className="h-3 w-3" />
                        <span>نسخ</span>
                      </button>
                    </div>

                    {/* Funnel metrics & integrations */}
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="rounded-xl bg-slate-50 p-2">
                        <div className="text-[11px] font-semibold text-slate-500">الطلبات</div>
                        <div className="text-sm font-black text-slate-900">
                          {funnelOrders.length}
                        </div>
                      </div>
                      <div className="rounded-xl bg-slate-50 p-2">
                        <div className="text-[11px] font-semibold text-slate-500">متروكة</div>
                        <div className="text-sm font-black text-amber-700">
                          {funnelAbandoned.length}
                        </div>
                      </div>
                      <div className="rounded-xl bg-slate-50 p-2 flex flex-col items-center justify-center">
                        <div className="text-[11px] font-semibold text-slate-500">الربط</div>
                        <div className="mt-0.5 flex items-center gap-1.5">
                          <span
                            title={funnel.metaPixelId ? `Pixel: ${funnel.metaPixelId}` : 'بدون Pixel'}
                            className={`inline-flex items-center gap-0.5 text-[10px] font-extrabold ${
                              funnel.metaPixelId ? 'text-blue-600' : 'text-slate-400'
                            }`}
                          >
                            <CheckCircle2 className="h-3 w-3" />
                            Pixel
                          </span>
                          <span
                            title={funnel.sheetUrl ? 'مربوط بـ Google Sheet' : 'بدون Sheet'}
                            className={`inline-flex items-center gap-0.5 text-[10px] font-extrabold ${
                              funnel.sheetUrl ? 'text-emerald-600' : 'text-slate-400'
                            }`}
                          >
                            <FileSpreadsheet className="h-3 w-3" />
                            Sheet
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card actions */}
                <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Link
                      to={`/builder/${funnel.id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>تعديل</span>
                    </Link>
                    <Link
                      to={getPublicFunnelPath(funnel.slug)}
                      className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-white"
                      style={{ backgroundColor: funnel.primaryColor }}
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>فتح</span>
                    </Link>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleCopyPortableLink(funnel)}
                      className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100"
                      title="نسخ رابط مشاركة يعمل على أي جهاز"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicate(funnel.id)}
                      className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100"
                      title="تكرار الفانيل"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    {confirmDeleteId === funnel.id ? (
                      <button
                        type="button"
                        onClick={() => handleDelete(funnel.id)}
                        className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-extrabold text-white hover:bg-rose-700"
                      >
                        تأكيد الحذف؟
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(funnel.id)}
                        className="rounded-lg border border-slate-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50"
                        title="حذف الفانيل"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </AdminLayout>
  );
}

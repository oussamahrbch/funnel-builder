import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  MessageCircle,
  RefreshCw,
  Search,
  ShoppingBag,
  ShoppingCart,
  Trash2,
  WifiOff,
  Wrench,
  X,
} from 'lucide-react';
import { AdminLayout } from '../components/AdminLayout';
import { useToast } from '../components/Toast';
import { ARENCIA_ERP } from '../config/erp';
import {
  DEFAULT_NAWRIS_CLIENT_CODE,
  NAWRIS_PRODUCT_SKU_MAP,
} from '../config/nawris';
import {
  extractAreaCode,
  getNawrisAreasForCity,
  NAWRIS_CITIES,
} from '../data/nawrisLocations';
import type { AbandonedCart, Funnel, Order, OrderStatus } from '../types/funnel';
import {
  buildWhatsAppUrl,
  formatArabicDate,
  formatPrice,
} from '../utils/format';
import {
  deleteAbandonedCart,
  getAbandonedCarts,
} from '../utils/abandonedCart';
import {
  fixAndResyncOrder,
  retryPendingSheetSyncs,
  retrySingleOrderSync,
} from '../utils/orderSync';
import {
  deleteOrder,
  getFunnels,
  getOrders,
  updateOrderStatus,
} from '../utils/storage';

const STATUS_LABELS: Record<OrderStatus, { label: string; badgeClass: string }> = {
  new: { label: 'جديد', badgeClass: 'bg-sky-50 text-sky-800 border-sky-200' },
  confirmed: { label: 'مؤكد', badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  shipping: { label: 'قيد التوصيل', badgeClass: 'bg-amber-50 text-amber-800 border-amber-200' },
  delivered: { label: 'تم التسليم', badgeClass: 'bg-teal-50 text-teal-800 border-teal-200' },
  cancelled: { label: 'ملغي', badgeClass: 'bg-rose-50 text-rose-800 border-rose-200' },
};

export function OrdersPage() {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<'orders' | 'abandoned'>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [abandonedCarts, setAbandonedCarts] = useState<AbandonedCart[]>([]);
  const [funnels, setFunnels] = useState<Funnel[]>([]);
  const [selectedFunnel, setSelectedFunnel] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [syncingAll, setSyncingAll] = useState(false);

  // Fix Modal state
  const [fixingOrder, setFixingOrder] = useState<Order | null>(null);
  const [fixPhone, setFixPhone] = useState('');
  const [fixCity, setFixCity] = useState('');
  const [fixCommune, setFixCommune] = useState('');
  const [fixStreet, setFixStreet] = useState('');
  const [fixSku, setFixSku] = useState('');
  const [fixClientCode, setFixClientCode] = useState('');
  const [fixQty, setFixQty] = useState(1);
  const [fixNote, setFixNote] = useState('');
  const [fixSaving, setFixSaving] = useState(false);

  const reload = () => {
    setOrders(getOrders());
    setAbandonedCarts(getAbandonedCarts(false));
    setFunnels(getFunnels());
  };

  useEffect(() => {
    reload();
  }, []);

  const fixAreas = useMemo(() => getNawrisAreasForCity(fixCity), [fixCity]);

  const openFixModal = (order: Order) => {
    setFixingOrder(order);
    setFixPhone(order.phone || '');
    setFixCity(order.wilaya || order.city || '');
    setFixCommune(order.commune || '');
    setFixStreet(order.streetAddress || order.address || '');
    setFixSku(order.nawrisSku || '');
    setFixClientCode(order.clientCode || DEFAULT_NAWRIS_CLIENT_CODE);
    setFixQty(Math.max(1, Number(order.quantity) || 1));
    setFixNote(order.internalNote || '');
  };

  const handleSaveFix = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fixingOrder) return;
    setFixSaving(true);
    try {
      const bump = fixingOrder.orderBumpIncluded
        ? Number(fixingOrder.orderBumpPrice) || 0
        : 0;
      const nextQty = Math.max(1, fixQty);
      const baseTotal =
        fixingOrder.baseTotal && nextQty === fixingOrder.quantity
          ? Number(fixingOrder.baseTotal)
          : (Number(fixingOrder.unitPrice) || 0) * nextQty;
      const computedTotal = baseTotal + bump;
      const updatedTotal =
        computedTotal > 0 ? computedTotal : Number(fixingOrder.total) || 0;

      const res = await fixAndResyncOrder(fixingOrder.id, {
        phone: fixPhone,
        city: fixCity,
        wilaya: fixCity,
        wilayaCode: fixCommune
          ? extractAreaCode(fixCity, fixCommune)
          : undefined,
        commune: fixCommune,
        streetAddress: fixStreet,
        nawrisSku: fixSku,
        clientCode: fixClientCode,
        quantity: nextQty,
        baseTotal: baseTotal > 0 ? baseTotal : undefined,
        total: updatedTotal,
        internalNote: fixNote,
      });

      reload();
      if (res?.nawrisReady) {
        setFixingOrder(null);
        showToast('تم تصحيح الطلب وتأكيد جاهزيته للنورس وإرساله للـ ERP ✓');
      } else if (res) {
        setFixingOrder(res);
        showToast(
          `لا يزال يحتاج تصحيح: ${res.nawrisErrors?.join(' • ') || 'تحقق من البيانات'}`,
          'error'
        );
      }
    } finally {
      setFixSaving(false);
    }
  };

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (selectedFunnel !== 'all' && o.funnelSlug !== selectedFunnel) return false;
      if (selectedStatus !== 'all' && o.status !== selectedStatus) return false;
      if (!q) return true;
      return (
        o.customerName.toLowerCase().includes(q) ||
        o.phone.toLowerCase().includes(q) ||
        o.city.toLowerCase().includes(q) ||
        o.funnelName.toLowerCase().includes(q) ||
        o.id.toLowerCase().includes(q)
      );
    });
  }, [orders, selectedFunnel, selectedStatus, search]);

  const filteredAbandoned = useMemo(() => {
    const q = search.trim().toLowerCase();
    return abandonedCarts.filter((c) => {
      if (selectedFunnel !== 'all' && c.funnelSlug !== selectedFunnel) return false;
      if (!q) return true;
      return (
        c.customerName.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        c.funnelName.toLowerCase().includes(q)
      );
    });
  }, [abandonedCarts, selectedFunnel, search]);

  const queuedCount = useMemo(
    () => orders.filter((o) => o.syncStatus === 'queued').length,
    [orders]
  );

  const needsFixCount = useMemo(
    () => orders.filter((o) => o.syncStatus === 'needs_fix').length,
    [orders]
  );

  const handleStatusChange = (orderId: string, status: OrderStatus) => {
    const updated = updateOrderStatus(orderId, status);
    setOrders(updated);
    showToast(`تم تحديث حالة الطلب إلى: ${STATUS_LABELS[status].label}`);
  };

  const handleDeleteOrder = (orderId: string) => {
    setOrders(deleteOrder(orderId));
    showToast('تم حذف الطلب', 'info');
  };

  const handleDeleteAbandoned = (cartId: string) => {
    setAbandonedCarts(deleteAbandonedCart(cartId));
    showToast('تم حذف السلة المتروكة', 'info');
  };

  const handleRetryOne = async (orderId: string) => {
    const ok = await retrySingleOrderSync(orderId);
    reload();
    if (ok) {
      showToast('تمت مزامنة الطلب مع Arencia ERP ✓');
    } else {
      showToast('الطلب يحتاج تصحيح أو تعذر الاتصال حالياً', 'error');
    }
  };

  const handleRetryAll = async () => {
    setSyncingAll(true);
    const count = await retryPendingSheetSyncs();
    reload();
    setSyncingAll(false);
    if (count > 0) {
      showToast(`تمت مزامنة ${count} طلب مع Google Sheet`);
    } else {
      showToast('لا توجد طلبات جاهزة تمت مزامنتها الآن', 'info');
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'Order ID',
      'Date',
      'Funnel',
      'Product',
      'Customer',
      'Phone',
      'Wilaya',
      'Commune',
      'Address',
      'Nawris SKU',
      'Client Code',
      'Bundle Qty',
      'Quantity',
      'Order Bump',
      'Customer Pays',
      'Product Cost',
      'Store Delivery Cost',
      'Profit',
      'Currency',
      'Status',
      'Nawris Ready',
    ];
    const rows = filteredOrders.map((o) => {
      const pCost = Number(o.productCost) || 0;
      const dCost = Number(o.deliveryCost) || 0;
      const netProfit = o.profit != null ? Number(o.profit) : (Number(o.total) || 0) - pCost - dCost;
      return [
        o.id,
        o.createdAt,
        o.funnelName,
        o.productName,
        o.customerName,
        o.phone,
        o.wilaya || o.city,
        o.commune || '',
        o.address || o.city,
        o.nawrisSku || '',
        o.clientCode || '',
        o.bundleQty ? `${o.bundleQty}h` : '',
        String(o.quantity),
        o.orderBumpIncluded ? `Yes (+${o.orderBumpPrice})` : 'No',
        String(o.total),
        String(pCost),
        String(dCost),
        String(netProfit),
        o.currency,
        STATUS_LABELS[o.status].label,
        o.nawrisReady ? 'Yes' : 'Needs Fix',
      ];
    });

    const csvContent =
      '\uFEFF' +
      [headers, ...rows]
        .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
        .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `funnel-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('تم تصدير ملف الطلبات CSV');
  };

  return (
    <AdminLayout>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-black text-slate-900">إدارة الطلبات والسلات المتروكة</h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-extrabold text-emerald-800">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>متصل تلقائياً بـ Arencia ERP (Sheet / NN / Nawris)</span>
            </span>
            {needsFixCount > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 border border-rose-200 px-3 py-1 text-xs font-extrabold text-rose-800">
                <AlertTriangle className="h-3.5 w-3.5" />
                <span>{needsFixCount} طلب يحتاج تصحيح قبل النورس</span>
              </span>
            )}
            <a
              href={ARENCIA_ERP.adminErpUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-extrabold text-amber-900 hover:bg-amber-100"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>فتح admin.html ERP</span>
            </a>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {queuedCount > 0 && (
            <button
              type="button"
              onClick={handleRetryAll}
              disabled={syncingAll}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-extrabold text-white hover:bg-amber-600 disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${syncingAll ? 'animate-spin' : ''}`} />
              <span>مزامنة المعلّقة ({queuedCount})</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredOrders.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-extrabold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <Download className="h-4 w-4 text-teal-700" />
            <span>تصدير CSV</span>
          </button>
        </div>
      </div>

      {/* Tabs + Filters */}
      <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div className="flex rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs font-extrabold w-fit">
          <button
            type="button"
            onClick={() => setActiveTab('orders')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 transition ${
              activeTab === 'orders' ? 'bg-teal-700 text-white shadow-xs' : 'text-slate-600'
            }`}
          >
            <ShoppingBag className="h-4 w-4" />
            <span>الطلبات ({orders.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('abandoned')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 transition ${
              activeTab === 'abandoned' ? 'bg-amber-600 text-white shadow-xs' : 'text-slate-600'
            }`}
          >
            <ShoppingCart className="h-4 w-4" />
            <span>السلات المتروكة ({abandonedCarts.length})</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:w-56">
            <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="بحث بالعميل، الهاتف، المدينة..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-9 pl-3 text-xs font-semibold outline-none focus:border-teal-700 focus:bg-white"
            />
          </div>

          <select
            value={selectedFunnel}
            onChange={(e) => setSelectedFunnel(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 outline-none focus:border-teal-700"
          >
            <option value="all">كل الفانيلز</option>
            {funnels.map((f) => (
              <option key={f.id} value={f.slug}>
                {f.name}
              </option>
            ))}
          </select>

          {activeTab === 'orders' && (
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 outline-none focus:border-teal-700"
            >
              <option value="all">كل الحالات</option>
              {(Object.keys(STATUS_LABELS) as OrderStatus[]).map((st) => (
                <option key={st} value={st}>
                  {STATUS_LABELS[st].label}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* ERP Financial Summary Strip */}
      {activeTab === 'orders' && filteredOrders.length > 0 && (() => {
        const cur = filteredOrders[0]?.currency || 'درهم';
        const customerSum = filteredOrders.reduce((s, o) => s + (Number(o.total) || 0), 0);
        const deliverySum = filteredOrders.reduce((s, o) => s + (Number(o.deliveryCost) || 0), 0);
        const profitSum = filteredOrders.reduce((s, o) => {
          const pCost = Number(o.productCost) || 0;
          const dCost = Number(o.deliveryCost) || 0;
          return s + (o.profit != null ? Number(o.profit) : (Number(o.total) || 0) - pCost - dCost);
        }, 0);
        return (
          <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
              <div className="text-[11px] font-bold text-slate-500">يدفع العميل (Customer pays)</div>
              <div className="mt-1 text-xl font-black text-teal-800">{formatPrice(customerSum, cur)}</div>
            </div>
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3 shadow-xs">
              <div className="text-[11px] font-bold text-amber-800">توصيل على المتجر (Store pays delivery)</div>
              <div className="mt-1 text-xl font-black text-amber-900">{formatPrice(deliverySum, cur)}</div>
            </div>
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 shadow-xs">
              <div className="text-[11px] font-bold text-emerald-800">صافي الربح (Profit = Total - Cost - Delivery)</div>
              <div className={`mt-1 text-xl font-black ${profitSum >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                {formatPrice(profitSum, cur)}
              </div>
            </div>
          </div>
        );
      })()}

      {/* ORDERS TAB */}
      {activeTab === 'orders' && (
        <>
          {filteredOrders.length === 0 ? (
            <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-white p-12 text-center">
              <ShoppingBag className="mx-auto h-10 w-10 text-slate-400" />
              <h3 className="mt-3 text-base font-extrabold text-slate-900">
                لا توجد طلبات حتى الآن
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                ستظهر هنا فورياً جميع الطلبات المرسلة من صفحات الفانيل العامة.
              </p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-right text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs font-extrabold text-slate-600">
                    <tr>
                      <th className="px-4 py-3.5">الفانيل / المنتج</th>
                      <th className="px-4 py-3.5">العميل</th>
                      <th className="px-4 py-3.5">الهاتف</th>
                      <th className="px-4 py-3.5">المدينة / العنوان</th>
                      <th className="px-4 py-3.5">العميل / التوصيل / الربح</th>
                      <th className="px-4 py-3.5">الحالة</th>
                      <th className="px-4 py-3.5">جاهزية النورس / ERP</th>
                      <th className="px-4 py-3.5 text-center">إجراء</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredOrders.map((order) => {
                      const waUrl = buildWhatsAppUrl(
                        order.phone,
                        `مرحباً ${order.customerName}، نتواصل معك لتأكيد طلبك (${order.productName}) بمبلغ ${formatPrice(order.total, order.currency)}`
                      );
                      return (
                        <tr key={order.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-1.5">
                              <span className="font-extrabold text-slate-900">{order.funnelName}</span>
                              {order.orderMode === 'store' && (
                                <span className="rounded-full bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[10px] font-extrabold text-indigo-800">
                                  Store Mode
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] font-medium text-slate-500">
                              {order.productName} • الكمية: {order.quantity}
                              {order.bundleQty && (
                                <span className="mr-1.5 inline-block rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-800">
                                  باقة {order.bundleQty} حبات
                                </span>
                              )}
                            </div>
                            {order.nawrisSku && (
                              <div className="mt-0.5 text-[10px] font-bold text-slate-500" dir="ltr">
                                SKU: {order.nawrisSku}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3.5 font-bold text-slate-900">
                            {order.customerName}
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-1.5">
                              <span dir="ltr" className="font-bold text-slate-800">
                                {order.phone}
                              </span>
                              {waUrl && (
                                <a
                                  href={waUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="rounded-lg bg-emerald-50 p-1 text-emerald-700 hover:bg-emerald-100"
                                  title="مراسلة عبر واتساب"
                                >
                                  <MessageCircle className="h-3.5 w-3.5" />
                                </a>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="font-bold text-slate-800">
                              {order.wilaya || order.city}
                              {order.wilayaCode && (
                                <span className="mr-1 text-[10px] font-extrabold text-slate-500" dir="ltr">
                                  ({order.wilayaCode})
                                </span>
                              )}
                            </div>
                            {order.commune && (
                              <div className="text-[11px] font-semibold text-slate-600">
                                المنطقة: {order.commune}
                              </div>
                            )}
                            {order.address && (
                              <div className="text-[11px] text-slate-500 max-w-[200px] truncate" title={order.address}>
                                {order.address}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3.5">
                            {(() => {
                              const pCost = Number(order.productCost) || 0;
                              const dCost = Number(order.deliveryCost) || 0;
                              const netProfit =
                                order.profit != null
                                  ? Number(order.profit)
                                  : (Number(order.total) || 0) - pCost - dCost;
                              return (
                                <div className="space-y-0.5">
                                  <div className="text-xs font-black text-teal-800">
                                    يدفع العميل: {formatPrice(order.total, order.currency)}
                                  </div>
                                  <div className="text-[11px] font-bold text-amber-800">
                                    توصيل المتجر: {formatPrice(dCost, order.currency)}
                                  </div>
                                  <div
                                    className={`text-[11px] font-extrabold ${
                                      netProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'
                                    }`}
                                  >
                                    الربح: {formatPrice(netProfit, order.currency)}
                                  </div>
                                  {order.orderBumpIncluded && (
                                    <span className="inline-block rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-800">
                                      + Order Bump
                                    </span>
                                  )}
                                </div>
                              );
                            })()}
                          </td>
                          <td className="px-4 py-3.5">
                            <select
                              value={order.status}
                              onChange={(e) =>
                                handleStatusChange(order.id, e.target.value as OrderStatus)
                              }
                              className={`rounded-xl border px-2.5 py-1.5 text-xs font-extrabold outline-none ${
                                STATUS_LABELS[order.status].badgeClass
                              }`}
                            >
                              {(Object.keys(STATUS_LABELS) as OrderStatus[]).map((st) => (
                                <option key={st} value={st}>
                                  {STATUS_LABELS[st].label}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="px-4 py-3.5">
                            {order.syncStatus === 'needs_fix' || order.nawrisReady === false ? (
                              <div className="space-y-1">
                                <span className="inline-flex items-center gap-1 rounded-lg bg-rose-50 border border-rose-200 px-2 py-1 text-[11px] font-extrabold text-rose-800">
                                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                                  <span>
                                    يحتاج تصحيح: {order.nawrisErrors?.[0] || 'بيانات ناقصة'}
                                  </span>
                                </span>
                                <div>
                                  <button
                                    type="button"
                                    onClick={() => openFixModal(order)}
                                    className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-extrabold text-white hover:bg-rose-700"
                                  >
                                    <Wrench className="h-3 w-3" />
                                    <span>تصحيح (Fix)</span>
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div className="space-y-1">
                                {order.nawrisReady && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-900">
                                    Nawris-ready ✓
                                  </span>
                                )}
                                <div className="flex items-center gap-1.5 text-[11px] font-bold">
                                  {order.syncStatus === 'synced' ? (
                                    <span className="inline-flex items-center gap-1 text-emerald-700">
                                      <CheckCircle2 className="h-3.5 w-3.5" />
                                      تم الإرسال للـ ERP ✓
                                    </span>
                                  ) : order.syncStatus === 'queued' ? (
                                    <button
                                      type="button"
                                      onClick={() => handleRetryOne(order.id)}
                                      className="inline-flex items-center gap-1 text-amber-700 hover:underline"
                                    >
                                      <Clock className="h-3.5 w-3.5" />
                                      بانتظار Sheet (إعادة)
                                    </button>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 text-slate-400">
                                      <WifiOff className="h-3.5 w-3.5" />
                                      محلي فقط
                                    </span>
                                  )}
                                </div>
                              </div>
                            )}
                            <div className="mt-1 text-[10px] text-slate-400">
                              {formatArabicDate(order.createdAt)}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() => openFixModal(order)}
                                className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
                                title="تعديل / تصحيح بيانات النورس"
                              >
                                <Wrench className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteOrder(order.id)}
                                className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                                title="حذف الطلب"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* ABANDONED CARTS TAB */}
      {activeTab === 'abandoned' && (
        <>
          {filteredAbandoned.length === 0 ? (
            <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-white p-12 text-center">
              <ShoppingCart className="mx-auto h-10 w-10 text-slate-400" />
              <h3 className="mt-3 text-base font-extrabold text-slate-900">
                لا توجد سلات متروكة مسجلة
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                عندما يبدأ زائر بكتابة اسمه أو هاتفه في استمارة أي فانيل دون إرسال الطلب، يتم حفظه هنا تلقائياً حسب كل فانيل.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
              {filteredAbandoned.map((cart) => {
                const waRecover = buildWhatsAppUrl(
                  cart.phone,
                  `مرحباً ${cart.customerName || ''}، لاحظنا أنك لم تكمل طلبك من ${cart.funnelName}. هل يمكننا مساعدتك لإتمام التوصيل؟`
                );
                return (
                  <div
                    key={cart.id}
                    className="rounded-2xl border border-amber-200 bg-white p-4 shadow-xs flex flex-col justify-between space-y-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-900">
                          {cart.funnelName}
                        </span>
                        <span className="text-[11px] font-semibold text-slate-400">
                          {formatArabicDate(cart.updatedAt)}
                        </span>
                      </div>

                      <div className="mt-3 space-y-1.5 text-xs">
                        <div className="font-extrabold text-slate-900 text-sm">
                          {cart.customerName || 'زائر بدون اسم'}
                        </div>
                        <div className="font-bold text-slate-700" dir="ltr">
                          {cart.phone || 'بدون رقم'}
                        </div>
                        {cart.city && (
                          <div className="text-slate-600 font-semibold">
                            المدينة: {cart.city}
                          </div>
                        )}
                        <div className="font-black text-teal-800 pt-1">
                          القيمة المتوقعة: {formatPrice(cart.estimatedTotal, cart.currency)} (×{cart.quantity})
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                      {waRecover ? (
                        <a
                          href={waRecover}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#25D366] py-2 px-3 text-xs font-extrabold text-white hover:brightness-95"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          <span>استرجاع عبر واتساب</span>
                        </a>
                      ) : (
                        <span className="text-[11px] text-slate-400">لا يوجد رقم هاتف</span>
                      )}

                      <button
                        type="button"
                        onClick={() => handleDeleteAbandoned(cart.id)}
                        className="rounded-xl border border-slate-200 p-2 text-rose-600 hover:bg-rose-50"
                        title="حذف"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* FIX NAWRIS MODAL */}
      {fixingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSaveFix}
            className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white shadow-2xl overflow-hidden animate-fade-in-up"
          >
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-4">
              <div>
                <h3 className="text-base font-black text-slate-900">
                  تصحيح بيانات النورس للطلب #{fixingOrder.id}
                </h3>
                <p className="text-xs text-slate-500">
                  {fixingOrder.funnelName} — {fixingOrder.productName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFixingOrder(null)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200"
                aria-label="إغلاق"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-5 space-y-3 max-h-[75vh] overflow-y-auto">
              {fixingOrder.nawrisErrors && fixingOrder.nawrisErrors.length > 0 && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-bold text-rose-800 space-y-1">
                  <div>أسباب تحتاج تصحيح:</div>
                  <ul className="list-disc list-inside">
                    {fixingOrder.nawrisErrors.map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    رقم الهاتف (10 أرقام)
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={fixPhone}
                    onChange={(e) => setFixPhone(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold outline-none focus:border-teal-700 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    الكمية
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={fixQty}
                    onChange={(e) => setFixQty(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold outline-none focus:border-teal-700 focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  المدينة (قائمة النورس فقط)
                </label>
                <select
                  value={fixCity}
                  onChange={(e) => {
                    setFixCity(e.target.value);
                    setFixCommune('');
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold outline-none focus:border-teal-700 focus:bg-white"
                >
                  <option value="">اختر المدينة…</option>
                  {NAWRIS_CITIES.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name} ({c.wilayaCode})
                    </option>
                  ))}
                </select>
              </div>

              {fixAreas.length > 0 && (
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    المنطقة الإجبارية (Commune)
                  </label>
                  <select
                    value={fixCommune}
                    onChange={(e) => setFixCommune(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold outline-none focus:border-teal-700 focus:bg-white"
                  >
                    <option value="">اختر المنطقة…</option>
                    {fixAreas.map((area) => (
                      <option key={area} value={area}>
                        {area}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  العنوان التفصيلي
                </label>
                <input
                  type="text"
                  value={fixStreet}
                  onChange={(e) => setFixStreet(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold outline-none focus:border-teal-700 focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    كود المنتج في النورس (SKU)
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={fixSku}
                    onChange={(e) => setFixSku(e.target.value)}
                    placeholder="ARGAN-SERUM-01"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold outline-none focus:border-teal-700 focus:bg-white"
                  />
                  <div className="mt-1 flex flex-wrap gap-1">
                    {Object.values(NAWRIS_PRODUCT_SKU_MAP).map((item) => (
                      <button
                        key={item.sku}
                        type="button"
                        onClick={() => setFixSku(item.sku)}
                        className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-600 hover:bg-slate-100"
                      >
                        {item.sku}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    كود العميل (client_code)
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={fixClientCode}
                    onChange={(e) => setFixClientCode(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold outline-none focus:border-teal-700 focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  ملاحظة داخلية للإدارة (لا تظهر للعميل)
                </label>
                <input
                  type="text"
                  value={fixNote}
                  onChange={(e) => setFixNote(e.target.value)}
                  placeholder="ملاحظة داخلية اختيارية لفريق التأكيد..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold outline-none focus:border-teal-700 focus:bg-white"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
              <button
                type="button"
                onClick={() => setFixingOrder(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={fixSaving}
                className="rounded-xl bg-teal-700 px-5 py-2 text-xs font-extrabold text-white hover:bg-teal-800 disabled:opacity-60"
              >
                {fixSaving ? 'جاري التحقق والإرسال…' : 'حفظ وإرسال للنورس / ERP'}
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminLayout>
  );
}

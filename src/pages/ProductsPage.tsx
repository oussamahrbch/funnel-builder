import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Boxes,
  CheckCircle2,
  Edit3,
  ExternalLink,
  ImagePlus,
  Package,
  Plus,
  Trash2,
  TrendingUp,
  Truck,
  Video,
  X,
} from 'lucide-react';
import { AdminLayout } from '../components/AdminLayout';
import { LandingImagesEditor } from '../components/LandingImagesEditor';
import { useToast } from '../components/Toast';
import {
  NAWRIS_PRODUCT_SKU_MAP,
} from '../config/nawris';
import {
  DEFAULT_BACKGROUND_COLOR,
  DEFAULT_MEDIA_MODE,
  DEFAULT_PRIMARY_COLOR,
  DEFAULT_SECONDARY_COLOR,
  FALLBACK_PRODUCT_SVG,
} from '../data/demoFunnels';
import type { MediaMode, Product } from '../types/funnel';
import { formatPrice, generateId, getPublicFunnelPath, slugify } from '../utils/format';
import {
  compressImageFile,
  resolveMediaUrl,
  saveUploadedVideo,
} from '../utils/mediaStore';
import {
  deleteProduct,
  getProducts,
  saveProductAndSyncFunnel,
} from '../utils/storage';

const CURRENCY_OPTIONS = ['درهم', 'ر.س', 'د.ل', 'د.إ', 'د.ك', 'USD'];

function createEmptyProduct(): Product {
  const now = new Date().toISOString();
  return {
    id: generateId('prod'),
    name: '',
    slug: '',
    photos: [],
    landingImages: [],
    videoUrl: '',
    mediaMode: DEFAULT_MEDIA_MODE,
    price: 199,
    oldPrice: 299,
    bundles: {
      enabled: true,
      price1: 199,
      price3: 499,
      price4: 620,
    },
    currency: 'درهم',
    nawrisSku: '',
    stock: 50,
    productCost: 60,
    deliveryCost: 20,
    profit: 119,
    primaryColor: DEFAULT_PRIMARY_COLOR,
    secondaryColor: DEFAULT_SECONDARY_COLOR,
    backgroundColor: DEFAULT_BACKGROUND_COLOR,
    funnelId: '',
    funnelSlug: '',
    createdAt: now,
    updatedAt: now,
  };
}

export function ProductsPage() {
  const { showToast } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [draft, setDraft] = useState<Product>(createEmptyProduct);
  const [slugTouched, setSlugTouched] = useState(false);
  const [photoInput, setPhotoInput] = useState('');
  const [videoUploading, setVideoUploading] = useState(false);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState('');

  useEffect(() => {
    let active = true;
    if (!draft.videoUrl) {
      setVideoPreviewUrl('');
      return;
    }
    if (draft.videoUrl.startsWith('idb://')) {
      resolveMediaUrl(draft.videoUrl).then((u) => {
        if (active) setVideoPreviewUrl(u);
      });
    } else {
      setVideoPreviewUrl(draft.videoUrl);
    }
    return () => {
      active = false;
    };
  }, [draft.videoUrl]);

  const handleUploadVideo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setVideoUploading(true);
    try {
      const uri = await saveUploadedVideo(file);
      setDraft((prev) => ({ ...prev, videoUrl: uri }));
      showToast('تم رفع الفيديو وضغطه بنجاح');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'تعذر رفع الفيديو', 'error');
    } finally {
      setVideoUploading(false);
      e.target.value = '';
    }
  };

  const reload = () => {
    setProducts(getProducts());
  };

  useEffect(() => {
    reload();
  }, []);

  const totalStock = useMemo(
    () => products.reduce((sum, p) => sum + (Number(p.stock) || 0), 0),
    [products]
  );

  const avgProfit = useMemo(() => {
    if (!products.length) return 0;
    const sum = products.reduce(
      (acc, p) =>
        acc + ((Number(p.price) || 0) - (Number(p.productCost) || 0) - (Number(p.deliveryCost) || 0)),
      0
    );
    return Math.round(sum / products.length);
  }, [products]);

  const unmappedCount = useMemo(
    () => products.filter((p) => !p.nawrisSku.trim()).length,
    [products]
  );

  const defaultCurrency = products[0]?.currency || 'درهم';

  const openNew = () => {
    setDraft(createEmptyProduct());
    setSlugTouched(false);
    setPhotoInput('');
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setDraft({ ...p });
    setSlugTouched(true);
    setPhotoInput('');
    setModalOpen(true);
  };

  const handleAddPhotoUrl = () => {
    const u = photoInput.trim();
    if (!u) return;
    setDraft((prev) => ({ ...prev, photos: [...prev.photos, u] }));
    setPhotoInput('');
  };

  const handleUploadPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || !files.length) return;
    try {
      const urls: string[] = [];
      for (const f of Array.from(files).slice(0, 4)) {
        urls.push(await compressImageFile(f));
      }
      setDraft((prev) => ({ ...prev, photos: [...prev.photos, ...urls] }));
      showToast('تمت إضافة الصورة للمنتج');
    } catch {
      showToast('تعذر قراءة الصورة المختارة', 'error');
    }
    e.target.value = '';
  };

  const draftProfit =
    (Number(draft.price) || 0) -
    (Number(draft.productCost) || 0) -
    (Number(draft.deliveryCost) || 0);

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.name.trim()) {
      showToast('يرجى إدخال اسم المنتج', 'error');
      return;
    }
    const { product, funnel } = saveProductAndSyncFunnel({
      ...draft,
      slug: slugify(draft.slug || draft.name),
      profit: draftProfit,
    });
    reload();
    setModalOpen(false);
    if (product.nawrisSku.trim()) {
      showToast(`تم حفظ المنتج وإنشاء الفانيل تلقائياً: /funnel/${funnel.slug}`);
    } else {
      showToast('تم حفظ المنتج كمسودة — أضف كود Nawris SKU لنشر الفانيل', 'info');
    }
  };

  const handleDelete = (id: string) => {
    deleteProduct(id);
    reload();
    showToast('تم حذف المنتج', 'info');
  };

  return (
    <AdminLayout
      headerRight={
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs sm:text-sm font-extrabold text-white shadow-md shadow-teal-700/20 hover:bg-teal-800"
        >
          <Plus className="h-4 w-4" />
          <span>+ إضافة منتج</span>
        </button>
      }
    >
      <div className="mb-6 flex flex-col gap-4 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-black text-slate-900">كتالوج المنتجات (Products)</h1>
          <p className="mt-1 text-sm font-medium text-slate-600">
            عند إضافة أي منتج يتم تلقائياً إنشاء صفحة فانيل خاصة به (`/funnel/[slug]`) مع توصيل مجاني للعميل وحساب تكلفة التوصيل والربح على المتجر.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-extrabold text-white shadow-lg shadow-teal-700/25 hover:bg-teal-800 w-fit"
        >
          <Plus className="h-4 w-4" />
          <span>+ إضافة منتج جديد</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="mb-6 grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>إجمالي المنتجات</span>
            <Package className="h-4 w-4 text-teal-700" />
          </div>
          <div className="mt-2 text-2xl font-black text-slate-900">{products.length}</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>إجمالي المخزون</span>
            <Boxes className="h-4 w-4 text-indigo-700" />
          </div>
          <div className="mt-2 text-2xl font-black text-slate-900">{totalStock}</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>متوسط صافي الربح</span>
            <TrendingUp className="h-4 w-4 text-emerald-700" />
          </div>
          <div className="mt-2 text-2xl font-black text-emerald-700">
            {formatPrice(avgProfit, defaultCurrency)}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>غير مربوط بالنورس</span>
            <AlertTriangle className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-2 text-2xl font-black text-amber-700">{unmappedCount}</div>
        </div>
      </div>

      {/* Products Grid */}
      {products.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-white p-12 text-center">
          <Package className="mx-auto h-10 w-10 text-slate-400" />
          <h2 className="mt-3 text-lg font-extrabold text-slate-900">لا توجد منتجات بعد</h2>
          <p className="mt-1 text-sm text-slate-500">
            أضف أول منتج ليتم إنشاء الفانيل الخاص به تلقائياً.
          </p>
          <button
            type="button"
            onClick={openNew}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-extrabold text-white hover:bg-teal-800"
          >
            <Plus className="h-4 w-4" />
            <span>+ إضافة منتج جديد</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {products.map((p) => {
            const cover = p.photos[0] || FALLBACK_PRODUCT_SVG;
            const liveProfit =
              (Number(p.price) || 0) -
              (Number(p.productCost) || 0) -
              (Number(p.deliveryCost) || 0);

            return (
              <div
                key={p.id}
                className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:shadow-md"
              >
                <div>
                  <div className="relative h-44 w-full bg-slate-100 overflow-hidden">
                    <img
                      src={cover}
                      alt={p.name}
                      onError={(e) => {
                        e.currentTarget.src = FALLBACK_PRODUCT_SVG;
                      }}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute top-3 right-3 flex flex-wrap gap-1.5">
                      {p.nawrisSku.trim() ? (
                        <span
                          dir="ltr"
                          className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-extrabold text-white shadow-sm"
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          {p.nawrisSku}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-2.5 py-0.5 text-[11px] font-extrabold text-white shadow-sm">
                          <AlertTriangle className="h-3 w-3" />
                          هذا المنتج غير مربوط بالنورس
                        </span>
                      )}
                    </div>
                    <span className="absolute bottom-3 left-3 rounded-full bg-slate-950/80 px-2.5 py-0.5 text-[11px] font-extrabold text-white">
                      المخزون: {p.stock}
                    </span>
                  </div>

                  <div className="p-4 space-y-3">
                    <div>
                      <h3 className="text-base font-black text-slate-900">{p.name}</h3>
                      <div className="mt-1 flex items-baseline gap-2">
                        <span className="text-xl font-black text-teal-800">
                          {formatPrice(p.price, p.currency)}
                        </span>
                        {p.oldPrice > p.price && (
                          <span className="text-xs font-bold text-slate-400 line-through">
                            {formatPrice(p.oldPrice, p.currency)}
                          </span>
                        )}
                        <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800">
                          توصيل مجاني للعميل
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 border border-slate-200/70 p-2.5 text-center text-[11px]">
                      <div>
                        <div className="text-slate-500 font-semibold">تكلفة المنتج</div>
                        <div className="font-extrabold text-slate-900">
                          {formatPrice(p.productCost, p.currency)}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-500 font-semibold">توصيل المتجر</div>
                        <div className="font-extrabold text-amber-800">
                          {formatPrice(p.deliveryCost, p.currency)}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-500 font-semibold">الربح الصافي</div>
                        <div
                          className={`font-black ${
                            liveProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {formatPrice(liveProfit, p.currency)}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between rounded-xl bg-slate-50 border border-slate-200/80 px-3 py-2 text-xs">
                      <span className="text-slate-500 font-bold">الفانيل التلقائي:</span>
                      <Link
                        to={getPublicFunnelPath(p.funnelSlug || p.slug)}
                        dir="ltr"
                        className="font-extrabold text-teal-700 hover:underline truncate max-w-[180px]"
                      >
                        /funnel/{p.funnelSlug || p.slug}
                      </Link>
                    </div>
                    {(p.landingImages?.length || 0) > 0 && (
                      <div className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-800">
                        <span>🖼️ {p.landingImages?.length} صور صفحة هبوط (فوق بعض)</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>تعديل المنتج</span>
                    </button>
                    <Link
                      to={getPublicFunnelPath(p.funnelSlug || p.slug)}
                      className="inline-flex items-center gap-1 rounded-xl bg-teal-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-800"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>فتح الفانيل</span>
                    </Link>
                  </div>

                  <div className="flex items-center gap-1">
                    {p.funnelId && (
                      <Link
                        to={`/builder/${p.funnelId}`}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                      >
                        الباني
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDelete(p.id)}
                      className="rounded-lg border border-slate-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50"
                      title="حذف المنتج"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ADD / EDIT PRODUCT MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSaveProduct}
            className="w-full max-w-2xl rounded-3xl border border-slate-200 bg-white shadow-2xl overflow-hidden animate-fade-in-up"
          >
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-4">
              <div>
                <h2 className="text-base font-black text-slate-900">
                  {draft.funnelId ? `تعديل المنتج: ${draft.name}` : 'إضافة منتج جديد + إنشاء فانيل تلقائي'}
                </h2>
                <p className="text-xs text-slate-500">
                  سيتم إنشاء أو تحديث الفانيل على <span dir="ltr">/funnel/{slugify(draft.slug || draft.name)}</span> تلقائياً
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200"
                aria-label="إغلاق"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-extrabold text-slate-700">
                    اسم المنتج *
                  </label>
                  <input
                    type="text"
                    required
                    value={draft.name}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDraft((prev) => ({
                        ...prev,
                        name: val,
                        slug: slugTouched ? prev.slug : slugify(val),
                      }));
                    }}
                    placeholder="مثال: كريم الذهب الليلي"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold outline-none focus:border-teal-700 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-extrabold text-slate-700">
                    رابط الفانيل (Slug)
                  </label>
                  <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 overflow-hidden" dir="ltr">
                    <span className="bg-slate-100 px-2.5 py-2 text-xs font-bold text-slate-500 border-r border-slate-200">
                      /funnel/
                    </span>
                    <input
                      type="text"
                      value={draft.slug}
                      onChange={(e) => {
                        setSlugTouched(true);
                        setDraft((prev) => ({
                          ...prev,
                          slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'),
                        }));
                      }}
                      placeholder="gold-night-cream"
                      className="w-full bg-transparent px-3 py-2 text-sm font-bold outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Nawris SKU & Stock */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-extrabold text-slate-700">
                      كود المنتج في النورس (Nawris SKU) *
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={draft.nawrisSku}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, nawrisSku: e.target.value }))
                      }
                      placeholder="مثال: GOLD-CREAM-01"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold outline-none focus:border-teal-700"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-extrabold text-slate-700">
                      المخزون (Stock)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={draft.stock}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, stock: Number(e.target.value) || 0 }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold outline-none focus:border-teal-700"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {Object.values(NAWRIS_PRODUCT_SKU_MAP).map((item) => (
                      <button
                        key={item.sku}
                        type="button"
                        onClick={() => setDraft((prev) => ({ ...prev, nawrisSku: item.sku }))}
                        className="rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                      >
                        {item.sku}
                      </button>
                    ))}
                  </div>
                  {!draft.nawrisSku.trim() && (
                    <span className="text-[11px] font-extrabold text-rose-700">
                      ⚠️ هذا المنتج غير مربوط بالنورس (سيحفظ الفانيل كمسودة)
                    </span>
                  )}
                </div>
              </div>

              {/* Price, Old Price, Currency, Product Cost, Store Delivery Cost */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-extrabold text-slate-700">
                    سعر البيع للعميل (1 حبة) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={draft.price}
                    onChange={(e) => {
                      const val = Number(e.target.value) || 0;
                      setDraft((prev) => ({
                        ...prev,
                        price: val,
                        bundles: {
                          enabled: prev.bundles?.enabled ?? true,
                          price1: val,
                          price3: prev.bundles?.price3 ?? Math.round(val * 3 * 0.85),
                          price4: prev.bundles?.price4 ?? Math.round(val * 4 * 0.8),
                        },
                      }));
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-black outline-none focus:border-teal-700 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-extrabold text-slate-700">
                    السعر القديم
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={draft.oldPrice}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, oldPrice: Number(e.target.value) || 0 }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold outline-none focus:border-teal-700 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-extrabold text-slate-700">
                    العملة
                  </label>
                  <select
                    value={draft.currency}
                    onChange={(e) => setDraft((prev) => ({ ...prev, currency: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold outline-none focus:border-teal-700 focus:bg-white"
                  >
                    {CURRENCY_OPTIONS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-extrabold text-slate-700">
                    تكلفة المنتج (على المتجر)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={draft.productCost}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, productCost: Number(e.target.value) || 0 }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold outline-none focus:border-teal-700 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-extrabold text-slate-700">
                    تكلفة التوصيل (يدفعها المتجر)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={draft.deliveryCost}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, deliveryCost: Number(e.target.value) || 0 }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold outline-none focus:border-teal-700 focus:bg-white"
                  />
                </div>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 flex flex-col justify-center">
                  <div className="text-[11px] font-bold text-emerald-800">صافي الربح للقطعة</div>
                  <div
                    className={`text-base font-black ${
                      draftProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {formatPrice(draftProfit, draft.currency)}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-xl bg-teal-50 border border-teal-200 px-3 py-2 text-xs font-bold text-teal-900">
                <Truck className="h-4 w-4 shrink-0" />
                <span>
                  التوصيل دائماً مجاني للعميل (0) — وتُحفظ تكلفة التوصيل ({formatPrice(draft.deliveryCost, draft.currency)}) على المتجر في الـ ERP لحساب صافي الربح.
                </span>
              </div>

              {/* Bundle Pricing (1 / 3 / 4 pieces) */}
              <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-slate-900">
                    أسعار الباقات (Bundle Pricing: 1 / 3 / 4 حبات)
                  </span>
                  <span className="text-[11px] font-bold text-amber-800">
                    يظهر تلقائياً في صفحة المنتج
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="mb-1 block text-[11px] font-extrabold text-slate-700">
                      1 حبة
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={draft.bundles?.price1 ?? draft.price}
                      onChange={(e) => {
                        const v = Number(e.target.value) || 0;
                        setDraft((prev) => ({
                          ...prev,
                          price: v,
                          bundles: {
                            enabled: true,
                            price1: v,
                            price3: prev.bundles?.price3 ?? Math.round(v * 3 * 0.85),
                            price4: prev.bundles?.price4 ?? Math.round(v * 4 * 0.8),
                          },
                        }));
                      }}
                      className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-black outline-none focus:border-teal-700"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-extrabold text-slate-700">
                      3 حبات
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={draft.bundles?.price3 ?? Math.round(draft.price * 3 * 0.85)}
                      onChange={(e) => {
                        const v = Number(e.target.value) || 0;
                        setDraft((prev) => ({
                          ...prev,
                          bundles: {
                            enabled: true,
                            price1: prev.bundles?.price1 ?? prev.price,
                            price3: v,
                            price4: prev.bundles?.price4 ?? Math.round(prev.price * 4 * 0.8),
                          },
                        }));
                      }}
                      className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-black outline-none focus:border-teal-700"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-extrabold text-slate-700">
                      4 حبات
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={draft.bundles?.price4 ?? Math.round(draft.price * 4 * 0.8)}
                      onChange={(e) => {
                        const v = Number(e.target.value) || 0;
                        setDraft((prev) => ({
                          ...prev,
                          bundles: {
                            enabled: true,
                            price1: prev.bundles?.price1 ?? prev.price,
                            price3: prev.bundles?.price3 ?? Math.round(prev.price * 3 * 0.85),
                            price4: v,
                          },
                        }));
                      }}
                      className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-black outline-none focus:border-teal-700"
                    />
                  </div>
                </div>
              </div>

              {/* Media Mode + Video Upload/URL & Photos */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
                <div>
                  <label className="mb-1.5 block text-xs font-extrabold text-slate-800">
                    وضع عرض الميديا في الصفحة (Media Mode)
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'video_and_images', label: 'فيديو + صور' },
                        { id: 'images_only', label: 'صور فقط' },
                        { id: 'video_only', label: 'فيديو فقط' },
                      ] as { id: MediaMode; label: string }[]
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setDraft((prev) => ({ ...prev, mediaMode: m.id }))}
                        className={`rounded-xl border py-2 text-xs font-extrabold transition ${
                          (draft.mediaMode || DEFAULT_MEDIA_MODE) === m.id
                            ? 'bg-teal-700 text-white border-teal-700'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <label className="flex items-center gap-1.5 text-xs font-extrabold text-slate-700">
                      <Video className="h-4 w-4 text-teal-700" />
                      <span>الفيديو (اختياري — رابط أو رفع من الجهاز)</span>
                    </label>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100">
                      <Video className="h-3.5 w-3.5 text-teal-700" />
                      <span>{videoUploading ? 'جاري الرفع…' : 'رفع فيديو'}</span>
                      <input
                        type="file"
                        accept="video/*"
                        onChange={handleUploadVideo}
                        className="sr-only"
                      />
                    </label>
                  </div>
                  <input
                    type="text"
                    dir="ltr"
                    value={draft.videoUrl}
                    onChange={(e) => setDraft((prev) => ({ ...prev, videoUrl: e.target.value }))}
                    placeholder="https://.../video.mp4"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium outline-none focus:border-teal-700"
                  />
                  {videoPreviewUrl && !videoPreviewUrl.includes('youtube') && !videoPreviewUrl.includes('vimeo') && (
                    <div className="mt-2 relative overflow-hidden rounded-xl border border-slate-200 bg-black">
                      <video
                        src={videoPreviewUrl}
                        controls
                        muted
                        className="max-h-36 w-full object-contain"
                      />
                      <button
                        type="button"
                        onClick={() => setDraft((prev) => ({ ...prev, videoUrl: '' }))}
                        className="mt-1 mb-1 mr-2 inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white"
                      >
                        حذف الفيديو
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-slate-800">صور المنتج</span>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100">
                    <ImagePlus className="h-3.5 w-3.5 text-teal-700" />
                    <span>رفع صور</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleUploadPhotos}
                      className="sr-only"
                    />
                  </label>
                </div>
                <div className="flex gap-2">
                  <input
                    type="url"
                    dir="ltr"
                    value={photoInput}
                    onChange={(e) => setPhotoInput(e.target.value)}
                    placeholder="https://example.com/photo.jpg"
                    className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddPhotoUrl}
                    className="rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold text-white"
                  >
                    إضافة
                  </button>
                </div>
                {draft.photos.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {draft.photos.map((ph, i) => (
                      <div key={i} className="relative h-14 w-14 rounded-lg overflow-hidden border border-slate-200 bg-white">
                        <img src={ph} alt="" className="h-full w-full object-cover" />
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              photos: prev.photos.filter((_, idx) => idx !== i),
                            }))
                          }
                          className="absolute top-0.5 left-0.5 rounded bg-rose-600 p-0.5 text-white"
                          aria-label="حذف"
                        >
                          <Trash2 className="h-2.5 w-2.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Lightfunnels-style Vertical Stacked Landing Page Images */}
              <LandingImagesEditor
                images={draft.landingImages || []}
                onChange={(imgs) => setDraft((prev) => ({ ...prev, landingImages: imgs }))}
              />
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="rounded-xl bg-teal-700 px-5 py-2 text-xs font-extrabold text-white hover:bg-teal-800"
              >
                حفظ المنتج وإنشاء الفانيل
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminLayout>
  );
}

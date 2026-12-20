import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Eye,
  FileSpreadsheet,
  HelpCircle,
  ImagePlus,
  Layers,
  PackageCheck,
  Palette,
  Plus,
  Save,
  Settings2,
  Sliders,
  Smartphone,
  Sparkles,
  Trash2,
  Video,
} from 'lucide-react';
import { AdminLayout } from '../components/AdminLayout';
import { AppsScriptModal } from '../components/AppsScriptModal';
import { FunnelView } from '../components/funnel/FunnelView';
import { useToast } from '../components/Toast';
import {
  DEFAULT_NAWRIS_CLIENT_CODE,
  NAWRIS_PRODUCT_SKU_MAP,
  resolveNawrisSku,
} from '../config/nawris';
import { createBlankFunnel, FALLBACK_PRODUCT_SVG } from '../data/demoFunnels';
import type { Funnel } from '../types/funnel';
import { calcDiscountPercent, getPublicFunnelPath, slugify } from '../utils/format';
import { ArrowDown, ArrowUp, RotateCcw } from 'lucide-react';
import { LandingImagesEditor } from '../components/LandingImagesEditor';
import {
  DEFAULT_BACKGROUND_COLOR,
  DEFAULT_MEDIA_MODE,
  DEFAULT_PRIMARY_COLOR,
  DEFAULT_SECONDARY_COLOR,
  DEFAULT_SECTION_ORDER,
} from '../data/demoFunnels';
import type { FunnelSectionId, MediaMode } from '../types/funnel';
import {
  compressImageFile,
  resolveMediaUrl,
  saveUploadedVideo,
} from '../utils/mediaStore';
import { getFunnelById, isSlugTaken, saveFunnel } from '../utils/storage';

type BuilderTab = 'basic' | 'pricing' | 'form' | 'integrations' | 'content';

const COLOR_PRESETS = [
  {
    name: 'شوكولاتة وكريمي وذهبي (افتراضي)',
    primary: '#5C3317',
    secondary: '#C9A227',
    background: '#FFF6E8',
  },
  { name: 'زمردي ملكي', primary: '#0f766e', secondary: '#d97706', background: '#f8fafc' },
  { name: 'نيلي عصري', primary: '#4f46e5', secondary: '#f59e0b', background: '#f8fafc' },
  { name: 'أسود فاخر', primary: '#111827', secondary: '#ca8a04', background: '#ffffff' },
  { name: 'قرمزي حيوي', primary: '#be123c', secondary: '#0284c7', background: '#fff1f2' },
];

const SECTION_LABELS: Record<FunnelSectionId, string> = {
  media: 'الفيديو والصور (Video/Images)',
  form: 'استمارة الطلب (Order Form)',
  landing_images: 'صور صفحة الهبوط (فوق بعض — Lightfunnels)',
  benefits: 'المميزات (Benefits)',
  reviews: 'آراء العملاء (Reviews)',
  faq: 'الأسئلة الشائعة (FAQ)',
  related: 'منتجات أخرى (Related Products)',
};

const CURRENCY_OPTIONS = ['درهم', 'ر.س', 'د.إ', 'د.ك', 'ج.م', 'USD', 'EUR'];

export function BuilderPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const editId = id || searchParams.get('id') || '';

  const [funnel, setFunnel] = useState<Funnel>(() => {
    if (editId) {
      const found = getFunnelById(editId);
      if (found) return found;
    }
    return createBlankFunnel();
  });

  const [activeTab, setActiveTab] = useState<BuilderTab>('basic');
  const [mobilePane, setMobilePane] = useState<'editor' | 'preview'>('editor');
  const [slugTouched, setSlugTouched] = useState(Boolean(editId));
  const [photoInput, setPhotoInput] = useState('');
  const [scriptModalOpen, setScriptModalOpen] = useState(false);
  const [videoUploading, setVideoUploading] = useState(false);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState('');

  useEffect(() => {
    let active = true;
    const raw = (funnel.videoUrl || '').trim();
    if (!raw) {
      setVideoPreviewUrl('');
      return;
    }
    if (raw.startsWith('idb://')) {
      resolveMediaUrl(raw).then((blobUrl) => {
        if (active) setVideoPreviewUrl(blobUrl);
      });
    } else {
      setVideoPreviewUrl(raw);
    }
    return () => {
      active = false;
    };
  }, [funnel.videoUrl]);

  const currentSectionOrder: FunnelSectionId[] =
    funnel.sectionOrder && funnel.sectionOrder.length > 0
      ? funnel.sectionOrder
      : DEFAULT_SECTION_ORDER;

  const moveSection = (idx: number, dir: -1 | 1) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= currentSectionOrder.length) return;
    const copy = [...currentSectionOrder];
    const [moved] = copy.splice(idx, 1);
    copy.splice(targetIdx, 0, moved);
    updateField('sectionOrder', copy);
  };

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setVideoUploading(true);
    try {
      const uri = await saveUploadedVideo(file);
      updateField('videoUrl', uri);
      showToast('تم رفع الفيديو وضغطه وحفظه بنجاح');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'تعذر رفع الفيديو', 'error');
    } finally {
      setVideoUploading(false);
      e.target.value = '';
    }
  };

  useEffect(() => {
    if (editId) {
      const found = getFunnelById(editId);
      if (found) {
        setFunnel(found);
        setSlugTouched(true);
      }
    }
  }, [editId]);

  const updateField = <K extends keyof Funnel>(key: K, value: Funnel[K]) => {
    setFunnel((prev) => ({ ...prev, [key]: value }));
  };

  const handleNameChange = (name: string) => {
    setFunnel((prev) => ({
      ...prev,
      name,
      slug: slugTouched ? prev.slug : slugify(name),
    }));
  };

  const handleAddPhotoUrl = () => {
    const url = photoInput.trim();
    if (!url) return;
    updateField('productPhotos', [...funnel.productPhotos, url]);
    setPhotoInput('');
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    try {
      const compressed: string[] = [];
      for (const file of Array.from(files).slice(0, 4)) {
        const dataUrl = await compressImageFile(file);
        compressed.push(dataUrl);
      }
      updateField('productPhotos', [...funnel.productPhotos, ...compressed]);
      showToast('تمت إضافة الصورة بنجاح');
    } catch {
      showToast('تعذر قراءة الصورة المختارة', 'error');
    }
    e.target.value = '';
  };

  const handleSave = (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (!funnel.name.trim()) {
      setActiveTab('basic');
      showToast('يرجى إدخال اسم الفانيل أولاً', 'error');
      return;
    }
    if (!funnel.productName.trim()) {
      setActiveTab('basic');
      showToast('يرجى إدخال اسم المنتج', 'error');
      return;
    }

    // Block funnel publish if Nawris SKU is empty
    if (funnel.status === 'active' && !(funnel.nawrisSku || '').trim()) {
      setActiveTab('basic');
      showToast('هذا المنتج غير مربوط بالنورس — أضف كود SKU النورس قبل النشر', 'error');
      return;
    }

    const finalSlug = slugify(funnel.slug || funnel.name || funnel.productName);
    if (isSlugTaken(finalSlug, funnel.id)) {
      setActiveTab('basic');
      showToast(`الرابط "${finalSlug}" مستخدم بالفعل في فانيل آخر`, 'error');
      return;
    }

    const saved = saveFunnel({ ...funnel, slug: finalSlug });
    setFunnel(saved);
    setSlugTouched(true);
    showToast('تم حفظ الفانيل بنجاح!');

    if (!editId) {
      navigate(`/builder/${saved.id}`, { replace: true });
    }
  };

  const discount = calcDiscountPercent(funnel.price, funnel.oldPrice);

  const tabs: { id: BuilderTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'basic', label: 'المنتج والفيديو', icon: Layers },
    { id: 'pricing', label: 'السعر و Order Bump', icon: Sparkles },
    { id: 'form', label: 'الاستمارة والتوصيل', icon: Sliders },
    { id: 'integrations', label: 'التتبع والألوان', icon: Palette },
    { id: 'content', label: 'المميزات والتقييمات', icon: Settings2 },
  ];

  return (
    <AdminLayout
      headerRight={
        <div className="flex items-center gap-2">
          {funnel.slug && (
            <Link
              to={getPublicFunnelPath(funnel.slug)}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <Eye className="h-4 w-4 text-teal-700" />
              <span>فتح الصفحة العامة</span>
            </Link>
          )}
          <button
            type="button"
            onClick={() => handleSave()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs sm:text-sm font-extrabold text-white shadow-md shadow-teal-700/25 hover:bg-teal-800"
          >
            <Save className="h-4 w-4" />
            <span>حفظ الفانيل</span>
          </button>
        </div>
      }
    >
      {/* Sub-header */}
      {!(funnel.nawrisSku || '').trim() && (
        <div
          role="alert"
          className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs sm:text-sm font-extrabold text-rose-950 shadow-xs"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 shrink-0 text-rose-600" />
            <span>هذا المنتج غير مربوط بالنورس — لن يتم نشر الفانيل حتى تضيف كود Nawris SKU.</span>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('basic')}
            className="rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-extrabold text-white hover:bg-rose-700"
          >
            أضف SKU الآن
          </button>
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to="/admin"
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
          >
            <ArrowRight className="h-4 w-4" />
            <span>العودة</span>
          </Link>
          <div>
            <h1 className="text-lg sm:text-xl font-black text-slate-900">
              {editId ? `تعديل: ${funnel.name || 'فانيل'}` : 'إنشاء فانيل جديد بدون كود'}
            </h1>
            <div className="text-xs font-medium text-slate-500" dir="ltr">
              /funnel/{funnel.slug || 'my-product'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const nextStatus = funnel.status === 'active' ? 'draft' : 'active';
              if (nextStatus === 'active' && !(funnel.nawrisSku || '').trim()) {
                setActiveTab('basic');
                showToast('هذا المنتج غير مربوط بالنورس', 'error');
                return;
              }
              updateField('status', nextStatus);
            }}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-extrabold transition ${
              funnel.status === 'active'
                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                : 'bg-slate-200 text-slate-700'
            }`}
          >
            الحالة: {funnel.status === 'active' ? 'نشط' : 'مسودة'}
          </button>

          {/* Mobile editor/preview toggle */}
          <div className="flex lg:hidden rounded-xl border border-slate-200 bg-white p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => setMobilePane('editor')}
              className={`rounded-lg px-3 py-1 ${
                mobilePane === 'editor' ? 'bg-slate-900 text-white' : 'text-slate-600'
              }`}
            >
              التعديل
            </button>
            <button
              type="button"
              onClick={() => setMobilePane('preview')}
              className={`rounded-lg px-3 py-1 ${
                mobilePane === 'preview' ? 'bg-slate-900 text-white' : 'text-slate-600'
              }`}
            >
              معاينة
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* EDITOR PANEL */}
        <form
          onSubmit={handleSave}
          className={`lg:col-span-7 space-y-4 ${
            mobilePane === 'preview' ? 'hidden lg:block' : 'block'
          }`}
        >
          {/* Section Tabs */}
          <div className="flex gap-1.5 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xs">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                    active
                      ? 'bg-teal-700 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-5">
            {/* TAB 1: BASIC & MEDIA */}
            {activeTab === 'basic' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-extrabold text-slate-700">
                      اسم الفانيل (Funnel Name) *
                    </label>
                    <input
                      type="text"
                      value={funnel.name}
                      onChange={(e) => handleNameChange(e.target.value)}
                      placeholder="مثال: فانيل الساعة الذكية"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-teal-700 focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-extrabold text-slate-700">
                      الرابط (Slug) *
                    </label>
                    <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 overflow-hidden focus-within:border-teal-700 focus-within:bg-white" dir="ltr">
                      <span className="bg-slate-100 px-2.5 py-2.5 text-xs font-bold text-slate-500 border-r border-slate-200">
                        /funnel/
                      </span>
                      <input
                        type="text"
                        value={funnel.slug}
                        onChange={(e) => {
                          setSlugTouched(true);
                          updateField('slug', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'));
                        }}
                        placeholder="my-product"
                        className="w-full bg-transparent px-3 py-2.5 text-sm font-bold text-slate-900 outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-extrabold text-slate-700">
                      اسم المنتج (Product Name) *
                    </label>
                    <input
                      type="text"
                      value={funnel.productName}
                      onChange={(e) => updateField('productName', e.target.value)}
                      placeholder="مثال: ساعة ذكية ألترا مقاومة للماء"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-teal-700 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-extrabold text-slate-700">
                      كود النورس للمنتج (Nawris SKU) *
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={funnel.nawrisSku || ''}
                      onChange={(e) => updateField('nawrisSku', e.target.value)}
                      placeholder="مثال: ARGAN-SERUM-01"
                      className={`w-full rounded-xl border px-3.5 py-2.5 text-sm font-bold outline-none ${
                        !(funnel.nawrisSku || '').trim()
                          ? 'border-rose-300 bg-rose-50/70 focus:border-rose-600'
                          : 'border-slate-200 bg-slate-50 focus:border-teal-700 focus:bg-white'
                      }`}
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-extrabold text-slate-700">
                    العنوان الرئيسي (Headline)
                  </label>
                  <input
                    type="text"
                    value={funnel.headline}
                    onChange={(e) => updateField('headline', e.target.value)}
                    placeholder="عنوان تسويقي جذاب فوق الاستمارة"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-teal-700 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-extrabold text-slate-700">
                    الوصف المختصر (Subheadline)
                  </label>
                  <textarea
                    rows={2}
                    value={funnel.subheadline}
                    onChange={(e) => updateField('subheadline', e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium outline-none focus:border-teal-700 focus:bg-white"
                  />
                </div>

                {/* Media Mode + Optional Video URL / Upload */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-extrabold text-slate-800">
                      وضع عرض الوسائط (Media Mode)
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
                          onClick={() => updateField('mediaMode', m.id)}
                          className={`rounded-xl border py-2 text-xs font-extrabold transition ${
                            (funnel.mediaMode || DEFAULT_MEDIA_MODE) === m.id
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
                    <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                      <label className="flex items-center gap-1.5 text-xs font-extrabold text-slate-700">
                        <Video className="h-4 w-4 text-teal-700" />
                        <span>الفيديو (اختياري — رابط أو رفع من الجهاز)</span>
                      </label>
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-white border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100">
                        <Video className="h-3.5 w-3.5 text-teal-700" />
                        <span>{videoUploading ? 'جاري الرفع والضغط…' : 'رفع فيديو من الجهاز'}</span>
                        <input
                          type="file"
                          accept="video/*"
                          onChange={handleVideoUpload}
                          className="sr-only"
                        />
                      </label>
                    </div>
                    <input
                      type="text"
                      dir="ltr"
                      value={funnel.videoUrl}
                      onChange={(e) => updateField('videoUrl', e.target.value)}
                      placeholder="https://.../video.mp4 or https://youtube.com/watch?v=..."
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium outline-none focus:border-teal-700"
                    />
                    {videoPreviewUrl && !videoPreviewUrl.includes('youtube') && !videoPreviewUrl.includes('vimeo') && (
                      <div className="mt-2 rounded-xl border border-slate-200 bg-black p-2">
                        <video
                          src={videoPreviewUrl}
                          controls
                          muted
                          className="max-h-40 w-full rounded-lg object-contain"
                        />
                        <button
                          type="button"
                          onClick={() => updateField('videoUrl', '')}
                          className="mt-1.5 inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white"
                        >
                          حذف الفيديو
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Section Order Selector */}
                <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-xs font-black text-slate-900">
                        ترتيب أقسام الصفحة (Section Order)
                      </h3>
                      <p className="text-[11px] font-medium text-slate-600">
                        تحكم في ظهور الفيديو/الصور أولاً أو الفورم مباشرة عند الدخول
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          updateField('sectionOrder', [
                            'form',
                            'landing_images',
                            'media',
                            'benefits',
                            'reviews',
                            'faq',
                            'related',
                          ])
                        }
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-extrabold transition ${
                          currentSectionOrder[0] === 'form'
                            ? 'bg-amber-600 text-white border-amber-600'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        الفورم أولاً (Form First)
                      </button>
                      <button
                        type="button"
                        onClick={() => updateField('sectionOrder', [...DEFAULT_SECTION_ORDER])}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                      >
                        الترتيب الافتراضي
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    {currentSectionOrder.map((secId, idx) => (
                      <div
                        key={secId}
                        className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-800"
                      >
                        <div className="flex items-center gap-2">
                          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-100 text-[11px] font-black text-slate-700">
                            {idx + 1}
                          </span>
                          <span>{SECTION_LABELS[secId]}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveSection(idx, -1)}
                            className="rounded-lg border border-slate-200 p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                            aria-label="تحريك للأعلى"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === currentSectionOrder.length - 1}
                            onClick={() => moveSection(idx, 1)}
                            className="rounded-lg border border-slate-200 p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                            aria-label="تحريك للأسفل"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Lightfunnels-style Vertical Stacked Landing Page Images */}
                <LandingImagesEditor
                  images={funnel.landingImages || []}
                  onChange={(imgs) => updateField('landingImages', imgs)}
                />

                {/* Product Photos */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-extrabold text-slate-800">
                      صور المنتج (Product Photos)
                    </label>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-white border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100">
                      <ImagePlus className="h-3.5 w-3.5 text-teal-700" />
                      <span>رفع صورة من الجهاز</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleFileUpload}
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
                      placeholder="https://example.com/product-photo.jpg"
                      className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium outline-none focus:border-teal-700"
                    />
                    <button
                      type="button"
                      onClick={handleAddPhotoUrl}
                      className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>إضافة</span>
                    </button>
                  </div>

                  {funnel.productPhotos.length > 0 && (
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 pt-1">
                      {funnel.productPhotos.map((photo, idx) => (
                        <div
                          key={`${photo.slice(0, 30)}-${idx}`}
                          className="group relative aspect-square overflow-hidden rounded-xl border border-slate-200 bg-white"
                        >
                          <img
                            src={photo}
                            alt={`صورة ${idx + 1}`}
                            onError={(e) => {
                              e.currentTarget.src = FALLBACK_PRODUCT_SVG;
                            }}
                            className="h-full w-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateField(
                                'productPhotos',
                                funnel.productPhotos.filter((_, i) => i !== idx)
                              )
                            }
                            className="absolute top-1.5 left-1.5 rounded-lg bg-rose-600/90 p-1 text-white opacity-90 hover:bg-rose-700"
                            aria-label="حذف الصورة"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: PRICING & ORDER BUMP */}
            {activeTab === 'pricing' && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-extrabold text-slate-700">
                      السعر الحالي (Price)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={funnel.price}
                      onChange={(e) => {
                        const v = Number(e.target.value) || 0;
                        setFunnel((prev) => ({
                          ...prev,
                          price: v,
                          bundles: {
                            enabled: prev.bundles?.enabled ?? true,
                            price1: v,
                            price2: prev.bundles?.price2,
                            price3: prev.bundles?.price3 ?? Math.round(v * 3 * 0.85),
                            price4: prev.bundles?.price4 ?? Math.round(v * 4 * 0.8),
                          },
                        }));
                      }}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-black outline-none focus:border-teal-700 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-extrabold text-slate-700">
                      السعر القديم (Old Price)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={funnel.oldPrice}
                      onChange={(e) => updateField('oldPrice', Number(e.target.value) || 0)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-bold outline-none focus:border-teal-700 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-extrabold text-slate-700">
                      العملة (Currency)
                    </label>
                    <input
                      type="text"
                      value={funnel.currency}
                      onChange={(e) => updateField('currency', e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-bold outline-none focus:border-teal-700 focus:bg-white"
                    />
                  </div>
                </div>

                {/* Bundle Pricing 1 / 3 / 4 pieces */}
                <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xs font-black text-slate-900">
                        أسعار الباقات (Bundle Pricing: 1 / 2 / 3 / 4 حبات)
                      </h3>
                      <p className="text-[11px] font-medium text-slate-600">
                        يظهر للمشتري خيارات الباقات مع تحديث الكمية والمجموع تلقائياً
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateField('bundles', {
                          enabled: !(funnel.bundles?.enabled ?? true),
                          price1: funnel.bundles?.price1 ?? funnel.price,
                          price2: funnel.bundles?.price2,
                          price3: funnel.bundles?.price3 ?? Math.round(funnel.price * 3 * 0.85),
                          price4: funnel.bundles?.price4 ?? Math.round(funnel.price * 4 * 0.8),
                        })
                      }
                      className={`rounded-xl px-3 py-1 text-xs font-extrabold ${
                        (funnel.bundles?.enabled ?? true)
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {(funnel.bundles?.enabled ?? true) ? 'مفعّل' : 'معطّل'}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">سعر 1 حبة</label>
                      <input
                        type="number"
                        min={0}
                        step="any"
                        value={funnel.bundles?.price1 ?? funnel.price}
                        onChange={(e) => {
                          const v = Number(e.target.value) || 0;
                          setFunnel((prev) => ({
                            ...prev,
                            price: v,
                            bundles: {
                              enabled: prev.bundles?.enabled ?? true,
                              price1: v,
                              price2: prev.bundles?.price2,
                              price3: prev.bundles?.price3 ?? Math.round(v * 3 * 0.85),
                              price4: prev.bundles?.price4 ?? Math.round(v * 4 * 0.8),
                            },
                          }));
                        }}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-black outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">سعر 2 حبات (اختياري)</label>
                      <input
                        type="number"
                        min={0}
                        step="any"
                        placeholder="—"
                        value={funnel.bundles?.price2 ?? ''}
                        onChange={(e) =>
                          updateField('bundles', {
                            enabled: funnel.bundles?.enabled ?? true,
                            price1: funnel.bundles?.price1 ?? funnel.price,
                            price2: Number(e.target.value) || undefined,
                            price3: funnel.bundles?.price3 ?? Math.round(funnel.price * 3 * 0.85),
                            price4: funnel.bundles?.price4 ?? Math.round(funnel.price * 4 * 0.8),
                          })
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-black outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">سعر 3 حبات</label>
                      <input
                        type="number"
                        min={0}
                        step="any"
                        value={funnel.bundles?.price3 ?? Math.round(funnel.price * 3 * 0.85)}
                        onChange={(e) =>
                          updateField('bundles', {
                            enabled: funnel.bundles?.enabled ?? true,
                            price1: funnel.bundles?.price1 ?? funnel.price,
                            price2: funnel.bundles?.price2,
                            price3: Number(e.target.value) || 0,
                            price4: funnel.bundles?.price4 ?? Math.round(funnel.price * 4 * 0.8),
                          })
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-black outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">سعر 4 حبات</label>
                      <input
                        type="number"
                        min={0}
                        step="any"
                        value={funnel.bundles?.price4 ?? Math.round(funnel.price * 4 * 0.8)}
                        onChange={(e) =>
                          updateField('bundles', {
                            enabled: funnel.bundles?.enabled ?? true,
                            price1: funnel.bundles?.price1 ?? funnel.price,
                            price2: funnel.bundles?.price2,
                            price3: funnel.bundles?.price3 ?? Math.round(funnel.price * 3 * 0.85),
                            price4: Number(e.target.value) || 0,
                          })
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-black outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {CURRENCY_OPTIONS.map((cur) => (
                      <button
                        key={cur}
                        type="button"
                        onClick={() => updateField('currency', cur)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-bold border ${
                          funnel.currency === cur
                            ? 'bg-teal-700 text-white border-teal-700'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {cur}
                      </button>
                    ))}
                  </div>
                  {discount > 0 && (
                    <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-extrabold text-emerald-700">
                      نسبة الخصم المحسوبة: {discount}%
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                  <div>
                    <label className="mb-1 block text-xs font-extrabold text-slate-700">
                      تكلفة المنتج على المتجر
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={funnel.productCost ?? 0}
                      onChange={(e) => updateField('productCost', Number(e.target.value) || 0)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold outline-none focus:border-teal-700"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-extrabold text-slate-700">
                      توصيل على المتجر (delivery_cost)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={funnel.deliveryCost ?? 0}
                      onChange={(e) => updateField('deliveryCost', Number(e.target.value) || 0)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold outline-none focus:border-teal-700"
                    />
                    <span className="mt-1 block text-[10px] font-semibold text-slate-500">
                      مجاني للعميل — يُخصم من أرباح المتجر في ERP
                    </span>
                  </div>
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 flex flex-col justify-center">
                    <span className="text-[11px] font-bold text-emerald-800">صافي الربح للقطعة</span>
                    <span className="text-lg font-black text-emerald-700">
                      {(Number(funnel.price) || 0) -
                        (Number(funnel.productCost) || 0) -
                        (Number(funnel.deliveryCost) || 0)}{' '}
                      {funnel.currency}
                    </span>
                  </div>
                </div>

                {/* Order Bump Box */}
                <div className="rounded-2xl border-2 border-dashed border-amber-300 bg-amber-50/50 p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-black text-slate-900">
                        العرض الإضافي (Order Bump)
                      </h3>
                      <p className="text-xs text-slate-600">
                        صندوق عرض إضافي داخل الاستمارة لرفع متوسط قيمة الطلب
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateField('orderBump', {
                          ...funnel.orderBump,
                          enabled: !funnel.orderBump.enabled,
                        })
                      }
                      className={`rounded-xl px-4 py-1.5 text-xs font-extrabold transition ${
                        funnel.orderBump.enabled
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {funnel.orderBump.enabled ? 'مفعّل (ON)' : 'معطّل (OFF)'}
                    </button>
                  </div>

                  {funnel.orderBump.enabled && (
                    <div className="space-y-3 pt-1">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-xs font-bold text-slate-700">
                            عنوان العرض الإضافي
                          </label>
                          <input
                            type="text"
                            value={funnel.orderBump.title}
                            onChange={(e) =>
                              updateField('orderBump', {
                                ...funnel.orderBump,
                                title: e.target.value,
                              })
                            }
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold outline-none focus:border-amber-500"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-bold text-slate-700">
                            سعر العرض الإضافي ({funnel.currency})
                          </label>
                          <input
                            type="number"
                            min={0}
                            step="any"
                            value={funnel.orderBump.price}
                            onChange={(e) =>
                              updateField('orderBump', {
                                ...funnel.orderBump,
                                price: Number(e.target.value) || 0,
                              })
                            }
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-black outline-none focus:border-amber-500"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-bold text-slate-700">
                          نص العرض الإضافي (Order Bump Text)
                        </label>
                        <textarea
                          rows={2}
                          value={funnel.orderBump.text}
                          onChange={(e) =>
                            updateField('orderBump', {
                              ...funnel.orderBump,
                              text: e.target.value,
                            })
                          }
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-amber-500"
                        />
                      </div>

                      <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-800">
                        <input
                          type="checkbox"
                          checked={funnel.orderBump.checkedByDefault}
                          onChange={(e) =>
                            updateField('orderBump', {
                              ...funnel.orderBump,
                              checkedByDefault: e.target.checked,
                            })
                          }
                          className="h-4 w-4 accent-amber-600"
                        />
                        <span>محدد تلقائياً افتراضياً (Checked by default)</span>
                      </label>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: FORM FIELDS & DELIVERY */}
            {activeTab === 'form' && (
              <div className="space-y-4">
                <h3 className="text-sm font-black text-slate-900">
                  حقول استمارة الطلب (Form Fields)
                </h3>
                <div className="space-y-3">
                  {(
                    [
                      { key: 'nom', title: 'Full Name — الاسم الكامل' },
                      { key: 'telephone', title: 'Phone — رقم الهاتف' },
                      { key: 'ville', title: 'City — المدينة' },
                      { key: 'quantite', title: 'Quantity — الكمية' },
                    ] as const
                  ).map(({ key, title }) => {
                    const field = funnel.formFields[key];
                    return (
                      <div
                        key={key}
                        className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-black text-slate-900">{title}</span>
                          <div className="flex items-center gap-3 text-xs font-bold">
                            <label className="inline-flex items-center gap-1.5 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={field.enabled}
                                onChange={(e) =>
                                  updateField('formFields', {
                                    ...funnel.formFields,
                                    [key]: { ...field, enabled: e.target.checked },
                                  })
                                }
                                className="h-4 w-4 accent-teal-700"
                              />
                              <span>مفعّل</span>
                            </label>
                            {key !== 'quantite' && (
                              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={field.required}
                                  onChange={(e) =>
                                    updateField('formFields', {
                                      ...funnel.formFields,
                                      [key]: { ...field, required: e.target.checked },
                                    })
                                  }
                                  className="h-4 w-4 accent-teal-700"
                                />
                                <span>إجباري</span>
                              </label>
                            )}
                          </div>
                        </div>

                        {field.enabled && (
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <input
                              type="text"
                              value={field.label}
                              onChange={(e) =>
                                updateField('formFields', {
                                  ...funnel.formFields,
                                  [key]: { ...field, label: e.target.value },
                                })
                              }
                              placeholder="اسم الحقل"
                              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold outline-none"
                            />
                            {key !== 'quantite' && (
                              <input
                                type="text"
                                value={field.placeholder}
                                onChange={(e) =>
                                  updateField('formFields', {
                                    ...funnel.formFields,
                                    [key]: { ...field, placeholder: e.target.value },
                                  })
                                }
                                placeholder="النص التوضيحي Placeholder"
                                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium outline-none"
                              />
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-extrabold text-slate-700">
                    نص التوصيل (Delivery Text)
                  </label>
                  <input
                    type="text"
                    value={funnel.deliveryText}
                    onChange={(e) => updateField('deliveryText', e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-teal-700 focus:bg-white"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-extrabold text-slate-700">
                      عنوان صفحة الشكر (Thank You Title)
                    </label>
                    <input
                      type="text"
                      value={funnel.thankYouTitle}
                      onChange={(e) => updateField('thankYouTitle', e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-bold outline-none focus:border-teal-700 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-extrabold text-slate-700">
                      رسالة صفحة الشكر
                    </label>
                    <input
                      type="text"
                      value={funnel.thankYouSubtitle}
                      onChange={(e) => updateField('thankYouSubtitle', e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium outline-none focus:border-teal-700 focus:bg-white"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: INTEGRATIONS & COLORS */}
            {activeTab === 'integrations' && (
              <div className="space-y-5">
                <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-black text-slate-900">
                      <PackageCheck className="h-4 w-4 text-teal-700" />
                      <span>ربط المنتج بـ النورس (Nawris SKU &amp; Client Code)</span>
                    </div>
                    {resolveNawrisSku(funnel) ? (
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-800">
                        مربوط: {resolveNawrisSku(funnel)}
                      </span>
                    ) : (
                      <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-extrabold text-rose-800">
                        هذا المنتج غير مربوط بالنورس
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        كود SKU / معرّف المنتج في النورس *
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={funnel.nawrisSku || ''}
                        onChange={(e) => updateField('nawrisSku', e.target.value)}
                        placeholder={resolveNawrisSku(funnel) || 'مثال: ARGAN-SERUM-01'}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold outline-none focus:border-teal-700"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        كود العميل في النورس (client_code)
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={funnel.nawrisClientCode ?? DEFAULT_NAWRIS_CLIENT_CODE}
                        onChange={(e) => updateField('nawrisClientCode', e.target.value)}
                        placeholder={DEFAULT_NAWRIS_CLIENT_CODE}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold outline-none focus:border-teal-700"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {Object.values(NAWRIS_PRODUCT_SKU_MAP).map((item) => (
                      <button
                        key={item.sku}
                        type="button"
                        onClick={() => updateField('nawrisSku', item.sku)}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                          (funnel.nawrisSku || resolveNawrisSku(funnel)) === item.sku
                            ? 'bg-teal-700 text-white border-teal-700'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {item.sku}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-extrabold text-slate-700">
                    معرّف Meta Pixel ID
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={funnel.metaPixelId}
                    onChange={(e) => updateField('metaPixelId', e.target.value.replace(/\D/g, ''))}
                    placeholder="مثال: 123456789012345"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-bold outline-none focus:border-teal-700 focus:bg-white"
                  />
                  <p className="mt-1 text-[11px] text-slate-500">
                    يتتبع تلقائياً PageView و ViewContent و InitiateCheckout و Purchase.
                  </p>
                </div>

                <div>
                  <div className="mb-3 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2.5 text-xs font-bold text-emerald-900">
                    ✅ جميع طلبات هذا الفانيل تُرسل تلقائياً إلى نظام Arencia ERP (Google Sheet / NN / Nawris) مع اسم الفانيل واسم المنتج، مع الحفاظ على Pixel و WhatsApp الخاصين بهذا الفانيل.
                  </div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label className="flex items-center gap-1.5 text-xs font-extrabold text-slate-700">
                      <FileSpreadsheet className="h-4 w-4 text-emerald-700" />
                      <span>رابط Google Sheet إضافي خاص بهذا الفانيل (اختياري)</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setScriptModalOpen(true)}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[11px] font-extrabold text-emerald-800 hover:bg-emerald-100"
                    >
                      <HelpCircle className="h-3.5 w-3.5" />
                      <span>احصل على كود Sheet</span>
                    </button>
                  </div>
                  <input
                    type="url"
                    dir="ltr"
                    value={funnel.sheetUrl}
                    onChange={(e) => updateField('sheetUrl', e.target.value)}
                    placeholder="https://script.google.com/macros/s/.../exec"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium outline-none focus:border-teal-700 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-extrabold text-slate-700">
                    رقم الواتساب (WhatsApp Number بالرمز الدولي بدون +)
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={funnel.whatsappNumber}
                    onChange={(e) => updateField('whatsappNumber', e.target.value.replace(/\D/g, ''))}
                    placeholder="212600000000"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-bold outline-none focus:border-teal-700 focus:bg-white"
                  />
                </div>

                {/* Colors */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-black text-slate-900">
                      ألوان الفانيل الاختيارية (Primary / Secondary / Background)
                    </h3>
                    <button
                      type="button"
                      onClick={() =>
                        setFunnel((prev) => ({
                          ...prev,
                          primaryColor: DEFAULT_PRIMARY_COLOR,
                          secondaryColor: DEFAULT_SECONDARY_COLOR,
                          backgroundColor: DEFAULT_BACKGROUND_COLOR,
                        }))
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>الافتراضي (شوكولاتة / كريمي / ذهبي)</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        اللون الأساسي (Primary)
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={funnel.primaryColor || DEFAULT_PRIMARY_COLOR}
                          onChange={(e) => updateField('primaryColor', e.target.value)}
                          className="h-10 w-10 shrink-0 cursor-pointer rounded-lg border border-slate-200 bg-white p-1"
                        />
                        <input
                          type="text"
                          dir="ltr"
                          value={funnel.primaryColor || DEFAULT_PRIMARY_COLOR}
                          onChange={(e) => updateField('primaryColor', e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-bold uppercase outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        اللون الثانوي (Secondary)
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={funnel.secondaryColor || DEFAULT_SECONDARY_COLOR}
                          onChange={(e) => updateField('secondaryColor', e.target.value)}
                          className="h-10 w-10 shrink-0 cursor-pointer rounded-lg border border-slate-200 bg-white p-1"
                        />
                        <input
                          type="text"
                          dir="ltr"
                          value={funnel.secondaryColor || DEFAULT_SECONDARY_COLOR}
                          onChange={(e) => updateField('secondaryColor', e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-bold uppercase outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        لون الخلفية (Background)
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={funnel.backgroundColor || DEFAULT_BACKGROUND_COLOR}
                          onChange={(e) => updateField('backgroundColor', e.target.value)}
                          className="h-10 w-10 shrink-0 cursor-pointer rounded-lg border border-slate-200 bg-white p-1"
                        />
                        <input
                          type="text"
                          dir="ltr"
                          value={funnel.backgroundColor || DEFAULT_BACKGROUND_COLOR}
                          onChange={(e) => updateField('backgroundColor', e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-bold uppercase outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {COLOR_PRESETS.map((preset) => (
                      <button
                        key={preset.name}
                        type="button"
                        onClick={() =>
                          setFunnel((prev) => ({
                            ...prev,
                            primaryColor: preset.primary,
                            secondaryColor: preset.secondary,
                            backgroundColor: preset.background,
                          }))
                        }
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                      >
                        <span className="flex -space-x-1">
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-white"
                            style={{ backgroundColor: preset.primary }}
                          />
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-white"
                            style={{ backgroundColor: preset.secondary }}
                          />
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-slate-300"
                            style={{ backgroundColor: preset.background }}
                          />
                        </span>
                        <span>{preset.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 5: BENEFITS, REVIEWS, FAQ */}
            {activeTab === 'content' && (
              <div className="space-y-6">
                {/* 3 Benefits */}
                <div className="space-y-3">
                  <h3 className="text-sm font-black text-slate-900">
                    بطاقات المميزات (3 بطاقات)
                  </h3>
                  {funnel.benefits.slice(0, 3).map((b, idx) => (
                    <div
                      key={b.id || idx}
                      className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-teal-800">
                          الميزة #{idx + 1}
                        </span>
                        <select
                          value={b.icon}
                          onChange={(e) => {
                            const copy = [...funnel.benefits];
                            copy[idx] = { ...b, icon: e.target.value };
                            updateField('benefits', copy);
                          }}
                          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-bold"
                        >
                          <option value="sparkles">تألق</option>
                          <option value="shield">ضمان</option>
                          <option value="truck">توصيل</option>
                          <option value="zap">سرعة</option>
                          <option value="award">جودة</option>
                        </select>
                      </div>
                      <input
                        type="text"
                        value={b.title}
                        onChange={(e) => {
                          const copy = [...funnel.benefits];
                          copy[idx] = { ...b, title: e.target.value };
                          updateField('benefits', copy);
                        }}
                        placeholder="عنوان الميزة"
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold outline-none"
                      />
                      <textarea
                        rows={2}
                        value={b.description}
                        onChange={(e) => {
                          const copy = [...funnel.benefits];
                          copy[idx] = { ...b, description: e.target.value };
                          updateField('benefits', copy);
                        }}
                        placeholder="وصف الميزة"
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium outline-none"
                      />
                    </div>
                  ))}
                </div>

                {/* 6 Reviews */}
                <div className="space-y-3 border-t border-slate-200 pt-5">
                  <h3 className="text-sm font-black text-slate-900">
                    آراء العملاء (6 تقييمات)
                  </h3>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {funnel.reviews.slice(0, 6).map((rev, idx) => (
                      <div
                        key={rev.id || idx}
                        className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3 space-y-2"
                      >
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={rev.name}
                            onChange={(e) => {
                              const copy = [...funnel.reviews];
                              copy[idx] = { ...rev, name: e.target.value };
                              updateField('reviews', copy);
                            }}
                            placeholder="الاسم"
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold outline-none"
                          />
                          <input
                            type="text"
                            value={rev.city}
                            onChange={(e) => {
                              const copy = [...funnel.reviews];
                              copy[idx] = { ...rev, city: e.target.value };
                              updateField('reviews', copy);
                            }}
                            placeholder="المدينة"
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium outline-none"
                          />
                        </div>
                        <textarea
                          rows={2}
                          value={rev.comment}
                          onChange={(e) => {
                            const copy = [...funnel.reviews];
                            copy[idx] = { ...rev, comment: e.target.value };
                            updateField('reviews', copy);
                          }}
                          placeholder="التعليق"
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium outline-none"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* 4 FAQs */}
                <div className="space-y-3 border-t border-slate-200 pt-5">
                  <h3 className="text-sm font-black text-slate-900">
                    الأسئلة الشائعة (4 أسئلة)
                  </h3>
                  {funnel.faqs.slice(0, 4).map((faq, idx) => (
                    <div
                      key={faq.id || idx}
                      className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2"
                    >
                      <input
                        type="text"
                        value={faq.question}
                        onChange={(e) => {
                          const copy = [...funnel.faqs];
                          copy[idx] = { ...faq, question: e.target.value };
                          updateField('faqs', copy);
                        }}
                        placeholder={`السؤال ${idx + 1}`}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold outline-none"
                      />
                      <textarea
                        rows={2}
                        value={faq.answer}
                        onChange={(e) => {
                          const copy = [...funnel.faqs];
                          copy[idx] = { ...faq, answer: e.target.value };
                          updateField('faqs', copy);
                        }}
                        placeholder="الإجابة"
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium outline-none"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Save Bar inside form */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <Check className="h-4 w-4 text-emerald-600" />
                <span>تتحدث المعاينة مباشرة أثناء التعديل</span>
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-6 py-2.5 text-sm font-black text-white shadow-lg shadow-teal-700/20 hover:bg-teal-800"
              >
                <Save className="h-4 w-4" />
                <span>حفظ الفانيل</span>
              </button>
            </div>
          </div>
        </form>

        {/* LIVE MOBILE PREVIEW */}
        <div
          className={`lg:col-span-5 lg:sticky lg:top-20 ${
            mobilePane === 'preview' ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="rounded-3xl border border-slate-200 bg-slate-900 p-3 shadow-2xl">
            <div className="mb-2.5 flex items-center justify-between px-2 text-xs font-bold text-slate-300">
              <span className="flex items-center gap-1.5">
                <Smartphone className="h-4 w-4 text-emerald-400" />
                <span>معاينة الموبايل المباشرة</span>
              </span>
              <span dir="ltr" className="text-[11px] text-slate-400 truncate max-w-[180px]">
                /funnel/{funnel.slug || 'my-product'}
              </span>
            </div>

            <div className="h-[680px] overflow-y-auto rounded-2xl bg-white">
              <FunnelView
                funnel={funnel}
                sessionId="builder-preview"
                previewMode
              />
            </div>
          </div>
        </div>
      </div>

      <AppsScriptModal
        open={scriptModalOpen}
        onClose={() => setScriptModalOpen(false)}
      />
    </AdminLayout>
  );
}

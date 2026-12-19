import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ImagePlus,
  Layers,
  Loader2,
  Plus,
  Trash2,
} from 'lucide-react';
import { FALLBACK_PRODUCT_SVG } from '../data/demoFunnels';
import { saveUploadedLandingImage } from '../utils/mediaStore';
import { SmartImage } from './SmartImage';
import { useToast } from './Toast';

interface LandingImagesEditorProps {
  images: string[];
  onChange: (next: string[]) => void;
}

export function LandingImagesEditor({ images, onChange }: LandingImagesEditorProps) {
  const { showToast } = useToast();
  const [urlText, setUrlText] = useState('');
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const added: string[] = [];
      for (const file of Array.from(files)) {
        const uri = await saveUploadedLandingImage(file);
        added.push(uri);
      }
      onChange([...images, ...added]);
      showToast(`تمت إضافة ${added.length} صورة لصفحة الهبوط`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'تعذر رفع الصور', 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleAddUrls = () => {
    const lines = urlText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l && /^https?:\/\//i.test(l));
    if (!lines.length) {
      showToast('أدخل رابط صورة صحيح يبدأ بـ https://', 'error');
      return;
    }
    onChange([...images, ...lines]);
    setUrlText('');
    showToast(`تمت إضافة ${lines.length} رابط صورة`);
  };

  const move = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= images.length) return;
    const copy = [...images];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    onChange(copy);
  };

  const remove = (idx: number) => {
    onChange(images.filter((_, i) => i !== idx));
  };

  return (
    <div className="rounded-2xl border-2 border-dashed border-amber-300 bg-amber-50/50 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-1.5 text-xs font-black text-slate-900">
            <Layers className="h-4 w-4 text-amber-700" />
            <span>صور صفحة الهبوط (صور فوق بعض — مثل Lightfunnels)</span>
          </h3>
          <p className="mt-0.5 text-[11px] font-medium text-slate-600">
            تُعرض الصور عمودياً متلاصقة بدون فواصل من الأعلى للأسفل — ارفع أي عدد من الصور بدقة عالية.
          </p>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-900 px-3 py-1.5 text-xs font-extrabold text-white hover:bg-amber-800 shadow-xs">
          {uploading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <ImagePlus className="h-3.5 w-3.5" />
          )}
          <span>{uploading ? 'جاري الرفع…' : 'رفع صور متعددة'}</span>
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={handleUpload}
            className="sr-only"
          />
        </label>
      </div>

      {/* Add 1 or multiple URLs (one per line) */}
      <div className="flex flex-col gap-2 sm:flex-row">
        <textarea
          rows={2}
          dir="ltr"
          value={urlText}
          onChange={(e) => setUrlText(e.target.value)}
          placeholder={'https://.../banner-1.webp\nhttps://.../banner-2.webp'}
          className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium outline-none focus:border-amber-600"
        />
        <button
          type="button"
          onClick={handleAddUrls}
          className="inline-flex items-center justify-center gap-1 rounded-xl bg-slate-900 px-4 py-2 text-xs font-extrabold text-white hover:bg-slate-800 shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>إضافة</span>
        </button>
      </div>

      {/* Ordered Vertical Stack List */}
      {images.length === 0 ? (
        <div className="rounded-xl border border-dashed border-amber-200 bg-white/70 py-5 text-center text-xs font-bold text-slate-500">
          لا توجد صور هبوط بعد — ارفع صورك من الجهاز أو الصق الروابط (سطر لكل صورة).
        </div>
      ) : (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[11px] font-extrabold text-slate-700">
            <span>الترتيب من الأعلى للأسفل ({images.length} صورة):</span>
            <button
              type="button"
              onClick={() => onChange([])}
              className="text-rose-600 hover:underline"
            >
              حذف الكل
            </button>
          </div>
          <div className="space-y-2 max-h-72 overflow-y-auto pl-1">
            {images.map((img, idx) => (
              <div
                key={`${img.slice(0, 30)}-${idx}`}
                className="flex items-center justify-between gap-2.5 rounded-xl border border-slate-200 bg-white p-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-100 text-[11px] font-black text-amber-900">
                    {idx + 1}
                  </span>
                  <div className="h-14 w-12 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                    <SmartImage
                      src={img}
                      alt={`صورة هبوط ${idx + 1}`}
                      fallback={FALLBACK_PRODUCT_SVG}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-[11px] font-bold text-slate-700" dir="ltr">
                      {img.startsWith('idb://') ? 'صورة مرفوعة من الجهاز (دقة عالية)' : img}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => move(idx, -1)}
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                    aria-label="تحريك للأعلى"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === images.length - 1}
                    onClick={() => move(idx, 1)}
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                    aria-label="تحريك للأسفل"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(idx)}
                    className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100"
                    aria-label="حذف"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Compact Seamless Vertical Preview */}
          <details className="rounded-xl border border-amber-200 bg-white overflow-hidden">
            <summary className="cursor-pointer px-3 py-2 text-[11px] font-extrabold text-amber-900 bg-amber-50/70">
              👁 معاينة سريعة فوق بعض ({images.length})
            </summary>
            <div className="mx-auto max-w-[260px] flex flex-col gap-0 py-2">
              {images.map((img, idx) => (
                <SmartImage
                  key={`pv-${idx}`}
                  src={img}
                  alt={`معاينة ${idx + 1}`}
                  fallback={FALLBACK_PRODUCT_SVG}
                  className="block w-full h-auto"
                />
              ))}
            </div>
          </details>
        </div>
      )}
    </div>
  );
}

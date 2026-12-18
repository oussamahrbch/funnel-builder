import { useState } from 'react';
import { Copy, Check, X, FileSpreadsheet } from 'lucide-react';
import { GOOGLE_APPS_SCRIPT_TEMPLATE } from '../data/demoFunnels';

interface AppsScriptModalProps {
  open: boolean;
  onClose: () => void;
}

export function AppsScriptModal({ open, onClose }: AppsScriptModalProps) {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(GOOGLE_APPS_SCRIPT_TEMPLATE);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden animate-fade-in-up">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                ربط Google Sheet عبر Apps Script
              </h3>
              <p className="text-xs text-slate-500">
                يدعم الطلبات + السلات المتروكة + متصفح فيسبوك بدون أخطاء CORS
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200"
            aria-label="إغلاق"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-5 max-h-[75vh] overflow-y-auto">
          <ol className="list-decimal list-inside space-y-1.5 text-sm text-slate-700 bg-emerald-50/70 border border-emerald-200 rounded-xl p-3.5">
            <li>افتح Google Sheet جديد ثم اذهب إلى <strong>Extensions &larr; Apps Script</strong>.</li>
            <li>احذف الكود الموجود والصق الكود التالي كاملاً ثم احفظ.</li>
            <li>اضغط <strong>Deploy &larr; New deployment &larr; Web app</strong>.</li>
            <li>اختر <strong>Execute as: Me</strong> و <strong>Who has access: Anyone</strong>.</li>
            <li>انسخ رابط <strong>Web app URL</strong> والصقه في حقل Google Sheet URL داخل الباني.</li>
          </ol>

          <div className="relative">
            <button
              type="button"
              onClick={handleCopy}
              className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-700"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'تم النسخ' : 'نسخ الكود'}
            </button>
            <pre
              dir="ltr"
              className="rounded-xl bg-slate-950 p-4 pt-12 text-xs text-slate-100 overflow-x-auto leading-relaxed"
            >
              <code>{GOOGLE_APPS_SCRIPT_TEMPLATE}</code>
            </pre>
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-200 bg-slate-50 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-bold text-white hover:bg-slate-800"
          >
            فهمت، إغلاق
          </button>
        </div>
      </div>
    </div>
  );
}

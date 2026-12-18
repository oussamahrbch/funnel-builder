export function generateId(prefix = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 8);
  const ts = Date.now().toString(36);
  return `${prefix}-${ts}-${rand}`;
}

export function slugify(input: string): string {
  const cleaned = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

  if (cleaned) return cleaned;
  return `funnel-${Math.random().toString(36).slice(2, 6)}`;
}

export function formatPrice(amount: number, currency: string): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const formatted = Number.isInteger(safe) ? String(safe) : safe.toFixed(2);
  return `${formatted} ${currency || 'درهم'}`.trim();
}

export function calcDiscountPercent(price: number, oldPrice: number): number {
  if (!Number.isFinite(price) || !Number.isFinite(oldPrice) || oldPrice <= price || oldPrice <= 0) {
    return 0;
  }
  return Math.round(((oldPrice - price) / oldPrice) * 100);
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const digits = (phone || '').replace(/\D+/g, '');
  if (!digits) return '';
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function isToday(isoDate: string): boolean {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return false;
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

export function formatArabicDate(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  try {
    return new Intl.DateTimeFormat('ar-MA', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
  } catch {
    return d.toLocaleString();
  }
}

export function isFacebookInAppBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /FBAN|FBAV|FB_IAB|Instagram|Messenger/i.test(ua);
}

export function getPublicFunnelPath(slug: string): string {
  return `/funnel/${encodeURIComponent(slug)}`;
}

export function getFullPublicFunnelUrl(slug: string): string {
  if (typeof window === 'undefined') return getPublicFunnelPath(slug);
  const base = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
  return `${window.location.origin}${base}/funnel/${encodeURIComponent(slug)}`;
}

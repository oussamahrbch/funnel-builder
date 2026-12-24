import { safeGetItem, safeSetItem } from './storage';

const SRC_KEY = 'fb_cod_src';

export interface AttributionData {
  source: string;
  campaign: string;
  ad: string;
  adset: string;
  placement: string;
  fbp: string;
  fbc: string;
  url: string;
}

function readCookie(name: string): string {
  if (typeof document === 'undefined') return '';
  try {
    const m = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
    return m ? decodeURIComponent(m[1]) : '';
  } catch {
    return '';
  }
}

// Ad parameters carried by the current page URL, or null for a direct visit.
function readUrlAttribution() {
  if (typeof window === 'undefined') return null;
  try {
    const qs = new URLSearchParams(window.location.search);
    if (!qs.get('utm_source') && !qs.get('fbclid') && !qs.get('ttclid')) return null;
    return {
      source:
        qs.get('utm_source') ||
        (qs.get('fbclid') ? 'facebook' : qs.get('ttclid') ? 'tiktok' : 'direct'),
      campaign: qs.get('utm_campaign') || qs.get('utm_id') || '',
      ad: qs.get('utm_content') || '',
      adset: qs.get('utm_term') || '',
      placement: qs.get('utm_placement') || qs.get('placement') || '',
    };
  } catch {
    return null;
  }
}

export function captureAttribution(): void {
  const fromUrl = readUrlAttribution();
  if (fromUrl) safeSetItem(SRC_KEY, JSON.stringify(fromUrl));
}

export function getAttribution(): AttributionData {
  let saved = {
    source: 'direct',
    campaign: '',
    ad: '',
    adset: '',
    placement: '',
  };

  try {
    const raw = safeGetItem(SRC_KEY);
    if (raw) {
      saved = { ...saved, ...JSON.parse(raw) };
    }
  } catch {
    // Use default attribution
  }
  saved = { ...saved, ...readUrlAttribution() };

  let fbclid = '';
  let cleanUrl = '';
  if (typeof window !== 'undefined') {
    try {
      const qs = new URLSearchParams(window.location.search);
      fbclid = qs.get('fbclid') || '';
      cleanUrl = window.location.href.split('#')[0].slice(0, 300);
    } catch {
      cleanUrl = '';
    }
  }

  const fbcFallback = fbclid ? `fb.1.${Date.now()}.${fbclid}` : '';

  return {
    source: saved.source || 'direct',
    campaign: saved.campaign || '',
    ad: saved.ad || '',
    adset: saved.adset || '',
    placement: saved.placement || '',
    fbp: readCookie('_fbp'),
    fbc: readCookie('_fbc') || fbcFallback,
    url: cleanUrl,
  };
}

export function normalizePhoneDigits(raw: string): string {
  const converted = String(raw || '').replace(/[٠-٩]/g, (d) =>
    String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))
  );
  const trimmed = converted.trim();
  const digits = trimmed.replace(/[^\d]/g, '');
  if (!digits) return trimmed;
  // Normalize Libyan numbers like Arencia (0912345678), keep international/Moroccan digits intact
  const lyMatch = digits.match(/^(?:00218|218|0)?(9[1-6]\d{7})$/);
  if (lyMatch) return `0${lyMatch[1]}`;
  return digits;
}

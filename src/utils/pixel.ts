declare global {
  interface Window {
    fbq?: ((...args: unknown[]) => void) & {
      callMethod?: (...args: unknown[]) => void;
      queue?: unknown[];
      loaded?: boolean;
      version?: string;
      push?: (...args: unknown[]) => void;
    };
    _fbq?: unknown;
    __fbInitPixels?: Record<string, boolean>;
    __fbHeadPageViewUrl?: string;
    gtag?: (...args: unknown[]) => void;
  }
}

const initializedPixels = new Set<string>();

function isValidPixelId(pixelId: string): boolean {
  return /^\d{5,25}$/.test((pixelId || '').trim());
}

export function toIsoCurrency(currency?: string): string {
  const raw = (currency || '').trim();
  const upper = raw.toUpperCase();
  if (/^[A-Z]{3}$/.test(upper)) return upper;
  if (raw.includes('د.ل') || raw.includes('دينار ليبي') || raw.includes('ليبي')) return 'LYD';
  if (raw.includes('د.ج') || raw.includes('دج') || raw.includes('جزائري')) return 'DZD';
  if (raw.includes('درهم') || raw.includes('د.م')) return 'MAD';
  if (raw.includes('د.ت') || raw.includes('تونسي')) return 'TND';
  return 'LYD';
}

export function initMetaPixel(pixelId: string): void {
  const id = (pixelId || '').trim();
  if (!isValidPixelId(id) || typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }

  try {
    if (!window.fbq) {
      const fbqFn = function (...args: unknown[]) {
        if (fbqFn.callMethod) {
          fbqFn.callMethod(...args);
        } else {
          fbqFn.queue = fbqFn.queue || [];
          fbqFn.queue.push(args);
        }
      } as NonNullable<Window['fbq']>;

      fbqFn.push = fbqFn;
      fbqFn.loaded = true;
      fbqFn.version = '2.0';
      fbqFn.queue = [];
      window.fbq = fbqFn;
      if (!window._fbq) window._fbq = fbqFn;

      const script = document.createElement('script');
      script.async = true;
      script.src = 'https://connect.facebook.net/en_US/fbevents.js';
      document.head.appendChild(script);
    }

    const alreadyInitInHead = Boolean(window.__fbInitPixels?.[id]);
    if (!initializedPixels.has(id) && !alreadyInitInHead) {
      window.fbq('init', id);
      initializedPixels.add(id);
      window.__fbInitPixels = { ...(window.__fbInitPixels || {}), [id]: true };
    } else if (alreadyInitInHead) {
      initializedPixels.add(id);
    }

    if (alreadyInitInHead && window.__fbHeadPageViewUrl === window.location.pathname) {
      window.__fbHeadPageViewUrl = '';
      return;
    }

    window.fbq('track', 'PageView');
  } catch {
    // Never let ad-blocker or CSP block funnel checkout
  }
}

export function trackPixelEvent(
  pixelId: string,
  eventName: 'ViewContent' | 'InitiateCheckout' | 'Purchase',
  params?: Record<string, unknown>,
  eventId?: string
): void {
  const id = (pixelId || '').trim();
  if (!isValidPixelId(id) || typeof window === 'undefined' || !window.fbq) {
    return;
  }
  try {
    const normalizedParams: Record<string, unknown> = { ...(params || {}) };
    if ('currency' in normalizedParams) {
      normalizedParams.currency = toIsoCurrency(String(normalizedParams.currency || ''));
    }
    if ('value' in normalizedParams) {
      const n = Number(normalizedParams.value);
      if (Number.isFinite(n)) normalizedParams.value = n;
    }
    if (eventId) {
      window.fbq('track', eventName, normalizedParams, { eventID: eventId });
    } else {
      window.fbq('track', eventName, normalizedParams);
    }
  } catch {
    // Ignore pixel runtime errors
  }
}

export function trackGoogleEvent(
  eventName: 'view_item' | 'begin_checkout' | 'purchase',
  params: {
    value: number;
    currency: string;
    itemId: string;
    itemName: string;
    quantity?: number;
    transactionId?: string;
  }
): void {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') {
    return;
  }
  try {
    const isoCurrency = toIsoCurrency(params.currency);
    const value = Number.isFinite(Number(params.value)) ? Number(params.value) : 0;
    const quantity = Math.max(1, Number(params.quantity) || 1);
    const payload: Record<string, unknown> = {
      currency: isoCurrency,
      value,
      items: [
        {
          item_id: params.itemId,
          item_name: params.itemName,
          price: Math.round((value / quantity) * 100) / 100,
          quantity,
        },
      ],
    };
    if (eventName === 'purchase' && params.transactionId) {
      payload.transaction_id = params.transactionId;
    }
    window.gtag('event', eventName, payload);

    const adsSendTo = import.meta.env.VITE_GOOGLE_ADS_PURCHASE_SEND_TO;
    if (eventName === 'purchase' && adsSendTo) {
      window.gtag('event', 'conversion', {
        send_to: adsSendTo,
        value,
        currency: isoCurrency,
        transaction_id: params.transactionId,
      });
    }
  } catch {
    // Never let analytics errors block checkout
  }
}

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
  }
}

const initializedPixels = new Set<string>();

function isValidPixelId(pixelId: string): boolean {
  return /^\d{5,25}$/.test((pixelId || '').trim());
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

    if (!initializedPixels.has(id)) {
      window.fbq('init', id);
      initializedPixels.add(id);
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
    if (eventId) {
      window.fbq('track', eventName, params || {}, { eventID: eventId });
    } else {
      window.fbq('track', eventName, params || {});
    }
  } catch {
    // Ignore pixel runtime errors
  }
}

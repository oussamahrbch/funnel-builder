import type { AbandonedCart, Funnel, PartialOrderDraft } from '../types/funnel';
import { generateId } from './format';
import { safeGetItem, safeGetSessionItem, safeSetItem, safeSetSessionItem } from './storage';

const ABANDONED_KEY = 'fb_abandoned_carts_v1';

function parseCarts(): AbandonedCart[] {
  const raw = safeGetItem(ABANDONED_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as AbandonedCart[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveCarts(carts: AbandonedCart[]): void {
  safeSetItem(ABANDONED_KEY, JSON.stringify(carts));
}

export function getOrCreateSessionId(funnelId: string): string {
  const key = `fb_session_${funnelId}`;
  const existing = safeGetSessionItem(key);
  if (existing) return existing;
  const next = generateId('sess');
  safeSetSessionItem(key, next);
  return next;
}

export function getAbandonedCarts(includeConverted = false): AbandonedCart[] {
  const all = parseCarts();
  return includeConverted ? all : all.filter((c) => !c.converted);
}

export function saveAbandonedCart(
  funnel: Funnel,
  sessionId: string,
  draft: PartialOrderDraft
): AbandonedCart | null {
  const cleanName = (draft.customerName || '').trim();
  const cleanPhone = (draft.phone || '').replace(/\s+/g, '').trim();

  // Only capture when visitor actually started entering contact details
  if (cleanPhone.length < 5 && cleanName.length < 2) {
    return null;
  }

  const qty = Math.max(1, Number(draft.quantity) || 1);
  const bumpExtra =
    funnel.orderBump.enabled && draft.orderBumpIncluded ? Number(funnel.orderBump.price) || 0 : 0;
  const estimatedTotal = (Number(funnel.price) || 0) * qty + bumpExtra;

  const carts = parseCarts();
  const existingIdx = carts.findIndex(
    (c) => c.funnelId === funnel.id && c.sessionId === sessionId
  );

  // Do not reopen already converted session
  if (existingIdx >= 0 && carts[existingIdx].converted) {
    return null;
  }

  const record: AbandonedCart = {
    id: existingIdx >= 0 ? carts[existingIdx].id : generateId('cart'),
    sessionId,
    funnelId: funnel.id,
    funnelName: funnel.name,
    funnelSlug: funnel.slug,
    customerName: cleanName,
    phone: cleanPhone,
    city: (draft.city || '').trim(),
    quantity: qty,
    orderBumpIncluded: Boolean(draft.orderBumpIncluded),
    estimatedTotal,
    currency: funnel.currency,
    updatedAt: new Date().toISOString(),
    converted: false,
  };

  if (existingIdx >= 0) {
    carts[existingIdx] = record;
  } else {
    carts.unshift(record);
  }
  saveCarts(carts);
  return record;
}

const beaconSentSessions = new Set<string>();

export function flushAbandonedCartBeacon(
  funnel: Funnel,
  sessionId: string,
  draft: PartialOrderDraft
): void {
  const saved = saveAbandonedCart(funnel, sessionId, draft);
  if (!saved) return;

  const sheetUrl = (funnel.sheetUrl || '').trim();
  if (!/^https?:\/\/.+/i.test(sheetUrl)) return;
  if (beaconSentSessions.has(sessionId)) return;

  beaconSentSessions.add(sessionId);
  const payload = JSON.stringify({
    type: 'abandoned_cart',
    ...saved,
  });

  try {
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      navigator.sendBeacon(sheetUrl, new Blob([payload], { type: 'text/plain;charset=UTF-8' }));
    } else {
      fetch(sheetUrl, {
        method: 'POST',
        mode: 'no-cors',
        keepalive: true,
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: payload,
      }).catch(() => {});
    }
  } catch {
    // Silent fallback — localStorage already saved
  }
}

export function markAbandonedCartConverted(funnelId: string, sessionId: string): void {
  const carts = parseCarts().map((c) =>
    c.funnelId === funnelId && c.sessionId === sessionId ? { ...c, converted: true } : c
  );
  saveCarts(carts);
}

export function deleteAbandonedCart(cartId: string): AbandonedCart[] {
  const remaining = parseCarts().filter((c) => c.id !== cartId);
  saveCarts(remaining);
  return remaining.filter((c) => !c.converted);
}

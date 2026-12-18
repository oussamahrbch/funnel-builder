import type { Funnel, Order } from '../types/funnel';
import {
  getOrders,
  safeGetItem,
  safeGetSessionItem,
  safeSetItem,
  safeSetSessionItem,
  saveOrdersDual,
} from './storage';

const PENDING_SYNC_KEY = 'fb_pending_sync_v1';

interface PendingSyncItem {
  orderId: string;
  sheetUrl: string;
  payload: Record<string, unknown>;
}

function getPendingQueue(): PendingSyncItem[] {
  const raw = safeGetItem(PENDING_SYNC_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as PendingSyncItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function setPendingQueue(items: PendingSyncItem[]): void {
  safeSetItem(PENDING_SYNC_KEY, JSON.stringify(items));
}

function isValidHttpUrl(url: string): boolean {
  return /^https?:\/\/.+/i.test((url || '').trim());
}

function buildOrderPayload(order: Order): Record<string, unknown> {
  return {
    type: 'order',
    orderId: order.id,
    createdAt: order.createdAt,
    funnelId: order.funnelId,
    funnelName: order.funnelName,
    funnelSlug: order.funnelSlug,
    productName: order.productName,
    customerName: order.customerName,
    phone: order.phone,
    city: order.city,
    quantity: order.quantity,
    unitPrice: order.unitPrice,
    orderBumpIncluded: order.orderBumpIncluded,
    orderBumpText: order.orderBumpText,
    orderBumpPrice: order.orderBumpPrice,
    total: order.total,
    currency: order.currency,
    status: order.status,
    source: order.source,
  };
}

function submitViaHiddenForm(url: string, payload: Record<string, unknown>): boolean {
  try {
    if (typeof document === 'undefined') return false;
    const iframeName = 'fb_sheet_sink_frame';
    let iframe = document.querySelector<HTMLIFrameElement>(`iframe[name="${iframeName}"]`);
    if (!iframe) {
      iframe = document.createElement('iframe');
      iframe.name = iframeName;
      iframe.style.display = 'none';
      document.body.appendChild(iframe);
    }

    const form = document.createElement('form');
    form.method = 'POST';
    form.action = url;
    form.target = iframeName;
    form.style.display = 'none';

    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = 'payload';
    input.value = JSON.stringify(payload);
    form.appendChild(input);

    document.body.appendChild(form);
    form.submit();
    setTimeout(() => {
      try {
        form.remove();
      } catch {
        // ignore
      }
    }, 1500);
    return true;
  } catch {
    return false;
  }
}

export async function postToSheet(
  sheetUrl: string,
  payload: Record<string, unknown>
): Promise<boolean> {
  const url = sheetUrl.trim();
  if (!isValidHttpUrl(url)) return false;

  const jsonBody = JSON.stringify(payload);

  // Layer A: fetch with mode: 'no-cors' + text/plain (avoids CORS preflight in FB IAB & Apps Script)
  try {
    await fetch(url, {
      method: 'POST',
      mode: 'no-cors',
      keepalive: true,
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: jsonBody,
    });
    return true;
  } catch {
    // Fall through to beacon / hidden form
  }

  // Layer B: navigator.sendBeacon
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([jsonBody], { type: 'text/plain;charset=UTF-8' });
      const sent = navigator.sendBeacon(url, blob);
      if (sent) return true;
    }
  } catch {
    // Fall through to hidden form
  }

  // Layer C: Hidden iframe form POST fallback for restricted WebViews
  return submitViaHiddenForm(url, payload);
}

export function getLastOrderForSlug(slug: string): Order | null {
  const raw = safeGetSessionItem(`fb_last_order_${slug}`);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Order;
  } catch {
    return null;
  }
}

export async function submitOrderTripleSave(
  funnel: Funnel,
  order: Order
): Promise<Order> {
  const hasSheet = isValidHttpUrl(funnel.sheetUrl);

  // Save Layer 1 & 2: Primary + Redundant Backup localStorage (dedup by id) + sessionStorage
  const existing = getOrders().filter((o) => o.id !== order.id);
  const initialOrder: Order = {
    ...order,
    sheetUrl: funnel.sheetUrl.trim(),
    syncStatus: hasSheet ? 'queued' : 'no_sheet',
  };
  saveOrdersDual([initialOrder, ...existing]);
  safeSetSessionItem(`fb_last_order_${funnel.slug}`, JSON.stringify(initialOrder));

  if (!hasSheet) {
    return initialOrder;
  }

  // Save Layer 3: Google Sheet Apps Script with FB in-app browser fallback chain
  const payload = buildOrderPayload(initialOrder);
  const ok = await postToSheet(funnel.sheetUrl, payload);

  const finalStatus = ok ? 'synced' : 'queued';
  const finalOrder: Order = { ...initialOrder, syncStatus: finalStatus };

  const currentOrders = getOrders().map((o) => (o.id === finalOrder.id ? finalOrder : o));
  saveOrdersDual(currentOrders);
  safeSetSessionItem(`fb_last_order_${funnel.slug}`, JSON.stringify(finalOrder));

  if (!ok) {
    const queue = getPendingQueue().filter((item) => item.orderId !== finalOrder.id);
    queue.push({
      orderId: finalOrder.id,
      sheetUrl: funnel.sheetUrl.trim(),
      payload,
    });
    setPendingQueue(queue);
  }

  return finalOrder;
}

export async function retrySingleOrderSync(orderId: string): Promise<boolean> {
  const orders = getOrders();
  const target = orders.find((o) => o.id === orderId);
  if (!target || !isValidHttpUrl(target.sheetUrl)) return false;

  const ok = await postToSheet(target.sheetUrl, buildOrderPayload(target));
  if (ok) {
    const updated = orders.map((o) =>
      o.id === orderId ? { ...o, syncStatus: 'synced' as const } : o
    );
    saveOrdersDual(updated);
    setPendingQueue(getPendingQueue().filter((q) => q.orderId !== orderId));
  }
  return ok;
}

export async function retryPendingSheetSyncs(): Promise<number> {
  const queue = getPendingQueue();
  if (queue.length === 0) return 0;

  let syncedCount = 0;
  const remaining: PendingSyncItem[] = [];
  const syncedOrderIds = new Set<string>();

  for (const item of queue) {
    const ok = await postToSheet(item.sheetUrl, item.payload);
    if (ok) {
      syncedCount += 1;
      syncedOrderIds.add(item.orderId);
    } else {
      remaining.push(item);
    }
  }

  setPendingQueue(remaining);

  if (syncedOrderIds.size > 0) {
    const updatedOrders = getOrders().map((o) =>
      syncedOrderIds.has(o.id) ? { ...o, syncStatus: 'synced' as const } : o
    );
    saveOrdersDual(updatedOrders);
  }

  return syncedCount;
}

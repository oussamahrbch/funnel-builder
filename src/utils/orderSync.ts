import { ARENCIA_ERP, isTestMode } from '../config/erp';
import type { Funnel, Order } from '../types/funnel';
import { getAttribution, normalizePhoneDigits } from './attribution';
import {
  getOrders,
  safeGetItem,
  safeGetSessionItem,
  safeSetItem,
  safeSetSessionItem,
  saveOrdersDual,
} from './storage';

const PENDING_SYNC_KEY = 'fb_pending_sync_v1';

export interface ErpDispatchPayload {
  type: 'order' | 'abandon';
  id: string;
  name: string;
  phone: string;
  city: string;
  address: string;
  funnelName: string;
  funnelSlug: string;
  productName: string;
  quantity: number;
  total: number;
  orderBumpIncluded: boolean;
  orderMode: 'funnel' | 'store';
  source: string;
  sessionId: string;
}

interface PendingSyncItem {
  orderId: string;
  sheetUrl: string;
  payload: Record<string, unknown>;
  erpPayload?: ErpDispatchPayload;
}

declare global {
  interface Window {
    __LAST_ERP_URL?: string;
    __LAST_ERP_PAYLOAD?: ErpDispatchPayload;
  }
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
    orderMode: order.orderMode || 'funnel',
  };
}

export function buildArenciaErpUrl(baseUrl: string, data: ErpDispatchPayload): string {
  const attr = getAttribution();
  const formattedProduct =
    `[${data.funnelName}] ${data.productName}` +
    (data.orderBumpIncluded ? ' + Order Bump' : '');

  const params = new URLSearchParams({
    type: data.type,
    id: data.id || '',
    name: data.name || '',
    phone: normalizePhoneDigits(data.phone || ''),
    city: data.city || '',
    wilaya: data.city || '',
    address: data.address || data.city || '',
    product: formattedProduct,
    funnel_name: data.funnelName || '',
    funnel_slug: data.funnelSlug || '',
    product_name: data.productName || '',
    quantity: String(data.quantity || 1),
    price: String(data.total || 0),
    total: String(data.total || 0),
    order_bump: data.orderBumpIncluded ? 'yes' : 'no',
    order_mode: data.orderMode || 'funnel',
    source: attr.source || data.source || 'direct',
    campaign: attr.campaign || data.funnelSlug || '',
    ad: attr.ad || '',
    adset: attr.adset || '',
    placement: attr.placement || '',
    session: data.sessionId || '',
    ua: typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 300) : '',
    fbp: attr.fbp || '',
    fbc: attr.fbc || '',
    url: attr.url || '',
  });

  return `${baseUrl}${baseUrl.includes('?') ? '&' : '?'}${params.toString()}`;
}

function submitErpIframeBackup(fullUrl: string): void {
  if (typeof document === 'undefined' || isTestMode()) return;
  try {
    const iframeId = 'erp_sheet_backup_iframe';
    let iframe = document.getElementById(iframeId) as HTMLIFrameElement | null;
    if (!iframe) {
      iframe = document.createElement('iframe');
      iframe.id = iframeId;
      iframe.style.display = 'none';
      iframe.setAttribute('aria-hidden', 'true');
      document.body.appendChild(iframe);
    }
    iframe.src = fullUrl;
  } catch {
    // Ignore iframe fallback errors
  }
}

export async function dispatchErpGet(
  baseUrl: string,
  data: ErpDispatchPayload,
  preferBeacon = false
): Promise<boolean> {
  if (!isValidHttpUrl(baseUrl)) return false;
  const target = buildArenciaErpUrl(baseUrl, data);

  if (typeof window !== 'undefined') {
    window.__LAST_ERP_URL = target;
    window.__LAST_ERP_PAYLOAD = data;
  }

  if (isTestMode()) {
    return true;
  }

  if (preferBeacon && typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
    try {
      if (navigator.sendBeacon(target)) return true;
    } catch {
      // Fall through to fetch
    }
  }

  try {
    await fetch(target, { mode: 'no-cors', keepalive: true });
    return true;
  } catch {
    return false;
  }
}

function submitViaHiddenForm(url: string, payload: Record<string, unknown>): boolean {
  try {
    if (typeof document === 'undefined' || isTestMode()) return isTestMode();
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
  if (isTestMode()) return true;

  const jsonBody = JSON.stringify(payload);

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

  try {
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([jsonBody], { type: 'text/plain;charset=UTF-8' });
      const sent = navigator.sendBeacon(url, blob);
      if (sent) return true;
    }
  } catch {
    // Fall through to hidden form
  }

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

function toErpOrderPayload(order: Order, sessionId = ''): ErpDispatchPayload {
  return {
    type: 'order',
    id: order.id,
    name: order.customerName,
    phone: order.phone,
    city: order.city,
    address: order.city,
    funnelName: order.funnelName,
    funnelSlug: order.funnelSlug,
    productName: order.productName,
    quantity: order.quantity,
    total: order.total,
    orderBumpIncluded: order.orderBumpIncluded,
    orderMode: order.orderMode || 'funnel',
    source: order.source,
    sessionId: sessionId || order.id,
  };
}

async function dispatchToArenciaErp(
  erpData: ErpDispatchPayload,
  extraFunnelSheetUrl = '',
  postPayload?: Record<string, unknown>
): Promise<{ erpOk: boolean; customSheetOk: boolean }> {
  const tasks: Promise<boolean>[] = [];

  if (ARENCIA_ERP.enabled) {
    tasks.push(dispatchErpGet(ARENCIA_ERP.apiUrl, erpData, false));
    if (ARENCIA_ERP.sheetUrl && ARENCIA_ERP.sheetUrl !== ARENCIA_ERP.apiUrl) {
      tasks.push(dispatchErpGet(ARENCIA_ERP.sheetUrl, erpData, false));
    }
    const backupTarget = ARENCIA_ERP.sheetUrl || ARENCIA_ERP.apiUrl;
    if (backupTarget) {
      submitErpIframeBackup(buildArenciaErpUrl(backupTarget, erpData));
    }
  }

  const cleanExtra = (extraFunnelSheetUrl || '').trim();
  const hasDistinctCustomSheet =
    isValidHttpUrl(cleanExtra) &&
    cleanExtra !== ARENCIA_ERP.apiUrl &&
    cleanExtra !== ARENCIA_ERP.sheetUrl;

  let customTask: Promise<boolean> = Promise.resolve(true);
  if (hasDistinctCustomSheet && postPayload) {
    customTask = postToSheet(cleanExtra, postPayload);
  }

  const [erpResults, customSheetOk] = await Promise.all([
    Promise.all(tasks),
    customTask,
  ]);
  const erpOk = erpResults.length > 0 ? erpResults.some(Boolean) : true;
  return { erpOk, customSheetOk };
}

export async function submitOrderTripleSave(
  funnel: Funnel,
  order: Order,
  sessionId = ''
): Promise<Order> {
  // Save Layer 1 & 2: Primary + Redundant Backup localStorage + sessionStorage
  const existing = getOrders().filter((o) => o.id !== order.id);
  const initialOrder: Order = {
    ...order,
    sheetUrl: funnel.sheetUrl.trim(),
    syncStatus: 'queued',
    erpSynced: false,
  };
  saveOrdersDual([initialOrder, ...existing]);
  safeSetSessionItem(`fb_last_order_${funnel.slug}`, JSON.stringify(initialOrder));

  // Save Layer 3: Arencia ERP (Primary API + Backup Sheet + Iframe) + optional custom funnel Sheet
  const erpPayload = toErpOrderPayload(initialOrder, sessionId);
  const postPayload = buildOrderPayload(initialOrder);
  const { erpOk, customSheetOk } = await dispatchToArenciaErp(
    erpPayload,
    funnel.sheetUrl,
    postPayload
  );

  const ok = erpOk && customSheetOk;
  const finalOrder: Order = {
    ...initialOrder,
    syncStatus: ok ? 'synced' : 'queued',
    erpSynced: erpOk,
  };

  const currentOrders = getOrders().map((o) => (o.id === finalOrder.id ? finalOrder : o));
  saveOrdersDual(currentOrders);
  safeSetSessionItem(`fb_last_order_${funnel.slug}`, JSON.stringify(finalOrder));

  if (!ok) {
    const queue = getPendingQueue().filter((item) => item.orderId !== finalOrder.id);
    queue.push({
      orderId: finalOrder.id,
      sheetUrl: funnel.sheetUrl.trim(),
      payload: postPayload,
      erpPayload,
    });
    setPendingQueue(queue);
  }

  return finalOrder;
}

export async function retrySingleOrderSync(orderId: string): Promise<boolean> {
  const orders = getOrders();
  const target = orders.find((o) => o.id === orderId);
  if (!target) return false;

  const erpPayload = toErpOrderPayload(target);
  const { erpOk, customSheetOk } = await dispatchToArenciaErp(
    erpPayload,
    target.sheetUrl,
    buildOrderPayload(target)
  );
  const ok = erpOk && customSheetOk;

  if (ok) {
    const updated = orders.map((o) =>
      o.id === orderId ? { ...o, syncStatus: 'synced' as const, erpSynced: true } : o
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
    let ok = true;
    if (item.erpPayload) {
      const res = await dispatchToArenciaErp(item.erpPayload, item.sheetUrl, item.payload);
      ok = res.erpOk && res.customSheetOk;
    } else if (isValidHttpUrl(item.sheetUrl)) {
      ok = await postToSheet(item.sheetUrl, item.payload);
    }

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
      syncedOrderIds.has(o.id)
        ? { ...o, syncStatus: 'synced' as const, erpSynced: true }
        : o
    );
    saveOrdersDual(updatedOrders);
  }

  return syncedCount;
}

import { ARENCIA_ERP, isTestMode } from '../config/erp';
import { DEFAULT_NAWRIS_CLIENT_CODE } from '../config/nawris';
import type { Funnel, Order } from '../types/funnel';
import { getAttribution, normalizePhoneDigits } from './attribution';
import { validateOrderForNawris } from './nawrisValidator';
import {
  decrementProductStock,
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
  wilaya: string;
  wilayaCode: string;
  commune: string;
  clientCode: string;
  nawrisSku: string;
  bundleQty?: number;
  nawrisReady: boolean;
  funnelName: string;
  funnelSlug: string;
  productName: string;
  quantity: number;
  total: number;
  productCost: number;
  deliveryCost: number;
  profit: number;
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
    address: order.address || order.city,
    wilaya: order.wilaya || order.city,
    wilayaCode: order.wilayaCode || '',
    commune: order.commune || '',
    clientCode: order.clientCode || DEFAULT_NAWRIS_CLIENT_CODE,
    nawrisSku: order.nawrisSku || '',
    bundleQty: order.bundleQty || order.quantity,
    nawrisReady: Boolean(order.nawrisReady),
    quantity: order.quantity,
    unitPrice: order.unitPrice,
    orderBumpIncluded: order.orderBumpIncluded,
    orderBumpText: order.orderBumpText,
    orderBumpPrice: order.orderBumpPrice,
    total: order.total,
    productCost: order.productCost || 0,
    deliveryCost: order.deliveryCost || 0,
    profit:
      order.profit != null
        ? order.profit
        : order.total - (order.productCost || 0) - (order.deliveryCost || 0),
    freeDelivery: true,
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
    phone: data.phone || normalizePhoneDigits(data.phone || ''),
    city: data.city || '',
    wilaya: data.wilaya || data.city || '',
    wilaya_code: data.wilayaCode || '',
    commune: data.commune || '',
    address: data.address || data.city || '',
    client_code: data.clientCode || DEFAULT_NAWRIS_CLIENT_CODE,
    nawris_sku: data.nawrisSku || '',
    bundle_qty: String(data.bundleQty || data.quantity || 1),
    nawris_ready: data.nawrisReady ? 'yes' : 'no',
    product: formattedProduct,
    funnel_name: data.funnelName || '',
    funnel_slug: data.funnelSlug || '',
    product_name: data.productName || '',
    quantity: String(data.quantity || 1),
    price: String(data.total || 0),
    total: String(data.total || 0),
    product_cost: String(data.productCost || 0),
    delivery_cost: String(data.deliveryCost || 0),
    profit: String(data.profit || 0),
    free_delivery: 'yes',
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
    address: order.address || order.city,
    wilaya: order.wilaya || order.city,
    wilayaCode: order.wilayaCode || '',
    commune: order.commune || '',
    clientCode: order.clientCode || DEFAULT_NAWRIS_CLIENT_CODE,
    nawrisSku: order.nawrisSku || '',
    bundleQty: order.bundleQty || order.quantity,
    nawrisReady: Boolean(order.nawrisReady),
    funnelName: order.funnelName,
    funnelSlug: order.funnelSlug,
    productName: order.productName,
    quantity: order.quantity,
    total: order.total,
    productCost: order.productCost || 0,
    deliveryCost: order.deliveryCost || 0,
    profit:
      order.profit != null
        ? order.profit
        : order.total - (order.productCost || 0) - (order.deliveryCost || 0),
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

// no-cors only rejects on network failure, so retry those before giving up.
async function dispatchWithRetry(
  erpData: ErpDispatchPayload,
  sheetUrl: string,
  postPayload: Record<string, unknown>
): Promise<{ erpOk: boolean; customSheetOk: boolean }> {
  let result = await dispatchToArenciaErp(erpData, sheetUrl, postPayload);
  for (const delay of [1000, 2500]) {
    if (result.erpOk && result.customSheetOk) break;
    await new Promise((resolve) => setTimeout(resolve, delay));
    result = await dispatchToArenciaErp(erpData, sheetUrl, postPayload);
  }
  return result;
}

export async function submitOrderTripleSave(
  funnel: Funnel,
  order: Order,
  sessionId = ''
): Promise<Order> {
  const existing = getOrders().filter((o) => o.id !== order.id);

  // Strict Nawris-ready pre-check BEFORE remote dispatch
  const validation = validateOrderForNawris(
    order,
    existing.filter((o) => o.erpSynced !== false)
  );

  const preparedOrder: Order = {
    ...order,
    phone: validation.normalizedPhone,
    city: validation.wilaya || order.city,
    wilaya: validation.wilaya,
    wilayaCode: validation.wilayaCode,
    commune: validation.commune,
    address: validation.fullAddress,
    nawrisSku: validation.sku,
    clientCode: validation.clientCode,
    nawrisReady: validation.ready,
    nawrisErrors: validation.errors,
    sheetUrl: funnel.sheetUrl.trim(),
    syncStatus: validation.ready ? 'queued' : 'needs_fix',
    erpSynced: false,
  };

  // Save Layer 1 & 2: Primary + Redundant Backup localStorage + sessionStorage
  saveOrdersDual([preparedOrder, ...existing]);
  safeSetSessionItem(`fb_last_order_${funnel.slug}`, JSON.stringify(preparedOrder));
  decrementProductStock(funnel.productId || funnel.id, preparedOrder.quantity);

  // Orders that fail Nawris rules are still sent (nawris_ready=no): this browser's
  // localStorage is the customer's, so the shop owner would never see them.

  // Save Layer 3: Arencia ERP (Primary API + Backup Sheet + Iframe) + optional custom funnel Sheet
  const erpPayload = toErpOrderPayload(preparedOrder, sessionId);
  const postPayload = buildOrderPayload(preparedOrder);

  // Queue BEFORE sending, so closing the page mid-request still retries on the next visit.
  // A newer attempt replaces an unsent one for the same phone and product.
  const queued = getPendingQueue().filter(
    (item) =>
      item.orderId !== preparedOrder.id &&
      !(
        item.erpPayload?.phone === erpPayload.phone &&
        item.erpPayload?.funnelSlug === erpPayload.funnelSlug
      )
  );
  setPendingQueue([
    ...queued,
    {
      orderId: preparedOrder.id,
      sheetUrl: funnel.sheetUrl.trim(),
      payload: postPayload,
      erpPayload,
    },
  ]);

  const { erpOk, customSheetOk } = await dispatchWithRetry(
    erpPayload,
    funnel.sheetUrl,
    postPayload
  );

  const ok = erpOk && customSheetOk;
  const finalOrder: Order = {
    ...preparedOrder,
    syncStatus: !validation.ready ? 'needs_fix' : ok ? 'synced' : 'queued',
    erpSynced: erpOk,
  };

  const currentOrders = getOrders().map((o) => (o.id === finalOrder.id ? finalOrder : o));
  saveOrdersDual(currentOrders);
  safeSetSessionItem(`fb_last_order_${funnel.slug}`, JSON.stringify(finalOrder));

  if (ok) {
    setPendingQueue(getPendingQueue().filter((item) => item.orderId !== finalOrder.id));
  }

  return finalOrder;
}

export async function fixAndResyncOrder(
  orderId: string,
  patch: Partial<Order>
): Promise<Order | null> {
  const orders = getOrders();
  const target = orders.find((o) => o.id === orderId);
  if (!target) return null;

  const others = orders.filter((o) => o.id !== orderId);
  const merged: Order = { ...target, ...patch };
  const validation = validateOrderForNawris(merged, others);

  const updatedOrder: Order = {
    ...merged,
    phone: validation.normalizedPhone,
    city: validation.wilaya || merged.city,
    wilaya: validation.wilaya,
    wilayaCode: validation.wilayaCode,
    commune: validation.commune,
    address: validation.fullAddress,
    nawrisSku: validation.sku,
    clientCode: validation.clientCode,
    nawrisReady: validation.ready,
    nawrisErrors: validation.errors,
    syncStatus: validation.ready ? 'queued' : 'needs_fix',
    erpSynced: false,
  };

  saveOrdersDual(orders.map((o) => (o.id === orderId ? updatedOrder : o)));

  if (!validation.ready) {
    return updatedOrder;
  }

  const erpPayload = toErpOrderPayload(updatedOrder);
  const postPayload = buildOrderPayload(updatedOrder);
  const { erpOk, customSheetOk } = await dispatchToArenciaErp(
    erpPayload,
    updatedOrder.sheetUrl,
    postPayload
  );
  const ok = erpOk && customSheetOk;

  const finalOrder: Order = {
    ...updatedOrder,
    syncStatus: ok ? 'synced' : 'queued',
    erpSynced: erpOk,
  };
  saveOrdersDual(getOrders().map((o) => (o.id === orderId ? finalOrder : o)));
  return finalOrder;
}

export async function retrySingleOrderSync(orderId: string): Promise<boolean> {
  const orders = getOrders();
  const target = orders.find((o) => o.id === orderId);
  if (!target) return false;

  const others = orders.filter((o) => o.id !== orderId);
  const validation = validateOrderForNawris(target, others);
  if (!validation.ready) {
    const flagged: Order = {
      ...target,
      nawrisReady: false,
      nawrisErrors: validation.errors,
      syncStatus: 'needs_fix',
    };
    saveOrdersDual(orders.map((o) => (o.id === orderId ? flagged : o)));
    return false;
  }

  const erpPayload = toErpOrderPayload({
    ...target,
    phone: validation.normalizedPhone,
    wilaya: validation.wilaya,
    wilayaCode: validation.wilayaCode,
    commune: validation.commune,
    address: validation.fullAddress,
    nawrisSku: validation.sku,
    clientCode: validation.clientCode,
    nawrisReady: true,
  });
  const { erpOk, customSheetOk } = await dispatchToArenciaErp(
    erpPayload,
    target.sheetUrl,
    buildOrderPayload(target)
  );
  const ok = erpOk && customSheetOk;

  if (ok) {
    const updated = orders.map((o) =>
      o.id === orderId
        ? {
            ...o,
            syncStatus: 'synced' as const,
            erpSynced: true,
            nawrisReady: true,
            nawrisErrors: [],
          }
        : o
    );
    saveOrdersDual(updated);
    setPendingQueue(getPendingQueue().filter((q) => q.orderId !== orderId));
  }
  return ok;
}

let retryRunning = false;

export async function retryPendingSheetSyncs(): Promise<number> {
  if (retryRunning) return 0;
  retryRunning = true;
  try {
    return await runPendingSheetSyncs();
  } finally {
    retryRunning = false;
  }
}

async function runPendingSheetSyncs(): Promise<number> {
  const queue = getPendingQueue();
  if (queue.length === 0) return 0;

  let syncedCount = 0;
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
    }
  }

  // Re-read the queue: an order may have been added while we were sending.
  setPendingQueue(getPendingQueue().filter((item) => !syncedOrderIds.has(item.orderId)));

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

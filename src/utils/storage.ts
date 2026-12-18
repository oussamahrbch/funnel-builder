import { DEMO_FUNNEL } from '../data/demoFunnels';
import type { Funnel, Order, OrderStatus } from '../types/funnel';
import { generateId, slugify } from './format';

const KEYS = {
  FUNNELS: 'fb_funnels_v1',
  SEEDED: 'fb_seeded_v1',
  ORDERS: 'fb_orders_v1',
  ORDERS_BACKUP: 'fb_orders_backup_v1',
};

const memoryStore = new Map<string, string>();
const sessionMemoryStore = new Map<string, string>();

export function safeGetItem(key: string): string | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(key);
    }
  } catch {
    // Fallback for strict webviews
  }
  return memoryStore.get(key) ?? null;
}

export function safeSetItem(key: string, value: string): void {
  memoryStore.set(key, value);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, value);
    }
  } catch {
    // Fallback kept in memory
  }
}

export function safeGetSessionItem(key: string): string | null {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      return window.sessionStorage.getItem(key);
    }
  } catch {
    // Fallback
  }
  return sessionMemoryStore.get(key) ?? null;
}

export function safeSetSessionItem(key: string, value: string): void {
  sessionMemoryStore.set(key, value);
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.setItem(key, value);
    }
  } catch {
    // Fallback kept in memory
  }
}

function safeParseJson<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function ensureSeeded(): void {
  const seeded = safeGetItem(KEYS.SEEDED);
  if (!seeded) {
    const existing = safeParseJson<Funnel[]>(safeGetItem(KEYS.FUNNELS), []);
    if (existing.length === 0) {
      safeSetItem(KEYS.FUNNELS, JSON.stringify([DEMO_FUNNEL]));
    }
    safeSetItem(KEYS.SEEDED, '1');
  }
}

export function getFunnels(): Funnel[] {
  ensureSeeded();
  const list = safeParseJson<Funnel[]>(safeGetItem(KEYS.FUNNELS), []);
  return Array.isArray(list) ? list : [];
}

export function getFunnelById(id: string): Funnel | undefined {
  return getFunnels().find((f) => f.id === id);
}

export function getFunnelBySlug(slug: string): Funnel | undefined {
  const normalized = slug.trim().toLowerCase();
  return getFunnels().find((f) => f.slug.trim().toLowerCase() === normalized);
}

export function isSlugTaken(slug: string, excludeId?: string): boolean {
  const normalized = slug.trim().toLowerCase();
  return getFunnels().some(
    (f) => f.slug.trim().toLowerCase() === normalized && f.id !== excludeId
  );
}

export function saveFunnel(funnel: Funnel): Funnel {
  const list = getFunnels();
  const now = new Date().toISOString();
  const cleanSlug = slugify(funnel.slug || funnel.name || funnel.productName);
  const updated: Funnel = {
    ...funnel,
    slug: cleanSlug,
    updatedAt: now,
    createdAt: funnel.createdAt || now,
  };

  const idx = list.findIndex((f) => f.id === updated.id);
  if (idx >= 0) {
    list[idx] = updated;
  } else {
    list.unshift(updated);
  }
  safeSetItem(KEYS.FUNNELS, JSON.stringify(list));
  return updated;
}

export function deleteFunnel(id: string): void {
  const list = getFunnels().filter((f) => f.id !== id);
  safeSetItem(KEYS.FUNNELS, JSON.stringify(list));
}

export function duplicateFunnel(id: string): Funnel | undefined {
  const source = getFunnelById(id);
  if (!source) return undefined;
  const now = new Date().toISOString();
  const copySlugBase = `${source.slug}-copy`;
  let candidateSlug = copySlugBase;
  let counter = 2;
  while (isSlugTaken(candidateSlug)) {
    candidateSlug = `${copySlugBase}-${counter++}`;
  }
  const copy: Funnel = {
    ...source,
    id: generateId('funnel'),
    name: `${source.name} (نسخة)`,
    slug: candidateSlug,
    createdAt: now,
    updatedAt: now,
  };
  return saveFunnel(copy);
}

export function restoreDemoFunnel(): Funnel {
  return saveFunnel({ ...DEMO_FUNNEL, updatedAt: new Date().toISOString() });
}

export function getOrders(): Order[] {
  const primary = safeParseJson<Order[]>(safeGetItem(KEYS.ORDERS), []);
  const backup = safeParseJson<Order[]>(safeGetItem(KEYS.ORDERS_BACKUP), []);
  if (primary.length >= backup.length) {
    return Array.isArray(primary) ? primary : [];
  }
  // Recover from backup if primary was cleared
  safeSetItem(KEYS.ORDERS, JSON.stringify(backup));
  return Array.isArray(backup) ? backup : [];
}

export function saveOrdersDual(orders: Order[]): void {
  const json = JSON.stringify(orders);
  safeSetItem(KEYS.ORDERS, json);
  safeSetItem(KEYS.ORDERS_BACKUP, json);
}

export function updateOrderStatus(orderId: string, status: OrderStatus): Order[] {
  const orders = getOrders().map((o) => (o.id === orderId ? { ...o, status } : o));
  saveOrdersDual(orders);
  return orders;
}

export function deleteOrder(orderId: string): Order[] {
  const orders = getOrders().filter((o) => o.id !== orderId);
  saveOrdersDual(orders);
  return orders;
}

export function encodeFunnelToQuery(funnel: Funnel): string {
  try {
    const compact: Funnel = {
      ...funnel,
      // Exclude oversized inline data-URI images from URL sharing
      productPhotos: funnel.productPhotos.filter((p) => !p.startsWith('data:')),
    };
    const json = JSON.stringify(compact);
    const bytes = new TextEncoder().encode(json);
    let binary = '';
    for (let i = 0; i < bytes.length; i += 1) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  } catch {
    return '';
  }
}

export function decodeFunnelFromQuery(encoded: string): Funnel | null {
  try {
    if (!encoded) return null;
    const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const pad = base64.length % 4 === 0 ? '' : '='.repeat(4 - (base64.length % 4));
    const binary = atob(base64 + pad);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as Funnel;
    if (!parsed || !parsed.slug || !parsed.productName) return null;
    return parsed;
  } catch {
    return null;
  }
}

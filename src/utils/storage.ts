import {
  createFunnelFromProduct,
  DEMO_FUNNEL,
  SEED_FUNNELS,
  SEED_PRODUCTS,
} from '../data/demoFunnels';
import type { Funnel, Order, OrderStatus, Product } from '../types/funnel';
import { generateId, slugify } from './format';

const KEYS = {
  FUNNELS: 'fb_funnels_v1',
  SEEDED: 'fb_seeded_v1',
  PRODUCTS: 'fb_products_v1',
  PRODUCTS_SEEDED: 'fb_products_seeded_v1',
  REAL_CATALOG_V3: 'fb_real_catalog_v5',
  ARENCIA_LP_V1: 'fb_arencia_lp_v1',
  REMOVE_ASLI_V1: 'fb_remove_asli_v1',
  ARENCIA_DROP_LP7_V1: 'fb_arencia_drop_lp7_v1',
  ARENCIA_REVIEW_IMGS_V1: 'fb_arencia_review_imgs_v1',
  FORM_LABELS_EN_V1: 'fb_form_labels_en_v1',
  QITAA_COPY_V1: 'fb_qitaa_copy_v1',
  ARENCIA_VIDEO_V1: 'fb_arencia_video_v1',
  ARENCIA_SEO_CRO_V2: 'fb_arencia_seo_cro_v2',
  ARENCIA_REMOVE_ASLI_V3: 'fb_arencia_remove_asli_v3',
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
  const migrated = safeGetItem(KEYS.REAL_CATALOG_V3);
  if (!migrated) {
    const seedSlugs = new Set(SEED_FUNNELS.map((f) => f.slug.toLowerCase()));
    const oldDemoSlugs = new Set(['argan-royal-serum', 'gold-night-cream', 'gold-night-cream-2']);
    const existingFunnels = safeParseJson<Funnel[]>(safeGetItem(KEYS.FUNNELS), []);
    const customFunnels = Array.isArray(existingFunnels)
      ? existingFunnels.filter(
          (f) => f && f.slug && !seedSlugs.has(f.slug.toLowerCase()) && !oldDemoSlugs.has(f.slug.toLowerCase())
        )
      : [];
    safeSetItem(KEYS.FUNNELS, JSON.stringify([...SEED_FUNNELS, ...customFunnels]));
    safeSetItem(KEYS.SEEDED, '1');

    const seedProdSlugs = new Set(SEED_PRODUCTS.map((p) => p.slug.toLowerCase()));
    const existingProducts = safeParseJson<Product[]>(safeGetItem(KEYS.PRODUCTS), []);
    const customProducts = Array.isArray(existingProducts)
      ? existingProducts.filter(
          (p) => p && p.slug && !seedProdSlugs.has(p.slug.toLowerCase()) && !oldDemoSlugs.has(p.slug.toLowerCase())
        )
      : [];
    safeSetItem(KEYS.PRODUCTS, JSON.stringify([...SEED_PRODUCTS, ...customProducts]));
    safeSetItem(KEYS.PRODUCTS_SEEDED, '1');
    safeSetItem(KEYS.REAL_CATALOG_V3, '1');
    safeSetItem(KEYS.ARENCIA_LP_V1, '1');
    safeSetItem(KEYS.REMOVE_ASLI_V1, '1');
    safeSetItem(KEYS.ARENCIA_DROP_LP7_V1, '1');
    safeSetItem(KEYS.ARENCIA_REVIEW_IMGS_V1, '1');
    safeSetItem(KEYS.FORM_LABELS_EN_V1, '1');
    safeSetItem(KEYS.QITAA_COPY_V1, '1');
    safeSetItem(KEYS.ARENCIA_SEO_CRO_V2, '1');
    safeSetItem(KEYS.ARENCIA_REMOVE_ASLI_V3, '1');
    return;
  }

  if (!safeGetItem(KEYS.ARENCIA_LP_V1)) {
    const seedArenciaFunnel = SEED_FUNNELS.find(
      (f) => f.id === 'funnel-arencia50' || f.slug.toLowerCase() === 'arencia-vita-c'
    );
    if (seedArenciaFunnel) {
      const existingFunnels = safeParseJson<Funnel[]>(safeGetItem(KEYS.FUNNELS), []);
      if (Array.isArray(existingFunnels) && existingFunnels.length > 0) {
        let replaced = false;
        const nextFunnels = existingFunnels.map((f) => {
          if (f && (f.id === 'funnel-arencia50' || f.slug?.toLowerCase() === 'arencia-vita-c')) {
            replaced = true;
            return seedArenciaFunnel;
          }
          return f;
        });
        if (!replaced) nextFunnels.unshift(seedArenciaFunnel);
        safeSetItem(KEYS.FUNNELS, JSON.stringify(nextFunnels));
      }
    }

    const seedArenciaProduct = SEED_PRODUCTS.find(
      (p) => p.id === 'prod-arencia50' || p.slug.toLowerCase() === 'arencia-vita-c'
    );
    if (seedArenciaProduct) {
      const existingProducts = safeParseJson<Product[]>(safeGetItem(KEYS.PRODUCTS), []);
      if (Array.isArray(existingProducts) && existingProducts.length > 0) {
        let replaced = false;
        const nextProducts = existingProducts.map((p) => {
          if (p && (p.id === 'prod-arencia50' || p.slug?.toLowerCase() === 'arencia-vita-c')) {
            replaced = true;
            return seedArenciaProduct;
          }
          return p;
        });
        if (!replaced) nextProducts.unshift(seedArenciaProduct);
        safeSetItem(KEYS.PRODUCTS, JSON.stringify(nextProducts));
      }
    }

    safeSetItem(KEYS.ARENCIA_LP_V1, '1');
  }

  if (!safeGetItem(KEYS.REMOVE_ASLI_V1)) {
    const existingFunnels = safeParseJson<Funnel[]>(safeGetItem(KEYS.FUNNELS), []);
    if (Array.isArray(existingFunnels) && existingFunnels.length > 0) {
      const cleanedFunnels = existingFunnels.map((f) => {
        if (!f) return f;
        const benefits = Array.isArray(f.benefits)
          ? f.benefits.filter(
              (b) => !b?.title?.includes('أصلي') && !b?.title?.includes('اصلي')
            )
          : f.benefits;
        const reviews = Array.isArray(f.reviews)
          ? f.reviews.map((r) =>
              r && typeof r.comment === 'string'
                ? { ...r, comment: r.comment.replace(/^أصلي\s+و/, '') }
                : r
            )
          : f.reviews;
        const headline =
          typeof f.headline === 'string' ? f.headline.replace(/\s+الأصلي/g, '') : f.headline;
        return { ...f, benefits, reviews, headline };
      });
      safeSetItem(KEYS.FUNNELS, JSON.stringify(cleanedFunnels));
    }
    safeSetItem(KEYS.REMOVE_ASLI_V1, '1');
  }

  if (!safeGetItem(KEYS.ARENCIA_DROP_LP7_V1)) {
    const existingFunnels = safeParseJson<Funnel[]>(safeGetItem(KEYS.FUNNELS), []);
    if (Array.isArray(existingFunnels) && existingFunnels.length > 0) {
      const nextFunnels = existingFunnels.map((f) => {
        if (f && (f.id === 'funnel-arencia50' || f.slug?.toLowerCase() === 'arencia-vita-c')) {
          return {
            ...f,
            landingImages: (f.landingImages || []).filter(
              (url) => !url.includes('arencia-vita-c/lp-7.webp')
            ),
          };
        }
        return f;
      });
      safeSetItem(KEYS.FUNNELS, JSON.stringify(nextFunnels));
    }

    const existingProducts = safeParseJson<Product[]>(safeGetItem(KEYS.PRODUCTS), []);
    if (Array.isArray(existingProducts) && existingProducts.length > 0) {
      const nextProducts = existingProducts.map((p) => {
        if (p && (p.id === 'prod-arencia50' || p.slug?.toLowerCase() === 'arencia-vita-c')) {
          return {
            ...p,
            landingImages: (p.landingImages || []).filter(
              (url) => !url.includes('arencia-vita-c/lp-7.webp')
            ),
          };
        }
        return p;
      });
      safeSetItem(KEYS.PRODUCTS, JSON.stringify(nextProducts));
    }

    safeSetItem(KEYS.ARENCIA_DROP_LP7_V1, '1');
  }

  if (!safeGetItem(KEYS.ARENCIA_REVIEW_IMGS_V1)) {
    const seedArenciaFunnel = SEED_FUNNELS.find(
      (f) => f.id === 'funnel-arencia50' || f.slug.toLowerCase() === 'arencia-vita-c'
    );
    const seedArenciaProduct = SEED_PRODUCTS.find(
      (p) => p.id === 'prod-arencia50' || p.slug.toLowerCase() === 'arencia-vita-c'
    );

    if (seedArenciaFunnel?.reviewImages) {
      const existingFunnels = safeParseJson<Funnel[]>(safeGetItem(KEYS.FUNNELS), []);
      if (Array.isArray(existingFunnels) && existingFunnels.length > 0) {
        const nextFunnels = existingFunnels.map((f) => {
          if (f && (f.id === 'funnel-arencia50' || f.slug?.toLowerCase() === 'arencia-vita-c')) {
            return { ...f, reviewImages: [...seedArenciaFunnel.reviewImages!] };
          }
          return f;
        });
        safeSetItem(KEYS.FUNNELS, JSON.stringify(nextFunnels));
      }
    }

    if (seedArenciaProduct?.reviewImages) {
      const existingProducts = safeParseJson<Product[]>(safeGetItem(KEYS.PRODUCTS), []);
      if (Array.isArray(existingProducts) && existingProducts.length > 0) {
        const nextProducts = existingProducts.map((p) => {
          if (p && (p.id === 'prod-arencia50' || p.slug?.toLowerCase() === 'arencia-vita-c')) {
            return { ...p, reviewImages: [...seedArenciaProduct.reviewImages!] };
          }
          return p;
        });
        safeSetItem(KEYS.PRODUCTS, JSON.stringify(nextProducts));
      }
    }

    safeSetItem(KEYS.ARENCIA_REVIEW_IMGS_V1, '1');
  }

  // Returning visitors keep a cached catalog: give them the video-first Arencia page too.
  if (!safeGetItem(KEYS.ARENCIA_VIDEO_V1)) {
    const seed = SEED_FUNNELS.find((f) => f.slug === 'arencia-vita-c');
    if (seed) {
      const media = {
        videoUrl: seed.videoUrl,
        mediaMode: seed.mediaMode,
        primaryColor: seed.primaryColor,
        secondaryColor: seed.secondaryColor,
        backgroundColor: seed.backgroundColor,
      };
      for (const key of [KEYS.FUNNELS, KEYS.PRODUCTS]) {
        const items = safeParseJson<Array<Funnel | Product>>(safeGetItem(key), []);
        if (!Array.isArray(items) || items.length === 0) continue;
        const next = items.map((item) => {
          if (item?.slug?.toLowerCase() !== 'arencia-vita-c') return item;
          return key === KEYS.FUNNELS
            ? { ...item, ...media, sectionOrder: seed.sectionOrder, hideMediaSection: false }
            : { ...item, ...media };
        });
        safeSetItem(key, JSON.stringify(next));
      }
    }
    safeSetItem(KEYS.ARENCIA_VIDEO_V1, '1');
  }

  if (!safeGetItem(KEYS.FORM_LABELS_EN_V1)) {
    const existingFunnels = safeParseJson<Funnel[]>(safeGetItem(KEYS.FUNNELS), []);
    if (Array.isArray(existingFunnels) && existingFunnels.length > 0) {
      const replaceFrLabel = (label: string) =>
        label
          .replace('(Nom)', '(Full Name)')
          .replace('(Téléphone)', '(Phone)')
          .replace('(Ville)', '(City)')
          .replace('(Quantité)', '(Quantity)');
      const nextFunnels = existingFunnels.map((f) => {
        if (!f || !f.formFields) return f;
        return {
          ...f,
          formFields: {
            nom: { ...f.formFields.nom, label: replaceFrLabel(f.formFields.nom?.label || '') },
            telephone: {
              ...f.formFields.telephone,
              label: replaceFrLabel(f.formFields.telephone?.label || ''),
            },
            ville: {
              ...f.formFields.ville,
              label: replaceFrLabel(f.formFields.ville?.label || ''),
            },
            quantite: {
              ...f.formFields.quantite,
              label: replaceFrLabel(f.formFields.quantite?.label || ''),
            },
          },
        };
      });
      safeSetItem(KEYS.FUNNELS, JSON.stringify(nextFunnels));
    }
    safeSetItem(KEYS.FORM_LABELS_EN_V1, '1');
  }

  if (!safeGetItem(KEYS.QITAA_COPY_V1)) {
    const existingFunnels = safeParseJson<Funnel[]>(safeGetItem(KEYS.FUNNELS), []);
    if (Array.isArray(existingFunnels) && existingFunnels.length > 0) {
      const nextFunnels = existingFunnels.map((f) => {
        if (!f || !Array.isArray(f.reviews)) return f;
        return {
          ...f,
          reviews: f.reviews.map((r) =>
            r && typeof r.comment === 'string'
              ? { ...r, comment: r.comment.replace(/3 حبات/g, '3 قطع') }
              : r
          ),
        };
      });
      safeSetItem(KEYS.FUNNELS, JSON.stringify(nextFunnels));
    }
    safeSetItem(KEYS.QITAA_COPY_V1, '1');
  }

  if (!safeGetItem(KEYS.ARENCIA_SEO_CRO_V2)) {
    const seedArenciaFunnel = SEED_FUNNELS.find(
      (f) => f.id === 'funnel-arencia50' || f.slug.toLowerCase() === 'arencia-vita-c'
    );
    const seedArenciaProduct = SEED_PRODUCTS.find(
      (p) => p.id === 'prod-arencia50' || p.slug.toLowerCase() === 'arencia-vita-c'
    );

    const existingFunnels = safeParseJson<Funnel[]>(safeGetItem(KEYS.FUNNELS), []);
    if (Array.isArray(existingFunnels) && existingFunnels.length > 0) {
      const nextFunnels = existingFunnels.map((f) => {
        if (!f) return f;
        if (seedArenciaFunnel && (f.id === 'funnel-arencia50' || f.slug?.toLowerCase() === 'arencia-vita-c')) {
          return {
            ...f,
            name: seedArenciaFunnel.name,
            productName: seedArenciaFunnel.productName,
            headline: seedArenciaFunnel.headline,
            subheadline: seedArenciaFunnel.subheadline,
            sectionOrder: seedArenciaFunnel.sectionOrder,
            hideMediaSection: false,
            formFields: seedArenciaFunnel.formFields,
          };
        }
        if (f.id === 'funnel-cicaplast' || f.slug?.toLowerCase() === 'cicaplast-cream') {
          return {
            ...f,
            name: f.name.replace(/CICAPLACE/gi, 'CICAPLAST'),
            productName: f.productName.replace(/CICAPLACE/gi, 'CICAPLAST'),
          };
        }
        return f;
      });
      safeSetItem(KEYS.FUNNELS, JSON.stringify(nextFunnels));
    }

    const existingProducts = safeParseJson<Product[]>(safeGetItem(KEYS.PRODUCTS), []);
    if (Array.isArray(existingProducts) && existingProducts.length > 0) {
      const nextProducts = existingProducts.map((p) => {
        if (!p) return p;
        if (seedArenciaProduct && (p.id === 'prod-arencia50' || p.slug?.toLowerCase() === 'arencia-vita-c')) {
          return {
            ...p,
            name: seedArenciaProduct.name,
          };
        }
        if (p.id === 'prod-cicaplast' || p.slug?.toLowerCase() === 'cicaplast-cream') {
          return {
            ...p,
            name: p.name.replace(/CICAPLACE/gi, 'CICAPLAST'),
          };
        }
        return p;
      });
      safeSetItem(KEYS.PRODUCTS, JSON.stringify(nextProducts));
    }

    safeSetItem(KEYS.ARENCIA_SEO_CRO_V2, '1');
  }

  if (!safeGetItem(KEYS.ARENCIA_REMOVE_ASLI_V3)) {
    const existingFunnels = safeParseJson<Funnel[]>(safeGetItem(KEYS.FUNNELS), []);
    if (Array.isArray(existingFunnels) && existingFunnels.length > 0) {
      const nextFunnels = existingFunnels.map((f) => {
        if (!f || (f.id !== 'funnel-arencia50' && f.slug?.toLowerCase() !== 'arencia-vita-c')) {
          return f;
        }
        return {
          ...f,
          headline:
            typeof f.headline === 'string'
              ? f.headline.replace(/\s+الأصلي/g, '').trim()
              : f.headline,
        };
      });
      safeSetItem(KEYS.FUNNELS, JSON.stringify(nextFunnels));
    }
    safeSetItem(KEYS.ARENCIA_REMOVE_ASLI_V3, '1');
  }

  const seeded = safeGetItem(KEYS.SEEDED);
  if (!seeded) {
    const existing = safeParseJson<Funnel[]>(safeGetItem(KEYS.FUNNELS), []);
    if (existing.length === 0) {
      safeSetItem(KEYS.FUNNELS, JSON.stringify(SEED_FUNNELS));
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

  // Sync economics back to linked product if productId exists
  if (updated.productId) {
    const products = getProducts();
    const pIdx = products.findIndex((p) => p.id === updated.productId);
    if (pIdx >= 0) {
      const prev = products[pIdx];
      const nextPrice = Number(updated.price) || 0;
      const nextCost = updated.productCost != null ? Number(updated.productCost) : prev.productCost;
      const nextDelivery = updated.deliveryCost != null ? Number(updated.deliveryCost) : prev.deliveryCost;
      products[pIdx] = {
        ...prev,
        name: updated.productName || prev.name,
        slug: updated.slug,
        photos: updated.productPhotos.length ? [...updated.productPhotos] : prev.photos,
        landingImages: updated.landingImages ? [...updated.landingImages] : prev.landingImages,
        videoUrl: updated.videoUrl,
        mediaMode: updated.mediaMode || prev.mediaMode,
        price: nextPrice,
        oldPrice: Number(updated.oldPrice) || 0,
        bundles: updated.bundles || prev.bundles,
        currency: updated.currency || prev.currency,
        nawrisSku: (updated.nawrisSku ?? prev.nawrisSku).trim(),
        productCost: nextCost,
        deliveryCost: nextDelivery,
        stock: updated.stock != null ? Number(updated.stock) : prev.stock,
        profit: nextPrice - nextCost - nextDelivery,
        primaryColor: updated.primaryColor || prev.primaryColor,
        secondaryColor: updated.secondaryColor || prev.secondaryColor,
        backgroundColor: updated.backgroundColor || prev.backgroundColor,
        funnelId: updated.id,
        funnelSlug: updated.slug,
        updatedAt: now,
      };
      safeSetItem(KEYS.PRODUCTS, JSON.stringify(products));
    }
  }

  return updated;
}

function ensureProductsSeeded(): void {
  ensureSeeded();
  const seeded = safeGetItem(KEYS.PRODUCTS_SEEDED);
  if (!seeded) {
    const existing = safeParseJson<Product[]>(safeGetItem(KEYS.PRODUCTS), []);
    if (existing.length === 0) {
      safeSetItem(KEYS.PRODUCTS, JSON.stringify(SEED_PRODUCTS));
    }
    safeSetItem(KEYS.PRODUCTS_SEEDED, '1');
  }
}

export function getProducts(): Product[] {
  ensureProductsSeeded();
  const list = safeParseJson<Product[]>(safeGetItem(KEYS.PRODUCTS), []);
  return Array.isArray(list) ? list : [];
}

export function getProductById(id: string): Product | undefined {
  return getProducts().find((p) => p.id === id);
}

export function saveProductAndSyncFunnel(input: Product): { product: Product; funnel: Funnel } {
  const products = getProducts();
  const funnels = getFunnels();
  const now = new Date().toISOString();

  const baseSlug = slugify(input.slug || input.name);
  let candidateSlug = baseSlug;
  let suffix = 2;
  while (
    funnels.some(
      (f) => f.slug.trim().toLowerCase() === candidateSlug && f.id !== input.funnelId && f.productId !== input.id
    )
  ) {
    candidateSlug = `${baseSlug}-${suffix++}`;
  }

  const price = Number(input.bundles?.price1 ?? input.price) || 0;
  const oldPrice = Number(input.oldPrice) || 0;
  const productCost = Number(input.productCost) || 0;
  const deliveryCost = Number(input.deliveryCost) || 0;
  const stock = Math.max(0, Number(input.stock) || 0);
  const nawrisSku = (input.nawrisSku || '').trim();
  const profit = price - productCost - deliveryCost;

  const existingFunnel =
    funnels.find((f) => f.id === input.funnelId || (f.productId && f.productId === input.id));

  let syncedFunnel: Funnel;
  if (existingFunnel) {
    syncedFunnel = {
      ...existingFunnel,
      name: input.name,
      slug: candidateSlug,
      status: nawrisSku ? existingFunnel.status : 'draft',
      productName: input.name,
      productPhotos: [...input.photos],
      landingImages: input.landingImages ? [...input.landingImages] : existingFunnel.landingImages,
      videoUrl: input.videoUrl,
      mediaMode: input.mediaMode || existingFunnel.mediaMode,
      price,
      oldPrice,
      bundles: input.bundles || existingFunnel.bundles,
      currency: input.currency || 'درهم',
      primaryColor: input.primaryColor || existingFunnel.primaryColor,
      secondaryColor: input.secondaryColor || existingFunnel.secondaryColor,
      backgroundColor: input.backgroundColor || existingFunnel.backgroundColor,
      nawrisSku,
      productId: input.id,
      productCost,
      deliveryCost,
      stock,
      updatedAt: now,
    };
  } else {
    syncedFunnel = createFunnelFromProduct({
      ...input,
      slug: candidateSlug,
      price,
      oldPrice,
      productCost,
      deliveryCost,
      stock,
      nawrisSku,
      profit,
    });
  }

  // Persist funnel directly without circular product overwrite
  const fIdx = funnels.findIndex((f) => f.id === syncedFunnel.id);
  if (fIdx >= 0) {
    funnels[fIdx] = syncedFunnel;
  } else {
    funnels.unshift(syncedFunnel);
  }
  safeSetItem(KEYS.FUNNELS, JSON.stringify(funnels));

  const savedProduct: Product = {
    ...input,
    slug: candidateSlug,
    price,
    oldPrice,
    bundles: input.bundles || syncedFunnel.bundles,
    landingImages: input.landingImages ? [...input.landingImages] : syncedFunnel.landingImages,
    mediaMode: input.mediaMode || syncedFunnel.mediaMode,
    primaryColor: input.primaryColor || syncedFunnel.primaryColor,
    secondaryColor: input.secondaryColor || syncedFunnel.secondaryColor,
    backgroundColor: input.backgroundColor || syncedFunnel.backgroundColor,
    productCost,
    deliveryCost,
    stock,
    nawrisSku,
    profit,
    funnelId: syncedFunnel.id,
    funnelSlug: syncedFunnel.slug,
    createdAt: input.createdAt || now,
    updatedAt: now,
  };

  const pIdx = products.findIndex((p) => p.id === savedProduct.id);
  if (pIdx >= 0) {
    products[pIdx] = savedProduct;
  } else {
    products.unshift(savedProduct);
  }
  safeSetItem(KEYS.PRODUCTS, JSON.stringify(products));

  return { product: savedProduct, funnel: syncedFunnel };
}

export function deleteProduct(id: string): void {
  const list = getProducts().filter((p) => p.id !== id);
  safeSetItem(KEYS.PRODUCTS, JSON.stringify(list));
}

export function decrementProductStock(productIdOrFunnelId: string, qty: number): void {
  if (!productIdOrFunnelId || qty <= 0) return;
  const products = getProducts();
  let changed = false;
  const updated = products.map((p) => {
    if (p.id === productIdOrFunnelId || p.funnelId === productIdOrFunnelId) {
      changed = true;
      return { ...p, stock: Math.max(0, (Number(p.stock) || 0) - qty) };
    }
    return p;
  });
  if (changed) {
    safeSetItem(KEYS.PRODUCTS, JSON.stringify(updated));
  }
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

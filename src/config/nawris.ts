import type { Funnel } from '../types/funnel';

export const DEFAULT_NAWRIS_CLIENT_CODE = 'AURALY-01';

export interface NawrisProductMapping {
  sku: string;
  productId: string;
  label: string;
  keywords: string[];
}

export const NAWRIS_PRODUCT_SKU_MAP: Record<string, NawrisProductMapping> = {
  arencia50: {
    sku: 'arencia50',
    productId: '7893',
    label: 'سيروم arencia — BOSTER ARENCIA VITA C',
    keywords: ['arencia', 'أرينسيا', 'ارينسيا', 'أورالي', 'auraly', 'vita c', 'فيتامين'],
  },
  BOTOX30: {
    sku: 'BOTOX30',
    productId: '7878',
    label: 'بوتكس سم النحل — BOTOX BEE',
    keywords: ['botox', 'بوتكس', 'سم النحل', 'bee'],
  },
  cicaplast: {
    sku: 'cicaplast',
    productId: '8385',
    label: 'كريم سيكا لاروش — CICAPLACE',
    keywords: ['cicaplast', 'cicaplace', 'سيكا', 'لاروش'],
  },
  RETINAL70: {
    sku: 'RETINAL70',
    productId: '7877',
    label: 'Retinal لشد البشرة',
    keywords: ['retinal', 'رتينال', 'ريتينال', 'celimax', 'سيليماكس'],
  },
  ham1425: {
    sku: 'ham1425',
    productId: '7942',
    label: 'حاملة هاتف 3 في 1',
    keywords: ['حامل', 'حاملة', 'هاتف', 'phone holder'],
  },
  kab1425: {
    sku: 'kab1425',
    productId: '7943',
    label: 'كعب زيادة الطول ثلاث طبقات',
    keywords: ['كعب', 'الطول', 'طبقات', 'insole'],
  },
  sad1414: {
    sku: 'sad1414',
    productId: '7941',
    label: 'لاصقات شد الوجه والعينين',
    keywords: ['لاصقات', 'لصقات', 'شد الوجه'],
  },
};

export function resolveNawrisSku(
  funnel: Pick<Funnel, 'nawrisSku' | 'productName' | 'slug'>
): string {
  const explicit = (funnel.nawrisSku || '').trim();
  if (explicit) return explicit;

  const haystack = `${funnel.productName || ''} ${funnel.slug || ''}`.toLowerCase();
  for (const item of Object.values(NAWRIS_PRODUCT_SKU_MAP)) {
    if (item.keywords.some((kw) => haystack.includes(kw.toLowerCase()))) {
      return item.sku;
    }
  }
  return '';
}

export function resolveNawrisClientCode(
  funnel?: Pick<Funnel, 'nawrisClientCode'>
): string {
  const custom = (funnel?.nawrisClientCode || '').trim();
  return custom || DEFAULT_NAWRIS_CLIENT_CODE;
}

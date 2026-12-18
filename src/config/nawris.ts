import type { Funnel } from '../types/funnel';

export const DEFAULT_NAWRIS_CLIENT_CODE = 'AURALY-01';

export interface NawrisProductMapping {
  sku: string;
  productId: string;
  label: string;
  keywords: string[];
}

export const NAWRIS_PRODUCT_SKU_MAP: Record<string, NawrisProductMapping> = {
  'ARGAN-SERUM-01': {
    sku: 'ARGAN-SERUM-01',
    productId: 'NW-ARGAN-01',
    label: 'سيروم الأرغان الملكي النقي 100%',
    keywords: ['argan', 'أرغان', 'الارغان', 'الأرغان'],
  },
  'ARENCIA-VITC-01': {
    sku: 'ARENCIA-VITC-01',
    productId: 'NW-ARENCIA-01',
    label: 'سيروم أرينسيا فيتامين C (أورالي)',
    keywords: ['arencia', 'أرينسيا', 'أورالي', 'auraly', 'التبييض', 'vitamin c'],
  },
  'RETINAL-SERUM-01': {
    sku: 'RETINAL-SERUM-01',
    productId: 'NW-RETINAL-01',
    label: 'سيروم رتينال المركز',
    keywords: ['retinal', 'رتينال', 'ريتينال'],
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

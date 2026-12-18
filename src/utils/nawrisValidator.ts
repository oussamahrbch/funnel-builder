import { DEFAULT_NAWRIS_CLIENT_CODE } from '../config/nawris';
import {
  extractAreaCode,
  findNawrisCity,
  getNawrisAreasForCity,
} from '../data/nawrisLocations';
import type { Order } from '../types/funnel';

export interface NawrisPhoneResult {
  valid: boolean;
  normalized: string;
  localTenDigits: string;
  error?: string;
}

export interface NawrisValidationResult {
  ready: boolean;
  errors: string[];
  normalizedPhone: string;
  wilaya: string;
  wilayaCode: string;
  commune: string;
  fullAddress: string;
  sku: string;
  clientCode: string;
  expectedTotal: number;
}

export function normalizeNawrisPhone(raw: string): NawrisPhoneResult {
  const latin = String(raw || '')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[\s\-().]/g, '')
    .trim();

  if (!latin) {
    return { valid: false, normalized: '', localTenDigits: '', error: 'رقم الهاتف غير صحيح' };
  }

  let digits = latin.replace(/[^\d]/g, '');

  // Algeria 05 / 06 / 07 -> convert to +2135 / +2136 / +2137 and enforce 10 local digits
  if (/^(?:00213|213)/.test(digits)) {
    digits = '0' + digits.replace(/^(?:00213|213)/, '');
  }
  if (/^0[567]\d{8}$/.test(digits)) {
    return {
      valid: true,
      normalized: `+213${digits.slice(1)}`,
      localTenDigits: digits,
    };
  }

  // Libya 09 -> normalize to 10 local digits 09xxxxxxxx for Nawris
  if (/^(?:00218|218)/.test(digits)) {
    digits = '0' + digits.replace(/^(?:00218|218)/, '');
  }
  if (/^09\d{8}$/.test(digits)) {
    return {
      valid: true,
      normalized: digits,
      localTenDigits: digits,
    };
  }

  return {
    valid: false,
    normalized: latin,
    localTenDigits: '',
    error: 'رقم الهاتف غير صحيح',
  };
}

export function validateOrderForNawris(
  order: Partial<Order>,
  existingOrders: Order[] = []
): NawrisValidationResult {
  const errors: string[] = [];

  // 1. Phone check
  const phoneCheck = normalizeNawrisPhone(order.phone || '');
  if (!phoneCheck.valid) {
    errors.push('رقم الهاتف غير صحيح');
  }

  // 2. City in Nawris list check
  const cityName = (order.wilaya || order.city || '').trim();
  const cityObj = findNawrisCity(cityName);
  if (!cityObj) {
    errors.push('المدينة غير موجودة في قائمة المدن المعتمدة');
  }

  // 3. Wilaya & mandatory area (commune) check
  const commune = (order.commune || '').trim();
  let wilayaCode = cityObj ? cityObj.wilayaCode : (order.wilayaCode || '').trim();
  if (cityObj) {
    const allowedAreas = getNawrisAreasForCity(cityObj.name);
    if (allowedAreas.length > 0) {
      if (!commune || !allowedAreas.includes(commune)) {
        errors.push('عدم تطابق الولاية والمنطقة الإجبارية');
      } else {
        wilayaCode = extractAreaCode(cityObj.name, commune);
      }
    }
  }

  // 4. Full address check (Ville + commune + streetAddress)
  const street = (order.streetAddress || '').trim();
  const composedAddress =
    street.length >= 3
      ? [cityObj?.name || cityName, commune, street].filter(Boolean).join(' - ')
      : (order.address || '').trim();
  if (
    !composedAddress ||
    (street.length > 0 && street.length < 3) ||
    (!street && composedAddress === cityName)
  ) {
    errors.push('العنوان التفصيلي مطلوب');
  }

  // 5. Product mapped to Nawris SKU check
  const sku = (order.nawrisSku || '').trim();
  if (!sku) {
    errors.push('هذا المنتج غير مربوط بالنورس');
  }

  // 6. Quantity >= 1 check
  const qty = Number(order.quantity) || 0;
  if (qty < 1) {
    errors.push('الكمية يجب أن تكون 1 على الأقل');
  }

  // 7. Total = bundle/base total + bump check
  const unitPrice = Number(order.unitPrice) || 0;
  const bump = order.orderBumpIncluded ? Number(order.orderBumpPrice) || 0 : 0;
  const baseTotal =
    Number(order.baseTotal) > 0
      ? Number(order.baseTotal)
      : unitPrice * Math.max(1, qty);
  const expectedTotal = baseTotal + bump;
  const actualTotal = Number(order.total) || 0;
  if (
    actualTotal <= 0 ||
    (baseTotal > 0 && Math.abs(actualTotal - expectedTotal) > 0.01)
  ) {
    errors.push('عدم تطابق المجموع');
  }

  // 8. Client code check
  const clientCode = (order.clientCode || DEFAULT_NAWRIS_CLIENT_CODE).trim();
  if (!clientCode) {
    errors.push('كود العميل client_code مفقود');
  }

  // 9. Duplicate order check (last 10 minutes, same normalized phone + funnel/product + total)
  if (phoneCheck.valid) {
    const tenMinAgo = Date.now() - 10 * 60 * 1000;
    const dup = existingOrders.some((prev) => {
      if (prev.id === order.id || prev.status === 'cancelled') return false;
      const prevTime = new Date(prev.createdAt).getTime();
      if (Number.isNaN(prevTime) || prevTime < tenMinAgo) return false;
      const prevPhone = normalizeNawrisPhone(prev.phone).localTenDigits;
      return (
        prevPhone === phoneCheck.localTenDigits &&
        (prev.funnelId === order.funnelId || prev.productName === order.productName) &&
        Math.abs((Number(prev.total) || 0) - actualTotal) < 0.01
      );
    });
    if (dup) {
      errors.push('طلب مكرر لنفس الرقم والمنتج');
    }
  }

  return {
    ready: errors.length === 0,
    errors,
    normalizedPhone: phoneCheck.valid ? phoneCheck.normalized : (order.phone || '').trim(),
    wilaya: cityObj?.name || cityName,
    wilayaCode,
    commune,
    fullAddress: composedAddress,
    sku,
    clientCode,
    expectedTotal,
  };
}

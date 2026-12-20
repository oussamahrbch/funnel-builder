export interface FormFieldConfig {
  enabled: boolean;
  required: boolean;
  label: string;
  placeholder: string;
}

export interface FormFieldsConfig {
  nom: FormFieldConfig;
  telephone: FormFieldConfig;
  ville: FormFieldConfig;
  quantite: FormFieldConfig;
}

export interface OrderBumpConfig {
  enabled: boolean;
  title: string;
  text: string;
  price: number;
  checkedByDefault: boolean;
}

export interface BenefitItem {
  id: string;
  icon: string;
  title: string;
  description: string;
}

export interface ReviewItem {
  id: string;
  name: string;
  city: string;
  rating: number;
  comment: string;
  verified: boolean;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export type FunnelStatus = 'active' | 'draft';

export type MediaMode = 'video_only' | 'images_only' | 'video_and_images';

export type FunnelSectionId =
  | 'media'
  | 'form'
  | 'landing_images'
  | 'benefits'
  | 'reviews'
  | 'faq'
  | 'related';

export interface BundlePricing {
  enabled?: boolean;
  price1: number;
  price2?: number;
  price3: number;
  price4: number;
}

export interface Funnel {
  id: string;
  name: string;
  slug: string;
  status: FunnelStatus;
  productName: string;
  headline: string;
  subheadline: string;
  productPhotos: string[];
  landingImages?: string[];
  videoUrl: string;
  mediaMode?: MediaMode;
  hideMediaSection?: boolean;
  sectionOrder?: FunnelSectionId[];
  price: number;
  oldPrice: number;
  bundles?: BundlePricing;
  currency: string;
  orderBump: OrderBumpConfig;
  formFields: FormFieldsConfig;
  metaPixelId: string;
  sheetUrl: string;
  whatsappNumber: string;
  deliveryText: string;
  primaryColor: string;
  secondaryColor: string;
  backgroundColor?: string;
  benefits: BenefitItem[];
  reviews: ReviewItem[];
  reviewImages?: string[];
  faqs: FaqItem[];
  thankYouTitle: string;
  thankYouSubtitle: string;
  nawrisSku?: string;
  nawrisClientCode?: string;
  productId?: string;
  productCost?: number;
  deliveryCost?: number;
  stock?: number;
  createdAt: string;
  updatedAt: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  photos: string[];
  landingImages?: string[];
  reviewImages?: string[];
  videoUrl: string;
  mediaMode?: MediaMode;
  price: number;
  oldPrice: number;
  bundles?: BundlePricing;
  currency: string;
  nawrisSku: string;
  stock: number;
  productCost: number;
  deliveryCost: number;
  profit: number;
  primaryColor?: string;
  secondaryColor?: string;
  backgroundColor?: string;
  funnelId: string;
  funnelSlug: string;
  createdAt: string;
  updatedAt: string;
}

export type OrderStatus = 'new' | 'confirmed' | 'shipping' | 'delivered' | 'cancelled';

export type OrderSyncStatus = 'synced' | 'queued' | 'needs_fix' | 'no_sheet';

export interface Order {
  id: string;
  funnelId: string;
  funnelName: string;
  funnelSlug: string;
  productName: string;
  customerName: string;
  phone: string;
  city: string;
  address?: string;
  streetAddress?: string;
  wilaya?: string;
  wilayaCode?: string;
  commune?: string;
  clientCode?: string;
  note?: string;
  internalNote?: string;
  nawrisSku?: string;
  nawrisReady?: boolean;
  nawrisErrors?: string[];
  quantity: number;
  bundleQty?: number;
  unitPrice: number;
  baseTotal?: number;
  orderBumpIncluded: boolean;
  orderBumpText: string;
  orderBumpPrice: number;
  total: number;
  productCost?: number;
  deliveryCost?: number;
  profit?: number;
  currency: string;
  status: OrderStatus;
  syncStatus: OrderSyncStatus;
  sheetUrl: string;
  createdAt: string;
  source: string;
  erpSynced?: boolean;
  orderMode?: 'funnel' | 'store';
}

export interface AbandonedCart {
  id: string;
  sessionId: string;
  funnelId: string;
  funnelName: string;
  funnelSlug: string;
  customerName: string;
  phone: string;
  city: string;
  quantity: number;
  orderBumpIncluded: boolean;
  estimatedTotal: number;
  currency: string;
  updatedAt: string;
  converted: boolean;
}

export interface PartialOrderDraft {
  customerName: string;
  phone: string;
  city: string;
  quantity: number;
  orderBumpIncluded: boolean;
}

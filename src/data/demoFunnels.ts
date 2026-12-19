import type {
  BenefitItem,
  FaqItem,
  Funnel,
  FunnelSectionId,
  MediaMode,
  Product,
  ReviewItem,
} from '../types/funnel';
import { generateId, slugify } from '../utils/format';

export const DEFAULT_PRIMARY_COLOR = '#5C3317';
export const DEFAULT_SECONDARY_COLOR = '#C9A227';
export const DEFAULT_BACKGROUND_COLOR = '#FFF6E8';
export const DEFAULT_MEDIA_MODE: MediaMode = 'video_and_images';
export const DEFAULT_SECTION_ORDER: FunnelSectionId[] = [
  'media',
  'form',
  'landing_images',
  'benefits',
  'reviews',
  'faq',
  'related',
];

export const DEFAULT_PIXEL_ID = '917342296831476';
export const DEFAULT_WHATSAPP = '218935824129';
export const DEFAULT_CURRENCY = 'د.ل';

export const FALLBACK_PRODUCT_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" fill="none">
      <rect width="800" height="600" fill="#FFF6E8"/>
      <circle cx="400" cy="270" r="110" fill="#F3E8D8"/>
      <path d="M350 265h100l-18 85h-64l-18-85z" fill="#5C3317"/>
      <rect x="378" y="210" width="44" height="55" rx="8" fill="#C9A227"/>
      <text x="400" y="435" text-anchor="middle" font-family="sans-serif" font-size="26" font-weight="bold" fill="#2A160A">صورة المنتج</text>
    </svg>`
  );

const DEFAULT_FORM_FIELDS = {
  nom: {
    enabled: true,
    required: true,
    label: 'الاسم الكامل (Nom)',
    placeholder: 'أدخل اسمك الكامل',
  },
  telephone: {
    enabled: true,
    required: true,
    label: 'رقم الهاتف (Téléphone)',
    placeholder: '09XXXXXXXX',
  },
  ville: {
    enabled: true,
    required: true,
    label: 'المدينة (Ville)',
    placeholder: 'اختر المدينة',
  },
  quantite: {
    enabled: true,
    required: true,
    label: 'الكمية (Quantité)',
    placeholder: '1',
  },
};

const SKINCARE_REVIEWS: ReviewItem[] = [
  {
    id: 'rev-1',
    name: 'مريم الفيتوري',
    city: 'طرابلس',
    rating: 5,
    comment: 'ما شاء الله النتيجة بانت بسرعة، التغليف مرتب والتوصيل وصلني لباب البيت.',
    verified: true,
  },
  {
    id: 'rev-2',
    name: 'سارة الورفلي',
    city: 'بنغازي',
    rating: 5,
    comment: 'أصلي وجودته عالية جداً، خفيف على البشرة ومناسب للاستخدام اليومي.',
    verified: true,
  },
  {
    id: 'rev-3',
    name: 'خديجة المصراتي',
    city: 'مصراتة',
    rating: 5,
    comment: 'الطلب وصلني خلال يومين ودفعت عند الاستلام، أكيد رح أعيد الطلب.',
    verified: true,
  },
  {
    id: 'rev-4',
    name: 'فاطمة الزنتاني',
    city: 'الزاوية',
    rating: 5,
    comment: 'أخذت عرض الـ 3 حبات مع أختي، فرق واضح وملمس ناعم من أول أسبوع.',
    verified: true,
  },
  {
    id: 'rev-5',
    name: 'آمنة البرعصي',
    city: 'البيضاء',
    rating: 5,
    comment: 'كنت مترددة لكن التجربة ممتازة والمنتج مطابق للصورة تماماً.',
    verified: true,
  },
  {
    id: 'rev-6',
    name: 'نور المبروك',
    city: 'سبها',
    rating: 5,
    comment: 'تعامل محترم وتوصيل مجاني سريع والدفع كاش عند الاستلام.',
    verified: true,
  },
];

const DEFAULT_FAQS: FaqItem[] = [
  {
    id: 'faq-1',
    question: 'كم تستغرق مدة التوصيل؟',
    answer: 'يتم التوصيل مجاناً خلال 24 إلى 48 ساعة في أغلب المدن الليبية.',
  },
  {
    id: 'faq-2',
    question: 'هل الدفع عند الاستلام متاح؟',
    answer: 'نعم، الدفع نقداً عند استلام المنتج ومعاينته أمام المندوب.',
  },
  {
    id: 'faq-3',
    question: 'هل التوصيل مجاني فعلاً؟',
    answer: 'نعم، التوصيل مجاني 100% لجميع المدن بدون أي رسوم إضافية على العميل.',
  },
  {
    id: 'faq-4',
    question: 'هل يمكنني الاستبدال في حال وجود مشكلة؟',
    answer: 'بالتأكيد! تواصلي معنا عبر الواتساب فور الاستلام لأي استفسار أو استبدال.',
  },
];

const SKINCARE_BENEFITS: BenefitItem[] = [
  {
    id: 'ben-1',
    icon: 'sparkles',
    title: 'نتائج ملحوظة ومضمونة',
    description: 'تركيبة فعّالة وعالية الجودة تمنحك فرقاً واضحاً من الاستخدامات الأولى.',
  },
  {
    id: 'ben-2',
    icon: 'shield',
    title: 'منتج أصلي 100%',
    description: 'مختار بعناية ومغلف بإحكام لضمان وصوله بحالة ممتازة.',
  },
  {
    id: 'ben-3',
    icon: 'truck',
    title: 'توصيل مجاني والدفع عند الاستلام',
    description: 'شحن سريع لجميع مدن ليبيا دون أي دفع مسبق.',
  },
];

const NOW_ISO = '2026-12-19T12:00:00.000Z';

interface SeedSpec {
  id: string;
  funnelId: string;
  name: string;
  slug: string;
  nawrisSku: string;
  stock: number;
  price: number;
  oldPrice: number;
  bundle3: number;
  bundle4: number;
  productCost: number;
  deliveryCost: number;
  photos: string[];
  landingImages?: string[];
  headline: string;
  subheadline: string;
  benefits?: BenefitItem[];
  bumpTitle?: string;
  bumpText?: string;
  bumpPrice?: number;
  status?: 'active' | 'draft';
}

const REAL_PRODUCT_SPECS: SeedSpec[] = [
  {
    id: 'prod-arencia50',
    funnelId: 'funnel-arencia50',
    name: 'سيروم arencia — BOSTER ARENCIA VITA C',
    slug: 'arencia-vita-c',
    nawrisSku: 'arencia50',
    stock: 21,
    price: 189,
    oldPrice: 215,
    bundle3: 437,
    bundle4: 575,
    productCost: 0,
    deliveryCost: 20,
    photos: [
      'https://assets.lightfunnels.com/account-50645/images_library/916ce91a-7839-4f19-aaed-06e024dbaa8f.D6AJSjld27NQ5_2WdmHza.webp',
      'https://assets.lightfunnels.com/account-50645/images_library/1abe34df-07fb-4185-94de-b06b055d07d6.1000025285.jpg',
    ],
    landingImages: [
      'https://assets.lightfunnels.com/account-50645/images_library/916ce91a-7839-4f19-aaed-06e024dbaa8f.D6AJSjld27NQ5_2WdmHza.webp',
      'https://assets.lightfunnels.com/account-50645/images_library/1abe34df-07fb-4185-94de-b06b055d07d6.1000025285.jpg',
    ],
    headline: 'سحر التبييض وبوستر الإشراقة — فيتامين C + جلوتاثيون',
    subheadline: 'تركيبة كورية مركّزة لتوحيد لون البشرة وتقليل التصبغات وترطيب عميق مع توصيل مجاني.',
    bumpTitle: 'عرض حصري لمرة واحدة 🔥',
    bumpText: 'أضيفي علبة أرينسيا ثانية بخصم كبير بـ 101 د.ل فقط بدل 189 د.ل',
    bumpPrice: 101,
    status: 'active',
  },
  {
    id: 'prod-botox30',
    funnelId: 'funnel-botox30',
    name: 'بوتكس سم النحل — BOTOX BEE',
    slug: 'botox-bee',
    nawrisSku: 'BOTOX30',
    stock: 25,
    price: 189,
    oldPrice: 219,
    bundle3: 437,
    bundle4: 575,
    productCost: 0,
    deliveryCost: 20,
    photos: [
      'https://assets.lightfunnels.com/account-50645/images_library/f6eca488-2a9d-464a-abcf-6309dd8f41a5.1000015327.jpg',
      'https://assets.lightfunnels.com/account-50645/images_library/c4ab4e88-8daf-4e33-bba7-80ac56c17850.1000019492.jpg',
      'https://assets.lightfunnels.com/account-50645/images_library/13dbd00f-716d-4295-82d9-1f31868e6d92.bopFEcjgRdM87zNNAba3F.webp',
      'https://assets.lightfunnels.com/account-50645/images_library/d49aab97-632c-4d4f-a833-11a7605faf1f.rJYSRXN_d6uSwMK5h0ibI.webp',
      'https://assets.lightfunnels.com/account-50645/images_library/13420e48-eb01-4e69-909b-d4fa29567616.yL7csp2jbrr0Xzyct0bVN.webp',
    ],
    landingImages: [
      'https://ayor-storage.storage.googleapis.com/storage/agents/results/free-design-generation/f92ea140-c4b2-480b-83ed-935f2b5ce98f.webp',
      'https://assets.lightfunnels.com/account-50645/images_library/d49aab97-632c-4d4f-a833-11a7605faf1f.rJYSRXN_d6uSwMK5h0ibI.webp',
      'https://assets.lightfunnels.com/account-50645/images_library/13420e48-eb01-4e69-909b-d4fa29567616.yL7csp2jbrr0Xzyct0bVN.webp',
    ],
    headline: 'كريم بوتكس سم النحل لشد البشرة وإخفاء الخطوط الدقيقة',
    subheadline: 'تركيبة متطورة لشد الوجه وتجديد نضارة البشرة بشكل طبيعي مع توصيل مجاني.',
    bumpTitle: 'وفّري أكثر مع طلبك 🔥',
    bumpText: 'أضيفي سيروم رتينال لشد مضاعف بـ 101 د.ل فقط',
    bumpPrice: 101,
    status: 'active',
  },
  {
    id: 'prod-cicaplast',
    funnelId: 'funnel-cicaplast',
    name: 'كريم سيكا لاروش — CICAPLACE',
    slug: 'cicaplast-cream',
    nawrisSku: 'cicaplast',
    stock: 22,
    price: 165,
    oldPrice: 179,
    bundle3: 381,
    bundle4: 502,
    productCost: 0,
    deliveryCost: 20,
    photos: [
      'https://assets.lightfunnels.com/account-50645/images_library/5b455e8a-1431-4ac4-8c11-87000e6dd53e.1000027944.png',
      'https://assets.lightfunnels.com/account-50645/images_library/8556f540-2fc3-46cc-a678-7e196cecfc70.1000028164.jpg',
      'https://assets.lightfunnels.com/account-50645/images_library/f31b2a10-6584-457f-ad25-fc0cb303218c.1000027994.jpg',
    ],
    landingImages: [
      'https://assets.lightfunnels.com/account-50645/images_library/8556f540-2fc3-46cc-a678-7e196cecfc70.1000028164.jpg',
      'https://assets.lightfunnels.com/account-50645/images_library/f31b2a10-6584-457f-ad25-fc0cb303218c.1000027994.jpg',
    ],
    headline: 'كريم سيكا لاروش المرمم والملطف للبشرة الحساسة',
    subheadline: 'ترميم فوري وتهدئة عميقة للاحمرار وجفاف البشرة لجميع أفراد العائلة مع توصيل مجاني.',
    bumpTitle: 'عرض إضافي حصري 🔥',
    bumpText: 'أضيفي عبوة ثانية بسعر مخفض مع طلبك الآن',
    bumpPrice: 99,
    status: 'active',
  },
  {
    id: 'prod-retinal70',
    funnelId: 'funnel-retinal70',
    name: 'Retinal لشد البشرة',
    slug: 'retinal-celimax',
    nawrisSku: 'RETINAL70',
    stock: 20,
    price: 155,
    oldPrice: 225,
    bundle3: 358,
    bundle4: 471,
    productCost: 0,
    deliveryCost: 20,
    photos: [
      'https://assets.lightfunnels.com/account-50645/images_library/abbe74b6-1edb-4e91-9924-d7dade2a9f31.1000010129.jpg',
      'https://assets.lightfunnels.com/account-50645/images_library/5e2101a5-3a19-4e4d-8c3e-75d940d5b247.1000018130.jpg',
      'https://assets.lightfunnels.com/account-50645/images_library/ade92f9c-d0e5-4b44-89f2-2cfeea58ab32.1000010144.jpg',
      'https://assets.lightfunnels.com/account-50645/images_library/9c8cabca-ba7c-4bb9-8e9a-2efef10e74a2.1000019211.png',
      'https://assets.lightfunnels.com/account-50645/images_library/953d3e30-d128-4828-ac34-5f778c4243bd.1000026184.png',
    ],
    landingImages: [
      'https://assets.lightfunnels.com/account-50645/images_library/5e2101a5-3a19-4e4d-8c3e-75d940d5b247.1000018130.jpg',
      'https://assets.lightfunnels.com/account-50645/images_library/ade92f9c-d0e5-4b44-89f2-2cfeea58ab32.1000010144.jpg',
      'https://assets.lightfunnels.com/account-50645/images_library/9c8cabca-ba7c-4bb9-8e9a-2efef10e74a2.1000019211.png',
    ],
    headline: 'رتينال سيليماكس الأصلي لشد البشرة وتجديد الشباب',
    subheadline: 'يقلل المسام والخطوط الدقيقة ويعيد للبشرة نعومتها وإشراقتها مع توصيل مجاني.',
    bumpTitle: 'عرض الثنائي المفضل 🔥',
    bumpText: 'أضيفي بوستر أرينسيا فيتامين C بـ 101 د.ل فقط',
    bumpPrice: 101,
    status: 'active',
  },
  {
    id: 'prod-ham1425',
    funnelId: 'funnel-ham1425',
    name: 'حاملة هاتف 3 في 1',
    slug: 'phone-holder-3in1',
    nawrisSku: 'ham1425',
    stock: 6,
    price: 165,
    oldPrice: 199,
    bundle3: 420,
    bundle4: 530,
    productCost: 0,
    deliveryCost: 20,
    photos: [
      'https://assets.lightfunnels.com/account-50645/images_library/69674f33-c466-4ba0-bebc-2056ce943a10.1000005974.png',
      'https://assets.lightfunnels.com/account-50645/images_library/cfee9be2-547e-4a25-bcaf-f1bae7e90258.1000005991.jpg',
      'https://assets.lightfunnels.com/account-50645/images_library/aa600a0a-a2e2-4aac-8a43-5cb8fd26dfe5.1000005973.png',
    ],
    headline: 'حامل الهاتف المتطور 3 في 1 — ثبات ومرونة مثالية',
    subheadline: 'تصميم عملي متعدد الاستخدامات للسيارة والمكتب والتصوير مع توصيل مجاني.',
    benefits: [
      {
        id: 'h-1',
        icon: 'zap',
        title: 'استخدام 3 في 1 عملي',
        description: 'مناسب للسيارة، المكتب، والتصوير بثبات قوي وسهولة تركيب.',
      },
      {
        id: 'h-2',
        icon: 'shield',
        title: 'خامات متينة وآمنة',
        description: 'يحافظ على هاتفك من الاهتزاز أو السقوط في جميع الطرق.',
      },
      {
        id: 'h-3',
        icon: 'truck',
        title: 'توصيل مجاني والدفع عند الاستلام',
        description: 'اطلب الآن وادفع فقط بعد معاينة المنتج عند الباب.',
      },
    ],
    bumpTitle: 'عرض إضافي حصري 🔥',
    bumpText: 'أضف قطعة ثانية للسيارة أو المكتب بسعر مخفض',
    bumpPrice: 99,
    status: 'active',
  },
  {
    id: 'prod-kab1425',
    funnelId: 'funnel-kab1425',
    name: 'كعب زيادة الطول ثلاث طبقات',
    slug: 'height-insole-3layers',
    nawrisSku: 'kab1425',
    stock: 3,
    price: 179,
    oldPrice: 190,
    bundle3: 440,
    bundle4: 560,
    productCost: 0,
    deliveryCost: 20,
    photos: [
      'https://assets.lightfunnels.com/account-50645/images_library/342f7c90-79db-44ca-ae94-3cdfd4b0490b.photo_5823543193578966965_y.jpg',
      'https://assets.lightfunnels.com/account-50645/images_library/4df65775-8e0b-4114-8c67-6e683d28af87.16397.jpg',
      'https://assets.lightfunnels.com/account-50645/images_library/441b2a25-14ac-4ca9-b920-3baf87ba3f85.16391.jpg',
      'https://assets.lightfunnels.com/account-50645/images_library/3e698491-f591-4d91-8695-ec2dd3e7caa5.16398.jpg',
      'https://assets.lightfunnels.com/account-50645/images_library/5a4eb58c-ad5f-48a6-86da-dd54ad58c28f.16390.jpg',
    ],
    headline: 'كعب زيادة طول داخلي بـ 3 طبقات قابلة للتعديل (3 / 6 / 9 سم)',
    subheadline: 'وسادة مريحة لامتصاص الصدمات وقاعدة مانعة للانزلاق وقابلة للقص لتناسب مختلف المقاسات.',
    benefits: [
      {
        id: 'k-1',
        icon: 'award',
        title: 'ارتفاع قابل للتعديل (3 / 6 / 9 سم)',
        description: 'يتكوّن من 3 طبقات منفصلة، كل طبقة تعطيك 3 سم إضافية براحة تامة.',
      },
      {
        id: 'k-2',
        icon: 'shield',
        title: 'وسادة Air Cushion مريحة',
        description: 'مضادة للتعرق والبكتيريا مع قاعدة مانعة للانزلاق للاستخدام الطويل.',
      },
      {
        id: 'k-3',
        icon: 'truck',
        title: 'توصيل مجاني والدفع عند الاستلام',
        description: 'يصلك المنتج لجميع مدن ليبيا دون أي رسوم توصيل.',
      },
    ],
    bumpTitle: 'عرض الزوج الإضافي 🔥',
    bumpText: 'أضف زوجاً ثانياً لحذاء آخر بخصم خاص',
    bumpPrice: 99,
    status: 'active',
  },
  {
    id: 'prod-sad1414',
    funnelId: 'funnel-sad1414',
    name: 'لاصقات شد الوجه والعينين',
    slug: 'face-lift-patches',
    nawrisSku: 'sad1414',
    stock: 0,
    price: 155,
    oldPrice: 199,
    bundle3: 380,
    bundle4: 480,
    productCost: 0,
    deliveryCost: 20,
    photos: [
      'https://assets.lightfunnels.com/account-50645/images_library/53aa96cf-5c6e-4e0c-b266-615e786557ed.1000016953.jpg',
      'https://assets.lightfunnels.com/account-50645/images_library/bf0d92a9-8f9c-4b42-8ce0-47cd2ea9e8fc.kqKcSF9szkY4OBOWcE4_w.webp',
    ],
    headline: 'لاصقات شد الوجه والعينين لإطلالة مشدودة فوراً',
    subheadline: 'غير مرئية ومناسبة للمناسبات والاستخدام السريع (الكمية الحالية في النورس: 0 — نفد المخزون).',
    bumpTitle: 'عرض إضافي 🔥',
    bumpText: 'أضيفي عبوة ثانية بسعر مخفض عند توفر المخزون',
    bumpPrice: 89,
    status: 'draft',
  },
];

function buildSeedFromSpec(spec: SeedSpec): { product: Product; funnel: Funnel } {
  const product: Product = {
    id: spec.id,
    name: spec.name,
    slug: spec.slug,
    photos: [...spec.photos],
    landingImages: spec.landingImages ? [...spec.landingImages] : [],
    videoUrl: '',
    mediaMode: 'images_only',
    price: spec.price,
    oldPrice: spec.oldPrice,
    bundles: {
      enabled: true,
      price1: spec.price,
      price3: spec.bundle3,
      price4: spec.bundle4,
    },
    currency: DEFAULT_CURRENCY,
    nawrisSku: spec.nawrisSku,
    stock: spec.stock,
    productCost: spec.productCost,
    deliveryCost: spec.deliveryCost,
    profit: spec.price - spec.productCost - spec.deliveryCost,
    primaryColor: DEFAULT_PRIMARY_COLOR,
    secondaryColor: DEFAULT_SECONDARY_COLOR,
    backgroundColor: DEFAULT_BACKGROUND_COLOR,
    funnelId: spec.funnelId,
    funnelSlug: spec.slug,
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
  };

  const funnel: Funnel = {
    id: spec.funnelId,
    name: spec.name,
    slug: spec.slug,
    status: spec.status || 'active',
    productName: spec.name,
    headline: spec.headline,
    subheadline: spec.subheadline,
    productPhotos: [...spec.photos],
    landingImages: spec.landingImages ? [...spec.landingImages] : [],
    videoUrl: '',
    mediaMode: 'images_only',
    sectionOrder: [...DEFAULT_SECTION_ORDER],
    price: spec.price,
    oldPrice: spec.oldPrice,
    bundles: {
      enabled: true,
      price1: spec.price,
      price3: spec.bundle3,
      price4: spec.bundle4,
    },
    currency: DEFAULT_CURRENCY,
    orderBump: {
      enabled: true,
      title: spec.bumpTitle || 'عرض خاص لمرة واحدة 🔥',
      text: spec.bumpText || 'أضف قطعة ثانية بتخفيض خاص مع طلبك الآن',
      price: spec.bumpPrice ?? 101,
      checkedByDefault: false,
    },
    formFields: { ...DEFAULT_FORM_FIELDS },
    metaPixelId: DEFAULT_PIXEL_ID,
    sheetUrl: '',
    whatsappNumber: DEFAULT_WHATSAPP,
    deliveryText: 'التوصيل مجاني لجميع مدن ليبيا خلال 24-48 ساعة • الدفع عند الاستلام',
    primaryColor: DEFAULT_PRIMARY_COLOR,
    secondaryColor: DEFAULT_SECONDARY_COLOR,
    backgroundColor: DEFAULT_BACKGROUND_COLOR,
    benefits: spec.benefits || SKINCARE_BENEFITS,
    reviews: SKINCARE_REVIEWS,
    faqs: DEFAULT_FAQS,
    thankYouTitle: 'شكرا طلبك تم',
    thankYouSubtitle: 'تم تسجيل طلبك بنجاح، وسيتواصل معك فريق التأكيد قريباً لتحديد موعد التوصيل.',
    nawrisSku: spec.nawrisSku,
    nawrisClientCode: 'AURALY-01',
    productId: spec.id,
    productCost: spec.productCost,
    deliveryCost: spec.deliveryCost,
    stock: spec.stock,
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
  };

  return { product, funnel };
}

const BUILT_SEED = REAL_PRODUCT_SPECS.map(buildSeedFromSpec);

export const SEED_PRODUCTS: Product[] = BUILT_SEED.map((x) => x.product);
export const SEED_FUNNELS: Funnel[] = BUILT_SEED.map((x) => x.funnel);

export const DEMO_PRODUCT: Product = SEED_PRODUCTS[0];
export const DEMO_FUNNEL: Funnel = SEED_FUNNELS[0];

export function createFunnelFromProduct(product: Product): Funnel {
  const base = createBlankFunnel();
  const cleanSlug = slugify(product.slug || product.name);
  const now = new Date().toISOString();
  return {
    ...base,
    id: product.funnelId || generateId('funnel'),
    name: product.name,
    slug: cleanSlug,
    status: product.nawrisSku.trim() ? 'active' : 'draft',
    productName: product.name,
    headline: `${product.name} — عرض خاص لفترة محدودة`,
    subheadline: 'جودة عالية مضمونة • توصيل مجاني لباب منزلك والدفع عند الاستلام',
    productPhotos: [...product.photos],
    landingImages: product.landingImages ? [...product.landingImages] : [],
    videoUrl: product.videoUrl,
    mediaMode: product.mediaMode || DEFAULT_MEDIA_MODE,
    price: Number(product.bundles?.price1 ?? product.price) || 0,
    oldPrice: Number(product.oldPrice) || 0,
    bundles: product.bundles
      ? {
          enabled: product.bundles.enabled ?? true,
          price1: Number(product.bundles.price1 ?? product.price) || 0,
          price3: Number(product.bundles.price3) || Math.round((Number(product.price) || 0) * 3 * 0.77),
          price4: Number(product.bundles.price4) || Math.round((Number(product.price) || 0) * 4 * 0.76),
        }
      : {
          enabled: true,
          price1: Number(product.price) || 0,
          price3: Math.round((Number(product.price) || 0) * 3 * 0.77),
          price4: Math.round((Number(product.price) || 0) * 4 * 0.76),
        },
    currency: product.currency || DEFAULT_CURRENCY,
    primaryColor: product.primaryColor || DEFAULT_PRIMARY_COLOR,
    secondaryColor: product.secondaryColor || DEFAULT_SECONDARY_COLOR,
    backgroundColor: product.backgroundColor || DEFAULT_BACKGROUND_COLOR,
    nawrisSku: product.nawrisSku.trim(),
    nawrisClientCode: 'AURALY-01',
    productId: product.id,
    productCost: Number(product.productCost) || 0,
    deliveryCost: Number(product.deliveryCost) || 0,
    stock: Number(product.stock) || 0,
    deliveryText: 'التوصيل مجاني لجميع مدن ليبيا خلال 24-48 ساعة • الدفع عند الاستلام',
    metaPixelId: DEFAULT_PIXEL_ID,
    whatsappNumber: DEFAULT_WHATSAPP,
    createdAt: product.createdAt || now,
    updatedAt: now,
  };
}

export function createBlankFunnel(): Funnel {
  const now = new Date().toISOString();
  return {
    id: generateId('funnel'),
    name: '',
    slug: '',
    status: 'active',
    productName: '',
    headline: 'عرض خاص لفترة محدودة — اطلب الآن قبل نفاد الكمية',
    subheadline: 'جودة عالية وتجربة مضمونة مع توصيل مجاني سريع والدفع عند الاستلام',
    productPhotos: [],
    landingImages: [],
    videoUrl: '',
    mediaMode: DEFAULT_MEDIA_MODE,
    sectionOrder: [...DEFAULT_SECTION_ORDER],
    price: 189,
    oldPrice: 225,
    bundles: {
      enabled: true,
      price1: 189,
      price3: 437,
      price4: 575,
    },
    currency: DEFAULT_CURRENCY,
    orderBump: {
      enabled: true,
      title: 'عرض إضافي حصري 🔥',
      text: 'أضف قطعة ثانية بتخفيض خاص مع طلبك الآن',
      price: 101,
      checkedByDefault: false,
    },
    formFields: { ...DEFAULT_FORM_FIELDS },
    metaPixelId: DEFAULT_PIXEL_ID,
    sheetUrl: '',
    whatsappNumber: DEFAULT_WHATSAPP,
    deliveryText: 'التوصيل مجاني لجميع مدن ليبيا خلال 24-48 ساعة • الدفع عند الاستلام',
    primaryColor: DEFAULT_PRIMARY_COLOR,
    secondaryColor: DEFAULT_SECONDARY_COLOR,
    backgroundColor: DEFAULT_BACKGROUND_COLOR,
    benefits: [...SKINCARE_BENEFITS],
    reviews: [...SKINCARE_REVIEWS],
    faqs: [...DEFAULT_FAQS],
    thankYouTitle: 'شكرا طلبك تم',
    thankYouSubtitle: 'تم تسجيل طلبك بنجاح وسيتصل بك فريقنا قريباً لتأكيد الشحن.',
    nawrisSku: '',
    nawrisClientCode: 'AURALY-01',
    productCost: 0,
    deliveryCost: 20,
    stock: 20,
    createdAt: now,
    updatedAt: now,
  };
}

export const GOOGLE_APPS_SCRIPT_TEMPLATE = `function doPost(e) {
  try {
    var raw = e.postData && e.postData.contents ? e.postData.contents : (e.parameter && e.parameter.payload ? e.parameter.payload : "{}");
    var data = JSON.parse(raw);
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName("Orders") || ss.insertSheet("Orders");
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(["Order ID", "Date", "Funnel", "Slug", "Product", "SKU", "Customer", "Phone", "City", "Qty", "Total", "Currency", "Status"]);
    }
    sheet.appendRow([
      data.orderId || "",
      data.createdAt || new Date().toISOString(),
      data.funnelName || "",
      data.funnelSlug || "",
      data.productName || "",
      data.nawrisSku || "",
      data.customerName || "",
      data.phone || "",
      data.city || "",
      data.quantity || 1,
      data.total || 0,
      data.currency || "",
      data.status || "new"
    ]);
    return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err) })).setMimeType(ContentService.MimeType.JSON);
  }
}`;

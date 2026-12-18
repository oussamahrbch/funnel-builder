import type { Funnel, FunnelSectionId, MediaMode, Product } from '../types/funnel';
import { generateId, slugify } from '../utils/format';

export const DEFAULT_PRIMARY_COLOR = '#5C3317';
export const DEFAULT_SECONDARY_COLOR = '#C9A227';
export const DEFAULT_BACKGROUND_COLOR = '#FFF6E8';
export const DEFAULT_MEDIA_MODE: MediaMode = 'video_and_images';
export const DEFAULT_SECTION_ORDER: FunnelSectionId[] = [
  'media',
  'form',
  'benefits',
  'reviews',
  'faq',
  'related',
];

export const FALLBACK_PRODUCT_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" fill="none">
      <rect width="800" height="600" fill="#f1f5f9"/>
      <circle cx="400" cy="270" r="110" fill="#ccfbf1"/>
      <path d="M350 265h100l-18 85h-64l-18-85z" fill="#0f766e"/>
      <rect x="378" y="210" width="44" height="55" rx="8" fill="#14b8a6"/>
      <text x="400" y="435" text-anchor="middle" font-family="sans-serif" font-size="26" font-weight="bold" fill="#0f172a">صورة المنتج</text>
    </svg>`
  );

export const DEMO_FUNNEL: Funnel = {
  id: 'demo-argan-royal',
  name: 'فانيل سيروم الأرغان الملكي',
  slug: 'argan-royal-serum',
  status: 'active',
  productName: 'سيروم الأرغان الملكي النقي 100%',
  headline: 'استعيدي إشراقة بشرتك الطبيعية في 7 أيام فقط',
  subheadline:
    'تركيبة مغربية طبيعية فائقة الترطيب لشد البشرة وتوحيد اللون وتقليل الخطوط الدقيقة من الأسبوع الأول',
  productPhotos: [
    'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=900&q=80',
  ],
  videoUrl: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
  mediaMode: DEFAULT_MEDIA_MODE,
  sectionOrder: [...DEFAULT_SECTION_ORDER],
  price: 199,
  oldPrice: 349,
  bundles: {
    enabled: true,
    price1: 199,
    price3: 499,
    price4: 620,
  },
  currency: 'درهم',
  orderBump: {
    enabled: true,
    title: 'عرض خاص لمرة واحدة فقط 🔥',
    text: 'أضف صابون النيلة الزرقاء الطبيعي لتفتيح مضاعف بخصم 60%',
    price: 49,
    checkedByDefault: true,
  },
  formFields: {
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
      placeholder: '06XXXXXXXX',
    },
    ville: {
      enabled: true,
      required: true,
      label: 'المدينة (Ville)',
      placeholder: 'مثال: الدار البيضاء، الرباط، مراكش...',
    },
    quantite: {
      enabled: true,
      required: true,
      label: 'الكمية (Quantité)',
      placeholder: '1',
    },
  },
  metaPixelId: '',
  sheetUrl: '',
  whatsappNumber: '212600000000',
  deliveryText: 'التوصيل مجاني لجميع المدن خلال 24-48 ساعة • الدفع عند الاستلام',
  primaryColor: DEFAULT_PRIMARY_COLOR,
  secondaryColor: DEFAULT_SECONDARY_COLOR,
  backgroundColor: DEFAULT_BACKGROUND_COLOR,
  benefits: [
    {
      id: 'ben-1',
      icon: 'sparkles',
      title: 'ترطيب وإشراقة فورية',
      description: 'يمتصه الجلد بسرعة دون ترك أثر دهني ليمنح بشرتك نعومة ولمعاناً صحياً طوال اليوم.',
    },
    {
      id: 'ben-2',
      icon: 'shield',
      title: 'مكونات طبيعية 100%',
      description: 'غني بفيتامين E وزيت الأرغان البكر المعصور على البارد وخالٍ من البارابين والعطور القاسية.',
    },
    {
      id: 'ben-3',
      icon: 'truck',
      title: 'الدفع عند الاستلام',
      description: 'اطلبي الآن بكل ثقة، شحن سريع لباب منزلك مع معاينة الطلب قبل الدفع.',
    },
  ],
  reviews: [
    {
      id: 'rev-1',
      name: 'سلمى بنعلي',
      city: 'الدار البيضاء',
      rating: 5,
      comment: 'والله النتيجة بانت من الأسبوع الأول! بشرتي ولات رطبة وبقع التعب نقصات بزاف.',
      verified: true,
    },
    {
      id: 'rev-2',
      name: 'مريم العمراني',
      city: 'الرباط',
      rating: 5,
      comment: 'أخذت السيروم مع صابون النيلة، التوصيل وصل في نفس اليوم تقريباً والرائحة طبيعية جداً.',
      verified: true,
    },
    {
      id: 'rev-3',
      name: 'نادية التازي',
      city: 'مراكش',
      rating: 5,
      comment: 'ثاني مرة كنطلبو لي وللأخت ديالي، خفيف على الوجه وما كيسدش المسام.',
      verified: true,
    },
    {
      id: 'rev-4',
      name: 'خديجة الإدريسي',
      city: 'طنجة',
      rating: 5,
      comment: 'تعامل راقي وتغليف ممتاز، دفعت فقط ملي استلمت المنتج عند الباب.',
      verified: true,
    },
    {
      id: 'rev-5',
      name: 'فاطمة الزهراء',
      city: 'فاس',
      rating: 4,
      comment: 'جودة عالية مقارنة بالسعر، أنصح به لأي وحدة كتعاني من جفاف البشرة.',
      verified: true,
    },
    {
      id: 'rev-6',
      name: 'هدى السملالي',
      city: 'أكادير',
      rating: 5,
      comment: 'ممتاز جداً قبل المكياج وكمرطب ليلي، يستحق 5 نجوم بكل صراحة.',
      verified: true,
    },
  ],
  faqs: [
    {
      id: 'faq-1',
      question: 'متى تصلني الطلبية وكيف يتم الدفع؟',
      answer: 'يتم توصيل الطلبية مجاناً خلال 24 إلى 48 ساعة حسب مدينتك، والدفع يكون نقداً عند الاستلام.',
    },
    {
      id: 'faq-2',
      question: 'هل يناسب جميع أنواع البشرة بما فيها الحساسة؟',
      answer: 'نعم، التركيبة طبيعية 100% وخالية من المواد الكيميائية القاسية ومناسبة للبشرة الجافة والمختلطة والحساسة.',
    },
    {
      id: 'faq-3',
      question: 'ما هي طريقة الاستخدام الصحيحة؟',
      answer: 'ضعي 3 قطرات على بشرة نظيفة صباحاً ومساءً ودلّكي بلطف بحركات دائرية حتى يمتصها الجلد بالكامل.',
    },
    {
      id: 'faq-4',
      question: 'هل يمكنني إرجاع المنتج إذا لم يعجبني؟',
      answer: 'بالتأكيد! نضمن لك حق الفحص عند الاستلام وضمان استرجاع خلال 7 أيام في حال وجود أي مشكل.',
    },
  ],
  thankYouTitle: 'شكرا طلبك تم',
  thankYouSubtitle: 'تم تسجيل طلبك بنجاح، وسيتواصل معك فريق التأكيد خلال ساعات قليلة لتحديد موعد التوصيل.',
  nawrisSku: 'ARGAN-SERUM-01',
  nawrisClientCode: 'AURALY-01',
  productId: 'prod-argan-royal',
  productCost: 65,
  deliveryCost: 20,
  stock: 48,
  createdAt: '2026-12-17T08:00:00.000Z',
  updatedAt: '2026-12-17T08:00:00.000Z',
};

export const DEMO_PRODUCT: Product = {
  id: 'prod-argan-royal',
  name: DEMO_FUNNEL.productName,
  slug: DEMO_FUNNEL.slug,
  photos: [...DEMO_FUNNEL.productPhotos],
  videoUrl: DEMO_FUNNEL.videoUrl,
  mediaMode: DEMO_FUNNEL.mediaMode,
  price: DEMO_FUNNEL.price,
  oldPrice: DEMO_FUNNEL.oldPrice,
  bundles: DEMO_FUNNEL.bundles,
  currency: DEMO_FUNNEL.currency,
  nawrisSku: 'ARGAN-SERUM-01',
  stock: 48,
  productCost: 65,
  deliveryCost: 20,
  profit: DEMO_FUNNEL.price - 65 - 20,
  primaryColor: DEMO_FUNNEL.primaryColor,
  secondaryColor: DEMO_FUNNEL.secondaryColor,
  backgroundColor: DEMO_FUNNEL.backgroundColor,
  funnelId: DEMO_FUNNEL.id,
  funnelSlug: DEMO_FUNNEL.slug,
  createdAt: '2026-12-17T08:00:00.000Z',
  updatedAt: '2026-12-17T08:00:00.000Z',
};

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
    videoUrl: product.videoUrl,
    mediaMode: product.mediaMode || DEFAULT_MEDIA_MODE,
    price: Number(product.bundles?.price1 ?? product.price) || 0,
    oldPrice: Number(product.oldPrice) || 0,
    bundles: product.bundles
      ? {
          enabled: product.bundles.enabled ?? true,
          price1: Number(product.bundles.price1 ?? product.price) || 0,
          price3: Number(product.bundles.price3) || Math.round((Number(product.price) || 0) * 3 * 0.85),
          price4: Number(product.bundles.price4) || Math.round((Number(product.price) || 0) * 4 * 0.8),
        }
      : {
          enabled: true,
          price1: Number(product.price) || 0,
          price3: Math.round((Number(product.price) || 0) * 3 * 0.85),
          price4: Math.round((Number(product.price) || 0) * 4 * 0.8),
        },
    currency: product.currency || 'درهم',
    primaryColor: product.primaryColor || DEFAULT_PRIMARY_COLOR,
    secondaryColor: product.secondaryColor || DEFAULT_SECONDARY_COLOR,
    backgroundColor: product.backgroundColor || DEFAULT_BACKGROUND_COLOR,
    nawrisSku: product.nawrisSku.trim(),
    nawrisClientCode: 'AURALY-01',
    productId: product.id,
    productCost: Number(product.productCost) || 0,
    deliveryCost: Number(product.deliveryCost) || 0,
    stock: Number(product.stock) || 0,
    deliveryText: 'التوصيل مجاني لجميع المدن خلال 24-48 ساعة • الدفع عند الاستلام',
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
    subheadline: 'جودة عالية وتجربة مضمونة مع توصيل سريع والدفع عند الاستلام',
    productPhotos: [],
    videoUrl: '',
    mediaMode: DEFAULT_MEDIA_MODE,
    sectionOrder: [...DEFAULT_SECTION_ORDER],
    price: 199,
    oldPrice: 299,
    bundles: {
      enabled: true,
      price1: 199,
      price3: 499,
      price4: 620,
    },
    currency: 'درهم',
    orderBump: {
      enabled: true,
      title: 'عرض إضافي حصري 🔥',
      text: 'أضف الإكسسوار المكمل بنصف السعر مع طلبك الآن',
      price: 49,
      checkedByDefault: true,
    },
    formFields: {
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
        placeholder: '06XXXXXXXX',
      },
      ville: {
        enabled: true,
        required: true,
        label: 'المدينة (Ville)',
        placeholder: 'أدخل مدينتك',
      },
      quantite: {
        enabled: true,
        required: true,
        label: 'الكمية (Quantité)',
        placeholder: '1',
      },
    },
    metaPixelId: '',
    sheetUrl: '',
    whatsappNumber: '',
    deliveryText: 'التوصيل مجاني لجميع المدن خلال 24-48 ساعة • الدفع عند الاستلام',
    primaryColor: DEFAULT_PRIMARY_COLOR,
    secondaryColor: DEFAULT_SECONDARY_COLOR,
    backgroundColor: DEFAULT_BACKGROUND_COLOR,
    benefits: [
      {
        id: 'b-1',
        icon: 'sparkles',
        title: 'جودة استثنائية ومضمونة',
        description: 'مصنوع بعناية ليدوم طويلاً ويمنحك أفضل النتائج من أول استخدام.',
      },
      {
        id: 'b-2',
        icon: 'zap',
        title: 'سهل الاستخدام وسريع المفعول',
        description: 'تصميم عملي يوفر عليك الوقت والجهد في حياتك اليومية.',
      },
      {
        id: 'b-3',
        icon: 'truck',
        title: 'شحن سريع ودفع عند الاستلام',
        description: 'يصلك المنتج لباب بيتك دون أي رسوم مسبقة أو مخاطر.',
      },
    ],
    reviews: [
      {
        id: 'r-1',
        name: 'أمين العلوي',
        city: 'الدار البيضاء',
        rating: 5,
        comment: 'منتج ممتاز مطابق للوصف والتوصيل كان سريعاً جداً.',
        verified: true,
      },
      {
        id: 'r-2',
        name: 'ياسمين بنجلو',
        city: 'الرباط',
        rating: 5,
        comment: 'جودة رائعة وتعامل احترافي من فريق خدمة العملاء.',
        verified: true,
      },
      {
        id: 'r-3',
        name: 'كريم المنصوري',
        city: 'طنجة',
        rating: 5,
        comment: 'أنصح به بشدة، يستحق كل درهم وتغليف محكم.',
        verified: true,
      },
      {
        id: 'r-4',
        name: 'سارة بوعلام',
        city: 'مراكش',
        rating: 5,
        comment: 'وصلني في أقل من 24 ساعة والدفع عند الاستلام مريح جداً.',
        verified: true,
      },
      {
        id: 'r-5',
        name: 'حمزة الودغيري',
        city: 'فاس',
        rating: 4,
        comment: 'تجربة شراء موفقة جداً وسأعيد الطلب قريباً.',
        verified: true,
      },
      {
        id: 'r-6',
        name: 'إيمان الشاوي',
        city: 'أكادير',
        rating: 5,
        comment: 'أفضل سعر في السوق مع ضمان الجودة، شكراً لكم.',
        verified: true,
      },
    ],
    faqs: [
      {
        id: 'f-1',
        question: 'كم تستغرق مدة التوصيل؟',
        answer: 'يتم التوصيل خلال 24 إلى 48 ساعة في معظم المدن الكبرى.',
      },
      {
        id: 'f-2',
        question: 'هل الدفع عند الاستلام متاح؟',
        answer: 'نعم، تدفع ثمن الطلب نقداً فقط عند استلامه وفحصه.',
      },
      {
        id: 'f-3',
        question: 'هل يوجد ضمان على المنتج؟',
        answer: 'نعم، نوفر ضمان استبدال أو استرجاع في حال وجود أي عيب مصنعي.',
      },
      {
        id: 'f-4',
        question: 'كيف أتواصل مع خدمة العملاء؟',
        answer: 'يمكنك مراسلتنا مباشرة عبر زر الواتساب بعد إرسال الطلب أو من أسفل الصفحة.',
      },
    ],
    thankYouTitle: 'شكرا طلبك تم',
    thankYouSubtitle: 'تم تسجيل طلبك بنجاح وسيتصل بك فريقنا قريباً لتأكيد الشحن.',
    nawrisSku: '',
    nawrisClientCode: 'AURALY-01',
    productCost: 0,
    deliveryCost: 20,
    stock: 50,
    createdAt: now,
    updatedAt: now,
  };
}

export const GOOGLE_APPS_SCRIPT_TEMPLATE = `function doPost(e) {
  try {
    var raw = e.postData && e.postData.contents ? e.postData.contents : (e.parameter && e.parameter.payload ? e.parameter.payload : "{}");
    var data = JSON.parse(raw);
    var ss = SpreadsheetApp.getActiveSpreadsheet();

    if (data.type === "abandoned_cart") {
      var cartSheet = ss.getSheetByName("AbandonedCarts") || ss.insertSheet("AbandonedCarts");
      if (cartSheet.getLastRow() === 0) {
        cartSheet.appendRow(["Session ID", "Date", "Funnel", "Slug", "Customer", "Phone", "City", "Qty", "Order Bump", "Estimated Total", "Currency"]);
      }
      cartSheet.appendRow([
        data.sessionId || "",
        data.updatedAt || new Date().toISOString(),
        data.funnelName || "",
        data.funnelSlug || "",
        data.customerName || "",
        data.phone || "",
        data.city || "",
        data.quantity || 1,
        data.orderBumpIncluded ? "Yes" : "No",
        data.estimatedTotal || 0,
        data.currency || ""
      ]);
      return ContentService.createTextOutput(JSON.stringify({ ok: true, type: "abandoned_cart" })).setMimeType(ContentService.MimeType.JSON);
    }

    var sheet = ss.getSheetByName("Orders") || ss.insertSheet("Orders");
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(["Order ID", "Date", "Funnel", "Slug", "Product", "Customer", "Phone", "City", "Qty", "Order Bump", "Bump Price", "Total", "Currency", "Status", "Source"]);
    }

    // Deduplicate by Order ID
    var ids = sheet.getLastRow() > 1 ? sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues().flat() : [];
    if (data.orderId && ids.indexOf(data.orderId) !== -1) {
      return ContentService.createTextOutput(JSON.stringify({ ok: true, duplicate: true })).setMimeType(ContentService.MimeType.JSON);
    }

    sheet.appendRow([
      data.orderId || "",
      data.createdAt || new Date().toISOString(),
      data.funnelName || "",
      data.funnelSlug || "",
      data.productName || "",
      data.customerName || "",
      data.phone || "",
      data.city || "",
      data.quantity || 1,
      data.orderBumpIncluded ? (data.orderBumpText || "Yes") : "No",
      data.orderBumpPrice || 0,
      data.total || 0,
      data.currency || "",
      data.status || "new",
      data.source || "web"
    ]);

    return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err) })).setMimeType(ContentService.MimeType.JSON);
  }
}`;

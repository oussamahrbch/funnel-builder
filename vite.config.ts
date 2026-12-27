import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function githubPages404Plugin(base: string): Plugin {
  return {
    name: 'github-pages-404',
    closeBundle() {
      const normalized = base.replace(/^\/|\/$/g, '');
      const pathSegmentsToKeep = normalized ? normalized.split('/').length : 0;
      const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
  <head>
    <meta charset="utf-8" />
    <title>Skin Care</title>
    <script type="text/javascript">
      // Single Page Apps for GitHub Pages (MIT License)
      // https://github.com/rafgraph/spa-github-pages
      var pathSegmentsToKeep = ${pathSegmentsToKeep};
      var l = window.location;
      l.replace(
        l.protocol + '//' + l.hostname + (l.port ? ':' + l.port : '') +
        l.pathname.split('/').slice(0, 1 + pathSegmentsToKeep).join('/') + '/?/' +
        l.pathname.slice(1).split('/').slice(pathSegmentsToKeep).join('/').replace(/&/g, '~and~') +
        (l.search ? '&' + l.search.slice(1).replace(/&/g, '~and~') : '') +
        l.hash
      );
    </script>
  </head>
  <body></body>
</html>
`;
      const outDir = path.resolve(process.cwd(), 'dist');
      if (fs.existsSync(outDir)) {
        fs.writeFileSync(path.join(outDir, '404.html'), html, 'utf-8');

        const indexPath = path.join(outDir, 'index.html');
        if (fs.existsSync(indexPath)) {
          const baseIndexHtml = fs.readFileSync(indexPath, 'utf-8');
          const staticRoutes = [
            'funnel/arencia-vita-c',
            'funnel/botox-bee',
            'funnel/cicaplast-cream',
            'funnel/retinal-celimax',
            'funnel/phone-holder-3in1',
            'funnel/cable-4in1',
            'store',
            'privacy',
            'shipping',
            'returns',
            'contact',
          ];

          const arenciaTitle =
            'سيروم ارينسيا فيتامين سي بوستر شوت الأصلي في ليبيا | Arencia Vitamin C Booster Shot — 189 د.ل';
          const arenciaDescription =
            'اطلبي سيروم ارينسيا فيتامين سي بوستر شوت الأصلي في ليبيا (Arencia Vitamin C Booster Shot 30ml) بسعر 189 د.ل فقط مع توصيل مجاني لجميع المدن (طرابلس، بنغازي، مصراتة، الزاوية) والدفع عند الاستلام.';

          const arenciaProductSchema = JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'Product',
            name: 'Arencia Vitamin C Booster Shot 30ml — سيروم ارينسيا فيتامين سي بوستر شوت الأصلي',
            image: [
              'https://skiny.online/products/arencia-vita-c/1.webp',
              'https://skiny.online/products/arencia-vita-c/2.webp',
            ],
            description: arenciaDescription,
            sku: 'arencia50',
            brand: {
              '@type': 'Brand',
              name: 'Arencia',
            },
            offers: {
              '@type': 'Offer',
              url: 'https://skiny.online/funnel/arencia-vita-c/',
              priceCurrency: 'LYD',
              price: '189',
              availability: 'https://schema.org/InStock',
              itemCondition: 'https://schema.org/NewCondition',
              shippingDetails: {
                '@type': 'OfferShippingDetails',
                shippingRate: {
                  '@type': 'MonetaryAmount',
                  value: '0',
                  currency: 'LYD',
                },
                shippingDestination: {
                  '@type': 'DefinedRegion',
                  addressCountry: 'LY',
                },
              },
            },
            aggregateRating: {
              '@type': 'AggregateRating',
              ratingValue: '4.9',
              reviewCount: '128',
            },
          });

          const arenciaFaqSchema = JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: [
              {
                '@type': 'Question',
                name: 'كيف أفرق بين سيروم ارينسيا فيتامين سي الأصلي والمقلد في ليبيا؟',
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: 'المنتج الأصلي يتميز بقوام جل ذهبي مرن، ختم كوري أصلي، وكود تشغيل (Batch Code) واضح على العبوة، كما نوفر حق المعاينة عند الاستلام في ليبيا.',
                },
              },
              {
                '@type': 'Question',
                name: 'ما هي طريقة استخدام Arencia Vitamin C Booster Shot؟',
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: 'تُوضع 2 إلى 3 قطرات على بشرة نظيفة صباحاً أو مساءً قبل المرطب، مع استخدام واقي شمس خلال النهار للحفاظ على إشراقة البشرة.',
                },
              },
              {
                '@type': 'Question',
                name: 'هل التوصيل مجاني لجميع مدن ليبيا؟',
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: 'نعم، التوصيل مجاني بالكامل إلى طرابلس، بنغازي، مصراتة، الزاوية، زليتن، البيضاء، سبها وباقي مدن ليبيا خلال 24 إلى 48 ساعة.',
                },
              },
              {
                '@type': 'Question',
                name: 'كيف يكون الدفع وهل يوجد استبدال؟',
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: 'الدفع نقداً عند الاستلام بعد استلام الطلب. وفي حال وجود أي ملاحظة يمكن التواصل معنا مباشرة عبر واتساب 093-5824129 لخدمة الاستبدال.',
                },
              },
            ],
          });

          const arenciaNoscript = `    <noscript>
      <main dir="rtl" style="font-family: sans-serif; max-width: 720px; margin: 0 auto; padding: 20px; line-height: 1.8;">
        <h1>سيروم ارينسيا فيتامين سي بوستر شوت الأصلي في ليبيا (Arencia Vitamin C Booster Shot 30ml)</h1>
        <p><strong>السعر: 189 د.ل</strong> — توصيل مجاني لجميع مدن ليبيا (طرابلس، بنغازي، مصراتة، الزاوية، زليتن، البيضاء، سبها) والدفع عند الاستلام.</p>
        <h2>كيف تفرقين بين الأصلي والمقلد في ليبيا؟</h2>
        <ul>
          <li>قوام جل ذهبي مرن وخفيف على البشرة</li>
          <li>ختم كوري أصلي وكود تشغيل (Batch Code) واضح على العلبة</li>
          <li>إمكانية معاينة الطلب عند الاستلام</li>
        </ul>
        <h2>المكونات وطريقة الاستعمال</h2>
        <p>تركيبة تجميلية بفيتامين C المستقر 5% والجلوتاثيون والنياسيناميد لمنح إشراقة، ترطيب، وتوحيد مظهر لون البشرة وتقليل مظهر البقع. تُستخدم 2–3 قطرات صباحاً أو مساءً قبل المرطب وواقي الشمس.</p>
        <p>للاستفسار أو الاستبدال عبر واتساب: <a href="https://wa.me/218935824129">093-5824129</a></p>
        <nav>
          <a href="/privacy/">سياسة الخصوصية</a> |
          <a href="/shipping/">الشحن والتوصيل</a> |
          <a href="/returns/">الاستبدال والاسترجاع</a> |
          <a href="/contact/">اتصل بنا</a>
        </nav>
      </main>
    </noscript>`;

          for (const route of staticRoutes) {
            let routeHtml = baseIndexHtml;
            const canonicalUrl = `https://skiny.online/${route}/`;
            const canonicalTag = `    <link rel="canonical" href="${canonicalUrl}" />`;
            if (route === 'funnel/arencia-vita-c') {
              routeHtml = routeHtml
                .replace(/<title>.*?<\/title>/, `<title>${arenciaTitle}</title>`)
                .replace(
                  /<meta name="description" content="[^"]*"\s*\/?>/,
                  `<meta name="description" content="${arenciaDescription}" />`
                )
                .replace(
                  '</head>',
                  `${canonicalTag}\n    <meta property="og:title" content="${arenciaTitle}" />\n    <meta property="og:description" content="${arenciaDescription}" />\n    <meta property="og:url" content="${canonicalUrl}" />\n    <meta property="og:image" content="https://skiny.online/products/arencia-vita-c/1.webp" />\n    <script type="application/ld+json">${arenciaProductSchema}</script>\n    <script type="application/ld+json">${arenciaFaqSchema}</script>\n  </head>`
                )
                .replace('<div id="root"></div>', `<div id="root"></div>\n${arenciaNoscript}`);
            } else {
              routeHtml = routeHtml.replace('</head>', `${canonicalTag}\n  </head>`);
            }
            const routeDir = path.join(outDir, ...route.split('/'));
            fs.mkdirSync(routeDir, { recursive: true });
            fs.writeFileSync(path.join(routeDir, 'index.html'), routeHtml, 'utf-8');
          }
        }
      }
    },
  };
}

export default defineConfig(() => {
  const base = process.env.VITE_BASE_PATH || '/';
  return {
    base,
    plugins: [react(), tailwindcss(), githubPages404Plugin(base)],
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            'vendor-react': ['react', 'react-dom', 'react-router-dom'],
            'vendor-icons': ['lucide-react'],
          },
        },
      },
    },
  };
});

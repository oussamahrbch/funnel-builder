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
          ];

          for (const route of staticRoutes) {
            let routeHtml = baseIndexHtml;
            if (route === 'funnel/arencia-vita-c') {
              routeHtml = routeHtml
                .replace(
                  /<title>.*?<\/title>/,
                  '<title>BOSTER ARENCIA VITA C — Skin Care</title>'
                )
                .replace(
                  '</head>',
                  `    <meta property="og:title" content="BOSTER ARENCIA VITA C — توصيل مجاني" />\n    <meta property="og:description" content="توصيل مجاني لجميع مدن ليبيا والدفع عند الاستلام — 189 د.ل" />\n    <meta property="og:image" content="https://skiny.online/products/arencia-vita-c/1.webp" />\n  </head>`
                );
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

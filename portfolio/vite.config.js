import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { site } from './src/config/site.js';
import { cyberContent } from './src/content/cybersecurity.js';
import { esc } from './src/content/profile.js';

const canonicalOrigin = 'https://gururajseethur.in';

function staticRoutes() {
  return {
    name: 'portfolio-static-routes',
    async writeBundle({ dir }) {
      const index = await readFile(join(dir, 'index.html'), 'utf8');
      const routes = [
        [site.routes.home, 'Creative Production & Cybersecurity', 'The creative production and cybersecurity portfolio of Gururaj Seethur.'],
        [site.routes.cyber, 'Cybersecurity', cyberContent.hero.summary],
        [site.routes.creative, 'Creative Production', 'Selected editing, post-production and creative work by Gururaj Seethur.'],
        [site.routes.archive, 'Work Archive', 'Search Gururaj Seethur’s case studies, creative work, credentials and training.'],
        [site.routes.contact, 'Contact', 'Contact Gururaj Seethur about cybersecurity roles, technical collaborations and creative production.'],
        ...cyberContent.projects.map(({ slug, title, summary }) => [`${site.routes.cyber}/${slug}`, title, summary]),
      ];
      const htmlFor = (title, description) => index
        .replace(/<title>[^<]*<\/title>/, () => `<title>${esc(title)} | ${esc(site.name)}</title>`)
        .replace(/<meta name="description" content="[^"]*">/, () => `<meta name="description" content="${esc(description)}">`);

      await Promise.all(routes.map(async ([path, title, description]) => {
        const pageDir = path === '/' ? dir : join(dir, path.slice(1));
        if (path !== '/') await mkdir(pageDir, { recursive: true });
        let html = htmlFor(title, description);
        if (path !== '/') html = html.replace('<div id="introControls"', '<div hidden id="introControls"');
        await writeFile(join(pageDir, 'index.html'), html
          .replace('</head>', `  <link rel="canonical" href="${canonicalOrigin}${path}">\n</head>`));
      }));

      const notFound = htmlFor('Page unavailable', 'Find the main pages of Gururaj Seethur’s portfolio.')
        .replace(/<script\b[^>]*><\/script>/g, '')
        .replace(/<body>[\s\S]*<\/body>/, `<body class="app-failed">
          <main id="fallback">
            <h1 class="fb-name">Page unavailable</h1>
            <a href="/">Portfolio home</a>
            <a href="/cybersecurity">Cybersecurity</a>
            <a href="/contact">Contact</a>
          </main>
        </body>`);
      await writeFile(join(dir, '404.html'), notFound);
    },
  };
}

// `npm run build`         → dist/          (production site, clean URLs)
// `npm run build:single`  → dist-single/   (one self-contained HTML file for previews)
export default defineConfig(({ command, mode }) => {
  const single = mode === 'single';
  const hasReferenceArt = existsSync(new URL('./src/assets/cyber/hologram.webm', import.meta.url));
  const aliases = [];
  if (command === 'build' || !hasReferenceArt) {
    // Native canvas art is available in every checkout and every release.
    aliases.push({ find: /^.*\/(?:hologram|vortex|logo-smoke)\.(?:webm|mp4)\?url$/, replacement: '/src/assets/cyber/no-video.js' });
    aliases.push({ find: /^.*\/collage-(?:strip|map|grid|noise)\.webp\?url$/, replacement: '/src/assets/cyber/no-video.js' });
  }
  return {
    base: single ? './' : '/',
    plugins: single ? [{
      name: 'offline-preview-icon',
      transformIndexHtml: { order: 'pre', handler: (html) => html.replace(/\s*<link rel="icon"[^>]*>/, '') },
    }, viteSingleFile()] : [staticRoutes()],
    resolve: aliases.length ? { alias: aliases } : {},
    css: { postcss: { plugins: [] } },
    server: { host: true },
    build: {
      outDir: single ? 'dist-single' : 'dist',
      sourcemap: false,
      modulePreload: false,
      assetsInlineLimit: single ? 100_000_000 : 0,
      chunkSizeWarningLimit: 4000,
    },
  };
});

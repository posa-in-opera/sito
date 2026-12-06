// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { readdirSync } from 'node:fs';

// Pagine che non devono finire nella sitemap né su Google.
const ESCLUSE = ['/grazie/', '/404/'];
// Finché non ci sono lavori pubblicati, la pagina Lavori resta fuori dalla sitemap.
const ciSonoLavori = readdirSync('./src/content/lavori').some((f) => f.endsWith('.md'));
if (!ciSonoLavori) ESCLUSE.push('/lavori/');

export default defineConfig({
  site: 'https://posainopera.eu',
  trailingSlash: 'always',
  compressHTML: true,
  build: {
    format: 'directory',
    // Niente CSS in linea: la Content Security Policy accetta solo file del sito.
    inlineStylesheets: 'never',
  },
  vite: {
    build: {
      // Niente script o risorse in linea (stesso motivo).
      assetsInlineLimit: 0,
    },
  },
  integrations: [
    sitemap({
      filter: (page) => !ESCLUSE.some((p) => page.endsWith(p)),
    }),
  ],
});

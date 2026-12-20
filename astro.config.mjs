import { defineConfig } from 'astro/config';
import { SITE_URL } from './src/config.ts';

export default defineConfig({
  site: SITE_URL,
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'never' },
  // Scripturile rămân fișiere separate, ca politica CSP să poată interzice JavaScript inline.
  vite: { build: { assetsInlineLimit: 0 } },
});

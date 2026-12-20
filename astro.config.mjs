import { defineConfig } from 'astro/config';
import { SITE_URL } from './src/config.ts';

export default defineConfig({
  site: SITE_URL,
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'never' },
  // Scripturile rămân fișiere separate, ca politica CSP să poată interzice JavaScript inline.
  vite: {
    build: { assetsInlineLimit: 0 },
    plugins: [{
      // În dev, datele YAML sunt citite o singură dată; la orice schimbare în data/ repornim modulele.
      name: 'reincarca-date',
      configureServer(server) {
        server.watcher.add('data');
        const reincarca = (f) => {
          if (!f.includes('/data/')) return;
          server.moduleGraph.invalidateAll();
          server.ws.send({ type: 'full-reload' });
        };
        server.watcher.on('change', reincarca).on('add', reincarca).on('unlink', reincarca);
      },
    }],
  },
});

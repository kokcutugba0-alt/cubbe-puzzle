import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

const stripChatUploadsFromDistPlugin = () => ({
  name: 'strip-chat-uploads-from-dist',
  apply: 'build' as const,
  closeBundle() {
    const target = path.resolve(__dirname, 'dist', 'assets', 'aistudio');
    if (fs.existsSync(target)) {
      fs.rmSync(target, { recursive: true, force: true });
    }
  },
});

const staticAssetCachePlugin = () => ({
  name: 'static-asset-cache',
  configureServer(server: {
    middlewares: {
      use: (
        fn: (
          req: { url?: string },
          res: { setHeader: (k: string, v: string) => void; removeHeader: (k: string) => void },
          next: () => void
        ) => void
      ) => void;
    };
  }) {
    server.middlewares.use((req, res, next) => {
      const url = (req.url || '').split('?')[0];
      if (url.startsWith('/node_modules/.vite/deps/')) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        res.removeHeader('Pragma');
        res.removeHeader('Expires');
      } else if (url === '/sw.js') {
        res.setHeader('Cache-Control', 'no-cache');
        res.removeHeader('Pragma');
        res.removeHeader('Expires');
      } else if (
        url.startsWith('/assets/') ||
        url.startsWith('/src/assets/') ||
        url.startsWith('/sounds/') ||
        url === '/backup-app.html' ||
        url === '/icon.jpg' ||
        url === '/manifest.json'
      ) {
        res.setHeader('Cache-Control', 'public, max-age=86400');
        res.removeHeader('Pragma');
        res.removeHeader('Expires');
      } else {
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
      }
      next();
    });
  },
});

export default defineConfig(() => {
  return {
    base: './',
    plugins: [staticAssetCachePlugin(), stripChatUploadsFromDistPlugin(), react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});

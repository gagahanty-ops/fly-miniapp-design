import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { writeFileSync } from 'fs';

const BUILD_ID = new Date().toISOString();

function flyBuildMeta() {
  return {
    name: 'fly-build-meta',
    transformIndexHtml(html) {
      return html.replace(
        '<head>',
        `<head>\n    <meta name="fly-build" content="${BUILD_ID}" />`
      );
    },
    closeBundle() {
      writeFileSync('dist/build.json', `${JSON.stringify({ build: BUILD_ID })}\n`);
    },
  };
}

export default defineConfig({
  plugins: [react(), flyBuildMeta()],
  build: {
    target: 'es2015',
    cssTarget: 'safari14',
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('react-router')) return 'router';
          if (id.includes('framer-motion')) return 'motion';
          if (id.includes('recharts') || id.includes('d3-')) return 'charts';
          if (id.includes('lucide-react')) return 'icons';
          if (id.includes('/react/') || id.includes('/react-dom/') || id.includes('/scheduler/')) return 'react';
          return 'vendor';
        },
      },
    },
  },
  html: {
    cspNonce: undefined,
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8001',
        changeOrigin: true,
      },
    },
  },
});

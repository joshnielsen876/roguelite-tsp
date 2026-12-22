import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

const SEARCH = 'Door to Door is a playable single-player roguelite game about the travelling salesman problem. You plan the shortest route to every door on a map, collect products that bend distance, meet characters in visual novel scenes, and survive five acts. It is drawn in bright comic ink at night.';
/** `vite build --mode page` writes one HTML file with the code and fonts inside it, and the art beside it. */
export default defineConfig(({ mode }) => ({
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 900, outDir: mode === 'page' ? 'dist-page' : 'dist', assetsInlineLimit: mode === 'page' ? 1e6 : 4096 },
  plugins: mode === 'page' ? [viteSingleFile(), { name: 'search', transformIndexHtml: (html: string) => html.replace(/<link rel="icon"[^>]*>/, '').replace('</title>', `</title>\n<meta name="claude:search" content="${SEARCH}">`) }] : [],
}));

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// O build vira um index.html que abre por dois cliques, com midia/ e redes/ ao lado.
export default defineConfig({ base: './', plugins: [react(), viteSingleFile()], server: { host: '127.0.0.1', port: 5189, strictPort: true, proxy: Object.fromEntries(['/api', '/arq', '/mini'].map(r => [r, 'http://127.0.0.1:5188'])) } });

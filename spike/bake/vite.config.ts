import { defineConfig } from 'vite';
export default defineConfig({ root: 'web', server: { fs: { allow: ['..'] } }, worker: { format: 'es' } });

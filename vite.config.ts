import { cpSync } from 'node:fs';
import { defineConfig } from 'vite';

// Décodeurs des images de scans dans les PDF (JBIG2, JPEG 2000).
cpSync('node_modules/pdfjs-dist/wasm', 'public/pdf-wasm', { recursive: true });
export default defineConfig({ build: { target: 'chrome111', chunkSizeWarningLimit: 3000 }, worker: { format: 'es' } });

import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { cpSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

// Décodeurs des images de scans dans les PDF (JBIG2, JPEG 2000).
cpSync('node_modules/pdfjs-dist/wasm', 'public/pdf-wasm', { recursive: true });

// Lecture des étiquettes sans réseau. Le modèle est décompressé : Android renomme les fichiers .gz d'une app.
mkdirSync('public/ocr', { recursive: true });
cpSync('node_modules/tesseract.js/dist/worker.min.js', 'public/ocr/worker.min.js');
cpSync('node_modules/tesseract.js-core/tesseract-core-simd-lstm.wasm.js', 'public/ocr/tesseract-core-simd-lstm.wasm.js');
writeFileSync('public/ocr/fra.traineddata', gunzipSync(readFileSync('node_modules/@tesseract.js-data/fra/4.0.0_best_int/fra.traineddata.gz')));

/** Écrit la liste des fichiers à garder hors ligne. Son empreinte change dès qu'un fichier change. */
const horsLigne = (): Plugin => ({
  name: 'hors-ligne', apply: 'build',
  closeBundle() {
    const l = (readdirSync('dist', { recursive: true, withFileTypes: true })).filter((f) => f.isFile() && f.name !== 'sw.js')
      .map((f) => `${f.parentPath}/${f.name}`.replaceAll('\\', '/').replace(/^.*?dist\//, '')).sort();
    const h = createHash('sha256');
    for (const f of l) h.update(f).update(readFileSync(`dist/${f}`));
    const modele = readFileSync('src/sw.js', 'utf8'), ligne = "const FICHIERS = [], VERSION = '';";
    if (!modele.includes(ligne)) throw new Error('src/sw.js : la ligne à remplir a changé.');
    writeFileSync('dist/sw.js', modele.replace(ligne, `const FICHIERS = ${JSON.stringify(l.map((f) => (f === 'index.html' ? './' : f)))}, VERSION = '${h.digest('hex').slice(0, 12)}';`));
  },
});
// Chemins relatifs : la version web vit dans un sous-dossier de github.io.
const version = (JSON.parse(readFileSync('package.json', 'utf8')) as { version: string }).version.replace(/\.0$/, '');
export default defineConfig({ base: './', define: { __VERSION__: JSON.stringify(version) }, plugins: [horsLigne()], build: { target: ['chrome111', 'safari16.4'], chunkSizeWarningLimit: 3000 }, worker: { format: 'es' } });

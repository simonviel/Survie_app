// node images.cjs <cases.html> <dossier de sortie> : une image webp par case (Playwright et Python avec Pillow).
const { execFileSync } = require('child_process');
const [, , page, sortie] = process.argv;
const WEBP = 'import sys;from PIL import Image;Image.open(sys.stdin.buffer).convert("RGB").save(sys.argv[1],quality=82,method=6)';
(async () => {
  const b = await require('playwright').chromium.launch(), p = await b.newPage({ viewport: { width: 1080, height: 800 } });
  await p.goto('file://' + page);
  await p.evaluate(() => document.fonts.ready);
  for (const e of await p.$$('body > div')) execFileSync('python3', ['-I', '-c', WEBP, `${sortie}/${await e.getAttribute('id')}.webp`], { input: await e.screenshot() });
  await b.close();
})();

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const output = join(root, 'dist');
const legacyFiles = [
  'CNAME', '.nojekyll', '404.html', 'portal.html', 'aeth_reader.html',
  'aeth_studio.html', 'ice-plant-aoi.html', 'sovereign-vault.html',
  'wave-pool-lab.html', 'geomagenics.html', 'living-library-3d.html',
  'fluid-motion-future-3d.html', 'super-puff-avatar.html', 'constellation.html',
  'science-mountain.html', 'super-puff-stage.html', 'holo-cinema.html',
  'infinity-flow.html', 'flowtouch-14-zone.html', 'webgl.html', 'aetheria.html',
  'gallery.html', 'xmas-packs.html', 'manu-live.html', 'manu-poster.html',
  'd9-claim.html', 'wwdws-radio.html', 'deniro9.html', 'thank-you.html',
  'hub.html', 'stratamesh-snapshot.json', 'ledger-snapshot.json',
  'constellation-public.json', 'youtube-holo-assets.json',
  'adachi-january-videos.json', 'sovereign-integrity-manifest.json',
  'sovereign-masters.json', 'manifest.json', 'sanctuary-bg.png',
  'favicon.ico', 'favicon-32x32.png', 'apple-touch-icon.png',
];
const legacyDirectories = [
  'assets', 'books', 'modules', 'js', 'audio', 'gallery', 'hub', 'videos', 'core-9',
  'studio-ai-&-fluid-motion',
];

mkdirSync(output, { recursive: true });
let copied = 0;
for (const name of legacyFiles) {
  const source = join(root, name);
  if (!existsSync(source)) continue;
  cpSync(source, join(output, name), { force: false });
  copied += 1;
}
for (const name of legacyDirectories) {
  const source = join(root, name);
  if (!existsSync(source)) continue;
  cpSync(source, join(output, name), { recursive: true, force: false });
  copied += 1;
}
writeFileSync(join(output, '.nojekyll'), '');
console.log(`Legacy storefront merge: ${copied} existing entries preserved.`);

// Genera icone e immagine di anteprima social in public/.
// Uso: node scripts/genera-immagini.mjs  (va rilanciato solo se cambiano logo o foto)
import sharp from 'sharp';
import { writeFileSync } from 'node:fs';

const marchio = (fondo = '#16181A', linea = '#C2410C') => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 72" width="72" height="72">
  <rect width="72" height="72" fill="${fondo}"/>
  <path d="M14 58h11V47h11V36h11V25h11V14" fill="none" stroke="${linea}" stroke-width="6" stroke-linecap="square"/>
</svg>`;

writeFileSync('public/favicon.svg', marchio().trim() + '\n');

const png = (svg, size, file) => sharp(Buffer.from(svg), { density: 600 }).resize(size, size).png().toFile(file);
await png(marchio(), 32, 'public/favicon-32.png');
await png(marchio(), 180, 'public/apple-touch-icon.png');
await png(marchio(), 192, 'public/icon-192.png');
await png(marchio(), 512, 'public/icon-512.png');
await png(marchio(), 512, 'public/logo-posa-in-opera.png');

// Immagine per la condivisione (1200x630): foto a sinistra, testo a destra.
const W = 1200, H = 630, FOTO = 520;
const foto = await sharp('src/assets/home/scala-sbalzo-vetro.jpg')
  .resize(FOTO, H, { fit: 'cover', position: 'centre' })
  .toBuffer();

const testo = `
<svg xmlns="http://www.w3.org/2000/svg" width="${W - FOTO}" height="${H}">
  <rect width="100%" height="100%" fill="#16181A"/>
  <g transform="translate(64 64)">
    <rect width="64" height="64" fill="#C2410C"/>
    <path d="M12.4 51.6h9.8v-9.8h9.8v-9.8h9.8v-9.8h9.8v-9.8" fill="none" stroke="#FFFFFF" stroke-width="5.3" stroke-linecap="square"/>
  </g>
  <text x="148" y="108" font-family="Archivo SemiBold" font-weight="800" font-size="34" fill="#F4F3EF" letter-spacing="-0.5">POSA IN OPERA</text>
  <text x="64" y="300" font-family="Archivo SemiBold" font-weight="800" font-size="76" fill="#F4F3EF" letter-spacing="-2">MONTIAMO</text>
  <text x="64" y="378" font-family="Archivo SemiBold" font-weight="800" font-size="76" fill="#F4F3EF" letter-spacing="-2">SCALE.</text>
  <text x="64" y="456" font-family="Archivo SemiBold" font-weight="800" font-size="76" fill="#F59E5B" letter-spacing="-2">DI OGNI TIPO.</text>
  <text x="64" y="560" font-family="JetBrains Mono" font-weight="500" font-size="22" fill="#C9C7C0" letter-spacing="1">MILANO · LOMBARDIA · ITALIA</text>
</svg>`;

await sharp({ create: { width: W, height: H, channels: 3, background: '#16181A' } })
  .composite([
    { input: foto, left: 0, top: 0 },
    { input: Buffer.from(testo), left: FOTO, top: 0 },
  ])
  .jpeg({ quality: 82, mozjpeg: true })
  .toFile('public/og-posa-in-opera.jpg');

console.log('Immagini generate in public/');

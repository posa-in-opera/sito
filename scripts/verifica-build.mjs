// Controlli automatici sul sito generato (cartella dist/).
// Uso: npm run build && npm run check
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const DIST = 'dist';
const errori = [];
const avvisi = [];

const tutti = (dir) => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? tutti(p) : [p];
});
const pagine = tutti(DIST).filter((f) => f.endsWith('.html'));

const esiste = (href) => {
  const percorso = decodeURI(href.split('#')[0].split('?')[0]);
  if (!percorso || percorso === '/') return existsSync(join(DIST, 'index.html'));
  const p = join(DIST, percorso);
  return existsSync(p) && statSync(p).isFile() ? true : existsSync(join(p, 'index.html'));
};

for (const file of pagine) {
  const html = readFileSync(file, 'utf8');
  const nome = file.replace(DIST, '') || '/';

  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
    const attr = m[1];
    if (/type="application\/ld\+json"/.test(attr)) {
      try { JSON.parse(m[2]); } catch { errori.push(`${nome}: JSON-LD non valido`); }
      continue;
    }
    if (!/\bsrc=/.test(attr)) errori.push(`${nome}: script in linea (bloccato dalla CSP)`);
  }
  if (/<style[\s>]/.test(html)) errori.push(`${nome}: <style> in linea (bloccato dalla CSP)`);
  if (/\sstyle="/.test(html)) errori.push(`${nome}: attributo style in linea (bloccato dalla CSP)`);
  if (/\son[a-z]+="/i.test(html)) errori.push(`${nome}: gestore di evento in linea (bloccato dalla CSP)`);

  const titolo = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '';
  if (!titolo) errori.push(`${nome}: manca <title>`);
  else if (titolo.length > 70) avvisi.push(`${nome}: titolo lungo (${titolo.length} caratteri)`);

  const descr = html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '';
  if (!descr) errori.push(`${nome}: manca meta description`);
  else if (descr.length > 175) avvisi.push(`${nome}: description lunga (${descr.length} caratteri)`);

  if (!nome.includes('404') && !/<link rel="canonical"/.test(html)) errori.push(`${nome}: manca canonical`);

  const h1 = (html.match(/<h1[\s>]/g) || []).length;
  if (h1 !== 1) errori.push(`${nome}: ${h1} titoli h1 (deve essercene uno)`);

  for (const m of html.matchAll(/<img\b[^>]*>/g)) {
    if (!/\salt=/.test(m[0])) errori.push(`${nome}: immagine senza alt`);
  }

  for (const m of html.matchAll(/href="(\/[^"]*)"/g)) {
    if (!esiste(m[1])) errori.push(`${nome}: link interno rotto ${m[1]}`);
  }
  for (const m of html.matchAll(/target="_blank"(?![^>]*rel="[^"]*noopener)/g)) {
    errori.push(`${nome}: target="_blank" senza rel="noopener"`);
  }
}

for (const f of ['robots.txt', 'llms.txt', 'sitemap-index.xml', '.well-known/security.txt', 'favicon.svg', 'og-posa-in-opera.jpg']) {
  if (!existsSync(join(DIST, f))) errori.push(`manca ${f}`);
}

console.log(`Pagine controllate: ${pagine.length}`);
avvisi.forEach((a) => console.log('AVVISO  ' + a));
errori.forEach((e) => console.log('ERRORE  ' + e));
if (errori.length) process.exit(1);
console.log('Tutto in ordine.');

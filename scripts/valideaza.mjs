// Validează toate fișierele din data/ după schemele din schema/ și verifică legăturile dintre ele.
// Rulează: npm run valideaza
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, basename } from 'node:path';
import { parse } from 'yaml';
import Ajv from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';

const ajv = new Ajv({ allErrors: true, strict: true });
addFormats(ajv);
const scheme = Object.fromEntries(['firma', 'bresa', 'amenda'].map((n) => [n, ajv.compile(JSON.parse(readFileSync(`schema/${n}.schema.json`, 'utf8')))]));

const erori = [];
const azi = new Date().toISOString().slice(0, 10);
const citeste = (dir) => readdirSync(dir).filter((f) => f.endsWith('.yaml')).map((f) => {
  const fisier = join(dir, f);
  // YAML transformă datele în Date; le păstrăm ca text
  return { fisier, id: basename(f, '.yaml'), d: parse(readFileSync(fisier, 'utf8'), { schema: 'core' }) };
});
const verifica = (tip, { fisier, d }) => { if (!scheme[tip](d)) for (const e of scheme[tip].errors) erori.push(`${fisier}: ${e.instancePath || '/'} ${e.message}`); };

const firme = citeste('data/firme');
const brese = citeste('data/brese');
const amenzi = citeste('data/amenzi');
const idFirme = new Set(firme.map((f) => f.d.id));
const idBrese = new Set(brese.map((b) => b.id));

for (const f of firme) {
  verifica('firma', f);
  if (f.d.id !== f.id) erori.push(`${f.fisier}: id-ul trebuie să fie identic cu numele fișierului`);
  if (f.d.logo && !existsSync(`public/logos/${f.d.logo}`)) erori.push(`${f.fisier}: logo lipsă în public/logos/${f.d.logo}`);
}
for (const b of brese) {
  verifica('bresa', b);
  if (b.id !== `${b.d.firma}-${b.d.data}`) erori.push(`${b.fisier}: numele fișierului trebuie să fie {firma}-{data}.yaml`);
  if (!idFirme.has(b.d.firma)) erori.push(`${b.fisier}: firma „${b.d.firma}” nu există în data/firme`);
  if (b.d.furnizor && !idFirme.has(b.d.furnizor)) erori.push(`${b.fisier}: furnizorul „${b.d.furnizor}” nu există`);
  for (const c of ['data', 'incident', 'detectare', 'revizuit']) if (b.d[c] && b.d[c] > azi) erori.push(`${b.fisier}: ${c} este în viitor`);
  if (b.d.incident && b.d.incident > b.d.data) erori.push(`${b.fisier}: incidentul nu poate fi după anunț`);
  if (b.d.detectare && b.d.incident && b.d.detectare < b.d.incident) erori.push(`${b.fisier}: detectarea nu poate fi înaintea incidentului`);
  if (b.d.ransomware && !b.d.surse.some((s) => s.tip === 'ransomware-live') && !b.d.ransomware.confirmat) erori.push(`${b.fisier}: revendicarea ransomware neconfirmată trebuie să citeze ransomware.live`);
  for (const s of b.d.surse ?? []) if (!s.url && s.tip !== 'email-clienti') erori.push(`${b.fisier}: sursa „${s.titlu}” nu are url`);
  const text = JSON.stringify(b.d);
  if (text.includes('—')) erori.push(`${b.fisier}: fără linie lungă (—) în texte`);
}
for (const a of amenzi) {
  verifica('amenda', a);
  if (!idFirme.has(a.d.firma)) erori.push(`${a.fisier}: firma „${a.d.firma}” nu există`);
  if (a.d.componente_lei && Math.abs(a.d.componente_lei.reduce((x, y) => x + y, 0) - a.d.suma_lei) > 0.005) erori.push(`${a.fisier}: componente_lei nu se adună la suma_lei`);
  if (a.d.bresa && !idBrese.has(a.d.bresa)) erori.push(`${a.fisier}: breșa „${a.d.bresa}” nu există`);
}
// Siglele SVG nu au voie să conțină cod activ
for (const f of readdirSync('public/logos').filter((x) => x.endsWith('.svg'))) {
  const svg = readFileSync(`public/logos/${f}`, 'utf8');
  if (/<script|\son[a-z]+\s*=|javascript:|<foreignObject|<iframe|<use[^>]+href="https?:/i.test(svg)) erori.push(`public/logos/${f}: SVG cu conținut activ`);
}
const folosite = new Set([...brese.map((b) => b.d.firma), ...brese.map((b) => b.d.furnizor), ...amenzi.map((a) => a.d.firma)]);
for (const f of firme) if (!folosite.has(f.d.id)) erori.push(`${f.fisier}: firmă fără nicio breșă sau amendă`);

if (erori.length) { console.error(`✗ ${erori.length} erori:\n` + erori.join('\n')); process.exit(1); }
console.log(`✓ Date valide: ${firme.length} firme, ${brese.length} breșe, ${amenzi.length} amenzi`);

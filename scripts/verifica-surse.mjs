// Descarcă fiecare comunicat ANSPDCP din data/amenzi și verifică dacă textul oficial conține
// numele firmei și suma amenzii. Rulează: npm run verifica-surse  (are nevoie de internet)
import { readFileSync, readdirSync } from 'node:fs';
import { parse } from 'yaml';

const fara = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const text = (html) => fara(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&([aiAI])circ;/g, (_, c) => c === 'a' || c === 'A' ? 'â' : 'î').replace(/&[a-z]+;/gi, ' ').replace(/\s+/g, ' '));
// Toate numerele din text, indiferent de formatare: 25.226,50 / 25 226.50 / 4,901 / 9.890 ,8
const numere = (t) => [...t.matchAll(/\d[\d.,\s]*\d|\d/g)].map((m) => {
  let s = m[0].replace(/\s+/g, '');
  const ultim = Math.max(s.lastIndexOf(','), s.lastIndexOf('.'));
  if (ultim >= 0 && s.length - ultim - 1 !== 3) s = s.slice(0, ultim).replace(/[.,]/g, '') + '.' + s.slice(ultim + 1);
  else s = s.replace(/[.,]/g, '');
  return Number(s);
});
const contine = (t, n) => numere(t).some((x) => Math.abs(x - n) < 0.005);
const CUVINTE_GOALE = new Set(['sc', 's.c.', 'sa', 's.a.', 'srl', 's.r.l.', 'societatea', 'compania', 'nationala', 'partidul', 'asociatia', 'centrul', 'banca']);
const cheieNume = (nume) => fara(nume).replace(/[„”"]/g, '').split(/[\s,()]+/).filter((c) => c.length > 2 && !CUVINTE_GOALE.has(c)).slice(0, 2);

const firme = Object.fromEntries(readdirSync('data/firme').map((f) => { const d = parse(readFileSync(`data/firme/${f}`, 'utf8')); return [d.id, d]; }));
const amenzi = readdirSync('data/amenzi').map((f) => ({ f, ...parse(readFileSync(`data/amenzi/${f}`, 'utf8'), { schema: 'core' }) })).filter((a) => a.autoritate === 'ANSPDCP');
const cache = new Map();
let ok = 0; const probleme = [];
for (const a of amenzi) {
  let t = cache.get(a.url);
  if (!t) {
    try { const r = await fetch(a.url, { headers: { 'User-Agent': 'brese.ro verificare surse' } }); t = text(await r.text()); }
    catch (e) { probleme.push(`${a.f}: nu s-a putut descărca (${e.message})`); continue; }
    cache.set(a.url, t); await new Promise((r) => setTimeout(r, 400));
  }
  const firma = firme[a.firma];
  const cuvinte = cheieNume(firma.nume);
  const areNume = cuvinte.every((c) => t.includes(c));
  const areSuma = a.componente_lei ? a.componente_lei.every((c) => contine(t, c)) : contine(t, a.suma_lei);
  const [an, l, z] = a.data.split('-');
  const areData = [`${z}.${l}.${an}`, `${z}_${l}_${an}`, `${z}/${l}/${an}`].some((d) => t.includes(d));
  if (areNume && areSuma) ok++;
  else probleme.push(`${a.f}: ${[!areNume && `numele (${cuvinte.join(' ')}) lipsește`, !areSuma && `suma ${a.suma_lei} lipsește`, !areData && 'data nu apare'].filter(Boolean).join('; ')}`);
}
console.log(`✓ ${ok} din ${amenzi.length} comunicate confirmă numele firmei și suma`);
if (probleme.length) { console.log(`\nDe verificat manual (${probleme.length}):\n` + probleme.join('\n')); process.exitCode = 1; }

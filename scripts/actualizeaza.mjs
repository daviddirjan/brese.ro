// Actualizarea zilnică: caută comunicate ANSPDCP noi și revendicări ransomware noi pentru România
// și le adaugă în data/ ca fișe marcate `automat: true` (în curs de verificare).
//
//   node scripts/actualizeaza.mjs                 adaugă ce e nou
//   node scripts/actualizeaza.mjs --initializeaza marchează tot ce e listat acum ca parcurs, fără să adauge nimic
//   node scripts/actualizeaza.mjs --proba         arată ce ar adăuga, fără să scrie
//   node scripts/actualizeaza.mjs --proba --iesire DIR   scrie fișele de probă în DIR, nu în data/
//   node scripts/actualizeaza.mjs --sursa anspdcp|ransomware   doar una dintre surse
//   node scripts/actualizeaza.mjs --proba --iesire DIR --doar URL...   citește doar comunicatele date (pentru teste)
//
// Ce a fost deja văzut stă în data/parcurse.yaml. Ce nu poate fi citit sigur ajunge acolo la `de_verificat`
// și nu se publică. Nu descarcă și nu salvează niciodată date scurse: de pe ransomware.live citește doar lista publică.
import { readFileSync, readdirSync, writeFileSync, existsSync, appendFileSync, mkdirSync } from 'node:fs';
import { parse, stringify } from 'yaml';

const PROBA = process.argv.includes('--proba');
const INIT = process.argv.includes('--initializeaza');
const DOAR = process.argv.includes('--doar') ? process.argv.slice(process.argv.indexOf('--doar') + 1).filter((a) => a.startsWith('http')) : null;
const SURSA = process.argv.includes('--sursa') ? process.argv[process.argv.indexOf('--sursa') + 1] : null;
const IESIRE = process.argv.includes('--iesire') ? process.argv[process.argv.indexOf('--iesire') + 1] : null;
const AZI = new Date().toISOString().slice(0, 10);
const UA = { 'User-Agent': 'brese.ro actualizare zilnica (registru public de brese)' };
const ANSPDCP = 'https://www.dataprotection.ro/';
const LISTA_ANSPDCP = `${ANSPDCP}?page=Sanctiuni_RGPD&lang=ro`;
const LISTA_RL = 'https://www.ransomware.live/country/RO';
const FISIER_PARCURSE = 'data/parcurse.yaml';

const pauza = (ms) => new Promise((r) => setTimeout(r, ms));
const descarca = async (url) => {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(30000) });
      if (r.ok) return await r.text();
      if (r.status < 500) throw new Error(`HTTP ${r.status}`);
    } catch (e) { if (i === 2) throw e; }
    await pauza(3000 * (i + 1));
  }
  throw new Error('fără răspuns');
};
const fara = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const entitati = (s) => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&([aiAI])circ;/g, (_, c) => ({ a: 'â', A: 'Â', i: 'î', I: 'Î' })[c])
  .replace(/&([aA])breve;/g, (_, c) => (c === 'a' ? 'ă' : 'Ă')).replace(/&raquo;|&laquo;/g, '"').replace(/&[a-z]+;/gi, ' ');
const text = (html) => entitati(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const slug = (s) => fara(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60).replace(/-$/, '');
const FORME = /\b(s\.?\s?c\.?\s?s\.?|s\.?\s?r\.?\s?l\.?|s\.?\s?a\.?|s\.?\s?c\.?|s\.?\s?n\.?\s?c\.?|ifn|s\.?\s?p\.?\s?r\.?\s?l\.?)(?=\s|$|,)/gi;
const cheie = (nume) => fara(nume).replace(/[„”"'“`().,]/g, ' ').replace(FORME, ' ').replace(/\b(sc|srl|sa|scs|snc)\b/g, ' ').replace(/\s+/g, ' ').trim();
const gazda = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
const curat = (s) => s.replace(/\s*—\s*/g, ', ').replace(/\s+([.,;:)])/g, '$1').replace(/\(\s+/g, '(').trim();
const numar = (s) => {
  let t = s.replace(/\s+/g, '');
  const ultim = Math.max(t.lastIndexOf(','), t.lastIndexOf('.'));
  if (ultim >= 0 && t.length - ultim - 1 !== 3) t = t.slice(0, ultim).replace(/[.,]/g, '') + '.' + t.slice(ultim + 1);
  else t = t.replace(/[.,]/g, '');
  return Number(t);
};

// ——— starea curentă a registrului
const citeste = (dir) => Object.fromEntries(readdirSync(`data/${dir}`).filter((f) => f.endsWith('.yaml')).map((f) => [f.slice(0, -5), parse(readFileSync(`data/${dir}/${f}`, 'utf8'), { schema: 'core' })]));
const firme = citeste('firme');
const brese = citeste('brese');
const amenzi = citeste('amenzi');
const parcurse = existsSync(FISIER_PARCURSE) ? parse(readFileSync(FISIER_PARCURSE, 'utf8')) ?? {} : {};
parcurse.anspdcp ??= []; parcurse.ransomware_live ??= []; parcurse.de_verificat ??= [];
const cheieComunicat = (url) => { const m = /page=([^&]+)/.exec(url.replace(/&amp;/g, '&')); return m ? m[1].replace(/\./g, '_').toLowerCase() : null; };
const vazuteAnspdcp = new Set(parcurse.anspdcp);
const vazuteRl = new Set(parcurse.ransomware_live);
for (const b of Object.values(brese)) for (const s of b.surse ?? []) {
  if (s.url?.includes('dataprotection.ro')) vazuteAnspdcp.add(cheieComunicat(s.url));
  if (s.url?.includes('ransomware.live/id/')) vazuteRl.add(s.url.split('/id/')[1].split(/[#?]/)[0]);
}
for (const a of Object.values(amenzi)) if (a.url?.includes('dataprotection.ro')) vazuteAnspdcp.add(cheieComunicat(a.url));

const dupaCheie = new Map();
for (const [id, f] of Object.entries(firme)) {
  dupaCheie.set(cheie(f.nume), id); dupaCheie.set(cheie(f.nume_scurt), id);
  if (f.site) dupaCheie.set(`@${gazda(f.site)}`, id);
}
const gasesteFirma = (nume, site) => (site && dupaCheie.get(`@${gazda(site)}`)) || dupaCheie.get(cheie(nume)) || dupaCheie.get(cheie(nume.replace(/\.(ro|com|eu|net|org)$/i, '')));

const noi = { firme: {}, brese: {}, amenzi: {} };
const raport = [];
const deVerificat = (sursa, url, motiv) => { parcurse.de_verificat.push({ sursa, url, motiv, gasit: AZI }); raport.push(`de verificat manual: ${url} (${motiv})`); };

const TIP_DUPA_NUME = [
  [/\b(spital|clinic|ambulan|sanitar)/i, 'institutie-publica', 'sanatate'],
  [/\b(universit|scoal|liceu|colegiul national|inspectoratul scolar|gradini)/i, 'institutie-publica', 'educatie'],
  [/\b(primari|consiliul|prefectur|ministerul|directia|inspectoratul|agentia|autoritatea|administratia|casa (nationala|judeteana)|serviciul public|politia|institutul national|oficiul)/i, 'institutie-publica', 'administratie'],
  [/\bpartidul\b/i, 'partid', 'politic'],
  [/\b(asociatia|fundatia|federatia)\b/i, 'ong', 'altele'],
];
const SECTOR_DUPA_NUME = [[/\bbanc|bank\b/i, 'bancar'], [/asigur|insurance/i, 'asigurari'], [/\bifn\b|credit|leasing|financ/i, 'financiar'], [/telecom|mobile/i, 'telecom'], [/energ|electric|gaz|petrol/i, 'energie'], [/hotel|turism|travel/i, 'turism'], [/medical|clinic|farma|sanat/i, 'sanatate'], [/soft|tech|it\b|digital|data/i, 'tehnologie'], [/transport|logistic|curier/i, 'transport'], [/apa|salubr|termic/i, 'utilitati']];
const scurt = (nume) => {
  let s = nume.replace(FORME, ' ').replace(/\b(SC|SRL|SA|SCS)\b/g, ' ').replace(/[,\s]+$/g, '').replace(/^\s*,?\s*/, '').replace(/\s+/g, ' ').trim();
  if (s === s.toUpperCase() && /[A-Z]{3}/.test(s) && !/\.(ro|com|eu)$/i.test(s)) s = s.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (_, a, c) => a + c.toUpperCase());
  return s || nume;
};
const firmaNoua = (nume, site) => {
  const existenta = gasesteFirma(nume, site);
  if (existenta) return existenta;
  const n = fara(nume);
  const [, tip, sectorTip] = TIP_DUPA_NUME.find(([r]) => r.test(n)) ?? [null, 'companie', null];
  const sector = sectorTip ?? (SECTOR_DUPA_NUME.find(([r]) => r.test(n))?.[1] ?? 'altele');
  const ns = scurt(nume);
  let id = slug(ns); for (let i = 2; firme[id] || noi.firme[id]; i++) id = `${slug(ns)}-${i}`;
  noi.firme[id] = { id, nume, nume_scurt: ns, tip, sector, etichete: [], ...(site ? { site } : {}) };
  dupaCheie.set(cheie(nume), id); if (site) dupaCheie.set(`@${gazda(site)}`, id);
  return id;
};
const idBresa = (firma, data) => { let id = `${firma}-${data}`; for (let i = 2; brese[id] || noi.brese[id]; i++) id = `${firma}-${data}-${i}`; return id; };

// ——— ANSPDCP
const CAUZE = [
  [/ransomware/, 'ransomware'], [/phishing/, 'phishing'],
  [/eroare umana|din eroare|destinatar|transmis(a|e)? (gresit|catre o alta)/, 'destinatar-gresit'],
  [/atac(ul|uri)? cibernetic|acces(ul)? neautorizat .{0,40}(atac|extern)|hacker|malware|virus informatic/, 'atac-cibernetic'],
  [/vulnerabilit/, 'vulnerabilitate'],
  [/publicat(e|a)? (pe|in) (site|internet|pagina)|accesibil(e|a)? public|fara restrictii de acces|indexat/, 'expunere-publica'],
  [/(fost|un) angajat|salariat .{0,60}(acces|consult)|depasirea atributiilor/, 'acces-intern'],
  [/pierd|furt(ul)?\b|sustrager/, 'documente-pierdute'],
];
const DATE = [
  [/cod(ul)? numeric personal|\bcnp\b/, 'cnp'], [/carti(i)? de identitate|actul(ui)? de identitate|pasaport|buletin/, 'act-identitate'],
  [/sanatate|medical|diagnostic|tratament/, 'sanatate'], [/\biban\b|cont(ul)? (bancar|curent)|tranzacti|sold|venit|salari|financiar|fiscal|factur/, 'financiar'],
  [/\bcard(ul|uri|urilor)?\b/, 'card'], [/parol/, 'parola'], [/nume de utilizator|cont(ul|uri)? de utilizator|credential/, 'cont'],
  [/telefon|e-?mail/, 'contact'], [/domiciliu|resedint|adres(a|e) (postal|de corespondent)/, 'adresa'], [/situatia profesional|angajat|contract(ul)? de munca/, 'angajare'],
  [/\bnume\b|prenume/, 'identificare'], [/imagin|fotografi|inregistrari video/, 'imagine'], [/date sensibile|categorii speciale|biometric|genetic/, 'sensibile'],
];
const riscDin = (d) => {
  const grave = ['cnp', 'act-identitate', 'financiar', 'card', 'parola', 'cont'].filter((x) => d.includes(x)).length;
  if ((d.includes('sanatate') || d.includes('sensibile')) && grave) return 'foarte-ridicat';
  if (grave || d.includes('sanatate') || d.includes('sensibile')) return 'ridicat';
  if (d.includes('nespecificat') || d.length >= 2) return 'mediu';
  return 'scazut';
};
const TITLU = { ransomware: 'Atac ransomware cu acces la date personale', phishing: 'Atac de tip phishing cu acces la date personale', 'destinatar-gresit': 'Date personale trimise din greșeală altor persoane', 'atac-cibernetic': 'Atac cibernetic cu acces neautorizat la date personale', vulnerabilitate: 'Vulnerabilitate care a expus date personale', 'expunere-publica': 'Date personale accesibile public', 'acces-intern': 'Acces neautorizat la date din interiorul organizației', 'documente-pierdute': 'Documente sau echipamente cu date personale pierdute', alta: 'Încălcare a securității datelor personale' };
const INCIDENT = /notificar(e|i|ii)? (a |de )?(unei )?incalcar|atac|ransomware|phishing|acces(ul|area)? neautorizat|accesat(e|a)? (in mod )?neautorizat|divulgar|dezvaluir|pierder|furt|sustrager|transmis(e|a)? (din eroare|catre (o|alte|terte) persoan)|expus(e|a)? public/;
const propozitii = (t) => t.split(/(?<=[.;])\s+(?=[A-ZĂÂÎȘȚ„])/u);
const scurteaza = (s, max) => {
  if (s.length <= max) return s;
  const t = s.slice(0, max);
  let r = t.slice(0, Math.max(t.lastIndexOf(', '), t.lastIndexOf('; ')));
  if ((r.match(/\(/g) ?? []).length > (r.match(/\)/g) ?? []).length) r += ')';
  return `${r}.`;
};
const majuscula = (s) => s.charAt(0).toUpperCase() + s.slice(1);

async function anspdcp() {
  const lista = await descarca(LISTA_ANSPDCP);
  const linkuri = [...new Set([...lista.matchAll(/href="([^"]*page=Comunicat[^"]*)"/g)].map((m) => m[1].replace(/&amp;/g, '&')))];
  const deCitit = DOAR ? [...DOAR] : [];
  for (const l of linkuri) {
    const k = cheieComunicat(l); if (!k || vazuteAnspdcp.has(k)) continue;
    vazuteAnspdcp.add(k); parcurse.anspdcp.push(k);
    if (!INIT && !DOAR) deCitit.push(new URL(l, ANSPDCP).href);
  }
  for (const url of deCitit) {
    await pauza(1500);
    let t;
    try { t = text(await descarca(url)); } catch (e) { deVerificat('ANSPDCP', url, `nu s-a putut descărca: ${e.message}`); continue; }
    const start = t.indexOf('Politica Cookie');
    if (start >= 0) t = t.slice(start + 'Politica Cookie'.length).trim();
    t = t.split(/Direc[țţ]ia juridic|Departamentul juridic|Termeni de Utilizare/i)[0].trim();
    const f = fara(t);
    const despreSecuritate = /art\.?\s*3[234]\b|incalcare(a)? (a )?securitatii|atac(ul)? cibernetic|incident(ul)? de securitate|bres/.test(f);
    if (!despreSecuritate) { raport.push(`ignorat (nu e despre securitatea datelor): ${url}`); continue; }
    // Publicăm automat doar când comunicatul descrie un incident (notificare de breșă, atac, divulgare, pierdere), nu orice amendă pe art. 32
    if (!INCIDENT.test(f)) { raport.push(`ignorat (fără incident de securitate descris): ${url}`); continue; }
    // Data: din capul comunicatului (după eventualele resturi din Word), altfel din adresă
    const mData = /(\d{2})\.(\d{2})\.(\d{4})/.exec(t.slice(0, 400)) ?? /(\d{2})[._](\d{2})[._](\d{4})/.exec(url);
    const data = mData ? `${mData[3]}-${mData[2]}-${mData[1]}` : null;
    if (!data) { deVerificat('ANSPDCP', url, 'nu am găsit data comunicatului'); continue; }
    const capat = t.indexOf(`${mData[1]}.${mData[2]}.${mData[3]}`);
    if (capat >= 0 && capat < 400) t = t.slice(capat);
    if (/\b(la|asupra) operatorii\b|\bpfa\b|intreprindere(a)? individuala/.test(f)) { deVerificat('ANSPDCP', url, 'mai mulți operatori sau persoană fizică'); continue; }
    const mOp = /(?:la|asupra) (?:operatorul(?:ui)?|societatea|societății) (.+?)(?:,| si a constatat| și a constatat| ca urmare| in urma| în urma)/.exec(t);
    if (!mOp) { deVerificat('ANSPDCP', url, 'nu am găsit numele operatorului'); continue; }
    const nume = mOp[1].replace(/^(S\.?C\.?|societatea)\s+/i, '').replace(/[\s,.]+$/, '').trim();
    if (nume.length < 3 || nume.length > 120) { deVerificat('ANSPDCP', url, `nume de operator suspect: ${nume}`); continue; }
    const sume = [...t.matchAll(/cuantum(?: total)? de ([\d.\s]+(?:,\d+)?) lei/g)].map((m) => numar(m[1]));
    const total = /cuantum total de ([\d.\s]+(?:,\d+)?) lei/.exec(t);
    if (sume.length > 1 && !total) { deVerificat('ANSPDCP', url, 'mai multe amenzi în același comunicat'); continue; }
    const suma = total ? numar(total[1]) : sume[0];
    const euro = /echivalentul (?:sumei de )?([\d.\s]+) (?:euro|EURO)/.exec(t);
    const articole = /constatat (?:încălcarea|incalcarea) (?:dispozițiilor |prevederilor )?(art\..+?) din Regulamentul/.exec(t)?.[1];

    const firma = firmaNoua(nume);
    if (brese[`${firma}-${data}`]) { raport.push(`există deja ${firma}-${data}: ${url}`); continue; }
    const cauza = (CAUZE.find(([r]) => r.test(f)) ?? [null, 'alta'])[1];
    const lista = /(?:date(?:le)?\b[^.]{0,140}?(?:precum|cum ar fi)|urm[aă]toarele (?:categorii de )?date(?: cu caracter personal)?)[:\s]+(.+?)(?:\.\s|$)/.exec(t)?.[1];
    const toate = propozitii(t);
    const descrie = (p) => INCIDENT.test(fara(p)) && !/demarat|notificar/.test(fara(p));
    const constat = toate.find((p) => /s-a constatat (faptul )?că/.test(p) && descrie(p)) ?? toate.slice(1).find(descrie) ?? toate.slice(1).find((p) => INCIDENT.test(fara(p)));
    let ce = constat ? constat.replace(/^.*?s-a constatat (?:faptul )?că,?\s*/, '') : toate[2] ?? '';
    // „Această situație…” trimite la propoziția dinainte: o luăm și pe ea
    const i = toate.indexOf(constat);
    if (constat && /^Ace(a)?st/.test(constat) && i > 0) ce = `${toate[i - 1].replace(/^.*?s-a constatat (?:faptul )?că,?\s*/, '')} ${ce}`;
    ce = majuscula(curat(scurteaza(ce, 900)));
    // Categoriile de date: din lista comunicatului, altfel din descrierea incidentului
    const fd = fara(lista ?? ce);
    let date_expuse = DATE.filter(([r]) => r.test(fd)).map(([, d]) => d);
    if (!date_expuse.length || (!lista && date_expuse.length < 2)) date_expuse = ['nespecificat'];
    const notificata = /a transmis|transmiterii de catre operator|notificar(e|i) de incalcare a securitatii/.test(f) && !/nu a notificat/.test(f);
    const constatari = [/nu a notificat/.test(f) && 'nu-a-notificat-anspdcp', /peste termenul de 72|depasirea termenului de 72|dupa expirarea termenului de 72/.test(f) && 'notificare-peste-72-ore', /nu a informat persoanele/.test(f) && 'persoane-neinformate'].filter(Boolean);
    const persoane = /(\d[\d.]*) (?:de )?persoane vizate/.exec(t)?.[1] ?? (/numar semnificativ de persoane/.test(f) ? 'un număr semnificativ de persoane, necuantificat public' : undefined);
    const sursa = { publicatie: 'ANSPDCP', titlu: `Comunicat de presă din ${data.split('-').reverse().join('.')}`, url, data, tip: 'oficial' };

    // O amendă nouă pentru o breșă deja în registru (de exemplu pentru că operatorul nu a răspuns): se leagă de breșa existentă.
    const existente = Object.entries(brese).filter(([, b]) => b.firma === firma && b.data >= `${+data.slice(0, 4) - 3}${data.slice(4)}`).sort((a, b) => b[1].data.localeCompare(a[1].data));
    let bresa;
    if (existente.length && !notificata) {
      bresa = existente[0][0];
      raport.push(`amendă nouă pentru breșa existentă ${bresa}: ${url}`);
    } else {
      bresa = idBresa(firma, data);
      noi.brese[bresa] = {
        firma, data, titlu: TITLU[cauza], cauza, risc: riscDin(date_expuse), date_expuse, ...(persoane ? { persoane } : {}), notificata_anspdcp: notificata,
        ...(constatari.length ? { constatari } : {}),
        ce_s_a_intamplat: ce.length >= 40 ? ce : 'ANSPDCP a constatat o încălcare a securității datelor personale. Detaliile sunt în comunicatul oficial.',
        ce_date: lista ? curat(scurteaza(`Potrivit comunicatului: ${lista}`, 500)).replace(/[.;]?$/, '.') : date_expuse[0] !== 'nespecificat' ? 'Datele sunt enumerate în descrierea incidentului, mai sus.' : 'Comunicatul nu enumeră categoriile de date.',
        ce_a_facut_firma: [notificata ? 'A notificat incidentul la ANSPDCP, conform art. 33 din GDPR.' : 'Comunicatul nu spune ce a făcut operatorul după incident.', /masuri(le)? corective|masura de remediere/.test(f) ? 'ANSPDCP a dispus măsuri corective, descrise în comunicat.' : ''].filter(Boolean).join(' '),
        amploare_neconfirmata: true, surse: [sursa], revizuit: AZI, automat: true,
      };
    }
    if (suma) {
      noi.amenzi[`anspdcp-${bresa}`] = {
        firma, bresa, autoritate: 'ANSPDCP', data, suma_lei: suma, ...(euro ? { suma_eur: numar(euro[1]) } : {}),
        articole: articole ? curat(articole) : 'nespecificate în comunicat', motiv: `${TITLU[cauza]}.`, stare: 'necunoscuta', url, automat: true,
      };
    }
    raport.push(`ANSPDCP ${data}: ${nume}${suma ? `, ${suma} lei` : ''} → ${bresa}`);
  }
}

// ——— ransomware.live: doar lista publică a revendicărilor pentru România
async function ransomwareLive() {
  if (DOAR) return;
  const html = await descarca(LISTA_RL);
  const carduri = html.split(/class="[^"]*victim-item/).slice(1);
  for (const c of carduri) {
    const id = /href="\/id\/([^"#?]+)"/.exec(c)?.[1];
    if (!id || vazuteRl.has(id)) continue;
    vazuteRl.add(id); parcurse.ransomware_live.push(id);
    if (INIT) continue;
    const nume = entitati(/class="victim-title[^"]*">\s*([^<]+?)\s*</.exec(c)?.[1] ?? '').trim();
    const grup = entitati(/class="rl-group-badge[^"]*">\s*([^<]+?)\s*</.exec(c)?.[1] ?? '').trim();
    const data = /Discovered:<\/strong>\s*(\d{4}-\d{2}-\d{2})/.exec(c)?.[1];
    const site = /victim-icons[\s\S]*?href="(https?:\/\/[^"]+)"/.exec(c)?.[1];
    const url = `https://www.ransomware.live/id/${id}`;
    if (!nume || !grup || !data) { deVerificat('ransomware.live', url, 'card incomplet'); continue; }
    if (/redacted|\[hidden\]|^#?\d+$/i.test(nume)) { deVerificat('ransomware.live', url, 'nume ascuns de grup'); continue; }
    if (/\b(pfa|i\.?i\.?)\b|intreprindere individuala/.test(fara(nume))) { deVerificat('ransomware.live', url, 'posibilă persoană fizică'); continue; }
    const siteCurat = site && !/ransomware\.live/.test(site) ? `https://${gazda(site)}` : /^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i.test(nume) ? `https://${nume.toLowerCase()}` : undefined;
    const firma = firmaNoua(nume, siteCurat);
    const numeFirma = (firme[firma] ?? noi.firme[firma]).nume_scurt;
    const bresa = idBresa(firma, data);
    noi.brese[bresa] = {
      firma, data, titlu: `Revendicare ransomware a grupului ${grup}, neconfirmată`, cauza: 'ransomware', risc: 'mediu', date_expuse: ['nespecificat'],
      ce_s_a_intamplat: `Grupul ransomware ${grup} a revendicat pe site-ul său un atac asupra ${numeFirma}. Revendicarea a fost observată de ransomware.live pe ${data.split('-').reverse().join('.')} și nu a fost confirmată de ${numeFirma} sau de autorități.`,
      ce_date: 'Necunoscute. Grupurile ransomware publică uneori mostre ca dovadă; brese.ro nu le descarcă și nu trimite către ele.',
      ce_a_facut_firma: 'Nu am găsit încă o reacție publică.',
      amploare_neconfirmata: true, ransomware: { grup, confirmat: false },
      surse: [{ publicatie: 'ransomware.live', titlu: `Revendicare ${grup}: ${nume}`, url, data, tip: 'ransomware-live' }],
      revizuit: AZI, automat: true,
    };
    raport.push(`ransomware.live ${data}: ${nume} (${grup}) → ${bresa}`);
  }
}

const erori = [];
for (const [numeSursa, fn] of [['ANSPDCP', anspdcp], ['ransomware.live', ransomwareLive]].filter(([n]) => !SURSA || fara(n).startsWith(SURSA))) {
  try { await fn(); } catch (e) { erori.push(`${numeSursa}: ${e.message}`); }
}

const scrie = (dir, obiecte) => { for (const [id, o] of Object.entries(obiecte)) { const { id: _, ...rest } = o; const yaml = stringify(dir === 'firme' ? o : rest, { lineWidth: 0 }); if (IESIRE) { mkdirSync(`${IESIRE}/${dir}`, { recursive: true }); writeFileSync(`${IESIRE}/${dir}/${id}.yaml`, yaml); } else if (!PROBA) writeFileSync(`data/${dir}/${id}.yaml`, yaml); } };
scrie('firme', noi.firme); scrie('brese', noi.brese); scrie('amenzi', noi.amenzi);
if (!PROBA) writeFileSync(FISIER_PARCURSE, `# Comunicate și revendicări deja văzute de scripts/actualizeaza.mjs. Nu se editează de mână,\n# cu excepția listei de_verificat, din care se șterg intrările rezolvate.\n${stringify(parcurse, { lineWidth: 0 })}`);

const rezumat = [
  INIT ? `Inițializare: ${parcurse.anspdcp.length} comunicate și ${parcurse.ransomware_live.length} revendicări marcate ca parcurse.` : `Adăugate: ${Object.keys(noi.brese).length} breșe, ${Object.keys(noi.amenzi).length} amenzi, ${Object.keys(noi.firme).length} firme noi.`,
  ...raport, ...erori.map((e) => `EROARE ${e}`),
].join('\n');
console.log(rezumat);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### Actualizare ${AZI}${PROBA ? ' (probă)' : ''}\n\n${rezumat.split('\n').map((l) => `- ${l}`).join('\n')}\n`);
if (erori.length === 2) process.exitCode = 1; // ambele surse au căzut: merită văzut

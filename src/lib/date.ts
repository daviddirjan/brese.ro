import { readFileSync, readdirSync } from 'node:fs';
import { join, basename } from 'node:path';
import { parse } from 'yaml';

export type Sursa = { publicatie: string; titlu: string; url?: string; data: string; tip: string; arhiva?: string };
export type Firma = { id: string; nume: string; nume_scurt: string; tip: string; sector: string; etichete: string[]; cui?: string; site?: string; email_dpo?: string; logo?: string; cifra_afaceri?: { an: number; lei: number }; judet?: string; localitate?: string };
export type Bresa = {
  id: string; firma: string; data: string; incident?: string; detectare?: string; titlu: string; risc: Risc;
  date_expuse: string[]; cauza: string; persoane?: string; notificata_anspdcp?: boolean; ce_s_a_intamplat: string; ce_date: string;
  ce_a_facut_firma: string; amploare_neconfirmata: boolean; constatari?: string[]; furnizor?: string; ransomware?: { grup: string; confirmat: boolean };
  surse: Sursa[]; revizuit: string; automat?: boolean;
};
export type Amenda = { id: string; firma: string; bresa?: string; autoritate: string; data: string; suma_lei: number; componente_lei?: number[]; suma_eur?: number; articole: string; motiv: string; stare: string; url: string; automat?: boolean };
export type Risc = 'foarte-ridicat' | 'ridicat' | 'mediu' | 'scazut';

const citeste = <T>(dir: string): T[] =>
  readdirSync(join(process.cwd(), 'data', dir))
    .filter((f) => f.endsWith('.yaml'))
    .map((f) => ({ id: basename(f, '.yaml'), ...parse(readFileSync(join(process.cwd(), 'data', dir, f), 'utf8'), { schema: 'core' }) }) as T);

export const firme = citeste<Firma>('firme').sort((a, b) => a.nume_scurt.localeCompare(b.nume_scurt, 'ro'));
export const brese = citeste<Bresa>('brese').sort((a, b) => b.data.localeCompare(a.data));
export const amenzi = citeste<Amenda>('amenzi').sort((a, b) => b.data.localeCompare(a.data));

export const firma = (id: string) => firme.find((f) => f.id === id)!;
export const breseFirma = (id: string) => brese.filter((b) => b.firma === id || b.furnizor === id);
export const amenziFirma = (id: string) => amenzi.filter((a) => a.firma === id);
export const amendaBresa = (id: string) => amenzi.find((a) => a.bresa === id);

export const RISC: Record<Risc, { eticheta: string; ordine: number; explicatie: string }> = {
  'foarte-ridicat': { eticheta: 'Foarte înalt', ordine: 4, explicatie: 'Astfel de date pot fi folosite pentru fraude grave sau pentru șantaj.' },
  ridicat: { eticheta: 'Înalt', ordine: 3, explicatie: 'Astfel de date pot fi folosite pentru fraude sau pentru preluarea conturilor.' },
  mediu: { eticheta: 'Mediu', ordine: 2, explicatie: 'Astfel de date cresc riscul de mesaje de phishing.' },
  scazut: { eticheta: 'Mic', ordine: 1, explicatie: 'Astfel de date sunt greu de folosit pentru fraudă.' },
};
export const NIVELURI = Object.keys(RISC) as Risc[];
// Ce categorii de date împing o breșă spre fiecare nivel (criteriile din /metodologie/#risc)
const GREUTATE: Record<string, number> = { sanatate: 4, sensibile: 4, cnp: 3, 'act-identitate': 3, financiar: 3, card: 3, parola: 3, cont: 3, contact: 2, adresa: 2, identificare: 2, angajare: 2 };
/** Datele expuse care justifică nivelul de risc al breșei, cele mai grave primele */
export const motiveRisc = (b: Bresa) => b.date_expuse.filter((d) => (GREUTATE[d] ?? 1) >= Math.min(RISC[b.risc].ordine, 3)).sort((x, y) => (GREUTATE[y] ?? 1) - (GREUTATE[x] ?? 1));

export const SECTOR: Record<string, string> = {
  administratie: 'Administrație publică', alimentatie: 'Alimentație', bancar: 'Bancar', comert: 'Comerț',
  educatie: 'Educație', energie: 'Energie', financiar: 'Financiar nebancar', 'jocuri-noroc': 'Jocuri de noroc',
  politic: 'Politic', sanatate: 'Sănătate', asigurari: 'Asigurări', servicii: 'Servicii', sport: 'Sport',
  tehnologie: 'Tehnologie', telecom: 'Telecomunicații', transport: 'Transport', turism: 'Turism',
  utilitati: 'Utilități', altele: 'Alte domenii',
};

export const DATE_EXPUSE: Record<string, string> = {
  cnp: 'CNP', 'act-identitate': 'Act de identitate', sanatate: 'Date medicale', financiar: 'Date bancare și financiare',
  card: 'Card bancar', parola: 'Parole', cont: 'Conturi de utilizator', contact: 'Date de contact', adresa: 'Adresă',
  angajare: 'Date de angajare', identificare: 'Date de identificare', sensibile: 'Date sensibile (religie, opinii politice etc.)',
  imagine: 'Imagini video', nespecificat: 'Date nespecificate în sursă',
};

export const CAUZA: Record<string, string> = {
  'atac-cibernetic': 'Atac cibernetic', ransomware: 'Ransomware', phishing: 'Phishing', vulnerabilitate: 'Vulnerabilitate sau eroare de configurare',
  'expunere-publica': 'Date lăsate la vedere publică', 'destinatar-gresit': 'Trimise la destinatarul greșit', 'acces-intern': 'Abuz din interior (angajați, furnizori)',
  'documente-pierdute': 'Documente pierdute sau furate', alta: 'Altă cauză',
};

export const ETICHETA: Record<string, string> = {
  automat: 'Adăugată automat, în curs de verificare',
  bvb: 'Listată la Bursa de Valori București', 'cifra-afaceri-peste-1-mld': 'Cifră de afaceri peste 1 mld lei pe an',
  stat: 'Statul sau autoritățile locale sunt proprietari', neconfirmat: 'Amploare neconfirmată: sursa nu spune încă ce date au fost afectate',
};
export const CONSTATARE: Record<string, string> = {
  'nu-a-notificat-anspdcp': 'Nu a notificat ANSPDCP', 'notificare-peste-72-ore': 'A notificat ANSPDCP după termenul de 72 de ore',
  'persoane-neinformate': 'Nu a informat persoanele afectate',
};
/** Etichetele care se arată ca iconițe lângă numele firmei */
export const eticheteFirma = (f: Firma) => [...f.etichete, ...(['companie-de-stat', 'institutie-publica'].includes(f.tip) ? ['stat'] : []), ...((f.cifra_afaceri?.lei ?? 0) >= 1e9 ? ['cifra-afaceri-peste-1-mld'] : [])];
/** Nu se știe încă ce date au fost afectate: sursa nu le precizează sau revendicarea nu e confirmată */
export const amploareNeconfirmata = (b: Bresa) => b.date_expuse.includes('nespecificat') || (b.ransomware ? !b.ransomware.confirmat : false);

const LUNI = ['ian.', 'feb.', 'mar.', 'apr.', 'mai', 'iun.', 'iul.', 'aug.', 'sept.', 'oct.', 'nov.', 'dec.'];
export const dataRo = (d: string) => { const [a, l, z] = d.split('-'); return `${Number(z)} ${LUNI[Number(l) - 1]} ${a}`; };
export const zile = (de: string, pana: string) => Math.round((Date.parse(pana) - Date.parse(de)) / 86400000);
export const lei = (n: number) => n.toLocaleString('ro-RO', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 });
export const urlBresa = (b: Bresa) => `/bresa/${b.id}/`;
export const urlFirma = (id: string) => `/firma/${id}/`;

/** Iconițele unei breșe: starea fișei, apoi cele ale firmei */
export const eticheteBresa = (b: Bresa, f: Firma) => [...(b.automat ? ['automat'] : []), ...(amploareNeconfirmata(b) ? ['neconfirmat'] : []), ...eticheteFirma(f)];

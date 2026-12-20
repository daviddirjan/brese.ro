import rl from '../data/ransomware-ro.json';
import { brese, firma, firme } from './date';

/** Cauzele care înseamnă un atac din afară */
export const CAUZE_ATAC = ['atac-cibernetic', 'ransomware', 'phishing'];
export const LUNI_SCURT = ['ian.', 'feb.', 'mar.', 'apr.', 'mai', 'iun.', 'iul.', 'aug.', 'sept.', 'oct.', 'nov.', 'dec.'];
export const LUNI_LUNG = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'];

export type Revendicare = { nume: string; grup: string; atac: string; descoperit: string; firme?: string[] };
export const revendicari = rl.revendicari as Revendicare[];
export const RL_EXTRAS = rl.extras;

// Firmele din registru care apar deja printre revendicări: atacurile lor se numără o singură dată, ca revendicare
const dinRevendicari = new Set(revendicari.flatMap((r) => r.firme ?? []));
export const atacuriRegistru = brese.filter((b) => CAUZE_ATAC.includes(b.cauza) && !dinRevendicari.has(b.firma));

export type Luna = { cheie: string; an: number; luna: number; ransomware: number; alte: number };
/** Lunile din ianuarie 2022 până în luna curentă, cu atacurile din fiecare */
export const lunar = (deLa = 2022, panaLa = new Date().toISOString().slice(0, 7)): Luna[] => {
  const luni: Luna[] = [];
  for (let an = deLa; ; an++) {
    for (let l = 1; l <= 12; l++) {
      const cheie = `${an}-${String(l).padStart(2, '0')}`;
      if (cheie > panaLa) return luni;
      luni.push({ cheie, an, luna: l, ransomware: 0, alte: 0 });
    }
  }
};
export const atacuriPeLuni = () => {
  const luni = lunar();
  const gaseste = (d: string) => luni.find((l) => l.cheie === d.slice(0, 7));
  for (const r of revendicari) { const l = gaseste(r.atac); if (l) l.ransomware++; }
  for (const b of atacuriRegistru) { const l = gaseste(b.incident ?? b.data); if (l) l.alte++; }
  return luni;
};

/** Cazurile din registru (breșe și atacuri), după sediul firmei */
export const cazuriPeJudete = () => {
  const m: Record<string, number> = {};
  for (const b of brese) { const j = firma(b.firma).judet; if (j) m[j] = (m[j] ?? 0) + 1; }
  return m;
};
export const cazuriPeLocalitati = () => {
  const m: Record<string, { localitate: string; judet: string; cazuri: number; firme: Set<string> }> = {};
  for (const b of brese) {
    const f = firma(b.firma); if (!f.localitate || !f.judet) continue;
    const k = `${f.localitate}|${f.judet}`;
    (m[k] ??= { localitate: f.localitate, judet: f.judet, cazuri: 0, firme: new Set() }).cazuri++;
    m[k].firme.add(f.id);
  }
  return Object.values(m).sort((a, b) => b.cazuri - a.cazuri || a.localitate.localeCompare(b.localitate, 'ro'));
};
export const firmeFaraSediu = firme.filter((f) => !f.judet).length;

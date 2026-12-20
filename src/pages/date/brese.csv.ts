import { brese, firma } from '../../lib/date';
const c = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
export const GET = () => {
  const cap = ['id', 'data', 'firma', 'denumire', 'sector', 'titlu', 'risc', 'date_expuse', 'amploare_neconfirmata', 'sursa'];
  const randuri = brese.map((b) => { const f = firma(b.firma); return [b.id, b.data, f.id, f.nume, f.sector, b.titlu, b.risc, b.date_expuse.join('|'), b.amploare_neconfirmata, b.surse[0]?.url].map(c).join(','); });
  return new Response('\uFEFF' + [cap.join(','), ...randuri].join('\n'), { headers: { 'Content-Type': 'text/csv; charset=utf-8' } });
};

import { brese, firme } from '../lib/date';
import { SITE_URL } from '../config';
const fixe = ['/', '/brese/', '/firme/', '/amenzi/', '/statistici/', '/termene/', '/ghiduri/', '/metodologie/', '/date/', '/semnaleaza/', '/confidentialitate/'];
export const GET = () => {
  const urls = [...fixe.map((p) => ({ p })), ...brese.map((b) => ({ p: `/bresa/${b.id}/`, m: b.revizuit })), ...firme.map((f) => ({ p: `/firma/${f.id}/` }))];
  const body = urls.map(({ p, m }: { p: string; m?: string }) => `<url><loc>${new URL(p, SITE_URL).href}</loc>${m ? `<lastmod>${m}</lastmod>` : ''}</url>`).join('');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${body}</urlset>`, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};

import { brese, firma } from '../lib/date';
import { SITE_URL, NUME_SITE, DESCRIERE } from '../config';
const esc = (s: string) => s.replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c]!);
export const GET = () => {
  const items = brese.slice(0, 50).map((b) => {
    const url = new URL(`/bresa/${b.id}/`, SITE_URL).href;
    return `<item><title>${esc(`${firma(b.firma).nume_scurt}: ${b.titlu}`)}</title><link>${url}</link><guid>${url}</guid><pubDate>${new Date(b.data + 'T12:00:00Z').toUTCString()}</pubDate><description>${esc(b.ce_s_a_intamplat)}</description></item>`;
  }).join('');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${esc(NUME_SITE)}</title><link>${SITE_URL}/</link><description>${esc(DESCRIERE)}</description><language>ro</language>${items}</channel></rss>`, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};

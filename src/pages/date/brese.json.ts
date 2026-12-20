import { brese, firme, amenzi } from '../../lib/date';
export const GET = () => new Response(JSON.stringify({ licenta: 'CC BY 4.0', generat: new Date().toISOString(), firme, brese, amenzi }, null, 2), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });

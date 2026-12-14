import {endpoint,json,prune} from '../../lib/records.js';

function device(ua) {
  if (/ipad|tablet|android(?!.*mobile)/i.test(ua)) return 'tablet';
  if (/mobile|iphone|ipod|android/i.test(ua)) return 'phone';
  if (/windows|macintosh|linux|cros/i.test(ua)) return 'desktop';
  return 'other';
}
const field = value => typeof value==='string' ? value.slice(0,96) : '';

async function visit({request,db,now,data}) {
  if (!['card','tree'].includes(data.page)) return json({error:'page'},400);
  const ip=request.headers.get('CF-Connecting-IP'),cf=request.cf||{};
  const ua=request.headers.get('User-Agent')||'';
  if (!ip || !/^[a-f0-9.:]{2,45}$/i.test(ip) || /bot\b|crawler|spider|preview/i.test(ua) ||
      request.headers.get('Sec-GPC')==='1' || request.headers.get('DNT')==='1') return json({ok:true});
  // Only Cloudflare supplies the address and geolocation. Never store raw user
  // agents, URLs, referrers, wish IDs, device identifiers or query parameters.
  const allowed=' WHERE (SELECT COUNT(*) FROM visits WHERE ip=? AND ts>?)<30';
  const increment=db.prepare('INSERT INTO visit_count(id,hits) SELECT 1,1'+allowed+
    ' ON CONFLICT(id) DO UPDATE SET hits=hits+1').bind(ip,now-60);
  const save=db.prepare('INSERT INTO visits(ts,ip,country,region,city,device,page) '+
    'SELECT ?,?,?,?,?,?,?'+allowed)
    .bind(now,ip,field(cf.country),field(cf.region),field(cf.city),device(ua),data.page,ip,now-60);
  await db.batch([prune(db,now),increment,save]);
  return json({ok:true});
}
export function onRequest(context) {return endpoint(context,visit)}

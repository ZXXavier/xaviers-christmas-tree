export const site = 'https://christmas.zhangxiaxu.com';
export const week = 7 * 86400;
// Only the owner view joins this table. No visit or browser identifier is used.
export const wishOriginSchema = 'CREATE TABLE IF NOT EXISTS wish_origins (wish_id INTEGER PRIMARY KEY REFERENCES wishes(id) ON DELETE CASCADE, ip TEXT, country TEXT, region TEXT, city TEXT)';
export function sourceOf(request) {
  const ip=request.headers.get('CF-Connecting-IP')||'', cf=request.cf||{};
  const field=value=>typeof value==='string'?value.trim().slice(0,96):'';
  return {ip:/^[a-f0-9.:]{2,45}$/i.test(ip)?ip:'',country:field(cf.country),region:field(cf.region),city:field(cf.city)};
}
const schema = [
  wishOriginSchema,
  'CREATE TABLE IF NOT EXISTS owner_account (id INTEGER PRIMARY KEY CHECK(id=1),username TEXT NOT NULL,salt TEXT NOT NULL,verifier TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS owner_attempts (bucket TEXT NOT NULL,ts INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS visits (id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER NOT NULL, ip TEXT NOT NULL, country TEXT, region TEXT, city TEXT, device TEXT, page TEXT)',
  'CREATE INDEX IF NOT EXISTS visits_ts ON visits(ts)',
  'CREATE INDEX IF NOT EXISTS visits_ip_ts ON visits(ip,ts)',
  'CREATE TABLE IF NOT EXISTS visit_count (id INTEGER PRIMARY KEY, hits INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS owner_sessions (digest TEXT PRIMARY KEY, nonce TEXT UNIQUE NOT NULL, expires INTEGER NOT NULL, revoked INTEGER NOT NULL DEFAULT 0)'
];

export function json(data,status=200,cookie) {
  const headers = {
    'Cache-Control':'private, no-store, max-age=0',
    'X-Content-Type-Options':'nosniff', 'X-Robots-Tag':'noindex, nofollow',
    'Cross-Origin-Resource-Policy':'same-origin',
    'Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'"
  };
  if (cookie) headers['Set-Cookie']=cookie;
  return Response.json(data,{status,headers});
}

async function bodyOf(request) {
  if (!request.body || Number(request.headers.get('Content-Length'))>2048) throw Error();
  const reader=request.body.getReader(),bytes=new Uint8Array(2048);
  let pos=0;
  for (;;) {
    const {value,done}=await reader.read();
    if (done) break;
    if (pos+value.length>bytes.length) {await reader.cancel();throw Error()}
    bytes.set(value,pos);pos+=value.length;
  }
  const data=JSON.parse(new TextDecoder().decode(bytes.subarray(0,pos)));
  if (!data || typeof data!=='object' || Array.isArray(data)) throw Error();
  return data;
}

export async function endpoint({request,env},handle) {
  if (request.method!=='POST') return json({error:'method'},405);
  if (new URL(request.url).origin!==site || request.headers.get('Origin')!==site ||
      !/^application\/json(?:\s*;|$)/i.test(request.headers.get('Content-Type')||'')) return json({error:'origin'},403);
  let data;
  try {data=await bodyOf(request)} catch {return json({error:'body'},400)}
  const db=env.WISHES,now=Math.floor(Date.now()/1000);
  if (!db) return json({error:'unavailable'},503);
  const run=()=>handle({request,db,data,now});
  try {
    try {return await run()} catch(err) {
      if (!/no such table: (?:visits|owner_sessions|visit_count|owner_account|owner_attempts|wish_origins)\b/i.test(String(err))) throw err;
      await db.batch(schema.map(sql=>db.prepare(sql)));
      return await run();
    }
  } catch {return json({error:'unavailable'},503)}
}

export function prune(db,now) {
  return db.prepare('DELETE FROM visits WHERE ts<=?').bind(now-week);
}

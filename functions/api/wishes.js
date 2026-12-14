// Public wishes only. Private messages never enter this API.
import {wishOriginSchema,sourceOf} from '../../lib/records.js';
const pageSize = 12;
const columns = 'id, name, message';
const schema = [
  'CREATE TABLE IF NOT EXISTS wishes (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, message TEXT NOT NULL, created INTEGER NOT NULL, proof TEXT NOT NULL UNIQUE)',
  'CREATE TABLE IF NOT EXISTS cooldown (bucket TEXT PRIMARY KEY, since INTEGER NOT NULL, last INTEGER NOT NULL, uses INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS cooldown_last ON cooldown(last)',
  'CREATE TABLE IF NOT EXISTS settings (id INTEGER PRIMARY KEY, pepper TEXT NOT NULL)',
  'INSERT OR IGNORE INTO settings (id, pepper) VALUES (1, hex(randomblob(32)))'
];
function reply(body, status=200) {
  return Response.json(body, {status, headers:{
    'Cache-Control':'private, no-store',
    'X-Content-Type-Options':'nosniff',
    'X-Robots-Tag':'noindex, nofollow'
  }});
}
async function digest(text) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(bytes), n=>n.toString(16).padStart(2,'0')).join('');
}
function clean(value) {
  if (typeof value !== 'string') return '';
  return value.normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/gu,' ').replace(/\s+/gu,' ').trim();
}
function unsuitable(text) {
  const s = text.normalize('NFKC');
  return /(?:https?:|www\.|\b[a-z\d-]+\.(?:com|org|net|io|cn|ca|me|xyz|top|co|site)\b|\S+@\S+|(?:\d[ .()-]*){9}|<\/?[a-z!]|(.)\1{10})/iu.test(s);
}
async function allow(db, ip, now) {
  const {pepper} = await db.prepare('SELECT pepper FROM settings WHERE id=1').first();
  // A short-lived, keyed digest instead of a stored address. Unrelated to the wish ID.
  const bucket = await digest(pepper+'|'+ip);
  const [,result] = await db.batch([
    db.prepare('DELETE FROM cooldown WHERE last<=?').bind(now-600),
    db.prepare(`INSERT INTO cooldown(bucket,since,last,uses) VALUES(?,?,?,1)
      ON CONFLICT(bucket) DO UPDATE SET
        uses=CASE WHEN since<=excluded.last-600 THEN 1 ELSE uses+1 END,
        since=CASE WHEN since<=excluded.last-600 THEN excluded.last ELSE since END,
        last=excluded.last
      WHERE last<=excluded.last-30 AND (uses<5 OR since<=excluded.last-600)`).bind(bucket,now,now)
  ]);
  return result.meta.changes===1;
}
// The page or write and the unfiltered public count share one D1 transaction.
async function withTotal(db,statement) {
  const [result,count] = await db.batch([statement,db.prepare('SELECT COUNT(*) AS total FROM wishes')]);
  return {result,total:count.results[0].total};
}
async function processRequest(request,db,url) {
  if (request.method==='GET') {
    const before = url.searchParams.get('before');
    if (before!==null && (!/^[1-9]\d{0,14}$/.test(before))) return reply({error:'invalid'},400);
    const q = before
      ? db.prepare('SELECT '+columns+' FROM wishes WHERE id<? ORDER BY id DESC LIMIT ?').bind(Number(before),pageSize+1)
      : db.prepare('SELECT '+columns+' FROM wishes ORDER BY id DESC LIMIT ?').bind(pageSize+1);
    const {result:{results},total} = await withTotal(db,q);
    return reply({wishes:results.slice(0,pageSize),more:results.length>pageSize,total});
  }
  if (!['POST','DELETE'].includes(request.method)) return reply({error:'method'},405);
  if (request.headers.get('Origin')!==url.origin || url.hostname!=='christmas.zhangxiaxu.com') return reply({error:'origin'},403);
  if (request.headers.get('Content-Type')?.split(';')[0].trim()!=='application/json') return reply({error:'json'},415);
  if (Number(request.headers.get('Content-Length'))>2048) return reply({error:'invalid'},413);
  const reader=request.body?.getReader();
  if (!reader) return reply({error:'invalid'},400);
  const data=new Uint8Array(2048);
  let size=0,body;
  for (;;) {
    const {done,value}=await reader.read();
    if (done) break;
    if (size+value.length>data.length) {await reader.cancel();return reply({error:'invalid'},413)}
    data.set(value,size);size+=value.length;
  }
  try {body=JSON.parse(new TextDecoder().decode(data.subarray(0,size)))} catch {return reply({error:'invalid'},400)}
  if (typeof body?.token!=='string'||!/^[0-9a-f]{64}$/.test(body.token)) return reply({error:'invalid'},400);
  const proof=await digest('withdraw:'+body.token);
  if (request.method==='DELETE') {
    if (!Number.isSafeInteger(body.id)||body.id<1) return reply({error:'invalid'},400);
    const statement=db.prepare('DELETE FROM wishes WHERE id=? AND proof=?').bind(body.id,proof);
    const {result,total}=await withTotal(db,statement);
    return result.meta.changes>0 ? reply({withdrawn:true,total}) : reply({error:'missing'},404);
  }
  if (body.action==='mine') {
    const wish=await db.prepare('SELECT '+columns+' FROM wishes WHERE proof=?').bind(proof).first();
    return reply({wish});
  }
  if (body.action!=='publish'||body.public!==true||body.website!==''||
      typeof body.name!=='string'||typeof body.message!=='string') return reply({error:'invalid'},400);
  const name=clean(body.name),message=clean(body.message);
  if (!message||message.length>60||name.length>20) return reply({error:'invalid'},400);
  if (unsuitable(name)||unsuitable(message)) return reply({error:'filtered'},422);
  const current=await db.prepare('SELECT '+columns+' FROM wishes WHERE proof=?').bind(proof).first();
  if (current) return reply({wish:current,existing:true});
  const now=Math.floor(Date.now()/1000);
  if (!await allow(db,request.headers.get('CF-Connecting-IP')||'unknown',now)) return reply({error:'slow'},429);
  const insert=db.prepare('INSERT INTO wishes(name,message,created,proof) VALUES(?,?,?,?) RETURNING '+columns)
    .bind(name,message,now,proof);
  // Atomically attach the submitting request to this specific new row. Old
  // wishes and idempotent retries must never acquire a different source.
  const {ip,country,region,city}=sourceOf(request);
  const [,result,,count]=await db.batch([
    db.prepare(wishOriginSchema),
    insert,
    db.prepare('INSERT INTO wish_origins(wish_id,ip,country,region,city) SELECT id,?,?,?,? FROM wishes WHERE proof=?')
      .bind(ip,country,region,city,proof),
    db.prepare('SELECT COUNT(*) AS total FROM wishes')
  ]);
  return reply({wish:result.results[0],total:count.results[0].total},201);
}
export async function onRequest({request,env}) {
  const db=env.WISHES,url=new URL(request.url);
  if (!db) return reply({error:'offline'},503);
  try {
    try {return await processRequest(request,db,url)}
    catch(err) {
      if (!/no such table: (wishes|settings|cooldown)\b/i.test(String(err))) throw err;
      await db.batch(schema.map(sql=>db.prepare(sql)));
      return await processRequest(request,db,url);
    }
  } catch {return reply({error:'offline'},503)}
}

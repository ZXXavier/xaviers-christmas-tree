import {json,site} from './records.js';

const utf8=value=>new TextEncoder().encode(value);
const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
const toBytes=value=>Uint8Array.from(value.match(/../g),pair=>parseInt(pair,16));
const validKey=value=>typeof value==='string'&&/^[0-9a-f]{64}$/.test(value);
const validSalt=value=>typeof value==='string'&&/^[0-9a-f]{32}$/.test(value);
const denied=()=>json({error:'invalid'},401);

export async function readAccount(db) {
  return db.prepare('SELECT username,salt,verifier FROM owner_account WHERE id=1').first();
}

// The browser runs PBKDF2-SHA256 before transport. Only a one-way verifier
// lives in D1. HMAC verification uses the native constant-time comparison.
async function signingKey(secret,usage) {
  return crypto.subtle.importKey('raw',toBytes(secret),{name:'HMAC',hash:'SHA-256'},false,[usage]);
}
function context(username,salt) {
  return utf8(site+'/admin/password/v1\n'+salt+'\n'+username);
}
async function verify(account,username,secret) {
  if (!validKey(secret)||typeof username!=='string'||username.length>100) return false;
  const key=await signingKey(secret,'verify');
  const match=await crypto.subtle.verify('HMAC',key,toBytes(account.verifier),context(username,account.salt));
  return match && username===account.username;
}

// Reserve before checking to avoid parallel login races. Only short-lived
// hashed source identifiers are retained. Successful logins clear that bucket.
async function reserve({request,db,now}) {
  const source=request.headers.get('CF-Connecting-IP')||'unknown';
  const digest=await crypto.subtle.digest('SHA-256',utf8('owner-rate|'+source));
  const bucket=hex(new Uint8Array(digest));
  const [,result]=await db.batch([
    db.prepare('DELETE FROM owner_attempts WHERE ts<=?').bind(now-600),
    db.prepare('INSERT INTO owner_attempts(bucket,ts) SELECT ?,? WHERE '+
      '(SELECT count(*) FROM owner_attempts WHERE bucket=?)<5 AND (SELECT count(*) FROM owner_attempts)<50')
      .bind(bucket,now,bucket)
  ]);
  return result.meta.changes===1?bucket:null;
}

export async function passwordLogin(ctx,issue) {
  const {db,data}=ctx;
  if(!validKey(data.secret))return denied();
  const account=await readAccount(db);
  if(!account)return denied();
  const bucket=await reserve(ctx);
  if(!bucket)return json({error:'limited'},429);
  if(!await verify(account,data.username,data.secret))return denied();
  await db.prepare('DELETE FROM owner_attempts WHERE bucket=?').bind(bucket).run();
  return issue(account);
}

export async function changePassword(ctx) {
  const {db,data}=ctx;
  const account=await readAccount(db);
  if(!account||!validSalt(data.newSalt)||!validKey(data.newSecret)||account.salt===data.newSalt)return json({error:'invalid'},400);
  const bucket=await reserve(ctx);
  if(!bucket)return json({error:'limited'},429);
  if(!await verify(account,account.username,data.secret))return json({error:'incorrect'},403);
  const next=await signingKey(data.newSecret,'sign');
  const verifier=hex(new Uint8Array(await crypto.subtle.sign('HMAC',next,context(account.username,data.newSalt))));
  const [updated]=await db.batch([
    db.prepare('UPDATE owner_account SET salt=?,verifier=? WHERE id=1 AND verifier=?')
      .bind(data.newSalt,verifier,account.verifier),
    db.prepare('DELETE FROM owner_sessions'),
    db.prepare('DELETE FROM owner_attempts WHERE bucket=?').bind(bucket)
  ]);
  return updated.meta.changes===1?json({ok:true}):denied();
}
// P-256 verification key. Only signatures from the owner's local file are accepted.
export const publicKey = 'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEL1QxeI+oAL5V9rTWDG35LC9K+pQlx6elCr774QKzWCFeRB2rSqjS9xJyTsnFDtfRk4ozHAGSFFQNgF7R0Fqh8w==';

// Temporary migration, callable only with an existing owner session.
export async function installAccount({db,data}) {
  if(typeof data.username!=='string'||!/^[a-zA-Z0-9]{1,64}$/.test(data.username)||!validSalt(data.salt)||!validKey(data.verifier))return json({error:'invalid'},400);
  const r=await db.prepare('INSERT OR IGNORE INTO owner_account(id,username,salt,verifier) VALUES(1,?,?,?)')
    .bind(data.username,data.salt,data.verifier).run();
  return r.meta.changes===1?json({ok:true}):json({error:'exists'},409);
}

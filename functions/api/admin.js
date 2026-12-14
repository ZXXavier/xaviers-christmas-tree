import {endpoint,json,site,week,prune} from '../../lib/records.js';
import {publicKey,installAccount,readAccount,passwordLogin} from '../../lib/owner.js';

const cookieName='__Host-tree-owner', lifetime=3600, pageSize=20;
const bytes=value=>Uint8Array.from(atob(value),c=>c.charCodeAt(0));
const hex=array=>Array.from(array,b=>b.toString(16).padStart(2,'0')).join('');
const cookie=(token,age)=>cookieName+'='+token+'; Max-Age='+age+'; Path=/; Secure; HttpOnly; SameSite=Strict';
const encode=value=>new TextEncoder().encode(value);
async function digest(token) {
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256',encode(publicKey+'|'+token))));
}
const signedOut=now=>json({signedIn:false,now},401,cookie('',0));

async function login({db,data,now}) {
  const {issued,nonce,signature}=data;
  if (!Number.isSafeInteger(issued)||issued>now+5||issued<now-90||
      typeof nonce!=='string'||!/^[0-9a-f]{64}$/.test(nonce)||
      typeof signature!=='string'||!/^[A-Za-z0-9+/]{86}==$/.test(signature)) return signedOut(now);
  const key=await crypto.subtle.importKey('spki',bytes(publicKey),{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
  const message=encode(site+'/admin\n'+issued+'\n'+nonce);
  const valid=await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,bytes(signature),message);
  if (!valid) return signedOut(now);
  const token=hex(crypto.getRandomValues(new Uint8Array(32)));
  const expires=now+lifetime;
  const [,result]=await db.batch([
    db.prepare('DELETE FROM owner_sessions WHERE expires<=?').bind(now),
    db.prepare('INSERT OR IGNORE INTO owner_sessions(digest,nonce,expires) VALUES(?,?,?)')
      .bind(await digest(token),nonce,expires)
  ]);
  if (result.meta.changes!==1) return signedOut(now);
  return json({signedIn:true,expires,now},200,cookie(token,lifetime));
}

async function issue({db,now},account) {
  const token=hex(crypto.getRandomValues(new Uint8Array(32)));
  const nonce=hex(crypto.getRandomValues(new Uint8Array(32)));
  const expires=now+lifetime;
  const [,result]=await db.batch([
    db.prepare('DELETE FROM owner_sessions WHERE expires<=?').bind(now),
    db.prepare('INSERT INTO owner_sessions(digest,nonce,expires) SELECT ?,?,? FROM owner_account WHERE id=1 AND verifier=?')
      .bind(await digest(token),nonce,expires,account.verifier)
  ]);
  if(result.meta.changes!==1)return signedOut(now);
  return json({signedIn:true,expires,now},200,cookie(token,lifetime));
}

async function list({db,now,data}) {
  const isVisits=data.tab==='visits';
  if (!isVisits && data.tab!=='wishes') return json({error:'tab'},400);
  const day=data.today, page=data.page, q=data.query;
  if (!Number.isSafeInteger(day)||day<now-93600||day>now+600||
      !Number.isSafeInteger(page)||page<0||page>1000000||
      typeof q!=='string'||q.length>100) return json({error:'invalid'},400);
  const fields=isVisits?'id,ts,ip,country,region,city,device,page':'id,created,name,message';
  const args=isVisits?[now-week]:[];
  let from=isVisits?' FROM visits WHERE ts>?':' FROM wishes WHERE 1=1';
  if (q.trim()) {
    const match=isVisits?"ip||' '||country||' '||region||' '||city":"name||' '||message";
    from+=' AND instr(lower('+match+'),lower(?))>0';
    args.push(q.trim());
  }
  const since=now-week;
  const count=db.prepare('SELECT count(*) AS n'+from);
  const [,stats,places,devices,matching,rows]=await db.batch([
    prune(db,now),
    db.prepare('SELECT (SELECT count(*) FROM wishes) AS wishes,'+
      ' COALESCE((SELECT hits FROM visit_count WHERE id=1),0) AS lifetime,'+
      ' count(*) AS hits, count(DISTINCT ip) AS ips FROM visits WHERE ts>=?').bind(day),
    db.prepare('SELECT country,city,count(*) AS hits FROM visits WHERE ts>? GROUP BY country,city ORDER BY hits DESC,city LIMIT 5').bind(since),
    db.prepare('SELECT device,count(*) AS hits FROM visits WHERE ts>? GROUP BY device ORDER BY hits DESC').bind(since),
    args.length?count.bind(...args):count,
    db.prepare('SELECT '+fields+from+' ORDER BY id DESC LIMIT ? OFFSET ?').bind(...args,pageSize,page*pageSize)
  ]);
  return json({stats:stats.results[0],places:places.results,devices:devices.results,
    total:matching.results[0].n,items:rows.results,pageSize,now});
}

async function admin(ctx) {
  const {db,data,request,now}=ctx;
  if (data.action==='login') return login(ctx);
  if (data.action==='password') return passwordLogin(ctx,account=>issue(ctx,account));
  const token=/(?:^|;\s*)__Host-tree-owner=([a-f0-9]{64})(?:;|$)/.exec(request.headers.get('Cookie')||'')?.[1];
  const proof=token?await digest(token):null;
  const session=proof && await db.prepare('SELECT expires FROM owner_sessions WHERE digest=? AND expires>? AND revoked=0')
    .bind(proof,now).first();
  if (data.action==='session') return json({signedIn:!!session,expires:session?.expires,now,salt:(await readAccount(db))?.salt||null});
  if (!session) return signedOut(now);
  if (data.action==='installAccount') return installAccount(ctx);
  if (data.action==='logout') {
    // Keep the nonce until expiry so the login signature cannot be replayed.
    await db.prepare('UPDATE owner_sessions SET revoked=1 WHERE digest=?').bind(proof).run();
    return json({signedIn:false},200,cookie('',0));
  }
  if (data.action==='list') return list(ctx);
  if (data.action==='removeWish') {
    if (!Number.isSafeInteger(data.id)||data.id<=0||!Number.isSafeInteger(data.created)||
        data.confirm!==true) return json({error:'confirm'},400);
    const removed=await db.prepare('DELETE FROM wishes WHERE id=? AND created=? AND EXISTS '+
      '(SELECT 1 FROM owner_sessions WHERE digest=? AND expires>? AND revoked=0)')
      .bind(data.id,data.created,proof,now).run();
    return removed.meta.changes===1 ? json({ok:true}) : json({error:'missing'},404);
  }
  return json({error:'action'},400);
}
export function onRequest(context) {return endpoint(context,admin)}

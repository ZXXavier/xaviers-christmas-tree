'use strict';
// Shared letters never read the private textarea or its storage key.
window.sharedTree=(()=>{
 const key='xavier.publicWish.withdraw.v1';
 const form=$('shareForm'),input=$('publicLetter'),post=$('shareSubmit'),remove=$('removePublic');
 const readBox=$('postCard'),browse=$('readPane').querySelector('.browse');
 const retry=$('retryPublic'),status=$('publicStatus');
 let letters=[],library=[],index=0,more=false,mine=null,active='private',busy=false,version=0,openedAt=-20;
 const positions=[];
 let latest=0,nextBatch=null,readingOlder=false;
 let requestId=0,lastTotalId=0;
 const text=i18n.text;
 const storage=()=>{try{return localStorage.getItem(key)}catch{return null}};
 function ownerKey(){
  let token=storage();
  if(!/^[a-f0-9]{64}$/.test(token||'')){
   token=Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join('');
   try{localStorage.setItem(key,token)}catch{throw Error('storage')}
   if(storage()!==token)throw Error('storage')
  }
  return token
 }
 function clearKey(token){
  if(storage()===token)try{localStorage.removeItem(key)}catch{}
 }
 async function api(method='GET',body,before){
  const id=++requestId;
  const url='/api/wishes'+(before?'?before='+before:'');
  const control=new AbortController(),timeout=setTimeout(()=>control.abort(),12000);
  try{
   const init={method,cache:'no-store',signal:control.signal,credentials:'omit'};
   if(body){init.headers={'Content-Type':'application/json'};init.body=JSON.stringify(body)}
   const response=await fetch(url,init),data=await response.json();
   if(!response.ok)throw Error(data.error||'offline');
   // A delayed page must not undo a more recent publish or withdrawal.
   if(id>lastTotalId&&Number.isSafeInteger(data.total)&&data.total>=0){
    lastTotalId=id;
    i18n.setWishTotal(data.total)
   }
   return data
  }finally{clearTimeout(timeout)}
 }
 function say(label){
  status.hidden=!label;status.textContent=label?text(label):''
 }
 function showError(err){
  say(['invalid','slow','storage','filtered','missing'].includes(err.message)?err.message:'offline')
 }
 async function refresh(rotate=false){
  if(document.hidden||busy||world.inert)return;
  // Keep the dialog count current without changing its page or interrupting a read.
  if(wishes.open){try{await api()}catch{}return}
  const v=++version;
  try{
   const first=await api();
   if(v!==version||wishes.open)return;
   // New posts take priority. Otherwise cycle through older letters in groups
   // of twelve so every saved wish gets a turn on the branches.
   const newest=first.wishes[0]?.id||0;
   let page=first;
   if(rotate===true&&first.more&&latest===newest&&nextBatch){
    const older=await api('GET',null,nextBatch);
    if(v!==version||wishes.open)return;
    if(older.wishes.length)page=older
   }
   latest=newest;
   nextBatch=page.more?page.wishes[page.wishes.length-1].id:null;
   letters=page.wishes
  }catch{} // Local wishes and the tree work even when the public service is down.
 }
 function pane(name){
  active=name;++version;say('');retry.hidden=true;
  for(const id of ['private','share','read']){
   $(id+'Pane').hidden=name!==id;
   $(id+'Mode').setAttribute('aria-pressed',String(id===name))
  }
  $('confirmRemove').hidden=true;$('withdraw').hidden=false;
  if(!wishes.open)wishes.showModal();
  wishes.scrollTop=0
 }
 function lock(flag){
  busy=flag;
  for(const b of [post,remove,$('keepWish'),$('readMode'),$('shareMode'),$('privateMode')])b.disabled=flag
 }
 function writeCard(prefix,item){
  $(prefix+(prefix==='mine'?'Text':'Message')).textContent=item.message;
  $(prefix+'Name').textContent='— '+(item.name||text('anonymous'))
 }
 function ownerView(item){
  mine=item;form.hidden=!!mine;$('myPost').hidden=!mine;
  $('confirmRemove').hidden=true;$('withdraw').hidden=false;
  if(mine)writeCard('mine',mine);
  say('')
 }
 async function share(){
  if(busy)return;
  pane('share');const token=storage(),v=version;
  if(!token){ownerView(null);return}
  form.hidden=true;$('myPost').hidden=true;say('checking');
  try{
   const data=await api('POST',{action:'mine',token});
   if(v===version)ownerView(data.wish)
  }catch(err){if(v===version)showError(err)}
 }
 function showLetter(){
  const item=library[index];
  $('toShare').hidden=false;
  readBox.hidden=!item;$('noWishes').hidden=!!item;
  if(item)writeCard('post',item);
  browse.hidden=library.length<2&&!more&&!readingOlder;
  $('newer').disabled=index===0&&!readingOlder;
  $('older').disabled=index>=library.length-1&&!more;
  say('')
 }
 async function read(id){
  if(busy)return;
  closePalette();pane('read');const v=version;
  readBox.hidden=browse.hidden=$('noWishes').hidden=$('toShare').hidden=true;say('checking');
  try{
   let data=await api();if(v!==version)return;
   readingOlder=!!(id&&data.more&&id<data.wishes[data.wishes.length-1].id);
   if(readingOlder){
    data=await api('GET',null,id+1);
    if(v!==version)return
   }
   letters=library=data.wishes;more=data.more;
   index=id?library.findIndex(w=>w.id===id):0;
   if(index<0){index=0;showLetter();say('missing');return}
   showLetter()
  }catch(err){
   if(v!==version)return;
   showError(err);retry.hidden=false;
   retry.onclick=()=>read(id)
  }
 }
 $('newer').onclick=()=>{if(index>0){index--;showLetter()}else if(readingOlder)read()};
 $('older').onclick=async()=>{
  if(index<library.length-1){index++;showLetter();return}
  if(!more)return;
  const v=version;
  $('newer').disabled=$('older').disabled=true;say('checking');
  try{
   const page=await api('GET',null,library[library.length-1].id);
   if(v!==version)return;
   more=page.more;library=library.concat(page.wishes);
   if(index+1<library.length)index++;showLetter()
  }catch(err){if(v===version){showLetter();showError(err)}}
 };
 $('privateMode').onclick=()=>openWish();
 $('readMode').onclick=$('lettersButton').onclick=()=>read();
 $('toShare').onclick=$('shareMode').onclick=share;
 input.oninput=()=>{$('publicCount').textContent=input.value.length+' / 60';say('')};
 form.onsubmit=async e=>{
  e.preventDefault();
  if(busy||active!=='share'||!wishes.open||form.hidden)return;
  const message=input.value.trim(),name=$('nickname').value.trim();
  if(!message){say('invalid');input.focus();return}
  lock(true);say('posting');const v=++version;
  try{
   const token=ownerKey();
   const data=await api('POST',{action:'publish',public:true,token,message,name,website:form.elements.website.value});
   mine=data.wish;
   if(data.existing){if(v===version){ownerView(mine);say('already')}return}
   form.reset();$('publicCount').textContent='0 / 60';
   letters=[mine,...letters.filter(w=>w.id!==mine.id)].slice(0,12);
   if(v===version&&wishes.open)wishes.close();
   angle=0;velocity=0;wantZoom=1;freeze=t+13;openedAt=t;
   wave=t;waveY=510;retireHint();scatter(X,Y-510*S,64,174,t+.8);bells([72,76,79,84],.13);
   notice('publicDone')
  }catch(err){if(v===version)showError(err);else notice('offline')}
  finally{lock(false)}
 };
 $('withdraw').onclick=()=>{$('withdraw').hidden=true;$('confirmRemove').hidden=false;$('keepWish').focus()};
 $('keepWish').onclick=()=>{$('confirmRemove').hidden=true;$('withdraw').hidden=false;$('withdraw').focus()};
 remove.onclick=async()=>{
  if(!mine||busy||active!=='share'||$('confirmRemove').hidden)return;
  const token=storage(),id=mine.id;if(!token){say('storage');return}
  lock(true);say('removing');const v=++version;
  try{
   await api('DELETE',{token,id});clearKey(token);mine=null;
   letters=letters.filter(item=>item.id!==id);
   if(v===version&&wishes.open)wishes.close();
   notice('withdrawn')
  }catch(err){if(v===version)showError(err)}
  finally{lock(false);refresh()}
 };
 wishes.addEventListener('close',()=>{++version;refresh()});
 document.addEventListener('visibilitychange',refresh);
 window.addEventListener('pageshow',refresh);
 window.addEventListener('storage',e=>{if(e.key===key)refresh()});
 new MutationObserver(refresh).observe(world,{attributes:true,attributeFilter:['inert']});
 setInterval(()=>refresh(true),30000);

 // Paper faces are drawn once. The moving model below has its own corners,
 // thickness and thread, and shares the tree's camera and depth ordering.
 function paper(id,front){
  const el=document.createElement('canvas'),w=el.width=256,h=el.height=128;
  const c=el.getContext('2d'),grain=seed(875+id);
  c.scale(w/320,h/200);c.lineJoin='round';c.lineCap='round';
  c.fillStyle=gradient(c,0,0,260,210,'#f1cc94','#fff5d8','#f2d29a','#ffedc1');c.fillRect(0,0,320,200);
  if(front){
   poly(c,[0,1,150,105,0,200],gradient(c,5,10,55,178,'#b7864d','#fff5d6','#e9b979'));
   poly(c,[320,1,167,105,320,200],gradient(c,315,15,270,178,'#a87645','#ffe9bc','#e0ab65'));
   stroke(c,'M0 199 L145 85 M320 198 L172 83','#85541f99',5);
   poly(c,[0,199,160,79,320,199],gradient(c,115,87,135,194,'#cf9556','#f6d99d','#ffedbf'),'#fff9dc',2);
   c.save();c.shadowBlur=5;c.shadowOffsetY=4;c.shadowColor='#532011c7';
   path(c,'M0 0H320L170 126Q160 134 150 126Z',gradient(c,0,0,40,140,'#fff8df','#fae3ac','#efc486'));c.restore();
   stroke(c,'M8 0L152 118Q160 124 168 118L312 0','#aa6c2d',2.3);
   stroke(c,'M12 0L151 114Q160 121 169 114L308 0','#fffad6',1.5);
   // A wax pool, its raised rim, and a pressed gold snowflake.
   c.save();c.translate(160,115);
   const blob=[];
   for(let i=0;i<60;i++){
    const a=TAU*i/60,r=37+1.8*sin(5*a)+1.45*cos(8*a)+grain()*1.3;
    blob.push(r*cos(a),r*sin(a))
   }
   c.shadowColor='#582517ce';c.shadowBlur=4;c.shadowOffsetY=5;
   poly(c,blob,gradient(c,4,-40,-6,42,'#ff9261','#b51021','#77121d','#410510'));
   c.shadowBlur=0;c.shadowColor='transparent';
   disk(c,0,-2,31,gradient(c,0,-33,0,33,'#590715','#d62925','#ee7b43'));
   disk(c,0,0,26,gradient(c,-15,-24,12,27,'#df322b','#8c0718','#58091a'));
   for(let i=0;i<6;i++){
    stroke(c,'M0 0V-21 M-6 -14 L0 -9 L6 -14','#ffe09a',3.6);c.rotate(PI/3)
   }
   stroke(c,'M-29 -18Q-23 -30 -7 -33','#ffb283',3.3);c.restore()
  }else{
   c.strokeStyle='#9c5d2f';c.lineWidth=2;c.strokeRect(8,8,304,184);
   c.strokeStyle='#94242b';c.lineWidth=6;c.strokeRect(255,19,42,51);
   glint(c,276,44,18,'#992425');
   for(let j=0;j<3;j++)stroke(c,'M60 '+(90+j*22)+'h'+(155-j*18),'#775337a8',3)
  }
  for(let i=0;i<5200;i++){
   c.fillStyle=grain()<.5?'#6b39151c':'#fffbdd35';c.fillRect(grain()*320,grain()*200,1+grain()*2,1)
  }
  c.strokeStyle='#ae713e';c.lineWidth=4;c.strokeRect(0,0,320,200);
  c.fillStyle='#fff7de';c.fillRect(2,2,316,2);
  return {el,w,h,id:spriteList.length+id,external:true,u:0,v:0,U:1,V:1}
 }
 const front=paper(1,true),back=paper(2,false);
 const edge=(()=>{
  const el=document.createElement('canvas');el.width=el.height=16;
  const c=el.getContext('2d');
  c.fillStyle=gradient(c,0,0,16,0,'#945323','#ffdf9b','#c79760','#fff1bf');c.fillRect(0,0,16,16);
  return {el,w:16,h:16,id:spriteList.length+3,external:true,u:0,v:0,U:1,V:1}
 })();

 // Pick actual needle tips near evenly spaced target sites. Each hanger
 // remains fixed to its bough, even if the tree is zoomed or tipped.
 const sites=[[0,510],[-.81,337],[.92,695],[.72,225],[-.83,770],[2.9,530],[2.24,335],[-2.2,715],[-2.95,240],[-1.5,540],[1.58,462],[2.88,824]];
 const tips=grove.filter(o=>o.kind==='fir'&&!o.inside);
 const hangers=sites.map(([a,y],i)=>{
  const r=radius(y),tx=r*sin(a),tz=r*cos(a);
  let score=Infinity,tip;
  for(const b of tips){
   const cost=(tx-b.x)**2+(tz-b.z)**2+1.35*(y+47-b.y)**2;
   if(cost<score){tip=b;score=cost}
  }
  const o={kind:'letter',tip,i,depth:0,theta:Math.atan2(tip.x,tip.z),radius:Math.hypot(tip.x,tip.z)};
  grove.push(o);return o
 });
 let prevTime=t,prevAngle=angle,drift=0,rate=0;
 const stamp=()=>letters.map(w=>w.id).join(',');
 const moving=()=>!quiet&&letters.length&&(t-openedAt<1||abs(drift)+abs(rate)>.002);
 function prepare(){
  positions.length=0;
  const dt=clamp(t-prevTime,0,.12),turn=angle-prevAngle;
  prevAngle=angle;prevTime=t;
  // A damped swing lags behind manual turns, then settles under gravity.
  if(quiet||abs(turn)>1.3){drift=rate=0}
  else{
   drift=clamp(drift-turn*.34,-.32,.32);
   for(let rem=dt;rem>0;rem-=.016){
    const step=min(rem,.016);
    rate-=(drift*58+rate*6.2)*step;drift+=rate*step
   }
  }
  for(const o of hangers){
   const item=letters[o.i];o.item=item;
   if(!item){o.depth=-1000;continue}
   const th=o.theta+angle,sa=sin(th),ca=cos(th),phase=o.i===0&&!quiet?clamp((t-openedAt)/.83):1;
   const flight=1-pow(1-phase,3),time=quiet||render.software?0:t;
   const swing=drift*(.76+.09*(o.i%4))+.022*sin(time*1.42+o.i*2.7);
   const r=max(o.radius+10,radius(o.tip.y-47)+13),dx=47*sin(swing);
   o.phase=phase;o.y=(o.tip.y-47*cos(swing))*flight;
   o.x=(r*sa+dx*ca)*flight;
   o.depth=(r*ca-dx*sa)*flight;
   o.face=th+.115*sin(o.i*2.26)+swing*.55;
   o.roll=.09*sin(o.i*7+.35)+swing;
   o.pitch=.27+.04*cos(o.i*3)+.1*abs(swing);
   o.tx=o.radius*sa;o.tz=o.radius*ca;
   o.facing=ca
  }
 }
 function project(x,y,z){
  const q=4400/(4400-z);
  return {x:X+x*scale*slim*q,y:ground()+((243-y-lift(x,z,y))*q-243+lean*z/4300)*scale}
 }
 function cord(a,b,w,tint,opacity){
  const dx=b.x-a.x,dy=b.y-a.y;
  render.draw(point,(a.x+b.x)/2,(a.y+b.y)/2,Math.hypot(dx,dy)*1.18,w,Math.atan2(dy,dx),opacity,tint)
 }
 function draw(o){
  if(!o.item||o.facing<-.62)return;
  const {face,roll,pitch,x,y,depth:z}=o;
  const sa=sin(face),ca=cos(face),sr=sin(roll),cr=cos(roll),sp=sin(pitch),cp=cos(pitch);
  const alpha=clamp((o.facing+.62)/.35),s=scale*4400/(4400-z);
  const width=(79+4*sin(o.i*5))*(1+.34*sin(PI*o.phase));
  const w=width*.5,h=width*.315,d=1.7;
  // A tangent, a down vector and an outward normal form the envelope frame.
  function vertex(right,down,out){
   const u=right*cr-down*sr,v=down*cr+right*sr,radial=v*sp+out*cp;
   return project(x+ca*u+sa*radial,y-v*cp+out*sp,z-sa*u+ca*radial)
  }
  const center=project(x,y,z),n=cp*(ca*(4400-z)-sa*x)+sp*(243+lean-y);
  const faceWeight=clamp(abs(n)/4400);
  const brightness=clamp(.53+.37*faceWeight+.13*cos(face+.77)+.06*sin(o.i*5),.44,1);
  const tint=[brightness,brightness*.99,brightness*.963];
  const wide=width*s;
  render.draw(soft,center.x+2*s,center.y+6*s,wide*(.52+1.14*faceWeight),wide*1.16,roll,.87*alpha,black);
  if(o.phase>.42){
   const anchor=project(o.tx,o.tip.y,o.tz),opacity=alpha*clamp((o.phase-.42)*3);
   for(const side of [-1,1]){
    const tie=vertex(side*w*.21,-h,0);
    cord(anchor,tie,max(1.3,3.4*s),[.25,.11,.03],opacity);
    cord(anchor,tie,max(.72,1.7*s),[1,.82,.44],opacity)
   }
   render.draw(point,anchor.x,anchor.y,4*s,4*s,0,opacity,[1,.86,.48])
  }
  const p=[vertex(-w,-h,d),vertex(w,-h,d),vertex(w,h,d),vertex(-w,h,d)];
  const b=[vertex(-w,-h,-d),vertex(w,-h,-d),vertex(w,h,-d),vertex(-w,h,-d)];
  function panel(texture,corners,col){
   render.draw(texture,center.x,center.y,wide,wide,0,alpha,col,false,corners)
  }
  // Solid folded edges stay visible as the front rotates out of sight.
  const side=sa>0?0:1,end=sa>0?3:2;
  panel(edge,[b[side],p[side],p[end],b[end]],tint);
  panel(edge,[b[2],p[2],p[3],b[3]],tint);
  if(n>0)panel(front,p,tint);else panel(back,[b[1],b[0],b[3],b[2]],tint);
  if(n>0&&faceWeight>.24){
   const gloss=vertex(-w*.10,h*.01,d+1);
   illuminate(gloss.x,gloss.y,wide*.19,bright,alpha*(.13+.38*pow(clamp(cos(face+.42)),14)),wide*.21,0,shine)
  }
  if(o.facing>.09&&n>400&&o.phase>.75){
   positions.push({x:center.x,y:center.y,r:max(17,wide*.5),rx:max(12,wide*.54*faceWeight),ry:max(15,wide*.37),depth:z,envelope:o.item.id})
  }
 }
 function at(x,y){
  for(let i=positions.length-1;i>=0;i--){
   const p=positions[i];
   if(((p.x-x)/p.rx)**2+((p.y-y)/p.ry)**2>1)continue;
   if(!covered(p,x,y))return p
  }
 }
 return {prepare,draw,stamp,moving,at,read,privatePane:()=>pane('private')};
})();

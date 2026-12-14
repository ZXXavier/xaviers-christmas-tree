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

 // A small folded envelope, tied to the turning tree by a gold hanging loop.
 const note=document.createElement('canvas');note.width=180;note.height=154;
 const ink=note.getContext('2d');ink.lineJoin='round';
 stroke(ink,'M90 54 Q63 7 90 5 Q117 7 90 54','#50310e',5);
 stroke(ink,'M90 54 Q63 7 90 5 Q117 7 90 54','#fff0b6',3);
 ink.shadowColor='#140816c0';ink.shadowBlur=10;ink.shadowOffsetY=5;
 poly(ink,[11,42,169,42,169,139,11,139],gradient(ink,0,35,0,150,'#fffbe1','#efbd75'),'#975423',4);
 ink.shadowBlur=0;ink.shadowOffsetY=0;ink.shadowColor='transparent';
 poly(ink,[13,135,85,78,166,135],gradient(ink,0,72,0,136,'#d67a3a','#fff4c6'),'#c48849',2);
 poly(ink,[12,43,90,107,168,43],gradient(ink,0,45,0,106,'#fff9df','#f6d997'),'#b57138',3);
 disk(ink,90,97,22,gradient(ink,70,80,110,113,'#ff8684','#c81828','#6c0715'));
 disk(ink,90,96,16,'#b60c21');glint(ink,90,96,12,'#fff0ac',1.1);
 const slots=[[0,510],[-.81,337],[.92,695],[.72,225],[-.83,770],[2.9,530],[2.24,335],[-2.2,715],[-2.95,240],[-1.5,540],[1.58,462],[2.88,824]];
 function paint(){
  positions.length=0;if(!letters.length)return;
  f.save();f.globalCompositeOperation='source-over';
  for(let i=0;i<letters.length;i++){
   const [a,y]=slots[i],theta=a+angle,r=radius(y)*1.035+16,z=r*cos(theta);
   if(z<=0)continue;
   const q=4400/(4400-z),phase=i===0&&!quiet?clamp((t-openedAt)/.83):1;
   const b=1-pow(1-phase,3);
   const x=X+b*r*sin(theta)*scale*slim*q;
   const sy=ground()+b*((243-y)*q-243+lean*z/4300)*scale;
   const w=clamp(80*scale*q,24,85)*(1+sin(PI*phase)*.6);
   f.globalAlpha=clamp(z/(r*.34));
   f.save();f.translate(x,sy);f.rotate(.13*sin(a*7)+.046*sin((quiet?0:t)*1.7+i));
   halo(f,0,0,w*.93,['#ffba4d85','#ffbb5a00']);
   f.drawImage(note,-w*.5,-w*.55,w,w*.856);f.restore();
   if(z>r*.18)positions.push({x,y:sy,r:max(19,w*.49),envelope:letters[i].id})
  }
  f.restore()
 }
 function at(x,y){
  return positions.find(p=>Math.hypot(p.x-x,p.y-y)<p.r)
 }
 return {paint,at,read,privatePane:()=>pane('private')};
})();

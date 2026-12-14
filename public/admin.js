'use strict';
(()=>{
 const $=id=>document.getElementById(id);
 const device={phone:'手机',desktop:'电脑',tablet:'平板',other:'其他'};
 const date=new Intl.DateTimeFormat('zh-CN',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
 const country=typeof Intl.DisplayNames==='function'?new Intl.DisplayNames('zh-CN',{type:'region'}):null;
 let tab='visits',page=0,query='',version=0,expires=0,timer,pending=null;
 const text=(id,value)=>{$(id).textContent=value};
 const format=ts=>date.format(ts*1000);
 function node(tag,value,cls) {
   const el=document.createElement(tag);
   if(value!==undefined)el.textContent=value;
   if(cls)el.className=cls;
   return el;
 }
 function locationOf(item,full=false) {
   let name=item.country;
   if(country&&/^[A-Z]{2}$/.test(name))name=country.of(name);
   return [...new Set([item.city||'城市未知',full&&item.region,name].filter(Boolean))].join(' · ');
 }
 async function send(data) {
   const response=await fetch('/api/admin',{method:'POST',credentials:'same-origin',cache:'no-store',
     headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(15000)});
   if(!response.ok)throw new Error(String(response.status));
   return response.json();
 }
 function reset(message='') {
   ++version;
   clearTimeout(timer);expires=0;pending=null;
   $('confirm').close();$('desk').hidden=true;$('gate').hidden=false;
   for(const id of ['records','excerpt','devices','places','stamp','pageInfo','notice','hits','ips','lifetime','wishes'])$(id).replaceChildren();
   $('query').value='';$('passwordBox').close();$('changeForm').reset();$('signin').reset();reveal(false);$('submitLogin').disabled=false;$('logout').disabled=false;
   tab='visits';page=0;query='';
   text('loginStatus',message);
 }
 function enter(session) {
   clearTimeout(timer);
   const duration=(session.expires-session.now)*1000;
   expires=Date.now()+duration;
   timer=setTimeout(()=>reset('登录已过期，请重新登录。'),duration);
   $('gate').hidden=true;$('desk').hidden=false;
   load();
 }
 async function check() {
   try{
     const session=await send({action:'session'});
     if(session.signedIn)enter(session);else reset('仅限网站所有者 · 登录有效期 1 小时');
   }catch{reset('暂时无法连接后台，请刷新后重试。')}
 }
 const hex=a=>Array.from(a,b=>b.toString(16).padStart(2,'0')).join('');
 async function derive(password,salt) {
   if(!/^[a-f0-9]{32}$/.test(salt))throw Error('profile');
   const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);
   const bytes=Uint8Array.from(salt.match(/../g),pair=>parseInt(pair,16));
   const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:bytes,iterations:600000},key,256);
   return hex(new Uint8Array(bits));
 }
 function reveal(visible) {
   $('password').type=visible?'text':'password';
   $('reveal').setAttribute('aria-pressed',String(visible));
   $('reveal').setAttribute('aria-label',visible?'隐藏密码':'显示密码');
   text('reveal',visible?'隐藏':'显示');
 }
 $('reveal').onclick=()=>reveal($('password').type==='password');
 $('signin').onsubmit=async e=>{
   e.preventDefault();
   if($('submitLogin').disabled)return;
   const username=$('username').value.trim(),password=$('password').value;
   $('submitLogin').disabled=true;text('loginStatus','正在验证账号…');
   try{
     const {salt}=await send({action:'session'});
     const secret=await derive(password,salt);
     const session=await send({action:'password',username,secret});
     $('signin').reset();reveal(false);enter(session);
   }catch(err){
     text('loginStatus',err.message==='401'?'账号或密码不正确。':err.message==='429'?'尝试次数过多，请在 10 分钟后重试。':'暂时无法登录，请检查网络后重试。');
     $('password').value='';reveal(false);$('password').focus();
   }finally{$('submitLogin').disabled=false}
 };
 $('editPassword').onclick=()=>{
   $('changeForm').reset();
   text('changeStatus','修改成功后，所有设备都需要重新登录。');
   $('passwordBox').showModal();
 };
 $('cancelChange').onclick=()=>$('passwordBox').close();
 $('passwordBox').onclose=()=>$('changeForm').reset();
 $('passwordBox').oncancel=e=>{if($('savePassword').disabled)e.preventDefault()};
 $('changeForm').onsubmit=async e=>{
   e.preventDefault();
   if($('savePassword').disabled)return;
   const current=$('oldPassword').value,next=$('newPassword').value;
   if(next!==$('againPassword').value)return text('changeStatus','两次输入的新密码不一致。');
   if(current===next)return text('changeStatus','请使用与当前密码不同的新密码。');
   $('savePassword').disabled=$('cancelChange').disabled=true;
   text('changeStatus','正在保存…');
   try{
     const {salt,signedIn}=await send({action:'session'});
     if(!signedIn)return reset('登录已过期，请重新登录。');
     const newSalt=hex(crypto.getRandomValues(new Uint8Array(16)));
     const secret=await derive(current,salt),newSecret=await derive(next,newSalt);
     await send({action:'changePassword',secret,newSecret,newSalt});
     reset('密码已修改，请使用新密码登录。');
   }catch(err){
     if(err.message==='401')return reset('请重新登录。');
     text('changeStatus',err.message==='403'?'当前密码不正确。':err.message==='429'?'尝试次数过多，请在 10 分钟后重试。':'无法确认修改结果，请刷新后再试。');
   }finally{$('savePassword').disabled=$('cancelChange').disabled=false}
 };

 $('logout').onclick=async()=>{
   $('logout').disabled=true;
   try {await send({action:'logout'});reset('已安全退出。')}
   catch(err){if(err.message==='401')return reset('已退出。');$('logout').disabled=false;notice('退出未完成，请检查网络并重试。')}
 };
 function notice(message='') {text('notice',message);$('notice').hidden=!message}
 function removeButton(item) {
   const btn=node('button','删除','danger');
   btn.onclick=()=>{
     pending=item;text('excerpt',(item.name||'匿名')+' · '+format(item.created)+'\n'+item.message);
     $('confirm').showModal();
   };
   return btn;
 }
 $('cancel').onclick=()=>$('confirm').close();
 $('remove').onclick=async()=>{
   if(!pending)return;
   const {id,created}=pending;pending=null;
   $('remove').disabled=true;$('cancel').disabled=true;
   try {
     await send({action:'removeWish',id,created,confirm:true});
     if(expires)await load('心愿已从公开列表删除。');
   }catch(err) {
     if(err.message==='401')reset('登录已过期，请重新登录。');
     else if(err.message==='404')await load('该心愿已被撤回或删除。');
     else notice('未能确认删除结果，请刷新查看。');
   }finally{$('confirm').close();$('remove').disabled=false;$('cancel').disabled=false}
 };
 function summary(id,items,label) {
   const root=$(id);root.replaceChildren();
   for(const item of items) {
     const row=node('div',undefined,'line');
     row.append(node('span',label(item)),node('strong',item.hits.toLocaleString()));
     root.append(row);
   }
   if(!items.length)root.append(node('p','暂无记录','caption'));
 }
 function render(data) {
   const {stats,items,places,devices,total,pageSize,now}=data;
   for(const name of ['hits','ips','lifetime','wishes'])text(name,stats[name].toLocaleString());
   text('stamp',new Date(now*1000).toLocaleTimeString('zh-CN',{hour12:false})+' 更新');
   summary('places',places,item=>locationOf(item));
   summary('devices',devices,item=>device[item.device]||'其他');
   const visits=tab==='visits';
   const headings=visits?['访问时间','IP 地址','城市 / 地区','设备','入口']:['发布时间','昵称','心愿内容','发布 IP','城市 / 地区','操作'];
   const table=node('table',undefined,tab),head=table.createTHead().insertRow(),body=table.createTBody();
   headings.forEach(label=>head.append(node('th',label)));
   for(const item of items) {
     const row=body.insertRow();
     const fields=visits?[format(item.ts),item.ip,locationOf(item,true),device[item.device]||'其他',item.page==='card'?'贺卡':'圣诞树']:
       [format(item.created),item.name||'匿名',item.message,item.wish_id?(item.ip||'未知'):'未记录',
        item.wish_id?locationOf(item,true):'未记录',removeButton(item)];
     fields.forEach((value,i)=>{
       const cell=row.insertCell();cell.dataset.label=headings[i]==='城市 / 地区'?'地区':headings[i];
       if(!visits&&(i===3||i===4)&&!item.wish_id)cell.className='unknown';
       cell.append(value instanceof Node?value:node('span',value));
     });
   }
   $('records').replaceChildren(items.length?table:node('p',query?'没有匹配的记录':visits?'近 7 天还没有访问记录':'暂无公开心愿','empty'));
   const pages=Math.max(1,Math.ceil(total/pageSize));
   text('pageInfo',total.toLocaleString()+' 条 · '+(page+1)+' / '+pages+' 页');
   $('prev').disabled=page===0;$('next').disabled=page+1>=pages;
 }
 async function load(message='') {
   if(!expires||Date.now()>=expires)return reset('请重新登录。');
   const v=++version,visits=tab==='visits';
   document.querySelectorAll('[data-tab]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.tab===tab)));
   text('description',visits?'近 7 天 · 按访问时间倒序':'发布 IP 与估算城市仅站主可见，旧心愿未记录。');
   $('query').placeholder=visits?'搜索 IP、城市或地区':'昵称、心愿、IP 或城市';
   $('next').disabled=$('prev').disabled=$('refresh').disabled=true;
   $('records').replaceChildren();text('pageInfo','加载中…');notice();
   const today=Math.floor(new Date().setHours(0,0,0,0)/1000);
   try {
     const data=await send({action:'list',tab,query,page,today});
     if(v!==version)return;
     if(!data.items.length&&page>0){page=Math.max(0,Math.ceil(data.total/data.pageSize)-1);return load(message)}
     render(data);notice(message);
   }catch(err){
     if(v!==version)return;
     if(err.message==='401')return reset('登录已过期，请重新登录。');
     text('pageInfo','');notice('加载失败，请稍后刷新。');
   }finally{if(v===version)$('refresh').disabled=false}
 }
 document.querySelectorAll('[data-tab]').forEach(el=>el.onclick=()=>{
   tab=el.dataset.tab;page=0;query=$('query').value='';load()
 });
 $('filter').onsubmit=e=>{e.preventDefault();page=0;query=$('query').value.trim();load()};
 $('query').oninput=()=>{if(query&&!$('query').value){query='';page=0;load()}};
 $('refresh').onclick=()=>load();
 $('prev').onclick=()=>{if(page)page--;load()};
 $('next').onclick=()=>{page++;load()};
 window.addEventListener('pagehide',()=>reset());
 window.addEventListener('pageshow',e=>{if(e.persisted)check()});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&expires)check()});
 if(location.origin==='https://christmas.zhangxiaxu.com')check();
 else text('loginStatus','请从 christmas.zhangxiaxu.com/admin 打开。');
})();

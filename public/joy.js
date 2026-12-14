'use strict';
const snow=[],magic=[],embers=[],jets=[],stars=[];
const rng=seed(12242026);
for(let i=0;i<950;i++)snow.push({x:rng(),y:rng(),z:pow(rng(),2.8),p:rng()*TAU,d:rng()});
for(let i=0;i<520;i++)magic.push({x:rng(),y:rng(),p:rng()*TAU,d:rng(),z:rng(),a:rng()});
for(let i=0;i<55;i++)stars.push({x:rng(),y:rng()*.65,p:rng()*TAU,size:3+rng()*11});
const sparkleStamp=sprite(72,c=>halo(c,36,36,36,['#fffffa',[.08,'#ffefc3'],[.17,'#ffd39399'],[.4,'#ffc05438'],'#ffab3300'])).el;
const frostStamp=sprite(64,c=>halo(c,32,32,32,['#fff','#e2f3ffe0','#ddf1ff74','#ddefff00'])).el;
const dotStamp=sprite(48,c=>halo(c,24,24,24,['#fff','#fffffffc','#ecf8ffdf','#d6edff00'])).el;
const glowStamp=schemes.map(s=>sprite(80,c=>halo(c,40,40,40,['#fff',[.1,s.c],[.19,s.e+'9f'],[.38,s.d+'42'],s.d+'00'])).el);
let snowAlpha=1,trailTime=0,lastTime=0,freeze=-10;
function stamp(img,x,y,w,alpha=1){
 f.globalAlpha=clamp(alpha);f.drawImage(img,x-w*.5,y-w*.5,w,w)
}
function effects(){
 f.clearRect(0,0,W,H);const sch=schemes[mode],q=quiet?0:t,sceneR=scale*slim;
 const pivot=ground();
 f.globalCompositeOperation='lighter';
 for(const p of stars){
  const x=p.x*W,y=p.y*H,a=pow(.5+.5*sin(p.p+q*1.07),4);
  if(y<topY+60 || abs(x-X)>(y-topY)*.47)stamp(shine.el,x,y,p.size*(1+.6*a),.08+.78*a)
 }
 // Animate point highlights independently on devices with software compositing.
 if(render.software){
  if(t-flareTime<2.8){
   const lift=1-(t-flareTime)/2.8;
   stamp(glowStamp[mode],X,topY,scale*(620-180*lift),lift);
   stamp(shine.el,X,topY,scale*530,lift)
  }
  if(t-wave<2.15||t-changing<1.65||t-flareTime<2.8){
   for(const o of grove){
    if(o.kind!=='light'||o.depth<0)continue;
    const dist=abs(abs(waveY-o.y)-(t-wave)*530);
    const flash=clamp(1-dist/135)+clamp(1-(t-changing)/1.65)*.52;
    if(flash>.01){
     stamp(glowStamp[mode],o.sx,o.sy,scale*o.size*14,flash);
     if(o.phase>.6)stamp(shine.el,o.sx,o.sy,scale*o.size*10,flash*.84)
    }
   }
  }
  if(!quiet)stamp(shine.el,X,topY,scale*(155+35*sin(q*2.2)),.33+.17*sin(q*2.2));
  for(const h of hit){
   const o=h[3];if(o.kind==='gift')continue;
   const z=max(0,sin(q*1.7+o.ph))**12;
   if(z>.01)stamp(shine.el,h[0]-h[2]*.29,h[1]-h[2]*.35,h[2]*3.6,z*.87)
  }
 }
 // Passing meteors, independent of the snow switch.
 for(let i=0;i<2;i++){
  const k=((q+5.9+i*6.7)%16.8)/1.65;
  if(k>=1||quiet)continue;
  const x=W*(i?.36-k*.3:1.02-k*.31),y=H*(i?.05+.19*k:.01+.23*k);
  const dx=W*.085,dy=H*(i?.053:.063);
  f.globalAlpha=.78*sin(PI*k);f.strokeStyle=gradient(f,x,y,x+dx,y-dy,'#ffeace','#adceff00');
  f.lineWidth=1.2;f.beginPath();f.moveTo(x,y);f.lineTo(x+dx,y-dy);f.stroke();
  stamp(shine.el,x,y,16,f.globalAlpha)
 }
 for(const p of magic){
  const life=(p.p/TAU+q*(.026+.04*p.z))%1,flash=.4+.6*pow(.5+.5*cos(q*(1.77+2.7*p.z)+p.p),3);
  const y3=life*1080,r=radius(y3);
  let x=X+((p.x>.5?1:-1)*(r*(.7+p.a*.47)+130*p.z*p.z)+sin(p.p+q*.7)*24)*sceneR;
  let y=pivot-y3*scale+sin(p.p+q*.36)*28*scale;
  let light=sin(life*PI)*flash*(.45+p.d*.7);
  if(p.y<.19){
   const a=p.x*TAU+q*(.092+p.z*.072),b=400+175*p.z;
   x=X+cos(a)*b*sceneR;y=pivot+(sin(a)*b*.084-7-p.d*17+5*sin(q+p.p))*scale;light=flash*.85
  }
  if(p.y>.95){x=X+(p.a-.5)*scale*366;y=topY+(p.d-.5)*scale*245+sin(p.p+q*.73)*14;light=flash}
  const width=(4+p.d**3*22)*min(scale*1.54,1.35);
  stamp(glowStamp[mode],x,y,width,light);
  if(p.d>.88&&flash>.58)stamp(shine.el,x,y,width*1.46,light*.91)
 }
 if(snowAlpha>.002){
  const count=min(snow.length,floor(W*H/1760+125));
  for(let i=0;i<count;i++){
   const p=snow[i],z=p.z,r=(.8+z*2.8)*(1+.25*sin(p.p+q*.91));
   const y=((p.y*(H+60)+q*(.82+p.d*.35)*(11+z*42))%(H+60))-30;
   const x=((p.x*(W+96)+sin(q*(.33+p.d*.41)+p.p)*(7+z*18)+q*(3+p.d*5+z*5)+55)%(W+96))-48;
   let light=(.36+p.d*.45)*snowAlpha;
   if(y<Y&&y>topY&&abs(x-X)<(y-topY)*.4)light*=.45;
   if(z>.84)stamp(frostStamp,x,y,r*(3.4+4.2*(p.d**3)),light*.61);
   else{stamp(dotStamp,x,y,2.16*r,light);if(z>.55)stamp(frostStamp,x,y,r*5,light*.47)}
  }
 }
 for(let i=embers.length-1;i>=0;i--){
  const p=embers[i],e=t-p.start,k=e/p.life;
  if(e<0)continue;
  if(k>1){embers.splice(i,1);continue}
  const drag=(1-Math.exp(-1.56*e))*.641,fade=pow(1-k,.85)*(.73+.27*sin(e*16+p.h));
  const x=p.x+drag*p.vx,y=p.y+drag*p.vy+p.gravity*e*e;
  const s=p.size*(1-.67*k);
  if(p.tail){
   const l=max(0,e-.072),dd=(1-Math.exp(-l*1.56))*.641;
   f.globalAlpha=.66*fade;f.strokeStyle=p.color;f.lineWidth=max(.58,s*.073);f.beginPath();f.moveTo(p.x+dd*p.vx,p.y+dd*p.vy+p.gravity*l*l);f.lineTo(x,y);f.stroke()
  }
  stamp(p.img,x,y,s,fade);if(p.h>5.64)stamp(shine.el,x,y,s*1.56,fade)
 }
 for(let i=jets.length-1;i>=0;i--){
  const p=jets[i],k=(t-p.t)/p.d;
  if(k<0)continue;if(k>1){jets.splice(i,1);continue}
  const dx=p.x-X,dy=p.y-Y;
  for(let j=0;j<30;j++){
   const n=max(0,k-.0053*j),x=X+n*dx,y=Y+dy*(1-(1-n)**1.63);
   stamp(sparkleStamp,x,y,16-j*.4,(1-j/30)*.81)
  }
 }
 const u=t-flareTime;
 if(u>=0&&u<3.25&&!quiet){
  for(let j=0;j<3;j++)for(let i=0;i<145;i++){
   const k=(u-j*.157)/2.42-i*.00185;
   if(k<=0||k>1)continue;
   const angle=k*4.5*PI+j*2.09,R=(500-416*k)*sceneR;
   const x=X+R*sin(angle),y=pivot-1090*scale*k+cos(angle)*29*scale;
   stamp(glowStamp[mode],x,y,(j?14:21)*(1-.67*i/145),sin(PI*k)*(.92-.8*i/145))
  }
 }
 f.globalCompositeOperation='source-over';f.globalAlpha=1
}
function scatter(x,y,count,speed,start=t,fire=false,idx=mode){
 const s=schemes[idx];
 for(let i=0;i<(quiet?min(9,count):count);i++){
  const a=random()*TAU,v=pow(random(),.45)*speed*(quiet?.3:1),warm=random()>.42;
  embers.push({x,y,vx:cos(a)*v,vy:sin(a)*v-(fire?speed*.05:speed*.43),start:start+.042*random(),life:(.72+random()*.83)*(fire?1.45:1),gravity:fire?44:85,tail:fire,h:random()*TAU,size:6+random()*(fire?12:20),color:warm?s.e:s.a,img:warm?glowStamp[idx]:idx===0?sparkleStamp:frostStamp})
 }
 if(embers.length>2100)embers.splice(0,embers.length-2100)
}
function blossom(){
 closePalette();retireHint();
 if(zoom>1.1||wantZoom>1.1)wantZoom=1;
 flareTime=t;wave=t;waveY=1040;jets.length=0;
 scatter(X,max(topY,65),150,240,t,false,mode);
 if(!quiet){
  [[.23,.29,.12],[.78,.24,.48],[.13,.45,1.13],[.84,.41,1.6],[.34,.17,2.11],[.67,.16,2.55],[.5,.125,3]].forEach(([a,b,d],i)=>{
   const x=W*a,y=H*b,idx=[mode,mode,2,1,mode,3,mode][i],duration=.62+random()*.23;
   jets.push({x,y,t:t+d,d:duration});
   scatter(x,y,115,min(min(W,H)*.57,460)*(.75+.4*random()),t+d+duration,true,idx)
  })
 }
 bells([67,71,74,79,83,86,91],.105)
}
let timer=0,cue=false;
function retireHint(){cue=true;$('hint').classList.add('hidden')}
function notice(txt){
 $('note').textContent=txt;$('note').classList.add('show');$('hint').classList.add('hidden');
 clearTimeout(timer);timer=setTimeout(()=>{$('note').classList.remove('show');if(!cue)$('hint').classList.remove('hidden')},2400)
}
function closePalette(){
 $('palette').setAttribute('aria-expanded','false');$('colors').hidden=true;
 if(!cue&&!$('note').classList.contains('show'))$('hint').classList.remove('hidden')
}
function toggleBtn(id,val,label){
 const el=$(id);el.setAttribute('aria-pressed',String(val));el.title=label;el.setAttribute('aria-label',label)
}
schemes.forEach((colors,i)=>{
 const btn=document.createElement('button'),paint=document.createElement('b');
 paint.style.setProperty('--swatch','linear-gradient(133deg,'+colors.c+' 8%,'+colors.b+' 41%,'+colors.a+' 75%)');
 btn.append(paint,colors.name);btn.setAttribute('aria-pressed',String(mode===i));$('colors').append(btn);
 btn.onclick=()=>{
  mode=i;changing=t;wave=t;waveY=40;closePalette();
  [...$('colors').children].forEach((k,j)=>k.setAttribute('aria-pressed',String(i===j)));
  scatter(X,Y-390*scale,55,300);bells([72,76,79,84],.116)
 }
});
$('palette').onclick=()=>{
 if(!$('colors').hidden){closePalette();return}
 $('note').classList.remove('show');$('hint').classList.add('hidden');$('palette').setAttribute('aria-expanded','true');$('colors').hidden=false
};
$('spark').onclick=blossom;
$('snow').onclick=()=>{closePalette();snowing=!snowing;toggleBtn('snow',snowing,snowing?'关闭飘雪':'开启飘雪')};
if(navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches)$('scaleHint').textContent='双指缩放';
let focusMode=false;
function fullState(flag){
 focusMode=flag;$('full').title=flag?'退出全屏':'全屏欣赏';$('full').setAttribute('aria-label',$('full').title);
 $('full').querySelector('path').setAttribute('d',flag?'M4 8.5h4.5V4M20 8.5h-4.5V4M4 15.5h4.5V20M20 15.5h-4.5V20':'M8.5 4H4v4.5M15.5 4H20v4.5M8.5 20H4v-4.5M15.5 20H20v-4.5');
 world.classList.toggle('immersed',flag)
}
document.addEventListener('fullscreenchange',()=>fullState(!!document.fullscreenElement));
$('full').onclick=async()=>{
 closePalette();
 if(focusMode){if(document.fullscreenElement)await document.exitFullscreen();else fullState(false);return}
 try{await document.documentElement.requestFullscreen()}catch{fullState(true)}
};
// A music box arrangement of a traditional carol, voiced with bell partials.
let audio,mix,playing=false,scheduler,nextBeat=0,beat=0;
const tune=[
 [67,2],[72,2],[72,1],[74,1],[72,1],[71,1],[69,2],[69,2],[69,2],
 [74,2],[74,1],[76,1],[74,1],[72,1],[71,2],[67,2],[67,2],
 [76,2],[76,1],[77,1],[76,1],[74,1],[72,2],[69,2],[67,1],[67,1],
 [69,2],[74,2],[71,2],[72,4],[67,2],[72,2],[72,2],[72,2],[71,4],[71,2],
 [72,2],[71,2],[69,2],[67,4],[74,2],[76,2],[74,1],[74,1],[72,1],[72,1],
 [79,2],[67,2],[67,1],[67,1],[69,2],[74,2],[71,2],[72,8]
];
const chord=[48,53,50,55,52,53,55,48,48,55,53,55,48,53,55,48];
function bell(n,when,level=.062,decay=1.5){
 const hz=440*pow(2,(n-69)/12);
 for(const [p,a,h] of [[1,1,1],[2.003,.29,.71],[3.01,.09,.41],[5.09,.045,.26]]){
  const o=audio.createOscillator(),g=audio.createGain();
  o.frequency.value=hz*p;const len=decay*h;
  g.gain.setValueAtTime(.00001,when);g.gain.exponentialRampToValueAtTime(level*a,when+.012);g.gain.exponentialRampToValueAtTime(.00001,when+len);
  o.connect(g);g.connect(mix);o.start(when);o.stop(when+len+.03)
 }
}
function bells(notes,spacing){
 if(!playing)return;
 notes.forEach((n,i)=>bell(n,audio.currentTime+.01+i*spacing,.044,1.62))
}
let units=0;
function schedule(){
 while(playing&&nextBeat<audio.currentTime+.36){
  const [n,d]=tune[beat],unit=.261;
  bell(n,nextBeat,.058,1.91);bell(n+12,nextBeat+.012,.011,1.08);
  for(let i=0;i<d;i++){
   const pos=units+i-2,mod=pos%6,bass=chord[floor(pos/6)%16];
   if(pos>=0&&mod%2===0)bell(bass+[0,0,7,0,12,0][mod],nextBeat+unit*i,.035,2.24)
  }
  nextBeat+=d*unit;units+=d;
  if(++beat===tune.length){beat=units=0;nextBeat+=.88}
 }
}
$('music').onclick=async()=>{
 closePalette();
 if(playing){playing=false;clearInterval(scheduler);mix.gain.setTargetAtTime(.00001,audio.currentTime,.055);setTimeout(()=>{if(!playing)audio.suspend()},330)}
 else{
  try{
   if(!audio){audio=new (window.AudioContext||window.webkitAudioContext)();mix=audio.createGain();mix.connect(audio.destination)}
   await audio.resume();mix.gain.cancelScheduledValues(audio.currentTime);mix.gain.setValueAtTime(.76,audio.currentTime);
   playing=true;nextBeat=audio.currentTime+.08;beat=units=0;schedule();scheduler=setInterval(schedule,170)
  }catch{notice('浏览器暂时无法播放音乐');return}
 }
 toggleBtn('music',playing,playing?'暂停圣诞音乐':'播放圣诞音乐');$('music').classList.toggle('playing',playing)
};
document.addEventListener('visibilitychange',()=>{
 lastTime=0;
 if(playing){
  if(document.hidden){audio.suspend();clearInterval(scheduler)}
  else{audio.resume();nextBeat=audio.currentTime+.09;scheduler=setInterval(schedule,170)}
 }
});
// Wishes never leave the browser.
const wishes=$('wishes'),letter=$('letter'),wishKey='noel.lumiere.mywish.v1';
try{wishText=localStorage.getItem(wishKey)||''}catch{$('privacy').textContent='本次心愿仅在页面打开期间可见'}
function openWish(edit=false){
 closePalette();const write=!wishText||edit;
 $('wishForm').hidden=!write;$('keepsake').hidden=write;
 $('message').textContent=wishText;
 if(write){letter.value=wishText;letter.oninput()}
 if(!wishes.open)wishes.showModal();
 if(write)letter.focus()
}
$('wish').onclick=()=>openWish();$('rewrite').onclick=()=>openWish(true);
letter.oninput=()=>{$('count').textContent=letter.value.length+' / 60';letter.setCustomValidity(letter.value&&!letter.value.trim()?'请写下你的心愿':'')};
$('wishForm').onsubmit=e=>{
 e.preventDefault();wishText=letter.value.trim();if(!wishText)return;
 let stored=false;try{localStorage.setItem(wishKey,wishText);stored=true}catch{}
 wishes.close();angle=0;velocity=0;freeze=t+14;wantZoom=1;flying=t;retireHint();
 wave=t;waveY=50;scatter(X,Y-640*S,76,170,t+.93);bells([72,76,79,83,84],.14);
 notice(stored?'轻触树上的爱心，重温心愿':'心愿已挂上，仅在本次打开时保留')
};
$('remove').onclick=()=>{
 try{localStorage.removeItem(wishKey)}catch{}
 wishText='';wishes.close();notice('已摘下心愿')
};
document.querySelectorAll('dialog').forEach(d=>{
 d.querySelector('.close').onclick=()=>d.close();
 d.onclick=e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}}
});
$('photo').onclick=()=>{
 closePalette();const out=document.createElement('canvas');out.width=land.width;out.height=land.height;
 const p=out.getContext('2d');drawScene(true);effects();
 for(const layer of [land,scene,fx])p.drawImage(layer,0,0);
 const rect=$('greeting').getBoundingClientRect();p.scale(D,D);p.shadowBlur=9;p.shadowColor='#02081b';p.drawImage($('greeting'),rect.x,rect.y,rect.width,rect.height);
 const showPhoto=url=>{
  if($('card').src.startsWith('blob:'))URL.revokeObjectURL($('card').src);
  $('card').src=url;$('download').href=url;
  $('saveHint').textContent=navigator.maxTouchPoints?'也可以长按照片保存到相册':'也可以右键点击照片，选择“图片另存为”';
  if(!$('snapshot').open)$('snapshot').showModal();
 };
 $('flash').classList.add('shot');setTimeout(()=>$('flash').classList.remove('shot'),500);
 out.toBlob(blob=>showPhoto(blob?URL.createObjectURL(blob):out.toDataURL('image/png')),'image/png')
};
$('retry').onclick=()=>$('snapshot').close();
// Pointer capture keeps mouse, pen, and multi-touch orbits on the same path.
let pinch=0,lastTap=-10,previousTap=[0,0],giftSequence=0;
const greetings=['愿你今夜好梦，明早有惊喜','愿每一场雪，都带来好消息','愿你想见的人，刚好也想见你','愿你新的一年，自由又闪亮','圣诞快乐，愿你被温柔以待'];
function at(x,y){
 if(Math.hypot(x-X,y-topY)<max(28,scale*89))return 'top';
 if(wishPos&&Math.hypot(x-wishPos[0],y-wishPos[1])<max(23,wishPos[2]*.61))return 'heart';
 let target=null,closest=1;
 for(const h of hit){
  const u=Math.hypot(x-h[0],y-h[1])/max(h[2],16);
  if(u<closest){closest=u;target=h}
 }
 return target
}
function tap(x,y){
 const obj=at(x,y);retireHint();
 if(obj==='top'){blossom();return}
 if(obj==='heart'){openWish();return}
 if(t-lastTap<.34&&Math.hypot(x-previousTap[0],y-previousTap[1])<32){
  wantZoom=wantZoom>1.1?1:1.39;lastTap=-10;return
 }
 lastTap=t;previousTap=[x,y];wave=t;waveY=clamp((ground()-y)/scale,0,997);
 if(obj){
  x=obj[0];y=obj[1];
  if(obj[3].kind==='gift'){
   notice(greetings[giftSequence++%greetings.length]);scatter(x,y,94,285);bells([67,72,76,79],.101);return
  }
 }
 scatter(x,y,46,201);bells([72+[0,2,4,7,9,12][floor(waveY*.0058)]],0)
}
function distance(){const [a,b]=touches.values();return max(1,Math.hypot(a.x-b.x,a.y-b.y))}
scene.addEventListener('pointerdown',e=>{
 if(e.pointerType==='mouse'&&e.button!==0)return;
 const dismissed=!$('colors').hidden;closePalette();
 scene.setPointerCapture(e.pointerId);freeze=t+6;velocity=0;
 const x=e.clientX,y=e.clientY;
 touches.set(e.pointerId,{x,y,x0:x,y0:y,moved:dismissed,time:e.timeStamp});
 if(touches.size>=2){pinch=distance();touches.forEach(p=>p.moved=true)}
});
scene.addEventListener('pointermove',e=>{
 const x=e.clientX,y=e.clientY,p=touches.get(e.pointerId);
 if(!p){
  if(e.pointerType==='mouse')scene.style.cursor=at(x,y)?'pointer':'grab';
  return
 }
 const dx=x-p.x,dy=y-p.y,dt=max(8,e.timeStamp-p.time);p.x=x;p.y=y;p.time=e.timeStamp;
 if(touches.size>=2){
  const d=distance();wantZoom=clamp(wantZoom*d/pinch,.69,1.85);pinch=d;retireHint();return
 }
 if(Math.hypot(x-p.x0,y-p.y0)>5)p.moved=true;
 if(!p.moved)return;
 retireHint();scene.style.cursor='grabbing';
 const turn=dx/max(90,scale*319);angle+=turn;velocity=velocity*.44+.56*clamp(turn*1000/dt,-4,4);
 wantLean=clamp(wantLean+dy*2.2,-200,200);freeze=t+6;
 if(!quiet&&e.timeStamp-trailTime>21){trailTime=e.timeStamp;scatter(x,y,3,49)}
});
function release(e){
 const p=touches.get(e.pointerId);if(!p)return;
 touches.delete(e.pointerId);if(!touches.size){wantLean=0;freeze=t+6;scene.style.cursor='grab'}
 if(!p.moved&&e.type==='pointerup')tap(e.clientX,e.clientY);else if(e.timeStamp-p.time>120)velocity=0
}
for(const event of ['pointerup','pointercancel','lostpointercapture'])scene.addEventListener(event,release);
scene.addEventListener('wheel',e=>{
 e.preventDefault();wantZoom=clamp(wantZoom*Math.exp(-e.deltaY*(e.deltaMode ? .024 : .0011)),.69,1.85);
 retireHint();freeze=t+4
},{passive:false});
document.addEventListener('keydown',e=>{
 if(wishes.open||$('snapshot').open||e.ctrlKey||e.metaKey)return;
 if(e.key==='Escape'){closePalette();if(focusMode&&!document.fullscreenElement)fullState(false);return}
 if(e.target!==scene&&e.target!==document.body)return;
 switch(e.key){
  case 'ArrowLeft':angle-=.14;break;
  case 'ArrowRight':angle+=.14;break;
  case '=':case '+':case 'ArrowUp':wantZoom=min(1.85,wantZoom+.12);break;
  case '-':case 'ArrowDown':wantZoom=max(.69,wantZoom-.12);break;
  case '0':case 'Home':wantZoom=1;angle=0;break;
  case ' ':case 'Enter':blossom();break;
  default:return
 }
 retireHint();freeze=t+7;e.preventDefault()
});
function frame(now){
 requestAnimationFrame(frame);
 if(document.hidden||$('snapshot').open||wishes.open){lastTime=0;return}
 if(now-lastTime<(touches.size||abs(velocity)>.12||abs(wantZoom-zoom)>.002?12:quiet?58:30))return;
 const dt=lastTime?min(.24,(now-lastTime)*.001):0;lastTime=now;t+=dt;
 if(!touches.size){
  angle+=velocity*dt;velocity*=Math.exp(-4.6*dt);
  if(!quiet&&!render.software&&t>freeze)angle+=dt*.044*min(1,(t-freeze)*.43)
 }
 lean+=(wantLean-lean)*(1-Math.exp(-dt*10.4));
 zoom+=(wantZoom-zoom)*(1-Math.exp(-dt*14));if(abs(zoom-wantZoom)<.0005)zoom=wantZoom;
 snowAlpha=clamp(snowAlpha+(snowing?1:-1)*dt*2.1);
 drawScene();effects()
}
drawScene();effects();requestAnimationFrame(frame)

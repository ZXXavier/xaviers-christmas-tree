'use strict';
const snow=[],magic=[],embers=[],jets=[],stars=[];
const rng=seed(12242026);
for(let i=0;i<950;i++)snow.push({x:rng(),y:rng(),z:pow(rng(),2.8),p:rng()*TAU,d:rng()});
for(let i=0;i<235;i++)magic.push({x:rng(),y:rng(),p:rng()*TAU,d:rng(),z:rng(),a:rng()});
for(let i=0;i<55;i++)stars.push({x:rng(),y:rng()*.65,p:rng()*TAU,size:3+rng()*11});
const sparkleStamp=sprite(72,c=>halo(c,36,36,36,['#fffffa',[.08,'#ffefc3'],[.17,'#ffd39399'],[.4,'#ffc05438'],'#ffab3300'])).el;
const frostStamp=sprite(64,c=>halo(c,32,32,32,['#fff','#e2f3ffe0','#ddf1ff74','#ddefff00'])).el;
const dotStamp=sprite(48,c=>halo(c,24,24,24,['#fff','#fffffffc','#ecf8ffdf','#d6edff00'])).el;
const glowStamp=schemes.map(s=>sprite(80,c=>halo(c,40,40,40,['#fff',[.1,s.c],[.19,s.e+'9f'],[.38,s.d+'42'],s.d+'00'])).el);
let snowAlpha=1,trailTime=0,lastTime=0,freeze=-10;
function stamp(img,x,y,w,alpha=1){
 f.globalAlpha=clamp(alpha);f.drawImage(img,x-w*.5,y-w*.5,w,w)
}
// The parcels share one transparent texture, but stand at different distances
// on the snow. Project their feet with the same camera as the tree.
const presents=new Image(),parcels=[
 {src:0,span:772,x:-166,z:274,width:246,foot:651,
  contour:[[43,517],[118,565],[231,658],[314,650],[512,609],[548,570],[703,519]]},
 {src:1416,span:756,x:176,z:278,width:229,foot:644,lantern:true,
  contour:[[50,537],[185,591],[266,651],[467,618],[549,600],[656,595],[710,559]]},
 {src:776,span:636,x:-21,z:571,width:161,foot:639,
  contour:[[53,536],[203,645],[253,634],[367,603],[396,633],[409,586],[585,537]]}
];
// Powder is pushed up around each footprint. Generate the uneven rim just
// once, then project it together with the corresponding parcel.
function snowRim(p){
 const tile=document.createElement('canvas'),w=tile.width=p.span+160,h=tile.height=315;
 const ctx=tile.getContext('2d'),pixels=ctx.createImageData(w,h),r=seed(641+p.src);
 const pts=p.contour;
 let segment=1;
 for(let i=0;i<w;i++){
  const x=i-80;
  while(segment<pts.length-1&&x>pts[segment][0])segment++;
  const [x0,y0]=pts[segment-1],[x1,y1]=pts[segment];
  const rim=y0+(y1-y0)*clamp((x-x0)/(x1-x0))-29+7*sin(i*.039)+3*cos(i*.12)+7*r();
  const ends=clamp((x+58)/122)*clamp((p.span-x+39)/121);
  const warmth=p.lantern?clamp(1-abs(x-558)/365):.06+.06*cos(i/50);
  const falloff=99+31*sin(i*.021)+19*cos(i*.015);
  for(let j=0;j<h;j++){
   const d=j+442-rim,alpha=ends*clamp((d+4)/9)*clamp(1-max(0,d-20)/falloff);
   if(alpha<=0)continue;
   const shade=clamp(d/22)*clamp(1-abs(d-19)/42)*(.65+.33*sin(i*.023));
   const grain=(r()-.5)*42+6*sin(x*.19+d*.27)+3*cos(x*.08-j*.45);
   const light=grain+shade*27+clamp(d/35)*11;
   const k=4*(j*w+i);
   pixels.data[k]=43+light+131*warmth;
   pixels.data[k+1]=60+light+74*warmth;
   pixels.data[k+2]=97+light+11*warmth;
   pixels.data[k+3]=255*alpha
  }
 }
 ctx.putImageData(pixels,0,0);return tile
}
let giftMask=null;
presents.onload=()=>{
 for(const p of parcels){
  p.kind='gift';p.depth=p.z;p.texture=parcelTexture(p);
  grove.push(p)
 }
 imprint='';
 const mask=document.createElement('canvas');mask.width=543;mask.height=181;
 const ctx=mask.getContext('2d');ctx.drawImage(presents,0,0,543,181);
 giftMask=ctx.getImageData(0,0,543,181).data
};
presents.src='gifts.webp?v=powder1';
function giftBounds(p){
 const q=4400/(4400-p.z),s=scale*q;
 const w=s*p.width*(.26+.74*slim),h=724*w/p.span;
 const foot=ground()+scale*((243+lean)*(q-1)-5);
 return {x:X+p.x*slim*s-w*.5,y:foot-h*p.foot/724,w,h}
}
// Use the projected needle coverage for input too. Sample only on a hit,
// working from front to back, so tapping a branch lights that branch.
const sprayMasks=new WeakMap();
function covered(p,x,y){
 for(let i=grove.length-1;i>=0;i--){
  const b=grove[i];
  if(b.depth<=p.depth)break;
  if(b.kind!=='fir'||b.y>260||(render.software&&b.inside))continue;
  const dx=b.sx-b.ex,dy=b.sy-b.ey,d=Math.hypot(dx,dy)||.001;
  const len=b.len*scale*b.q,px=x-b.sx+dx*.5,py=y-b.sy+dy*.5;
  const u=.5+(py*dx-px*dy)/(d*len*(.86+.22*b.phase));
  const v=.5-(px*dx+py*dy)/(d*(d*.89+len*.449));
  if(u<0||v<0||u>=1||v>=1)continue;
  const sprig=pine[b.k];
  if(!sprayMasks.has(sprig)){
   const tile=document.createElement('canvas');tile.width=tile.height=48;
   const ctx=tile.getContext('2d');ctx.drawImage(sprig.el,0,0,48,48);
   sprayMasks.set(sprig,ctx.getImageData(0,0,48,48).data)
  }
  if(sprayMasks.get(sprig)[(floor(v*48)*48+floor(u*48))*4+3]>100)return true
 }
 return hit.some(([cx,cy,r,o])=>o.depth>p.depth&&Math.hypot(x-cx,y-cy)<r*.81)
}
function giftAt(x,y){
 if(!giftMask)return false;
 for(let i=parcels.length-1;i>=0;i--){
  const p=parcels[i],b=giftBounds(p),u=(x-b.x)/b.w,v=(y-b.y)/b.h;
  if(u<0||u>=1||v<0||v>=1)continue;
  const px=floor((p.src+u*p.span)/4),py=floor(v*181);
  if(giftMask[(py*543+px)*4+3]>95)return !covered(p,x,y)
 }
 return false
}
// Bake the shadow, cloth and snow into a single transparent plane. The extra
// area lets the pools of light on the snow fade out beyond the paper.
function parcelTexture(p){
 const el=document.createElement('canvas');el.width=1024;el.height=512;
 const f=el.getContext('2d'),flame=.91;
 f.scale(1024/1320,512/852);f.translate(266,0);
 function pool(x,y,rx,ry,colors){
  f.save();f.translate(x,y);f.scale(1,ry/rx);halo(f,0,0,rx,colors);f.restore()
 }
 const mid=p.span*.5;
 // Blue ambient occlusion on snow, and a narrower contact shadow at each base.
 pool(mid-85,601,mid*1.52,149,['#1c2f54b2','#25355f6e','#25385d00']);
 pool(mid-32,594,mid*1.19,119,['#131838c2','#1d2a4b8c','#2e3b5900']);
 if(p.lantern){
  f.globalAlpha=flame;
  pool(585,578,486,194,['#ffd298e8','#ffad5961','#ffb36700']);
  pool(563,560,152,49,['#341b11ec','#3b2116b3','#21132500']);
  f.globalAlpha=1
 }
 f.drawImage(presents,p.src,0,p.span,724,0,0,p.span,724);
 f.drawImage(snowRim(p),-80,442);
 f.globalCompositeOperation='source-atop';
 if(p.z<400){
  f.fillStyle=gradient(f,0,140,0,480,'#020d23a8','#07152a00');
  f.fillRect(0,0,p.span,488)
 }
 // Warm light from the lowest strand grazing the paper and fabric.
 halo(f,mid,350,348,['#ffbc650a','#ff943905','#ff6a0600']);
 if(p.lantern){
  f.globalAlpha=flame;
  halo(f,559,419,188,['#ffda8960','#ff912324','#ff9b3100'])
 }

 return {el,w:1024,h:512,u:0,v:0,U:1,V:1,external:true}
}
function drawParcel(p){
 const {x,y,w,h}=giftBounds(p);
 if(y>H)return;
 const s=w/p.span;
 render.draw(p.texture,x+(660-266)*s,y+426*s,1320*s,852*s);
 if(p.lantern){
  const flame=quiet?0:.045*sin(t*5.2)+.025*sin(t*13.1);
  illuminate(x+559*s,y+419*s,365*s,[1,.53,.18],.37+flame)
 }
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
 const sealed=world.inert;
 if(render.software&&!sealed){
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
   const o=h[3];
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
 if(!sealed)for(const p of magic){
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

 if(!sealed)window.sharedTree?.paint();
 if(snowAlpha>.002){
  const count=min(snow.length,floor(W*H/1760+125));
  for(let i=0;i<count;i++){
   const p=snow[i],z=p.z,r=(.8+z*2.8)*(1+.25*sin(p.p+q*.91));
   const y=((p.y*(H+60)+q*(.82+p.d*.35)*(11+z*42))%(H+60))-30;
   const x=((p.x*(W+96)+sin(q*(.33+p.d*.41)+p.p)*(7+z*18)+q*(3+p.d*5+z*5)+55)%(W+96))-48;
   let light=(.36+p.d*.45)*snowAlpha;
   if(y<Y&&y>topY&&abs(x-X)<(y-topY)*.4)light*=.45;
   if(z>.84)stamp(frostStamp,x,y,r*(2.6+3.5*(p.d**3)),light*.51);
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
function lightTree(){
 wave=t;waveY=55;changing=t;freeze=t+3;
 scatter(X,topY,102,205,t+.48,false,mode)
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
function notice(key){
 $('note').dataset.text=key;$('note').textContent=i18n.text(key);$('note').classList.add('show');$('hint').classList.add('hidden');
 clearTimeout(timer);timer=setTimeout(()=>{$('note').classList.remove('show');if(!cue)$('hint').classList.remove('hidden')},2400)
}
function closePalette(){
 $('palette').setAttribute('aria-expanded','false');$('colors').hidden=true;
 if(!cue&&!$('note').classList.contains('show'))$('hint').classList.remove('hidden')
}
function toggleBtn(id,val,label){
 const el=$(id);el.setAttribute('aria-pressed',String(val));i18n.label(el,label)
}
schemes.forEach((colors,i)=>{
 const btn=document.createElement('button'),paint=document.createElement('b');
 paint.style.setProperty('--swatch','linear-gradient(133deg,'+colors.c+' 8%,'+colors.b+' 41%,'+colors.a+' 75%)');
 const caption=document.createElement('span');caption.dataset.text=colors.name;caption.textContent=i18n.text(colors.name);btn.append(paint,caption);btn.setAttribute('aria-pressed',String(mode===i));$('colors').append(btn);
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
$('snow').onclick=()=>{closePalette();snowing=!snowing;toggleBtn('snow',snowing,snowing?'snowOff':'snowOn')};

let focusMode=false;
function fullState(flag){
 focusMode=flag;i18n.label($('full'),flag?'exit':'full');
 $('full').querySelector('path').setAttribute('d',flag?'M4 8.5h4.5V4M20 8.5h-4.5V4M4 15.5h4.5V20M20 15.5h-4.5V20':'M8.5 4H4v4.5M15.5 4H20v4.5M8.5 20H4v-4.5M15.5 20H20v-4.5');
 world.classList.toggle('immersed',flag)
}
document.addEventListener('fullscreenchange',()=>fullState(!!document.fullscreenElement));
$('full').onclick=async()=>{
 closePalette();
 if(focusMode){if(document.fullscreenElement)await document.exitFullscreen();else fullState(false);return}
 try{await document.documentElement.requestFullscreen()}catch{fullState(true)}
};
// Keep the short interaction chimes subtle, independent of the song queue.
let chimes;
function bells(notes,spacing){
 if($('recording').paused || !navigator.userActivation?.isActive)return;
 try{
  if(!chimes)chimes=new AudioContext();
  if(chimes.state==='suspended')chimes.resume().catch(()=>{});
  notes.forEach((n,i)=>{
   const when=chimes.currentTime+i*spacing, o=chimes.createOscillator(), g=chimes.createGain();
   o.frequency.value=440*pow(2,(n-69)/12);
   g.gain.setValueAtTime(.00001,when);
   g.gain.exponentialRampToValueAtTime(.012,when+.01);
   g.gain.exponentialRampToValueAtTime(.00001,when+1.1);
   o.connect(g);g.connect(chimes.destination);o.start(when);o.stop(when+1.11)
  })
 }catch{} // Playback also works on devices without Web Audio.
}
document.addEventListener('visibilitychange',()=>{lastTime=0});
// Private wishes never leave the browser.
const wishes=$('wishes'),letter=$('letter'),wishKey='noel.lumiere.mywish.v1';
try{wishText=localStorage.getItem(wishKey)||''}catch{const hint=$('privacy').firstElementChild;hint.dataset.text='temporary';hint.textContent=i18n.text('temporary')}
function openWish(edit=false){
 window.sharedTree?.privatePane();
 closePalette();const write=!wishText||edit;
 $('wishForm').hidden=!write;$('keepsake').hidden=write;
 $('message').textContent=wishText;
 if(write){letter.value=wishText;letter.oninput()}
 if(!wishes.open)wishes.showModal();
 if(write&&edit)letter.focus()
}
$('wish').onclick=()=>openWish();$('rewrite').onclick=()=>openWish(true);
letter.oninput=()=>{$('count').textContent=letter.value.length+' / 60';letter.setCustomValidity(letter.value&&!letter.value.trim()?i18n.text('needWish'):'')};
$('wishForm').onsubmit=e=>{
 e.preventDefault();wishText=letter.value.trim();if(!wishText)return;
 let stored=false;try{localStorage.setItem(wishKey,wishText);stored=true}catch{}
 wishes.close();angle=0;velocity=0;freeze=t+14;wantZoom=1;flying=t;retireHint();
 wave=t;waveY=50;scatter(X,Y-640*S,76,170,t+.93);bells([72,76,79,83,84],.14);
 notice(stored?'saved':'once')
};
$('remove').onclick=()=>{
 try{localStorage.removeItem(wishKey)}catch{}
 wishText='';wishes.close();notice('gone')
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

  if(!$('snapshot').open)$('snapshot').showModal();
 };
 $('flash').classList.add('shot');setTimeout(()=>$('flash').classList.remove('shot'),500);
 out.toBlob(blob=>showPhoto(blob?URL.createObjectURL(blob):out.toDataURL('image/png')),'image/png')
};
$('retry').onclick=()=>$('snapshot').close();
// Pointer capture keeps mouse, pen, and multi-touch orbits on the same path.
let pinch=0,lastTap=-10,previousTap=[0,0],giftSequence=0;

function at(x,y){
 if(giftAt(x,y))return [x,y,0,{kind:'gift'}];
 if(Math.hypot(x-X,y-topY)<max(28,scale*89))return 'top';
 if(wishPos&&Math.hypot(x-wishPos[0],y-wishPos[1])<max(23,wishPos[2]*.61))return 'heart';
 const envelope=window.sharedTree?.at(x,y);
 if(envelope)return envelope;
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
 if(obj?.envelope){window.sharedTree.read(obj.envelope);return}
 if(t-lastTap<.34&&Math.hypot(x-previousTap[0],y-previousTap[1])<32){
  wantZoom=wantZoom>1.1?1:1.39;lastTap=-10;return
 }
 lastTap=t;previousTap=[x,y];wave=t;waveY=clamp((ground()-y)/scale,0,997);
 if(obj){
  x=obj[0];y=obj[1];
  if(obj[3].kind==='gift'){
   notice('gift'+(giftSequence++%5));scatter(x,y,94,285);bells([67,72,76,79],.101);return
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
 if(world.inert||wishes.open||$('snapshot').open||e.ctrlKey||e.metaKey)return;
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
 if(!world.inert)drawScene();
 effects()
}
if(!world.inert)drawScene();
effects();requestAnimationFrame(frame)

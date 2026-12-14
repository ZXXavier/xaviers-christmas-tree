'use strict';
// Small 3D sprite renderer. The static atlas batches the foliage, lights and ornaments.
function renderer(el){
 const opts={alpha:false,premultipliedAlpha:true,antialias:false,preserveDrawingBuffer:true};
 const gl=el.getContext('webgl',opts);
 if(!gl){
  const pen=el.getContext('2d',{willReadFrequently:true}),tinted=new Map();
  let blending=false;
  function texture(s,col){
   const key=col ? (s.id<<21)+(Math.round(col[0]*9)<<14)+(Math.round(col[1]*9)<<7)+Math.round(col[2]*9) : s.id<<21;
   if(tinted.has(key))return tinted.get(key);
   const out=document.createElement('canvas');
   const reduce=pine.includes(s) ? .49 : s===point ? .6 : s===soft||s===shine||s===bulb ? .52 : 1;
   const w=out.width=Math.round(s.w*reduce),h=out.height=Math.round(s.h*reduce);
   const p=out.getContext('2d',{willReadFrequently:true});p.drawImage(s.el,0,0,w,h);
   if(col){
    const pixels=p.getImageData(0,0,w,h),d=pixels.data;
    for(let i=0;i<d.length;i+=4){d[i]*=col[0];d[i+1]*=col[1];d[i+2]*=col[2]}
    p.putImageData(pixels,0,0)
   }
   tinted.set(key,out);return out
  }
  return {
   software:true,
   begin(){pen.resetTransform();pen.clearRect(0,0,el.width,el.height);pen.globalCompositeOperation='source-over';blending=false},
   draw(s,x,y,w,h=w,a=0,alpha=1,col=null,add=false,corners=null){
    if(alpha<.02||x+w<0||y+h<0||x-w>W||y-h>H)return;
    const source=s.external&&!corners?s.el:texture(s,col);
    pen.globalAlpha=clamp(alpha);
    if(blending!==add){blending=add;pen.globalCompositeOperation=add?'lighter':'source-over'}
    if(corners){
     // The 2D fallback uses the mean of the projected opposite edges.
     const [p,q,r,u]=corners;
     const ax=(q.x-p.x+r.x-u.x)*.5,ay=(q.y-p.y+r.y-u.y)*.5;
     const bx=(u.x-p.x+r.x-q.x)*.5,by=(u.y-p.y+r.y-q.y)*.5;
     pen.setTransform(D*ax,D*ay,D*bx,D*by,D*(p.x+q.x+r.x+u.x)/4,D*(p.y+q.y+r.y+u.y)/4);
     pen.drawImage(source,-.5,-.5,1,1);return
    }
    const co=D*cos(a),si=D*sin(a);
    pen.setTransform(co,si,-si,co,x*D,y*D);pen.drawImage(source,-w/2,-h/2,w,h)
   },end(){}
  }
 }
 const atlas=document.createElement('canvas');atlas.width=atlas.height=2048;
 // Transparent gutters keep the filtered needles and fine ornament details separate.
 const pad=16;
 let x=pad,y=pad,row=0;const g=atlas.getContext('2d');
 for(const s of [...spriteList].sort((a,b)=>b.h-a.h)){
  if(x+s.w+pad>2048){x=pad;y+=row+pad*2;row=0}
  if(y+s.h+pad>2048)throw Error('atlas overflow');
  g.drawImage(s.el,x,y);s.u=x/2048;s.v=y/2048;s.U=(x+s.w)/2048;s.V=(y+s.h)/2048;
  x+=s.w+pad*2;row=max(row,s.h)
 }
 // A separate texture for each parcel lets it sit between layers of foliage.
 const planes=new WeakMap();
 function bindPlane(s){
  let tex=planes.get(s);
  if(tex){gl.bindTexture(gl.TEXTURE_2D,tex);return}
  tex=gl.createTexture();planes.set(s,tex);gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,s.el);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE)
 }
 const program=gl.createProgram();
 function shader(type,code){const sh=gl.createShader(type);gl.shaderSource(sh,code);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));gl.attachShader(program,sh)}
 shader(gl.VERTEX_SHADER,'attribute vec4 xyuv; attribute vec4 rgba; uniform vec2 factor; varying mediump vec2 uv; varying mediump vec4 tint; void main(){gl_Position=vec4(xyuv.xy*factor+vec2(-1.,1.),0.,1.);uv=xyuv.zw;tint=rgba;}');
 shader(gl.FRAGMENT_SHADER,'precision mediump float; varying mediump vec2 uv; varying mediump vec4 tint; uniform sampler2D sprites; void main(){gl_FragColor=texture2D(sprites,uv,-.32)*tint;}');
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 const artTexture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,artTexture);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas);
 for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE);
 gl.generateMipmap(gl.TEXTURE_2D);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 // Start with an opaque landscape so additive light survives page compositing and PNG capture.
 const baseTexture=gl.createTexture(),quad={u:0,v:0,U:1,V:1};let seen=-1;
 gl.bindTexture(gl.TEXTURE_2D,baseTexture);
 for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 const limit=16000,mesh=new Float32Array(limit*32),idx=new Uint16Array(limit*6);
 for(let i=0;i<limit;i++)idx.set([4*i,4*i+1,4*i+2,4*i+2,4*i+3,4*i],i*6);
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,idx,gl.STATIC_DRAW);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,mesh.byteLength,gl.DYNAMIC_DRAW);
 for(const [key,off] of [['xyuv',0],['rgba',16]]){
  const a=gl.getAttribLocation(program,key);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,4,gl.FLOAT,false,32,off)
 }
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,0);
 const factor=gl.getUniformLocation(program,'factor');let n=0;
 function flush(){gl.bufferSubData(gl.ARRAY_BUFFER,0,mesh.subarray(0,n*32));gl.drawElements(gl.TRIANGLES,n*6,gl.UNSIGNED_SHORT,0);n=0}
 return {
  begin(){gl.viewport(0,0,el.width,el.height);gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform2f(factor,2/W,-2/H);n=0;
   gl.bindTexture(gl.TEXTURE_2D,baseTexture);
   if(seen!==landVersion){
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,land);seen=landVersion
   }
   this.draw(quad,X,H*.5,W,H);flush();
   gl.bindTexture(gl.TEXTURE_2D,artTexture)
  },
  draw(s,x,y,w,h=w,a=0,alpha=1,col=null,add=false,corners=null){
   if(alpha<.004)return;
   if(s.external){flush();bindPlane(s)}else if(n===limit)flush();
   const co=cos(a)*.5,si=sin(a)*.5,wx=co*w,wy=si*w,hx=-si*h,hy=co*h;
   const r=col?col[0]*alpha:alpha,g=col?col[1]*alpha:alpha,b=col?col[2]*alpha:alpha,opacity=add?0:alpha;
   let i=n++*32;
   for(let k=0;k<4;k++){
    const right=k===1||k===2,down=k>=2;
    mesh[i++]=corners?corners[k].x:x+(right?wx:-wx)+(down?hx:-hx);
    mesh[i++]=corners?corners[k].y:y+(right?wy:-wy)+(down?hy:-hy);
    mesh[i++]=right?s.U:s.u;mesh[i++]=down?s.V:s.v;
    mesh[i++]=r;mesh[i++]=g;mesh[i++]=b;mesh[i++]=opacity
   }
   if(s.external){flush();gl.bindTexture(gl.TEXTURE_2D,artTexture)}
  },end:flush
 }
}
spriteList.forEach((s,i)=>s.id=i);
const scene=$('scene'),land=$('land'),fx=$('fx'),bg=land.getContext('2d'),f=fx.getContext('2d'),world=$('world');
let render=renderer(scene);
scene.addEventListener('webglcontextlost',e=>e.preventDefault());
scene.addEventListener('webglcontextrestored',()=>{render=renderer(scene)});
let W,H,D,X,Y,S,scale,slim,topY,angle=0,zoom=1,wantZoom=1,velocity=0,t=0,lean=0,wantLean=0,mode=0;
let imprint='',lastRender=-5,landVersion=0;
let flying=-10,flareTime=-12,changing=-8,wave=-10,waveY=0,wishText='',wishPos=null,hit=[],snowing=true;
const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches;
const grove=[],rnd=seed(9391),touches=new Map();
const bgImg=new Image();
bgImg.onload=()=>backdrop();
function backdrop(){
 if(!W)return;
 const portrait=matchMedia('(max-aspect-ratio: 4/5)').matches;
 const source=portrait?'portrait.webp':'village.webp';
 if(bgImg.getAttribute('src')!==source)bgImg.src=source;
 landVersion++;
 bg.setTransform(D,0,0,D,0,0);
 bg.fillStyle='#03112f';bg.fillRect(0,0,W,H);
 if(bgImg.complete&&bgImg.naturalWidth){
  const ratio=portrait?.56:1.78;
  const width=max(W,H*ratio*.76),height=max(H,W/ratio*.83);
  bg.drawImage(bgImg,X-width*.5,(H-height)*.73,width,height);
 }
 bg.fillStyle=gradient(bg,0,0,0,H,'#00051c47',[.28,'#040f2300'],[.77,'#0b162800'],[.88,'#06112965'],'#00061ee3');
 bg.fillRect(0,0,W,H);
 if(world.inert)return;
 if(portrait){
  bg.save();bg.translate(W*.15,H*.075);bg.scale(1,.76);
  halo(bg,0,0,W*.29,['#000820b5','#020c2559','#030c2100']);
  bg.restore()
 }
 bg.save();bg.translate(X,Y);bg.scale(S*slim,S);
 halo(bg,0,-460,702,['#ffc98128','#7dcafe1f','#399eff00']);
 bg.scale(1,.15);
 halo(bg,0,0,696,['#9daaca61','#ffc98c2c','#ffac6300']);
 halo(bg,0,-72,468,['#1e294ba9','#25356282','#11234900']);
 bg.restore()
}
function resize(){
 imprint='';
 W=world.clientWidth;H=world.clientHeight;D=min(devicePixelRatio||1,2.35,sqrt(2850000/(W*H)));
 for(const layer of [scene,fx,land]){layer.width=Math.round(W*D);layer.height=Math.round(H*D)}
 X=W*.5;const navTop=document.querySelector('nav').getBoundingClientRect().top;
 Y=min(H*.818,navTop-(H>680?max(61,H*.072):H>485?24:17));
 slim=clamp(.51+W/H*.61,.754,1);
 // Keep the star clear of the compact player even on short, square screens.
 const player=document.querySelector('.top-tools').getBoundingClientRect();
 const clearance=player.left<X+H*.067 ? player.bottom+H*.052+6 : 0;
 const crown=max((W/H<.76?.195:.112)*H,clearance);
 S=min((Y-crown)/1090,W*.937/(962*slim));scale=S*zoom;topY=Y-1090*scale;
 f.setTransform(D,0,0,D,0,0);backdrop()
}
resize();window.addEventListener('resize',resize);
new ResizeObserver(()=>{if(world.clientWidth!==W||world.clientHeight!==H)resize()}).observe(world);
// Model coordinates are in millimetres from the foot of the tree.
function place(kind,a,r,y,size,k=0){
 const obj={kind,x:r*sin(a),z:r*cos(a),y,size,k,range:radius(y),ph:rnd()*TAU,phase:rnd()};grove.push(obj);return obj
}
function radius(y){return 468*pow(clamp(1-y/1035),.91)}
function buildTree(){
 for(let level=0;level<18;level++){
  const y0=85+level*53.3,R=radius(y0),nt=floor(6+R/23);
  const offset=rnd()*TAU;
  for(let i=0;i<nt;i++){
   const a=offset+TAU*(i+rnd()*.23)/nt,sa=sin(a),ca=cos(a);
   const y=y0+45*(rnd()-.5),L=R*(.875+.20*rnd()+.07*cos(level*2.32)),length=min(253,56+L*.62);
   const alt=(.68+rnd()*.45)*min(1,.55+R/350);
   for(let j=0;j<10;j++){
    const p=.18+j*.079,side=(j%2?1:-1),rt=L*(p*.89),o=side*(.5+rnd()*.5)*(1-p)*min(120,L*.46);
    const start=rt-length*(.26+.13*rnd());
    const v=side*length*(.09+rnd()*.14)*(1-.45*p);
    const h=y+((1-p)*.43+.055*cos(p*TAU))*length*alt;
    const b=place('fir',a,rt,h,0,floor(rnd()*6));
    b.inside=j<4;b.x+=ca*o;b.z-=sa*o;
    b.ax=sa*start+ca*(o-v);b.az=ca*start-sa*(o-v);b.ay=h+length*(.08+rnd()*.2)*alt;
    b.len=sqrt((b.x-b.ax)**2+(b.z-b.az)**2+(b.y-b.ay)**2);
    const light=(.21+p*.62)*(rnd()*.58+.68);
    b.tint=schemes.map(s=>s.t.map(v=>v*light))
   }
   // Extra upright sprays break the contour at the ends of the boughs.
   for(let j=0;j<4;j++){
    const p=.78+.22*rnd(),h=y+length*(1-p)*.23+(rnd()-.5)*42;
    const b=place('fir',a+(rnd()-.5)*.36,L*p,h,0,floor(rnd()*6));
    const span=(.20+.195*rnd())*length;
    b.ax=b.x-sa*span+ca*span*(rnd()-.5);b.az=b.z-ca*span+sa*span*(rnd()-.5);
    b.ay=h+span*(rnd()-.38);b.len=sqrt((b.x-b.ax)**2+(b.z-b.az)**2+(b.y-b.ay)**2);
    b.frost=b.phase>.51&&p>.81;
    const light=.61+rnd()*.61;b.tint=schemes.map(s=>s.t.map(v=>v*light))
   }
  }
 }
 for(let i=0;i<18;i++){
  const b=place('fir',i*2.4,22*(1-i/19),954+i*3.7,0,i%6);
  b.ax=0;b.az=0;b.ay=b.y-66;b.len=72;b.tint=schemes.map(s=>s.t)
 }
 // Stagger the hanging decorations, leaving space for the two strands.
 const decorations=[];
 const kinds=['ball','bow','ball','ice','ball','ball','bell','ball','cane','ball','star','ball','ball','bow','ball','ice','ball','cane','ball','bell'];
 for(let row=0;row<13;row++){
  const level=130+row*66,n=Math.round(radius(level)/19)+1,offset=row*2.41;
  for(let j=0;j<n;j++){
   const a=(j+.24*rnd())/n*TAU+offset,y=level+(rnd()-.5)*22+24*cos(a*2+row*.62);
   const r=radius(y)*(.93+.075*rnd())+2;
   const x=r*sin(a),z=r*cos(a);
   const sizes={bow:91,cane:72,bell:52,ice:53,star:51,ball:48};
   // Leave a gap around each piece and separate repeated shapes on the same branch.
   const variation=(.89+.32*rnd())*min(1,1.52-y*.00093);
   const fits=k=>decorations.every(o=>{
    if(y-o.y>195)return true;
    const gap=(o.size+sizes[k]*variation)*.48+(o.kind===k&&k!=='ball'?89:0);
    return (x-o.x)**2+(z-o.z)**2+(y-o.y)**2>gap*gap
   });
   let kind=kinds[(j+row*13)%kinds.length];
   if(!fits(kind))kind=['ice','star','ball'].find(fits);
   const color=[0,1,0,3,2,1,4,0][floor(rnd()*8)];
   if(kind)decorations.push(place(kind,a,r,y,sizes[kind]*variation,color))
  }
 }
 for(let i=0;i<485;i++){
  const y=92+(1-pow(rnd(),.65))*888;
  place('light',rnd()*TAU,radius(y)*(.76+.28*rnd()),y,3+7*rnd(),rnd()<.69?0:1)
 }
 for(let strand=0;strand<2;strand++){
  const count=strand?545:266;
  let prev;
  for(let i=0;i<count;i++){
   const u=i/count,a=(u*5.18-.31)*TAU;
   const y=104+u*829-24*cos(3*a+.29)+8*sin(2*a+.33)+(strand?23+15*cos(a-.4):0);
   const r=radius(y)*1.01+8+6*sin(a*3)+(strand?4:0);
   const b=place('garland',a,r,y,(strand?7+rnd()*2:8+rnd()*3)*(1-.38*u),strand);
   b.u=u;b.prev=prev;prev=b
  }
 }
}
buildTree();
const black=[.028,.015,.026],bright=[1,.98,.89];
function illuminate(x,y,w,rgb,l=1,h=w,a=0,img=soft){render.draw(img,x,y,w,h,a,l,rgb,true)}
function ground(){return Y+(zoom-1)*S*(zoom<1?45:488)}
// The bottom boughs rest a little higher where the boxes sit under the skirt.
// Bend both endpoints as they turn, along with the lights on each bough.
function lift(x,z,y){
 if(y>265||z<75||abs(x)>393)return 0;
 const front=clamp((z-75)/158),side=clamp((393-abs(x))/148);
 return (11+34*clamp(abs(x)/115)-4*clamp(x/120,-1,1))*front*side*clamp((265-y)/150)
}
function drawScene(force=false){
 if(render.software&&!force){
  const key=[angle.toFixed(4),zoom.toFixed(4),lean.toFixed(1),mode,wishText,window.sharedTree?.stamp()].join('/');
  const reacting=t-flying<1.25||window.sharedTree?.moving();
  if(key===imprint&&!reacting&&lastRender>flying+1.25)return;
  imprint=key;lastRender=t
 }
 const c=schemes[mode],ca=cos(angle),sa=sin(angle),dt=render.software?10:t-flareTime;
 const energy=dt>0&&dt<4?pow(1-dt/4,2):0,burst=dt<3?sin(min(1,dt/3)*PI):0;
 const shimmer=t-changing<1.65?sin(PI*clamp((t-changing)/1.65)):0;
 scale=S*zoom;const m=scale,mx=m*slim;
 const pivot=ground();
 topY=pivot-1090*m;
 render.begin();hit.length=0;
 window.sharedTree?.prepare();
 
 // Perspective orbit and projection into CSS pixels.
 for(let i=0;i<grove.length;i++){
  const o=grove[i];if(o.kind==='gift'||o.kind==='letter')continue;
  let x=o.x*ca+o.z*sa,z=o.z*ca-o.x*sa;
  const q=4400/(4400-z);
  o.sx=X+x*mx*q;o.sy=pivot+((243-o.y-lift(x,z,o.y))*q-243+lean*z/4300)*m;o.q=q;o.depth=z;
  if(o.kind==='fir'){
   const az=o.az*ca-o.ax*sa,aq=4400/(4400-az);
   const ax=o.ax*ca+o.az*sa;
   o.ex=X+ax*mx*aq;
   o.ey=pivot+((243-o.ay-lift(ax,az,o.ay))*aq-243+lean*az/4300)*m;
   o.depth=z*.7+az*.3
  }
 }
 grove.sort((a,b)=>a.depth-b.depth);
 illuminate(X,topY,525*m,c.amber,.38);
 illuminate(X,topY,507*m,c.lemon,.58,507*m,t*.047,rays);
 for(let j=0;j<7;j++)render.draw(soft,X,pivot-(128+j*123)*m,(900-j*107)*mx,413*m,0,.94,[.015,.1,.085]);
 render.draw(soft,X,pivot,372*mx,71*m,0,.63,black);
 render.draw(trunk,X,pivot-79*m,128*mx,166*m);
 for(const o of grove){
  if(o.kind==='gift'){drawParcel(o);continue}
  if(o.kind==='letter'){window.sharedTree?.draw(o);continue}
  if(render.software&&o.inside)continue;
  if(o.depth<0&&-o.depth>o.range*(o.kind==='fir'?.56:.28))continue;
  const x=o.sx,y=o.sy,s=m*o.q,w=s*o.size;
  if(o.kind==='fir'){
   const dx=x-o.ex,dy=y-o.ey,dist=sqrt(dx*dx+dy*dy),len=o.len*s;
   const hei=dist*.89+len*.449,wid=len*(.86+.22*o.phase);
   if(o.depth>270&&o.y<190&&abs(x-X)<310*mx){
    const shade=clamp((o.depth-270)/95)*clamp((190-o.y)/65);
    render.draw(soft,x-dx*.4,y-dy*.4+len*.17,wid*1.46,hei*1.26,Math.atan2(dx,-dy),shade*.35,black)
   }
   render.draw(pine[o.k],x-dx*.5,y-dy*.5,wid,hei,Math.atan2(dx,-dy),1,o.tint[mode]);
   if(o.frost){
    const wide=len*(.81+.22*o.phase);
    render.draw(snowCaps[o.k%4],x-dx*.22,y-dy*.22-len*.18,wide,wide*.36,dx*dy/(dist*dist+.01)*1.05,.84)
   }
   continue
  }
  const ring=abs(o.y-(waveY+(t-wave)*530)),ring2=abs(o.y-(waveY-(t-wave)*530));
  const pulse=max(0,1-min(ring,ring2)/117);
  const progress=1.73-dt*.91;
  const flood=clamp(1-abs(o.y*.00165-progress)*3.45);
  const twinkle=sin(t*(1.15+o.phase*1.9)+o.ph+o.y*.005),flicker=twinkle*twinkle;
  const amp=render.software?0:min(1,pulse+flood+shimmer)*.48;
  if(o.kind!=='garland'&&o.kind!=='light'){
   const dim=clamp((o.depth/o.range+.27)*2.2);
   const ornament=o.kind==='ball'?c.balls[o.k]:o.kind==='bow'?c.bow:o.kind==='star'?c.star:
                  o.kind==='ice'?icePendant:o.kind==='bell'?brassBell:peppermint;
   const turn=sin(o.ph+t*.85)*.055+(o.phase-.5)*(o.kind==='cane'?1.05:o.kind==='ball'?.07:.46);
   render.draw(soft,x+2*s,y+6*s,w*1.89,w*1.79,0,.95,black);
   if(o.kind!=='bow')render.draw(point,x,y-w*.55,1.2*s,w*.41,0,.6,c.lemon);
   if(o.kind==='star')illuminate(x,y,w*2.1,c.amber,.33);
   render.draw(ornament,x,y,w,w,turn,dim);
   if(o.depth>-10){
    hit.push([x,y,w*.52,o]);
    const light=pow(max(0,twinkle),16)*.48+amp;
    if(light>.09)illuminate(x-w*.16,y-w*.18,w*1.26,c.snow,light,w*1.26,t*.16,shine)
   }
   continue
  }
  if(o.kind==='garland'){
   const weight=.55+.45*clamp(o.depth/(o.range+2));
   const run=pow(clamp(.5+.5*cos(o.u*4*TAU-t*1.3)),5);
   if(o.prev){
    const dx=x-o.prev.sx,dy=y-o.prev.sy;
    const len=sqrt(dx*dx+dy*dy)+1;
    render.draw(point,x-.5*dx,y-.5*dy,len*1.48,s*(o.k?1.8:2.1),Math.atan2(dy,dx),weight*.79,o.k?c.lemon:[.4,.31,.18])
   }
   if(o.k){
    render.draw(pearl,x,y,w,w,0,weight);
    illuminate(x-w*.13,y-w*.18,w*.42,c.snow,.72*weight,w*.41,0,point);
    if(o.phase<.11)illuminate(x,y,w*4,c.lemon,.29+run*.3,w*4,0,shine);
    continue
   }
   const size=w*(.89+flicker*.15+run*.17+amp*.35);
   illuminate(x,y,size*9,c.amber,(.29+.12*run+amp*.41)*weight);
   illuminate(x,y,size*4.4,c.lemon,(.9+flicker*.18+run*.29)*weight,size*4.4,0,bulb);
   illuminate(x,y,size*.59,bright,.95,size*.75,0,point);
   if(o.phase<.085)illuminate(x,y,size*9,c.lemon,.39+.6*run,size*9,o.ph*.06,shine)
  }else{
   const size=w*(.96+twinkle*.21+amp);
   illuminate(x,y,size*9.55,c.amber,.41+amp*.77);
   illuminate(x,y,size*4.45,o.k?c.snow:c.lemon,1.13+amp*.9,size*4.45,0,bulb);
   if(o.phase<.15)illuminate(x,y,size*8,c.snow,.33+.57*flicker,size*8,o.ph*.07+t*.055,shine)
  }
 }
 if(wishText){
  const a=angle+.05,z=radius(638)*1.1*cos(a),q=4400/(4400-z),x=X+radius(638)*1.1*sin(a)*mx*q,y=pivot+((243-638)*q-243+lean*z/4300)*m;
  const f=clamp((t-flying)*.98),b=1-pow(1-f,3),w=73*m*q*(1+sin(PI*f));
  const tx=X+(x-X)*b+sin(b*TAU)*56*m,ty=Y+(y-Y)*b;
  wishPos=z>-33?[tx,ty,w]:null;
  if(wishPos){illuminate(tx,ty,w*2.6,c.lemon,.8);render.draw(heart,tx,ty,w,w,.095*sin(t*1.5));illuminate(tx-w*.18,ty-w*.23,w*.98,bright,1,w*.98,0,shine)}
 }else wishPos=null;
 const sz=m*(157+5*sin(2*t)+energy*70),a=sin(t)*.027+energy*TAU;
 illuminate(X,topY,sz*2.38,c.amber,.76+energy);
 illuminate(X,topY,sz*1.71,c.lemon,.42);
 render.draw(c.star,X,topY,sz,sz,a);
 illuminate(X,topY,sz*1.46,c.snow,.24+energy,sz*1.46,-.05,shine);
 illuminate(X,topY,sz*2.8,c.lemon,.29,sz*.19,.02,shine);
 illuminate(X,topY,sz*.4,c.snow,.29+.13*sin(t*3),sz*.4,0,bulb);
 if(burst>.01)illuminate(X,topY,sz*5*burst,c.amber,energy);
 render.end()
}

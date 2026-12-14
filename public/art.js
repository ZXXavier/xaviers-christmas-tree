'use strict';
const $=id=>document.getElementById(id), TAU=2*Math.PI;
const {cos,sin,PI,sqrt,abs,min,max,pow,floor,random}=Math;
const clamp=(v,a=0,b=1)=>min(b,max(a,v));
function seed(n){return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)}
const dice=seed(1225233);
function stops(g,colors){colors.forEach((k,i)=>Array.isArray(k)?g.addColorStop(k[0],k[1]):g.addColorStop(i/(colors.length-1),k));return g}
function disk(c,x,y,r,paint,ry=r,angle=0){c.beginPath();c.ellipse(x,y,r,ry,angle,0,TAU);c.fillStyle=paint;c.fill()}
function poly(c,pts,fill,stroke,line=1){
 c.beginPath();for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);c.closePath();
 if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=line;c.stroke()}
}
function stroke(c,d,color,w=1){c.lineWidth=w;c.strokeStyle=color;c.stroke(new Path2D(d))}
function path(c,d,color){c.fillStyle=color;c.fill(new Path2D(d))}
function gradient(c,x,y,X,Y,...cols){return stops(c.createLinearGradient(x,y,X,Y),cols)}
function halo(c,x,y,r,cols){
 const g=stops(c.createRadialGradient(x,y,0,x,y,r),cols);disk(c,x,y,r,g)
}
const glowStops=['#fff',[.11,'#ffffffa0'],[.27,'#ffffff52'],[.5,'#ffffff1c'],[.72,'#ffffff08'],'#ffffff00'];
function glint(c,x,y,r,paint,stretch=1){
 c.save();c.translate(x,y);c.scale(r,r*stretch);path(c,'M-1 0 C-.03 -.015 -.016 -.018 0 -1 C.016 -.018 .03 -.015 1 0 C.03 .015 .016 .018 0 1 C-.016 .018 -.03 .015 -1 0',paint);c.restore()
}
// Draw the greeting as flowing strokes, with pressure varying along each cubic.
function lettering(){
 const c=$('greeting').getContext('2d');c.scale(3,3);c.translate(5,19);c.rotate(-.105);
 const gold=gradient(c,-2,0,14,142,'#ffd381','#ffffe4','#ffda81','#fff5c9','#efb858');
 c.fillStyle=gold;c.lineCap='round';c.lineJoin='round';
 function pen(x,y,w,...parts){
  for(let i=0;i<parts.length;i+=7){
   const [a,b,d,e,X,Y,W]=parts.slice(i,i+7);let px=x,py=y;
   for(let j=1;j<=35;j++){
    const t=j/35,h=1-t,m=h*h*h,n=3*h*h*t,u=3*h*t*t,v=t*t*t;
    const nx=m*x+n*a+u*d+v*X,ny=m*y+n*b+u*e+v*Y;
    c.lineWidth=w*h+W*t;c.beginPath();c.moveTo(px,py);c.lineTo(nx,ny);c.strokeStyle=gold;c.stroke();px=nx;py=ny
   }x=X;y=Y;w=W;
  }
 }
 c.save();c.translate(37,0);
 pen(15,28,1, -4,38,-10,22,8,15,1.6, 20,10,41,8,51,2,.8);
 pen(3,57,1, 23,70,25,24,51,2,1.3, 43,17,33,41,31,58,4.6, 38,39,58,13,75,3,1, 65,15,53,37,50,50,4.6, 45,67,55,60,67,49,1);
 function e(x,y){pen(x,y,1.2,x+18,y-8,x+15,y-19,x+6,y-12,1.5,x-10,y+3,x-2,y+23,x+16,y-3,1)}
 function r(x,y){pen(x,y,1,x+7,y-9,x+6,y-14,x+3,y-12,2.1,x-3,y-6,x+4,y-5,x+10,y-8,1.6,x+3,y+3,x+1,y+14,x+16,y-3,1)}
 e(67,50);r(83,47);r(99,44);
 pen(115,41,1,127,26,117,39,114,47,3.9,110,61,124,46,132,33,1.3,126,46,119,68,107,76,3.5,95,83,94,69,119,58,1,132,53,143,46,150,37,.7);
 c.restore();c.save();c.translate(-1,2);
 pen(56,81,1,38,92,33,81,52,68,1.3,80,48,78,78,43,105,1.1,17,125,-5,113,13,87,4,22,74,42,58,61,61,.9);
 pen(39,110,3.9,50,90,79,46,84,55,1,89,62,54,84,48,99,1.2,70,75,57,91,55,103,3.5,53,111,62,105,70,95,1);
 c.translate(0,57);r(70,38);
 pen(86,35,1,94,23,90,30,85,42,3.7,81,56,97,38,103,31,1);
 disk(c,93,22,1.9,gold,2.7,.6);
 function s(x,y){pen(x+10,y-7,1.4,x+14,y-16,x-1,y-7,x+2,y+1,3.6,x+7,y+14,x-9,y+16,x-5,y+8,1.4,x-1,y+2,x+10,y+5,x+14,y-3,1)}
 s(101,31);
 pen(112,32,1,121,24,131,3,131,3,2.1,126,11,117,27,114,38,4,111,51,122,40,129,33,1);
 pen(109,19,.9,121,17,135,14,146,16,.6);
 pen(129,33,1,139,19,135,26,128,42,3.5,145,21,150,18,140,40,3.4,156,21,162,18,153,35,3.4,150,45,159,39,163,33,1);
 pen(177,27,1.2,180,14,160,27,162,38,3.6,163,45,173,32,179,23,1,175,30,170,42,178,37,2,183,34,186,29,190,26,.9);
 s(189,29);
 pen(203,26,1,216,12,236,9,238,15,.8,241,24,216,27,195,38,.7);
 c.restore();
 pen(37,138,.7,78,118,148,111,211,114,2,226,115,234,118,226,120,.7);
 pen(86,134,.7,121,122,176,119,184,123,1);
 glint(c,51,38,5,gold,1.5);glint(c,198,20,8,gold,1.42);glint(c,211,35,3.5,gold,1.45);glint(c,221,99,5,gold,1.4);glint(c,20,60,3.6,gold,1.45)
}
lettering();
let spriteList=[];
function sprite(n,fn,h=n){
 const el=document.createElement('canvas');el.width=n;el.height=h;
 const c=el.getContext('2d');c.lineJoin='round';c.lineCap='round';fn(c,n,h);
 const s={el,w:n,h};spriteList.push(s);return s
}
const soft=sprite(128,c=>halo(c,64,64,64,glowStops));

const shine=sprite(192,c=>{
 halo(c,96,96,96,glowStops);glint(c,96,96,94,'#fff');
 c.translate(96,96);c.rotate(.785);glint(c,0,0,43,'#ffffff9f')
});
const point=sprite(24,c=>disk(c,12,12,11,'white'));
const bulb=sprite(96,c=>{
 halo(c,48,48,48,['#fff',[.09,'#fff'],[.15,'#ffffffad'],[.24,'#ffffff4a'],[.6,'#ffffff0c'],'#ffffff00'])
});
const rays=sprite(512,c=>{
 const ran=seed(5);c.translate(256,256);
 for(let j=0;j<130;j++){
  c.rotate(ran()*TAU);const w=ran()*3+1;
  poly(c,[0,-w,66+ran()*188,0,0,w],gradient(c,0,0,180,0,'#ffffff4f','#ffffff0d','#ffffff00'))
 }
 for(let j=0;j<10;j++){
  c.rotate(TAU/10);poly(c,[-1.6,0,0,250,1.6,0],gradient(c,0,0,0,250,'#ffffffb0','#fffcff55','#ffffff00'))
 }
});
// A spruce spray, with forked shoots and needles catching light along their tips.
const pine=[];
for(let v=0;v<6;v++)pine.push(sprite(176,(c,w,h)=>{
 const ran=seed(v*100+74);
 function shoot(x,y,angle,len,thick,lit,level){
  const s=sin(angle),co=cos(angle),ex=x+s*len,ey=y-co*len;
  if(level){
   for(let j=0;j<6;j++){
    for(const side of [-1,1]){
     const f=.12+j*.135+ran()*.06,a=angle+side*(.38+ran()*.53)*(1.21-.5*f);
     shoot(x+s*len*f,y-co*len*f,a,len*(.26+ran()*.14)*(1.25-.55*f),thick*.73,lit*(.5+ran()*.6),0)
    }
   }
  }
  c.lineWidth=thick;c.strokeStyle='#574328';c.beginPath();c.moveTo(x,y);c.lineTo(ex,ey);c.stroke();
  for(let j=0;j<len*1.85;j++){
   const f=ran(),a=angle+(ran()<.5?-1:1)*(.23+ran()*1.14)*(1.09-f*.42);
   const b=x+s*len*f,d=y-co*len*f,l=(9+ran()*14)*(1.08-f*.25),r=b+sin(a)*l,t=d-cos(a)*l;
   const light=lit*(.3+ran()*.85)*(.65+f*.62)*(ran()<.09?1.6:1);
   const cr=20*light+4,cg=94*light+16,cb=55*light+16;
   c.strokeStyle='rgb('+floor(cr)+','+floor(cg)+','+floor(cb)+')';
   c.lineWidth=.9+ran()*1.75;c.beginPath();c.moveTo(b,d);c.lineTo(r,t);c.stroke();
   if(ran()<.2){c.lineWidth=.9;c.strokeStyle=ran()<.4?'#ffefb870':'#a5feff75';c.beginPath();c.moveTo(b*.35+r*.65,d*.35+t*.65);c.lineTo(r,t);c.stroke()}
  }
 }
 shoot(88,151,(ran()-.5)*.23,125,3,1.05,1)
},166));
function starArt(hue,cream){
 return sprite(256,c=>{
  const ran=seed(121);c.translate(128,128);
  function pos(i,r=1){let a=i*TAU/10-PI/2,b=(i%2?55:123)*r;return [b*cos(a),b*sin(a)]}
  const border=Array.from({length:10},(_,i)=>pos(i)).flat();
  poly(c,border,hue,cream,3.4);
  for(let j=0;j<10;j++){
   const a=pos(j,.958),b=pos(j+1,.958);
   let g=gradient(c,0,0,(a[0]+b[0])*.81,(a[1]+b[1])*.81,...(j%2?['#fffce2',cream,hue,cream]:[cream,hue,'#a2481852',hue]));
   poly(c,[0,0,...a,...b],g,'#fff7ceab',1.2)
  }
  poly(c,Array.from({length:10},(_,i)=>pos(i,.84)).flat(),null,'#ffffdcce',2);
  c.save();c.clip();for(let i=0;i<440;i++)disk(c,ran()*240-120,ran()*232-116,ran()*1.45,'#fffdea9c');c.restore();
  halo(c,0,0,69,['#ffffed','#ffffd998','#ffffc600']);glint(c,0,0,28,'#fff')
 })
}
const schemes=[
 {name:'鎏金红',a:'#ff192b',b:'#ffb62e',c:'#ffec99',d:'#ff7017',e:'#ffd778',t:[1,1,1]},
 {name:'冰雪蓝',a:'#36a2ff',b:'#e2f9ff',c:'#efffff',d:'#4ac5ff',e:'#ddffff',t:[.8,1.14,1.68]},
 {name:'玫瑰粉',a:'#ff5192',b:'#ffccb9',c:'#ffdfeb',d:'#ff6895',e:'#ffe0c8',t:[1.6,.85,1.22]},
 {name:'极光紫',a:'#ad53ff',b:'#50ffdc',c:'#d8ceff',d:'#be75ff',e:'#80fff3',t:[1.03,.88,1.52]}
];
const rgb=hex=>[parseInt(hex.slice(1,3),16)/255,parseInt(hex.slice(3,5),16)/255,parseInt(hex.slice(5,7),16)/255];
function ball(color,pattern){
 return sprite(128,c=>{
  const ran=seed(pattern+58);
  const g=gradient(c,47,0,81,0,'#88551c','#ffdd80','#fffac6','#d18c41','#fff5be','#93612e');
  stroke(c,'M59 13C56 -1 73 -1 69 13','#fdd576',3);
  c.fillStyle=g;c.fillRect(51,10,26,17);
  for(let x=54;x<=75;x+=4){c.fillStyle='#642f1644';c.fillRect(x,12,2,10)}
  disk(c,64,72,54,color);c.save();c.clip();
  const shade=stops(c.createRadialGradient(44,43,3,63,71,55),['#ffffff45','#ffffff00','#19000916','#0f00088c','#070419da','#40212533']);
  c.fillStyle=shade;c.fillRect(0,0,128,128);
  for(let i=0;i<120;i++){
   const a=ran()*TAU,r=ran()*54;disk(c,63+cos(a)*r,71+sin(a)*r,ran()*.95,'#fff7d766')
  }
  if(pattern===1){
   for(const off of [-6,6])stroke(c,'M8 '+(63+off)+' Q60 '+(101+off)+' 120 '+(63+off),'#fff4bf',2);
   for(let i=0;i<14;i++){const a=PI*i/13;glint(c,64-55*cos(a),64+18*sin(a),4.5,'#ffe79e',1.6)}
  }else if(pattern===2){
   for(let i=0;i<720;i++){const a=ran()*TAU,r=sqrt(ran())*55;disk(c,63+cos(a)*r,71+sin(a)*r,ran()*1.75,'#fff7d799')}
  }
  path(c,'M15 65 Q25 9 76 23 Q110 29 112 64 Q81 51 72 63 Q49 48 15 65',gradient(c,0,15,0,68,'#fff9','#fffeeb09','#1710292b'));
  stroke(c,'M22 98 Q60 146 104 101','#ffdda570',3.2);
  for(let i=0;i<12;i++){
   const a=ran()*TAU,r=34+ran()*14,x=64+cos(a)*r,y=72+sin(a)*r;
   halo(c,x,y,ran()*7+3,['#fffdeb','#ffca6300'])
  }
  c.restore();
  halo(c,41,39,27,['#fffde8','#fff4dc58','#fff2c700']);disk(c,39,39,12,'#fffce5e6',6,-.65);
  disk(c,55,32,3.4,'#fff');disk(c,93,80,4,'#ffe9aa');disk(c,88,75,1.8,'white');
  stroke(c,'M91 28 Q108 37 113 54','#fffac982',2)
 })
}
function gift(box,ribbon,pattern){
 return sprite(208,c=>{
  const light=gradient(c,10,0,192,0,'#0004','#fff3','#fff0','#0006','#13041d6a','#fff1'),shine=gradient(c,0,0,174,124,ribbon,'#fff3bd',ribbon,'#ffeaa3',ribbon);
  const sides=[10,81,127,95,198,73,195,177,126,202,14,185];poly(c,sides,box);poly(c,sides,light);poly(c,[127,95,198,73,195,177,126,202],'#0a00172e');
  if(pattern){for(let y=113;y<183;y+=18)for(let x=26;x<186;x+=23)glint(c,x,y+(x>126?(172-x)*.26:(x-36)*.12),3.6,'#fff3bcbd',1.3)}
  poly(c,[52,88,77,90,79,195,54,191],shine);poly(c,[156,83,173,79,171,186,156,191],ribbon);
  poly(c,[11,93,127,111,197,87,197,95,127,119,13,102],'#09041969');
  const top=[6,74,77,57,201,67,201,88,128,110,6,95];poly(c,top,box,'#fff4ca6e',1.6);poly(c,top,light);
  poly(c,[6,74,77,57,201,67,128,91],'#fff6d849');
  poly(c,[50,80,122,60,145,62,75,83,75,102,50,100],shine);poly(c,[33,67,50,63,174,75,174,96,156,101,156,81],shine);
  const bow=gradient(c,0,18,0,78,ribbon,'#ffeda2',ribbon,'#63340d','#fff3c7',ribbon);
  path(c,'M102 70Q74 37 47 67L18 64L48 54Q80 33 100 60L163 43L191 53L162 54Q148 71 102 70',bow);
  for(const flip of [1,-1]){
   c.save();c.translate(100,69);c.scale(flip,1);
   path(c,'M0 0C22 -65 72 -68 58 -26Q57 -7 0 0',gradient(c,0,-51,0,2,'#fff7bb',ribbon,'#a15617',ribbon,'#fff7bb'));
   path(c,'M9 -6 Q52 -55 53 -30 Q52 -19 9 -6',gradient(c,20,-46,45,-16,ribbon,'#552b0a',ribbon));
   stroke(c,'M2 -3 Q26 -54 51 -48','#ffefb6',2.2);c.restore();
  }
  disk(c,99,62,13,gradient(c,85,53,111,64,ribbon,'#fff5ae',ribbon,'#99552c'),11)
 });
}
for(const s of schemes){
 s.amber=rgb(s.d);s.lemon=rgb(s.e);s.snow=rgb(s.c);
 s.balls=[ball(s.a,0),ball(s.b,0),ball(s.a,1),ball(s.b,2),ball(s.c,0)];
 s.star=starArt(s.b,s.c);
 s.presents=[gift(s.a,s.b,0),gift(s.b,s.a,1),gift(s.a,s.c,1)];
}
const heart=sprite(128,c=>{
 c.translate(5,18);path(c,'M59 101C-60 24 33 -28 59 19C87 -28 178 24 59 101',gradient(c,12,5,94,87,'#ffede0','#fe2039','#8b0015','#ff6873'));
 stroke(c,'M59 101C-60 24 33 -28 59 19C87 -28 178 24 59 101','#ffde95',4);
 glint(c,34,21,14,'#fffdef');disk(c,93,23,6,'#ffffe0')
});

const trunk=sprite(120,c=>{
 c.fillStyle=gradient(c,20,0,98,0,'#251825','#684732','#281c1b','#4b2716','#170e1f');c.fillRect(20,0,80,160);
 for(let i=0;i<70;i++){
  const x=20+dice()*80,y=dice()*150;
  stroke(c,'M'+x+' '+y+' l'+(dice()*8-4)+' '+(10+dice()*50),i%2?'#eebc6c1a':'#1f12144a',1+3*dice())
 }
 c.fillStyle=gradient(c,0,0,0,160,'#040c13','#050813a0','#0c0f1511');c.fillRect(20,0,80,160)
},160);

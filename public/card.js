'use strict';
// Three independent, high-resolution paper layers for the opening animation.
function paintChristmasCard() {
  const rnd=seed(25122026);
  const ctx=id=>{
    const canvas=$(id);
    canvas.width=1620;canvas.height=1350;
    const c=canvas.getContext('2d');
    c.scale(3,3);c.lineCap='round';c.lineJoin='round';
    return c;
  };
  const back=ctx('mailBack'), card=ctx('mailCard'), front=ctx('mailFront');
  const foil=c=>gradient(c,0,0,510,380,'#b37321','#ffe7a2','#9f651a','#ffe8a5','#ad782c');
  function grain(c,n){
    c.save();
    for(let i=0;i<n;i++){
      c.fillStyle=rnd()>.5?'#fffbea1c':'#4416000e';
      c.fillRect(rnd()*540,rnd()*450,rnd()*1.25+.2,.35+rnd()*.5);
    }
    c.restore();
  }
  function fir(c,x,y,length,angle,shade){
    c.save();c.translate(x,y);c.rotate(angle);
    const bend=length*.09;
    stroke(c,'M0 0 Q'+length*.54+' '+(-bend)+' '+length+' 0','#785020',1.4);
    for(let i=0;i<length*1.6;i++){
      const u=rnd(),side=i%2?-1:1;
      const px=length*u,py=-2*bend*u*(1-u);
      const len=(.25+.75*(1-u)**.44)*(.52+.48*rnd())*length*.22;
      const inclination=.15+.58*rnd()+.47*u;
      c.beginPath();c.moveTo(px,py);
      c.quadraticCurveTo(px+len*.38,py+side*len*.42,px+len*inclination,py+side*len*(.38+.48*rnd()));
      c.strokeStyle=shade[Math.floor(rnd()*shade.length)];
      c.lineWidth=.55+rnd()*1.1;c.stroke();
    }
    c.restore();
  }
  function bouquet(c,x,y,a,scale){
    const pine=['#123932','#26533b','#1a4937','#386141','#46714a','#657840'];
    c.save();c.translate(x,y);c.rotate(a);c.scale(scale,scale);
    for(const [dx,dy,len,rot] of [[0,0,122,.08],[7,3,85,.5],[0,0,109,1.49],[4,8,69,1],[44,0,54,.42],[0,47,44,1.13]]) {
      fir(c,dx,dy,len,rot,pine);
    }
    for(let i=0;i<15;i++){
      const theta=rnd()*1.5,dist=16+rnd()*57;
      disk(c,Math.cos(theta)*dist,Math.sin(theta)*dist,1+rnd()*1.9,'#e8b54f');
    }
    for(const [x,y,r] of [[15,31,8],[26,20,8],[32,35,8],[67,10,5.7],[73,18,5.4],[9,59,5]]){
      disk(c,x+1,y+3,r,'#24170f42');
      halo(c,x,y,r,['#fa7662','#bd1628','#780e21']);
      disk(c,x-r*.35,y-r*.4,r*.2,'#fff1bdc9');
    }
    c.restore();
  }
  function ornament(c,x,y,r,red){
    const gold=foil(c);
    stroke(c,'M'+x+' 50V'+y,'#aa7729',1);
    c.save();c.translate(x,y);c.scale(r/23,r/23);
    c.fillStyle=gold;c.fillRect(-5,-28,10,8);
    stroke(c,'M0 -28C-10 -42 -22 -27 0 -28C12 -44 23 -26 0 -28','#bd882f',1.5);
    const g=c.createRadialGradient(-9,-12,1,0,0,24);
    stops(g,red?['#ffb7a1','#cb3644','#9c0c21','#5b1020']:['#fffce0','#ffe192','#cf8521','#96500f']);
    disk(c,0,0,23,g);
    c.save();c.beginPath();c.arc(0,0,23,0,TAU);c.clip();
    for(let i=-1;i<=1;i++)stroke(c,'M-24 '+(i*5-6)+'Q0 '+(i*5+10)+' 24 '+(i*5-6),'#ffe69c',.9);
    for(let i=-2;i<=2;i++)glint(c,10*i,2-i*i*1.32,2.6,'#ffefbf',1.4);
    c.restore();c.restore();
  }

  // Open, lined envelope behind the card.
  const pocket='M5 162Q5 156 13 151L257 8Q270 0 283 8L527 151Q535 156 535 162V417Q535 425 527 425H13Q5 425 5 417Z';
  path(back,pocket,gradient(back,0,0,0,230,'#e64d4b','#b8222f','#7e0c22','#48071d'));
  stroke(back,pocket,'#fc9e70',1);
  stroke(back,'M9 164 262 16Q270 11 278 16L531 164',foil(back),1.5);
  back.save();back.clip(new Path2D(pocket));grain(back,30000);back.restore();

  // Warm ivory laid paper with a gilt rule and a botanical print.
  const paper=new Path2D();paper.roundRect(20,53,500,353,6);
  card.save();
  card.shadowColor='#27071591';card.shadowBlur=35;card.shadowOffsetY=11;
  card.fillStyle=gradient(card,0,45,490,395,'#f7e5ba','#fff9df','#fff5d7','#eed3a0');
  card.fill(paper);card.restore();
  card.save();card.clip(paper);grain(card,65000);
  card.strokeStyle=foil(card);card.lineWidth=1.6;card.strokeRect(31,64,478,326);
  card.lineWidth=.55;card.strokeRect(35,68,470,318);
  for(let i=0;i<86;i++) {
    const x=43+rnd()*454,y=76+rnd()*284;
    if(x>112&&x<416&&y>95&&y<280)continue;
    disk(card,x,y,.4+rnd()*.95,'#c28a2d9c');
  }
  bouquet(card,22,54,-.035,1.18);
  bouquet(card,515,53,PI/2,.68);
  bouquet(card,21,362,-PI/2,.95);
  ornament(card,423,103,16,false);
  ornament(card,466,146,23,true);
  for(const [x,y,r] of [[92,228,7],[166,107,6],[393,166,7],[433,253,5],[467,204,4],[327,311,5],[108,279,4],[235,87,4],[355,113,3],[76,191,3]]) {
    glint(card,x,y,r,'#bd8225',1.35);
  }

  // Print the site's custom hand lettering in cranberry over a golden offset.
  const type=document.createElement('canvas'),source=$('greeting');
  type.width=source.width;type.height=source.height;
  const ink=type.getContext('2d');
  ink.drawImage(source,0,0);ink.globalCompositeOperation='source-in';
  ink.fillStyle='#d6ac5e';ink.fillRect(0,0,type.width,type.height);
  card.drawImage(type,99,88,332,192.65);
  ink.fillStyle=gradient(ink,0,0,90,470,'#811329','#bf2837','#830c23');
  ink.fillRect(0,0,type.width,type.height);
  card.drawImage(type,98,86.7,332,192.65);

  // Hand-drawn signature, rising gently to the right.
  card.save();card.translate(335,294);card.rotate(-.092);card.scale(1.09,1.09);
  const sign='#193e39';
  stroke(card,'M-4 1C0-14 10-15 15-7C21 3 19 27 30 27C34 27 37 24 40 20',sign,2.3);
  stroke(card,'M39-4C45-17 30-12 21 2L4 26C-2 34-5 25 5 23',sign,1.55);
  stroke(card,'M44 12C45 5 33 11 30 20S34 29 44 11C39 20 38 30 50 15C55 9 54 9 52 16S48 32 60 18C73 3 62 5 65 15C67 19 70 16 76 10C67 30 78 25 85 15C96 2 99 12 84 17C79 30 95 25 102 11C101 5 97 12 106 10C118 5 99 26 113 22Q120 20 130 11',sign,1.82);
  disk(card,79,3,1.7,sign,2.2,.4);
  stroke(card,'M1 41C34 31 88 29 124 30Q135 31 112 34',sign,1.2);
  card.restore();card.restore();

  // Folded faces of the sleeve, gilded folds, and a stamped wax seal.
  const sleeve='M5 298 259 388Q270 392 281 388L535 298V418Q535 425 527 425H13Q5 425 5 418Z';
  front.save();front.shadowColor='#56112363';front.shadowBlur=26;front.shadowOffsetY=-5;
  path(front,sleeve,gradient(front,0,320,520,420,'#e94946','#a61123','#820c24','#cd3341'));
  front.restore();
  path(front,'M8 422 170 358 268 390 368 358 532 422Q529 425 522 425H16Z',gradient(front,0,352,0,426,'#76091b','#c52631','#9c0d22'));
  front.save();front.clip(new Path2D(sleeve));grain(front,22000);front.restore();
  stroke(front,'M6 299 270 393 534 299',foil(front),2.3);
  stroke(front,'M6 305 270 399 534 305',foil(front),.8);
  stroke(front,'M16 313V415H524V313',foil(front),.95);
  for(let j=0;j<2;j++){
    front.save();if(j){front.translate(540,0);front.scale(-1,1);}
    for(const [x,y,s] of [[39,354,5],[72,374,4],[123,375,2],[59,346,2],[92,395,3],[37,398,2],[152,390,3]])glint(front,x,y,s,'#f9d38f',1.3);
    front.restore();
  }
  front.save();front.translate(270,389);
  const rim=new Path2D();
  for(let i=0;i<=96;i++){
    const a=TAU*i/96,r=40+sin(8*a)*1.1+cos(13*a)*.95;
    rim.lineTo(r*cos(a),r*sin(a));
  }
  rim.closePath();front.shadowColor='#390212bb';front.shadowBlur=17;front.shadowOffsetY=9;
  front.fillStyle=gradient(front,-28,-32,25,31,'#ffedaf','#c58024','#fff0aa','#af6517','#eba541');front.fill(rim);
  front.shadowColor='transparent';
  disk(front,0,0,35,gradient(front,0,-35,0,34,'#99561c','#fff1a3','#e8ab42'));
  disk(front,0,0,31,gradient(front,-20,-22,15,24,'#eda94a','#ffda74','#be7221'));
  for(let i=0;i<6;i++){
    front.rotate(PI/3);
    stroke(front,'M0 0V-23M-7-18L0-12 7-18M-6-7L0-10 6-7','#914418',2.5);
    stroke(front,'M1 0V-22M-6-17L1-11 8-17M-5-6L1-9 7-6','#fff2b1',1.3);
    disk(front,12,-21,1.5,'#fff0b6');
  }
  disk(front,0,0,4,'#fff3b1');front.restore();
}
if (!$('arrival').hidden) paintChristmasCard();

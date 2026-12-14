'use strict';
// Cut-glass snowflakes, striped candy and metallic ornaments share a WebGL atlas.
function crystal(c,x,y,r,color,wide=1) {
  c.save();c.translate(x,y);c.scale(r/50,r/50);
  for(let i=0;i<6;i++){
    c.rotate(PI/3);
    stroke(c,'M0 0V-46M-11 -41L0 -31 11 -41M-11 -28L0 -18 11 -28M0 -15 11 -6 0 0',color,3.6*wide);
    disk(c,0,-46,3.4,color);
  }
  c.restore();
}
const icePendant=sprite(132,c=>{
  crystal(c,67,69,64,'#492313',1.65);
  crystal(c,66,66,64,gradient(c,5,0,118,112,'#f0b857','#fffce0','#ffc166','#ffffff','#a98038'),1.2);
  crystal(c,65,65,64,'#ffffec',.45);
  halo(c,64,63,17,['#fff','#ffe1a6','#eca13300']);
});
const peppermint=sprite(156,c=>{
  // Sample the centreline to carry the candy stripe around the crook.
  const curve='M52 144V45A26 26 0 1 1 104 45V52';
  stroke(c,curve,'#5c1921',26);stroke(c,curve,'#f6dec5',23);
  c.save();c.setLineDash([13,19]);stroke(c,curve,'#ba081d',23);c.restore();
  for(let i=0;i<3;i++){
    c.save();c.translate([-6,4,-1][i],0);
    stroke(c,curve,['#340a1f68','#fff9d7ba','#ffffe77d'][i],[8,4,1.8][i]);c.restore();
  }
  disk(c,55,32,3.7,'white');
});
function velvetBow(base){
  return sprite(208,c=>{
    const dark='#39091a', shade='#5b1224', gold='#ffcd78';
    const satin=(x,y,a,b)=>gradient(c,x,y,a,b,dark,base,'#ff9679',base,shade,base);
    for(let side of [-1,1]){
      c.save();c.translate(104,86);c.scale(side,side===1?1:.96);c.rotate(side*.08);
      path(c,'M3 1Q32 -3 40 37T69 94L47 89L36 112C11 82 33 46 3 15Z',satin(9,94,58,78));
      stroke(c,'M10 12Q34 15 36 52T60 91',gold,1.5);
      stroke(c,'M8 15C36 46 17 77 36 107','#fdcc80',1.4);
      path(c,'M2 5Q37 18 52 62L38 53L31 68Q28 34 1 20Z',gradient(c,0,0,42,45,shade,base,dark,base));
      path(c,'M3 -7C20 -39 72 -74 87 -49Q98 -27 96 -4C94 31 42 26 6 12Z',satin(15,-54,49,32));
      path(c,'M10 4C45 -5 87 -44 92 -7C95 25 41 26 10 4',gradient(c,45,-24,60,18,dark,'#400618',shade,base));
      path(c,'M9 1Q43 -44 68 -46Q41 -29 29 -1Z','#fff4c221');
      stroke(c,'M9 -8C29 -37 74 -71 86 -45Q92 -26 94 -12',gold,1.8);
      stroke(c,'M11 1C39 -6 85 -45 93 -9C100 22 46 30 9 10','#ffc367',1.7);
      stroke(c,'M9 -2Q36 -20 65 -27','#ffdeb450',1.4);
      c.restore();
    }
    disk(c,104,85,19,satin(85,86,119,84),20);
    stroke(c,'M94 70Q87 81 94 101','#ffca7299',2.3);
    const ran=seed(710);
    for(let i=0;i<1350;i++){
      const x=ran()*208,y=ran()*208;
      c.globalCompositeOperation='source-atop';disk(c,x,y,ran()*.87,'#ffefc64f');
    }
    c.globalCompositeOperation='source-over';
  });
}
const brassBell=sprite(160,c=>{
  const gold=gradient(c,20,0,140,0,'#704011','#fad56d','#fff6c4','#c88a21','#6a340e','#e9ac3b','#fffec6','#91601a');
  stroke(c,'M70 25C59 -3 101 -3 90 25','#f5c369',6);
  disk(c,80,131,16,gold);
  path(c,'M19 121C57 92 21 25 80 20C139 25 103 92 141 121Z',gold);
  stroke(c,'M38 99Q80 86 121 99','#fff4b0',5);
  stroke(c,'M39 92Q80 80 119 92','#713416',2.9);
  disk(c,80,121,65,gold,15);disk(c,80,126,58,'#5d2a11',7);
  stroke(c,'M16 121Q80 109 144 121','#fffcd1',3.5);
  disk(c,80,133,11,gold,10);
  glint(c,53,48,15,'#fffdf1',1.48);
});
// Needle tips catching pockets of fresh snow. Shadows sit below the lit crystals.
const snowCaps=Array.from({length:4},(_,i)=>sprite(126,c=>{
  const r=seed(5001+i);
  for(let j=0;j<63;j++){
    const x=12+r()*101,k=sin(PI*(x-4)/120),y=19+4*cos(x*.12+i)+r()*9;
    const sz=(1+9*r())*k;
    disk(c,x,y+3,sz,'#14283bc4',sz*.58);
    disk(c,x,y,sz,gradient(c,x,y-sz*.4,x+2,y+sz*.5,'#e6f3ff','#acbfcf','#527486'),sz*.59);
  }
  for(let j=0;j<190;j++)disk(c,8+r()*108,12+r()*21,.45+r()*1.35,'#fffae797');
},48));
const pearl=sprite(32,c=>{
  disk(c,16,16,14,'#815017');
  halo(c,16,16,14,['#ffe9ab','#ca8e31','#59320b']);
  disk(c,11,9,5,'#fff6ce',3.5,-.6);
});
for(const scheme of schemes) scheme.bow=velvetBow(scheme.a);

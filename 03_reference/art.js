/* Draw the original cut-paper sprites once into a local RGBA atlas. No images, fonts or network loads. */
(function(g){
 'use strict';
 const tau=Math.PI*2,pi=Math.PI,{sin,cos,abs,pow}=Math;
 const K='#031826',NAV='#092b42',ink='#02131e',pale='#e3faff',cream='#fff2c9';
 const palette=[
  {ice:'#edffef',hot:'#9fffea',lit:'#2de5d5',mid:'#128b9a',lo:'#155575',deep:'#083651',dark:'#072337'},
  {ice:'#fffbd5',hot:'#ffdb78',lit:'#ff9144',mid:'#cf4f34',lo:'#963451',deep:'#582a44',dark:'#321d35'}];
 function canvas(w,h){let c=document.createElement('canvas');c.width=w;c.height=h;return c;}
 function paint(){
  const sheets=canvas(2048,2048),ctx=sheets.getContext('2d'),frames={};let c=ctx;
  function gradient(x,y,x1,y1,steps){
   const a=c.createLinearGradient(x,y,x1,y1);
   steps.forEach((v,i)=>Array.isArray(v)?a.addColorStop(v[0],v[1]):a.addColorStop(i/(steps.length-1),v));
   return a;
  }
  function glow(x,y,r,colors){
   const a=c.createRadialGradient(x,y,.01,x,y,r);
   colors.forEach((col,j)=>a.addColorStop(j/(colors.length-1),col));return a;
  }
  function path(shape,fill,edge,width=1.5){
   const p=typeof shape==='string'?new Path2D(shape):shape;
   if(fill){c.fillStyle=fill;c.fill(p);}
   if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke(p);}
  }
  function line(d,t,w){path(d,null,t,w);}
  function oval(x,y,rx,ry,fill,edge,w=1.5,a=0){
   const p=new Path2D();p.ellipse(x,y,rx,ry,a,0,tau);path(p,fill,edge,w);
  }
  function arc(x,y,r,a,b,col,w){const p=new Path2D();p.arc(x,y,r,a,b);path(p,null,col,w);}
  function mirror(fn){for(let i of [1,-1]){c.save();c.scale(1,i);fn(i);c.restore();}}
  function local(x,y,a,k,fn){c.save();c.translate(x,y);c.rotate(a);c.scale(k,k);fn();c.restore();}
  function frame(key,x,y,w,h,scale,fn){
   if(x+w>2048||y+h>2048)throw Error('atlas overflow '+key);
   for(const f of Object.values(frames))if(x<f.x+f.w&&x+w>f.x&&y<f.y+f.h&&y+h>f.y)throw Error('atlas overlap '+key);
   frames[key]={x,y,w,h};
   c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
   c.translate(x+w*.5,y+h*.5);c.scale(scale,scale);
   c.lineCap='round';c.lineJoin='round';fn();c.restore();
  }
  function screw(x,y,r,col){
   oval(x,y,r+2,r+2,ink);oval(x,y,r,r,col);line('M'+(x-r*.52)+' '+(y+.1)+'h'+r*1.04,NAV,Math.max(1,r*.51));
  }
  function manta(p) {
   // Large five-layer swept lifting surfaces, integral nacelles, segmented pressure hull.
   mirror(sign=>{
    path('M-78 10 Q-166 48 -269 214 L-296 206 Q-227 82 -183 46 L-273 65 Q-308 77 -353 100 Q-320 53 -251 26 L-164 6Z',gradient(-254,40,-218,207,[K,p.mid,p.lo,ink]),p.lit,2.3);
    path('M-125 38 L-236 77 Q-255 97 -265 134 L-235 121 L-186 66Z',p.lit);
    path('M-123 42 L-303 108 L-318 119 Q-310 140 -341 162 L-288 157 Q-227 132 -155 112Z',gradient(-230,79,-201,146,[p.mid,NAV,ink]),p.mid,3);
    path('M-191 73 Q-270 103 -319 118 L-285 132 L-196 102 Z',p.lo,p.mid);
    line('M-314 124L-285 136L-217 112',p.hot,3);
    path('M243 24 Q162 53 68 106 Q-14 155 -93 227 Q-122 256 -166 276 L-196 278 L-163 246 Q-119 184 -114 163 Q-250 204 -307 234 L-270 193 Q-196 119 -190 82 L-112 17Z',gradient(55,47,-74,240,[p.deep,p.lo,ink]),K,6);
    path('M96 82 Q-33 143 -130 250 Q-158 271 -182 274 Q-117 196 -99 149 L-219 193 Q-154 109 -147 56Z',gradient(10,32,-78,254,[p.lit,p.lo,p.deep,ink]),p.hot,2.65);
    path('M146 42 Q54 97 -11 141 L-76 159 Q-164 194 -277 218 Q-199 150 -179 75 L-112 19Z',gradient(-77,47,-61,183,[p.ice,p.lit,p.mid,p.deep]),p.deep,4);
    path('M-198 115 Q-205 145 -277 218 L-234 205 L-129 121 L-99 80Z',gradient(-244,142,-200,200,[p.hot,p.mid,p.deep]),K,3);
    path('M52 87 L-7 109 L-134 140 L-213 171 L-152 119Z',p.lo,p.deep,2);
    line('M63 83 L1 106 L-152 141 L-229 185',p.hot,3.1);
    line('M-84 155 Q-131 212 -144 222',p.lit,2.2);
    path('M-157 60 L-211 117 L-182 111 L-99 82 L-44 75Z',p.dark,plo(p),4);
    for(let k=0;k<5;k++)local(-164+k*16,104-k*4,-.30,1,()=>{path('M-2 0L12 -15L18 -14L8 0Z',k<3?p.lit:p.mid);});
    path('M-64 45 L77 47 L-11 87 L-52 95 L-110 85Z',sign===1?p.ice:'#bee4dc',p.deep,3);
    path('M-24 61 L24 58 L-23 80 L-101 110 L-73 80Z',sign===1?p.mid:p.lo);
    line('M-102 69L-69 83L-1 65',K,2);
    path('M-165 48 L-234 74 L-255 86 L-226 96 L-151 70Z',p.deep,K,3.5);
    line('M-226 84L-182 67',p.ice,5);
    path('M12 91 L-69 117 L-115 132 L-90 110 L-5 83Z','#ff9d4a',p.dark,2);
    path('M-50 140 Q-16 147 99 94 Q116 86 127 82 L87 94 L52 105 L1 122Z',cream);
    screw(-73,138,3.9,cream);
    screw(-114,183,2.8,cream);
    for(let k=0;k<3;k++)line('M'+(-153-k*10)+' '+(153+k*4)+'l-13 14',cream,2.8);
   });
   function plo(c){return c.lo;}
   // Nozzles behind the pressure vessel.
   path('M-58 13L-375 4L-400 0L-375 -4L-58 -13Z',gradient(-380,0,-73,0,[p.lo,p.lit,cream]),p.deep,2);
   oval(-194,0,76,29,p.mid,p.hot,2);
   mirror(()=>{
    path('M-67 0L-173 36L-244 36L-299 13L-269 2L-215 8L-208 0Z',gradient(-201,-4,-199,44,[K,p.lo,NAV]),K,4);
    line('M-272 16L-230 26L-157 21',p.lit,4);
    path('M-140 15 L-188 42 L-97 59 L-53 41 L-99 19Z',p.deep,K,3);
    oval(-177,40,18,7,p.hot);
   });
   path('M-205 0 L-167 -34 Q-88 -69 -29 -65 L49 -62 L108 -48 Q224 -64 306 -17 L371 0 L306 17 Q224 64 108 48 L49 62 L-29 65 Q-88 69 -167 34Z',gradient(0,-70,0,69,[p.lit,cream,p.hot,p.mid,p.deep]),K,5);
   path('M-213 0 Q-51 -80 64 -41 L227 -37 L293 -20 L316 0 L306 24 L153 48 L-105 33Z',gradient(0,-65,0,43,[p.hot,p.ice,'#80bbbc',p.deep]),p.lo,3);
   mirror(sign=>{
    path('M-173 11 Q-87 38 -36 36 L33 33 L143 42 L282 20 L245 42 L101 72 L-19 65 L-130 43Z',sign===1?'#8ab7b9':p.ice,K,3);
    path('M-58 50 L-12 45 L105 57 L252 23 L282 25 L235 47 L96 78 L-42 70 L-97 60Z',sign===1?p.mid:p.hot,p.deep,2.8);
    path('M72 52 L161 44 L205 37 L187 56 L78 79 L47 73Z',K);
    line('M93 65L179 48',p.lit,3.5);
    line('M207 39L300 20',cream,3);
    for(let i=0;i<5;i++)local(-144+i*13,24+i*3.3,.24,1,()=>{path('M0 0L6 12L12 14L6 2Z',K);});
    path('M-60 46L-111 96L-68 89L-22 58Z',p.lo,K,3);
    line('M-46 51L-88 83',p.hot,3.35);
   });
   path('M9 0Q87 -57 172 -39 Q209 -34 273 0 Q203 38 166 39 Q75 56 9 0Z',K,cream,4);
   path('M24 0Q91 -47 168 -35 Q194 -34 242 -5 L237 6 Q131 47 82 27Z',gradient(123,-38,151,32,[p.mid,p.deep,'#071422','#010e17']),p.lo,2);
   path('M91 -30Q156 -45 211 -20 Q141 -28 88 -6 L63 -5Z',p.lit);
   line('M94 -25 Q121 -34 164 -30',p.ice,5);
   path('M120 -27L141 -32L106 20L96 21Z','#dbffff44');
   path('M237 0L254 -15L361 -10L400 0L361 10L254 15Z',gradient(258,-16,262,15,[p.hot,p.ice,p.mid]),K,3);
   path('M-148 0L-85 -25L-3 -19L33 0L-3 19L-85 25Z',gradient(-146,-20,-139,24,[p.mid,p.lo,NAV]),K,3);
   oval(-18,0,38,38,NAV,cream,3);
   arc(-18,0,31,-2.37,2.37,p.lit,6.5);
   oval(-18,0,22,22,p.hot,p.dark,3);
   oval(-18,0,15,15,cream);
   for(let i=0;i<3;i++)line('M'+(-97-i*13)+' -10l12 10 -12 10',p.hot,3.3);
   path('M254 0 L287 -6 L329 0 L287 6Z',K);
   for(let k=0;k<4;k++)oval(261+k*11,0,3,2.8,p.hot);
  }
  for(let i=0;i<2;i++)frame('ship'+i,2,2+596*i,850,586,1,()=>manta(palette[i]));
  function crown(){
   // A rayed jelly shell. The muzzle faces left. Trailing ribbons are separate pieces.
   const red='#f78356',wine='#912943',hot='#ffc984',black='#260f2e',violet='#733871';
   oval(2,0,216,239,glow(4,0,244,['#ff648f','#660f4d','#120e2c']),violet,4);
   for(let k=0;k<25;k++)local(-15,0,k*tau/25,1,()=>{
    path('M192 -13L237 -18L268 0L238 13L192 14Z',gradient(190,0,258,0,[black,wine,red]),black,3);
    line('M223 0H259',hot,2);
   });
   mirror(sign=>{
    path('M-103 147 Q-22 306 174 282 L279 244 Q162 241 133 155 L-28 103Z',gradient(-31,137,130,288,[black,wine,red,hot]),black,5);
    path('M-117 81 Q-38 216 40 247 L156 265 L218 252 Q144 204 141 157 L17 99Z',gradient(-80,142,62,235,[violet,'#f87076',wine]),black,3);
    line('M-88 149Q-15 269 162 262',hot,5);
    path('M31 24 Q114 86 163 153 Q180 206 258 222 L296 206 Q194 174 199 111 L119 8Z',gradient(142,64,246,214,[black,'#b22852',red]),black,5);
    line('M44 32Q143 116 161 153Q201 227 261 218',hot,4);
    for(let k=0;k<4;k++)local(120+k*30,49+k*39,-.33,1,()=>{
     oval(0,0,20,12,black,red,2);oval(0,0,10,7,hot);
    });
    path('M-249 15 Q-235 158 -78 211 Q-6 249 103 236 Q3 154 -21 55 L-125 14Z',gradient(-141,12,-41,229,['#541843',wine,'#e64e60','#ff7d52']),black,4);
    path('M-238 44 Q-163 129 -96 132 Q30 176 82 224 Q-8 248 -139 159 Q-217 120 -238 44Z',gradient(-198,65,-3,221,[hot,red,'#c5325b',wine]),black,3);
    line('M-221 81 Q-140 181 47 219',hot,4);
    for(let k=0;k<7;k++)local(-199+k*33,98+24*k-k*k*1.4,.3,1,()=>{oval(0,0,8,5,cream);});
    path('M-240 39Q-165 38 -69 139Q-97 210 -59 259 Q-170 224 -208 128Z',gradient(-247,50,-98,202,[black,wine,'#d44855','#73244e']),black,6);
    line('M-221 83 Q-163 203 -72 247',red,6);
    line('M-229 66 Q-170 63 -103 135',hot,3);
    for(let i=0;i<4;i++)local(-205+i*25,105+i*28,.65,1,()=>{oval(0,0,9,5,hot);});
   });
   path('M-226 0Q-140 -197 25 -151Q169 -125 215 0Q169 125 25 151Q-140 197 -226 0Z',gradient(0,-153,-30,156,[hot,'#ec5d52','#822456','#320d2e','#ff7053']),black,6);
   path('M-155 0Q-38 -173 111 -82L206 0L111 82Q-38 173 -155 0Z',gradient(-119,-113,92,98,[black,'#64184e','#a53252',red]),hot,3);
   mirror(()=>{
    path('M-26 21L137 63L217 40L99 95L-58 93Z',black,'#d83855',3.5);
    for(let i=0;i<6;i++)oval(11+i*24,72-i*1.65,6,3.7,hot);
   });
   for(let k=0;k<12;k++)local(-24,0,k*pi/6,1,()=>{path('M74 0L127 -9L153 0L127 8Z',red,black,2);});
   for(let [r,col] of [[109,black],[97,red],[88,'#200e2f'],[68,wine],[61,hot],[54,'#170b20']])oval(-24,0,r,r,col);
   for(let k=0;k<8;k++)arc(-24,0,77,k*pi/4,k*pi/4+.47,hot,4);
   for(let k=0;k<9;k++)local(-24,0,k*tau/9,1,()=>{path('M29 0L85 12L51 21Z',wine,red,1.8);});
   oval(-24,0,43,43,glow(-24,0,47,[cream,'#ffbb54','#ff7734']),hot,4);
   path('M-24 -38 Q-51 0 -24 38Q4 0 -24 -38Z',black);
   oval(-29,-15,7,9,pale);
  }
  frame('crown',861,2,650,650,1.03,crown);
  function enemy(name,p){
   const sz=name==='fan'?1:1;
   mirror(()=>{
    if(name==='shoal'){
     path('M-48 0 Q-40 26 -3 34 L41 59 L25 21 L61 3 L9 0Z',gradient(-49,0,7,61,[p.hot,p.mid,p.deep]),p.dark,4);
     path('M-42 0L10 8L52 30L63 17L25 1Z',p.lo,p.lit,2);
     line('M-24 10L17 25L33 45',p.ice,3);
    }else if(name==='kite'){
     path('M-55 0L-12 43L11 79L14 47L61 26L23 0Z',gradient(-48,-4,10,58,[p.lit,p.mid,p.deep]),p.dark,4);
     path('M-58 0 Q-5 79 17 76L-4 33L26 9Z',p.lo,p.lit,3);
     path('M-49 28L-11 42L1 60L-29 52Z',p.ice);
     line('M6 18L42 29L17 39',p.hot,3);
    }else{
     for(let k=0;k<4;k++)local(0,0,k*pi/4,1,()=>{
      path('M36 0L65 6L86 31L56 27L29 21Z',p.deep,p.lit,3);
      line('M58 13L76 28',p.hot,4);
     });
     path('M-74 0Q-42 72 16 65Q71 60 75 0Z',gradient(-71,33,26,46,[p.ice,p.mid,p.lo]),p.dark,4);
     path('M-58 0Q-16 52 41 51L49 33L31 8Z',p.deep,p.hot,3);
     for(let i=0;i<4;i++)oval(-26+i*16,44+7*sin(i*.87),3,3,p.hot);
    }
   });
   const r=name==='shoal'?23:name==='kite'?29:40;
   oval(-8,0,r,r,p.dark,p.hot,3.8);
   oval(-8,0,r*.62,r*.62,p.lit);
   path('M'+(-8-r*.43)+' 0 l'+r*.42+' -'+r*.64+'l'+r*.33+' '+r*.64+'l-'+r*.33+' '+r*.64+'Z',p.ice);
  }
  for(let k=0;k<2;k++){
   let p=palette[k],cx=860+k*245,off=2+k*262;
   for(const [j,n,sc] of [[0,'shoal',1.47],[1,'kite',1.31],[2,'fan',1.21]])
    frame(n+k,cx,673+239*j,236,234,sc,()=>enemy(n,p));
   frame('ball'+k,1361,668+157*k,149,149,1,()=>{
    oval(0,0,73,73,glow(0,0,73,[p.mid+'d0',p.lit+'70',p.mid+'24',p.lit+'00']));
    if(!k){
     oval(0,0,40,40,'#053043',p.dark,6);
     oval(0,0,37,37,'#096072',p.lit,11);
     oval(0,0,30,30,NAV,p.ice,7);
     oval(0,0,10,10,p.hot);
    }else{
     path('M0 -58L40 0L0 58L-40 0Z',p.lit,p.dark,5);
     path('M0 -41L26 0L0 41L-26 0Z',p.ice,p.hot,6);
     path('M0 -15L10 0L0 15L-10 0Z',p.mid);
    }
   });
   frame('dart'+k,1516,off+20,320,74,1,()=>{
    path('M-156 0L75 -14Q140 -15 156 0Q140 15 75 14Z',gradient(-155,0,125,0,[p.lit+'00',p.mid,p.lit,p.ice]));
    path('M-83 0L105 -6L148 0L105 6Z',p.ice);
   });
   frame('halo'+k,1517,off+102,148,148,1,()=>{
    oval(0,0,72,72,glow(0,0,72,[p.hot+'d1',p.lit+'92',p.mid+'30',p.mid+'00']));
   });
   frame('ring'+k,1679,off+102,148,148,1,()=>{
    oval(0,0,61,61,null,p.hot,3);
    for(let i=0;i<3;i++)arc(0,0,67,i*tau/3,i*tau/3+.88,p.lit,4);
   });
   frame('bar'+k,1850,off+20,168,80,1,()=>{
    path('M-73 0L0 -13L73 0L0 13Z',p.lit);oval(0,0,19,7,p.ice);
   });
   frame('plasma'+k,1363,1010+k*82,523,75,1,()=>{
    const fill=gradient(-244,0,212,0,[p.lit+'00',p.lit+'72',p.hot,p.ice]);
    path('M-259 0 Q-146 -4 -39 -18Q55 -33 235 -27L256 -17L256 17 L235 27Q55 33 -39 18Q-122 4 -259 0Z',fill);
   });
   frame('shard'+k,1883,off+129,74,74,1,()=>{path('M-32 0L17 -9L35 -1L12 11Z',p.hot,p.ice);});
  }
  frame('tendril',3,1214,849,102,1,()=>{
   let d='M-404 0Q-234 -74 -55 0Q104 86 411 -20Q111 41 -62 -16Q-225 -78 -404 0Z';
   path(d,gradient(-395,0,408,0,['#7b265e','#fe6a6b','#ffbb64','#ffd58310']));
   line('M-414 0Q-234 -75 -58 -4Q100 65 410 -20','#fffabe9a',2);
   for(let j=0;j<9;j++)oval(-299+61*j,25*sin(j*.61-1.66)-8,6-abs(j-4)*.64,4.6,cream);
  });
  frame('disc',860,1415,302,302,1,()=>{
   oval(0,0,144,144,null,'#c4fbeb90',1.5);
   for(let i=0;i<72;i++)local(0,0,i*tau/72,1,()=>{
    line('M136 0H'+(i%6?'141':'148'),'#a7f4e5',i%6?1.5:3);
   });
   for(let i=0;i<4;i++)arc(0,0,127,i*pi/2+.07,i*pi/2+.86,'#a1f3e9',2);
  });
  frame('light',1175,1414,178,178,1,()=>{
   oval(0,0,84,84,glow(0,0,84,['#ffffffff','#e1fff399','#a8fffe25','#ccffff00']));
  });
  frame('bubble',1378,1416,127,127,1,()=>{
   oval(0,0,49,49,glow(-9,-11,72,['#06394928','#a5fbff19','#2fd2c073']), '#93fffdb3',3);
   arc(-1,0,42,-2.53,-1.04,'#dcffffcc',5);
   oval(-25,-23,8.6,5.7,'#eeffffb5',null,0,-.5);
  });
  frame('spark',1512,1418,115,115,1,()=>{
   path('M-55 0Q0 -2 0 -55Q3 -1 55 0Q1 5 0 55Q-4 1 -55 0Z','#effff4');
  });
  frame('beam',5,1336,828,133,1,()=>{
   c.fillStyle=gradient(0,-65,0,65,['#fffdf100','#ffc58a82',cream,'#ffffff',cream,'#ff867282','#ff776600']);
   c.fillRect(-414,-65,828,130);
  });
  frame('hazard',3,1486,830,62,1,()=>{
   c.fillStyle='#ff9b431a';c.fillRect(-415,-30,830,60);
   for(let i=-443;i<452;i+=21)line('M'+i+' -32l-41 68','#ffc66f45',8);
   line('M-416 -29H416 M-416 29H416','#ffcb89d3',3);
  });
  frame('dot',1637,1418,52,52,1,()=>oval(0,0,21,21,'#f8fff4'));
  frame('badge',1700,1422,122,122,1,()=>{
   oval(0,0,46,46,ink,cream,7);
   oval(0,0,28,28,'white');
   for(let k=0;k<4;k++)local(0,0,k*pi/2,1,()=>line('M33 0H54',cream,5));
  });
  frame('ray',1515,547,501,100,1,()=>{
   c.fillStyle=gradient(-240,0,250,0,['#f2ffff00','#79ecde63','#d6fff522','#79ecde00']);
   c.fillRect(-245,-7,492,14);
  });
  return {canvas:sheets,frames};
 }
 function trench(){
  const w=1536,h=864,b=canvas(w,h),c=b.getContext('2d',{alpha:false});
  c.scale(w/1280,h/720);
  let rand=64315;
  const r=()=>((rand=(Math.imul(rand,1664525)+1013904223)>>>0)/4294967296);
  const choose=(a,b)=>a+r()*(b-a);
  function poly(ps,fill,stroke,n=1){
   c.beginPath();c.moveTo(ps[0][0],ps[0][1]);for(let j=1;j<ps.length;j++)c.lineTo(ps[j][0],ps[j][1]);c.closePath();
   if(fill){c.fillStyle=fill;c.fill();}
   if(stroke){c.strokeStyle=stroke;c.lineWidth=n;c.stroke();}
  }
  function shade(x,y,R,colors){
   const s=c.createRadialGradient(x,y,0,x,y,R);
   colors.forEach((z,i)=>s.addColorStop(i/(colors.length-1),z));return s;
  }
  function cone(x,y,x1,y1,colors){
   const s=c.createLinearGradient(x,y,x1,y1);colors.forEach((z,i)=>s.addColorStop(i/(colors.length-1),z));return s;
  }
  const oval=(x,y,rx,ry,f)=>{c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);c.fillStyle=f;c.fill();};
  const solid=(x,y,w,h,p)=>{c.fillStyle=p;c.fillRect(x,y,w,h);};
  solid(0,0,1280,720,cone(0,-53,0,747,['#0c5b72','#0a415a','#06314b','#041d34','#031728']));
  solid(0,0,1280,720,shade(872,-139,781,['#74f8d992','#1596a981','#0862774a','#051d3e00']));
  for(let i=0;i<43;i++){
   const x=r()*1760,l=choose(5,111),dx=-173-r()*375;
   const f=cone(0,-40,0,643,['#a9ffdd'+Math.round(6+30*r()).toString(16).padStart(2,'0'),'#5ddbc60a','#2187a200']);
   poly([[x,0],[x+l,0],[x+dx+l*1.15,679],[x+dx-l*.75,686]],f);
  }
  for(let j=0;j<69;j++){
   const x=choose(-80,1320),y=pow(r(),2)*100,length=choose(22,133);
   poly([[x-length,y],[x,y-choose(0,6)],[x+length*.75,y],[x-4,y+choose(0,4)]],r()>.45?'#a1f5e327':'#013b4c36');
  }
  // Deep silhouettes and two rings of a flooded astrolabe.
  const rock=(x,y,width,height,p,stroke)=>{
   const pts=[[x-width*.66,y+height],[x-width*.66,y+height*.68],[x-width*.49,y+height*.55],[x-width*.45,y+height*.15],[x-width*.27,y],[x+width*.07,y+height*.03],[x+width*.27,y-height*.04],[x+width*.44,y+height*.33],[x+width*.54,y+height*.34],[x+width*.64,y+height]];
   poly(pts,p,stroke);
  };
  for(let j=0;j<35;j++){
   const x=choose(-50,1400),y=choose(306,554)+72*sin(x*.015);
   rock(x,y,choose(20,114),723-y,'#03304965');
  }
  function ruins(x,y,R,tilt,hue,edge){
   c.save();c.translate(x,y);c.rotate(tilt);c.scale(.94,1);
   for(let j=0;j<16;j++){
    if([2,6,7,12,14].includes(j))continue;
    c.save();c.rotate(tau/16*j);
    const verts=[],rr=R*(j%2?.973:1);
    for(let k=0;k<=12;k++){const a=choose(.001,.005)+.373*k/12;verts.push([rr*cos(a),rr*sin(a)]);}
    for(let k=12;k>=0;k--){const a=.373*k/12;verts.push([R*.848*cos(a),R*.848*sin(a)]);}
    poly(verts,hue,edge,1.7);
    for(let i=0;i<4;i++){
     c.rotate(.08);solid(R*.872,-1.4,R*(i%2?.076:.041),2,edge);
    }
    c.restore();
   }
   c.strokeStyle=edge;c.lineWidth=2.3;c.beginPath();c.arc(0,0,R*.767,.62,5.92);c.stroke();
   c.strokeStyle=hue;c.lineWidth=7.6;c.beginPath();c.arc(0,0,R*1.09,1.81,5.84);c.stroke();
   c.restore();
  }
  ruins(947,381,321,.37,'#042a4147','#45ccd12a');
  ruins(130,481,236,-.48,'#042a4182','#51cacb1b');
  for(let j=0;j<23;j++){
   let x=choose(0,1280),y=choose(361,621),wid=choose(8,36);
   c.save();c.translate(x,y);c.rotate(choose(-.23,.23));solid(-wid*.5,0,wid,441,'#03233588');
   solid(-wid*.77,13,wid*1.54,9,'#032838ab');solid(-wid*.78,9,wid*1.56,3,'#339da944');c.restore();
  }
  function school(x,y,n,dir){
   c.save();c.translate(x,y);c.scale(dir,1);
   for(let i=0;i<n;i++){
    const u=choose(-142,124),v=choose(-43,43)+sin(.019*u)*18;
    const s=choose(.26,.93);
    c.save();c.translate(u,v);c.scale(s,s);c.rotate(.11*sin(u*.015));
    poly([[-10,1],[-16,-5],[-16,6],[-10,2],[0,5],[13,0],[1,-4]],'#04263788');
    c.restore();
   }c.restore();
  }
  school(275,165,17,1);school(1085,487,24,-1);school(725,219,11,1);
  function coral(x,y,theta,L,thick,level,tint,lit){
    if(y>790||x<-90||x>1370)return;
    const tx=x+cos(theta)*L,ty=y+sin(theta)*L;
    c.beginPath();c.moveTo(x,y);
    c.quadraticCurveTo(x+cos(theta+.18)*L*.62,y+sin(theta+.18)*L*.62,tx,ty);
    c.lineCap='round';c.strokeStyle=tint;c.lineWidth=thick;c.stroke();
    if(level>0){
     coral(tx,ty,theta+choose(-.32,.41),L*choose(.66,.85),thick*.74,level-1,tint,lit);
     coral(tx,ty,theta+(r()>.5?1:-1)*choose(.61,1.24),L*choose(.4,.81),thick*.7,level-1,tint,lit);
    }else if(lit&&r()>.43){
      oval(tx,ty,10,10,shade(tx,ty,10,[lit+'61',lit+'00']));oval(tx,ty,1.75,1.75,lit);
    }
  }
  for(let layer=0;layer<3;layer++){
   const dark=['#092b42','#031b2d','#01111d'][layer];
   for(let j=0;j<21;j++){
    const x=choose(-40,1320);
    const y=545+layer*55+36*sin(x*.012+layer*.5)+r()*64-59*pow(abs(x-640)/640,5);
    if(r()>.4)coral(x,y+10,-1.57+choose(-.55,.55),choose(14,44),choose(5,10),4,dark,layer>0&&r()>.53?'#ffbb5b':'');
    rock(x,y,choose(69,178),260,dark);
   }
  }
  for(const sign of [-1,1]){
   const x0=sign===1?0:1280;
   for(let i=0;i<13;i++){
    const x=x0+sign*choose(-14,168),y=choose(630,769);
    const ht=choose(44,207),w=choose(11,41);
    c.fillStyle=cone(x,y-ht,x,y,['#074152','#021429']);
    c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+w,y-ht*.53,x-w,y-ht*.78,x+12,y-ht);
    c.bezierCurveTo(x+w*.92,y-ht*.64,x+w*1.25,y-ht*.51,x+w*.4,y);c.fill();
   }
   coral(x0+31*sign,603,-1.34+(sign===1?.2:-.54),73,12,5,'#021824','#2bcfc7');
  }
  const v=shade(688,346,795,['#03132100','#03132106','#01132232','#010f20a1']);solid(0,0,1280,720,v);
  for(let j=0;j<1700;j++){
   const x=choose(0,1280),y=choose(0,720),a=choose(.044,.34),rr=choose(.2,1.2);
   oval(x,y,rr,rr,'rgba(134,241,220,'+a+')');
  }
  // Subtle dither prevents banding on low contrast screens.
  const pixels=c.getImageData(0,0,w,h),data=pixels.data;
  for(let j=0;j<data.length;j+=4){const d=(r()-.5)*5;data[j]+=d;data[j+1]+=d;data[j+2]+=d;}
  c.putImageData(pixels,0,0);
  return b;
 }
 g.GlassArt={paint,trench,palette};
})(globalThis);


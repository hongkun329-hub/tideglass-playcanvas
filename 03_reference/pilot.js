/* Example evaluation agent. Only reads the current world and emits ordinary directional controls. */
(function(root,create){
 if(typeof module==='object' && module.exports) module.exports=create();
 else root.TidePilot=create();
})(globalThis,function(){
 'use strict';
 function command(d){
  const s=d.ship;
  let goalX=d.boss?265:228, goalY=d.enemies.filter(e=>!e.dead && e.x>260 && e.x<1305)
    .sort((a,b)=>a.x-b.x)[0]?.y ?? 354;
  const lane=d.beams.find(b=>b.delay-b.age<37 && Math.abs(b.y-s.y)<b.half+57);
  if(lane)goalY=lane.y+(s.y>lane.y && lane.y<539 || lane.y<155?111:-111);
  const keys={x:Math.abs(s.x-goalX)>7?Math.sign(goalX-s.x):0,y:Math.abs(s.y-goalY)>6?Math.sign(goalY-s.y):0};
  let polarity=[0,0];
  for (const b of d.bullets){
   if(Math.abs(b.x-s.x)>92 || Math.abs(b.y-s.y)>103)continue;
   for(let i=1;i<=7;i++){
    const x=b.x+b.vx*i-s.x-keys.x*6.23*i,y=b.y+b.vy*i-s.y-keys.y*6.23*i;
    if(x*x+y*y<(b.r+10)**2){polarity[b.c]+=10/(1+i);break;}
   }
  }
  let priority=polarity[1-s.c];
  keys.flip=s.swap===0 && priority>polarity[s.c]+.01;
  const risk=(priority>0 && (!keys.flip || polarity[s.c]>0)) || lane && lane.age+6>lane.delay && Math.abs(lane.y-s.y)<lane.half+12;
  keys.burst=s.charge>=12 && (risk || d.boss && !d.boss.protected && d.bullets.length>50 && s.guard<10);
  return keys;
 }
 return {command};
});


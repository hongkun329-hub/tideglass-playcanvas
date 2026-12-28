/* Tideglass · deterministic world. No wall clock, DOM, engine, file or network dependencies. */
(function (root, make) {
  const api = make();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.TideSim = api;
})(globalThis, function () {
  'use strict';
  const W=1280,H=720,STEP=1/60,TAU=Math.PI*2,CHARGE=12;
  const {sin,cos,atan2,hypot,abs,min,max,floor,round}=Math;
  const clamp=(n,a,b)=>min(b,max(a,n));
  const sq=(x,y)=>x*x+y*y;
  const hit=(x,y,r)=>sq(x,y)<=r*r;
  const rate=[1,1.18,1.32];
  const PROGRAM = [
    // time, pattern, count, lane center, color
    [  48,'shoal',4,225,0], [ 218,'shoal',4,496,1],
    [ 395,'kite',2,315,0], [ 537,'shoal',4,495,0],
    [ 705,'fan',1,359,1], [ 845,'kite',2,277,1],
    [1022,'shoal',5,393,1], [1127,'fan',1,192,0],
    [1211,'fan',1,518,1],[1392,'shoal',5,338,0],
    [1625,'kite',3,210,0], [1733,'fan',1,458,1],
    [1892,'shoal',5,240,1], [1952,'shoal',5,485,0],
    [2115,'fan',1,345,0], [2177,'kite',3,220,1],
    [2378,'fan',1,492,0], [2418,'fan',1,202,1],
    [2550,'shoal',6,390,0],[2754,'kite',3,245,0],
    [2858,'fan',1,390,1], [3130,'boss',1,360,0]
  ];
  class Dive {
    constructor(seed=72531) {
      this.seed=seed>>>0;
      this.reset();
    }
    reset() {
      this.rng=this.seed; this.tick=0; this.cursor=0; this.uid=0;
      this.mode='play'; this.beforePause='play';this.stage=1;
      this.shots=[]; this.enemies=[]; this.bullets=[]; this.beams=[]; this.events=[];
      this.stats={absorbed:0,grazed:0,kills:0,swaps:0,pulses:0,hits:0,bossPhase:0,peak:0,damage:0};
      this.score=0; this.chain=0; this.chainUntil=0; this.boss=null;
      this.ship={x:187,y:360,c:0,r:6,health:5,charge:0,guard:0,swap:0,flap:0,gun:0,bank:0};
      this.note=''; this.noteLife=0; this.noteSub='';
      this.banner('01   /   浅海哨群','SHOAL     ·     吸收同色弹',145);
    }
    random() {
      this.rng=(Math.imul(1664525,this.rng)+1013904223)>>>0;
      return this.rng/4294967296;
    }
    add(type,x,y,c=0,n=0){this.events.push({type,x,y,c,n});}
    banner(a,b,life=105){this.note=a;this.noteSub=b;this.noteLife=life;}
    pause() {
      if(this.mode==='play'){this.mode='pause';this.events=[];}
      else if(this.mode==='pause')this.mode='play';
    }
    points(base,build=false){
      if(build){
        this.chain++;
        this.chainUntil=this.tick+125;
        this.stats.peak=max(this.chain,this.stats.peak);
      }
      this.score+=round(base*(1+min(4,floor(this.chain/8))*.5));
    }
    spawn(type,x,y,c,offset=0) {
      const hp={shoal:3,kite:11,fan:24,boss:534}[type];
      const e={id:++this.uid,type,x,y,base:y,c,seed:offset,age:0,hp,maxHp:hp,
        r:{shoal:25,kite:31,fan:43,boss:90}[type],phase:1,agePhase:0,flash:0,turn:0,drift:0,protected:0};
      if(type==='boss'){
        this.boss=e;this.stats.bossPhase=1;
        e.protected=86;this.bullets=[];this.beams=[];this.enemies=[];
        this.ship.health=min(5,this.ship.health+1);
        this.ship.guard=max(93,this.ship.guard);
        this.banner('03   /   玻璃王冠','CROWN OF THE TRENCH     ·     耐久修复',134);
      }
      this.enemies.push(e);
      return e;
    }
    program() {
      const t=this.tick;
      if(t===414)this.banner('异色擦弹   /   积分加成','GRAZE     ·     用白芯避开异色弹',98);
      if(t===1500){
        this.stage=2;
        this.ship.health=min(5,this.ship.health+1);
        this.banner('02   /   断层回流','RIP CURRENT     ·     耐久修复',124);
        this.add('heal',this.ship.x,this.ship.y,this.ship.c);
      }
      if(t===1700)this.beam(253);
      if(t===2000)this.beam(501);
      if(t===2360)this.beam(this.ship.y);
      if(t===2675)this.beam(this.ship.y);
      if(t===2990){this.stage=3;this.banner('深度警报','DANGER    /    大型回声接近',115);}
      while(this.cursor<PROGRAM.length && t>=PROGRAM[this.cursor][0]){
        const [,kind,count,yy,color]=PROGRAM[this.cursor++];
        for(let j=0;j<count;j++){
          let x=1368+j*69,y=yy,shade=color;
          if(kind==='kite'){y=yy+j*123;x=1357+j*90;shade=(color+j)%2;}
          if(kind==='boss')x=1500;
          this.spawn(kind,x,y,shade,j);
        }
      }
    }
    shoot(x,y,a,v,c,r=7,drift=0){
      if(this.bullets.length>=420)return;
      this.bullets.push({id:++this.uid,x,y,c,r,vx:cos(a)*v,vy:sin(a)*v,age:0,drift,grazed:false});
    }
    fan(e,dir,n,spread,speed,c,twist=0,r=7) {
      for(let i=0;i<n;i++)this.shoot(e.x-e.r*.45,e.y,dir+(n===1?0:spread*(i/(n-1)-.5)),speed,c===2?i%2:c,r,twist);
    }
    beam(y,delay=72,duration=29,half=29) {
      this.beams.push({id:++this.uid,y:clamp(y,104,615),delay,duration,half,age:0});
    }
    updateShip(k) {
      const s=this.ship;
      s.guard=max(0,s.guard-1);s.swap=max(0,s.swap-1);s.flap=max(0,s.flap-1);
      if(k.flip && s.swap===0){
        s.c=1-s.c;s.swap=7;s.flap=22;this.stats.swaps++;this.add('switch',s.x,s.y,s.c);
      }
      if(k.burst){
        if(s.charge>=CHARGE){
          s.charge=0;s.guard=max(s.guard,76);this.stats.pulses++;this.add('burst',s.x,s.y,s.c);
          this.points(this.bullets.length*9);
          this.bullets=[];
          for(const enemy of this.enemies){
            if(enemy.x>-40 && enemy.x<=W+20)this.damage(enemy,enemy.type==='boss'?27:18);
          }
        }else this.add('empty',s.x,s.y,s.c);
      }
      let dx=clamp(Number(k.x)||0,-1,1),dy=clamp(Number(k.y)||0,-1,1);
      let speed=k.slow?3.04:6.6;
      if(Number.isFinite(k.tx)&&Number.isFinite(k.ty)){
        dx=k.tx-s.x;dy=k.ty-s.y;speed=min(speed,hypot(dx,dy));
      }
      const len=max(1,hypot(dx,dy));
      s.x=clamp(s.x+speed*dx/len,32,W-35);
      s.y=clamp(s.y+speed*dy/len,69,H-50);
      s.bank=s.bank*.80+.2*dy/len;
      if(--s.gun<=0){
        s.gun=6;
        for(const dir of [-1,1])this.shots.push({x:s.x+29,y:s.y+dir*8,c:s.c,vx:17.3,vy:dir*.10});
        this.add('shot',s.x+39,s.y,s.c);
      }
    }
    bossTick(e){
      const t=e.agePhase,j=e.phase;
      e.x=max(1008,e.x-(e.x>1130?6.15:4.03));
      e.y=358+sin(e.age*.0185)*122+sin(e.age*.031)*37;
      if(t<=90 && j===1 || e.protected>0)return;
      const tempo=[0,30,25,21][j];
      if(t%tempo===1){
        const n=[0,15,19,22][j];
        const a=j===1?-.42+sin(t*.026)*.28:j===2?.386*sin(t*.014):sin(t*.025)*.51;
        this.fan(e,Math.PI+a,n,3.42,2.83*rate[j-1],floor(t/tempo)%2,j===2?.0021*sin(t*.009):0,7.8);
      }
      if(t%102===60){
        const dir=atan2(this.ship.y-e.y,this.ship.x-e.x);
        this.fan(e,dir,6+j,.84,4.06+.18*j,floor(t/102)%2,0,8.4);
      }
      if(j>=2 && t%209===85)this.beam(this.ship.y,70,27,28);
      if(j===3 && t%235===190){
        for(const y of [215,502])this.beam(y,79,32,31);
      }
      if(j===3 && t%154===58){
        for(const sign of [-1,1])this.fan({x:e.x-60,y:e.y+sign*94,r:12},Math.PI,10,2.44,2.68,sign>0?0:1,.0021*sign);
      }
    }
    updateEnemies(){
      for (const e of this.enemies){
        if(e.dead)continue;
        const t=++e.age; e.agePhase++;e.flash=max(0,e.flash-1);e.protected=max(0,e.protected-1);
        const aim=()=>atan2(this.ship.y-e.y,this.ship.x-e.x);
        if(e.type==='shoal'){
          e.x-=3.46;e.y=e.base+sin(t*.045-e.seed*.71)*79;
          e.turn=.21*cos(t*.045-e.seed*.71);
          if(t===67+e.seed*11 || t===174+e.seed*9 || t===264+e.seed*7)this.fan(e,aim(),3,.55,3.31,e.c);
        }else if(e.type==='kite'){
          e.x-=t<73?6.2:t<273?.85:5.9;
          e.y=e.base+sin(t*.037+e.seed)*69;
          e.turn=sin(t*.025)*.26;
          if(t%66===32 && t<316)this.fan(e,aim(),5,.88,3.68,e.c);
        }else if(e.type==='fan'){
          e.x-=t<83?4.75:t<360?.725:5.64;
          e.y=e.base+sin(t*.031)*76;
          if(t>60 && t%39===17 && t<393)this.fan(e,Math.PI+.26*cos(t*.028),13,3.1,2.47,(e.c+floor(t/39))%2,.0014*sin(t*.026));
        }else this.bossTick(e);
      }
    }
    damage(e,amount){
      if(e.protected>0 || e.dead)return;
      const prev=e.hp;e.hp=max(0,e.hp-amount);e.flash=4;
      if(e.type==='boss' && e.phase<3 && e.hp<=e.maxHp*(3-e.phase)/3){
        e.hp=e.maxHp*(3-e.phase)/3;
        e.phase++;e.agePhase=0;e.protected=66;this.bullets=[];this.beams=[];
        this.stats.bossPhase=e.phase;this.ship.guard=max(this.ship.guard,63);
        this.add('crack',e.x,e.y,e.phase%2,e.phase);
        this.banner(e.phase===2?'王冠裂隙   /   二段':'最后回响   /   三段',e.phase===2?'避开白色压缩流':'双重压缩流启动',82);
      }
      this.stats.damage+=prev-e.hp;
      if(e.hp>0)return;
      e.dead=true;this.stats.kills++;
      this.points({shoal:190,kite:440,fan:840,boss:8100}[e.type],true);
      this.add('kill',e.x,e.y,e.c,e.r);
      if(e.type==='boss'){
        this.mode='won';this.bullets=[];this.beams=[];this.boss=null;
        this.points(1000*this.ship.health);this.add('won',e.x,e.y,e.c);
      }
    }
    hurt(){
      const s=this.ship;
      if(s.guard>0 || this.mode!=='play')return;
      s.health=max(0,s.health-1);s.guard=102;
      this.chain=0;this.stats.hits++;this.add('hit',s.x,s.y,1-s.c);
      if(s.health===0)this.mode='lost';
    }
    collide() {
      const p=this.ship;
      for (const shot of this.shots){
        shot.x+=shot.vx;shot.y+=shot.vy;
        for (const e of this.enemies) if(!e.dead && e.x<W+32 && hit(e.x-shot.x,e.y-shot.y,e.r+5)){
          this.damage(e,1);shot.dead=true;
          this.add('tap',shot.x,shot.y,shot.c);break;
        }
      }
      this.shots=this.shots.filter(a=>!a.dead&&a.x<W+35);
      if(this.mode!=='play')return;
      for (const e of this.enemies)if(!e.dead&&hit(e.x-p.x,e.y-p.y,e.r*.76+p.r))this.hurt();
      for(const q of this.bullets){
        if(q.drift){
          const r=cos(q.drift),g=sin(q.drift);
          const vx=q.vx*r-q.vy*g;q.vy=q.vx*g+q.vy*r;q.vx=vx;
        }
        q.x+=q.vx;q.y+=q.vy;q.age++;
        const d=sq(q.x-p.x,q.y-p.y);
        if(q.c===p.c && d<=(q.r+26)**2){
          q.dead=true;this.stats.absorbed++;this.points(70,true);
          const was=p.charge;
          p.charge=min(CHARGE,p.charge+1);
          this.add('absorb',q.x,q.y,q.c);
          if(was<CHARGE&&p.charge===CHARGE)this.add('ready',p.x,p.y,p.c);
        } else if(q.c!==p.c && d<=(q.r+p.r)**2){
          this.hurt();q.dead=true;
        }else if(q.c!==p.c && !q.grazed && d<=(q.r+27)**2 && p.guard===0){
          this.stats.grazed++;q.grazed=true;this.points(45,true);this.add('graze',q.x,q.y,q.c);
        }
      }
      for (const l of this.beams){
        l.age++;
        if(l.age===l.delay)this.add('beam',p.x,l.y,2);
        if(l.age>=l.delay && l.age<l.delay+l.duration && abs(p.y-l.y)<l.half+p.r)this.hurt();
      }
      this.beams=this.beams.filter(l=>l.age<l.delay+l.duration);
      this.bullets=this.bullets.filter(q=>!q.dead && q.x>-38 && q.x<W+64 && q.y>-38 && q.y<H+38 && q.age<650);
      this.enemies=this.enemies.filter(e=>!e.dead&&e.x>-84);
    }
    step(k={}){
      this.events=[];
      if(this.mode!=='play')return;
      this.tick++;this.noteLife=max(0,this.noteLife-1);
      if(this.tick>this.chainUntil)this.chain=0;
      this.program();this.updateShip(k);
      if(this.mode==='play'){this.updateEnemies();this.collide();}
    }
  }
  return {Dive,W,H,STEP,CHARGE,PROGRAM};
});


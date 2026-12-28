/* Menus, input, procedural sound effects and the 60 Hz accumulator. */
(function(){
 'use strict';
 const el=id=>document.getElementById(id);
 const stage=el('stage');
 const readNum=(key,fallback=0)=>{try{const z=localStorage.getItem('tideglass.'+key);if(z!==null&&Number.isFinite(+z))return +z;}catch{}return fallback;};
 function save(key,v){try{localStorage.setItem('tideglass.'+key,String(v));}catch{}}
 const pad=n=>String(n).padStart(6,'0');
 let best=Math.max(0,Math.floor(readNum('record'))),sound=!!readNum('sfx',1),audio=null;
 let demo=false,acc=0,screen='home',keys=new Set(),queuedFlip=false,queuedBurst=false,target=null,pointer=null,red=0,frame=0;
 const parsed=new URLSearchParams(location.search);
 const coarse=matchMedia('(pointer:coarse)').matches;
 const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const put=(id,v)=>{if(el(id).textContent!==v)el(id).textContent=v;};
 function unlock(){
  if(!sound)return;
  try{
   if(!audio)audio=new (window.AudioContext||window.webkitAudioContext)();
   if(audio.state==='suspended')audio.resume().catch(()=>{});
  }catch{audio=null;}
 }
 function fx(type){
  if(!sound||!audio||audio.state!=='running'||demo)return;
  const z=({start:[450,120,.145,.07],switch:[540,1040,.088,.058],absorb:[870,1330,.072,.032],
   burst:[170,43,.345,.107],hit:[106,27,.29,.108],crack:[229,66,.49,.079],
   ready:[978,1573,.139,.048],won:[529,1290,.56,.064],beam:[90,435,.37,.043],empty:[114,80,.085,.034],kill:[199,57,.12,.037]})[type];
  if(!z)return;
  const t=audio.currentTime,v=audio.createGain(),osc=audio.createOscillator();
  osc.type=['burst','hit','crack','beam','kill'].includes(type)?'triangle':'sine';
  osc.frequency.setValueAtTime(z[0],t);osc.frequency.exponentialRampToValueAtTime(z[1],t+z[2]);
  v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(z[3],t+.008);v.gain.exponentialRampToValueAtTime(.0001,t+z[2]);
  osc.connect(v).connect(audio.destination);osc.start(t);osc.stop(t+z[2]+.015);
  osc.onended=()=>{osc.disconnect();v.disconnect();};
 }
 function audioLabel(){el('sound').dataset.on=sound?'1':'0';el('sound').setAttribute('aria-pressed',String(sound));}
 function toggleAudio(){sound=!sound;save('sfx',+sound);unlock();audioLabel();fx('switch');}
 const {Dive,STEP,CHARGE}=TideSim;
 const d=new Dive();
 let renderer,painter;
 try{
  el('sea').append(GlassArt.trench());
  renderer=GlassView.renderer(el('game'),GlassArt.paint(),parsed.get('render')==='canvas');
  painter=new GlassView.Painter(renderer);painter.simplify=reduced;
  put('engine',renderer.backend);audioLabel();
 }catch(e){el('failure').hidden=false;console.error(e);return;}
 const lives=Array.from({length:5},()=>el('lives').appendChild(document.createElement('i')));
 const energy=Array.from({length:CHARGE},()=>el('meter').appendChild(document.createElement('i')));
 function release(){
  keys.clear();target=null;pointer=null;queuedFlip=queuedBurst=false;acc=0;
 }
 function setScreen(which){
  screen=which;stage.dataset.state=which;
  el('home').hidden=which!=='home'&&which!=='guide';
  el('playhud').hidden=which==='home'||which==='guide';
  el('overlay').hidden=['home','play'].includes(which);
  el('guide').hidden=which!=='guide';
  el('stats').hidden=which==='guide';
  el('detail').hidden=which==='guide';
  el('restart').hidden=which!=='pause'||demo;
  el('leave').hidden=which==='guide';
  el('sound').disabled=!el('overlay').hidden;
  for(const id of ['start','demo','how'])el(id).disabled=which!=='home';
  el('pause').disabled=which!=='play';
  for(const id of ['polarity','pulse'])el(id).disabled=which!=='play'||demo;
  put('best',pad(best));release();
  if(which==='home'){demo=false;red=0;painter.reset();updateHUD();return;}
  if(which==='play'){el('game').focus({preventScroll:true});return;}
  if(which==='guide'){
   put('pre','PILOT MANUAL   /   M–07');put('dialogTitle','操作指南');put('resume','知道了');
  }else{
   const win=which==='won',pause=which==='pause';
   put('pre',demo?'AUTOPILOT   /   自动试玩':pause?'ON HOLD   /   暂停':win?'LOGBOOK   /   MISSION CLEAR':'LOGBOOK   /   SIGNAL LOST');
   put('dialogTitle',pause?'暂停潜航':win?'王冠已击破':'潜航中断');
   put('detail',pause?(demo?'自动试玩不会写入个人纪录。':'移动时避开异色弹的中心。压缩流预警结束前，离开条纹区域。'):
     (demo?'本轮为自动试玩，未计入最高分。':win?'潮镜已返回观测站。':'尝试在弹幕交错前换色，满能量时用脉冲穿过压缩流。')+'　用时 '+(d.tick/60).toFixed(1)+' 秒');
   put('resume',pause?'继续潜航':demo?'亲自挑战':'再来一局');
   const metrics=[['积分',pad(d.score)],['击破',d.stats.kills],['吸收',d.stats.absorbed],['最长连击',d.stats.peak]];
   el('stats').replaceChildren(...metrics.map(([k,v])=>{
    const s=document.createElement('span'),b=document.createElement('b');s.textContent=k;b.textContent=v;s.appendChild(b);return s;
   }));
  }
  el('resume').focus({preventScroll:true});
 }
 function begin(auto=false){
  unlock();demo=auto;red=0;d.reset();painter.reset();
  setScreen('play');fx('start');updateHUD();
 }
 function pause(){
  if(screen==='play'){d.pause();setScreen('pause');}
  else if(screen==='pause'){d.pause();setScreen('play');}
 }
 function resume(){
  if(screen==='pause')pause();
  else if(screen==='guide')setScreen('home');
  else if(screen==='won'||screen==='lost')begin();
 }
 function updateHUD(){
  const s=d.ship;
  if(stage.dataset.polar!==String(s.c))stage.dataset.polar=String(s.c);
  const full=s.charge>=CHARGE;
  el('pulse').dataset.full=full?'1':'0';
  put('score',pad(d.score));put('tone',s.c?'橙盾':'青盾');put('quantity',full?'就绪':s.charge+' / 12');
  put('combo',d.chain>1?'× '+d.chain:'');
  put('wave','0'+d.stage+' / 03');put('waveName',['','浅海哨群','断层回流','玻璃王冠'][d.stage]);
  for(let i=0;i<5;i++)lives[i].classList.toggle('empty',i>=s.health);
  for(let i=0;i<CHARGE;i++)energy[i].classList.toggle('on',i<s.charge);
  el('boss').hidden=!d.boss;
  if(d.boss){el('bossfill').style.transform='scaleX('+Math.max(0,d.boss.hp/d.boss.maxHp)+')';put('phase','王冠　/　'+['','I','II','III'][d.boss.phase]);}
  el('banner').style.opacity=d.noteLife>12?'1':'0';
  put('label',d.note);put('sub',d.noteSub);
  put('hint',demo?'自动试玩　·　可暂停':coarse?'拖动移动　·　点按技能':d.stage>1?'同色吸收　·　白色躲避':'移动 WASD / 方向键　·　慢速 Shift');
 }
 function end(){
  if(!demo&&best<d.score){best=d.score;save('record',best);}
  updateHUD();setScreen(d.mode);
 }
 function inputs(){
  if(demo)return TidePilot.command(d);
  const pressed=(a,b)=>+(keys.has(a)||keys.has(b));
  const k={x:pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft'),
   y:pressed('KeyS','ArrowDown')-pressed('KeyW','ArrowUp'),slow:keys.has('ShiftLeft')||keys.has('ShiftRight'),
   flip:queuedFlip,burst:queuedBurst};
  if(target&&k.x===0&&k.y===0){k.tx=target.x;k.ty=target.y;}
  queuedFlip=queuedBurst=false;
  return k;
 }
 function advance(){
  d.step(inputs());
  for(const ev of d.events){
   painter.onEvent(ev);fx(ev.type);
   if(ev.type==='hit')red=.92;
   if(ev.type==='empty')d.banner('蓄能不足','吸收同色弹至 12 格',49);
  }
  if(d.mode!=='play')end();
 }
 function draw(dt){
  try{
   const delta=Math.min(.12,Math.max(0,Number.isFinite(dt)?dt:0));
   if(screen==='play'){
    acc+=delta;
    for(let n=0;n<8 && screen==='play' && acc+1e-10>=STEP;n++){acc-=STEP;advance();}
    updateHUD();
   }
   const title=screen==='home'||screen==='guide';
   const step=title?(reduced?0:delta):screen==='play'?delta:0;
   painter.render(d,step,title,keys.has('ShiftLeft')||keys.has('ShiftRight'));
   red=Math.max(0,red-3.8*delta);el('hurt').style.opacity=String(reduced?red*.32:red);
   const q=reduced||screen!=='play'?0:painter.jolt;
   el('game').style.transform=q?'translate('+(.78*q*Math.cos(frame*11))+'px,'+(q*Math.sin(frame*5))+'px)':'none';
   frame++;
  }catch(e){el('failure').hidden=false;throw e;}
 }
 for(const [id,fn] of Object.entries({start:()=>begin(),how:()=>setScreen('guide'),demo:()=>begin(true),resume,restart:()=>begin(),leave:()=>setScreen('home'),sound:toggleAudio,pause,polarity:()=>queuedFlip=true,pulse:()=>queuedBurst=true})){
  el(id).addEventListener('click',ev=>{ev.currentTarget.blur();fn();});
 }
 window.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  const k=e.code;
  if(e.target?.tagName==='BUTTON'&&['Space','Enter'].includes(k))return;
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyE','Escape','KeyP','Enter','KeyM','KeyR','KeyW','KeyA','KeyS','KeyD'].includes(k))e.preventDefault();
  if(e.repeat)return;
  if(k==='KeyM')return toggleAudio();
  if(k==='Escape'||k==='KeyP'){
   if(screen==='guide')return setScreen('home');
   if(screen==='won'||screen==='lost')return setScreen('home');
   return pause();
  }
  if(k==='Enter'){if(screen==='home')begin();else resume();return;}
  if(screen!=='play'||demo)return;
  keys.add(k);
  if(k==='Space')queuedFlip=true;
  if(k==='KeyE')queuedBurst=true;
 });
 window.addEventListener('keyup',e=>keys.delete(e.code));
 const panel=el('game');panel.tabIndex=-1;
 function move(ev){
  const box=stage.getBoundingClientRect();
  const dy=ev.pointerType==='touch'?54:0;
  target={x:(ev.clientX-box.left)*1280/box.width,y:(ev.clientY-box.top)*720/box.height-dy};
 }
 panel.addEventListener('contextmenu',ev=>ev.preventDefault());
 panel.addEventListener('pointerdown',ev=>{
  if(screen!=='play'||demo)return;
  ev.preventDefault();if(ev.button===2){queuedFlip=true;return;}
  if(ev.button!==0||pointer!==null)return;
  pointer=ev.pointerId;panel.setPointerCapture(pointer);move(ev);
 });
 panel.addEventListener('pointermove',ev=>{if(pointer===ev.pointerId)move(ev);});
 for(const name of ['pointerup','pointercancel','lostpointercapture'])panel.addEventListener(name,ev=>{if(pointer===ev.pointerId){pointer=null;target=null;}});
 function suspend(){if(screen==='play')pause();release();}
 window.addEventListener('blur',suspend);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();});
 // Expose read-only snapshots to independent QA, without giving access to mutable state.
 gdiag();
 function gdiag(){
  Object.defineProperty(window,'tideglass',{value:()=>({
   engine:renderer.backend,screen,frame,tick:d.tick,score:d.score,high:best,demo,
   level:d.stage,boss:d.boss?.phase||0,health:d.ship.health,x:d.ship.x,y:d.ship.y,color:d.ship.c,
   charge:d.ship.charge,bullets:d.bullets.length,quads:renderer.count,stats:{...d.stats}
  })});
 }
 setScreen('home');renderer.launch(draw);
})();


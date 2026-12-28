/* Independent PlayCanvas starter. Only the coordinate system and navigation are implemented. */
(()=>{
 'use strict';
 const el=id=>document.getElementById(id);
 if(!window.pc||!window.WebGL2RenderingContext)return;
 const W=1280,H=720,canvas=el('scene');
 let app;
 try{app=new pc.Application(canvas,{graphicsDeviceOptions:{antialias:true}});}
 catch(e){el('message').textContent='请在支持 WebGL 2 的浏览器中打开起始工程。';return;}
 app.setCanvasResolution(pc.RESOLUTION_FIXED,W,H);
 app.setCanvasFillMode(pc.FILLMODE_NONE,W,H);
 canvas.style.width=canvas.style.height='100%';
 const camera=new pc.Entity('Calibration camera');
 camera.addComponent('camera',{projection:pc.PROJECTION_ORTHOGRAPHIC,orthoHeight:H/2,nearClip:.1,farClip:80,clearColor:new pc.Color(.015,.082,.133,1)});
 camera.setPosition(W/2,H/2,40);app.root.addChild(camera);
 function emissive(r,g,b){
  const m=new pc.StandardMaterial();
  m.useLighting=false;m.diffuse=new pc.Color(0,0,0);m.emissive=new pc.Color(r,g,b);m.update();
  return m;
 }
 const grid=emissive(.056,.198,.252),teal=emissive(.14,.91,.84),tip=emissive(1,.847,.52);
 function box(parent,name,x,y,z,w,h,rotation,material){
  const obj=new pc.Entity(name);obj.addComponent('render',{type:'box'});
  obj.render.meshInstances[0].material=material;
  obj.setLocalPosition(x,y,z);obj.setLocalScale(w,h,.6);
  obj.setLocalEulerAngles(0,0,rotation);parent.addChild(obj);return obj;
 }
 for(let n=1;n<16;n++)box(app.root,'Longitude',n*80,H/2,-4,1,H*.72,0,grid);
 for(let n=2;n<8;n++)box(app.root,'Latitude',W/2,H-n*80,-3,W*.92,1,0,grid);
 const marker=new pc.Entity('Survey craft');app.root.addChild(marker);
 box(marker,'Port',-4,10,0,52,7,-24,teal);
 box(marker,'Starboard',-4,-10,0,52,7,24,teal);
 box(marker,'Marker',-2,0,2,7,7,45,tip);
 const keys=new Set(),p={x:187,y:360},STEP=1/60;
 document.addEventListener('keydown',e=>{
  if(e.metaKey||e.altKey||e.ctrlKey)return;
  if(!/^(?:Arrow(?:Up|Down|Left|Right)|Key[WASD])$/.test(e.code))return;
  e.preventDefault();keys.add(e.code);
 });
 document.addEventListener('keyup',e=>keys.delete(e.code));
 window.addEventListener('blur',()=>keys.clear());
 const down=(a,b)=>Number(keys.has(a)||keys.has(b));
 function step(){
  const x=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft');
  const y=down('KeyS','ArrowDown')-down('KeyW','ArrowUp');
  const v=396*STEP/Math.max(1,Math.hypot(x,y));
  p.x=Math.max(32,Math.min(W-35,p.x+v*x));p.y=Math.max(69,Math.min(H-50,p.y+v*y));
  // TODO 1. Advance enemies, shooting, defense and collisions in simulation units.
  // TODO 2. Schedule waves, telegraphs and boss phases, then decide the run state.
 }
 let time=0;
 app.on('update',dt=>{
  time+=Math.min(.12,Math.max(dt,0));
  while(time>=STEP){step();time-=STEP;}
  marker.setLocalPosition(p.x,H-p.y,1);
  el('point').textContent='X '+Math.round(p.x)+'　Y '+Math.round(p.y);
  // TODO 3. Draw the HUD and feedback. Add input replay and acceptance tests.
 });
 el('message').hidden=true;el('engine').textContent='PlayCanvas '+pc.version;
 app.start();
})();

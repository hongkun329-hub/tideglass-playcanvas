/* A single, ordered atlas mesh. World X faces the gate, Y increases downwards. */
(function(g){
 'use strict';
 const W=1280,H=720,LIMIT=1720;
 const {sin,cos,min,max,abs,PI}=Math,TAU=PI*2;
 class QuadScene{
  constructor(art){
   this.art=art;this.reset();
  }
  reset(){this.count=0;this.data=this.data||new Float32Array(6*LIMIT);this.frames=this.frames||new Array(LIMIT);}
  use(name,x,y,w,h,angle=0,alpha=1){
   if(this.count>=LIMIT||alpha<.004||w<.05||h<.05)return;
   const f=this.art.frames[name];
   if(!f)throw Error('Unknown frame '+name);
   let k=6*this.count;
   this.frames[this.count++]=f;
   this.data[k++]=x;this.data[k++]=y;this.data[k++]=w;this.data[k++]=h;this.data[k++]=angle;this.data[k]=min(1,alpha);
  }
 }
 class PcScene extends QuadScene {
  constructor(canvas,art,pc){
   super(art);
   this.pc=pc;
   const app=this.app=new pc.Application(canvas,{
    graphicsDeviceOptions:{alpha:true,antialias:false,preserveDrawingBuffer:false,preferWebGl2:true,powerPreference:'low-power'}
   });
   app.setCanvasResolution(pc.RESOLUTION_FIXED,W,H);
   app.setCanvasFillMode(pc.FILLMODE_NONE,W,H);
   canvas.style.width='100%';canvas.style.height='100%';
   const camera=new pc.Entity('Pressure lens');
   camera.addComponent('camera',{clearColor:new pc.Color(0,0,0,0),projection:pc.PROJECTION_ORTHOGRAPHIC,orthoHeight:H*.5,nearClip:.1,farClip:60});
   camera.setLocalPosition(W*.5,H*.5,12);app.root.addChild(camera);
   const device=app.graphicsDevice;
   const atlas=new pc.Texture(device,{name:'Tideglass · vector atlas',width:2048,height:2048,format:pc.PIXELFORMAT_RGBA8,mipmaps:true,
    flipY:false,addressU:pc.ADDRESS_CLAMP_TO_EDGE,addressV:pc.ADDRESS_CLAMP_TO_EDGE,
    minFilter:pc.FILTER_LINEAR_MIPMAP_LINEAR,magFilter:pc.FILTER_LINEAR});
   atlas.setSource(art.canvas);
   const material=new pc.ShaderMaterial({
    uniqueName:'Tideglass sheet 1',
    attributes:{aPosition:pc.SEMANTIC_POSITION,aTexCoord:pc.SEMANTIC_TEXCOORD0,aColor:pc.SEMANTIC_COLOR},
    vertexGLSL:`attribute vec3 aPosition;
      attribute vec2 aTexCoord;
      attribute vec4 aColor;
      uniform mat4 matrix_model;
      uniform mat4 matrix_viewProjection;
      varying vec2 texel;
      varying vec4 rgba;
      void main(void) {
        texel=aTexCoord;
        rgba=aColor;
        gl_Position=matrix_viewProjection*matrix_model*vec4(aPosition,1.0);
      }`,
    fragmentGLSL:`varying vec2 texel;
      varying vec4 rgba;
      uniform sampler2D art;
      void main(void) {
        vec4 color=texture2D(art,texel)*rgba;
        gl_FragColor=vec4(color.rgb*color.a,color.a);
      }`
   });
   material.setParameter('art',atlas);
   material.blendType=pc.BLEND_PREMULTIPLIED;material.depthWrite=false;material.depthTest=false;material.cull=pc.CULLFACE_NONE;material.update();
   this.p=new Float32Array(LIMIT*12);
   this.u=new Float32Array(LIMIT*8);
   this.rgba=new Uint8Array(LIMIT*16);this.rgba.fill(255);
   this.ind=new Uint16Array(LIMIT*6);
   for(let i=0;i<LIMIT;i++){
    const a=i*4;this.ind.set([a,a+1,a+2,a,a+2,a+3],i*6);
   }
   const mesh=this.mesh=new pc.Mesh(device);
   mesh.clear(true,true,LIMIT*4,LIMIT*6);
   this.use('dot',0,0,2,2);this.flush();this.reset();
   const actor=new pc.Entity('Current · dynamic quad batch');
   const mi=new pc.MeshInstance(mesh,material,actor);mi.cull=false;
   actor.addComponent('render',{meshInstances:[mi],castShadows:false,receiveShadows:false});
   app.root.addChild(actor);
   this.groups={camera,actor};this.backend='PlayCanvas '+pc.version;
  }
  flush(){
   const {p,rgba,u,data,mesh,ind,count}=this;
   if(!count)return;
   for(let i=0;i<count;i++){
    const a=i*6,f=this.frames[i],x=data[a],y=H-data[a+1],w=data[a+2]/2,h=data[a+3]/2,angle=data[a+4],alpha=Math.round(255*data[a+5]);
    const co=cos(angle),sn=sin(angle),wx=w*co,wy=w*sn,hx=-h*sn,hy=h*co;
    const u0=(f.x+.8)/2048,u1=(f.x+f.w-.8)/2048,v0=(f.y+.8)/2048,v1=(f.y+f.h-.8)/2048;
    const j=i*12,m=i*8,t=i*16;
    p[j]=x-wx-hx;p[j+1]=y+wy+hy;
    p[j+3]=x+wx-hx;p[j+4]=y-wy+hy;
    p[j+6]=x+wx+hx;p[j+7]=y-wy-hy;
    p[j+9]=x-wx+hx;p[j+10]=y+wy-hy;
    u[m]=u0;u[m+1]=v0;u[m+2]=u1;u[m+3]=v0;u[m+4]=u1;u[m+5]=v1;u[m+6]=u0;u[m+7]=v1;
    rgba[t+3]=rgba[t+7]=rgba[t+11]=rgba[t+15]=alpha;
   }
   mesh.setPositions(p.subarray(0,count*12),3,count*4);
   mesh.setUvs(0,u.subarray(0,count*8),2,count*4);
   mesh.setColors32(rgba.subarray(0,count*16),count*4);
   mesh.setIndices(ind.subarray(0,count*6),count*6);
   mesh.update(this.pc.PRIMITIVE_TRIANGLES,false);
  }
  launch(callback){this.app.on('update',callback);this.app.start();}
 }
 class SoftwareScene extends QuadScene {
  constructor(canvas,art){
   super(art);canvas.width=W;canvas.height=H;
   this.ctx=canvas.getContext('2d');this.backend='Canvas 2D';
  }
  flush(){
   const c=this.ctx,d=this.data;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,W,H);
   for(let j=0;j<this.count;j++){
    const f=this.frames[j],k=j*6,cs=cos(d[k+4]),sn=sin(d[k+4]),w=d[k+2],h=d[k+3];
    c.setTransform(cs,sn,-sn,cs,d[k],d[k+1]);c.globalAlpha=d[k+5];
    c.drawImage(this.art.canvas,f.x,f.y,f.w,f.h,-w*.5,-h*.5,w,h);
   }
   c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;
  }
  launch(callback){
   let prev=performance.now();
   const tick=now=>{const step=(now-prev)/1000;prev=now;callback(step);requestAnimationFrame(tick);};
   requestAnimationFrame(tick);
  }
 }
 function renderer(canvas,art,software){
  if(!software && g.pc){
   const check=document.createElement('canvas');
   const gl=check.getContext('webgl2');
   if(gl){
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    try{return new PcScene(canvas,art,g.pc);}
    catch(err){
     console.error('PlayCanvas boot',err);
     const alternate=canvas.cloneNode();canvas.replaceWith(alternate);canvas=alternate;
    }
   }
  }
  return new SoftwareScene(canvas,art);
 }
 function jelly(q,x,y,size,t,phase=1,flash=0){
  const n=phase+2;
  q.use('halo1',x,y,size*1.69,size*1.69,0,.37);
  q.use('disc',x,y,size*1.06,size*1.06, -.32*t,.32+phase*.081);
  for(let i=0;i<11;i++){
   const v=i/10-.5,angle=v*.71+.12*sin(t*2.4+i*.62),a=size*(.72+.21*sin(i*13+t*.78));
   q.use('tendril',x+a*.53+size*.12,y+size*.81*v+size*.048*sin(t*2+i*.6),a,size*(.097+.051*sin(t+i)),angle,.86);
  }
  q.use('crown',x,y,size*(1+.021*sin(t*4)),size*(1-.033*sin(t*4)),.092*sin(t*1.6));
  for(let k=0;k<n;k++){
   const a=t*.801+TAU*k/n;
   q.use('spark',x+.34*size*cos(a),y+.34*size*sin(a),size*.091,size*.091,a,.66);
  }
  if(flash>0)q.use('light',x-size*.072,y,size*.8,size*.8,0,flash*.093);
 }
 function ship(q,x,y,size,t,col,angle,guard,slow,flap,showCore){
  const P=''+col,dx=cos(angle),dy=sin(angle);
  q.use('halo'+P,x,y,size*1.21,size*.93,angle,.56);
  for(const side of [-1,1]){
   const u=size*.042*side,l=size*(.53+.048*sin(t*19+side));
   q.use('plasma'+P,x-(size*.22+l*.5)*dx-u*dy,y-(size*.22+l*.5)*dy+u*dx,l,size*.039,angle+.02*sin(t*15),.86);
   q.use('halo'+P,x-size*.25*dx-u*dy,y-size*.25*dy+u*dx,size*.23,size*.18,angle,.78);
  }
  q.use('ship'+P,x,y,size,size*(.681-.035*sin(t*2.8)),angle,guard>0 && guard%14<5?.68:1);
  if(!showCore){
   const u=size*.174;
   q.use('spark',x+u*dx+size*.027*dy,y+u*dy-size*.027*dx,size*.128,size*.128,t*.32,.63+.29*sin(t*2.9));
   return;
  }
  if(guard>0||flap>0||slow){
   const k=guard>0?94:slow?67:82;
   q.use('ring'+P,x,y,k,k,-2.5*t,guard>0?.9:slow?.8:.65);
   if(guard>0)q.use('ring'+P,x,y,k+11,k+11,2*t,.63);
  }
  q.use('badge',x,y,slow?27:21,slow?27:21,t*.72);
 }
 class Painter{
  constructor(view){this.q=view;this.fx=[];this.time=0;this.jolt=0;this.simplify=false;}
  reset(){this.fx=[];this.time=0;this.jolt=0;}
  onEvent(e){
   const {type,x,y,c,n}=e;
   const fx=(a,b,age,ttl,s,kind,omega=0)=>this.fx.push({x,y,a,b,age,ttl,s,kind,omega});
   const spray=(amount,speed,dur,sz)=>{
    for(let i=0;i<amount;i++){
     const th=(i*2.39996)+x*.019,v=speed*(.38+.62*Math.abs(sin(i*41.6+y)));
     fx(v*cos(th),v*sin(th),0,dur*(.62+.37*cos(i*6.1)),sz*(.78+.53*sin(i)),i%5===0?'spark':'shard'+c,th);
    }
   };
   switch(type){
    case 'won':case 'crack':case 'kill':
     spray(type==='kill'?14:38,type==='kill'?5:9,41,n>50?41:23);
     fx(0,0,0,33,type==='kill'?n*3.8:279,'ring'+c);fx(0,0,0,18,type==='kill'?129:294,'light');
     if(type!=='kill')this.jolt=6;break;
    case 'hit':this.jolt=7;spray(20,6,32,36);fx(0,0,0,22,185,'ring'+c);break;
    case 'tap':spray(2,3.1,15,14);break;
    case 'absorb':case 'heal':spray(4,2.6,15,13);fx(0,0,0,15,41,'halo'+c);break;
    case 'graze':fx(0,0,0,18,31,'spark');break;
    case 'switch':case 'ready':fx(0,0,0,23,121,'ring'+c);break;
    case 'burst':this.jolt=5;fx(0,0,0,43,1800,'ring'+c);fx(0,0,0,28,646,'halo'+c);spray(31,14,34,36);break;
    case 'beam':this.jolt=3;break;
   }
   if(this.fx.length>310)this.fx.splice(0,this.fx.length-310);
  }
  render(d,dt,cover,slow=false){
   this.time+=dt;
   const t=this.time,q=this.q;
   q.reset();
   const drift=this.simplify?0:t;
   for(let i=0;i<40;i++){
    const speed=3.5+5*Math.abs(sin(i*.894));
    const x=1394-((i*108.22+drift*speed*2.2)%1518);
    const y=770-((i*227.93+drift*speed)%870);
    const r=4+14*Math.pow(.5+.5*sin(i*3.559),4);
    q.use(i%7===0?'bubble':i%9===0?'spark':'light',x+11*sin(drift*.62+i*.33),y,r,r,i, .26+.2*sin(i*.46+drift*.93));
   }
   if(cover){
    for(let j=0;j<7;j++){
     const y=79+j*89+13*sin(drift+j*1.3);
     q.use('ray',1280-(j*180+drift*45)%885,y,174+j*39,24,-.17,.29);
    }
    const x=891+sin(drift*.53)*8,y=359+sin(drift*1.26)*11;
    q.use('disc',x,y,613,613,drift*.062,.49);
    q.use('ring0',x,y,570,570,-drift*.087,.24);
    q.use('halo0',x,y,869,693,-.34,.49);
    for(let j=0;j<38;j++){
     const a=drift*.074+j*2.4,r=301+31*sin(j*.63),s=7+7*(.5+.5*cos(j*2.3));
     q.use(j%2?'bubble':'spark',x+1.06*r*cos(a),y+.77*r*sin(a),s,s,a,.43+.28*cos(a*3));
    }
    for(let j=0;j<3;j++){
     const a=340+42*j+6*sin(j+t);
     q.use('ray',604-j*94,409+j*25,a,39,-.27,.71);
    }
    ship(q,x,y,725,drift,0,-.236+.034*sin(drift*.83),0,false,0,false);
    for(let k=0;k<3;k++){
     const i=drift*.42+4*k;
     q.use('spark',x-88+143*k,y+71-42*k,39+11*cos(i),39+11*cos(i),i,.27+.243*cos(i*2));
    }
   }else{
    for(const b of d.beams){
     if(b.age<b.delay){
      const cc=.44+.26*cos(b.age*.47);
      q.use('hazard',640,b.y,1290,b.half*2,0,cc);
      for(let k=0;k<11;k++)q.use('shard1',1250-119*k-(b.age*3.1)%112,b.y,58,31,PI,.65);
     }else q.use('beam',640,b.y,1297,b.half*3.73,0,.94);
    }
    for(const e of d.enemies){
     if(e.dead)continue;
     if(e.type==='boss'){jelly(q,e.x,e.y,291,drift,e.phase,e.flash);
      if(e.protected>0)q.use('disc',e.x,e.y,311,311,drift*.9,.87);
      continue;
     }
     let w={shoal:74,kite:92,fan:125}[e.type];w*=1+.045*sin(e.age*.11+e.id);
     q.use('halo'+e.c,e.x,e.y,w*1.45,w*1.34,0,.32);
     q.use(e.type+e.c,e.x,e.y,w,w,e.turn);
     if(e.flash>0)q.use('light',e.x-9,e.y,w*1.3,w,0,e.flash*.154);
    }
    for(const a of d.shots)q.use('dart'+a.c,a.x-13,a.y,53,14,0,.98);
    const p=d.ship;
    ship(q,p.x,p.y,114,t,p.c,p.bank*.306,p.guard,slow,p.flap,true);
    for(const x of this.fx){
     const f=x.age/x.ttl,w=x.kind.startsWith('ring')?x.s*(.15+f*.9):x.s*(1-.69*f);
     q.use(x.kind,x.x,x.y,w,w,x.omega+.003*x.age,(1-f)**1.27);
     x.age+=dt*60;x.x+=x.a*dt*60;x.y+=x.b*dt*60;
    }
    this.fx=this.fx.filter(x=>x.age<x.ttl);
    for(const b of d.bullets){
     const w=b.r*4.17;
     q.use('ball'+b.c,b.x,b.y,w,w);
    }
    if(slow || d.bullets.length>31)q.use('badge',p.x,p.y,slow?22:17,slow?22:17,0,1);
   }
   q.flush();this.jolt=max(0,this.jolt-28*dt);
  }
 }
 g.GlassView={renderer,Painter,QuadScene,PcScene,SoftwareScene};
})(globalThis);


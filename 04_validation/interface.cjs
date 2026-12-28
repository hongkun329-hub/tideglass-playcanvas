/* No GPU required. Exercise the shipped controller, using small DOM and output adapters.
 * This checks state and input binding. Browser rendering is validated separately. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const source=file=>fs.readFileSync(path.resolve(__dirname,'../03_reference',file),'utf8');
const html=source('index.html');
function element(){
 const handlers={};
 return {hidden:false,disabled:false,style:{},dataset:{},classList:{toggle(){}},textContent:'',
  addEventListener(type,fn){(handlers[type]??=[]).push(fn);},
  fire(type,more={}){for(const fn of handlers[type]||[])fn({currentTarget:this,preventDefault(){},...more});},
  appendChild(e){return e;},replaceChildren(){},append(){},blur(){},focus(){},setAttribute(){},setPointerCapture(){},
  getBoundingClientRect(){return {left:20,top:30,width:640,height:360};}};
}
const records=new Map();
function run(blockStorage){
 let frame;
 const nodes=Object.fromEntries([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],element()]));
 const byId=id=>{assert(nodes[id],'missing DOM id '+id);return nodes[id];};
 const document={...element(),getElementById:byId,createElement:element};
 const window=element();
 const store={getItem(k){if(blockStorage)throw Error('blocked');return records.get(k)??null;},
  setItem(k,v){if(blockStorage)throw Error('blocked');records.set(k,v);}};
 const context=vm.createContext({
  window,document,location:{search:''},matchMedia:()=>({matches:false}),URLSearchParams,localStorage:store,
  TideSim:require('../03_reference/sim.js'),TidePilot:require('../03_reference/pilot.js'),
  GlassArt:{trench(){},paint(){}},
  GlassView:{renderer:()=>({backend:'DOM adapter',count:0,launch(fn){frame=fn;}}),Painter:class{render(){}reset(){}onEvent(){}}}
 });
 vm.runInContext(source('controls.js'),context,{filename:'controls.js'});
 const read=()=>window.tideglass();
 const click=id=>{let n=byId(id);assert(!n.disabled&&!n.hidden,'unavailable '+id);n.fire('click');};
 const down=code=>window.fire('keydown',{code}),up=code=>window.fire('keyup',{code}),tap=code=>{down(code);up(code);};
 const ticks=n=>{for(let j=0;j<n;j++)frame(1/60);};
 assert.equal(read().screen,'home');click('how');assert.equal(read().screen,'guide');tap('Escape');tap('Enter');
 assert.equal(read().screen,'play');down('KeyD');ticks(8);up('KeyD');assert(read().x>233);
 tap('Space');ticks(1);assert.equal(read().color,1);tap('KeyP');const stop=read().tick;ticks(60);
 assert.equal(read().tick,stop);click('resume');
 byId('game').fire('pointerdown',{button:0,pointerType:'touch',pointerId:2,clientX:80,clientY:157});
 ticks(50);byId('game').fire('pointerup',{pointerId:2});
 assert(Math.abs(read().x-120)<.01);assert(Math.abs(read().y-200)<.01);
 window.fire('blur');assert.equal(read().screen,'pause');click('restart');assert.equal(read().tick,0);
 tap('KeyE');ticks(1);assert.equal(byId('label').textContent,'蓄能不足');assert.equal(read().charge,0);
 document.hidden=true;document.fire('visibilitychange');assert.equal(read().screen,'pause');
 document.hidden=false;click('resume');ticks(2023);
 const lose=read();assert.equal(lose.screen,'lost');assert.equal(lose.health,0);assert.equal(lose.tick,1937);
 assert.equal(byId('dialogTitle').textContent,'潜航中断');assert.equal(lose.high,lose.score);
 click('resume');ticks(3);assert.equal(read().health,5);assert.equal(read().score,0);
 tap('Escape');click('leave');click('demo');
 assert(byId('polarity').disabled&&byId('pulse').disabled);
 const phases=new Set();
 for(let j=0;j<5555&&read().screen==='play';j++){ticks(1);phases.add(read().boss);}
 const win=read();assert.deepEqual([...phases],[0,1,2,3]);
 assert.equal(win.tick,5455);assert.equal(win.score,67283);assert.equal(win.screen,'won');assert.equal(win.high,lose.high);
 assert.equal(byId('dialogTitle').textContent,'王冠已击破');assert.equal(byId('resume').textContent,'亲自挑战');
 click('resume');assert.equal(read().demo,false);assert.equal(read().tick,0);
 if(!blockStorage)assert.equal(+records.get('tideglass.record'),lose.score);
 console.log('PASS controller, storage',blockStorage?'blocked':'writable','loss',lose.tick,'victory',win.tick,'best',win.high);
}
run(true);assert.equal(records.size,0);run(false);

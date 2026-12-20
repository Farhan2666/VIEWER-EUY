// Run manually with Node and @napi-rs/canvas from a temporary working directory.
// node /path/to/tools/ml-canvas-qa.cjs dashboard gallery all
'use strict';
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {createCanvas,Image,ImageData}=require('@napi-rs/canvas'), assert=require('node:assert/strict');
const ROOT=path.resolve(__dirname,'..'),get=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const active=new Set();
function loadImage(){
 const im=new Image(),prop=Object.getOwnPropertyDescriptor(Image.prototype,'src');
 Object.defineProperty(im,'src',{get(){return prop.get.call(im)},set(s){
   const src=s.startsWith('data:')?Buffer.from(s.split(',')[1],'base64'):fs.readFileSync(path.join(ROOT,s));
   const loaded=im.onload,err=im.onerror;
   active.add(im);im.onload=function(){active.delete(im);loaded?.call(im)};
   im.onerror=function(e){active.delete(im);err?.(e);throw Error('Failed image '+s.slice(0,85)+' '+e)};
   prop.set.call(im,src);
 }});
 return im;
}
async function drain(){let time=Date.now();while(active.size&&Date.now()-time<6000)await pause(2);assert.equal(active.size,0);}
function el(tag){
 const item=tag==='canvas'?createCanvas(320,180):{};
 return Object.assign(item,{value:'',textContent:'',style:{},dataset:{},tag,children:[],hidden:false,after(){},before(){},
  setAttribute(k,v){this[k]=v},classList:{add(){},remove(){},toggle(){}},append(...args){this.children.push(...args)},add(o){this.append(o);if(!this.value)this.value=o.value},
  replaceChildren(...args){this.children=args;this.value=args[0]?.value||''},addEventListener(){},removeEventListener(){},contains(){return false},
  querySelector(){return el('div')},querySelectorAll(){return []},closest(){return el('section')}});
}
function page(file,search,w,h){
 const html=get(file),ids={};
 for(const m of html.matchAll(/<(\w+)\s[^>]*?id="([^"]+)"[^>]*>/g)){
  ids[m[2]]=el(m[1]);if(m[1]==='canvas'){
   const c=ids[m[2]];c.width=+(m[0].match(/width="(\d+)"/)?.[1]||w);c.height=+(m[0].match(/height="(\d+)"/)?.[1]||h);
   c.clientWidth=w;c.clientHeight=h;
  }
 }
 if(ids.dir)ids.dir.value='S';
 let now=1000,t=1765753200000,queue=[],storage=new Map();
 const localStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
 ids.nickname=el('input');ids.username=el('input');const document={createElement:el,getElementById:id=>ids[id],querySelector:()=>el('div'),querySelectorAll:()=>[],body:el('body'),addEventListener(){}};
 const global={Image:loadImage,ImageData,document,console,crypto,URL,URLSearchParams,localStorage,sessionStorage:localStorage,
  performance:{now:()=>now},devicePixelRatio:1,location:new URL('http://127.0.0.1:17861/'+search),
  Date:class extends Date{static now(){return t+now}},addEventListener(){},removeEventListener(){},navigator:{clipboard:{writeText(s){global.clipboard=s}}},
  Option:class{constructor(label,value){this.label=label;this.value=value}},open(url){global.lastWindow=url},
  requestAnimationFrame(cb){queue.push(cb)},setInterval(){},setTimeout(){},clearTimeout(){},clearInterval(){},
  fetch:async url=>({ok:true,json:async()=>url.includes('/local/room')?{version:0,state:null}:{}})};
 global.window=global;
 const ctx=vm.createContext(global),run=(js,name='test')=>vm.runInContext(js,ctx,{filename:name});
 async function start(){
  for(const m of html.matchAll(/<script(?: src="([^"]+)")?>([\s\S]*?)<\/script>/g)){
   await run(m[1]?get(m[1]):m[2],m[1]||file);
  }
  await drain();
 }
 async function tick(step=40){now+=step;const fns=queue;queue=[];assert(fns.length);for(let cb of fns)cb(now);await drain()}
 return {ids,run,start,tick,global};
}
async function gallery(){
 const p=page('hero-preview.html','hero-preview.html',640,332);await p.start();
 const m=p.run('ViewerMLHeroes'),els=p.ids;
 assert.equal(els.tiles.children.length,133);
 for(let i=0;i<4;i++)await p.tick();
 assert.equal(els.title.textContent,'Aamon');assert.equal(els.notice.textContent,'');
 els.new.onclick();assert.equal(els.tiles.children.filter(t=>!t.hidden).length,53);
 els.old.onclick();assert.equal(els.tiles.children.filter(t=>!t.hidden).length,14);
 els.all.onclick();els.search.value='Basalt Warden';els.search.oninput();
 assert.equal(els.title.textContent,'Gatotkaca');
 els.search.value="CHANG’E";els.search.oninput();assert.equal(els.title.textContent,"Chang'e");
 await els.command.onclick();assert.equal(p.global.clipboard,'!hero change');
 els.search.value='';els.search.oninput();const idle=new Set();
 for(const id of m.ids){
  p.run('cards.get("'+id+'").b.onclick()');
  assert.equal(els.clip.children.length,Object.keys(m.catalog[id].clips).length);
  assert.equal(els.raid.href,m.previewURL(id));
  for(let i=0;i<2;i++)await p.tick();
  const a=els.view.toBuffer('image/png');
  idle.add(crypto.createHash('sha256').update(a).digest('hex'));
  if(['ling','basalt','gusion','hanabi','aamon','diggie','baxia'].includes(id))fs.writeFileSync('trial/'+id+'-stage.png',a);
  assert.equal(els.notice.textContent,'');
 }
 assert.equal(idle.size,133);
 p.run('cards.get("ling").b.onclick()');
 els.clip.value='tempest_land';els.clip.onchange();els.dir.value='NW';els.dir.onchange();
 for(let i=0;i<65;i++)await p.tick();
 assert.equal(els.pause.textContent,'Putar');
 els.replay.onclick();assert.equal(els.pause.textContent,'Jeda');
 els.timeline.value='2';els.timeline.oninput();
 for(let i=0;i<2;i++)await p.tick();
 assert.match(els.position.textContent,/^3 \//);
 assert.equal(m.cacheStats().failed,0);
 console.log('Gallery',idle.size,'distinct rendered idle poses, filters, search, alias, copy, rewind, seek, multi-page action',m.cacheStats());
}
async function raid(group,record=false){
 const W=1050,H=580,base='?overlay=1&local=1&test=1&ml=1&raidPreview=fight&mlGroup='+group;
 const p=page('index.html',base,W,H);await p.start();
 const m=p.run('ViewerMLHeroes'),seen=new Set(),attacks=new Set(),initial=m.draw,actors=m.groups[group].members;
 const ctx=p.ids.world;let calls=0,miss=0;
 m.draw=function(...args){
  const result=initial(...args);calls++;
  if(!result){miss++;return result;}
  seen.add(result.id);
  if(['attack','combo','cast','bow','jump_attack'].includes(args[2])&&result.clip!=='idle'&&result.clip!=='walk')attacks.add(result.id);
  return result;
 };
 for(let i=0;i<=147;i++){
  await p.tick(50);
  if(i===34||i===119||i===95)fs.writeFileSync('trial/raid-'+group+'-'+i+'.png',ctx.toBuffer('image/png'));
  if(record&&i>=25&&i<125)fs.writeFileSync('trial/movie/'+String(group*100+i-25).padStart(4,'0')+'.png',ctx.toBuffer('image/png'));
 }
 console.log('Overlay group',group,'seen',seen.size,'attack',attacks.size,'draws',calls,'initial misses',miss,'cache',m.cacheStats());
 assert.equal(m.cacheStats().failed,0);
 assert.deepEqual(seen,new Set(actors));assert.deepEqual(attacks,new Set(actors));
}
async function dashboard(){
 const p=page('index.html','?demo=1&local=1',1024,294);
 await p.start();
 const els=p.ids;assert.equal(els.mlHeroTools.hidden,false);
 assert.equal(els.mlGroup.children.length,10);assert.match(els.mlCount.textContent,/133 karakter/);
 els.mlHeroMode.checked=true;els.mlHeroMode.onchange();
 assert.equal(els.mlHeroMode.checked,true);
 for(let i=0;i<5;i++){
  els.mlGroup.value=String(i);els.mlGroup.onchange();els.mlRaidPreview.onclick();assert(p.global.lastWindow.endsWith('mlGroup='+i));
 }
 console.log('Dashboard toggle, counts and all raid links OK');
}
(async()=>{
fs.mkdirSync('trial/movie',{recursive:true});
for(let name of process.argv.slice(2)){
 if(name==='gallery')await gallery();
 else if(name==='dashboard')await dashboard();
 else if(name==='all'||name==='record')for(let i=0;i<5;i++)await raid(i,name==='record');
 else await raid(Number(name));
}
})().catch(e=>{console.error(e);process.exitCode=1});

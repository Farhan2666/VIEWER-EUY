'use strict';
const {spawn}=require('node:child_process'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const cwd=path.resolve(process.argv[2]||path.resolve(__dirname,'..')),origin='http://127.0.0.1:17861';
const proc=spawn(process.execPath,['local-bridge/server.cjs'],{cwd,env:{...process.env,VIEWER_EUY_PORT:'17861'},stdio:['ignore','pipe','inherit']});
const sleep=n=>new Promise(r=>setTimeout(r,n));
const M=require(path.join(cwd,'ml-heroes.js'));
(async()=>{
 try{
  for(let i=0;i<80;i++){
   if(proc.exitCode!==null)throw Error('local server stopped');
   const ok=await fetch(origin+'/local/health').then(x=>x.ok).catch(()=>false);
   if(ok)break;
   await sleep(100);
  }
  const pages=M.ids.flatMap(id=>Object.values(M.catalog[id].clips)).flatMap(c=>c.pages);
  const routes=['?demo=1&local=1','hero-preview.html','ml-heroes.js','ml-hero-catalog.js','app.js','engine.js','raid.js','raid-visual.js','assets/ml-heroes/portraits.png','assets/ml-heroes/catalog.json','local/room?dashboard=1',...M.groups.map(g=>M.previewURL(g.members[0]).slice(1))];
  for(const r of routes){
   const res=await fetch(origin+'/'+r);assert.equal(res.status,200,r);await res.arrayBuffer();
  }
  let unique=0,size=0;
  const queue=pages.slice();
  await Promise.all(Array.from({length:6},async()=>{while(queue.length){
    const p=queue.shift(),r=await fetch(origin+'/'+p.url);
    assert.equal(r.status,200,p.url);assert.equal(r.headers.get('Content-Type'),'image/png');
    const b=Buffer.from(await r.arrayBuffer());
    assert(b.equals(fs.readFileSync(path.join(cwd,p.url))),p.url);
    assert.equal(b.readUInt32BE(16),p.width);assert.equal(b.readUInt32BE(20),p.height);
    size+=b.length;unique++;
  }}));
  assert.equal(unique,pages.length);
  console.log('HTTP OK',unique,'PNG pages =',size,'bytes and',routes.length,'routes');
 }finally{proc.kill()}
})().catch(e=>{console.error(e);process.exitCode=1});

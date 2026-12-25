'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{randomUUID}=require('node:crypto');
const {createBridge}=require('./bridge.cjs'),{projection,validate}=require('../api/room');
const {localSnapshot}=require('../live'),{createProgressStore}=require('./progress.cjs'),{createMusic}=require('./music.cjs');
const root=path.resolve(__dirname,'..'),port=Number(process.env.VIEWER_EUY_PORT??17851),origin='http://127.0.0.1:'+port;
if(!Number.isInteger(port)||port<1024||port>65535)throw new Error('Port Viewer Euy tidak valid.');
const staticFiles=new Set(['studio.js','studio.css','index.html','playlist.html','playlist-overlay.js','atlas.js','cosmetics.js','wardrobe-art.js','party.js','raid.js','sprite-frames.js','raid-visual.js','raid-art.js','engine.js','motion.js','gift-choreo.js','gift-preview.html','face-atlas.js','faces.js','wardrobe.js','live.js','account.js','environment.js','living-world.js','music-visual.js','music-ui.js','app.js','ml-hero-catalog.js','anime-catalog.js','ml-heroes.js','hero-preview.html','version.json','README.md']);
async function read(req){let size=0,chunks=[];for await(const chunk of req){size+=chunk.length;if(size>1000000)throw Error('Request terlalu besar');chunks.push(chunk);}return JSON.parse(Buffer.concat(chunks).toString('utf8')||'{}');}
async function main(){
 const {TikTokLiveConnection}=await import('tiktok-live-connector');
 const music=createMusic({file:path.join(path.dirname(root)+'.data','music.json')});
 const bridge=createBridge({onLiveEvent:event=>music.ingest(event),makeConnection:host=>new TikTokLiveConnection(host,{processInitialData:false,fetchRoomInfoOnConnect:true,enableExtendedGiftInfo:false,authenticateWs:false,useMobile:false})});
 const progress=createProgressStore(path.join(path.dirname(root)+'.data','progress.json'),validate);const loaded=progress.load();
 let state=loaded?.state||null,version=loaded?.version||0,shuttingDown=false;const boot=randomUUID();let cachedCursor='',cachedProjection=null;
 const server=http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');
  const json=(code,data)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data));};
  if(req.headers.host!=='127.0.0.1:'+port)return json(403,{error:'Gunakan alamat localhost yang diberikan'});
  const musicClient=req.method==='POST'&&['/local/music/client','/local/music/beat'].includes(req.url)&&music.authorized(req.headers['x-viewer-music']);
  if(!musicClient&&req.method!=='GET'&&(req.method!=='POST'||req.headers.origin!==origin||req.headers['x-viewer-local']!=='1'))return json(403,{error:'Akses lokal saja'});
  try{
   const u=new URL(req.url,origin);
   if(shuttingDown)return json(503,{error:'Server sedang dihentikan'});
   if(u.pathname.startsWith('/local/music/')){
    const op=u.pathname.slice('/local/music/'.length);
    if(req.method==='GET'){if(op==='status')return json(200,music.status());if(op==='frame')return json(200,music.frame());if(op==='playlist')return json(200,music.playlist());return json(404,{error:'Tidak ditemukan'});}
    if(op==='client'||op==='beat'){if(!musicClient)return json(403,{error:'Pairing musik tidak valid'});const data=await read(req);if(op==='client')return json(200,music.sync(data));music.ingestBeat(data);return json(200,{ok:true});}
    const data=await read(req);
    if(op==='pair')return json(200,{token:music.pair(),port});
    if(op==='config')return json(200,music.configure(data));
    if(op==='request')return json(200,{ok:await music.request(data.query,'Host'),...music.status()});
    if(op==='control')return json(200,{ok:music.control(data.action,data.index),...music.status()});
    return json(404,{error:'Tidak ditemukan'});
   }
   if(u.pathname==='/local/health'&&req.method==='GET')return json(200,{app:'viewer-euy-local'});
   if(u.pathname==='/local/shutdown'&&req.method==='POST'){
    shuttingDown=true;bridge.disconnect();
    res.once('finish',()=>{setTimeout(()=>{server.close(()=>process.exit(0));server.closeIdleConnections?.();},150);setTimeout(()=>process.exit(0),2000).unref();});
    return json(200,{ok:true,status:'stopping'});
   }
   if(u.pathname==='/local/connect'&&req.method==='POST')return json(200,bridge.start((await read(req)).username));
   if(u.pathname==='/local/disconnect'&&req.method==='POST')return json(200,{ok:bridge.disconnect((await read(req)).generation)});
   if(u.pathname==='/local/events'&&req.method==='GET')return json(200,bridge.read(Number(u.searchParams.get('generation')),Number(u.searchParams.get('after'))));
   if(u.pathname==='/local/room'){
    if(req.method==='GET'){
     if(u.searchParams.get('dashboard')==='1')return json(200,{version,state:state?localSnapshot(state):null});
     const cursor=boot+':'+version+':'+Math.floor(Date.now()/2000);
     if(u.searchParams.get('since')===cursor)return json(200,{version,cursor,unchanged:true});
     if(cachedCursor!==cursor){cachedCursor=cursor;cachedProjection=state?projection(state):null;}
     return json(200,{version,cursor,state:cachedProjection});
    }
    const d=await read(req);
    if(!d||!validate(d.state)||!Number.isSafeInteger(d.version))return json(400,{error:'Snapshot tidak valid'});
    if(d.version!==version)return json(409,{error:'Dashboard lain telah mengubah data. Muat ulang.'});
    const next=d.state;next.settings.ttsEnabled=false;
    const snapshot=localSnapshot(next),durable={...snapshot,party:null,announcement:null,raid:null,viewers:Object.fromEntries(Object.entries(snapshot.viewers).map(([id,v])=>[id,{...v,active:false}]))};
    try{progress.save({version:version+1,state:durable});}catch(e){console.error('Gagal menyimpan progres lokal:',e.code||e.message);return json(503,{error:'Gagal menyimpan progres ke disk; data belum dikonfirmasi.'});}
    state=next;return json(200,{version:++version});
   }
   if(u.pathname==='/'&&req.method==='GET'&&!u.search){res.writeHead(302,{Location:'/?demo=1&local=1'});return res.end();}
   const file=u.pathname==='/'?'index.html':u.pathname.slice(1);
   const spriteFile=/^map-lite\/(?:garden|palm|battlefield|rooftop|mbg|kopdes|sd)\.webp$/.test(file)||/^assets\/ml-heroes\/[a-z-]+\/[a-z0-9_-]+\.png$/.test(file)||file==='assets/ml-heroes/portraits.png'||file==='assets/ml-heroes/catalog.json'||/^assets\/anime-packs\/[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9_-]+\.png$/.test(file)||/^assets\/anime-packs\/[a-z0-9-]+\/portraits\.png$/.test(file)||/^assets\/anime-packs\/[a-z0-9-]+(?:\/[a-z0-9-]+)*\.json$/.test(file)||file==='assets/roster-30.png'||file==='assets/wardrobe-v17.png'||/^sprites\/(?:[0-2][0-9]-(?:move|battle|dance|gift)|boss-[0-5])\.png$/.test(file)||file==='sprites/manifest.json';
   if(req.method!=='GET'||(!staticFiles.has(file)&&!spriteFile))return json(404,{error:'Tidak ditemukan'});
   if(spriteFile&&!fs.existsSync(path.join(root,file)))return json(404,{error:'Sprite belum dibangun'});
   res.writeHead(200,{'Content-Type':file.endsWith('.css')?'text/css; charset=utf-8':file.endsWith('.js')?'text/javascript; charset=utf-8':file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.webp')?'image/webp':file.endsWith('.png')?'image/png':file.endsWith('.json')?'application/json; charset=utf-8':'text/plain; charset=utf-8'});
   fs.createReadStream(path.join(root,file)).on('error',()=>res.destroy()).pipe(res);
  }catch(e){if(!res.headersSent)json(400,{error:'Permintaan lokal gagal'});else res.destroy();}
 });
 server.listen(port,'127.0.0.1',()=>console.log('Viewer Euy Local: '+origin));
 server.on('error',e=>{console.error('Server lokal gagal: '+e.code);process.exitCode=1;});
 process.on('SIGINT',()=>{bridge.disconnect();server.close(()=>process.exit(0));setTimeout(()=>process.exit(0),2000).unref();});
}
main().catch(()=>{console.error('Gagal memuat TikTok-Live-Connector. Jalankan npm install di local-bridge.');process.exitCode=1;});

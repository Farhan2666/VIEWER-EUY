'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{randomUUID}=require('node:crypto');
const {createBridge}=require('./bridge.cjs'),{projection,validate}=require('../api/room');
const {localSnapshot}=require('../live'),{createProgressStore}=require('./progress.cjs'),{createMusic}=require('./music.cjs'),{createStreamDeck}=require('./streamdeck.cjs');
const root=path.resolve(__dirname,'..'),port=Number(process.env.VIEWER_EUY_PORT??17851),origin='http://127.0.0.1:'+port;
if(!Number.isInteger(port)||port<1024||port>65535)throw new Error('Port Viewer Euy tidak valid.');
const Sync=require('../room-sync');
const staticFiles=new Set(['room-sync.js','studio.js','studio.css','index.html','playlist.html','playlist-overlay.js','streamdeck-ui.js','score-ui.js','streamdeck-overlay.html','streamdeck-counter.html','streamdeck-remote.html','atlas.js','cosmetics.js','wardrobe-art.js','party.js','raid.js','sprite-frames.js','raid-visual.js','raid-art.js','engine.js','motion.js','gift-choreo.js','gift-preview.html','face-atlas.js','faces.js','wardrobe.js','live.js','account.js','environment.js','living-world.js','music-visual.js','music-ui.js','app.js','ml-hero-catalog.js','anime-catalog.js','ml-heroes.js','hero-preview.html','version.json','README.md']);
async function read(req,limit=1000000){
 let size=0;const chunks=[];
 for await(const chunk of req){
  size+=chunk.length;
  if(size<=limit)chunks.push(chunk);
 }
 if(size>limit)throw Object.assign(Error('Ukuran data melampaui batas lokal.'),{status:413});
 return JSON.parse(Buffer.concat(chunks).toString('utf8')||'{}');
}
function createServer({TikTokLiveConnection,dataDir=path.dirname(root)+'.data',listenPort=port}){
 const endpoint=()=>listenPort||server.address().port;
 const lease=Sync.lease();
 let receipt=null;
 const valid=s=>validate(s,true);
 const music=createMusic({file:path.join(dataDir,'music.json')});
 const streamdeck=createStreamDeck({dataDir:path.join(dataDir,'streamdeck'),getPort:endpoint});
 const bridge=createBridge({onLiveEvent:event=>music.ingest(event),makeConnection:host=>new TikTokLiveConnection(host,{processInitialData:false,fetchRoomInfoOnConnect:true,enableExtendedGiftInfo:false,authenticateWs:false,useMobile:false})});
 const progress=createProgressStore(path.join(dataDir,'progress.json'),valid);const loaded=progress.load();
 let state=loaded?.state?Sync.compact(loaded.state):null,version=loaded?.version||0,shuttingDown=false;const boot=randomUUID();let cachedCursor='',cachedProjection=null;
 const server=http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');
  const json=(code,data)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data));};
  const p=endpoint(),origin='http://127.0.0.1:'+p,hostHdr=req.headers.host||'';
  const isLocalHost=hostHdr==='127.0.0.1:'+p||hostHdr==='localhost:'+p;
  const reqPath=req.url.split('?')[0];
  const isStreamDeckRoute=reqPath.startsWith('/local/streamdeck/')||['/streamdeck-overlay.html','/streamdeck-counter.html','/streamdeck-remote.html','/streamdeck-ui.js','/score-ui.js'].includes(reqPath);
  if(!isLocalHost&&!isStreamDeckRoute)return json(403,{error:'Gunakan alamat localhost yang diberikan'});
  const musicClient=req.method==='POST'&&['/local/music/client','/local/music/beat'].includes(req.url)&&music.authorized(req.headers['x-viewer-music']);
  const allowedOrigin=req.headers.origin===origin||req.headers.origin==='http://localhost:'+p||(isStreamDeckRoute&&req.headers.origin==='http://'+hostHdr);
  if(!musicClient&&req.method!=='GET'&&(req.method!=='POST'||!allowedOrigin||req.headers['x-viewer-local']!=='1'))return json(403,{error:'Akses lokal saja'});
  try{
   const u=new URL(req.url,'http://'+(hostHdr||'127.0.0.1:'+p));
   if(shuttingDown)return json(503,{error:'Server sedang dihentikan'});
   if(u.pathname.startsWith('/local/streamdeck/'))return await streamdeck.handleRequest(req,res,u);
   const id=req.headers['x-viewer-session']||'';
   const denied=()=>json(423,{error:'Dashboard lain memegang kendali. Tab ini hanya untuk memantau.'});
   if(u.pathname==='/local/session'&&req.method==='POST'){
    if(!/^[a-f0-9-]{36}$/i.test(id))return json(400,{error:'Sesi dashboard tidak valid.'});
    const op=(await read(req,1024)).op;
    if(op==='release'){
     if(lease.release(id))bridge.disconnect();
     return json(200,{ok:true});
    }
    if(op==='renew')return lease.touch(id)?json(200,{ok:true}):denied();
    if(op!=='claim'&&op!=='takeover')return json(400,{error:'Operasi tidak dikenal.'});
    const previous=lease.owner;
    if(!lease.claim(id,op==='takeover'))return denied();
    if(previous!==id){
     if(previous)bridge.disconnect();
     receipt=null;
    }
    return json(200,{version,state});
   }
   // The Windows installer only needs connection status to avoid an upgrade during LIVE.
   if(u.pathname==='/local/events'&&req.method==='GET'&&!id&&lease.owner){
    const {generation,status}=bridge.read(Number(u.searchParams.get('generation')));
    return json(200,{generation,status,events:[]});
   }
   if((req.method==='POST'&&!musicClient||u.pathname==='/local/events'&&id)&&!lease.touch(id))return denied();
   // Check ownership again after asynchronous body reads. A stale tab must
   // not replace the new connection or submit a stale snapshot.
   const input=async(limit)=>{
    const data=await read(req,limit);
    if(!lease.touch(id))throw Object.assign(Error('Sesi dashboard berubah.'),{status:423});
    if(shuttingDown)throw Object.assign(Error('Server sedang dihentikan.'),{status:503});
    return data;
   };
   if(u.pathname.startsWith('/local/music/')){
    const op=u.pathname.slice('/local/music/'.length);
    if(req.method==='GET'){if(op==='status')return json(200,music.status());if(op==='frame')return json(200,music.frame());if(op==='playlist')return json(200,music.playlist());return json(404,{error:'Tidak ditemukan'});}
    if(op==='client'||op==='beat'){if(!musicClient)return json(403,{error:'Pairing musik tidak valid'});const data=await read(req);if(op==='client')return json(200,music.sync(data));music.ingestBeat(data);return json(200,{ok:true});}
    const data=await input();
    if(op==='pair')return json(200,{token:music.pair(),port:endpoint()});
    if(op==='config')return json(200,music.configure(data));
    if(op==='request')return json(200,{ok:await music.request(data.query,'Host'),...music.status()});
    if(op==='control')return json(200,{ok:music.control(data.action,data.index),...music.status()});
    return json(404,{error:'Tidak ditemukan'});
   }
   if(u.pathname==='/local/health'&&req.method==='GET')return json(200,{app:'viewer-euy-local'});
   if(u.pathname==='/local/shutdown'&&req.method==='POST'){
    const stop=await input();
    if(lease.owner&&stop.version!==version)return json(409,{error:'Progres terbaru belum dikonfirmasi.'});
    shuttingDown=true;bridge.disconnect();
    res.once('finish',()=>{server.close();server.closeIdleConnections?.();if(require.main===module)setTimeout(()=>process.exit(0),2000).unref();});
    return json(200,{ok:true,status:'stopping'});
   }
   if(u.pathname==='/local/connect'&&req.method==='POST')return json(200,bridge.start((await input()).username));
   if(u.pathname==='/local/disconnect'&&req.method==='POST')return json(200,{ok:bridge.disconnect((await input()).generation)});
   if(u.pathname==='/local/events'&&req.method==='GET')return json(200,bridge.read(Number(u.searchParams.get('generation')),Number(u.searchParams.get('after'))));
   if(u.pathname==='/local/room'){
    if(req.method==='GET'){
     if(u.searchParams.get('dashboard')==='1')return json(200,{version,state:state?localSnapshot(state):null});
     const cursor=boot+':'+version+':'+Math.floor(Date.now()/2000);
     if(u.searchParams.get('since')===cursor)return json(200,{version,cursor,unchanged:true});
     if(cachedCursor!==cursor){cachedCursor=cursor;cachedProjection=state?projection(state):null;}
     return json(200,{version,cursor,state:cachedProjection});
    }
    const d=await input(8*1024*1024);
    if(!d||!Number.isSafeInteger(d.version)||d.version<0)return json(400,{error:'Versi tidak valid'});
    if(d.patch&&(!id||typeof d.id!=='string'||d.id.length>64||!d.id))return json(400,{error:'ID simpan tidak valid'});
    if(receipt&&d.patch&&receipt.id===d.id&&receipt.version===version&&d.version+1===version)
     return json(200,{version});
    if(d.version!==version)return json(409,{error:'Dashboard lain telah mengubah data. Muat ulang.'});
    const next=d.patch?Sync.merge(state,d.patch):d.state;
    if(!valid(next))return json(400,{error:'Snapshot tidak valid'});
    next.settings.ttsEnabled=false;
    if(!d.patch)Object.assign(next,Sync.compact(next));
    const snapshot=localSnapshot(next),durable={...snapshot,party:null,announcement:null,raid:null,viewers:Object.fromEntries(Object.entries(snapshot.viewers).map(([id,v])=>[id,{...v,active:false}]))};
    try{progress.save({version:version+1,state:durable});}catch(e){console.error('Gagal menyimpan progres lokal:',e.code||e.message);return json(503,{error:'Gagal menyimpan progres ke disk; data belum dikonfirmasi.'});}
    state=next;version++;
    receipt=d.patch?{id:d.id,version}:null;
    return json(200,{version});
   }
   if(u.pathname==='/'&&req.method==='GET'&&!u.search){res.writeHead(302,{Location:'/?demo=1&local=1'});return res.end();}
   const file=u.pathname==='/'?'index.html':u.pathname.slice(1);
   const spriteFile=/^map-lite\/(?:garden|palm|battlefield|rooftop|mbg|kopdes|sd)\.webp$/.test(file)||/^assets\/ml-heroes\/[a-z-]+\/[a-z0-9_-]+\.png$/.test(file)||file==='assets/ml-heroes/portraits.png'||file==='assets/ml-heroes/catalog.json'||/^assets\/anime-packs\/[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9_-]+\.png$/.test(file)||/^assets\/anime-packs\/[a-z0-9-]+\/portraits\.png$/.test(file)||/^assets\/anime-packs\/[a-z0-9-]+(?:\/[a-z0-9-]+)*\.json$/.test(file)||file==='assets/roster-30.png'||file==='assets/wardrobe-v17.png'||/^sprites\/(?:[0-2][0-9]-(?:move|battle|dance|gift)|boss-[0-5])\.png$/.test(file)||file==='sprites/manifest.json';
   if(req.method!=='GET'||(!staticFiles.has(file)&&!spriteFile))return json(404,{error:'Tidak ditemukan'});
   if(spriteFile&&!fs.existsSync(path.join(root,file)))return json(404,{error:'Sprite belum dibangun'});
   res.writeHead(200,{'Content-Type':file.endsWith('.css')?'text/css; charset=utf-8':file.endsWith('.js')?'text/javascript; charset=utf-8':file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.webp')?'image/webp':file.endsWith('.png')?'image/png':file.endsWith('.json')?'application/json; charset=utf-8':'text/plain; charset=utf-8'});
   fs.createReadStream(path.join(root,file)).on('error',()=>res.destroy()).pipe(res);
  }catch(e){
   if(res.headersSent)res.destroy();
   else if([413,423,503].includes(e.status))json(e.status,{error:e.message});
   else json(400,{error:'Permintaan lokal gagal'});
  }
 });
 server.once('close',()=>bridge.disconnect());
 return server;
}
module.exports={createServer};
async function main(){
 const {TikTokLiveConnection}=await import('tiktok-live-connector');
 const server=createServer({TikTokLiveConnection});
 server.listen(port,'0.0.0.0',()=>console.log('Viewer Euy Local: '+origin+' | Stream Deck Overlay: '+origin+'/streamdeck-overlay.html'));
 server.on('error',e=>{console.error('Server lokal gagal: '+e.code);process.exitCode=1;});
 process.on('SIGINT',()=>{server.close(()=>process.exit(0));setTimeout(()=>process.exit(0),2000).unref();});
}
if(require.main===module)main().catch(e=>{console.error('Server lokal gagal dimulai:',e.code||e.message);process.exitCode=1;});

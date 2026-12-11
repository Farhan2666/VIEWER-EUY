'use strict';
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{createMusic,videoId}=require('./local-bridge/music.cjs'),MV=require('./music-visual'),W=require('./living-world'),{createBeatTracker}=require('./brave-extension/beat');
const url=id=>'https://www.youtube.com/watch?v='+id,a='abcdefghijk',b='lmnopqrstuv';
test('only canonical YouTube video IDs accepted',()=>{A.equal(videoId(url(a)),a);A.equal(videoId('https://youtu.be/'+b),b);A.equal(videoId('https://youtube.com.evil.test/watch?v='+a),'');A.equal(videoId('file:///a'),'');});
test('queue, pairing, playback and ad-safe end events',async()=>{
 let t=10000;const m=createMusic({now:()=>t});m.configure({enabled:true});const token=m.pair();A.ok(m.authorized(token));A.equal(m.authorized('x'.repeat(64)),false);
 await m.request(url(a),'A');await m.request(url(b),'B');let cmd=m.sync({player:{videoId:'',playing:false}});A.equal(m.status().queue.length,2);A.ok(m.control('play'));cmd=m.sync({player:{videoId:a,playing:true}});A.equal(cmd.videoId,a);
 m.sync({applied:cmd.seq,player:{videoId:a,ended:true,ad:true}});A.equal(m.status().current.id,a);
 cmd=m.sync({applied:cmd.seq,player:{videoId:a,ended:true,ad:false}});A.equal(cmd.videoId,b);
 m.sync({applied:cmd.seq,player:{videoId:b,playing:true,title:'Song'},capture:true});m.ingestBeat({energy:.7,bass:.6,period:500,beatAge:10,confidence:.8});A.ok(m.frame().playing);A.ok(MV.sample(m.frame(),t));t+=4000;A.equal(m.frame().playing,false);
});
test('requests respect role, cooldown, reserved commands and search cache',async()=>{
 let t=10000,calls=0;const m=createMusic({now:()=>t,fetcher:async()=>{calls++;return {ok:true,json:async()=>({items:[{id:{videoId:a},snippet:{title:'Song',liveBroadcastContent:'none'}}]})};}});m.configure({enabled:true,scope:'follower',apiKey:'x'.repeat(32)});
 const e={id:'u',username:'u',type:'chat',roles:['follower']};m.ingest({...e,message:'!dance'});A.equal(calls,0);m.ingest({...e,roles:[],message:'!play Bernadya'});A.equal(calls,0);m.ingest({...e,message:'!play Bernadya'});m.ingest({...e,message:'!play another'});await new Promise(r=>setImmediate(r));A.equal(calls,1);A.equal(m.status().queue.length,1);t+=31000;await m.request('Bernadya');A.equal(calls,1);
});
test('music persistence is independent of avatar data and does not store key or beat',async()=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'viewer-music-')),file=path.join(dir,'music.json');try{const m=createMusic({file});m.configure({enabled:true,apiKey:'x'.repeat(32),lights:99});await m.request(url(a));const data=fs.readFileSync(file,'utf8');A.ok(!data.includes('x'.repeat(32)));const n=createMusic({file});A.equal(n.status().queue[0].id,a);A.equal(n.status().settings.lights,60);A.equal(n.status().hasKey,false);}finally{fs.rmSync(dir,{recursive:true,force:true});}});
test('beat analyzer and poses are bounded, no fabricated rhythm in silence',()=>{const tracker=createBeatTracker(),bins=new Uint8Array(512);for(let i=0;i<20;i++)tracker.sample(bins,48000,1024,i*25);const s=tracker.sample(bins,48000,1024,600);A.equal(s.energy,0);A.equal(s.confidence,0);for(let i=0;i<10;i++){const p=MV.pose({},{phase:.5,energy:1,bass:1,locked:true},i);A.ok(Number.isFinite(p.bob)&&p.bob<=6);}A.ok(W.maps.rooftop.props.some(p=>p.type==='dj'));});

test('Brave title search needs no key, preserves current playback and validates response ID',async()=>{
 let n=10000;const m=createMusic({now:()=>n});m.configure({enabled:true,scope:'follower'});m.pair();m.sync({player:{},searchReady:true});
 await m.request(url(a),'Host');let cmd=m.sync({player:{videoId:a,playing:true},searchReady:true});A.equal(cmd.videoId,a);
 const e={id:'u',username:'Viewer',type:'chat',roles:['follower']};
 m.ingest({...e,message:'!dance'});m.ingest({...e,message:'!Bernadya'});m.ingest({...e,message:'!play Noah Separuh Aku'});
 cmd=m.sync({player:{videoId:a,playing:true},searchReady:true});A.equal(cmd.search.query,'Noah Separuh Aku');A.equal(m.status().hasKey,false);A.equal(cmd.videoId,a);
 const job=cmd.search;cmd=m.sync({player:{videoId:a,playing:true},searchReady:true,searchResult:{id:'wrong',videoId:b,title:'Separuh Aku'}});A.equal(cmd.search.id,job.id);A.equal(m.status().queue.length,0);
 cmd=m.sync({player:{videoId:a,playing:true},searchReady:true,searchResult:{id:job.id,videoId:b,title:'Separuh Aku'}});A.equal(cmd.search,null);A.equal(cmd.videoId,a);A.equal(m.status().queue[0].id,b);A.equal(m.status().queue[0].by,'Viewer');
 m.sync({player:{},searchReady:true,searchResult:{id:job.id,videoId:b,title:'Duplicate'}});A.equal(m.status().queue.length,1);
});
test('title search times out and clear cancels outstanding work',async()=>{
 let n=10000;const m=createMusic({now:()=>n});m.configure({enabled:true});m.sync({player:{},searchReady:true});A.equal(await m.request('Song'),true);const j=m.sync({player:{},searchReady:true}).search;n+=21000;A.equal(m.sync({player:{},searchReady:true}).search,null);A.equal(m.status().pending,0);
 await m.request('Other');const j2=m.sync({player:{},searchReady:true}).search;m.control('clear');m.sync({player:{},searchReady:true,searchResult:{id:j2.id,videoId:a,title:'Other'}});A.equal(m.status().current,null);A.equal(m.status().queue.length,0);
});

test('separate playlist projection reflects real player state, limits queue and exposes no secrets',async()=>{
 let t=10000;const m=createMusic({now:()=>t});A.deepEqual(m.playlist(),{enabled:false,state:'disabled',current:null,queue:[],total:0});
 m.configure({enabled:true,apiKey:'x'.repeat(32)});const secret=m.pair();A.equal(m.playlist().state,'offline');m.sync({player:{},searchReady:true});A.equal(m.playlist().state,'idle');
 await m.request(url(a),'alice');let cmd=m.sync({player:{videoId:b,playing:true}});A.equal(m.playlist().state,'loading');A.equal(cmd.videoId,a);
 m.sync({applied:cmd.seq,player:{videoId:a,playing:true,title:'Track A'}});A.equal(m.playlist().state,'playing');A.deepEqual(m.playlist().current,{title:'Track A',by:'alice'});
 for(let i=0;i<7;i++)await m.request(url('abcdefghij'+i),'viewer');
 const p=m.playlist();A.equal(p.queue.length,5);A.equal(p.total,7);A.deepEqual(Object.keys(p).sort(),['current','enabled','queue','state','total']);A.ok(!JSON.stringify(p).includes(secret));A.ok(!JSON.stringify(p).includes('x'.repeat(32)));
 m.sync({player:{videoId:a,playing:true,ad:true}});A.equal(m.playlist().state,'ad');m.control('pause');A.equal(m.playlist().state,'paused');t+=4000;A.equal(m.playlist().state,'offline');m.configure({enabled:false});A.equal(m.playlist().current,null);A.equal(m.playlist().queue.length,0);
});

test('ten distinct dance tracks have continuous bounded poses and beat-clock progression',()=>{
 const signatures=new Set(),keys=['legL','legR','armL','armR','bob','hip','head'];
 A.equal(MV.danceNames.length,10);
 for(let i=0;i<10;i++){
  const b={energy:1,bass:.8,phase:0,period:500,locked:true},seq=[];
  for(let j=0;j<=128;j++){const p=MV.pose({},b,i,j/16);for(const k of keys)A.ok(Number.isFinite(p[k]));A.ok(p.bob>=0&&p.bob<=6);seq.push(keys.map(k=>p[k]));}
  A.deepEqual(seq[0],seq[128]);signatures.add(JSON.stringify(seq));
  for(let j=1;j<seq.length;j++)for(let k=0;k<keys.length;k++)A.ok(Math.abs(seq[j][k]-seq[j-1][k])<=2);
 }
 A.equal(signatures.size,10);
 let clock=null;for(let i=0;i<100;i++)clock=MV.clock(clock,{period:500,phase:i%50/50,locked:true},.01);A.ok(clock>1.5&&clock<2.5);
 A.equal(MV.variant('user',4,100),4);A.equal(MV.variant('user',-1,16),(MV.variant('user',-1,0)+1)%10);
 const m=createMusic();A.equal(m.status().settings.danceMode,-1);m.configure({danceMode:8});A.equal(m.frame().settings.danceMode,8);m.configure({danceMode:90});A.equal(m.frame().settings.danceMode,-1);
});
test('gift always wins over music, party, power and host gathering',()=>{
 A.equal(MV.priority({gift:true,music:true,party:true,power:true,announcement:true}),'gift');
 A.equal(MV.priority({music:true,announcement:true}),'announcement');
 A.equal(MV.priority({music:true,party:true}),'party');
 A.equal(MV.priority({music:true,power:true}),'power');
 A.equal(MV.priority({music:true}),'music');A.equal(MV.priority({music:true,visual:'chat'}),'normal');
});

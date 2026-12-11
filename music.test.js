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
 const e={id:'u',username:'u',type:'chat',roles:['follower']};m.ingest({...e,message:'!dance'});A.equal(calls,0);m.ingest({...e,roles:[],message:'!Bernadya'});A.equal(calls,0);m.ingest({...e,message:'!Bernadya'});m.ingest({...e,message:'!song another'});await new Promise(r=>setImmediate(r));A.equal(calls,1);A.equal(m.status().queue.length,1);t+=31000;await m.request('Bernadya');A.equal(calls,1);
});
test('music persistence is independent of avatar data and does not store key or beat',async()=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'viewer-music-')),file=path.join(dir,'music.json');try{const m=createMusic({file});m.configure({enabled:true,apiKey:'x'.repeat(32),lights:99});await m.request(url(a));const data=fs.readFileSync(file,'utf8');A.ok(!data.includes('x'.repeat(32)));const n=createMusic({file});A.equal(n.status().queue[0].id,a);A.equal(n.status().settings.lights,60);A.equal(n.status().hasKey,false);}finally{fs.rmSync(dir,{recursive:true,force:true});}});
test('beat analyzer and poses are bounded, no fabricated rhythm in silence',()=>{const tracker=createBeatTracker(),bins=new Uint8Array(512);for(let i=0;i<20;i++)tracker.sample(bins,48000,1024,i*25);const s=tracker.sample(bins,48000,1024,600);A.equal(s.energy,0);A.equal(s.confidence,0);for(let i=0;i<10;i++){const p=MV.pose({},{phase:.5,energy:1,bass:1,locked:true},i);A.ok(Number.isFinite(p.bob)&&p.bob<=6);}A.ok(W.maps.rooftop.props.some(p=>p.type==='dj'));});

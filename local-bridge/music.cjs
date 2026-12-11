'use strict';
const fs=require('node:fs'),path=require('node:path'),{randomBytes,randomUUID,timingSafeEqual}=require('node:crypto');
const idOK=id=>typeof id==='string'&&/^[A-Za-z0-9_-]{11}$/.test(id);
const clean=(v,n=120)=>String(v??'').replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,n);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,Number.isFinite(Number(n))?Number(n):a));
function videoId(input){
 try{const u=new URL(input);if(u.protocol!=='https:'||u.username||u.password||u.port)return '';const h=u.hostname.toLowerCase();let id='';
 if(h==='youtu.be')id=u.pathname.split('/')[1];else if(['youtube.com','www.youtube.com','m.youtube.com','music.youtube.com'].includes(h)){if(u.pathname==='/watch')id=u.searchParams.get('v');else if(/^\/(shorts|live)\//.test(u.pathname))id=u.pathname.split('/')[2];}
 return idOK(id)?id:'';}catch{return '';}
}
const reserved=new Set(['song','sr','music','queue','skip','help','dance','wave','jump','cheer','clap','spin','sit','sleep','panic','cowok','cewek','changeoutfit','outfit','accessory','supersaiyan','supersaiya','ssj','kamehameha','kameha','kamehame','kamerhameha','normal','poweroff','hide','show','level','tts','party','dj','stopdance','shuffle','chill','breakdance','rank','cancel']);
const defaults={enabled:false,autoClub:false,dance:true,lights:25,shorthand:true,scope:'all'};
function config(s={}){return {enabled:s.enabled===true,autoClub:s.autoClub===true,dance:s.dance!==false,lights:Math.round(clamp(s.lights??25,0,60)),shorthand:s.shorthand!==false,scope:['all','follower','moderator','host'].includes(s.scope)?s.scope:'all'};}
function createMusic({file,now=Date.now,fetcher=fetch}={}){
 let settings=config(),queue=[],current=null,mode='pause',seq=0,rev=0,key='',token='',lastSync=0,client=null,beat=null,lastMessage='Musik nonaktif',storageError='',pending=0,searchChain=Promise.resolve();
 const seen=new Map(),cooldown=new Map(),cache=new Map();
 function validTrack(t){return t&&idOK(t.id)&&typeof t.title==='string'&&typeof t.by==='string';}
 const track=t=>({id:t.id,title:clean(t.title),by:clean(t.by,40)});
 try{if(file&&fs.existsSync(file)){const v=JSON.parse(fs.readFileSync(file,'utf8'));settings=config(v.settings);queue=[...(validTrack(v.current)?[v.current]:[]),...(Array.isArray(v.queue)?v.queue:[])].filter(validTrack).slice(0,30).map(track);}}catch{storageError='File musik tidak dapat dibaca; file lama dipertahankan.';}
 function save(){if(!file||storageError)return;let temp;try{fs.mkdirSync(path.dirname(file),{recursive:true});temp=file+'.'+randomUUID()+'.tmp';fs.writeFileSync(temp,JSON.stringify({settings,queue,current}),{mode:0o600});fs.renameSync(temp,file);}catch{storageError='Gagal menyimpan antrean musik.';}finally{if(temp)try{fs.unlinkSync(temp);}catch{}}}
 function changed(message){rev++;if(message)lastMessage=clean(message,180);save();}
 const connected=()=>!!client&&now()-lastSync<3500;
 function advance(){if(!settings.enabled||!connected())return false;if(!queue.length){current=null;mode='pause';seq++;changed('Antrean selesai');return false;}current=queue.shift();mode='play';seq++;changed('Memutar '+current.title);return true;}
 function configure(data){const before=settings.enabled;settings=config({...settings,...data});if(typeof data.apiKey==='string'){key=clean(data.apiKey,150);if(key&&!/^[A-Za-z0-9_-]{20,150}$/.test(key))key='';cache.clear();}
 if(!settings.enabled&&before){mode='pause';seq++;}changed(settings.enabled?'Song request aktif':'Song request nonaktif');return status();}
 function pair(){token=randomBytes(32).toString('hex');client=null;beat=null;lastSync=0;mode='pause';seq++;return token;}
 function authorized(v){if(typeof v!=='string'||v.length!==64||!token)return false;return timingSafeEqual(Buffer.from(v),Buffer.from(token));}
 function enqueue(t){if(queue.length>=30||current?.id===t.id||queue.some(x=>x.id===t.id)){lastMessage='Antrean penuh atau lagu sudah ada';return false;}queue.push(track(t));changed('Ditambahkan: '+t.title);if(!current&&connected())advance();return true;}
 function request(input,by='Host'){
  const q=clean(input);if(!q||pending>=5||queue.length+pending>=30)return Promise.resolve(false);
  const direct=videoId(q);if(direct)return Promise.resolve(enqueue({id:direct,title:'YouTube '+direct,by}));
  if(!key){lastMessage='Judul lagu membutuhkan YouTube Data API key. Link YouTube bisa tanpa key.';return Promise.resolve(false);}
  if(/^https?:/i.test(q)){lastMessage='Gunakan link video YouTube yang valid.';return Promise.resolve(false);}
  pending++;const work=async()=>{try{
   let item=cache.get(q.toLowerCase());if(!item||now()-item.at>3600000){const u=new URL('https://www.googleapis.com/youtube/v3/search');u.search=new URLSearchParams({part:'snippet',type:'video',maxResults:'3',q,videoCategoryId:'10',safeSearch:'moderate',key}).toString();
    const r=await fetcher(u,{signal:AbortSignal.timeout(7000)});if(!r.ok)throw Error('Pencarian YouTube gagal ('+r.status+'); cek key dan kuota.');const data=await r.json();const found=data.items?.find(x=>idOK(x.id?.videoId)&&x.snippet?.liveBroadcastContent==='none');if(!found)throw Error('Lagu tidak ditemukan.');
    item={id:found.id.videoId,title:clean(found.snippet.title),at:now()};cache.set(q.toLowerCase(),item);if(cache.size>100)cache.delete(cache.keys().next().value);}
   return enqueue({...item,by});
  }catch(e){lastMessage=clean(e.message,150);return false;}finally{pending--;}};
  const job=searchChain.then(work,work);searchChain=job.catch(()=>{});return job;
 }
 function ingest(e){if(!settings.enabled||e.type!=='chat')return;const msg=clean(e.message,140),m=/^!([^\s]+)(?:\s+(.+))?$/.exec(msg);if(!m)return;const cmd=m[1].toLowerCase(),roles=Array.isArray(e.roles)?e.roles:[],host=roles.includes('host');
  if(e.eventId){if(seen.has(e.eventId))return;seen.set(e.eventId,now());if(seen.size>500)seen.delete(seen.keys().next().value);}
  if(cmd==='skip'){if(host)control('skip');return;}
  if(settings.scope!=='all'&&!host&&!roles.includes(settings.scope)&&!(settings.scope==='follower'&&roles.includes('friend')))return;
  const q=cmd==='song'||cmd==='sr'?m[2]:settings.shorthand&&!reserved.has(cmd)?msg.slice(1):'';if(!q||!e.id||now()-(cooldown.get(e.id)??-Infinity)<30000)return;
  cooldown.set(e.id,now());if(cooldown.size>500)cooldown.delete(cooldown.keys().next().value);void request(q,e.username);
 }
 function control(action,index){if(action==='play'){if(!settings.enabled)return false;if(!current){if(queue.length)return advance();mode='play';seq++;}else{mode='play';seq++;}}
 else if(action==='pause'){mode='pause';seq++;}
 else if(action==='skip'){if(!connected()){current=null;mode='pause';seq++;}else advance();}
 else if(action==='clear'){queue=[];current=null;mode='pause';seq++;}
 else if(action==='remove'&&Number.isInteger(index)&&index>=0&&index<queue.length)queue.splice(index,1);
 else if(action==='resume'){if(!current&&queue.length)advance();else{mode='play';seq++;}}
 else return false;changed();return true;
 }
 function sync(data){lastSync=now();const p=data?.player||{};client={videoId:idOK(p.videoId)?p.videoId:'',title:clean(p.title),playing:p.playing===true,ad:p.ad===true,capture:data.capture===true,error:clean(data.error,120),applied:Number.isSafeInteger(data.applied)?data.applied:-1};
  if(current&&client.videoId===current.id&&client.title&&current.title.startsWith('YouTube ')){current.title=client.title;changed();}
  if(current&&mode==='play'&&client.applied===seq&&!client.ad&&((p.ended===true&&client.videoId===current.id)||data.endedId===current.id&&Number.isFinite(data.endedAt)&&now()-data.endedAt<5000)){advance();}
  if(settings.enabled&&!current&&queue.length&&mode!=='pause')advance();
  return {seq,mode,videoId:current?.id||null,enabled:settings.enabled};
 }
 function ingestBeat(b){const t=now();beat={at:t,energy:clamp(b.energy,0,1),bass:clamp(b.bass,0,1),period:clamp(b.period,300,1000),lastBeatAt:t-clamp(b.beatAge,0,10000),confidence:clamp(b.confidence,0,1)};}
 function frame(){const fresh=connected(),playing=settings.enabled&&fresh&&client.playing&&!client.ad;const b=playing&&beat&&now()-beat.at<1100?beat:null;return {playing,connected:fresh,settings:{autoClub:settings.autoClub,dance:settings.dance,lights:settings.lights},title:playing?client.title||current?.title||'YouTube':'',by:current?.by||'',beat:b,capture:fresh&&client.capture===true};}
 function status(){return {revision:rev,settings,queue:queue.map(track),current:current&&track(current),mode,connected:connected(),capture:connected()&&client.capture,error:storageError||client?.error||'',message:lastMessage,hasKey:!!key,pending};}
 return {configure,pair,authorized,request,ingest,control,sync,ingestBeat,frame,status};
}
module.exports={createMusic,videoId,config};

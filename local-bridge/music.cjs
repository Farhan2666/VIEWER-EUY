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
const reserved=new Set(['song','sr','music','queue','skip','help','dance','wave','jump','cheer','clap','spin','sit','sleep','panic','cowok','cewek','changeoutfit','outfit','accessory','style','wear','closet','supersaiyan','supersaiya','ssj','kamehameha','kameha','kamehame','kamerhameha','normal','poweroff','hide','show','level','tts','party','dj','stopdance','shuffle','chill','breakdance','rank','cancel']);
const defaults={enabled:false,autoClub:false,dance:false,lights:25,shorthand:true,scope:'all'};
function config(s={}){return {enabled:s.enabled===true,autoClub:s.autoClub===true,dance:s.dance===true,danceRevision:2,danceMode:Number.isInteger(s.danceMode)&&s.danceMode>=0&&s.danceMode<10?s.danceMode:-1,lights:Math.round(clamp(s.lights??25,0,60)),shorthand:s.shorthand!==false,scope:['all','follower','moderator','host'].includes(s.scope)?s.scope:'all'};}
function createMusic({file,now=Date.now,fetcher=fetch}={}){
 let settings=config(),queue=[],current=null,mode='pause',seq=0,rev=0,key='',token='',lastSync=0,client=null,beat=null,lastMessage='Musik nonaktif',storageError='',pending=0,searchChain=Promise.resolve();
 const seen=new Map(),cooldown=new Map(),cache=new Map(),searchJobs=[];
 function validTrack(t){return t&&idOK(t.id)&&typeof t.title==='string'&&typeof t.by==='string';}
 const track=t=>({id:t.id,title:clean(t.title),by:clean(t.by,40)});
 try{if(file&&fs.existsSync(file)){const v=JSON.parse(fs.readFileSync(file,'utf8'));settings=config({...v.settings,dance:v.settings?.danceRevision===2&&v.settings?.dance===true});queue=[...(validTrack(v.current)?[v.current]:[]),...(Array.isArray(v.queue)?v.queue:[])].filter(validTrack).slice(0,30).map(track);}}catch{storageError='File musik tidak dapat dibaca; file lama dipertahankan.';}
 function save(){if(!file||storageError)return;let temp;try{fs.mkdirSync(path.dirname(file),{recursive:true});temp=file+'.'+randomUUID()+'.tmp';fs.writeFileSync(temp,JSON.stringify({settings,queue,current}),{mode:0o600});fs.renameSync(temp,file);}catch{storageError='Gagal menyimpan antrean musik.';}finally{if(temp)try{fs.unlinkSync(temp);}catch{}}}
 function changed(message){rev++;if(message)lastMessage=clean(message,180);save();}
 const connected=()=>!!client&&now()-lastSync<3500;
 function pruneSearch(){while(searchJobs.length&&(searchJobs[0].expires<=now()||(searchJobs[0].started&&now()-searchJobs[0].started>=20000))){searchJobs.shift();lastMessage='Pencarian YouTube tidak merespons. Coba lagi.';}}
 function nextSearch(){pruneSearch();const j=searchJobs[0];if(!j||!settings.enabled||!client?.searchReady)return null;if(!j.started)j.started=now();return {id:j.id,query:j.query};}
 function finishSearch(result){pruneSearch();const j=searchJobs[0];if(!j||!j.started||result?.id!==j.id)return;searchJobs.shift();if(!settings.enabled)return;if(idOK(result.videoId)&&typeof result.title==='string'&&clean(result.title)){const item={id:result.videoId,title:clean(result.title),at:now()};cache.set(j.query.toLowerCase(),item);if(cache.size>100)cache.delete(cache.keys().next().value);enqueue({...item,by:j.by});}else{lastMessage='Lagu tidak ditemukan atau pencarian YouTube gagal. Coba judul dan artis.';}}

 function advance(){if(!settings.enabled||!connected())return false;if(!queue.length){current=null;mode='pause';seq++;changed('Antrean selesai');return false;}current=queue.shift();mode='play';seq++;changed('Memutar '+current.title);return true;}
 function configure(data){const before=settings.enabled;settings=config({...settings,...data});if(typeof data.apiKey==='string'){key=clean(data.apiKey,150);if(key&&!/^[A-Za-z0-9_-]{20,150}$/.test(key))key='';cache.clear();}
 if(!settings.enabled&&before){mode='pause';seq++;searchJobs.length=0;}changed(settings.enabled?'Song request aktif':'Song request nonaktif');return status();}
 function pair(){searchJobs.length=0;token=randomBytes(32).toString('hex');client=null;beat=null;lastSync=0;mode='pause';seq++;return token;}
 function authorized(v){if(typeof v!=='string'||!/^[a-f0-9]{64}$/.test(v)||!token)return false;return timingSafeEqual(Buffer.from(v),Buffer.from(token));}
 function enqueue(t){if(queue.length>=30||current?.id===t.id||queue.some(x=>x.id===t.id)){lastMessage='Antrean penuh atau lagu sudah ada';return false;}queue.push(track(t));changed('Ditambahkan: '+t.title);if(!current&&connected())advance();return true;}
 function request(input,by='Host'){
  pruneSearch();const q=clean(input);if(!q||pending+searchJobs.length>=5||queue.length+pending+searchJobs.length>=30)return Promise.resolve(false);
  const direct=videoId(q);if(direct)return Promise.resolve(enqueue({id:direct,title:'YouTube '+direct,by}));
  if(/^https?:/i.test(q)){lastMessage='Gunakan link video YouTube yang valid.';return Promise.resolve(false);}
  const cached=cache.get(q.toLowerCase());if(cached&&now()-cached.at<3600000)return Promise.resolve(enqueue({...cached,by}));
  if(connected()&&client.searchReady&&settings.enabled){if(searchJobs.some(j=>j.query.toLowerCase()===q.toLowerCase()))return Promise.resolve(false);searchJobs.push({id:randomUUID(),query:q,by:clean(by,40),expires:now()+110000,started:0});lastMessage='Mencari '+q+' di YouTube...';return Promise.resolve(true);}
  if(!key){lastMessage='Hubungkan ekstensi Viewer Euy Music Bridge 0.2.0 untuk pencarian judul tanpa API key.';return Promise.resolve(false);}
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
  const q=cmd==='play'?m[2]:'';if(!q||!e.id||now()-(cooldown.get(e.id)??-Infinity)<30000)return;
  cooldown.set(e.id,now());if(cooldown.size>500)cooldown.delete(cooldown.keys().next().value);void request(q,e.username);
 }
 function control(action,index){if(action==='play'){if(!settings.enabled)return false;if(!current){if(queue.length)return advance();mode='play';seq++;}else{mode='play';seq++;}}
 else if(action==='pause'){mode='pause';seq++;}
 else if(action==='skip'){if(!connected()){current=null;mode='pause';seq++;}else advance();}
 else if(action==='clear'){queue=[];searchJobs.length=0;current=null;mode='pause';seq++;}
 else if(action==='remove'&&Number.isInteger(index)&&index>=0&&index<queue.length)queue.splice(index,1);
 else if(action==='resume'){if(!current&&queue.length)advance();else{mode='play';seq++;}}
 else return false;changed();return true;
 }
 function sync(data){lastSync=now();const p=data?.player||{};client={videoId:idOK(p.videoId)?p.videoId:'',title:clean(p.title),playing:p.playing===true,ad:p.ad===true,capture:data.capture===true,searchReady:data.searchReady===true,error:clean(data.error,120),applied:Number.isSafeInteger(data.applied)?data.applied:-1};
  if(client.searchReady&&data.searchResult)finishSearch(data.searchResult);
  if(current&&client.videoId===current.id&&client.title&&current.title.startsWith('YouTube ')){current.title=client.title;changed();}
  if(current&&mode==='play'&&client.applied===seq&&!client.ad&&((p.ended===true&&client.videoId===current.id)||data.endedId===current.id&&Number.isFinite(data.endedAt)&&now()-data.endedAt<5000)){advance();}
  if(settings.enabled&&!current&&queue.length&&mode!=='pause')advance();
  return {seq,mode,videoId:current?.id||null,enabled:settings.enabled,search:nextSearch()};
 }
 function ingestBeat(b){const t=now();beat={at:t,energy:clamp(b.energy,0,1),bass:clamp(b.bass,0,1),period:clamp(b.period,300,1000),lastBeatAt:t-clamp(b.beatAge,0,10000),confidence:clamp(b.confidence,0,1)};}
 function frame(){const fresh=connected(),playing=settings.enabled&&fresh&&client.playing&&!client.ad;const b=playing&&beat&&now()-beat.at<1100?beat:null;return {playing,connected:fresh,settings:{autoClub:settings.autoClub,dance:settings.dance,danceMode:settings.danceMode,lights:settings.lights},title:playing?client.title||current?.title||'YouTube':'',by:current?.by||'',beat:b,capture:fresh&&client.capture===true};}
 function playlist(){
  const online=connected(),enabled=settings.enabled,matching=!!(current&&online&&client.videoId===current.id);
  const state=!enabled?'disabled':!online?'offline':!current?'idle':mode==='pause'?'paused':client.ad?'ad':matching&&client.playing?'playing':'loading';
  const visible=t=>({title:clean(t.title),by:clean(t.by,40)});
  return {enabled,state,current:enabled&&current?visible(current):null,queue:enabled?queue.slice(0,5).map(visible):[],total:enabled?queue.length:0};
 }
 function status(){pruneSearch();return {revision:rev,settings,queue:queue.map(track),current:current&&track(current),mode,connected:connected(),capture:connected()&&client.capture,error:storageError||client?.error||'',message:lastMessage,hasKey:!!key,searchReady:connected()&&client.searchReady===true,pending:pending+searchJobs.length};}
 return {configure,pair,authorized,request,ingest,control,sync,ingestBeat,frame,playlist,status};
}
module.exports={createMusic,videoId,config};

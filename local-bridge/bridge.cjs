'use strict';
const L=require('../live');
function createBridge({makeConnection,now=Date.now,limit=16384,onLiveEvent=()=>{}}){
 if(!Number.isSafeInteger(limit)||limit<1)throw Error('Kapasitas antrean tidak valid');
 const emptyGifts=()=>({raw:0,final:0,preview:0,ignored:0});
 let current=null,generation=0,sequence=0,events=[],status='idle',detail='',gifts=emptyGifts();
 function disconnect(expected){
  if(expected!=null&&expected!==generation)return false;
  const old=current;current=null;generation++;events=[];sequence=0;status='idle';detail='';gifts=emptyGifts();
  if(old)Promise.resolve().then(()=>old.disconnect()).catch(()=>{});
  return true;
 }
 function start(input){
  const host=L.creator(input);
  if(!L.validCreator(host))throw Error('Username TikTok tidak valid');
  disconnect();const own=generation;status='connecting';
  let conn;
  const alive=()=>own===generation&&current===conn;
  const fail=message=>{if(alive()){status='error';detail=message;const old=current;current=null;Promise.resolve().then(()=>old.disconnect()).catch(()=>{});}};
  try{
   conn=makeConnection(host);current=conn;
   const onEvent=(type,data)=>{
    if(!alive()||status!=='connected')return;
    if(type==='gift')gifts.raw++;
    try{const normalized=L.normalize({type,data},host,now());if(type==='gift'&&!normalized.length)gifts.ignored++;for(const event of normalized){
     if(event.type==='gift')gifts.final++;else if(event.type==='gift-preview')gifts.preview++;
     try{onLiveEvent(event);}catch{}
     const seq=++sequence;
     events[(seq-1)%limit]={seq,event};
    }}catch{if(type==='gift')gifts.ignored++;}
   };
   for(const type of ['chat','gift','like','member','social','follow','share'])conn.on(type,data=>onEvent(type,data));
   conn.on('connected',()=>{if(alive()){status='connected';detail='';}});
   conn.on('disconnected',()=>{if(alive()){status='disconnected';detail='Koneksi terputus. Hubungkan ulang.';}});
   conn.on('streamEnd',()=>{if(alive()){status='ended';detail='Siaran telah selesai.';}});
   conn.on('error',()=>{if(alive()){detail='Gangguan koneksi TikTok.';}});
   Promise.resolve().then(()=>conn.connect()).then(()=>{if(alive()&&status==='connecting')status='connected';}).catch(()=>fail('Gagal membuka LIVE. Pastikan streamer sedang LIVE; layanan signing gratis juga bisa dibatasi.'));
  }catch{status='error';detail='Library koneksi gagal dimulai.';current=null;}
  return {generation:own};
 }
 function read(expected,after=0){
  if(expected!==generation)return {generation,status:'replaced',detail:'Sesi sudah berubah',events:[],cursor:0};
  const cursor=Number.isSafeInteger(after)&&after>=0?after:0;
  const oldest=Math.max(1,sequence-limit+1);
  const batch=[];
  for(let seq=Math.max(oldest,cursor+1);seq<=sequence&&batch.length<250;seq++)batch.push(events[(seq-1)%limit]);
  const nextCursor=batch.length?batch[batch.length-1].seq:Math.min(cursor,sequence);
  return {generation,status,detail,events:batch,cursor:nextCursor,more:nextCursor<sequence,gifts:{...gifts},dropped:Math.max(0,oldest-cursor-1)};
 }
 return {start,disconnect,read};
}
module.exports={createBridge};

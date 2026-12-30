'use strict';
// The overlay, active roster, durable history and transient replay cache have
// different lifetimes. Only the bridge ever commits a full local room to disk.
const ViewerSync=(()=>{
 const object=v=>!!v&&typeof v==='object'&&!Array.isArray(v);

 function compactViewer(v,now){
  const {eventIds,giftReceipts,...copy}=v;
  if(Array.isArray(eventIds)&&eventIds.length)copy.eventIds=eventIds.slice(-4);
  const recent=Array.isArray(giftReceipts)?giftReceipts.filter(r=>r[1]>now):[];
  if(recent.length)copy.giftReceipts=recent;
  return copy;
 }

 function compact(state,now=Date.now()){
  const out={...state};
  for(const key of ['viewers','archive']){
   if(!state[key])continue;
   out[key]=Object.fromEntries(Object.entries(state[key]).map(([id,v])=>[id,compactViewer(v,now)]));
  }
  return out;
 }

 // Diff against the last ACK, never against a request still in flight.
 function delta(state,previous={},now=Date.now()){
  const {viewers,archive,atlas,...head}=state;
  const patch={head},index={atlas};
  if(previous.atlas!==atlas)head.atlas=atlas;
  for(const group of ['viewers','archive']){
   const next=index[group]=new Map(),old=previous[group]||new Map();
   const changed=[],removed=[];
   for(const [id,v] of Object.entries(state[group]||{})){
    const row=compactViewer(v,now),json=JSON.stringify(row);
    next.set(id,json);
    if(old.get(id)!==json)changed.push([id,row]);
   }
   for(const id of old.keys())if(!next.has(id))removed.push(id);
   if(changed.length||removed.length)patch[group]={rows:Object.fromEntries(changed),removed};
  }
  return {patch,index};
 }

 function merge(previous,patch){
  if(!object(patch)||!object(patch.head))throw Error('Data tidak valid');
  const next={atlas:previous?.atlas||'',...patch.head};
  for(const group of ['viewers','archive']){
   const diff=patch[group],old=previous?.[group]||{};
   if(!diff){next[group]=old;continue;}
   if(!object(diff.rows)||!Array.isArray(diff.removed))throw Error('Perubahan tidak valid');
   const rows={...old,...diff.rows};
   for(const id of diff.removed){
    if(typeof id!=='string'||Object.hasOwn(diff.rows,id))throw Error('ID tidak valid');
    delete rows[id];
   }
   next[group]=rows;
  }
  return next;
 }

 // Local writer. Failed requests keep their exact serialized snapshot and ID,
 // so retrying a lost acknowledgement cannot apply a delta twice.
 function writer({initial,read,post,onSaved,onError,uuid=()=>crypto.randomUUID(),delay=350}){
  let version=initial.version,seq=0,ack=0,timer=null,job=null,staged=null,closed=false,failures=0;
  let baseline=initial.state?delta(initial.state).index:{};
  function schedule(ms){
   if(!closed&&!job&&timer===null)timer=setTimeout(()=>{timer=null;void flush().catch(()=>{});},ms);
  }
  function dirty(){if(!closed){seq++;schedule(delay);}}
  function flush(){
   if(job)return job;
   if(closed||seq===ack)return Promise.resolve();
   clearTimeout(timer);timer=null;
   job=Promise.resolve().then(async()=>{
    if(!staged){
     const {patch,index}=delta(read(),baseline);
     staged={index,seq,body:JSON.stringify({version,id:uuid(),patch})};
    }
    const result=await post(staged.body);
    if(result.version!==version+1)throw Error('Versi penyimpanan tidak cocok');
    version=result.version;baseline=staged.index;ack=staged.seq;
    staged=null;failures=0;onSaved?.(version,ack===seq);
   }).catch(err=>{
    failures++;
    // A rejected payload has not been committed. Rebuild it on retry.
    if([400,413,422].includes(err.status))staged=null;
    if([409,423].includes(err.status))closed=true;
    onError?.(err);throw err;
   }).finally(()=>{
    job=null;
    if(seq!==ack)schedule(failures?Math.min(15000,1000*2**Math.min(failures,4)):delay);
   });
   return job;
  }
  async function drain(){
   do{
    if(closed)throw Error('Sesi ini tidak lagi mengendalikan dashboard.');
    await flush();
   }while(ack!==seq);
   return version;
  }
  function close(){closed=true;clearTimeout(timer);timer=null;}
  return {dirty,flush,drain,close,get version(){return version},get pending(){return seq!==ack}};
 }

 // The active tab renews its lease on writes, LIVE polls and heartbeats.
 function lease({now=Date.now,ttl=120000}={}){
  let owner='',deadline=0,claimed=false;
  function claim(id,force=false){
   if(!id)return false;
   if(owner&&owner!==id&&deadline>now()&&!force)return false;
   owner=id;claimed=true;deadline=now()+ttl;return true;
  }
  function touch(id){
   if(!claimed&&!id)return true; // installer smoke test, before any UI connects
   if(!id||owner!==id)return false;
   deadline=now()+ttl;return true;
  }
  function release(id){if(id&&owner===id){owner='';deadline=0;return true;}return false;}
  return {claim,touch,release,get owner(){return owner}};
 }
 return {compact,delta,merge,writer,lease};
})();
if(typeof module!=='undefined')module.exports=ViewerSync;

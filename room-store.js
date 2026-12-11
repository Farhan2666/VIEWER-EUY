'use strict';
// REST only, no browser-side Supabase secret or additional SDK dependency.
function createRoomStore({url,key,fetchImpl=fetch,timeout=()=>AbortSignal.timeout(4500)}){
 const base=new URL(url);
 if(base.protocol!=='https:'||!base.hostname.endsWith('.supabase.co')||base.username||base.password||base.port||base.pathname!=='/'||base.search||base.hash)throw Error('Invalid Supabase project URL');
 const legacy=key.split('.').length===3;
 if(!legacy&&!key.startsWith('sb_secret_'))throw Error('Server-only Supabase key required');
 async function request(path,method='GET',body){
  const headers={apikey:key,'Content-Type':'application/json',Accept:'application/json'};
  if(legacy)headers.Authorization='Bearer '+key;
  if(method==='PATCH')headers.Prefer='return=representation';
  const res=await fetchImpl(new URL('/rest/v1/viewer_euy_room'+path,base).href,{method,headers,body:body===undefined?undefined:JSON.stringify(body),signal:timeout(),redirect:'error',cache:'no-store'});
  if(!res.ok)throw Error('Supabase storage unavailable');
  const result=await res.json();if(!Array.isArray(result))throw Error('Invalid storage response');return result;
 }
 async function read(){
  const rows=await request('?id=eq.main&select=version,state&limit=1');
  if(rows.length!==1||!Number.isSafeInteger(rows[0].version)||rows[0].version<0)throw Error('Room not initialized');
  return rows[0];
 }
 async function compareAndSet(expected,state){
  if(!Number.isSafeInteger(expected)||expected<0||expected>=Number.MAX_SAFE_INTEGER)throw Error('Invalid version');
  const rows=await request('?id=eq.main&version=eq.'+expected+'&select=version','PATCH',{version:expected+1,state,updated_at:new Date().toISOString()});
  if(rows.length===0)return false;
  if(rows.length!==1||rows[0].version!==expected+1)throw Error('Invalid storage update');
  return true;
 }
 return {read,compareAndSet};
}
function createBridgeStore({url,key,fetchImpl=fetch,timeout=()=>AbortSignal.timeout(6500)}){
 const base=new URL(url);
 if(base.protocol!=='https:'||!base.hostname.endsWith('.supabase.co')||base.username||base.password||base.port||base.pathname!=='/'||base.search||base.hash)throw Error('Invalid Supabase project URL');
 if(typeof key!=='string'||!/^[a-f0-9]{64}$/.test(key))throw Error('Invalid bridge key');
 const endpoint=new URL('/functions/v1/viewer-room',base).href;
 async function request(method,body){
  const r=await fetchImpl(endpoint,{method,headers:{'x-viewer-euy-bridge':key,'Content-Type':'application/json',Accept:'application/json'},body:body===undefined?undefined:JSON.stringify(body),signal:timeout(),redirect:'error',cache:'no-store'});
  if(method==='POST'&&r.status===409)return null;
  if(!r.ok)throw Error('Database bridge unavailable');
  const result=await r.json();
  if(!result||!Number.isSafeInteger(result.version)||result.version<0)throw Error('Invalid database response');
  return result;
 }
 async function read(){const row=await request('GET');if(!Object.hasOwn(row,'state'))throw Error('Invalid room');return row;}
 async function compareAndSet(version,state){
  if(!Number.isSafeInteger(version)||version<0||version>=Number.MAX_SAFE_INTEGER)throw Error('Invalid version');
  const result=await request('POST',{version,state});
  if(result===null)return false;
  if(result.version!==version+1)throw Error('Invalid version update');
  return true;
 }
 return {read,compareAndSet};
}
module.exports={createRoomStore,createBridgeStore};

'use strict';
const {randomBytes,createHash}=require('node:crypto');
const {projection,validate}=require('./room');
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const hostName=s=>String(s||'').trim().replace(/^@/,'').toLowerCase();
const validHost=s=>/^[a-z0-9._]{2,24}$/.test(s);
function allowLive(raw,id,host){return String(raw||'').split(',').map(v=>v.trim().toLowerCase()).includes(id.toLowerCase()+':'+host);}
function config(env){const u=new URL(env.SUPABASE_URL);if(u.protocol!=='https:'||!u.hostname.endsWith('.supabase.co')||u.username||u.password||u.port||u.pathname!=='/'||u.search||u.hash)throw Error('Invalid URL');const k=env.SUPABASE_PUBLISHABLE_KEY;if(!k||!k.startsWith('sb_publishable_'))throw Error('Publishable key required');return {url:u.origin,key:k};}
function tokenDigest(t){return createHash('sha256').update(t).digest('hex');}
function createHandler({env=process.env,fetchImpl=fetch,random=randomBytes}={}){
 return async function(req,res){
  res.setHeader('Cache-Control','private, no-store');res.setHeader('X-Content-Type-Options','nosniff');
  const out=(status,data)=>res.status(status).json(data);
  let c;try{c=config(env)}catch{return out(503,{error:'Login belum dikonfigurasi'});}
  const action=String(req.query?.action||'session');
  const method=['config','session','room','overlay'].includes(action)&&req.method==='GET'?'GET':req.method==='POST'&&['room','link','connect'].includes(action)?'POST':'';
  if(!method)return out(405,{error:'Method not allowed'});
  if(action==='config')return out(200,{url:c.url,key:c.key});
  const token=String(req.headers.authorization||'').replace(/^Bearer /,'');
  async function call(path,verb='GET',body,auth=token,prefer=''){
   const headers={apikey:c.key,'Content-Type':'application/json',Accept:'application/json'};
   if(auth)headers.Authorization='Bearer '+auth;if(prefer)headers.Prefer=prefer;
   const r=await fetchImpl(c.url+path,{method:verb,headers,body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(10000),redirect:'error',cache:'no-store'});
   let data;try{data=await r.json()}catch{data=null;}return {ok:r.ok,status:r.status,data};
  }
  try{
   if(action==='overlay'){
    if(!/^[a-f0-9]{64}$/.test(token))return out(401,{error:'Link tidak valid'});
    const r=await call('/rest/v1/rpc/viewer_euy_overlay_read','POST',{token},'');
    if(!r.ok)return out(503,{error:'Overlay belum tersedia'});
    if(!r.data)return out(404,{error:'Link tidak aktif atau belum ada data'});
    return out(200,{state:r.data});
   }
   if(token.length<20||token.length>8192)return out(401,{error:'Silakan login'});
   const auth=await call('/auth/v1/user');
   if(!auth.ok||!uuid.test(auth.data?.id||'')||auth.data?.is_anonymous===true||!auth.data?.email_confirmed_at)return out(401,{error:'Sesi login tidak valid'});
   const user=auth.data,id=user.id,where='?user_id=eq.'+id,table='/rest/v1/viewer_euy_accounts';
   if(action==='session')return out(200,{id,email:user.email||'',liveConfigured:!!(env.EULER_API_KEY&&env.EULER_ACCOUNT_ID)});
   let rows=await call(table+where+'&select=username,version,state');
   if(!rows.ok)return out(503,{error:'Database akun belum siap'});
   if(!rows.data?.length){const init=await call(table,'POST',{user_id:id},token,'resolution=ignore-duplicates,return=representation');if(!init.ok)return out(503,{error:'Gagal membuat akun'});rows=await call(table+where+'&select=username,version,state');}
   const row=rows.data?.[0];if(!row)return out(503,{error:'Akun belum tersedia'});
   if(action==='room'&&method==='GET')return out(200,row);
   let body;try{body=typeof req.body==='string'?JSON.parse(req.body):req.body||{};}catch{return out(400,{error:'JSON tidak valid'});}if(!body||typeof body!=='object'||Array.isArray(body))return out(400,{error:'Data tidak valid'});
   if(action==='room'){
    if(!Number.isSafeInteger(body.version)||body.version<0||body.version>=Number.MAX_SAFE_INTEGER||JSON.stringify(body).length>1000000||!validate(body.state))return out(400,{error:'Data tidak valid'});
    if(body.version!==row.version)return out(409,{error:'Data akun berubah di tab lain'});
    body.state.settings.ttsEnabled=false;
    const r=await call(table+where+'&version=eq.'+body.version+'&select=version','PATCH',{version:body.version+1,state:body.state,overlay_state:projection(body.state),updated_at:new Date().toISOString()},token,'return=representation');
    if(!r.ok)return out(503,{error:'Gagal menyimpan'});
    if(r.data?.length!==1)return out(409,{error:'Data akun berubah di tab lain'});
    return out(200,{version:r.data[0].version});
   }
   if(action==='link'){
    if(!row.state)return out(409,{error:'Tunggu penyimpanan awal sebelum membuat link'});
    const key=random(32).toString('hex');
    const r=await call(table+where+'&select=user_id','PATCH',{overlay_hash:tokenDigest(key)},token,'return=representation');
    if(!r.ok||r.data?.length!==1)return out(503,{error:'Gagal membuat link'});
    return out(200,{overlayKey:key});
   }
   if(action==='connect'){
    const host=hostName(body.username);
    if(!validHost(host))return out(400,{error:'Username TikTok tidak valid'});
    if(!env.EULER_API_KEY||!/^\d+$/.test(env.EULER_ACCOUNT_ID||''))return out(503,{error:'Koneksi LIVE belum diaktifkan pengelola'});
    if(!allowLive(env.VIEWER_EUY_LIVE_ACCOUNTS,id,host))return out(403,{error:'Username belum mendapat akses LIVE beta'});
    const lease=await call('/rest/v1/rpc/viewer_euy_reserve_live','POST',{});
    if(!lease.ok)return out(503,{error:'Pembatasan koneksi belum tersedia'});
    if(lease.data!==true)return out(429,{error:'Tunggu 60 detik sebelum menghubungkan ulang'});
    const payload={metadata:{version:'v2',expireAfter:1800},api:{enabled:false},websockets:{enabled:true,config:{allowedCreators:[host],maxWebSockets:1}}};
    const response=await fetchImpl('https://api.eulerstream.com/accounts/'+env.EULER_ACCOUNT_ID+'/jwt/create',{method:'POST',headers:{'x-api-key':env.EULER_API_KEY,'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(10000),redirect:'error',cache:'no-store'});
    if(!response.ok)return out(502,{error:'Penyedia LIVE menolak koneksi'});
    const data=await response.json(),scope=data.config?.webSocketData;
    if(typeof data.token!=='string'||data.token.length<20||data.token.length>4096||scope?.maxWebSockets!==1||scope?.allowedCreators?.length!==1||scope.allowedCreators[0]!==host||!Number.isFinite(data.config?.ttl)||data.config.ttl<=0||data.config.ttl>1800)return out(502,{error:'Token LIVE tidak memiliki batas akses yang sesuai'});
    const saved=await call(table+where+'&select=user_id','PATCH',{username:host},token,'return=representation');
    if(!saved.ok||saved.data?.length!==1)return out(503,{error:'Gagal menyimpan username'});
    return out(200,{username:host,jwt:data.token,ttl:data.config.ttl});
   }
   return out(400,{error:'Invalid action'});
  }catch{return out(503,{error:'Layanan belum tersedia, coba kembali'})}
 };
}
module.exports=createHandler();module.exports.createHandler=createHandler;module.exports.hostName=hostName;module.exports.validHost=validHost;module.exports.allowLive=allowLive;module.exports.config=config;

'use strict';
const {timingSafeEqual}=require('node:crypto');
const E=require('../engine'),P=require('../party'),V=require('../environment'),R=require('../raid');
const C=require('../cosmetics'),ML=require('../ml-heroes');
const {createRoomStore,createBridgeStore}=require('../room-store');
const MAX=1000000;
function equal(a,b){if(typeof a!=='string'||typeof b!=='string')return false;const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y)}
function projection(s,now=Date.now()){
 const settings={...E.initial().settings,...s.settings,ttsEnabled:false};
 const party=P.active({settings,viewers:s.viewers,party:s.party},now),announcement=P.announcementActive({...s,settings},now);
 const viewers=Object.values(s.viewers||{}).filter(v=>P.eligible({settings},v,now)||R.participantVisible(s,v,now)).sort((a,b)=>Number(b.id===s.raid?.winner?.id)-Number(a.id===s.raid?.winner?.id)||Number(R.participantVisible(s,b,now))-Number(R.participantVisible(s,a,now))||Number(b.roles.includes("host"))-Number(a.roles.includes("host"))||Number(b.id===party?.hostId)-Number(a.id===party?.hostId)||Number(!!P.giftVisual(b,now))-Number(!!P.giftVisual(a,now))||Number(!!P.powerVisual({settings},b,now))-Number(!!P.powerVisual({settings},a,now))||Number(!!party?.participants.includes(b.id))-Number(!!party?.participants.includes(a.id))||b.lastSeen-a.lastSeen).slice(0,Math.min(100,settings.limit||24));
 return {revision:s.revision,raid:R.publicView(s.raid,now),announcement:announcement&&viewers.some(v=>v.id===announcement.hostId)?{...announcement}:null,party:party&&viewers.some(v=>v.id===party.hostId)?{...party,participants:party.participants.filter(id=>viewers.some(v=>v.id===id))}:null,atlas:s.atlas||'',settings:{studioBox:Array.isArray(settings.studioBox)&&settings.studioBox.length===4&&settings.studioBox.every(Number.isFinite)?settings.studioBox:undefined,avatarPacks:settings.avatarPacks&&typeof settings.avatarPacks==='object'&&!Array.isArray(settings.avatarPacks)?ML.packConfig(settings):undefined,avatar:['all'],bubble:['all'],ttsEnabled:false,scale:settings.scale,limit:settings.limit,showNickname:settings.showNickname,showUsername:settings.showUsername,avatarTimeout:settings.avatarTimeout,spacing:Math.max(0,Math.min(40,Number(settings.spacing)||0)),maxRows:Math.max(1,Math.min(5,Math.floor(Number(settings.maxRows)||3))),expressions:settings.expressions!==false,avatarSpacing:Math.max(0,Math.min(100,Number.isFinite(Number(settings.avatarSpacing))&&settings.avatarSpacing!=null?Number(settings.avatarSpacing):55)),...P.config(settings),...V.config(settings),...R.config(settings)},viewers:Object.fromEntries(viewers.map(v=>[v.id,{id:v.id,username:v.username,name:settings.showNickname?v.name:'',level:v.level,base:v.base,mlHero:v.mlHero,gender:v.gender,outfit:v.outfit,accessory:v.accessory,style:v.style,gear:C.valid(v)?v.gear:undefined,giftOutfits:C.hasGift(v)?[60]:[],familiar:settings.familiarityEnabled&&Array.isArray(v.familiar)?v.familiar.filter(a=>a&&viewers.some(x=>x.id===a.id)).slice(0,8).map(a=>({id:a.id,count:Math.max(0,Math.min(50,Number(a.count)||0))})):undefined,roles:v.roles.includes("host")?["host"]:[],active:true,hidden:false,lastSeen:v.lastSeen,action:v.action,actionAt:v.actionAt,powerFx:P.powerVisual({settings},v,now)?{action:v.powerFx.action,at:v.powerFx.at,gold:v.powerFx.gold===true}:undefined,giftFx:P.giftVisual(v,now)||P.giftGuest({settings},v,now)?{mode:v.giftFx.mode,at:v.giftFx.at}:undefined,mood:v.mood,moodAt:v.moodAt,bubble:E.allowed({settings},v,'bubble')?v.bubble:'',bubbleAt:v.bubbleAt}]))};
}
function validProfiles(profiles){
 for(const [id,v] of Object.entries(profiles)){if(!v||id!==v.id||id.length>100||['__proto__','prototype','constructor'].includes(id)||typeof v.username!=='string'||v.username.length>40||typeof v.name!=='string'||v.name.length>32||!Array.isArray(v.roles)||v.roles.some(r=>!E.roles.includes(r)||r==='all')||!Number.isInteger(v.base)||v.base<0||v.base>29||!Number.isInteger(v.outfit)||v.outfit<0||v.outfit>60||!Number.isSafeInteger(v.level)||v.level<1||!Number.isFinite(v.lastSeen)||typeof v.bubble!=='string'||v.bubble.length>140||!C.valid(v)||(v.mlHero!=null&&v.mlHero!=="classic"&&!ML.valid(v.mlHero)))return false
  if(v.eventIds!=null&&(!Array.isArray(v.eventIds)||v.eventIds.length>128||v.eventIds.some(x=>typeof x!=='string'||x.length>128)))return false;
  if(v.giftReceipts!=null&&(!Array.isArray(v.giftReceipts)||v.giftReceipts.some(x=>!Array.isArray(x)||x.length!==2||typeof x[0]!=='string'||x[0].length>128||!Number.isSafeInteger(x[1]))))return false;
 }
 return true;
}
function validate(s,local=false){
 if(!s||typeof s!=='object'||Array.isArray(s)||!s.viewers||typeof s.viewers!=='object'||Array.isArray(s.viewers)||!s.settings||typeof s.settings!=='object')return false;
 if(!R.valid(s.raid))return false;
 if(s.announcement!=null){const a=s.announcement;if(!a||typeof a.hostId!=="string"||!Object.hasOwn(s.viewers,a.hostId)||!s.viewers[a.hostId]?.roles?.includes("host")||!Number.isFinite(a.startedAt)||!Number.isFinite(a.endsAt)||a.endsAt<a.startedAt||a.endsAt-a.startedAt>12000)return false;}
 if(s.party!=null){const p=s.party;if(!p||typeof p.hostId!=='string'||!Object.hasOwn(s.viewers,p.hostId)||!['small','medium','big'].includes(p.tier)||!Number.isFinite(p.startedAt)||!Number.isFinite(p.endsAt)||p.endsAt<p.startedAt||p.endsAt-p.startedAt>18000||!Array.isArray(p.participants)||p.participants.length>24||p.participants.some(id=>typeof id!=='string'||!Object.hasOwn(s.viewers,id))||!Number.isFinite(p.coins)||p.coins<1||!Number.isFinite(p.combo))return false;}
 if(Object.keys(s.viewers).length>1000||!Number.isSafeInteger(s.revision)||s.revision<0)return false;
 if(typeof s.atlas!=='string'||s.atlas.length>150000||s.atlas&&!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(s.atlas))return false;
 if(!validProfiles(s.viewers))return false;
 if(s.archive!==undefined){
  if(!local||!s.archive||typeof s.archive!=='object'||Array.isArray(s.archive)||!validProfiles(s.archive))return false;
  for(const [id,v] of Object.entries(s.archive))if(v.active||Object.hasOwn(s.viewers,id))return false;
 }
 for(const k of ['avatar','bubble'])if(!Array.isArray(s.settings[k])||s.settings[k].some(r=>!E.roles.includes(r)))return false;
 return Number.isInteger(s.settings.limit)&&s.settings.limit>=1&&s.settings.limit<=100&&Number.isFinite(s.settings.scale)&&s.settings.scale>=.5&&s.settings.scale<=2;
}
async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store');res.setHeader('X-Content-Type-Options','nosniff');
 const out=(status,data)=>res.status(status).json(data);
 const admin=process.env.VIEWER_EUY_ADMIN_KEY,reader=process.env.VIEWER_EUY_OVERLAY_KEY;
 const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_SECRET_KEY,bridge=process.env.VIEWER_EUY_BRIDGE_KEY;let store=null;try{if(url&&bridge)store=createBridgeStore({url,key:bridge});else if(url&&key)store=createRoomStore({url,key});}catch{}
 const configured=!!(admin&&reader&&admin.length>=32&&reader.length>=32&&admin!==reader&&store);
 if(req.method==='GET'&&req.query?.health==='1'){if(!configured)return out(200,{configured:false,connected:false,mode:'supabase-beta'});try{await store.read();return out(200,{configured:true,connected:true,mode:'supabase-beta'});}catch{return out(503,{configured:true,connected:false,mode:'supabase-beta'});}}
 if(!configured)return out(503,{error:'Cloud storage not configured'});
 const auth=String(req.headers.authorization||'').replace(/^Bearer /,'');
 const write=equal(auth,admin),read=equal(auth,reader);
 if(!write&&!read)return out(401,{error:'Unauthorized'});
 if(req.method==='GET'&&req.query?.link==='1'){if(!write)return out(403,{error:'Admin only'});return out(200,{overlayKey:reader});}
 if(req.method==='POST'&&!write)return out(403,{error:'Read-only overlay'});
 try{
  const existing=await store.read();
  if(req.method==='GET'){if(write)return out(200,{version:existing?.version||0,state:existing?.state||null});return out(200,{version:existing?.version||0,state:existing?.state?projection(existing.state):null});}
  if(req.method!=='POST'){res.setHeader('Allow','GET, POST');return out(405,{error:'Method not allowed'});}
  if(!write)return out(403,{error:'Read-only overlay'});
  const body=typeof req.body==='string'?JSON.parse(req.body):req.body;
  if(!body||JSON.stringify(body).length>MAX||!validate(body.state)||!Number.isSafeInteger(body.version)||body.version<0||body.version>=Number.MAX_SAFE_INTEGER)return out(400,{error:'Invalid snapshot'});
  if(body.version!==(existing?.version||0))return out(409,{error:'Version conflict',version:existing?.version||0});
  body.state.settings.ttsEnabled=false;
  const next={version:body.version+1,state:body.state};
  const ok=await store.compareAndSet(body.version,body.state);
  if(!ok)return out(409,{error:'Version conflict'});
  return out(200,{version:next.version});
 }catch{return out(503,{error:'Cloud sync unavailable'});}
}
module.exports=handler;module.exports.projection=projection;module.exports.validate=validate;

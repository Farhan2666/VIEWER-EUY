'use strict';
function createLive(){
 const R=typeof module!=='undefined'?require('./raid'):ViewerRaid;
 const text=(v,n=140)=>String(v??"").replace(/[\u0000-\u001f\u007f]/g,"").trim().slice(0,n);
 const creator=v=>text(v,50).replace(/^@/,"").toLowerCase();
 const validCreator=v=>/^[a-z0-9_.]{2,24}$/.test(creator(v));
 const safeId=v=>typeof v==="string"&&v.length<=64&&/^[a-zA-Z0-9_.:-]+$/.test(v)?v:typeof v==="number"&&Number.isSafeInteger(v)?String(v):typeof v==="bigint"&&v>0n&&String(v).length<=64?String(v):"";
 const truth=v=>v===true||v===1||v==="1"||v==="true";
 const num=(v,min,max)=>Math.max(min,Math.min(max,Math.floor(Number(v)||0)));
 const types={WebcastChatMessage:"chat",WebcastGiftMessage:"gift",WebcastLikeMessage:"like",WebcastMemberMessage:"join",WebcastSocialMessage:"social",WebcastFollowMessage:"follow",WebcastShareMessage:"share",chat:"chat",gift:"gift",like:"like",member:"join",join:"join",follow:"follow",share:"share",social:"social"};
 function normalize(frame,host,now=Date.now()){
  if(!frame||typeof frame!=="object"||!validCreator(host))return [];
  const list=Array.isArray(frame.messages)?frame.messages:Array.isArray(frame)?frame:[frame],out=[];
  for(const m of list){
   if(!m||typeof m!=="object"||m.isHistory||m.data?.isHistory||m.decodedData?.isHistory||m.data?.decoded?.isHistory||m.data?.decodedData?.isHistory)continue;
   let d=m.data?.decoded??m.data?.decodedData??m.decodedData??m.data??m.payload??m.message??m,kind=m.type==="event"?m.event:m.type??m.event??m.method??m.messageType;
   let type=Object.hasOwn(types,kind)?types[kind]:null;if(!type||!d||typeof d!=="object")continue;
   if(type==="join"&&d.action!=null&&![1,"1","join","JOIN"].includes(d.action))continue;
   const u=d.user??d.sender??d,username=text(u.uniqueId??u.unique_id??u.username??u.displayId??d.uniqueId,40).replace(/^@/,""),uid=safeId(u.idStr??u.userIdStr??u.userId??u.id??d.userId);
   if(!username||!uid&&!safeId(username))continue;
   const id="live:"+creator(host)+":"+(uid||username.toLowerCase()),roles=[];if(id.length>100)continue;
   if(creator(username)===creator(host))roles.push("host");
   let follow=u.followInfo?.followStatus??u.followInfo?.followRole??u.followStatus??u.followRole??d.followRole;
   if([1,2,"1","2"].includes(follow))roles.push("follower");
   if([2,"2"].includes(follow))roles.push("friend");
   if(truth(u.isModerator??d.isModerator))roles.push("moderator");
   if(truth(u.isSubscriber??d.isSubscriber))roles.push("subscriber");
   if(type==="social"){
    const action=String(d.action??d.displayType??d.common?.displayText?.key??d.common?.describe??"").toLowerCase();
    if(action.includes("unfollow"))continue;
    if(action==="1"||action.includes("follow"))type="follow";
    else if(action==="3"||action.includes("share"))type="share";
    else continue;
   }
   const rawId=safeId(m.msgId??d.common?.msgId??d.common?.messageId??d.common?.msg_id??d.msgId??d.messageId??m.eventId);
   let timestamp=Number(d.common?.createTime??d.createTime??m.timestamp);if(timestamp>0&&timestamp<1e12)timestamp*=1000;if(timestamp>0&&(now-timestamp>120000||timestamp-now>60000))continue;
   let e={id,username,nickname:text(u.nickname??d.nickname??username,32),type,roles,followKnown:follow!=null,moderatorKnown:u.isModerator!=null||d.isModerator!=null,subscriberKnown:u.isSubscriber!=null||d.isSubscriber!=null,eventId:rawId?type+":"+rawId:""};
   if(type==="follow"){e.roles=[...new Set([...roles,"follower"])];}
   if(type==="chat"){e.message=text(d.comment??d.content??d.text,140);if(!e.message)continue;}
   if(type==="like"){e.count=num(d.likeCount??d.count,0,10000);if(!e.count)continue;}
   if(type==="gift"){
    const gift=d.gift??{},details=d.giftDetails??{},extra=d.extendedGiftInfo??{};
    const positive=(...xs)=>xs.map(Number).find(x=>Number.isFinite(x)&&x>0)||0;
    const gt=positive(d.giftType,gift.giftType,gift.type,gift.gift_type,details.giftType,details.type,extra.giftType,extra.type);
    const end=d.repeatEnd??d.repeat_end??gift.repeatEnd??gift.repeat_end;
    const diamond=num(positive(d.diamondCount,d.diamond_count,gift.diamondCount,gift.diamond_count,details.diamondCount,details.diamond_count,extra.diamondCount,extra.diamond_count),0,100000);
    const repeat=num(positive(d.repeatCount,d.repeat_count,gift.repeatCount,gift.repeat_count)||1,1,100000);
    const firstId=(...xs)=>xs.map(safeId).find(x=>x&&x!=="0")||"";
    const group=firstId(d.groupId,d.group_id),giftId=firstId(d.giftId,d.gift_id,gift.id,gift.giftId,gift.gift_id,details.giftId,details.id,extra.id);
    const message=firstId(d.transactionId,d.transaction_id,rawId);
    const streakKey=group&&giftId?"gift:"+group+":"+giftId:"";
    const finalId=gt===1||!gt?(streakKey||(message?"gift:"+message:"")):(message?"gift:"+message:"");
    const inProgress=gt===1?!truth(end):!gt&&end!==undefined&&!truth(end);
    if(!giftId&&!finalId)continue;
    e.giftKey=(streakKey&&(gt===1||!gt)?streakKey:finalId||"visual:"+giftId).slice(0,128);
    e.coins=Math.min(100000,diamond*repeat);
    // Early streak frames and incomplete metadata are presentation-only.
    if(inProgress||!diamond||!finalId){
     e.type="gift-preview";e.eventId=(streakKey?"preview:"+streakKey+":"+repeat:message?"preview:"+message:"").slice(0,128);
    }else e.eventId=finalId.slice(0,128);
   }
   out.push(e);
  }
  return out;
 }
 function settings(s){const V=typeof module!=='undefined'?require('./environment'):ViewerEnvironment;let out={...V.config(s)};if(Array.isArray(s?.studioBox)&&s.studioBox.length===4&&s.studioBox.every(Number.isFinite))out.studioBox=s.studioBox.slice();for(const k of ["scale","limit","spacing","avatarSpacing","avatarTimeout","giftRewardCoins","partyMinCoins","bigPartyMinCoins","partyMaxParticipants"]){if(Number.isFinite(s?.[k]))out[k]=Math.max(({scale:.5,limit:1,spacing:0,avatarSpacing:0,avatarTimeout:30000,giftRewardCoins:1,partyMinCoins:1,bigPartyMinCoins:1,partyMaxParticipants:1})[k],Math.min(({scale:2,limit:100,spacing:40,avatarSpacing:100,avatarTimeout:600000,giftRewardCoins:100000,partyMinCoins:100000,bigPartyMinCoins:100000,partyMaxParticipants:24})[k],s[k]))}
  for(const k of ["showNickname","showUsername","expressions","partyEnabled","confettiEnabled","balloonsEnabled","spotlightEnabled","comboEnabled","discoEnabled","showTitles","hostGatherEnabled","mlHeroMode"])if(typeof s?.[k]==="boolean")out[k]=s[k];
  if(s?.avatarPacks&&typeof s.avatarPacks==="object"&&!Array.isArray(s.avatarPacks)){const ML=typeof module!=='undefined'?require('./ml-heroes'):ViewerMLHeroes;out.avatarPacks=ML.packConfig(s);out.mlHeroMode=out.avatarPacks.ml;}
  if(typeof s?.showGiftGuests==="boolean")out.showGiftGuests=s.showGiftGuests;if(typeof s?.powerEnabled==="boolean")out.powerEnabled=s.powerEnabled;if(Number.isInteger(s?.giftMode)&&s.giftMode>=-1&&s.giftMode<=9)out.giftMode=s.giftMode;
  for(const k of ["avatar","bubble"])if(Array.isArray(s?.[k]))out[k]=s[k].filter(x=>["all","follower","friend","moderator","subscriber","trusted","host"].includes(x));
  if(Array.isArray(s?.blockedWords))out.blockedWords=s.blockedWords.filter(x=>typeof x==="string").slice(0,100).map(x=>x.slice(0,40));
  return out;
 }
 const hasFollow=roles=>Array.isArray(roles)&&(roles.includes("follower")||roles.includes("friend"));
 const keepLocalViewer=v=>!v.id.startsWith("live:")||hasFollow(v.roles)||v.roles.includes("host")||v.progressEdited===true||v.raidRewarded===true;
 function localSnapshot(s){
  const keep=id=>Object.hasOwn(s.viewers,id)?keepLocalViewer(s.viewers[id]):!!s.archive&&Object.hasOwn(s.archive,id);
  let viewers=s.viewers;
  const writable=()=>viewers===s.viewers?(viewers={...s.viewers}):viewers;
  for(const v of Object.values(s.viewers)){
   if(!keepLocalViewer(v)){delete writable()[v.id];continue;}
   const familiar=Array.isArray(v.familiar)?v.familiar.filter(entry=>entry&&keep(entry.id)):null;
   if(familiar&&familiar.length!==v.familiar.length)writable()[v.id]={...v,familiar};
  }
  if(viewers===s.viewers)return s;
  const party=s.party&&keep(s.party.hostId)?{...s.party,participants:s.party.participants.filter(keep)}:null;
  return {...s,viewers,party,announcement:s.announcement&&keep(s.announcement.hostId)?s.announcement:null};
 }
 // Keep replay protection in memory when a guest leaves the 24-avatar pool.
 // Guest receipts are never serialized into progress files.
 const departed=new WeakMap();
 function rememberGuest(s,v,now){
  if(!v?.giftReceipts?.length)return;
  const receipts=v.giftReceipts.filter(x=>x[1]>now);
  if(!receipts.length)return;
  if(!departed.has(s))departed.set(s,{users:new Map(),pruneAt:now+30000});
  departed.get(s).users.set(v.id,{giftReceipts:receipts});
 }
 function removeViewer(s,id){
  delete s.viewers[id];
  if(s.announcement?.hostId===id)s.announcement=null;
  if(s.party?.hostId===id)s.party=null;
  else if(s.party)s.party.participants=s.party.participants.filter(participant=>participant!==id);
 }
 // Only the working set is capped. Keep durable profiles outside the renderer
 // and bring one back by its full host-scoped ID on the next event.
 function archiveOne(s,now,temporary){
  let victim=null,best=Infinity;
  const ttl=s.settings.avatarTimeout||180000;
  for(const v of Object.values(s.viewers)){
   if((R.live(s.raid)&&R.has(s.raid,v.id))||s.announcement?.hostId===v.id||s.party?.hostId===v.id)continue;
   const active=v.active&&now-v.lastSeen<ttl;
   const priority=active?(v.roles.includes('host')?3:2):v.id.startsWith('demo:')?1:0;
   if(priority<best||priority===best&&v.lastSeen<victim.lastSeen){best=priority;victim=v;}
  }
  if(!victim)return false;
  if(keepLocalViewer(victim)){
   s.archive??={};
   const profile={...victim,active:false};
   if(Array.isArray(profile.familiar))profile.familiar=profile.familiar.filter(f=>f&&(s.archive[f.id]||s.viewers[f.id]&&keepLocalViewer(s.viewers[f.id])));
   s.archive[victim.id]=profile;
  }else rememberGuest(s,victim,now);
  temporary?.delete(victim.id);
  removeViewer(s,victim.id);s.revision++;
  return true;
 }
 function balance(s,now=Date.now()){
  for(let size=Object.keys(s.viewers).length;size>1000;size--)if(!archiveOne(s,now))break;
 }
 function apply(E,s,events,now=Date.now(),local=false){
  let size=Object.keys(s.viewers).length,accepted=0;
  const temporary=local?new Set(Object.values(s.viewers).filter(v=>!keepLocalViewer(v)).map(v=>v.id)):null;
  const cache=local&&departed.get(s);
  if(cache&&now>=cache.pruneAt){
   for(const [id,v] of cache.users)if(!v.giftReceipts.some(x=>x[1]>now))cache.users.delete(id);
   cache.pruneAt=now+30000;
  }
  const remove=id=>{
   if(local)rememberGuest(s,s.viewers[id],now);
   removeViewer(s,id);temporary?.delete(id);size--;s.revision++;
  };
  if(temporary)for(const id of temporary)if(now-s.viewers[id].lastSeen>=(s.settings.avatarTimeout||180000))remove(id);
  for(const e of events){
   if(!e.id.startsWith("live:"))continue;
   const old=s.viewers[e.id]||s.archive?.[e.id];
   if(E.duplicate(old,e,now)||local&&E.duplicate(departed.get(s)?.users.get(e.id),e,now))continue;
   if(local&&old&&!Object.hasOwn(s.viewers,e.id)){
    if(size>=1000){if(!archiveOne(s,now,temporary))continue;size--;}
    delete s.archive[e.id];s.viewers[e.id]=old;size++;
   }
   // Roles are additive when a message does not include explicit follow status.
   let roles=[...new Set([...(old?.roles||[]).filter(r=>!((r==="follower"||r==="friend")&&e.followKnown||r==="moderator"&&e.moderatorKnown||r==="subscriber"&&e.subscriberKnown)),...e.roles])];
   if(e.type==="follow")roles=[...new Set([...roles,"follower"])];
   const guest=local&&!hasFollow(roles)&&!roles.includes("host")&&old?.progressEdited!==true&&old?.raidRewarded!==true,giftEvent=e.type==="gift"||e.type==="gift-preview";
   if(guest){
    if(old&&!temporary.has(e.id))remove(e.id);
    const giftAllowed=s.settings.showGiftGuests!==false&&(giftEvent||old?.giftFx&&now>=old.giftFx.at&&now-old.giftFx.at<10000);
    const raidAllowed=R.live(s.raid)&&((e.type==='like'&&!!e.eventId&&R.canJoin(s,e.id))||R.has(s.raid,e.id));
    if(!E.allowed(s,{roles},"avatar")&&!giftAllowed&&!raidAllowed){if(temporary.has(e.id))remove(e.id);continue;}
    if(!temporary.has(e.id)&&temporary.size>=24){const evict=[...temporary].find(id=>!R.live(s.raid)||!R.has(s.raid,id));if(evict)remove(evict);else if(!raidAllowed)continue;}
    temporary.delete(e.id);temporary.add(e.id);
   }else temporary?.delete(e.id);
   if(size>=1000&&!Object.hasOwn(s.viewers,e.id)){
    const firstTemporary=[...(temporary??[])].find(id=>id!==e.id&&(!R.live(s.raid)||!R.has(s.raid,id)));
    const candidate=firstTemporary||(!local&&!guest&&Object.values(s.viewers).filter(v=>!v.active||now-v.lastSeen>(s.settings.avatarTimeout||180000)).sort((a,b)=>a.lastSeen-b.lastSeen)[0]?.id);
    if(candidate)remove(candidate);
    else if(local&&archiveOne(s,now,temporary))size--;
    else{temporary?.delete(e.id);continue;}
   }
   if(!Object.hasOwn(s.viewers,e.id))size++;
   const r=E.apply(s,{...e,roles},now);
   const prior=local&&departed.get(s)?.users.get(e.id);
   if(prior&&r.viewer){
    r.viewer.giftReceipts=prior.giftReceipts.filter(x=>x[1]>now).concat(r.viewer.giftReceipts||[]);
    departed.get(s).users.delete(e.id);
   }
   if(!r.ignored&&!r.duplicate)accepted++;
  }return accepted;
 }
 function connect({host,jwt,onEvents,onStatus,WebSocketImpl=WebSocket,schedule=setTimeout,cancel=clearTimeout}){
  if(!validCreator(host)||typeof jwt!=="string"||jwt.length<20||jwt.length>4096)throw Error("Username atau token LIVE tidak valid");
  let ws=null,timer=null,stopped=false,attempt=0,received=0;
  const report=(status,code=0,reason)=>onStatus({status,code,received,reason});
  function clearTimer(){if(timer!=null)cancel(timer);timer=null;}
  function retry(code,reason){
   if(stopped)return;
   attempt++;
   const delay=code===4404?30000:code===4429?60000:Math.min(60000,1000*2**Math.min(attempt,6));
   timer=schedule(()=>{timer=null;start();},delay);
   report("retry",code,reason);
  }
  function start(){
   if(stopped)return;report("connecting");if(stopped)return;
   const url=new URL("wss://ws.eulerstream.com");url.searchParams.set("uniqueId",creator(host));url.searchParams.set("jwtKey",jwt);url.searchParams.set("features.bundleEvents","true");url.searchParams.set("features.rawMessages","false");url.searchParams.set("features.syntheticPresence","false");url.searchParams.set("schemaVersion","v1");
   try{ws=new WebSocketImpl(url.href)}catch{report("error");return}
   const socket=ws;
   let opening=true;
   timer=schedule(()=>{
    if(stopped||ws!==socket||!opening)return;
    timer=null;
    ws=null;
    socket.close();
    retry(0,"open-timeout");
   },15000);
   socket.onopen=()=>{
    if(stopped||ws!==socket||!opening)return;
    opening=false;
    clearTimer();
    report("socket-open");
   };
   socket.onmessage=e=>{if(stopped||ws!==socket||typeof e.data!=="string"||e.data.length>2000000)return;let f;try{f=JSON.parse(e.data)}catch{return}const events=normalize(f,host);if(events.length){attempt=0;received+=events.length;onEvents(events);report("receiving");}};
   socket.onerror=()=>{if(!stopped&&ws===socket)report("socket-error")};
   socket.onclose=e=>{
    if(stopped||ws!==socket)return;
    ws=null;
    clearTimer();
    const code=e.code||0;
    if([1000,4005,4400,4401,4403].includes(code)){report("closed",code);return;}
    retry(code);
   };
  }
  start();return {stop(){stopped=true;clearTimer();if(ws)ws.close();ws=null;report("stopped")}};
 }
 return {creator,validCreator,normalize,settings,apply,keepLocalViewer,localSnapshot,balance,connect};
}
const ViewerLive=createLive();
if(typeof module!=='undefined')module.exports=ViewerLive;

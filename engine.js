'use strict';
function createEngine(){
 const P=typeof module!=='undefined'?require('./party'):ViewerParty,R=typeof module!=='undefined'?require('./raid'):ViewerRaid;
 const C=typeof module!=='undefined'?require('./cosmetics'):ViewerCosmetics,ML=typeof module!=='undefined'?require('./ml-heroes'):ViewerMLHeroes;
 const roles=["all","follower","friend","moderator","subscriber","trusted","host"];
 const defaults={avatar:["follower","friend","moderator"],bubble:["follower","friend","moderator"],tts:["friend","moderator","trusted"],ttsEnabled:false,ttsMode:"command",voiceRate:1,voicePitch:1,voiceVolume:.8,scale:1,limit:24,showNickname:false,showUsername:true,blockedWords:[],giftRewardCoins:100,avatarTimeout:60000,spacing:6,maxRows:3,expressions:true,avatarSpacing:55,...P.defaults,...R.defaults};
 const initial=()=>({viewers:{},settings:JSON.parse(JSON.stringify(defaults)),atlas:"",revision:0,party:null,announcement:null,raid:null});
 const clean=(v,n=80)=>String(v??"").replace(/[\u0000-\u001f\u007f]/g,"").trim().slice(0,n);
 const level=x=>Math.floor(Math.sqrt(Math.max(0,x)/12))+1;
 const reactionRank={idle:0,walk:0,hearts:1,chat:2,wave:2,jump:2,cheer:2,clap:2,spin:2,sit:2,sleep:2,panic:2,gift:3,dance:3,coins:4,peek:5,levelup:6};
 const powerCommands={"!supersaiyan":"supersaiyan","!supersaiya":"supersaiyan","!ssj":"supersaiyan","!kamehameha":"kamehameha","!kameha":"kamehameha","!kamehame":"kamehameha","!kamerhameha":"kamehameha","!rasengan":"rasengan","!rasen":"rasengan","!chidori":"chidori","!raikiri":"chidori","!genkidama":"genkidama","!spiritbomb":"genkidama","!seriouspunch":"seriouspunch","!onepunch":"seriouspunch","!serioustrike":"seriouspunch","!hollowpurple":"hollowpurple","!murasaki":"hollowpurple","!purple":"hollowpurple","!redhawk":"redhawk","!gomugomu":"redhawk","!jetpistol":"redhawk"};
 const allowed=(s,v,k)=>v.roles.includes("host")||s.settings[k].some(r=>r==="all"||v.roles.includes(r));
 const outfits=v=>[...new Set([v.base,...Array.from({length:Math.min(5,Math.floor((v.level||1)/10))},(_,i)=>30+i),...(v.giftOutfits||[])])];
 function setLevel(s,id,n){
  const v=Object.hasOwn(s.viewers,id)?s.viewers[id]:s.archive&&Object.hasOwn(s.archive,id)?s.archive[id]:null;
  if(!v||!Number.isSafeInteger(n)||n<1||n>10000)return false;
  if(v.level!==n||level(v.xp)!==n){v.xp=12*(n-1)**2;v.level=n;}
  v.progressEdited=true;
  if(!outfits(v).includes(v.outfit))v.outfit=v.base;
  if(v.accessory>Math.min(50,n))v.accessory=0;C.normalize(v);
  s.revision++;return true;
 }
 // A gift can be replayed after many likes. Remember it for the full
 // 120 s message window plus the allowed 60 s clock skew.
 const giftWindow=181000;
 function duplicate(v,e,now){
  if(!v||!e.eventId)return false;
  const eid=clean(e.eventId,128);
  return v.eventIds?.includes(eid)||
   (e.type==='gift'&&Array.isArray(v.giftReceipts)&&v.giftReceipts.some(x=>x[0]===eid&&x[1]>now));
 }
 function apply(s,e,now=Date.now()){
  if(!["join","chat","like","gift","gift-preview","follow","share","watch","leave"].includes(e.type))throw Error("Unsupported event");
  const id=clean(e.id||e.username,100);if(!id||["__proto__","constructor","prototype"].includes(id))throw Error("Invalid viewer ID");
  if(s.archive&&Object.hasOwn(s.archive,id)&&!Object.hasOwn(s.viewers,id)){
   s.viewers[id]=s.archive[id];delete s.archive[id];
  }
  if(!Object.hasOwn(s.viewers,id)){let seed=Array.from(id).reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,0);let base=seed%30;s.viewers[id]={id,username:clean(e.username||id,40),name:clean(e.nickname||e.username||id,32),base,gender:base<15?"male":"female",outfit:base,xp:0,level:1,roles:[],giftOutfits:[],last:{},likes:0,lastSeen:now,active:false,hidden:false,action:"idle",actionAt:0,bubble:"",bubbleAt:0};}
  const v=s.viewers[id];
  if(duplicate(v,e,now))return {viewer:v,speech:"",duplicate:true};
  if(e.username)v.username=clean(e.username,40);if(Array.isArray(e.roles))v.roles=e.roles.filter(r=>roles.includes(r)&&r!=="all");if(e.type==="follow"&&!v.roles.includes("follower"))v.roles.push("follower");
  if(e.eventId){
   const eid=clean(e.eventId,128);
   if(e.type==='gift'){
    v.giftReceipts=(v.giftReceipts||[]).filter(x=>x[1]>now);
    v.giftReceipts.push([eid,now+giftWindow]);
   }else{
    v.eventIds??=[];v.eventIds.push(eid);if(v.eventIds.length>128)v.eventIds.shift();
   }
  }
  let xp=0,message=clean(e.message,140),cmdText=message.startsWith("!")?"!"+message.slice(1).trim():message,command=cmdText.toLowerCase().split(/\s+/),speech="",requestedAction="";
  const cooldown=(k,ms)=>{if(now-(v.last[k]??-Infinity)<ms)return false;v.last[k]=now;return true;};
  if(e.type==="leave"){v.active=false;v.departed=true;delete v.giftFx;delete v.powerFx;v.action="idle";v.commandAction=false;v.actionAt=now;v.bubble="";v.bubbleAt=0;v.mood="neutral";if(s.party?.hostId===v.id)s.party=null;s.revision++;return {viewer:v,speech};}
  if(e.type==="chat"&&v.roles.includes("host")){v.departed=false;v.hidden=false;}
  if(v.departed&&e.type!=="join")return {viewer:v,speech,ignored:true};
  if(e.type==="join")v.departed=false;
  const previousAction=v.action,previousAt=v.actionAt,previousMood=v.mood,previousMoodAt=v.moodAt,previousWasCommand=v.commandAction===true;
  v.active=true;v.lastSeen=now;v.action="idle";
  switch(e.type){
   case "join":if(cooldown("join",86400000))xp=10;v.action="walk";P.meet(s,v,now);break;
   case "follow":if(!v.followReward){xp=20;v.followReward=true;}v.action="hearts";break;
   case "chat":{
    if(!message)break;
    if((s.settings.blockedWords||[]).some(w=>w&&message.toLowerCase().includes(String(w).toLowerCase())))break;
    const packs=ML.packConfig(s.settings),anySpritePack=ML.enabledSpriteIds(s.settings).length>0;
    const canUseSprite=id=>ML.valid(id)&&packs[ML.packOf(id)]===true;
    const setClassicBase=num=>{const idx=num-1,prev=v.outfit;v.base=idx;v.gender=idx<15?"male":"female";v.outfit=prev>=30&&outfits(v).includes(prev)?prev:v.base;};
    if(command[0]==="!hero"&&anySpritePack){const hero=ML.resolve(command.slice(1).join(" "));let label="Hero tidak tersedia";if(R.live(s.raid))label="Ganti hero setelah raid selesai";else if(hero==="auto"){delete v.mlHero;label="Hero otomatis";}else if(hero==="classic"||canUseSprite(hero)){v.mlHero=hero;label=hero==="classic"?"Avatar original":ML.entry(hero).name;}if(allowed(s,v,"bubble")){v.bubble=label;v.bubbleAt=now;}}
    else if(command[0]==="!classic"||command[0]==="!standar"||command[0]==="!avatar"){
     const arg=command.slice(1).join(" ").trim();
     let label="";
     if(R.live(s.raid))label="Ganti avatar setelah raid selesai";
     else if(arg==="auto"){delete v.mlHero;label="Avatar otomatis";}
     else if(!arg||arg==="classic"||arg==="standar"){v.mlHero="classic";label="Avatar standar";}
     else if(/^\d+$/.test(arg)&&Number(arg)>=1&&Number(arg)<=30){v.mlHero="classic";setClassicBase(Number(arg));label="Avatar standar #"+Number(arg);}
     else if(anySpritePack){const hero=ML.resolve(arg);if(canUseSprite(hero)){v.mlHero=hero;label=ML.entry(hero).name;}else label="Avatar tidak tersedia";}
     else label="Avatar tidak tersedia";
     if(label&&allowed(s,v,"bubble")){v.bubble=label;v.bubbleAt=now;}
    }
    else if(command[0]==="!cowok"||command[0]==="!cewek"){v.gender=command[0]==="!cowok"?"male":"female";const previous=v.outfit;v.base=v.base%15+(v.gender==="female"?15:0);v.outfit=previous>=30&&outfits(v).includes(previous)?previous:v.base;}
    else if(command[0]==="!changeoutfit"){let list=outfits(v);v.outfit=list[(list.indexOf(v.outfit)+1)%list.length];delete v.style;}
    else if(command[0]==="!outfit"&&/^\d+$/.test(command[1]||"")){const list=outfits(v),index=Number(command[1])-1;const outfit=list[index]??(list.includes(index)?index:undefined);if(outfit!==undefined){v.outfit=outfit;delete v.style;}}
    else if(command[0]==="!style"&&/^\d+$/.test(command[1]||"")){const ok=C.choose(v,Number(command[1]));if(allowed(s,v,"bubble")){v.bubble=ok?(C.current(v)?.name||"Original")+" equipped":"Style terkunci";v.bubbleAt=now;}}
    else if(command[0]==="!wear"){const slot=command[1],raw=command[2]||"",n=raw==="auto"?-1:raw==="off"?0:/^\d+$/.test(raw)?Number(raw):NaN,ok=C.setGear(v,slot,n);if(allowed(s,v,"bubble")){v.bubble=ok?slot+": "+(n===-1?"default":n===0?"off":C.item(slot,n).name):"Aksesori terkunci / tidak valid";v.bubbleAt=now;}}
    else if(command[0]==="!closet"&&allowed(s,v,"bubble")){v.bubble=C.unlocked(v).length+" outfit terbuka | !style ID / !wear slot ID";v.bubbleAt=now;}
    else if(command[0]==="!accessory"){const max=Math.min(50,v.level);if(command[1]==="auto")v.accessory=0;else if(command[1]==="off")v.accessory=-1;else if(/^\d+$/.test(command[1]||"")){const n=Number(command[1]);if(n<=max)v.accessory=n;}else v.accessory=(v.accessory>0?v.accessory%max:0)+1;}
    else if(["!dance","!wave","!jump","!cheer","!clap","!spin","!sit","!sleep","!panic"].includes(command[0]))v.action=requestedAction=command[0].slice(1);
    else if(["!skill","!jutsu","!ult"].includes(command[0])){
     v.action=requestedAction="skill";
     const sid=ML.pickFor(v,s.settings),ent=sid?ML.entry(sid):null;
     if(ent&&allowed(s,v,"bubble")){v.bubble=ent.signatureSkill?(ent.name+": "+ent.signatureSkill+"!"):(ent.name+" Skill!");v.bubbleAt=now;}
     if(R.live(s.raid)&&!v.hidden&&allowed(s,v,"avatar")&&cooldown("skill",6000))R.powerHit(s,v,{action:"rasengan",gold:v.powerFx?.gold===true,eventId:e.eventId},now);
    }
    else if(Object.hasOwn(powerCommands,command[0])){
     const action=powerCommands[command[0]];
     if(s.settings.powerEnabled!==false&&!v.hidden&&allowed(s,v,"avatar")&&now-(v.last.powerAny??-Infinity)>=1800&&cooldown("power:"+action,12000)){
      const old=P.powerVisual(s,v,now);v.last.powerAny=now;
      v.powerFx={action,at:now,gold:action==="supersaiyan"||old?.gold===true};
      if(action!=="supersaiyan"&&R.live(s.raid))R.powerHit(s,v,{action,gold:v.powerFx.gold===true,eventId:e.eventId},now);
     }
    }
    else if(command[0]==="!normal"||command[0]==="!poweroff")delete v.powerFx;
    else if(command[0]==="!hide"){v.hidden=true;delete v.powerFx;}
    else if(command[0]==="!show")v.hidden=false;
    else if(command[0]==="!level"&&allowed(s,v,"bubble")){v.bubble="Lv. "+v.level;v.bubbleAt=now;}
    else if(message.startsWith("!")&&anySpritePack){const hero=ML.resolve(message.slice(1).trim());if(hero==="auto"||hero==="classic"||canUseSprite(hero)){let label=hero==="auto"?"Hero otomatis":hero==="classic"?"Avatar original":ML.entry(hero).name;if(R.live(s.raid))label="Ganti hero setelah raid selesai";else if(hero==="auto")delete v.mlHero;else v.mlHero=hero;if(allowed(s,v,"bubble")){v.bubble=label;v.bubbleAt=now;}}}
    else if(!message.startsWith("!")){
      if(cooldown("chat",20000))xp=5;
      const spoken=message;
      if(allowed(s,v,"bubble")&&!v.hidden){v.bubble=spoken;v.bubbleAt=now;}

      v.action="chat";v.moodAt=now;
      if(v.roles.includes("host")&&s.settings.hostGatherEnabled!==false)s.announcement={hostId:v.id,startedAt:now,endsAt:now+12000};
    }break;}
   case "like":{let n=Math.max(0,Math.min(10000,Math.floor(Number(e.count)||1)));v.likes=Math.min(400,v.likes+n);let units=Math.floor(v.likes/20);if(units>0&&cooldown("like",10000)){xp=Math.min(5,units);v.likes-=xp*20;}v.action="hearts";break;}
   case "gift-preview":P.startGift(s,v,e,now);break;
   case "gift":{P.startGift(s,v,e,now);let coins=Math.max(0,Math.min(100000,Math.floor(Number(e.coins)||0)));let day=new Date(now).toISOString().slice(0,10);if(v.giftDay!==day){v.giftDay=day;v.giftXP=0;}xp=coins>0?Math.max(0,Math.min(50-v.giftXP,Math.max(1,Math.floor(Math.sqrt(coins))))):0;v.giftXP+=xp;v.action=["gift","dance","coins","peek"].includes(e.reaction)?e.reaction:coins>=1000?"peek":coins>=100?"coins":coins>=20?"dance":"gift";if(coins>=(s.settings.giftRewardCoins??100)&&!v.giftOutfits.includes(60))v.giftOutfits.push(60);P.gift(s,v,coins,now);break;}
   case "share":if(cooldown("share",3600000))xp=10;v.action="hearts";break;
   case "watch":if(e.verified===true&&cooldown("watch",300000))xp=5;break;
  }
  let prev=v.level;v.xp+=Math.max(0,xp);v.level=level(v.xp);
  if(Math.floor(v.level/10)>Math.floor(prev/10)&&prev<100){C.advance(v,prev);v.action="levelup";}
  else if(v.level>prev&&v.level<=50&&v.action==="idle"){v.action="levelup";}
  C.normalize(v);
  if(v.level>prev&&v.level<=50)v.accessory=0;
  if(["gift","dance","coins","peek","levelup","wave","jump"].includes(v.action)){v.mood="happy";v.moodAt=now;}else if(v.action==="hearts"){v.mood="love";v.moodAt=now;}
  // Keep deliberate animations visible through incidental events, and let the next command take over.
  const previousRank=reactionRank[previousAction]||0,currentRank=reactionRank[v.action]||0;
  const keep=now>=previousAt&&now-previousAt<4000&&(previousWasCommand
   ? !requestedAction&&e.type!=="gift"&&v.action!=="levelup"
   : previousRank>=3&&previousRank>currentRank);
  if(keep){v.action=previousAction;v.actionAt=previousAt;v.mood=previousMood;v.moodAt=previousMoodAt;}
  else {v.actionAt=now;v.commandAction=!!requestedAction&&v.action===requestedAction;}
  if(e.type==='like')R.hit(s,v,e,now);
  s.revision++;return {viewer:v,speech};
 }
 return {roles,initial,clean,level,allowed,outfits,setLevel,duplicate,apply};
}
const ViewerEngine=createEngine();
if(typeof module!=='undefined')module.exports=ViewerEngine;

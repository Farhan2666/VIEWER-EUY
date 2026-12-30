'use strict';
const ViewerMLHeroes=(()=>{
 const catalog=typeof module!=='undefined'?require('./ml-hero-catalog'):ViewerMLCatalog;
 const animeCatalog=typeof module!=='undefined'?require('./anime-catalog'):(typeof ViewerAnimeCatalog!=='undefined'?ViewerAnimeCatalog:{});
 const ids=Object.freeze(Object.keys(catalog));
 const animeIds=Object.freeze(Object.keys(animeCatalog));
 const entry=id=>typeof id==='string'?(Object.hasOwn(catalog,id)?catalog[id]:Object.hasOwn(animeCatalog,id)?animeCatalog[id]:null):null;
 const valid=id=>!!entry(id);
 const additions=Object.freeze(ids.filter(id=>catalog[id].batch==='local2'));
 const aliases=new Map();
 const normalize=name=>String(name??'').toLowerCase().replace(/&/g,'and').replace(/[\s'’_.\-!?,]+/gu,'');
 for(const id of ids){
  for(const label of [id,catalog[id].name,catalog[id].design].filter(Boolean)){
   const key=normalize(label);
   if(aliases.has(key)&&aliases.get(key)!==id)throw Error('Ambiguous hero name '+label);
   aliases.set(key,id);
  }
 }
 for(const id of animeIds){
  const item=animeCatalog[id];
  for(const label of [id,item.name,...(item.aliases||[])].filter(Boolean)){
   const key=normalize(label);
   if(!aliases.has(key))aliases.set(key,id);
  }
 }
 for(const [alias,target] of [['popol','popol-and-kupa'],['popolkupa','popol-and-kupa'],['yss','yi-sun-shin'],['yisun','yi-sun-shin'],['gatot','gatotkaca'],['lapu','lapu-lapu']]){
  if(valid(target)&&!aliases.has(alias))aliases.set(alias,target);
 }
 function resolve(value){
  const key=String(value??'').trim().toLowerCase();
  return key==='classic'||key==='auto'?key:aliases.get(normalize(key))||null;
 }
 const packMembers=packId=>animeIds.filter(id=>animeCatalog[id].pack===packId);
 const makeAnimePack=(id,label)=>{const list=packMembers(id);return Object.freeze({id,label,count:list.length,ready:list.length>0,command:list.length?list.slice(0,3).map(x=>'!'+x).join(', '):'Siap diisi aset sprite'});};
 const packs=Object.freeze([
  Object.freeze({id:'classic',label:'Avatar Standar (30 karakter)',count:30,ready:true,command:'!standar / !classic / !avatar 1-30'}),
  Object.freeze({id:'ml',label:'Hero Pixel ML',count:ids.length,ready:true,command:'!nana, !ling, !hero <nama>'}),
  makeAnimePack('naruto','Anime: Naruto'),
  makeAnimePack('onepiece','Anime: One Piece'),
  makeAnimePack('jjk','Anime: Jujutsu Kaisen'),
  makeAnimePack('kny','Anime: Kimetsu no Yaiba'),
  makeAnimePack('aot','Anime: Attack on Titan'),
  makeAnimePack('opm','Anime: One Punch Man'),
  makeAnimePack('dragonball','Anime: Dragon Ball')
 ]);
 const packKeys=Object.freeze(packs.map(p=>p.id));
 function packConfig(settings={}){
  const raw=settings?.avatarPacks&&typeof settings.avatarPacks==='object'&&!Array.isArray(settings.avatarPacks)?settings.avatarPacks:null;
  const ml=typeof raw?.ml==='boolean'?raw.ml:settings?.mlHeroMode===true;
  const out={classic:typeof raw?.classic==='boolean'?raw.classic:!ml,ml};
  let anyActive=ml;
  for(const p of packs)if(p.id!=='classic'&&p.id!=='ml'){const on=raw?.[p.id]===true;out[p.id]=on;if(on&&p.ready)anyActive=true;}
  if(!out.classic&&!anyActive)out.classic=true;
  return out;
 }
 const packOf=id=>Object.hasOwn(catalog,id)?'ml':Object.hasOwn(animeCatalog,id)?animeCatalog[id].pack:null;
 function enabledSpriteIds(settings){
  const cfg=packConfig(settings),list=[];
  if(cfg.ml)list.push(...ids);
  for(const id of animeIds)if(cfg[animeCatalog[id].pack])list.push(id);
  return list;
 }
 function hashId(v){
  const key=typeof v?.id==='string'&&v.id?v.id:String(Number.isInteger(v?.base)?v.base:0);
  let n=2166136261;
  for(let i=0;i<key.length;i++)n=Math.imul(n^key.charCodeAt(i),16777619);
  return n>>>0;
 }
 // Viewer IDs survive local storage and room projection. The outfit number only has 30 values.
 function pick(v){
  if(v?.mlHero==='classic')return null;
  if(valid(v?.mlHero))return v.mlHero;
  if(typeof v?.id==='string'&&v.id){
   return ids[hashId(v)%ids.length];
  }
  const base=Number.isInteger(v?.base)?v.base:0;
  return ids[(base%ids.length+ids.length)%ids.length];
 }
 // Respects checked avatar packs so Standard avatars, ML heroes, and Anime packs can mix seamlessly.
 function pickFor(v,settings){
  const cfg=packConfig(settings),pool=enabledSpriteIds(settings);
  if(!pool.length)return null;
  if(v?.mlHero==='classic')return null;
  if(valid(v?.mlHero)&&cfg[packOf(v.mlHero)])return v.mlHero;
  const h=hashId(v);
  if(cfg.classic){
   // Distribute evenly between active packs (classic + each enabled sprite pack)
   const activePacks=['classic'];
   if(cfg.ml)activePacks.push('ml');
   for(const p of packs)if(p.id!=='classic'&&p.id!=='ml'&&cfg[p.id]&&p.ready)activePacks.push(p.id);
   const chosenPack=activePacks[h%activePacks.length];
   if(chosenPack==='classic')return null;
   const members=chosenPack==='ml'?ids:packMembers(chosenPack);
   return members.length?members[(h>>>4)%members.length]:null;
  }
  return pool[h%pool.length];
 }
 const role=(v,settings)=>{const id=settings?pickFor(v,settings):pick(v);return id?entry(id)?.role||null:null;};
 const groups=[];
 for(const [label,list] of [['Baru',additions],['Awal',ids.filter(id=>!additions.includes(id))]]){
  for(let i=0;i<list.length;i+=14){
   const members=list.slice(i,i+14);
   groups.push({members,label:label+' · '+catalog[members[0]].name+' – '+catalog[members.at(-1)].name+' ('+members.length+')'});
  }
 }
 for(const pk of packs){
  if(pk.id==='classic'||pk.id==='ml'||!pk.ready)continue;
  const list=packMembers(pk.id);
  for(let i=0;i<list.length;i+=15){
   const members=list.slice(i,i+15);
   groups.push({members,label:pk.label+' · '+entry(members[0]).name+' – '+entry(members.at(-1)).name+' ('+members.length+')'});
  }
 }
 const groupFor=id=>Math.max(0,groups.findIndex(g=>g.members.includes(id)));
 const previewURL=id=>'/?overlay=1&test=1&local=1&raidPreview=fight&ml=1&mlGroup='+groupFor(id);
 const dirMap={front:'S','front-right':'SE',right:'E','back-right':'NE',back:'N','back-left':'NW',left:'W','front-left':'SW'};
 const cache=new Map(),loading=new Map(),failed=new Set(),lastPose=new WeakMap();
 const compact=typeof navigator!=="undefined"&&(/Android|iPhone|iPad/.test(navigator.userAgent)||navigator.deviceMemory<=4);
 const LIMIT=(compact?48:128)*1024*1024,rows=typeof document!=='undefined'&&typeof document.createElement==='function';
 let bytes=0,portraits=null;
 const animePortraits=new Map();
 // A single sheet covers the first pose of every character while bigger pages decode.
 function warmupPack(packId){
  if(!rows||typeof Image==='undefined'||animePortraits.has(packId))return;
  const url='assets/anime-packs/'+packId+'/portraits.png';
  if(failed.has(url))return;
  const im=new Image(),slot={im,ready:false};
  animePortraits.set(packId,slot);
  im.onload=()=>{
   if(im.naturalWidth>=80&&im.naturalHeight>=80){
    slot.ready=true;bytes+=im.naturalWidth*im.naturalHeight*4;trim(0);
   }
  };
  im.onerror=()=>failed.add(url);
  im.src=url;
 }
 function warmup(settings){
  if(!rows||typeof Image==='undefined')return;
  const selected=settings?packConfig(settings):null;
  if(!portraits&&(!selected||selected.ml)){
   const im=new Image();portraits={im,ready:false};
   im.onload=()=>{
    if(im.naturalWidth===1440&&im.naturalHeight===Math.ceil(ids.length/9)*160){
     portraits.ready=true;bytes+=im.naturalWidth*im.naturalHeight*4;
     trim(0);
    }
   };
   im.onerror=()=>failed.add('assets/ml-heroes/portraits.png');
   im.src='assets/ml-heroes/portraits.png';
  }
  for(const pk of packs)if(pk.id!=='classic'&&pk.id!=='ml'&&pk.ready&&(!selected||selected[pk.id]))warmupPack(pk.id);
 }
 function thumbnail(ctx,id){
  const i=ids.indexOf(id);
  if(i>=0&&!portraits)warmup({mlHeroMode:true});
  if(i<0&&animeCatalog[id])warmupPack(animeCatalog[id].pack);
  if(i>=0){
   if(!portraits?.ready)return false;
   const h=catalog[id],a=h.clips.idle,z=h.bodyScale;
   ctx.save();ctx.imageSmoothingEnabled=false;
   ctx.drawImage(portraits.im,(i%9)*160,Math.floor(i/9)*160,a.w,a.h,-a.px*z,-a.py*z,a.w*z,a.h*z);
   ctx.restore();return true;
  }
  const h=animeCatalog[id];
  if(!h)return false;
  const slot=animePortraits.get(h.pack),members=packMembers(h.pack),ai=members.indexOf(id);
  if(ai<0||!slot?.ready)return false;
  const z=h.bodyScale,tw=80,th=80,cols=Math.max(1,Math.floor(slot.im.naturalWidth/tw));
  ctx.save();ctx.imageSmoothingEnabled=!!h.smooth;if(h.smooth)ctx.imageSmoothingQuality='high';
  ctx.drawImage(slot.im,(ai%cols)*tw,Math.floor(ai/cols)*th,tw,th,-40*z,-74*z,tw*z,th*z);
  ctx.restore();return true;
 }
 function trim(size){
  while(bytes+size>LIMIT&&cache.size){
   const first=cache.keys().next().value;
   bytes-=cache.get(first).size;cache.delete(first);
  }
 }
 function retain(key,im,size){
  trim(size);
  cache.set(key,{im,size});bytes+=size;
 }
 // Keep just the requested direction strips. Multiple requests share one PNG decode.
 function sheet(page,row,load=true){
  if(typeof Image==='undefined'||failed.has(page.url))return null;
  const key=rows?page.url+'#'+row:page.url;
  const found=cache.get(key);
  if(found){cache.delete(key);cache.set(key,found);return found.im;}
  if(!load)return null;
  const pending=loading.get(page.url);
  if(pending){pending.wanted.add(row);return null;}
  if(loading.size>=(compact?2:4))return null;
  const im=new Image(),wanted=new Set([row]);
  loading.set(page.url,{im,wanted});
  im.onload=()=>{
   loading.delete(page.url);
   if(im.naturalWidth!==page.width||im.naturalHeight!==page.height){failed.add(page.url);return;}
   if(!rows){retain(page.url,im,page.width*page.height*4);return;}
   const h=page.height/8;
   for(const r of wanted){
    const strip=document.createElement('canvas');strip.width=page.width;strip.height=h;
    const g=strip.getContext('2d');g.imageSmoothingEnabled=false;
    g.drawImage(im,0,r*h,page.width,h,0,0,page.width,h);
    retain(page.url+'#'+r,strip,page.width*h*4);
   }
  };
  im.onerror=()=>{loading.delete(page.url);failed.add(page.url);};
  im.src=page.url;return null;
 }
 function frame(id,clip,dir,phase){
  const h=entry(id),a=h&&h.clips[clip];if(!a?.pages)return null;
  const n=Number.isFinite(phase)?phase:0;
  const progress=a.loop?n-Math.floor(n):Math.max(0,Math.min(.999999,n));
  const i=Math.min(a.frames-1,Math.floor(progress*a.frames));
  const page=a.pages.find(p=>i>=p.start&&i<p.start+p.columns);
  const row=a.directions.indexOf(dirMap[dir]||dir);
  return page&&row>=0?{a,page,i,row,sx:(i-page.start)*a.w,sy:row*a.h}:null;
 }
 function drawClip(ctx,id,clip,dir,phase,scale=1,load=true){
  const f=frame(id,clip,dir,phase);if(!f)return false;
  const {a,page,row,i}=f,im=sheet(page,row,load);if(!im)return false;
  const h=entry(id),z=h.bodyScale*scale;
  ctx.save();ctx.imageSmoothingEnabled=!!h.smooth;if(h.smooth)ctx.imageSmoothingQuality='high';
  ctx.drawImage(im,f.sx,rows?0:f.sy,a.w,a.h,-a.px*z,-a.py*z,a.w*z,a.h*z);
  ctx.restore();
  if(load&&a.pages.length>1&&loading.size<2&&i>=page.start+page.columns-3){
   const next=a.pages.find(p=>p.start===page.start+page.columns)||(a.loop?a.pages[0]:null);
   if(next)sheet(next,row);
  }
  return true;
 }
 function plan(v,action,phase,time,attackCount=0,settings=null){
  const id=settings?pickFor(v,settings):pick(v),h=entry(id);if(!h)return null;
  let clip=Object.hasOwn(h.map,action)?h.map[action]:action==='skill'?(h.map.combo||h.map.jump_attack||h.map.attack||'idle'):'idle';
  if((action==='attack'||action==='bow'||action==='cast')&&attackCount>0){
   if(attackCount%3===0&&h.map.combo)clip=h.map.combo;
   else if(attackCount%3===2&&h.batch==='local2'&&h.map.jump_attack)clip=h.map.jump_attack;
  }
  const a=h.clips[clip];
  if(a.loop&&action!=='walk'&&action!=='run')phase=time*a.fps/a.frames;
  return {id,clip,phase,release:a.events.find(e=>/projectile|release/i.test(e.event))?.frame/a.frames,combinedVfx:a.combinedVfx};
 }
 function draw(ctx,v,action,dir,phase,time,attackCount,settings=null){
  const p=plan(v,action,phase,time,attackCount,settings);if(!p)return null;
  if(drawClip(ctx,p.id,p.clip,dir,p.phase)){lastPose.set(v,{...p,dir});return p;}
  // Hold one already loaded pose while switching sheets. Never draw the previous hero.
  const old=lastPose.get(v);
  if(old?.id===p.id&&drawClip(ctx,old.id,old.clip,old.dir,old.phase,1,false))return old;
  const a=entry(p.id).clips.idle;
  const ready=drawClip(ctx,p.id,'idle',dir,time*a.fps/a.frames,1,false)||thumbnail(ctx,p.id);
  return ready?{...p,clip:'idle',combinedVfx:false,release:NaN}:null;
 }
 return {catalog,animeCatalog,ids,animeIds,additions,entry,packOf,packs,packKeys,packConfig,enabledSpriteIds,resolve,warmup,groups,groupFor,previewURL,valid,pick,pickFor,role,frame,plan,draw,drawClip,
         cacheStats:()=>({bytes,inflight:loading.size,pages:cache.size,failed:failed.size})};
})();
if(typeof module!=='undefined')module.exports=ViewerMLHeroes;

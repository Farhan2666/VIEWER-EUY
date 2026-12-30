'use strict';
(async function start(){
 const account=await ViewerAccount.ready;if(account.mode==="gate")return;
 const query=new URLSearchParams(location.search);
 const accountMode=account.mode==="account",localMode=location.hostname==="127.0.0.1"&&query.get("local")==="1";if(account.mode==="demo")document.querySelector("main").hidden=false;
 const R=ViewerRaid,SF=ViewerSpriteFrames,RV=ViewerRaidVisual,C=ViewerCosmetics,ML=ViewerMLHeroes;
 const E=ViewerEngine,M=ViewerMotion,G=ViewerGiftChoreo,F=ViewerFaces,W=ViewerWardrobe,P=ViewerParty,L=ViewerLive,V=ViewerEnvironment,LW=ViewerWorld,$=id=>document.getElementById(id);let key="viewer-euy:demo:v2";
 let visitPreview=null;
 const overlay=query.get("overlay")==="1",accountOverlay=overlay&&query.get("account")==="1",testRequested=query.get("test")==="1";if(accountMode)key="viewer-euy:account:"+account.user.id;
 const studioOverlay=localMode&&!testRequested&&location.hash==="#tiktok.studio";
 const localDashboard=localMode&&!overlay;
 const sessionId=localDashboard?crypto.randomUUID():'';
 let localRow=null,localWriter=null,heartbeat=null,lostControl=false;
 if(localDashboard){
  try{localRow=await localRequest('/local/session',{op:'claim'});}
  catch(e){
   const main=document.querySelector('main');main.hidden=true;
   const monitor=$('monitor');monitor.hidden=false;
   const locked=e.status===423;
   $('monitorInfo').textContent=locked?'Dashboard lain sedang aktif. Kamu bisa memantau overlay tanpa mengubah siaran.':'Server lokal belum merespons. Jalankan server lalu coba lagi.';
   $('retryControl').onclick=()=>location.reload();
   if(locked){
    $('monitorPreview').src='/?overlay=1&local=1#tiktok.studio';
    $('monitorPreview').hidden=false;$('takeControl').hidden=false;
    localRow=await new Promise(resolve=>{
     $('takeControl').onclick=async()=>{
      if(!confirm('Pindahkan kendali ke tab ini? Koneksi Viewer Euy di tab sebelumnya akan dihentikan. Perubahan yang belum disimpan di sana bisa hilang.'))return;
      $('takeControl').disabled=true;
      try{resolve(await localRequest('/local/session',{op:'takeover'}));}
      catch(err){$('monitorInfo').textContent=err.message;$('takeControl').disabled=false;}
     };
    });
    $('monitorPreview').removeAttribute('src');monitor.hidden=true;main.hidden=false;
   }else return;
  }
 }
 const musicUI=localMode&&!testRequested?ViewerMusicUI.start({overlay,sessionId}):null,MV=ViewerMusicVisual;let clubEnergy=0,danceClock=null;
 const hash=new URLSearchParams(location.hash.slice(1)),directHost=overlay?L.creator(hash.get("live")):"",directJWT=directHost?hash.get("jwt")||"":"",remoteToken=overlay&&!directHost?hash.get("key")||(studioOverlay?"local":""):"";
 const overlayTest=overlay&&testRequested&&!directHost&&!remoteToken;
 const raidPreview=overlayTest&&query.has('raidPreview'),raidNoHits=raidPreview&&query.get('raidPreview')==='idle';
 const dancePreview=overlayTest&&query.has('dancePreview'),previewMode=dancePreview?Math.max(-1,Math.min(9,Number.parseInt(query.get('dancePreview'),10)||0)):-1,previewGift=dancePreview&&query.get('gift')==='1',previewCount=dancePreview&&[10,30,50,100].includes(Number(query.get('count')))?Number(query.get('count')):10;
 if(localMode)key="viewer-euy:local:v1";if(directHost)key="viewer-euy:live:"+directHost;if(overlayTest)key="viewer-euy:isolated-test";
 let state;function load(){try{let v=JSON.parse(localStorage.getItem(key));return v&&v.viewers&&v.settings?v:E.initial()}catch{return E.initial()}}
 const baseline=localRow?.state?structuredClone(localRow.state):null;
 state=accountMode?(account.row.state||E.initial()):remoteToken||overlayTest?E.initial():localRow?.state||load();if(directHost){try{state.settings={...state.settings,...L.settings(JSON.parse(hash.get("settings")||"{}"))}}catch{}for(const v of Object.values(state.viewers))v.active=false;state.party=null;}state.settings.showNickname??=false;state.settings.showUsername??=true;state.settings.ttsEnabled=false;state.settings.blockedWords??=[];state.settings.giftRewardCoins??=100;state.settings.spacing??=6;state.settings.maxRows??=3;state.settings.expressions??=true;state.settings.avatarSpacing=M.spaceValue(state.settings.avatarSpacing);state.settings={...state.settings,...P.config(state.settings)};
 if(localDashboard){
  // A pending local draft is recoverable even after an interrupted shutdown.
  try{
   const pending=JSON.parse(localStorage.getItem(key+':pending'));
   const cached=load();
   if(pending&&pending.revision===cached.revision&&cached.revision>(localRow.state?.revision||0)&&
      pending.base<=localRow.version&&confirm('Ada progres yang belum tersimpan di disk. Pulihkan perubahan dari browser ini?'))state=cached;
  }catch{}
  state=L.localSnapshot(state);state.raid=null;
 }
 const channel=!localMode&&!accountMode&&!remoteToken&&!directHost&&!overlayTest&&typeof BroadcastChannel==="function"?new BroadcastChannel(key):null;let cloud={key:localMode&&!overlay&&localRow?"local":accountMode?"account-session":"",version:localMode?localRow?.version||0:accountMode?account.row.version:0,busy:false,pending:false,timer:null,failures:0};
 const canvas=overlay?$("world"):$("preview");const drawEnvironment=V.renderer(()=>document.createElement("canvas")),drawLiving=LW.createRenderer(()=>document.createElement("canvas"));let serverStopped=false,serverStopping=false;let ctx=canvas.getContext("2d"),galleryDirty=true;let atlas=new Image(),atlasReady=false,atlasSource="",tiles=new Map();const nativeFaces=new Image();let nativeReady=false;nativeFaces.onload=()=>{nativeReady=nativeFaces.naturalWidth===360&&nativeFaces.naturalHeight===24;tiles.clear();galleryDirty=true;};nativeFaces.src=VIEWER_FACE_ATLAS;
 const positions=new Map(),messages=new Map(),seenMessages=new Map();let last=performance.now(),liveConnection=null,liveHost="",liveFlush=null,liveAccepted=0,liveStatusText="",testAt=0,testStep=-1;
 if(overlay)document.body.classList.add("overlay");
 function syncAtlas(){const src=state.atlas||VIEWER_ATLAS;if(src===atlasSource)return;atlasSource=src;atlasReady=false;atlas=new Image();atlas.onload=()=>{atlasReady=(atlas.naturalWidth===360&&atlas.naturalHeight===88)||(atlas.naturalWidth===180&&atlas.naturalHeight===44);tiles.clear();galleryDirty=true;};atlas.onerror=()=>{atlasReady=false};atlas.src=src;}
 function status(s){if(!overlay)$("status").textContent=s;}
 function saveDraft(){
  const draft=ViewerSync.compact(L.localSnapshot(state));
  localStorage.setItem(key,JSON.stringify(draft));
  localStorage.setItem(key+':pending',JSON.stringify({base:localWriter.version,revision:draft.revision}));
 }
 function publish(speech="",viewer=null,liveUpdate=false){
  if(lostControl||serverStopped)return false;
  state.revision=(state.revision||0)+1;
  if(localDashboard)L.balance(state);
  let ok=true;
  try{
   if(localDashboard){
    // The disk store is authoritative. Avoid serializing the entire archive
    // for every burst of likes. Capture a recovery copy on edits or failures.
    if(!liveUpdate)saveDraft();
   }else localStorage.setItem(key,JSON.stringify(state));
  }catch{ok=false;status(localDashboard?'Cache browser penuh. Periksa status simpan ke disk.':'Penyimpanan browser gagal.');}
  channel?.postMessage({state,speech,viewer,nonce:crypto.randomUUID()});
  syncAtlas();
  if(!overlay){queueCloud();if(liveUpdate)scheduleTable();else renderTable();}
  return ok;
 }
 function receive(data){if(liveConnection||cloud.key)return;if(data.state&&data.state.revision>=(state.revision||0)){state=data.state;syncAtlas();if(!overlay){renderTable();renderSettings();}}state.settings.ttsEnabled=false;}
 channel?.addEventListener("message",e=>receive(e.data));window.addEventListener("storage",e=>{if(!localMode&&!accountMode&&e.key===key&&!remoteToken&&!directHost&&!overlayTest&&!liveConnection&&!cloud.key){state=load();syncAtlas();if(!overlay){renderTable();renderSettings();}}});

 function liveStatus(info){
  const descriptions={connecting:"Menghubungkan…","socket-open":"Socket terbuka; menunggu event LIVE asli.",receiving:"Event LIVE diterima",retry:"Koneksi terputus/offline; mencoba lagi",closed:"Koneksi dihentikan",stopped:"Terputus","socket-error":"Gangguan jaringan",error:"Gagal membuka koneksi"};
  const description=info.reason==="open-timeout"?"Waktu tunggu membuka socket habis; mencoba lagi":descriptions[info.status]||info.status;
  liveStatusText=description+(info.code?" • kode "+info.code:"")+" • "+liveAccepted+" event diterapkan";
  if(info.status==="closed"&&info.code===4005){for(const v of Object.values(state.viewers))if(v.id.startsWith("live:"+liveHost+":"))v.active=false;state.party=null;publish();}
  if(!overlay)$("liveStatus").textContent=liveStatusText;
  else if(directHost){const el=$("liveOverlayStatus");el.textContent=liveStatusText;el.hidden=info.status==="receiving";}
 }
 function flushLive(){if(liveFlush!=null){clearTimeout(liveFlush);liveFlush=null;}publish("",null,true);}
 function startLive(host,jwt){
  if(!L.validCreator(host)||jwt.length<20||jwt.length>4096){const el=$(overlay?"liveOverlayStatus":"liveStatus");el.textContent="Username atau JWT tidak valid. Buat ulang link LIVE.";el.hidden=false;return;}
  if(liveConnection)liveConnection.stop();if(liveFlush!=null){clearTimeout(liveFlush);liveFlush=null;}
  liveHost=L.creator(host);liveAccepted=0;
  // Keep historical progress, but never display simulated viewers during a live session.
  for(const v of Object.values(state.viewers))v.active=false;
  state.party=null;state.raid=null;publish();
  try{liveConnection=L.connect({host:liveHost,jwt,onStatus:liveStatus,onEvents:events=>{const n=L.apply(E,state,events);liveAccepted+=n;if(n&&liveFlush==null)liveFlush=setTimeout(flushLive,180);}});}catch{liveStatus({status:"error"});}
 }
 async function localRequest(path,body){
  const r=await fetch(path,{
   method:body===undefined?'GET':'POST',
   headers:{'Content-Type':'application/json','X-Viewer-Local':'1','X-Viewer-Session':sessionId},
   body:body===undefined?undefined:typeof body==='string'?body:JSON.stringify(body),
   cache:'no-store',signal:AbortSignal.timeout(10000)
  });
  const d=await r.json();
  if(!r.ok)throw Object.assign(Error(d.error||'Bridge lokal tidak merespons'),{status:r.status});
  return d;
 }
 function relinquish(){
  if(lostControl)return;
  lostControl=true;clearInterval(heartbeat);localWriter?.close();cloud.key='';
  liveConnection?.stop();liveConnection=null;musicUI?.stop();
  document.querySelector('main').hidden=true;
  $('monitor').hidden=false;$('takeControl').hidden=true;
  $('monitorInfo').textContent='Kendali sesi telah berubah. Muat ulang untuk melihat status terbaru.';
  $('retryControl').onclick=()=>location.reload();
 }
 if(localDashboard){
  localWriter=ViewerSync.writer({
   initial:{version:localRow.version,state:baseline},read:()=>state,
   post:body=>localRequest('/local/room',body),
   onSaved(version,clean){
    cloud.version=version;
    if(clean){
     try{localStorage.removeItem(key+':pending');}catch{}
     cloudStatus('Overlay lokal tersinkron • v'+version);
    }
   },
   onError(err){
    if(err.status===423||err.status===409){relinquish();return;}
    try{saveDraft();}catch{}
    cloudStatus('Progres belum tersimpan. '+err.message+' Mencoba lagi tanpa memutus LIVE.');
   }
  });
  heartbeat=setInterval(()=>{
   if(!serverStopping&&!serverStopped)localRequest('/local/session',{op:'renew'}).catch(e=>{if(e.status===423)relinquish();});
  },20000);
  window.addEventListener('pagehide',()=>{
   if(lostControl||serverStopped)return;
   if(localWriter.pending){try{saveDraft();}catch{}}
   clearInterval(heartbeat);localWriter.close();lostControl=true;
   fetch('/local/session',{method:'POST',keepalive:true,
    headers:{'Content-Type':'application/json','X-Viewer-Local':'1','X-Viewer-Session':sessionId},
    body:JSON.stringify({op:'release'})}).catch(()=>{});
  });
  window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
 }
 function startLocal(host){
  if(!L.validCreator(host)||liveConnection||!cloud.key)return;liveHost=L.creator(host);liveAccepted=0;for(const v of Object.values(state.viewers))v.active=false;state.party=null;state.announcement=null;state.raid=null;publish();
  let generation=null,cursor=0,stopped=false,timer=null,lastPrune=0,missed=0,failures=0;
  const finish=(msg)=>{if(stopped)return;stopLive();$("liveStatus").textContent=msg;};
  const poll=async()=>{try{const d=await localRequest("/local/events?generation="+generation+"&after="+cursor);if(stopped)return;if(d.generation!==generation||d.status==="replaced")return finish("Sesi berubah. Hubungkan kembali.");failures=0;missed+=d.dropped||0;const now=Date.now();let dirty=false;if(d.events.length){const revision=state.revision;liveAccepted+=L.apply(E,state,d.events.map(item=>item.event),now,true);cursor=d.events.at(-1).seq;if(state.revision!==revision)dirty=true;}if(now-lastPrune>=5000){lastPrune=now;const timeout=state.settings.avatarTimeout||60000,revision=state.revision;if(!d.events.length)L.apply(E,state,[],now,true);let expired=false;for(const v of Object.values(state.viewers))if(v.active&&!R.participantVisible(state,v,now)&&now-v.lastSeen>=timeout){v.active=false;expired=true;}if(expired||state.revision!==revision)dirty=true;}if(dirty)publish("",null,true);const label=(d.status==="connected"?"TikTok LIVE terhubung":d.status==="connecting"?"Menghubungkan TikTok LIVE…":d.detail||d.status)+" • "+liveAccepted+" event"+(d.gifts?" • Gift: "+d.gifts.raw+" masuk / "+d.gifts.final+" final / "+d.gifts.preview+" preview / "+d.gifts.ignored+" diabaikan":"");const display=label+(missed?' • '+missed+' event terlewat':'');
   if($('liveStatus').textContent!==display)$('liveStatus').textContent=display;
   if(d.more){timer=setTimeout(poll,0);return;}if(["error","ended","disconnected","idle"].includes(d.status))return finish(d.detail||"Koneksi LIVE berakhir.");timer=setTimeout(poll,250);
  }catch(err){
   if(stopped)return;
   if(err.status===423)return relinquish();
   if(++failures>5)return finish('Bridge lokal terputus. Pastikan server berjalan.');
   $('liveStatus').textContent='Menyambung kembali ke server lokal…';
   timer=setTimeout(poll,Math.min(4000,250*2**failures));
  }};
  liveConnection={stop(){stopped=true;clearTimeout(timer);if(generation!==null)localRequest("/local/disconnect",{generation}).catch(()=>{});}};
  $("liveStatus").textContent="Menghubungkan TikTok LIVE…";localRequest("/local/connect",{username:liveHost}).then(d=>{generation=d.generation;if(stopped){localRequest("/local/disconnect",{generation}).catch(()=>{});return;}poll();}).catch(()=>finish("Gagal memulai bridge lokal."));
 }
 function stopLive(){if(liveConnection){liveConnection.stop();liveConnection=null;}for(const v of Object.values(state.viewers))if(v.id.startsWith("live:"))v.active=false;state.party=null;state.announcement=null;state.raid=null;if(localMode&&!overlay)state=L.localSnapshot(state);flushLive();liveHost="";}
 function cloudStatus(s){if(!overlay)$(localMode?"status":accountMode?"accountSyncStatus":"cloudStatus").textContent=s;}
 let localOverlayCursor="";
 async function requestCloud(token,method="GET",data,path="/api/room"){if(localMode){const r=await fetch("/local/room"+(overlay&&method==="GET"&&localOverlayCursor?"?since="+encodeURIComponent(localOverlayCursor):""),{method,headers:{"Content-Type":"application/json","X-Viewer-Local":"1"},body:data===undefined?undefined:JSON.stringify(data),cache:"no-store",signal:AbortSignal.timeout(5000)});const j=await r.json();if(!r.ok){const e=Error(j.error||"Bridge lokal gagal");e.status=r.status;throw e;}return j;}if(accountMode)return ViewerAccount.request("room",method,data);if(accountOverlay)return ViewerAccount.request("overlay","GET",undefined,token);const r=await fetch(path,{method,headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},body:data?JSON.stringify(data):undefined,cache:"no-store",signal:AbortSignal.timeout(12000)});const j=await r.json();if(!r.ok){const e=Error(j.error||"Cloud error");e.status=r.status;throw e;}return j;}
 function queueCloud(){if(localDashboard){localWriter.dirty();return;}if(!cloud.key)return;cloud.pending=true;if(cloud.timer==null)cloud.timer=setTimeout(()=>{cloud.timer=null;flushCloud();},accountMode?1000:350);}
 async function flushCloud(){if(!cloud.key||cloud.busy||!cloud.pending)return;cloud.pending=false;cloud.busy=true;const token=cloud.key;let retry=0;try{let r=await requestCloud(token,"POST",{version:cloud.version,state:ViewerSync.compact(state)});if(token!==cloud.key)return;cloud.version=r.version;cloud.failures=0;cloudStatus((localMode?"Overlay lokal tersinkron":"Supabase tersinkron")+" • v"+cloud.version);}catch(e){if(token!==cloud.key)return;cloud.pending=true;if([400,413].includes(e.status)){cloudStatus("Penyimpanan ditolak. Progres tetap lokal, LIVE tetap berjalan. "+e.message);retry=15000;}else if([401,403,409].includes(e.status)){cloudStatus("Sinkronisasi dihentikan: "+e.message+". Data lokal tetap ada. Jangan hubungkan ulang sebelum memeriksa data lokal.");cloud.key="";if(accountMode)stopLive();}else{cloud.failures++;retry=Math.min(30000,1000*2**Math.min(5,cloud.failures));cloudStatus("Gangguan cloud; mencoba lagi. Data lokal tetap ada.");}}finally{cloud.busy=false;if(cloud.pending&&cloud.key){clearTimeout(cloud.timer);cloud.timer=setTimeout(()=>{cloud.timer=null;flushCloud()},retry||(accountMode?1000:350));}}}
 let overlayFailures=0,overlayLastOk=Date.now();async function pollOverlay(){try{const r=await requestCloud(remoteToken);if(!r.unchanged){state=r.state||E.initial();syncAtlas();}if(localMode&&typeof r.cursor==="string")localOverlayCursor=r.cursor;overlayFailures=0;overlayLastOk=Date.now();}catch(e){overlayFailures++;if((accountOverlay||localMode)&&([401,403,404].includes(e.status)||Date.now()-overlayLastOk>(localMode?5000:30000))){localOverlayCursor="";state=E.initial();if(localMode)state.settings.environmentMode="off";syncAtlas();}}finally{setTimeout(pollOverlay,overlayFailures?Math.min(30000,3000*2**Math.min(4,overlayFailures)):localMode?300:3000);}}
 async function connectCloud(){if(cloud.busy)return;const token=$("adminKey").value.trim();if(token.length<32){cloudStatus("Masukkan admin key minimal 32 karakter.");return;}try{cloud.busy=true;const r=await requestCloud(token);cloud.key=token;cloud.version=r.version;cloud.failures=0;cloud.pending=false;if(r.state){state=r.state;state.settings.ttsEnabled=false;localStorage.setItem(key,JSON.stringify(state));syncAtlas();renderSettings();renderTable();cloudStatus("Data cloud dimuat • v"+cloud.version);}else{cloudStatus("Supabase terhubung; tekan Sinkronkan untuk menyimpan data lokal pertama kali.");}$("adminKey").value="";}catch(e){cloud.key="";cloudStatus("Gagal: "+e.message);}finally{cloud.busy=false;}}
 let visibleState,visibleRevision,visibleParty,visibleUntil=0,activeViewers=[],gatherLayout=null,gatherKey="";
 function current(party,now){
  const partyKey=(party?party.hostId+"|"+party.participants.join("|"):"")+'|'+(R.visible(state.raid,now)?.id||'')+'|'+(state.raid?.status||'');
  if(visibleState===state&&visibleRevision===state.revision&&visibleParty===partyKey&&now<visibleUntil)return activeViewers;
  const participants=new Set(party?.participants),host=party?.hostId;
  activeViewers=Object.values(state.viewers).filter(v=>P.eligible(state,v,now)||R.participantVisible(state,v,now)).sort((a,b)=>Number(b.id===state.raid?.winner?.id)-Number(a.id===state.raid?.winner?.id)||Number(R.participantVisible(state,b,now))-Number(R.participantVisible(state,a,now))||Number(b.roles.includes("host"))-Number(a.roles.includes("host"))||Number(b.id===host)-Number(a.id===host)||Number(!!P.giftVisual(b,now))-Number(!!P.giftVisual(a,now))||Number(!!P.powerVisual(state,b,now))-Number(!!P.powerVisual(state,a,now))||Number(participants.has(b.id))-Number(participants.has(a.id))||b.lastSeen-a.lastSeen).slice(0,state.settings.limit||24);
  visibleState=state;visibleRevision=state.revision;visibleParty=partyKey;
  visibleUntil=activeViewers.reduce((expiry,v)=>Math.min(expiry,v.lastSeen+(state.settings.avatarTimeout||60000),!E.allowed(state,v,"avatar")&&v.giftFx?v.giftFx.at+P.giftGuestDuration:Infinity),Infinity);
  return activeViewers;
 }
 const colors=["#9d5257","#4074a6","#8b8a91","#c06250","#b9894a","#547d55","#4e90bb","#c48f47","#aa8769","#88619d","#568dc8","#b95055","#bf954f","#438d9b","#9296a5"];
 const hair=["#75513f","#373344","#ccc7d7","#9c3448","#d2ad56","#383344","#709fcf","#3b3246","#5d443c","#363142","#e1d8e5","#72523c","#433741","#498a94","#363346"];
 function sprite(v,headOnly=false,bodyOnly=false,pose=M.pose("idle",0),dir="front",mood="neutral",gold=0){
  const id=v.base%30,i=id%15,skin="#f2c69e",outline="#1a1824",outfit=v.outfit??id,acc=W.selectedAccessory(v);
  
  const r=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
  const col=outfit<30?colors[outfit%15]:outfit===60?"#d6a94a":colors[(outfit-30+4)%15],h=gold>.25?"#ffd451":hair[i],female=v.gender==="female";
  if(atlasReady){
   const tw=atlas.naturalWidth/15,th=atlas.naturalHeight/2,key=id+":"+outfit+":"+nativeReady+":"+v.gender+":"+(dir==="back");
   let tile=tiles.get(key);
   if(!tile){
    tile=document.createElement("canvas");tile.width=24;tile.height=44;
    const tc=tile.getContext("2d",{willReadFrequently:true});tc.imageSmoothingEnabled=false;
    tc.drawImage(atlas,id%15*tw,Math.floor(id/15)*th,tw,th,0,0,24,44);
    // Merge the native face band without erasing existing opaque hair and skin.
    if(!state.atlas&&nativeReady)tc.drawImage(nativeFaces,(id%15)*24,Math.floor(id/15)*12,24,12,0,14,24,12);
    let im=tc.getImageData(0,0,24,44);im.data.set(state.atlas?W.seal(im.data):W.solidCore(im.data));tc.putImageData(im,0,0);
    const body=W.bounds(im.data,24,44,27,37),cx=Math.max(8,Math.min(15,body?.cx??12));
    if(outfit>=30)W.costume(tc,outfit,cx,v.gender,dir==="back");
    else if(outfit!==id){const im=tc.getImageData(0,0,24,44),d=im.data,rgb=col.match(/\w\w/g).map(x=>parseInt(x,16));for(let yy=28;yy<36;yy++)for(let xx=3;xx<21;xx++){let p=(yy*24+xx)*4,l=(d[p]+d[p+1]+d[p+2])/3;if(d[p+3]<128||l<42||d[p]>180&&d[p+1]>125&&d[p+2]>95)continue;for(let k=0;k<3;k++)d[p+k]=Math.min(255,Math.round(rgb[k]*(.5+l/255)));}tc.putImageData(im,0,0);}
    im=tc.getImageData(0,0,24,44);im.data.set(state.atlas?W.seal(im.data):W.solidCore(im.data));tc.putImageData(im,0,0);
    tile.bodyCenter=cx;
    tiles.set(key,tile);if(tiles.size>500)tiles.delete(tiles.keys().next().value);
   }
   const frame=gold>0&&!state.atlas?goldHair(expressionTile(tile,id,mood,dir,pose),gold):expressionTile(tile,id,mood,dir,pose);
   drawParts(frame,pose,dir,headOnly,bodyOnly,outfit,acc,tile.bodyCenter??12);return;
  }
  if(!headOnly){r(-6,-12,5,10,outline);r(1,-12,5,10,outline);r(-7,-4,6,4,outline);r(1,-4,6,4,outline);r(-5,-10,4,6,"#686173");r(1,-10,4,6,"#686173");r(-8,-23,16,13,outline);r(-7,-22,14,10,col);r(-10,-21,3,10,outline);r(7,-21,3,10,outline);r(-9,-20,2,6,col);r(7,-20,2,6,col);r(-9,-14,2,2,skin);r(7,-14,2,2,skin);r(-2,-22,4,7,"#e5d8ca");if(outfit>=30){r(-7,-23,4,3,"#f0d080");r(3,-23,4,3,"#f0d080");r(-7,-13,14,2,"#e3b85e");}if(female){r(-7,-13,14,4,col);r(-8,-10,16,2,outline);}}
  if(bodyOnly)return;
  if(female){r(-10,-39,20,21,outline);r(-9,-38,18,19,h)}
  r(-9,-39,18,16,outline);r(-8,-37,16,13,skin);r(-10,-35,2,6,skin);r(8,-35,2,6,skin);r(-8,-42,16,5,outline);r(-10,-39,20,6,outline);r(-7,-41,14,5,h);r(-9,-38,18,4,h);r(-7,-34,3,3,h);r(1,-35,4,3,h);r(-5,-31,2,4,outline);r(4,-31,2,4,outline);r(-1,-26,2,1,"#bc7f68");
  if(outfit>=40){r(-7,-44,14,2,"#edc850");r(-7,-47,2,3,"#edc850");r(-1,-48,2,4,"#edc850");r(5,-47,2,3,"#edc850");}
 }

 const goldCache=new WeakMap();
 function goldHair(tile,intensity){
  const level=Math.max(0,Math.min(4,Math.round(intensity*4)));if(!level)return tile;
  let variants=goldCache.get(tile);if(!variants){variants=new Map();goldCache.set(tile,variants);}
  if(variants.has(level))return variants.get(level);
  const im=tile.getContext("2d").getImageData(0,0,24,44),d=im.data,mix=level/4;
  // Preserve the original silhouette, skin, facial artwork and dark outlines.
  for(let y=0;y<14;y++)for(let x=0;x<24;x++){
   const i=(y*24+x)*4,r=d[i],g=d[i+1],b=d[i+2],l=(r+g+b)/3;
   if(d[i+3]<160||l<40||(r>135&&g>80&&r>g*1.10&&g>b*1.03&&b>45))continue;
   const z=Math.max(0,Math.min(1,(l-40)/160)),target=[175+80*z,106+130*z,12+90*z];
   for(let c=0;c<3;c++)d[i+c]=Math.round(d[i+c]+(target[c]-d[i+c])*mix);
  }
  const canvas=document.createElement("canvas");canvas.width=24;canvas.height=44;canvas.getContext("2d").putImageData(im,0,0);variants.set(level,canvas);return canvas;
 }
 const faceCache=new WeakMap();
 function expressionTile(tile,id,mood,dir,p){
  if(state.atlas||!nativeReady)return tile;
  const view=dir==="back"?"back":"front",blink=!!p.blink&&mood==="neutral",talk=!!p.talk&&mood==="neutral";
  if(view==="front"&&mood==="neutral"&&!blink&&!talk)return tile;
  let variants=faceCache.get(tile);if(!variants){variants=new Map();faceCache.set(tile,variants);}
  const key=view+":"+mood+":"+blink+":"+talk;if(variants.has(key))return variants.get(key);
  const source=tile.getContext("2d").getImageData(0,0,24,44),out=F.pixels(source.data,id,mood,view,blink,talk);
  const frame=document.createElement("canvas");frame.width=24;frame.height=44;frame.getContext("2d").putImageData(new ImageData(out,24,44),0,0);variants.set(key,frame);return frame;
 }
 // Articulated rendering from the original palette. Custom atlases retain the legacy renderer.
 function drawParts(tile,p,dir,headOnly,bodyOnly,outfit,acc=0,cx=12){
  if(state.atlas||headOnly||bodyOnly)return drawLegacyParts(tile,p,dir,headOnly,bodyOnly,outfit,acc,cx);
  const split=26,legY=36,mid=Math.max(8,Math.min(16,cx)),left=Math.max(3,mid-5),right=Math.min(21,mid+5);
  const hip=(p.hip||0)*.55,bob=-(p.bob||0),air=-(p.air||0),sit=p.sittingBlend||0;
  const side=dir==="left"||dir==="right",stride=side?1:.35;
  const part=(x,y,w,h,dx,dy)=>{if(w>0&&h>0)ctx.drawImage(tile,x,y,w,h,dx,dy,w,h);};
  ctx.save();if(dir==="left")ctx.scale(-1,1);
  // Each foot has its own planted position and lift; the body bobs independently.
  const footL=Math.max(0,-(p.legL||0)*.62)+2*sit,footR=Math.max(0,-(p.legR||0)*.62)+2*sit;
  part(0,legY-3,mid,44-legY+3,-12+hip+(p.strideL||0)*stride,-11+air-footL);
  part(mid,legY-3,24-mid,44-legY+3,-12+mid+hip+(p.strideR||0)*stride,-11+air-footR);
  // Keep the central torso solid and overlap the shoulders and hips to avoid seams.
  part(0,split-1,24,4,-12+hip,split-45+bob);
  part(left,split+2,right-left,legY-split,left-12+hip,split-42+bob);
  for(const [x,width,sideSign,arm,pivot] of [[0,left,-1,p.armL,left-1],[right,24-right,1,p.armR,right+1]]){
   const y=split+2,angle=Math.max(-1.35,Math.min(1.35,sideSign*(arm||0)*.19));
   ctx.save();ctx.translate(hip+pivot-12,bob+y-44);ctx.rotate(angle);
   part(x,y,width,legY-y+1,x-pivot,0);ctx.restore();
  }
  // Head is articulated separately while sharing the neck pivot; only peek changes scale.
  const z=Math.max(1,Math.min(1.65,p.headScale||1));
  ctx.save();ctx.translate(hip+(p.head||0)*.22,bob+split-44);ctx.rotate(Math.max(-.065,Math.min(.065,(p.head||0)*.035)));ctx.scale(z,z);
  part(0,0,24,split+2,-12,-split);ctx.restore();
  if(acc){ctx.save();ctx.translate(hip,bob);W.accessory(ctx,acc,cx-12,-44,dir==="back");ctx.restore();}
  ctx.restore();
 }
 function drawLegacyParts(tile,p,dir,headOnly,bodyOnly,outfit,acc=0,cx=12){
  // All directions retain the same head footprint. Torso/head share the same pivot.
  const split=26,legY=36,bodyTop=-44+split,upperX=p.hip*.55,upperY=-p.bob;
  const part=(x,y,w,h,dx,dy)=>ctx.drawImage(tile,x,y,w,h,dx,dy,w,h);
  ctx.save();if(dir==="left")ctx.scale(-1,1);
  if(!headOnly){
   // Torso and legs share a solid overlap at the hip; no detached rectangles or gaps.
   const l=p.sitting?2:Math.max(0,-p.legL*.48),r=p.sitting?2:Math.max(0,-p.legR*.48),mid=Math.max(8,Math.min(16,cx));
   part(0,legY-2,mid,44-legY+2,-12+upperX,-10+upperY-l);
   part(mid,legY-2,24-mid,44-legY+2,-12+mid+upperX,-10+upperY-r);
   if(headOnly||p.headScale>1.001)part(0,split-1,24,legY-split+3,-12+upperX,bodyTop+upperY-1);else part(0,0,24,legY+2,-12+upperX,-44+upperY);
   const kind=Math.floor((acc-1)/5);if(acc&&[0,2,7].includes(kind)){ctx.save();ctx.translate(upperX,upperY);W.accessory(ctx,acc,cx-12,-44,dir==="back");ctx.restore();}
   if(p.gesture){for(const [arm,side] of [[p.armL,-1],[p.armR,1]]){if(Math.abs(arm)<=1.2)continue;ctx.save();ctx.translate(upperX+cx-12+side*5,upperY-14);ctx.rotate(side*arm*.25);ctx.fillStyle="#28212b";ctx.fillRect(-1,-1,4,8);ctx.fillStyle="#e7bc97";ctx.fillRect(0,5,2,2);ctx.fillStyle="#78839d";ctx.fillRect(0,0,2,5);ctx.restore();}}
  }
  if(!bodyOnly){
   ctx.save();ctx.translate(upperX,upperY);
   // Only the special peek reaction can grow the head; ordinary movement never changes width.
   const z=Math.max(1,Math.min(1.65,p.headScale||1));ctx.translate(0,bodyTop);ctx.scale(z,z);ctx.translate(0,-bodyTop);
   if(headOnly||z>1.001)part(0,0,24,split+1,-12,-44);if(acc&&![0,2,7].includes(Math.floor((acc-1)/5)))W.accessory(ctx,acc,cx-12,-44,dir==="back");ctx.restore();
  }
  ctx.restore();
 }
 function renderGallery(){
  if(overlay)return;const root=$("styleGallery");if(!root)return;const enabled=state.settings.remakeSprites!==false&&!state.atlas;if(enabled&&!SF.galleryReady())return;
  root.replaceChildren();const original=ctx,gender=$("wardrobeGender").value,filter=$("wardrobeTier").value,base=gender==="male"?1:15;
  try{for(const style of [{id:0,name:"Original",min:1,legacy:base},...C.styles].filter(q=>filter==="all"||filter==="gift"&&q.gift||!q.gift&&filter===String(q.min))){
   const v={base,gender,level:Math.max(1,style.min),outfit:style.legacy,style:style.id||undefined,giftOutfits:style.gift?[60]:[],accessory:-1};
   const card=document.createElement("div");card.className="styleCard";const cv=document.createElement("canvas");cv.width=180;cv.height=160;cv.setAttribute("aria-label",style.name);ctx=cv.getContext("2d");ctx.imageSmoothingEnabled=false;ctx.translate(90,132);ctx.scale(2,2);
   const pose=M.pose("idle",0);if(!(enabled&&SF.drawRig(ctx,v,pose,"front","neutral","idle",0,W)))sprite(v,false,false,pose,"front","neutral");
   const label=document.createElement("strong");label.textContent=style.name;const info=document.createElement("small");info.textContent=(style.gift?"Gift Exclusive":"Lv. "+style.min)+" | !style "+style.id;card.append(cv,label,info);root.append(card);
  }}finally{ctx=original;galleryDirty=false;}
  const list=$("gearCatalog");list.replaceChildren();for(const slot of C.slots){const d=document.createElement("details"),h=document.createElement("summary");h.textContent=slot+" ("+C.items[slot].length+")";d.append(h);for(const item of C.items[slot]){const p=document.createElement("small");p.style.display="block";p.textContent=item.name+" | "+(item.gift?"Gift":"Lv. "+item.min)+" | !wear "+slot+" "+item.id;d.append(p);}list.append(d);}
 }
 const textSprites=new Map(),fittedLabels=new Map();let labelDensity=1;
 function cacheItem(cache,key,value){if(cache.size>=384)cache.delete(cache.keys().next().value);cache.set(key,value);return value;}
 function text(t,x,y,size=12,color="#fff"){
  const font="700 "+size+"px system-ui",key=labelDensity+":"+size+":"+color+":"+t;
  let label=textSprites.get(key);
  if(!label){
   ctx.font=font;const w=Math.ceil(ctx.measureText(t).width)+8,h=size+12;
   const image=document.createElement("canvas");image.width=w*labelDensity;image.height=h*labelDensity;
   const paint=image.getContext("2d");paint.scale(labelDensity,labelDensity);paint.font=font;paint.textAlign="center";paint.textBaseline="middle";
   paint.lineWidth=3;paint.strokeStyle="#11131e";paint.strokeText(t,w/2,h/2);paint.fillStyle=color;paint.fillText(t,w/2,h/2);
   label=cacheItem(textSprites,key,{image,w,h});
  }
  ctx.drawImage(label.image,x-label.w/2,y-label.h/2,label.w,label.h);
 }
 function measureBubble(t,w){
  ctx.font="600 12px system-ui";const cap=Math.max(35,Math.min(170,w-16)),lines=[];let line="";
  for(const ch of Array.from(t).slice(0,140)){if(ctx.measureText(line+ch).width>cap-16&&line){lines.push(line);line=ch;}else line+=ch;}
  if(line)lines.push(line);if(lines.length>4){lines.length=4;lines[3]=fitLabel(lines[3]+"…",cap-16,12,600);}
  return {lines,w:Math.min(cap,Math.max(34,...lines.map(l=>ctx.measureText(l).width))+16),h:lines.length*15+12};
 }
 function paintBubble(m,box,anchor){
  const {x,y,w,h}=box,tail=M.clamp(anchor.x,x+7,x+w-7);
  if(!m.image){const im=document.createElement("canvas");im.width=Math.ceil(w*2);im.height=Math.ceil(h*2);const c=im.getContext("2d");c.scale(2,2);c.fillStyle="#fff";c.beginPath();c.roundRect?c.roundRect(0,0,w,h,7):c.rect(0,0,w,h);c.fill();c.font="600 12px system-ui";c.fillStyle="#202131";c.textAlign="center";c.textBaseline="middle";m.lines.forEach((line,i)=>c.fillText(line,w/2,12+i*15));m.image=im;}
  ctx.drawImage(m.image,x,y,w,h);ctx.fillStyle="#fff";ctx.beginPath();ctx.moveTo(tail-4,y+h-1);ctx.lineTo(tail+4,y+h-1);ctx.lineTo(tail,y+h+5);ctx.fill();
 }
 function drawBubbles(draw,w,h,epoch){
  const anchors=new Map(draw.map(a=>[a.v.id,a]));
  for(const id of messages.keys())if(!anchors.has(id)||!E.allowed(state,anchors.get(id).v,"bubble"))messages.delete(id);
  for(const id of seenMessages.keys())if(!anchors.has(id))seenMessages.delete(id);
  for(const a of draw){const v=a.v;if(!v.bubble||!E.allowed(state,v,"bubble")||epoch-v.bubbleAt>30000)continue;
   const key=v.bubbleAt+":"+v.bubble;if(seenMessages.get(v.id)===key)continue;
   seenMessages.set(v.id,key);messages.set(v.id,{id:v.id,at:v.bubbleAt,text:v.bubble,shown:0,box:null});
  }
  if(!messages.size)return {shown:0,waiting:0};
  const occupied=draw.map(a=>({x:a.x-15*a.scale,y:a.y-44*a.scale*(a.pose.headScale||1)-4,w:30*a.scale,h:44*a.scale*(a.pose.headScale||1)+35})),output=[];
  for(const m of [...messages.values()].sort((a,b)=>Number(!!b.shown)-Number(!!a.shown)||a.at-b.at)){
   if(m.shown&&epoch-m.shown>=6500||epoch-m.at>30000){messages.delete(m.id);continue;}
   const a=anchors.get(m.id);if(!a)continue;
   if(m.measureWidth!==w){m.size=measureBubble(m.text,w);m.measureWidth=w;}
   const size=m.size,anchor={x:a.x,y:a.y-44*a.scale*(a.pose.headScale||1)-5};
   const gap=state.settings.spacing??6,previous=m.box;
   let box=previous&&previous.x>=4&&previous.y>=4&&previous.x+previous.w<=w-4&&previous.y+previous.h<=anchor.y-8&&previous.w===size.w&&previous.h===size.h&&!occupied.some(a=>M.overlaps(a,previous,gap))?previous:null;
   if(!box&&epoch>=(m.retryAt||0)){box=M.placeBubble({anchorX:anchor.x,anchorY:anchor.y,w:size.w,h:size.h,previous},occupied,w,h,gap);m.retryAt=epoch+(box?0:125);}
   if(!box)continue;if(!m.shown)m.shown=epoch;m.box=box;occupied.push(box);output.push({m:size,box,anchor});
  }
  for(const a of output){ctx.save();ctx.strokeStyle="rgba(255,255,255,.8)";ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(M.clamp(a.anchor.x,a.box.x+7,a.box.x+a.box.w-7),a.box.y+a.box.h);ctx.lineTo(a.anchor.x,a.anchor.y);ctx.stroke();ctx.restore();}for(const a of output)paintBubble(a.m,a.box,a.anchor);
  return {shown:output.length,waiting:Math.max(0,messages.size-output.length)};
 }
 function fitLabel(t,width,size,weight=700){
  const key=weight+":"+size+":"+width+":"+t,cached=fittedLabels.get(key);if(cached!==undefined)return cached;
  ctx.font=weight+" "+size+"px system-ui";
  if(ctx.measureText(t).width<=width)return cacheItem(fittedLabels,key,t);
  const a=Array.from(t);while(a.length&&ctx.measureText(a.join("")+"…").width>width)a.pop();return cacheItem(fittedLabels,key,a.join("")+"…");
 }
 function effects(action,x,y,t,scale){if(action!=="hearts"&&action!=="coins"&&action!=="levelup"&&action!=="gift")return;ctx.save();ctx.translate(x,y);if(action==="gift"){ctx.fillStyle="#df526c";ctx.fillRect(-11,-26*scale,22,17);ctx.fillStyle="#ffd46e";ctx.fillRect(-2,-26*scale,4,17);ctx.fillRect(-12,-28*scale,24,4);}else{ctx.font="bold 17px system-ui";ctx.fillStyle=action==="hearts"?"#ff6f97":"#ffce55";const glyph=action==="hearts"?"♥":action==="coins"?"●":"✦";for(let i=0;i<5;i++){const u=(t*.6+i*.2)%1;ctx.globalAlpha=1-u;ctx.fillText(glyph,(i-2)*13+Math.sin(u*5+i)*5,-45*scale-u*46);}}ctx.restore();}
 const powerThemes={
  supersaiyan:["#f18b16","#ffca32","#fff29b","#ffdf62","#ffc53a","#fff8bf"],
  kamehameha:["#1a79d3","#34c9ff","#b1efff","#8ceeff","#67dcff","#e5faff"],
  rasengan:["#0e88d3","#38e1ff","#c9f9ff","#84f2ff","#4ce8ff","#ebfeff"],
  chidori:["#1e52e0","#6cb8ff","#e8f6ff","#a8dcff","#7bc8ff","#ffffff"],
  genkidama:["#1f7be0","#68d8ff","#e6fbff","#9deeff","#82e5ff","#ffffff"],
  seriouspunch:["#c91f28","#ff5247","#ffd6cc","#ff8d78","#ff6452","#fff2e6"],
  hollowpurple:["#5b1299","#b23eff","#f2ccff","#d58cff","#c566ff","#fce8ff"],
  redhawk:["#b8250a","#ff681a","#ffe09e","#ff9e42","#ff7b24","#fff1ba"]
 };
 function powerBack(a,perf){
  const fx=a.power;if(!fx)return;const z=M.powerPhase(fx.action,fx.age),gold=fx.gold,s=Math.max(.35,a.scale),t=fx.age;
  if(z.aura<.015)return;
  ctx.save();ctx.translate(a.x,a.y);ctx.scale(s,s);
  const aura=z.aura,amp=1+z.burst*.45;
  const pal=gold&&fx.action==="supersaiyan"?powerThemes.supersaiyan:powerThemes[fx.action]||powerThemes.kamehameha;
  const flame=(r,h,c,alpha,offset)=>{
   ctx.globalAlpha=alpha*aura;ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(-r,0);
   for(let i=0;i<=12;i++){
    const q=i/12,theta=Math.PI*(1-q),jitter=Math.sin(i*2.7+t*9+offset)*.11;
    const x=Math.round(Math.cos(theta)*r*(1+jitter)*amp),y=Math.round(-Math.sin(theta)*h*(1+jitter+.1*Math.sin(t*6+i))*amp);
    ctx.lineTo(x,y);
   }ctx.lineTo(r,0);ctx.closePath();ctx.fill();
  };
  flame(29,64,pal[0],.34,1);
  flame(24,58,pal[1],.55,3);
  flame(18,49,pal[2],.62,5);
  ctx.globalAlpha=aura*.65;ctx.strokeStyle=pal[3];ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(0,-1,(16+19*z.burst+3*Math.sin(t*4)),6+z.burst*5,0,0,Math.PI*2);ctx.stroke();
  const count=perf.mode==="low"?8:perf.mode==="balanced"?12:18;
  for(let i=0;i<count;i++){
   const u=(t*.62+i/count)%1,ang=i*2.399+t*.55,x=Math.sin(ang)*(13+22*u),y=-5-u*64;
   ctx.globalAlpha=aura*Math.sin(Math.PI*u)*.9;ctx.fillStyle=i%2?pal[4]:pal[5];ctx.fillRect(Math.round(x),Math.round(y),i%3?2:3,3+i%3*3);
  }
  if((gold||fx.action==="chidori"||fx.action==="hollowpurple")&&aura>.35){
   ctx.globalAlpha=aura*.85;ctx.strokeStyle=fx.action==="chidori"?"#d8f3ff":fx.action==="hollowpurple"?"#e49eff":"#fff1a2";ctx.lineWidth=1.2;
   for(const sign of [-1,1]){const q=Math.sin(t*10+sign),x=sign*(19+q*5),y=-17-12*Math.sin(t*4+sign);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+sign*7,y-8);ctx.lineTo(x-sign*2,y-10);ctx.lineTo(x+sign*8,y-20);ctx.stroke();}
  }
  ctx.restore();
 }
 function powerFront(a,perf,w){
  const fx=a.power;if(!fx||fx.action==="supersaiyan")return;
  const z=M.powerPhase(fx.action,fx.age),s=Math.max(.35,a.scale),t=fx.age;
  if(z.orb<.01&&z.beam<.01&&z.aura<.01)return;
  const target=a.raidTarget,sign=target?(target.x>=a.x?1:-1):(a.dir==="left"?-1:1);
  const handX=a.x+sign*11*s,handY=a.y-(21+(a.pose?.bob||0))*s;
  let angle=sign>0?0:Math.PI,maxLen;
  if(target){const dx=target.x-handX,dy=target.y-handY;angle=Math.atan2(dy,dx);maxLen=Math.max(12,Math.hypot(dx,dy));}
  else {const edge=sign>0?w-handX:handX;maxLen=Math.max(0,Math.min(edge,420*s+85));}
  const boost=fx.gold?1.25:1,sparks=perf.mode==="low"?4:8;
  const drawImpact=(cx,cy,rad,c1,c2,c3,alpha)=>{
   if(alpha<.02)return;
   ctx.globalAlpha=alpha*.45;ctx.fillStyle=c1;ctx.beginPath();ctx.arc(cx,cy,rad*1.65,0,Math.PI*2);ctx.fill();
   ctx.globalAlpha=alpha*.88;ctx.fillStyle=c2;ctx.beginPath();ctx.arc(cx,cy,rad*.95,0,Math.PI*2);ctx.fill();
   ctx.fillStyle=c3;ctx.beginPath();ctx.arc(cx,cy,rad*.45,0,Math.PI*2);ctx.fill();
   ctx.fillStyle=c2;
   for(let i=0;i<sparks;i++){const ang=t*9+i*Math.PI*2/sparks,rr=rad*(1.05+.8*((t*3+i*.23)%1));ctx.fillRect(Math.round(cx+Math.cos(ang)*rr),Math.round(cy+Math.sin(ang)*rr),Math.max(2,3*s),Math.max(2,3*s));}
  };
  if(fx.action==="kamehameha"){
   const reach=Math.min(1,z.beam*2.6),len=maxLen*reach;
   ctx.save();ctx.translate(handX,handY);ctx.rotate(angle);
   if(z.beam>.01&&len>2){
    const spread=(9+4*Math.sin(t*11)**2)*s*z.beam*boost,front=spread*.6;
    const beam=(thick,color,alpha)=>{
     ctx.globalAlpha=alpha*Math.min(1,z.beam*1.8);ctx.fillStyle=color;
     ctx.beginPath();ctx.moveTo(0,-thick*.45);ctx.lineTo(len*.15,-thick);ctx.lineTo(len*.62,-thick*.87);ctx.lineTo(len,-front);ctx.lineTo(len,front);ctx.lineTo(len*.62,thick*.87);ctx.lineTo(len*.15,thick);ctx.lineTo(0,thick*.45);ctx.closePath();ctx.fill();
    };
    beam(spread*2.7,fx.gold?"#f5a623":"#185ae6",.3);beam(spread*1.65,"#22b5ff",.78);beam(spread*.96,"#92eaff",.95);beam(spread*.41,"#f3ffff",1);
    ctx.globalAlpha=z.beam*.85;ctx.fillStyle=fx.gold?"#ffe57f":"#b5f7ff";
    for(let i=0;i<(perf.mode==="low"?5:10);i++){const u=(t*1.8+i*.19)%1,x=u*len,y=Math.sin(i*3+t*9)*spread*1.8;ctx.fillRect(Math.round(x),Math.round(y),Math.max(2,8*s),Math.max(1,2*s));}
    if(target&&reach>=.92)drawImpact(len,0,(12+5*Math.sin(t*19)**2)*s*z.beam*boost,fx.gold?"#ffcf4d":"#22b5ff","#b8f6ff","#ffffff",z.beam);
   }
   const strength=Math.max(z.orb,z.beam*.75),r=(3+11*strength)*s*boost;
   if(strength>.01){
    ctx.globalAlpha=strength*.42;ctx.fillStyle=fx.gold?"#ffbe3b":"#219dff";ctx.beginPath();ctx.arc(0,0,r*1.8,0,Math.PI*2);ctx.fill();
    ctx.globalAlpha=Math.min(1,strength*1.7);ctx.fillStyle="#8ceaff";ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#f4ffff";ctx.beginPath();ctx.arc(0,0,r*.55,0,Math.PI*2);ctx.fill();
    const n=perf.mode==="low"?5:9;for(let i=0;i<n;i++){const ang=t*7+i*Math.PI*2/n,rr=r*(1.35+.2*Math.sin(t*6+i));ctx.fillRect(Math.cos(ang)*rr,Math.sin(ang)*rr,Math.max(1,2*s),Math.max(1,2*s));}
   }
   ctx.restore();return;
  }
  if(fx.action==="genkidama"){
   const ox=a.x,oy=a.y-66*s,tx=target?target.x:a.x+sign*Math.min(260*s,maxLen*.75),ty=target?target.y:a.y-22*s;
   const u=z.travel,px=ox+(tx-ox)*u,py=oy+(ty-oy)*u,r=(6+24*z.charge)*s*boost*(1-u*.12);
   ctx.save();
   if(z.charge>.02&&u<.85){
    const n=perf.mode==="low"?6:12;ctx.fillStyle=fx.gold?"#ffe57f":"#b8f6ff";
    for(let i=0;i<n;i++){const q=1-((t*.85+i/n)%1),ang=i*2.4+t*1.5,rr=r*(1.4+2.6*q);ctx.globalAlpha=z.fade*(1-q)*.8;ctx.fillRect(Math.round(px+Math.cos(ang)*rr),Math.round(py+Math.sin(ang)*rr),Math.max(2,3*s),Math.max(2,3*s));}
   }
   ctx.globalAlpha=z.fade*.35;ctx.fillStyle=fx.gold?"#ffc947":"#2299ff";ctx.beginPath();ctx.arc(px,py,r*1.55,0,Math.PI*2);ctx.fill();
   ctx.globalAlpha=z.fade*.82;ctx.fillStyle="#7ee6ff";ctx.beginPath();ctx.arc(px,py,r,0,Math.PI*2);ctx.fill();
   ctx.globalAlpha=z.fade*.96;ctx.fillStyle="#f2feff";ctx.beginPath();ctx.arc(px,py,r*.6,0,Math.PI*2);ctx.fill();
   if(u>.85){
    const ring=(u-.85)/.15,rr=r*(1.4+ring*2.4);
    ctx.globalAlpha=z.fade*(1-ring*.5)*.85;ctx.strokeStyle=fx.gold?"#ffe27a":"#a4f2ff";ctx.lineWidth=Math.max(2,4*s);ctx.beginPath();ctx.arc(px,py,rr,0,Math.PI*2);ctx.stroke();
    drawImpact(px,py,r*.95,fx.gold?"#ffcf4d":"#22b5ff","#b8f6ff","#ffffff",z.fade);
   }
   ctx.restore();return;
  }
  ctx.save();ctx.translate(handX,handY);ctx.rotate(angle);
  if(fx.action==="rasengan"){
   const u=z.travel,dist=maxLen*u,r=(5+11*Math.max(z.orb,z.beam))*s*boost;
   if(z.beam>.02&&dist>6){
    ctx.globalAlpha=z.beam*.42;ctx.fillStyle="#35d8ff";
    ctx.beginPath();ctx.moveTo(0,-r*.25);ctx.lineTo(dist,-r*.8);ctx.lineTo(dist,r*.8);ctx.lineTo(0,r*.25);ctx.closePath();ctx.fill();
   }
   ctx.globalAlpha=z.fade*.4;ctx.fillStyle=fx.gold?"#ffd257":"#1290e6";ctx.beginPath();ctx.arc(dist,0,r*1.55,0,Math.PI*2);ctx.fill();
   ctx.globalAlpha=z.fade*.92;ctx.fillStyle="#5ceeff";ctx.beginPath();ctx.arc(dist,0,r,0,Math.PI*2);ctx.fill();
   ctx.fillStyle="#f0feff";ctx.beginPath();ctx.arc(dist,0,r*.52,0,Math.PI*2);ctx.fill();
   ctx.strokeStyle="#ffffff";ctx.lineWidth=Math.max(1.2,2*s);ctx.globalAlpha=z.fade*.9;
   for(let i=0;i<3;i++){const a0=t*15+i*Math.PI*2/3;ctx.beginPath();ctx.arc(dist,0,r*(.62+.22*Math.sin(t*11+i)),a0,a0+Math.PI*1.1);ctx.stroke();}
   if(u>=.88)drawImpact(dist,0,r*1.25,fx.gold?"#ffd257":"#1cb5ff","#9ef7ff","#ffffff",z.fade);
  }else if(fx.action==="chidori"){
   const reach=Math.min(1,z.beam*2.4),len=maxLen*reach,r=(5+10*Math.max(z.orb,z.beam))*s*boost;
   ctx.globalAlpha=z.fade*.45;ctx.fillStyle=fx.gold?"#ffcf4d":"#2e6bff";ctx.beginPath();ctx.arc(0,0,r*1.5,0,Math.PI*2);ctx.fill();
   ctx.globalAlpha=z.fade*.95;ctx.fillStyle="#d6f4ff";ctx.beginPath();ctx.arc(0,0,r*.75,0,Math.PI*2);ctx.fill();
   const bolts=perf.mode==="low"?2:4;
   for(let b=0;b<bolts;b++){
    ctx.strokeStyle=b===0?"#ffffff":fx.gold?"#ffe57f":"#7fd4ff";ctx.lineWidth=Math.max(1.2,(b===0?2.6:1.6)*s);ctx.globalAlpha=z.fade*.92;
    ctx.beginPath();ctx.moveTo(0,0);
    const segs=8,boltLen=z.beam>.02?len:r*2.4;
    for(let i=1;i<=segs;i++){
     const px=boltLen*i/segs,py=(i===segs&&z.beam>.02?0:Math.sin(t*42+i*5.3+b*7.1)*(z.beam>.02?14:18)*s*boost);
     ctx.lineTo(px,py);
    }ctx.stroke();
   }
   if(z.beam>.02&&reach>=.9)drawImpact(len,0,(13+5*Math.sin(t*25)**2)*s*z.beam*boost,fx.gold?"#ffd454":"#3888ff","#b8eeff","#ffffff",z.beam);
  }else if(fx.action==="seriouspunch"){
   const u=z.travel,len=maxLen*Math.min(1,u*1.35);
   if(z.orb>.02){
    const r=(4+9*z.orb)*s*boost;
    ctx.globalAlpha=z.orb*.75;ctx.fillStyle="#ff3b30";ctx.beginPath();ctx.arc(-4*s,0,r,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#fff0d9";ctx.beginPath();ctx.arc(-4*s,0,r*.45,0,Math.PI*2);ctx.fill();
   }
   if(z.beam>.02&&len>4){
    const cone=(16+22*u)*s*boost;
    ctx.globalAlpha=z.beam*.32;ctx.fillStyle=fx.gold?"#ffb833":"#ff3b30";
    ctx.beginPath();ctx.moveTo(0,-4*s);ctx.lineTo(len,-cone*1.25);ctx.lineTo(len,cone*1.25);ctx.lineTo(0,4*s);ctx.closePath();ctx.fill();
    ctx.globalAlpha=z.beam*.62;ctx.fillStyle="#fff5ed";
    ctx.beginPath();ctx.moveTo(0,-2*s);ctx.lineTo(len,-cone*.6);ctx.lineTo(len,cone*.6);ctx.lineTo(0,2*s);ctx.closePath();ctx.fill();
    ctx.strokeStyle="#ffffff";ctx.lineWidth=Math.max(1.5,2.5*s);
    for(let i=0;i<3;i++){const rx=len*(.25+i*.3),ry=(8+i*9)*s*boost*z.beam;ctx.globalAlpha=z.beam*(.9-i*.2);ctx.beginPath();ctx.ellipse(rx,0,Math.max(2,4*s),ry,0,0,Math.PI*2);ctx.stroke();}
    if(u>=.65)drawImpact(len,0,(16+6*Math.sin(t*21)**2)*s*z.beam*boost,"#ff3b30","#ffd2b8","#ffffff",z.beam);
   }
  }else if(fx.action==="hollowpurple"){
   const u=z.travel,merge=Math.min(1,z.charge*1.15);
   if(z.beam<.05){
    const sep=(1-merge)*24*s*boost,r=(4+7*merge)*s*boost;
    ctx.globalAlpha=z.fade*.85;ctx.fillStyle="#2488ff";ctx.beginPath();ctx.arc(-sep,-sep*.4,r,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#ff2b55";ctx.beginPath();ctx.arc(sep,sep*.4,r,0,Math.PI*2);ctx.fill();
    if(merge>.65){ctx.fillStyle="#c44dff";ctx.beginPath();ctx.arc(0,0,r*1.15,0,Math.PI*2);ctx.fill();}
   }else{
    const dist=maxLen*u,r=(12+9*z.beam)*s*boost;
    ctx.globalAlpha=z.beam*.28;ctx.fillStyle="#6c14c7";ctx.fillRect(0,-r*.9,dist,r*1.8);
    ctx.globalAlpha=z.fade*.5;ctx.fillStyle=fx.gold?"#ffbe3b":"#6b11cb";ctx.beginPath();ctx.arc(dist,0,r*1.65,0,Math.PI*2);ctx.fill();
    ctx.globalAlpha=z.fade*.92;ctx.fillStyle="#c95bff";ctx.beginPath();ctx.arc(dist,0,r,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#ffffff";ctx.beginPath();ctx.arc(dist,0,r*.48,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle="#f0b8ff";ctx.lineWidth=Math.max(1.2,2*s);
    for(let i=0;i<3;i++){const ang=t*13+i*Math.PI*2/3;ctx.beginPath();ctx.arc(dist,0,r*1.25,ang,ang+Math.PI*.8);ctx.stroke();}
    if(u>=.88)drawImpact(dist,0,r*1.2,"#7b1fe6","#e3a3ff","#ffffff",z.fade);
   }
  }else if(fx.action==="redhawk"){
   const u=z.travel,dist=maxLen*u,r=(7+9*Math.max(z.orb,z.beam))*s*boost;
   if(z.beam>.02&&dist>4){
    ctx.globalAlpha=z.beam*.82;ctx.strokeStyle="#ff5c1a";ctx.lineWidth=Math.max(3,6*s*boost);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(dist,0);ctx.stroke();
    ctx.strokeStyle="#ffd76e";ctx.lineWidth=Math.max(1.5,2.5*s*boost);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(dist,0);ctx.stroke();
    ctx.fillStyle="#ff9933";
    for(let i=0;i<(perf.mode==="low"?5:10);i++){const q=(t*2.4+i*.17)%1,px=q*dist,py=Math.sin(i*4+t*14)*9*s*boost;ctx.fillRect(Math.round(px),Math.round(py),Math.max(2,6*s),Math.max(2,3*s));}
   }
   ctx.globalAlpha=z.fade*.45;ctx.fillStyle="#d92b04";ctx.beginPath();ctx.arc(dist,0,r*1.6,0,Math.PI*2);ctx.fill();
   ctx.globalAlpha=z.fade*.92;ctx.fillStyle="#ff781f";ctx.beginPath();ctx.arc(dist,0,r,0,Math.PI*2);ctx.fill();
   ctx.fillStyle="#fff3a8";ctx.beginPath();ctx.arc(dist,0,r*.5,0,Math.PI*2);ctx.fill();
   if(u>=.88)drawImpact(dist,0,r*1.3,"#e62e00","#ffae42","#fff8c4",z.fade);
  }
  ctx.restore();
 }
 function giftEffects(a,perf){G.paintFront(ctx,a,perf);}
 function giftFallback(a){
  const t=a.giftVisual.age/3.6,s=Math.max(.5,a.scale),fade=Math.max(0,Math.min(1,t*8,(1-t)*6));if(!fade)return;
  ctx.save();ctx.translate(a.x,a.y-26*s);ctx.globalAlpha=fade*.85;ctx.fillStyle="#ffd475";
  const k=Math.max(2,Math.round(3*s));for(let i=0;i<4;i++){const angle=i*Math.PI/2+t*3,x=Math.round(Math.cos(angle)*(14+12*t)*s),y=Math.round(Math.sin(angle)*18*s);ctx.fillRect(x-k,y,k*3,k);ctx.fillRect(x,y-k,k,k*3);}ctx.restore();
 }
 function partyBackdrop(party,w,h,scale,age,c,particles){
  const at=P.target(party,party.hostId,[],w,h,scale,age);
  ctx.save();
  if(c.spotlightEnabled){const g=ctx.createRadialGradient(at.x,at.y-30*scale,4,at.x,at.y-30*scale,Math.min(w*.30,110*scale));g.addColorStop(0,"rgba(255,222,126,.23)");g.addColorStop(1,"rgba(255,222,126,0)");ctx.fillStyle=g;ctx.fillRect(0,0,w,h);}
  if(party.tier==="big"&&c.discoEnabled){for(let i=0;i<3;i++){const x=w*(.2+.3*i)+Math.sin(age*.7+i)*35;const g=ctx.createRadialGradient(x,h*.74,0,x,h*.74,Math.min(w*.25,140));g.addColorStop(0,["rgba(255,100,170,.13)","rgba(100,170,255,.13)","rgba(150,100,255,.13)"][i]);g.addColorStop(1,"rgba(0,0,0,0)");ctx.fillStyle=g;ctx.fillRect(0,0,w,h);}}
  if(c.balloonsEnabled&&particles){for(const b of particles.balloons){ctx.strokeStyle="#d6d1e2";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(b.x,b.y+12);ctx.quadraticCurveTo(b.x+5,b.y+23,b.x-1,b.y+36);ctx.stroke();ctx.fillStyle=b.color;ctx.beginPath();ctx.ellipse(b.x,b.y,10,13,0,0,Math.PI*2);ctx.fill();ctx.fillRect(b.x-2,b.y+12,4,3);ctx.fillStyle="rgba(255,255,255,.7)";ctx.fillRect(b.x-5,b.y-7,3,5);}}
  ctx.restore();
 }
 function partyFront(party,w,c,particles){
  if(c.confettiEnabled&&particles){ctx.save();for(const a of particles.confetti){ctx.save();ctx.translate(a.x,a.y);ctx.rotate(a.angle);ctx.fillStyle=a.color;ctx.fillRect(-a.size/2,-a.size/3,a.size,a.size*.65);ctx.restore()}ctx.restore();}
  const host=state.viewers[party.hostId];if(!host)return;
  ctx.save();ctx.font="bold 12px system-ui";let label=(party.tier==="big"?"PARTY! ":"Gift! ")+"@"+host.username.replace(/^@/,"")+(c.comboEnabled&&party.combo>1?" ×"+party.combo:"");
  label=fitLabel(label,w-28,12);const width=Math.min(w-12,ctx.measureText(label).width+24);
  ctx.fillStyle="#30263b";ctx.beginPath();ctx.roundRect?ctx.roundRect((w-width)/2,5,width,23,8):ctx.rect((w-width)/2,5,width,23);ctx.fill();ctx.fillStyle="#ffdc85";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(label,w/2,16);ctx.restore();
 }
 const reactionActions=new Set(["chat","gift","dance","coins","peek","levelup","hearts","wave","jump","cheer","clap","spin","sit","sleep","panic"]);
 const happyActions=new Set(["gift","dance","coins","peek","levelup","wave","jump","cheer","clap","spin"]);
 const partyMoves=["cheer","dance","clap","jump"];
 const ambientSocial=M.idleSocial();
 let canvasRatio=0,canvasPainted=false,previewInView=true,frameDue=0,paintCount=0,metricAt=performance.now(),lastStatusAt=0,budget={level:0,slow:0,fast:0,changed:performance.now()};
 if(!overlay&&typeof IntersectionObserver==="function")new IntersectionObserver(entries=>{previewInView=entries.at(-1).isIntersecting;}).observe(canvas);
 const phone=matchMedia('(pointer: coarse)').matches||/Android|iPhone|iPad/i.test(navigator.userAgent);
 let failures=0;
 canvas.addEventListener('contextrestored',()=>{canvasRatio=0;drawLiving.recover();});
 function frame(now){
  try{paintFrame(now);}
  catch(error){
   if(!failures)console.error('Viewer Euy render',error);
   failures++;drawLiving.recover();canvasRatio=0;
   if(!overlay)status('Memulihkan tampilan dengan mode hemat grafis.');
   setTimeout(()=>requestAnimationFrame(frame),Math.min(2000,100*failures));
  }
 }
 function paintFrame(now){
 if(serverStopped)return;
 const started=performance.now(),cfg=V.config(state.settings),perf=V.profile(cfg.renderQuality,budget.level,!overlay),interval=1000/(phone?Math.min(30,perf.fps):perf.fps);
 perf.mobile=phone;
 if(!frameDue||now-frameDue>250)frameDue=now;
 if(now+1<frameDue){requestAnimationFrame(frame);return;}
 frameDue=Math.max(frameDue+interval,now-interval+1);
 const gap=Math.max(0,now-last);
 if(raidPreview){
  const stamp=Date.now(),members=query.get('ml')==='1'?(ML.groups[Number(query.get('mlGroup'))]||ML.groups[0]).members:null;
  if(!testAt){
   testAt=now||1;
   const previewPack=members?ML.packOf(members[0]):null;state.settings={...state.settings,raidEnabled:true,raidHp:4200,raidIdle:15,raidBoss:1,mlHeroMode:!!members,avatarPacks:previewPack?{classic:false,ml:previewPack==='ml',[previewPack]:true}:state.settings.avatarPacks};
   for(let i=0;i<(members?.length||12);i++){
    const hero=members?.[i];
    const v=E.apply(state,{id:'demo:raid'+i,type:'join',username:hero||'raider'+(i+1),roles:['follower']},stamp).viewer;
    v.base=i%30;v.outfit=v.base;
    if(hero)v.mlHero=hero;
   }
   R.spawn(state,'demo-raid',stamp,{demo:true});
  }
  const step=Math.floor((now-testAt)/1000);
  if(step>testStep){
   testStep=step;
   if(!raidNoHits&&step>=2&&R.live(state.raid)){
    for(let i=0;i<(members?.length||8);i++)E.apply(state,{id:'demo:raid'+i,type:'like',count:Math.max(3,36-i*4),eventId:'raid-demo-'+step+'-'+i,roles:['follower']},stamp);
   }
  }
  R.tick(state,stamp);
 }else if(overlayTest){
  if(!testAt)testAt=now||1;
  const step=Math.floor((now-testAt)/4000);
  if(step>testStep){
   testStep=step;const epoch=Date.now(),phase=step%6,cycle=Math.floor(step/6),host="viewer_euy_test";
   const user=i=>({id:String(100+i),uniqueId:"demo_"+(i+1),nickname:"Demo "+(i+1),followInfo:{followStatus:1}});
   const event=(type,i,data={})=>({type,data:{user:user(i),common:{msgId:"demo-"+cycle+"-"+phase+"-"+i},...data}});
   let batch=[];
   if(dancePreview){state.settings.limit=previewCount;if(phase===0)batch=Array.from({length:previewCount},(_,i)=>event("WebcastMemberMessage",i));if(previewGift&&phase===2)batch=[event("WebcastGiftMessage",0,{gift:{id:"2",diamondCount:1,type:2},repeatCount:1}),event("WebcastGiftMessage",1,{gift:{id:"3",diamondCount:1000,type:1},groupId:String(cycle+100),repeatCount:1,repeatEnd:1})];}
   else if(phase===0)batch=Array.from({length:8},(_,i)=>event("WebcastMemberMessage",i));
   if(!dancePreview&&phase===1)batch=[event("WebcastChatMessage",0,{comment:"Halo streamer!"}),event("WebcastChatMessage",1,{comment:"Wkwkwk 😆"}),event("WebcastSocialMessage",2,{action:1})];
   if(!dancePreview&&phase===2)batch=[event("WebcastLikeMessage",0,{count:40}),event("WebcastChatMessage",3,{comment:"!wave"}),event("WebcastChatMessage",4,{comment:"!jump"})];
   if(!dancePreview&&phase===3)batch=[event("WebcastGiftMessage",0,{gift:{id:"2",diamondCount:1,type:2},repeatCount:1})];
   if(!dancePreview&&phase===4)batch=[event("WebcastGiftMessage",1,{gift:{id:"3",diamondCount:1000,type:1},giftId:"3",groupId:String(cycle+100),repeatCount:1,repeatEnd:1})];
   if(!dancePreview&&phase===5)batch=[event("WebcastChatMessage",2,{comment:"!dance"}),event("WebcastChatMessage",3,{comment:"Keren! ❤️"})];
   L.apply(E,state,L.normalize({messages:batch},host,epoch),epoch);if(dancePreview&&phase===0){Object.values(state.viewers).sort((a,b)=>a.id.localeCompare(b.id)).forEach((v,i)=>{v.base=i%30;v.gender=v.base<15?'male':'female';v.level=1+(i%6)*10;v.xp=(v.level-1)**2*12;v.outfit=i%7===6?60:i%6===0?v.base:29+i%6;v.accessory=i%6?Math.min(50,i%6*10):0;});state.revision++;}
  }
 }
 if(overlay&&typeof placeStudio==="function")placeStudio(canvas,studioRect(state.settings));
 const cw=canvas.clientWidth,ch=canvas.clientHeight;
 const factor=cw&&ch?Math.max(1,96/cw,96/ch):1;
 const w=Math.round(cw*factor),h=Math.round(ch*factor),dt=Math.min(.10,Math.max(0,(now-last)/1000)),t=now/1000,epoch=Date.now(),musicFrame=dancePreview?MV.preview(epoch,previewMode):musicUI?.get(),musicBeat=MV.sample(musicFrame,epoch),environment=V.resolve(cfg,epoch);
 if(musicFrame?.playing&&musicFrame.settings.autoClub){environment.theme="rooftop";environment.environmentMode="full";}
 danceClock=MV.clock(danceClock,musicBeat?.locked?musicBeat:null,dt);
 clubEnergy+=( (musicBeat?.energy||0)-clubEnergy)*Math.min(1,dt*2.5);
 if(!overlay&&now-lastStatusAt>=1000){lastStatusAt=now;$("environmentStatus").textContent="Tema aktif: "+({garden:"Taman air mancur",palm:"Hutan sawit",battlefield:"Medan peperangan",rooftop:"Rooftop Club",mbg:"Desa · Dapur MBG",kopdes:"Desa · Kopdes",sd:"Desa · SD Negeri",village:"Desa klasik",beach:"Pantai klasik",city:"Kota malam klasik",snow:"Salju klasik"}[environment.theme])+(environment.environmentAuto?" (otomatis)":" (manual)");$("renderStatus").textContent=cfg.previewEnabled?"Preview: "+Math.round(paintCount*1000/Math.max(1,now-metricAt))+" FPS • kualitas "+perf.mode:"Preview dijeda; overlay tetap aktif.";metricAt=now;paintCount=0;}
 if((overlay||cfg.previewEnabled&&(previewInView||canvas.getBoundingClientRect().bottom>0&&canvas.getBoundingClientRect().top<innerHeight))&&w>50&&h>85){
  // Keep a full HD overlay sharp without spending four times the fill on high-DPI displays.
  const dpr=Math.min(devicePixelRatio||1,phone?1.5:2,Math.sqrt((phone?Math.min(680000,perf.pixels):perf.pixels)/(w*h))),pw=Math.round(w*dpr),ph=Math.round(h*dpr);
  if(canvasRatio!==dpr||canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.imageSmoothingEnabled=false;canvasRatio=dpr;labelDensity=dpr>=1.5?2:1;}
  const raid=R.visible(state.raid,epoch),announcement=P.announcementActive(state,epoch),party=announcement?null:P.active(state,epoch),visible=current(party,epoch);
  if(canvasPainted||visible.length||party||raid||environment.environmentMode!=="off")ctx.clearRect(0,0,w,h);
  canvasPainted=!!(visible.length||party||raid||environment.environmentMode!=="off");
  const living=LW.scene(w,h,environment),baseScale=Math.max(.45,Math.min((Number(state.settings.scale)||1)*1.35,h/105,w/75)),scale=living?Math.max(.22,Math.min(baseScale,living.unit*.9)):baseScale,ids=new Set(),draw=[],neighbors=[];
  for(const v of visible){ids.add(v.id);if(!positions.has(v.id))positions.set(v.id,{phase:Math.random()*6.28,ready:false,pose:{}});neighbors.push(positions.get(v.id));}
  for(const id of positions.keys())if(!ids.has(id))positions.delete(id);
  const spacing=state.settings.avatarSpacing,ground=!living&&environment.environmentMode!=="off"?V.bounds(w,h,scale):null;
   if(living){drawLiving.base(ctx,living,epoch/1000,perf,w,h);if(living.map.theme==="rooftop")MV.lights(ctx,living,musicFrame?.settings?.lights??25,clubEnergy,t,perf.mode);}else drawEnvironment(ctx,w,h,scale,environment,epoch/1000,perf);
  const crowd=spacing>0?{neighbors,count:visible.length,spacing,area:M.crowdArea(w,h,scale,visible.length,spacing)}:null;
  const layoutKey=announcement?[announcement.hostId,living?.key||"",w,h,scale,...[...ids].sort()].join("|"):"";if(layoutKey!==gatherKey){gatherKey=layoutKey;gatherLayout=announcement?P.announcementTargets(announcement.hostId,[...ids],w,h,scale,living,ground):null;}
  const clubIndices=new Map([...ids].sort().map((id,i)=>[id,i]));
   const partyIds=party?party.participants.filter(id=>ids.has(id)):[],partyIndices=new Map(partyIds.map((id,i)=>[id,i]));
  const partyAge=party?(epoch-party.startedAt)/1000:0,partyConfig=party?P.config(state.settings):null;
  const particles=party?.tier==="big"&&(partyConfig.balloonsEnabled||partyConfig.confettiEnabled)?P.particles(partyAge,w,h,party.startedAt):null;
  if(particles&&perf.mode!=="high"){particles.confetti=particles.confetti.slice(0,perf.mode==="low"?28:55);particles.balloons=particles.balloons.slice(0,perf.mode==="low"?3:6);}
  if(party)partyBackdrop(party,w,h,scale,partyAge,partyConfig,particles);
  for(const v of visible){
   const p=positions.get(v.id),oldVisualX=p.x,oldVisualY=p.y,visual=M.visualReaction(v,p,epoch),giftVisual=P.giftVisual(v,epoch),power=P.powerVisual(state,v,epoch),eventAge=visual?.age||0,celebrating=!!party&&(party.hostId===v.id||partyIndices.has(v.id)),age=giftVisual?giftVisual.age:power?power.age:celebrating?partyAge:eventAge,reaction=!!giftVisual||!!power||celebrating||!!visual,blocksWalk=!!giftVisual||!!power||celebrating||!!visual?.blocksWalk;
   const plan=living?.map.theme==='rooftop'&&!raid&&musicBeat?.locked&&musicFrame?.settings?.dance?MV.clubPlan(v.id,clubIndices.get(v.id),visible.length,danceClock):null;
    const chosen=MV.priority({gift:giftVisual,announcement:!!announcement&&!!gatherLayout?.has(v.id),power,party:celebrating,music:!!plan&&plan.mode!=='social',visual:visual?.action}),gathering=chosen==="announcement",first=!p.ready,clubMoving=chosen==="music";let musicDance=false;
   if((p.wasCelebrating||p.wasGathering)&&!celebrating&&!gathering){p.tx=p.x;p.ty=p.y;p.until=t+.4+Math.random()*1.3;p.crowdedSince=null;p.replanAt=t+1.5;}
   p.wasCelebrating=celebrating;p.wasGathering=gathering;
   if(living){
     if(clubMoving){LW.enter(p,living,t,neighbors,Math.random);const target=LW.toScreen(living,plan.x,plan.y),distance=Math.hypot(p.x-target.x,p.y-target.y);
      if(distance<=13*living.unit&&plan.mode==='dance'){musicDance=true;p.walking=false;p.worldRoute=[];p.worldPartyGoal=null;p.worldPartyGoalAt=0;p.tx=p.x;p.ty=p.y;p.walkSpeed=0;}
      else{const ox=p.x,oy=p.y;LW.toward(p,target,dt,t,living,scale,neighbors);p.walking=Math.hypot(p.x-ox,p.y-oy)>.05;if(!p.worldRoute?.length&&distance>13*living.unit&&t>=p.worldPartyGoalAt)p.worldPartyGoal=null;}
     }else if(celebrating||gathering)LW.enter(p,living,t,neighbors,Math.random);else LW.advance(p,dt,t,living,scale,blocksWalk||(!reaction&&t<(p.socialUntil||0)),neighbors);
    }
    else {p.worldKey=null;M.advance(p,dt,t,w,h,scale,gathering||musicDance||blocksWalk||(!reaction&&t<(p.socialUntil||0)),Math.random,celebrating?null:crowd);}
    const safeX=p.x,safeY=p.y;
   if(first&&state.settings.familiarityEnabled&&!celebrating&&!gathering){const near=P.familiarNear(v,positions);if(near){p.x=M.clamp(near.x+18,Math.min(w/2,26*scale),Math.max(w/2,w-26*scale));p.y=near.y;p.tx=p.x;p.ty=p.y;}}
   if(!celebrating&&!gathering&&visual?.action==="panic"){const edge=Math.min(w/2-1,Math.max(18,26*scale));p.x=M.clamp(p.x+Math.sin(eventAge*5)*dt*90,edge,w-edge);p.tx=p.x;p.ty=p.y;}
   if(gathering){const target=gatherLayout.get(v.id),ox=p.x,oy=p.y,oldGait=p.gait||0;if(living)LW.toward(p,target,dt,t,living,scale,neighbors);else P.move(p,target,dt,t);const dx=p.x-ox,dy=p.y-oy,d=Math.hypot(dx,dy);p.walking=d>.05;p.gait=oldGait+d/Math.max(4,26*scale);if(p.walking)p.dir=Math.abs(dx)>Math.abs(dy)?(dx<0?"left":"right"):(dy<0?"back":"front");}
   else if(celebrating&&!power&&!giftVisual){const target=P.target(party,v.id,partyIds,w,h,scale,age);if(living)LW.toward(p,target,dt,t,living,scale,neighbors);else P.move(p,target,dt,t);}
    if(living)LW.constrain(p,living,safeX,safeY);else if(ground)V.clampPosition(p,ground);
   if(p.walking&&Number.isFinite(oldVisualX)&&Number.isFinite(oldVisualY))p.visualDir=M.direction8(p.x-oldVisualX,p.y-oldVisualY,p.visualDir||p.dir);
   const celebration=celebrating?(party.hostId===v.id?(party.tier==="big"?(age<3?"peek":"coins"):party.tier==="medium"?"dance":"gift"):partyMoves[partyIndices.get(v.id)%partyMoves.length]):null;
   const action=chosen==="gift"?giftVisual.action:musicDance?"dance":clubMoving?(p.walking?"walk":"idle"):gathering?(p.walking?"walk":v.id===announcement.hostId?"chat":"idle"):giftVisual?.action||power?.action||celebration||(visual?.action||(p.walking?"walk":Number.isFinite(p.until)&&p.until-t>1.6&&Math.floor(t/12+p.phase)%5===0?"sit":"idle"));
   const pose=M.pose(action,gathering?(action==="walk"?(p.gait||0):t):reaction?age:action==="walk"?(p.gait||0):t,p.phase,p.pose),dir=musicDance?plan.dir:gathering?(p.walking?p.dir:v.id===announcement.hostId?"front":(()=>{const host=gatherLayout.get(announcement.hostId),dx=host.x-p.x,dy=host.y-p.y;return Math.abs(dx)>Math.abs(dy)*1.2?(dx<0?"left":"right"):(dy<0?"back":"front");})()):(power&&action===power.action&&action!=="supersaiyan")?(p.x<w*.52?"right":"left"):pose.turn||(blocksWalk?"front":p.dir);
   if(musicDance)MV.pose(pose,musicBeat,MV.variant(v.id,musicFrame.settings.danceMode,plan.beat),plan.beat);
   else if(action==="dance")MV.pose(pose,{energy:.85,bass:.4},MV.style(v.id),age*8/2.7);
   if(!musicDance&&visual&&!blocksWalk&&p.walking)M.locomotionPose(pose,M.pose("walk",p.gait||0,0,p.walkPose??={}),action);
   pose.talk=action==="chat"&&Math.floor(pose.frame/6)%2===0;pose.gesture=musicDance||(gathering?action==="chat"||action==="walk":reaction||action==="walk");pose.sitting=action==="sit"||action==="sleep";
   let mood="neutral";if(state.settings.expressions!==false){if(power&&action===power.action)mood="angry";else if(musicDance||giftVisual||celebrating||reaction&&happyActions.has(action))mood="happy";else if(action==="sleep")mood="sleepy";else if(action==="hearts")mood="love";else if(v.bubble&&epoch-v.bubbleAt<8500&&E.allowed(state,v,"bubble")){if(p.moodText!==v.bubble){p.moodText=v.bubble;p.bubbleMood=M.mood(v.bubble);}mood=p.bubbleMood;}}
   draw.push({v,p,x:p.x,y:p.y,pose,dir,action,mood,age,scale,giftVisual,power:action===power?.action?power:null,fixed:blocksWalk||gathering||musicDance,socialBusy:reaction||gathering||clubMoving,musicDance,clubBeat:plan?.beat});
  }
  const scene=announcement||raid?null:ambientSocial(draw,t,scale,party);
  if(scene){
   const {first,second,age}=scene;
   for(const [a,other] of [[first,second],[second,first]]){
    const delay=a===first?0:.38,elapsed=Math.max(0,age-delay);
    if(age<delay)continue;
    a.fixed=true;a.dir=a.x<=other.x?"right":"left";a.age=elapsed;
    a.action=a===first&&elapsed<.63?"wave":"joke";
    M.pose(a.action,elapsed,0,a.pose);a.pose.talk=false;a.pose.gesture=true;a.pose.sitting=false;
    if(state.settings.expressions!==false)a.mood=a.action==="joke"?"laugh":"happy";
   }
   second.fixed=true;
  }
  if(!party&&!announcement&&spacing>0){M.separate(draw,w,h,scale,spacing,dt);for(const a of draw){const p=positions.get(a.v.id),ox=p.x,oy=p.y;p.x=a.x;p.y=a.y;if(living)LW.constrain(p,living,ox,oy);else if(ground)V.clampPosition(p,ground);a.x=p.x;a.y=p.y;}}
  if(raid)RV.arrange(draw,raid,w,h,dt,epoch);else for(const a of draw){const q=a.p.raidPosition;if(q){const mix=1-Math.exp(-dt*7);q.x+=(a.x-q.x)*mix;q.y+=(a.y-q.y)*mix;if(Math.hypot(a.x-q.x,a.y-q.y)<1)delete a.p.raidPosition;else{a.x=q.x;a.y=q.y;}}}
  draw.sort((a,b)=>a.y-b.y);
   // Hero raid slots are presentation positions and may cross a tall foreground tree.
   let propCursor=living&&raid?.mlHeroMode?drawLiving.props(ctx,living,Infinity,0,epoch/1000):0;const powerLimit=perf.mode==="low"?3:perf.mode==="balanced"?5:8;const powered=new Set(draw.filter(a=>a.power).sort((a,b)=>a.power.age-b.power.age).slice(0,powerLimit).map(a=>a.v.id));
   const gifts=draw.filter(a=>a.giftVisual).sort((a,b)=>a.giftVisual.age-b.giftVisual.age);
   const fxBudget=perf.mode==="low"?4:8,fullGiftFx=new Set(gifts.slice(0,fxBudget).map(a=>a.v.id));
   for(const a of draw){
    if(living)propCursor=drawLiving.props(ctx,living,a.y,propCursor,epoch/1000);
   const {v,x,y,dir,action,mood,age}=a,pose=M.blendPose(a.p,a.pose,action,dt,a.p.walking&&!a.fixed);
   if(environment.environmentShadow)V.shadow(ctx,x,y,scale,pose.air);
   if(a.giftVisual){a.giftPose=pose;if(fullGiftFx.has(v.id))G.paintBack(ctx,a,perf);}
   if(powered.has(v.id))powerBack(a,perf);const gold=a.power?.gold?M.powerPhase(a.power.action,a.power.age).gold:0;
   ctx.save();ctx.translate(Math.round(x*dpr)/dpr,Math.round(y*dpr)/dpr);ctx.scale(a.scale,a.scale);
   // New full-frame assets for standard outfits; preserve custom/earned costumes and power renderer.
   const remake=state.settings.remakeSprites!==false&&!state.atlas&&!gold&&!a.power;
   const renderDir=!a.raidClip&&!a.fixed&&['walk','idle','chat','hearts'].includes(action)?a.p.visualDir||dir:dir;
   const clip=a.raidClip==='walk'?SF.choose('walk',renderDir):a.raidClip||SF.choose(action,renderDir,a.musicDance?MV.variant(v.id,musicFrame.settings.danceMode,danceClock):MV.style(v.id));
   const phase=a.raidClip?a.raidPhase:a.musicDance?(a.clubBeat||0)/8:action==='walk'?(a.p.gait||0):action==='idle'?t/2: /^giftfx/.test(action)?Math.min(.999,age/3.6):Math.min(.999,age/({dance:2.7,jump:1,chat:1.25,wave:1.35,cheer:1.7,clap:1.5,spin:2,sit:2.1,sleep:2.7,panic:1.6,skill:0.9}[action]||2.5));
   // Raid battle frames are used for standard avatars; legacy costume/power paths remain available.
   const useHero=ML.pickFor(v,state.settings)!==null;
   if(a.raidTilt&&!useHero){ctx.translate(-Math.sin(a.raidTilt)*13,0);ctx.rotate(a.raidTilt);}
   const battle=a.raidClip==='walk'?M.pose('walk',a.raidPhase):a.raidClip?SF.battlePose(a.raidClip,a.raidPhase):null;
   const hero=useHero?ML.draw(ctx,v,a.raidClip||action,renderDir,phase,epoch/1000,a.p.raidAttackCount,state.settings):null;
   if(hero){a.mlPainted=true;a.mlRelease=hero.release;a.mlCombinedVfx=hero.combinedVfx;}
   let painted=!!hero||remake&&SF.drawRig(ctx,v,battle||pose,renderDir,a.raidClip==='hurt'?'sad':a.raidClip==='victory'?'happy':mood,a.raidClip||action,phase,W);
   if(!painted&&localMode&&remake&&(v.outfit??v.base)===v.base&&!W.selectedAccessory(v)&&!a.musicDance)painted=SF.draw(ctx,v.base,clip,phase,a.raidClip&&dir==='left');
   if(!painted&&a.raidClip&&!a.giftVisual&&!a.power){sprite(v,false,false,battle||pose,dir,mood,gold);}
   else if(!painted) sprite(v,false,false,pose,dir,mood,gold);ctx.restore();

   if(a.raidClip){if(!a.mlCombinedVfx)RV.slash(ctx,a,epoch,perf.mode);RV.health(ctx,a);}
   else if(raid&&a.raidHp!=null)RV.health(ctx,a);
   if(!a.musicDance&&!a.raidClip)effects(action,x,y,age,scale);
   }
   if(living){drawLiving.props(ctx,living,Infinity,propCursor,epoch/1000);if(!raid&&!party&&!announcement){
     const testing=!overlay&&visitPreview?.theme===environment.theme&&epoch-visitPreview.start<12000;
     const age=testing?(epoch-visitPreview.start)/1000:LW.visitAt(environment.theme,epoch);
     if(age!==null)drawLiving.visit(ctx,living,age,draw);
    }
    drawLiving.finish(ctx,living,environment,epoch/1000,perf);}
   for(const a of draw)if(powered.has(a.v.id)&&!a.raidTarget)powerFront(a,perf,w);
   for(const a of gifts){if(fullGiftFx.has(a.v.id))giftEffects(a,perf);else giftFallback(a);}
   if(dancePreview)text(fitLabel("DEMO DANCE"+(previewGift?" + GIFT":"")+" • "+(previewMode<0?"AUTO":MV.danceNames[previewMode]),Math.max(60,w-30),12),w/2,20,12,"#e2cbff");
   for(const {v,x,y} of draw){let ly=y+8;if(state.settings.showNickname&&v.name){text(fitLabel(v.name,105,10),x,ly,10);ly+=11;}
   if(state.settings.showUsername!==false){text(fitLabel("@"+v.username.replace(/^@/,""),105,10),x,ly,10,"#e0e5ef");ly+=13;}text((v.roles.includes("host")?"HOST · ":"")+"Lv. "+v.level,x,ly,10,"#ffdb83");if(state.settings.showTitles&&P.title(v))text(P.title(v),x,ly+11,9,"#c9b3ff");
  }
  if(party)partyFront(party,w,partyConfig,particles);
  if(raid){RV.paint(ctx,raid,w,h,epoch,perf.mode);for(const a of draw){if(a.raidClip)RV.ranged(ctx,a,perf.mode);if(powered.has(a.v.id)&&a.raidTarget)powerFront(a,perf,w);}}
  const stats=drawBubbles(draw,w,h,epoch);
  if(announcement&&!raid){const host=state.viewers[announcement.hostId];if(host?.bubble)text(fitLabel("HOST: "+host.bubble,Math.max(60,w-30),13),w/2,20,13,"#ffdb83");}
  if(!overlay&&$("capacity")){let label=draw.length+" avatar · "+stats.shown+" komentar tampil · "+stats.waiting+" menunggu"+(party?" · Pesta "+party.tier:"");if($("capacity").textContent!==label)$("capacity").textContent=label;}
  failures=0;paintCount++;if(cfg.renderQuality==="auto")budget=V.frameBudget(budget,performance.now()-started,gap,now);
 }if(!overlay&&galleryDirty&&$("styleGallery").offsetWidth)renderGallery();last=now;requestAnimationFrame(frame);}
 let tableInView=true,tableDirty=false,tableTimer=null;
 function scheduleTable(){
  tableDirty=true;if(!tableInView||tableTimer!==null)return;
  tableTimer=setTimeout(()=>{tableTimer=null;if(tableDirty&&tableInView&&!$("viewers").contains(document.activeElement))renderTable();},250);
 }
 if(!overlay){
  const table=$("viewers");
  if(typeof IntersectionObserver==="function")new IntersectionObserver(([entry])=>{tableInView=entry.isIntersecting;if(tableInView&&tableDirty)scheduleTable();}).observe(table.closest("section"));
  table.addEventListener("focusout",()=>{if(tableDirty)scheduleTable();});
 }
 let viewerPage=0;
 function renderTable(){
  if(overlay)return;
  tableDirty=false;
  const tbody=$("viewers");tbody.replaceChildren();
  const page=studioViewerPage(state,$('viewerSearch').value,viewerPage,localDashboard?L.keepLocalViewer:null);
  viewerPage=page.index;
  $('viewerPage').hidden=page.total<=page.size;
  $('viewerPrev').disabled=viewerPage===0;
  $('viewerNext').disabled=viewerPage+1>=page.pages;
  $('viewerRange').textContent=(viewerPage*page.size+1)+'–'+(viewerPage*page.size+page.rows.length)+' dari '+page.total;
  for(const v of page.rows){let tr=document.createElement("tr");const cell=()=>{let c=document.createElement("td");tr.append(c);return c};let name=document.createElement("input");name.value=v.name;name.maxLength=32;name.setAttribute("aria-label","Julukan "+v.username);name.onchange=()=>{v.name=E.clean(name.value,32)||v.username;publish();};cell().append(name);cell().textContent="@"+v.username.replace(/^@/,"");const levelCell=cell();if(localMode){const input=document.createElement("input"),save=document.createElement("button");input.type="number";input.min="1";input.max="10000";input.step="1";input.value=v.level;input.style.width="78px";input.setAttribute("aria-label","Level "+v.username);save.type="button";save.textContent="Simpan";save.onclick=()=>{const n=Number(input.value);if(!Number.isSafeInteger(n)||n<1||n>10000){status("Level harus 1 sampai 10000.");return;}if(n<v.level&&!confirm("Turunkan level @"+v.username+" dari "+v.level+" ke "+n+"?"))return;if(E.setLevel(state,v.id,n)){publish();status("Level @"+v.username+" diatur ke "+n+". Menyimpan ke data lokal…");}};levelCell.append(input,save);}else levelCell.textContent=v.level;let gender=document.createElement("select");for(let g of ["male","female"]){let o=new Option(g==="male"?"Cowok":"Cewek",g);gender.add(o);}gender.value=v.gender;gender.onchange=()=>{v.gender=gender.value;const old=v.outfit;v.base=v.base%15+(v.gender==="female"?15:0);v.outfit=old>=30&&E.outfits(v).includes(old)?old:v.base;publish()};cell().append(gender);let outfit=document.createElement("select");for(let id of E.outfits(v))outfit.add(new Option(W.outfitName(id),String(id)));outfit.value=String(v.outfit>34&&v.outfit<60?34:v.outfit);outfit.onchange=()=>{let n=Number(outfit.value);if(E.outfits(v).includes(n)){v.outfit=n;delete v.style;publish()}};const wardrobeCell=cell();wardrobeCell.append(outfit);if(localMode){const style=document.createElement("select");style.setAttribute("aria-label","Style "+v.username);style.add(new Option("Original","0"));for(const s of C.unlocked(v))style.add(new Option(s.name+" (#"+s.id+")",String(s.id)));style.value=String(C.current(v)?.id||0);style.onchange=()=>{if(C.choose(v,Number(style.value)))publish();};wardrobeCell.append(style);const details=document.createElement("details"),summary=document.createElement("summary");summary.textContent="Mix & match";details.append(summary);for(const slot of C.slots){const select=document.createElement("select"),label=document.createElement("label");label.textContent=slot+" ";select.add(new Option("Default","-1"));select.add(new Option("Off","0"));for(const x of C.items[slot].filter(x=>C.allowed(v,x)))select.add(new Option(x.name,String(x.id)));select.value=String(v.gear&&Object.hasOwn(v.gear,slot)?v.gear[slot]:-1);select.onchange=()=>{if(C.setGear(v,slot,Number(select.value)))publish();};label.append(select);details.append(label);}wardrobeCell.append(details);}let accessory=document.createElement("select");accessory.add(new Option("Otomatis","0"));accessory.add(new Option("Nonaktif","-1"));for(let n=1;n<=W.accessoryLevel(v);n++)accessory.add(new Option(W.accessoryName(n),String(n)));accessory.value=String(v.accessory??0);accessory.onchange=()=>{v.accessory=Number(accessory.value);publish()};cell().append(accessory);let hide=document.createElement("input");hide.type="checkbox";hide.checked=!v.hidden;hide.setAttribute("aria-label","Tampilkan "+v.username);hide.onchange=()=>{v.hidden=!hide.checked;publish()};cell().append(hide);tbody.append(tr)}}
 const roleNames={all:"Semua",follower:"Follower",friend:"Teman",moderator:"Moderator",subscriber:"Subscriber",trusted:"Pilihan streamer",host:"Host LIVE"};
 function renderSettings(){if(overlay)return;const packs=ML.packConfig(state.settings);$("mlHeroMode").checked=packs.ml;if($("packClassic"))$("packClassic").checked=packs.classic;for(const p of ML.packs){const el=$("pack_"+p.id);if(el)el.checked=p.ready&&!!packs[p.id];}for(const id of ['wardrobeGender','wardrobeTier'])$(id).onchange=()=>{galleryDirty=true;renderGallery();};if(localMode||accountMode||account.mode==='demo'){const rc=R.config(state.settings);for(const k of Object.keys(R.defaults)){const el=$(k);if(typeof rc[k]==='boolean')el.checked=rc[k];else el.value=rc[k];}}const environment=V.config(state.settings);for(const k of Object.keys(V.defaults)){const el=$(k);if(typeof environment[k]==="boolean")el.checked=environment[k];else el.value=environment[k];}const root=$("permissions");root.replaceChildren();for(let k of ["avatar","bubble"]){let field=document.createElement("fieldset"),legend=document.createElement("legend");legend.textContent=k==="bubble"?"Bubble chat":k.toUpperCase();field.append(legend);for(let role of E.roles.filter(r=>r!=="host")){let label=document.createElement("label"),c=document.createElement("input");c.type="checkbox";c.checked=state.settings[k].includes(role);c.onchange=()=>{let s=new Set(state.settings[k]);c.checked?s.add(role):s.delete(role);state.settings[k]=[...s];publish()};label.append(c," "+roleNames[role]);field.append(label)}root.append(field)}$("blockedWords").value=(state.settings.blockedWords||[]).join(", ");$("giftReward").value=state.settings.giftRewardCoins??100;$("scale").value=state.settings.scale;$("limit").value=state.settings.limit;$("avatarTimeout").value=Math.round((state.settings.avatarTimeout||60000)/1000); $("spacing").value=state.settings.spacing??6;$("expressions").checked=state.settings.expressions!==false;$("avatarSpacing").value=M.spaceValue(state.settings.avatarSpacing);$("avatarSpacingValue").textContent=M.spaceValue(state.settings.avatarSpacing)+"%";$("nickname").checked=!!state.settings.showNickname;$("username").checked=state.settings.showUsername!==false;const config=P.config(state.settings);for(const k of Object.keys(P.defaults)){if(typeof config[k]==="boolean")$(k).checked=config[k];else $(k).value=config[k];}}
 function event(type,extra={}){if(liveConnection){status("Putuskan mode LIVE sebelum menggunakan simulator.");return;}let username=E.clean($("user").value,40).replace(/^@/,"");if(!username){status("Masukkan username.");return}let role=$("role").value;let r=E.apply(state,{type,id:"demo:"+username.toLowerCase(),username,roles:role?[role]:[],message:$("msg").value,...extra});if(r.ignored){status("Viewer sudah keluar. Tekan Masuk untuk kembali.");return;}let ok=publish(r.speech,r.viewer);if(ok)status("Event simulasi: "+type);}
 if(!overlay){
  $("liveConnect").onclick=()=>{const host=L.creator($("liveHost").value),jwt=$("liveJWT").value.trim();startLive(host,jwt);$("liveJWT").value="";};
  $("liveDisconnect").onclick=stopLive;
  $("liveCopy").onclick=async()=>{const host=L.creator($("liveHost").value),jwt=$("liveJWT").value.trim();if(!L.validCreator(host)||jwt.length<20||jwt.length>4096){$("liveStatus").textContent="Masukkan username dan JWT terbatas sebelum membuat link.";return;}const u=new URL("?overlay=1",location.href);u.hash=new URLSearchParams({live:host,jwt,settings:JSON.stringify(L.settings(state.settings))}).toString();try{await navigator.clipboard.writeText(u.href);$("liveStatus").textContent="Link pribadi disalin. Jangan bagikan; masukkan langsung ke LIVE Studio."; $("liveJWT").value="";}catch{$("liveStatus").textContent="Clipboard gagal. Gunakan browser yang mendukung clipboard."; }};
  $("studioTest").onclick=async()=>{const u=new URL("?overlay=1&test=1",location.href);try{await navigator.clipboard.writeText(u.href);$("liveStatus").textContent="Link uji Studio disalin (simulator, tanpa token).";}catch{$("liveStatus").textContent=u.href;}};
  $("cloudConnect").onclick=connectCloud;if(!localMode)fetch("/api/room?health=1",{cache:"no-store"}).then(r=>r.json()).then(r=>{$("dbHealth").textContent=r.connected?"Database Supabase online":r.configured?"Database tidak merespons":"Database belum dikonfigurasi";}).catch(()=>{$("dbHealth").textContent="Status database belum diketahui";});$("cloudPush").onclick=()=>{if(!cloud.key){cloudStatus("Hubungkan cloud dulu.");return;}queueCloud()};$("cloudDisconnect").onclick=()=>{cloud.key="";clearTimeout(cloud.timer);cloud.timer=null;cloud.pending=false;cloudStatus("Cloud terputus.")};$("cloudCopy").onclick=async()=>{let token=$("overlayKey").value.trim();if(token.length<32&&cloud.key){try{const r=await requestCloud(cloud.key,"GET",undefined,"/api/room?link=1");token=r.overlayKey||"";}catch{cloudStatus("Gagal membuat link. Hubungkan cloud kembali.");return;}}if(token.length<32){cloudStatus("Hubungkan cloud dahulu atau masukkan overlay key.");return;}const u=new URL("?overlay=1",location.href);u.hash=new URLSearchParams({key:token}).toString();try{await navigator.clipboard.writeText(u.href);cloudStatus("Link overlay Supabase disalin. Tempel ke LIVE Studio; jangan bagikan ke publik.");$("overlayKey").value="";}catch{cloudStatus("Clipboard gagal; gunakan browser yang mendukung clipboard.");}};
  const labels=document.createElement("div");labels.innerHTML='<label><input id="nickname" type="checkbox"> Tampilkan julukan avatar (opsional)</label><label><input id="username" type="checkbox"> Tampilkan username TikTok</label>'; $("permissions").after(labels);
  for(let [label,type,extra] of [["Masuk","join",{}],["Komentar","chat",{}],["Senang 😊","chat",{message:"Aku senang 😊"}],["Love ❤️","chat",{message:"Love ❤️"}],["Kaget 😱","chat",{message:"Kaget 😱"}],["Ngantuk 😴","chat",{message:"Ngantuk 😴"}],["Sedih 😢","chat",{message:"Aku sedih 😢"}],["Tertawa 😂","chat",{message:"Wkwk 😂"}],["Marah 😡","chat",{message:"Kesal 😡"}],["Tap ×20","like",{count:20}],["Gift kecil","gift",{coins:1}],["Dance","gift",{coins:30}],["Lambaikan tangan","chat",{message:"!wave"}],["Lompat","chat",{message:"!jump"}],["Sorak","chat",{message:"!cheer"}],["Tepuk tangan","chat",{message:"!clap"}],["Putar","chat",{message:"!spin"}],["Duduk","chat",{message:"!sit"}],["Tidur","chat",{message:"!sleep"}],["Panik lucu","chat",{message:"!panic"}],["Super Saiyan","chat",{message:"!ssj"}],["Kamehameha","chat",{message:"!kamehameha"}],["Rasengan","chat",{message:"!rasengan"}],["Chidori","chat",{message:"!chidori"}],["Genkidama","chat",{message:"!genkidama"}],["Serious Punch","chat",{message:"!seriouspunch"}],["Hollow Purple","chat",{message:"!hollowpurple"}],["Red Hawk","chat",{message:"!redhawk"}],["Kembali normal","chat",{message:"!normal"}],["Hujan koin","gift",{coins:100}],["Kepala besar","gift",{coins:1000}],["Follow","follow",{}],["Keluar","leave",{}]]){let b=document.createElement("button");b.textContent=label;b.onclick=()=>event(type,extra);$("events").append(b)}
  $("seed").onclick=()=>{if(liveConnection){status("Putuskan mode LIVE sebelum simulasi.");return;}["rizkygaming","nabila","dimas","adit","luna","bima","kiki","hana"].forEach((username,i)=>E.apply(state,{id:"demo:"+username,type:"join",username,roles:["follower"]}));publish();};
  $("crowd").onclick=()=>{if(liveConnection){status("Putuskan mode LIVE sebelum simulasi.");return;}for(let i=0;i<30;i++){const username="pixel"+String(i+1).padStart(2,"0");const v=E.apply(state,{id:"demo:"+username,type:"join",username,roles:["follower"]}).viewer;v.base=i;v.gender=i<15?"male":"female";v.outfit=i;}publish();status("30 avatar demo dibuat; kapasitas tampilan mengikuti layar.");};
  $("chatCrowd").onclick=()=>{if(liveConnection){status("Putuskan mode LIVE sebelum simulasi.");return;}for(let i=0;i<12;i++){const username="chat"+String(i+1).padStart(2,"0"),id="demo:"+username;E.apply(state,{id,type:"join",username,roles:["follower"]});E.apply(state,{id,type:"chat",username,roles:["follower"],message:["Halo bang! 😊","Wkwk lucu 😂","Aku sedih 😢","Mabar yuk!","Semangat! ❤️","GG banget!"][i%6]});}publish();status("12 komentar demo — bubble yang belum muat menunggu.");};
  const link=()=>new URL("?overlay=1",location.href).href;$("open").onclick=()=>window.open(link(),"_blank","noopener");$("copy").onclick=async()=>{try{await navigator.clipboard.writeText(link());status("Link demo disalin")}catch{status(link())}};
  for(let [id,k,parse] of [["blockedWords","blockedWords",x=>x.value.split(",").map(w=>E.clean(w,40)).filter(Boolean).slice(0,100)],["giftReward","giftRewardCoins",x=>Math.max(1,Math.min(100000,Math.floor(Number(x.value)||100)))],["scale","scale",x=>Math.max(.5,Math.min(2,Number(x.value)||1))],["limit","limit",x=>Math.max(1,Math.min(100,Math.floor(Number(x.value)||24)))],["avatarTimeout","avatarTimeout",x=>Math.max(30,Math.min(600,Math.floor(Number(x.value)||60)))*1000],["spacing","spacing",x=>Math.max(0,Math.min(40,Number(x.value)||0))],["avatarSpacing","avatarSpacing",x=>M.spaceValue(x.value)],["expressions","expressions",x=>x.checked],["nickname","showNickname",x=>x.checked],["username","showUsername",x=>x.checked]])$(id).onchange=()=>{state.settings[k]=parse($(id));if(id==="avatarSpacing")$("avatarSpacingValue").textContent=state.settings[k]+"%";publish()};
  $('viewerSearch').oninput=()=>{viewerPage=0;renderTable();};
  $('viewerPrev').onclick=()=>{viewerPage--;renderTable();};
  $('viewerNext').onclick=()=>{viewerPage++;renderTable();};
  $("partyTest").onclick=()=>{if(liveConnection){status("Putuskan mode LIVE sebelum simulasi.");return;}const names=["pesta_host","pesta_ani","pesta_budi","pesta_citra","pesta_dedi","pesta_eka","pesta_fani","pesta_gilang"];for(const username of names)E.apply(state,{id:"demo:"+username,type:"join",username,roles:["follower"]});E.apply(state,{id:"demo:pesta_host",type:"gift",username:"pesta_host",coins:Math.max(P.config(state.settings).bigPartyMinCoins,P.config(state.settings).partyMinCoins),roles:["follower"]});publish();status("Simulasi pesta gift besar — bukan gift sungguhan.");};
  $("partyStop").onclick=()=>{state.party=null;publish();status("Pesta dihentikan.");};
   $("giftFxTest").onclick=()=>{if(liveConnection){status("Putuskan LIVE sebelum simulasi gift.");return;}const mode=Number($("giftFxPreview").value);const username="gift_preview",id="demo:"+username;if(state.viewers[id]?.departed)E.apply(state,{id,type:"join",username,roles:["follower"]});E.apply(state,{id,type:"gift-preview",username,roles:["follower"],giftMode:mode});publish();status("Simulasi "+P.giftModes[mode]+" — tanpa XP atau koin gift.");};
  for(const k of Object.keys(P.defaults))$(k).onchange=()=>{state.settings[k]=typeof P.defaults[k]==="boolean"?$(k).checked:Number($(k).value);state.settings={...state.settings,...P.config(state.settings)};if(!state.settings.partyEnabled)state.party=null;if(k==="powerEnabled"&&!state.settings.powerEnabled)for(const v of Object.values(state.viewers))delete v.powerFx;if(k==="familiarityEnabled"&&!state.settings.familiarityEnabled)for(const v of Object.values(state.viewers))delete v.familiar;renderSettings();publish();};
  $("clearDemo").onclick=()=>{for(const [id,v] of Object.entries(state.viewers))if(id.startsWith("demo:"))E.apply(state,{id,type:"leave"});publish();status("Avatar demo dibersihkan. Level dan XP tetap tersimpan.");};
  $("levelPreview").onclick=()=>{if(liveConnection){status("Putuskan mode LIVE sebelum simulasi.");return;}for(let i=0;i<12;i++){const gender=i<6?"male":"female",lv=[1,10,20,30,40,50][i%6],username="style_"+(gender==="male"?"m":"f")+"_"+lv,id="demo:"+username;const v=E.apply(state,{id,type:"join",username,roles:["follower"]}).viewer;v.base=gender==="male"?1:15;v.gender=gender;v.xp=12*(lv-1)**2;v.level=lv;v.outfit=lv===1?v.base:29+lv/10;v.accessory=0;v.action="idle";}publish();status("12 avatar demo dengan level 1–50. Data viewer lain tidak diubah.");};
  $("resetAtlas").onclick=()=>{state.atlas="";$("atlas").value="";atlasSource="";syncAtlas();publish();status("30 avatar bawaan dan ekspresi pixel aktif.");};
  $("atlas").onchange=()=>{const file=$("atlas").files[0];if(!file||file.type!=="image/png"||file.size>112482){status("Pilih atlas PNG maksimal 110 KB");return}let reader=new FileReader();reader.onload=()=>{if(typeof reader.result!=='string'||reader.result.length>150000){status('Berkas atlas terlalu besar untuk disimpan. Gunakan PNG di bawah 110 KB.');return;}let im=new Image();im.onload=()=>{if(im.width!==360||im.height!==88){status("Atlas harus 360 × 88");return}state.atlas=reader.result;if(publish())status("Atlas 30 karakter dimuat")};im.onerror=()=>status("PNG tidak valid");im.src=reader.result};reader.readAsDataURL(file)};
  if($("visitTest"))$("visitTest").onclick=()=>{
   const env=V.resolve(state.settings);
   if(!['mbg','kopdes','sd','palm'].includes(env.theme)||!['full','light'].includes(env.environmentMode)||!env.previewEnabled){
    status('Aktifkan pratinjau dan pilih Dapur MBG, Kopdes, SD Negeri atau Hutan Sawit di mode Dunia (bagian bawah) atau Dunia penuh.');return;
   }
   if(R.visible(state.raid,Date.now())||P.active(state,Date.now())||P.announcementActive(state,Date.now())){status('Tunggu sampai event utama selesai.');return;}
   visitPreview={theme:env.theme,start:Date.now()};status('Uji kunjungan 12 detik di pratinjau saja.');
  };
  for(const k of Object.keys(V.defaults))$(k).onchange=()=>{const el=$(k);state.settings={...state.settings,...V.config({...state.settings,[k]:typeof V.defaults[k]==="boolean"?el.checked:el.value,...(k==="environmentTheme"?{environmentAuto:false}:{})})};if(k==="environmentTheme")$("environmentAuto").checked=false;if(k==="previewEnabled"&&!state.settings.previewEnabled)ctx.clearRect(0,0,canvas.clientWidth,canvas.clientHeight);publish();};
  renderSettings();renderTable();
  if(localMode){
   const section=$("liveConnect").closest("section");
   section.querySelector("p").textContent="Masukkan username TikTok yang sedang LIVE. Bridge berjalan di PC ini, tanpa login atau API key berbayar.";
   section.querySelector("p:last-child").textContent="Di TikTok LIVE Studio, pilih Add source → Link dan tempel link overlay. Biarkan dashboard terbuka saat LIVE. Hanya karakter follower yang disimpan.";
   document.querySelector(".notice").textContent="Viewer Euy Local beta • TikTok-Live-Connector tidak resmi. Koneksi gratis bergantung pada ketersediaan signing.";
   $("liveJWT").closest("label").hidden=true;$("liveCopy").hidden=true;$("cloudConnect").closest("section").hidden=true;
   const hostInput=$("liveHost"),hostStorage="viewer-euy:local:username";
   try{hostInput.value=localStorage.getItem(hostStorage)||"";}catch{}
   $("liveConnect").textContent="Hubungkan LIVE";$("liveConnect").onclick=()=>{if(serverStopping||serverStopped)return;const host=L.creator(hostInput.value);if(!L.validCreator(host)){$("liveStatus").textContent="Username TikTok tidak valid.";return;}if(liveConnection){$("liveStatus").textContent="Putuskan koneksi sebelum menghubungkan kembali.";return;}if(!cloud.key){$("liveStatus").textContent="Bridge belum siap. Muat ulang halaman.";return;}try{localStorage.setItem(hostStorage,host);}catch{}startLocal(host);};
   hostInput.addEventListener("keydown",event=>{if(event.key==="Enter"){event.preventDefault();$("liveConnect").click();}});
   $("serverControl").hidden=false;$("serverStatus").textContent="Server lokal aktif";
    $("stopServer").onclick=async()=>{
     if(serverStopping||serverStopped||!confirm("Simpan progres ke disk lalu matikan server Viewer Euy? LIVE dan overlay akan berhenti."))return;
     const btn=$("stopServer");serverStopping=true;btn.disabled=true;$("liveConnect").disabled=true;
     try{
      stopLive();
      document.querySelector('main').inert=true;
      const version=await localWriter.drain();
      await localRequest('/local/shutdown',{version});
      clearInterval(heartbeat);localWriter.close();musicUI?.stop();
      cloud.key="";serverStopped=true;
      ctx.clearRect(0,0,canvas.clientWidth,canvas.clientHeight);
      $("liveStatus").textContent="LIVE dihentikan";
      $("serverStatus").textContent="Shutdown diterima. Buka pintasan Viewer Euy untuk menyalakan kembali.";
      for(let i=0;i<6;i++){
       await new Promise(r=>setTimeout(r,500));
       try{await fetch("/local/health",{cache:"no-store",signal:AbortSignal.timeout(1200)});}
       catch{$("serverStatus").textContent="Server lokal tidak merespons (berhenti). Buka pintasan Viewer Euy untuk menyalakan kembali.";break;}
      }
     }catch(e){$("serverStatus").textContent="Shutdown belum dikonfirmasi: "+e.message+". Periksa penyimpanan dan muat ulang jika server masih berjalan.";btn.disabled=false;$("liveConnect").disabled=false;}
     finally{serverStopping=false;document.querySelector("main").inert=false;}
    };
    const localLink=location.origin+"/?overlay=1&local=1#tiktok.studio";
   const testLink=location.origin+"/?overlay=1&test=1&local=1#tiktok.studio";
   async function copyStudioLink(url,message){try{await navigator.clipboard.writeText(url);status(message);}catch{window.prompt("Salin URL untuk TikTok LIVE Studio",url);}}
   $("open").onclick=()=>window.open(localLink,"_blank","noopener");
   $("copy").textContent="Salin link TikTok LIVE Studio";
   $("copy").onclick=()=>copyStudioLink(localLink,"Link TikTok LIVE Studio disalin.");
   $("studioTest").onclick=()=>copyStudioLink(testLink,"Link simulasi Studio disalin.");
   if(localRow){
    let stale=!!(state.party||state.announcement||baseline?.raid);
    for(const v of Object.values(state.viewers)){if(v.active)stale=true;v.active=false;}
    state.party=null;state.announcement=null;
    if(stale||state.revision>(baseline?.revision||0))publish();
    else status('Dashboard lokal siap • v'+cloud.version);
   }
  }
  if(accountMode){
   $("accountTools").hidden=false;$("accountIdentity").textContent=account.user.email||"Akun Viewer Euy";$("accountLogout").onclick=async()=>{const btn=$("accountLogout");btn.disabled=true;try{stopLive();clearTimeout(cloud.timer);cloud.timer=null;const deadline=Date.now()+15000;while(cloud.busy&&Date.now()<deadline)await new Promise(r=>setTimeout(r,100));if(!cloud.busy&&cloud.key&&cloud.pending)await flushCloud();if(cloud.busy||cloud.pending){if(!confirm("Perubahan belum tersimpan ke cloud. Keluar tanpa menunggu penyimpanan?"))return;}await ViewerAccount.logout();}finally{btn.disabled=false;}};$("liveHost").value=account.row.username||"";$("liveJWT").closest("label").hidden=true;const liveSection=$("liveConnect").closest("section");liveSection.querySelector("p").textContent="Masukkan username TikTok akun yang kamu gunakan untuk LIVE. Tidak perlu memasukkan token atau password TikTok.";document.querySelector(".notice").textContent="Alpha 0.9 beta • LIVE dan penyimpanan akun masih dalam pengujian. Dashboard harus tetap terbuka saat streaming.";$("liveCopy").hidden=true;$("liveCopy").closest("section").querySelector("p:last-child").textContent="Masukkan username TikTok milikmu lalu tekan Hubungkan. Dashboard menerima event LIVE dan menyimpan progres di akunmu. Biarkan dashboard terbuka selama LIVE.";$("liveConnect").textContent="Hubungkan LIVE";$("cloudConnect").closest("section").hidden=true;$("events").closest("section").hidden=true;for(const id of ["seed","crowd","chatCrowd","levelPreview","clearDemo","partyTest"])$(id).hidden=true;$("studioTest").hidden=true;
   const linkKey="ve:overlay:"+account.user.id;let link=sessionStorage.getItem(linkKey)||"";let linking=false;
   async function copyAccountLink(rotate=false,open=false){if(linking)return;linking=true;try{if(rotate&&!confirm("Link lama tidak berlaku lagi. Buat ulang link?"))return;if(rotate||!link){if(cloud.busy)throw Error("Penyimpanan sedang berjalan. Coba lagi sebentar.");if(cloud.pending){clearTimeout(cloud.timer);cloud.timer=null;await flushCloud();if(cloud.pending||!cloud.key)throw Error("Data belum tersimpan; periksa sinkronisasi akun.");}const d=await ViewerAccount.request("link","POST",{});const u=new URL("?overlay=1&account=1",location.href);u.hash=new URLSearchParams({key:d.overlayKey}).toString();link=u.href;sessionStorage.setItem(linkKey,link);}if(open){window.open(link,"_blank","noopener");return}try{await navigator.clipboard.writeText(link);cloudStatus("Link overlay pribadi disalin.");}catch{window.prompt("Salin link overlay pribadi berikut:",link);}}catch(e){cloudStatus("Gagal: "+e.message);}finally{linking=false;}}
   $("accountOverlayCopy").onclick=()=>copyAccountLink();$("accountOverlayRotate").onclick=()=>copyAccountLink(true);$("open").onclick=()=>copyAccountLink(false,true);$("copy").onclick=()=>copyAccountLink();$("copy").textContent="Salin link overlay";
   let connecting=false;$("liveConnect").onclick=async()=>{if(connecting)return;if(!cloud.key){$("liveStatus").textContent="Sinkronisasi akun berhenti. Muat ulang setelah memeriksa data lokal.";return;}connecting=true;$("liveConnect").disabled=true;try{$("liveStatus").textContent="Menyiapkan koneksi LIVE...";const host=L.creator($("liveHost").value);if(!L.validCreator(host))throw Error("Masukkan username TikTok yang valid.");const r=await ViewerAccount.request("connect","POST",{username:host});startLive(r.username,r.jwt);}catch(e){$("liveStatus").textContent=e.message;}finally{connecting=false;$("liveConnect").disabled=false;}};
   cloudStatus("Akun terhubung • data tersimpan otomatis");if(!account.user.liveConfigured)$("liveStatus").textContent="Koneksi LIVE sedang disiapkan pengelola; akun dan pengaturan dapat digunakan.";if(!account.row.state)publish();
  }
 }
 if(!overlay&&(localMode||accountMode||account.mode==='demo')){
  $('raidTools').hidden=false;let nextRaid=0;
  const spawnRaid=()=>{if(!liveConnection||!cloud.key){status('Hubungkan LIVE dulu; gunakan Uji raid untuk simulasi.');return false;}const ok=R.spawn(state,crypto.randomUUID(),Date.now());if(ok){publish();status('World Boss muncul!');}else status('Aktifkan raid atau tunggu event sebelumnya selesai.');return ok;};
  for(const k of Object.keys(R.defaults))$(k).onchange=()=>{state.settings[k]=typeof R.defaults[k]==='boolean'?$(k).checked:Number($(k).value);state.settings={...state.settings,...R.config(state.settings)};nextRaid=0;R.tick(state);publish();renderSettings();};
  $('raidSpawn').onclick=spawnRaid;$('raidStop').onclick=()=>{if(R.finish(state,'cancelled',Date.now()))publish();};
  const demo=mode=>{const u=new URL('/',location.origin);u.search=new URLSearchParams({overlay:'1',test:'1',local:'1',raidPreview:mode});window.open(u.href,'_blank','noopener');};
  $('raidTest').onclick=()=>demo('fight');$('raidIdleTest').onclick=()=>demo('idle');
  $('mlHeroTools').hidden=false;
  const applyPacks=()=>{
   if(R.live(state.raid)){status('Ganti paket avatar setelah raid selesai.');renderSettings();return;}
   const next=ML.packConfig(state.settings);
   next.classic=$('packClassic')?$('packClassic').checked:next.classic;
   next.ml=$('mlHeroMode').checked;
   for(const p of ML.packs){const el=$('pack_'+p.id);if(el)next[p.id]=p.ready&&el.checked;}
   const hasReadyAnime=ML.packs.some(p=>p.id!=='classic'&&p.id!=='ml'&&p.ready&&next[p.id]);
   if(!next.classic&&!next.ml&&!hasReadyAnime){next.classic=true;status('Minimal satu paket avatar siap pakai harus aktif.');}
   state.settings.avatarPacks=next;
   state.settings.mlHeroMode=next.ml;
   if(ML.enabledSpriteIds({avatarPacks:next}).length)ML.warmup(state.settings);
   publish();renderSettings();
  };
  $('mlHeroMode').onchange=applyPacks;
  if($('packClassic'))$('packClassic').onchange=applyPacks;
  studioBuildPacks($,ML,state.settings,applyPacks);
  {
   $('mlJump').hidden=false;
   $('mlCount').textContent=ML.ids.length+' Hero ML'+(ML.animeIds.length?' · '+ML.animeIds.length+' Anime':'')+' · '+ML.additions.length+' ML baru';
   const select=$('mlGroup');
   ML.groups.forEach((group,i)=>select.add(new Option(group.label,String(i))));
   const members=()=>ML.groups[Number(select.value)].members;
   const showGroup=()=>{$('mlNames').textContent=members().map(id=>ML.entry(id).name).join(', ');};
   select.onchange=showGroup;showGroup();
   $('mlRaidPreview').onclick=()=>window.open(ML.previewURL(members()[0]),'_blank','noopener');
  }
  $('raidAssetTest').onclick=()=>{const u=new URL('/',location.origin);u.search=new URLSearchParams({overlay:'1',test:'1',local:'1',dancePreview:'-1'});window.open(u.href,'_blank','noopener');};
  setInterval(()=>{if(serverStopped||serverStopping||lostControl)return;const now=Date.now(),c=R.config(state.settings);if(R.tick(state,now))publish('',null,true);if(!liveConnection||!cloud.key||!c.raidEnabled||!c.raidAuto)nextRaid=0;else{if(!nextRaid)nextRaid=now+c.raidInterval*60000;if(now>=nextRaid&&!R.visible(state.raid,now)){if(spawnRaid())nextRaid=now+c.raidInterval*60000;}}const r=state.raid;const label=r?R.names[r.boss]+' • '+r.status+' • '+r.hp+'/'+r.maxHp+' HP • '+R.rank(r).length+' peserta'+(r.winner?' • Juara @'+r.winner.username:''):nextRaid?'Raid otomatis berikutnya '+Math.ceil((nextRaid-now)/60000)+' menit':'Belum ada raid';if($('raidStatus').textContent!==label)$('raidStatus').textContent=label;},250);
 }
 if(ML.enabledSpriteIds(state.settings).length||(raidPreview&&query.get('ml')==='1'))ML.warmup(state.settings);
 if(localDashboard)$('viewerSearch').placeholder='Cari juga profil yang diarsipkan';
 if(!overlay&&typeof launchStudio==="function")launchStudio({get:()=>state,key,localMode,renderSettings,publish,count:()=>current(P.active(state,Date.now()),Date.now()).length});
 syncAtlas();if(remoteToken)pollOverlay();if(directHost){$("liveOverlayStatus").hidden=false;startLive(directHost,directJWT);}requestAnimationFrame(frame);
})();

'use strict';
(function start(){
 const E=ViewerEngine,M=ViewerMotion,$=id=>document.getElementById(id), key="viewer-euy:demo:v2";
 const overlay=new URLSearchParams(location.search).get("overlay")==="1";
 const remoteToken=overlay?new URLSearchParams(location.hash.slice(1)).get("key")||"":"";
 let state;function load(){try{let v=JSON.parse(localStorage.getItem(key));return v&&v.viewers&&v.settings?v:E.initial()}catch{return E.initial()}}
 state=remoteToken?E.initial():load();state.settings.showNickname??=false;state.settings.showUsername??=true;state.settings.ttsEnabled=false;state.settings.blockedWords??=[];state.settings.giftRewardCoins??=100;state.settings.spacing??=12;state.settings.maxRows??=3;state.settings.expressions??=true;
 const channel=!remoteToken&&typeof BroadcastChannel==="function"?new BroadcastChannel(key):null;let cloud={key:"",version:0,busy:false,pending:false,timer:null};
 const canvas=overlay?$("world"):$("preview"),ctx=canvas.getContext("2d");let atlas=new Image(),atlasReady=false,atlasSource="",tiles=new Map();
 const positions=new Map();let last=performance.now();
 if(overlay)document.body.classList.add("overlay");
 function syncAtlas(){const src=state.atlas||VIEWER_ATLAS;if(src===atlasSource)return;atlasSource=src;atlasReady=false;atlas=new Image();atlas.onload=()=>{atlasReady=(atlas.naturalWidth===360&&atlas.naturalHeight===88)||(atlas.naturalWidth===180&&atlas.naturalHeight===44);tiles.clear()};atlas.onerror=()=>{atlasReady=false};atlas.src=src;}
 function status(s){if(!overlay)$("status").textContent=s;}
 function publish(speech="",viewer=null){state.revision=(state.revision||0)+1;let ok=true;try{localStorage.setItem(key,JSON.stringify(state))}catch{ok=false;status("Penyimpanan gagal; perubahan hanya di memori.");}channel?.postMessage({state,speech,viewer,nonce:crypto.randomUUID()});syncAtlas();if(!overlay){renderTable();queueCloud();}return ok;}
 function receive(data){if(data.state&&data.state.revision>=(state.revision||0)){state=data.state;syncAtlas();if(!overlay){renderTable();renderSettings();}}state.settings.ttsEnabled=false;}
 channel?.addEventListener("message",e=>receive(e.data));window.addEventListener("storage",e=>{if(e.key===key&&!remoteToken){state=load();syncAtlas();if(!overlay){renderTable();renderSettings();}}});

 function cloudStatus(s){if(!overlay)$("cloudStatus").textContent=s;}
 async function requestCloud(token,method="GET",data){const r=await fetch("/api/room",{method,headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},body:data?JSON.stringify(data):undefined,cache:"no-store",signal:AbortSignal.timeout(6500)});const j=await r.json();if(!r.ok){const e=Error(j.error||"Cloud error");e.status=r.status;throw e;}return j;}
 function queueCloud(){if(!cloud.key)return;cloud.pending=true;clearTimeout(cloud.timer);cloud.timer=setTimeout(flushCloud,350);}
 async function flushCloud(){if(!cloud.key||cloud.busy||!cloud.pending)return;cloud.pending=false;cloud.busy=true;try{let r=await requestCloud(cloud.key,"POST",{version:cloud.version,state});cloud.version=r.version;cloudStatus("Cloud tersinkron • v"+cloud.version);}catch(e){cloudStatus("Cloud berhenti: "+e.message+". Data lokal tetap ada.");cloud.key="";}finally{cloud.busy=false;if(cloud.pending&&cloud.key)queueCloud();}}
 async function pollOverlay(){try{const r=await requestCloud(remoteToken);state=r.state||E.initial();syncAtlas();}catch{state=E.initial();}finally{setTimeout(pollOverlay,3000);}}
 async function connectCloud(){if(cloud.busy)return;const token=$("adminKey").value.trim();if(token.length<32){cloudStatus("Masukkan admin key minimal 32 karakter.");return;}try{cloud.busy=true;const r=await requestCloud(token);cloud.key=token;cloud.version=r.version;if(r.state){state=r.state;state.settings.ttsEnabled=false;localStorage.setItem(key,JSON.stringify(state));syncAtlas();renderSettings();renderTable();cloudStatus("Data cloud dimuat • v"+cloud.version);}else{cloudStatus("Cloud terhubung; tekan Sinkronkan untuk mengunggah demo lokal.");}$("adminKey").value="";}catch(e){cloud.key="";cloudStatus("Gagal: "+e.message);}finally{cloud.busy=false;}}
 function current(){return Object.values(state.viewers).filter(v=>v.active&&!v.hidden&&Date.now()-v.lastSeen<(state.settings.avatarTimeout??180000)&&E.allowed(state,v,"avatar")).sort((a,b)=>b.lastSeen-a.lastSeen).slice(0,state.settings.limit||24)}
 const colors=["#9d5257","#4074a6","#8b8a91","#c06250","#b9894a","#547d55","#4e90bb","#c48f47","#aa8769","#88619d","#568dc8","#b95055","#bf954f","#438d9b","#9296a5"];
 const hair=["#75513f","#373344","#ccc7d7","#9c3448","#d2ad56","#383344","#709fcf","#3b3246","#5d443c","#363142","#e1d8e5","#72523c","#433741","#498a94","#363346"];
 function sprite(v,headOnly=false,bodyOnly=false,pose=M.pose("idle",0),dir="front",mood="neutral"){
  const id=v.base%30,i=id%15,skin="#f2c69e",outline="#1a1824",outfit=v.outfit??id;
  
  const r=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
  const col=outfit<30?colors[outfit%15]:outfit===60?"#d6a94a":colors[(outfit-30+4)%15],h=hair[i],female=v.gender==="female";
  if(atlasReady){let tw=atlas.naturalWidth/15,th=atlas.naturalHeight/2,split=Math.round(th*.55);let key=id+":"+outfit;let tile=tiles.get(key);if(!tile){tile=document.createElement("canvas");tile.width=tw;tile.height=th;let tc=tile.getContext("2d");tc.drawImage(atlas,id%15*tw,Math.floor(id/15)*th,tw,th,0,0,tw,th);if(outfit!==id){const im=tc.getImageData(0,0,tw,th),d=im.data,rgb=col.match(/\w\w/g).map(x=>parseInt(x,16));for(let yy=split;yy<th-2;yy++)for(let xx=2;xx<tw-2;xx++){let p=(yy*tw+xx)*4,l=(d[p]+d[p+1]+d[p+2])/3;if(d[p+3]<100||l<42||d[p]>180&&d[p+1]>125&&d[p+2]>95)continue;for(let k=0;k<3;k++)d[p+k]=Math.min(255,Math.round(rgb[k]*(.5+l/255)));}tc.putImageData(im,0,0);}tiles.set(key,tile);if(tiles.size>500)tiles.delete(tiles.keys().next().value);}drawParts(tile,split,pose,dir,mood,headOnly,bodyOnly,outfit);return;}
  if(!headOnly){r(-6,-12,5,10,outline);r(1,-12,5,10,outline);r(-7,-4,6,4,outline);r(1,-4,6,4,outline);r(-5,-10,4,6,"#686173");r(1,-10,4,6,"#686173");r(-8,-23,16,13,outline);r(-7,-22,14,10,col);r(-10,-21,3,10,outline);r(7,-21,3,10,outline);r(-9,-20,2,6,col);r(7,-20,2,6,col);r(-9,-14,2,2,skin);r(7,-14,2,2,skin);r(-2,-22,4,7,"#e5d8ca");if(outfit>=30){r(-7,-23,4,3,"#f0d080");r(3,-23,4,3,"#f0d080");r(-7,-13,14,2,"#e3b85e");}if(female){r(-7,-13,14,4,col);r(-8,-10,16,2,outline);}}
  if(bodyOnly)return;
  if(female){r(-10,-39,20,21,outline);r(-9,-38,18,19,h)}
  r(-9,-39,18,16,outline);r(-8,-37,16,13,skin);r(-10,-35,2,6,skin);r(8,-35,2,6,skin);r(-8,-42,16,5,outline);r(-10,-39,20,6,outline);r(-7,-41,14,5,h);r(-9,-38,18,4,h);r(-7,-34,3,3,h);r(1,-35,4,3,h);r(-5,-31,2,4,outline);r(4,-31,2,4,outline);r(-1,-26,2,1,"#bc7f68");
  if(outfit>=40){r(-7,-44,14,2,"#edc850");r(-7,-47,2,3,"#edc850");r(-1,-48,2,4,"#edc850");r(5,-47,2,3,"#edc850");}
 }

 const faceCache=new WeakMap();
 function faceInfo(tile,split){
  if(faceCache.has(tile))return faceCache.get(tile);let tw=tile.width,th=tile.height,d=tile.getContext("2d").getImageData(0,0,tw,split).data,points=[],hairColor="#494252";
  for(let y=0;y<split;y++)for(let x=0;x<tw;x++){let p=(y*tw+x)*4,R=d[p],G=d[p+1],B=d[p+2];if(d[p+3]<180)continue;if(R>145&&G>85&&R>G*1.08&&G>B*1.02&&R-B>30)points.push({x,y,R,G,B});else if(y<split*.45&&R+G+B>100&&R+G+B<500)hairColor="rgb("+R+","+G+","+B+")";}
  let result={hairColor,points};if(points.length){let xs=points.map(p=>p.x),ys=points.map(p=>p.y),p=points[Math.floor(points.length/2)];Object.assign(result,{left:Math.min(...xs)*24/tw-12,right:(Math.max(...xs)+1)*24/tw-12,top:Math.min(...ys)*44/th-44,bottom:(Math.max(...ys)+1)*44/th-44,skin:"rgb("+p.R+","+p.G+","+p.B+")"});}
  faceCache.set(tile,result);return result;
 }
 function drawParts(tile,split,p,dir,mood,headOnly,bodyOnly,outfit){
  const tw=tile.width,th=tile.height,ux=24/tw,uy=44/th,sh=split*uy,bodyTop=-44+sh,legY=Math.max(split+1,Math.floor(th*.81)),arm=Math.max(1,Math.round(tw*.22)),half=Math.floor(tw/2);
  const part=(x,y,w,h,dx,dy,dw=w*ux,dh=h*uy)=>{if(w>0&&h>0)ctx.drawImage(tile,x,y,w,h,Math.round(dx),Math.round(dy),dw,dh);};
  const fi=faceInfo(tile,split), side=dir==="left"||dir==="right", back=dir==="back", mirror=dir==="left";
  ctx.save();if(mirror)ctx.scale(-1,1);
  if(!headOnly){
   // Eight-phase walk and reaction frames use separate leg, torso, and arm regions.
   let l=p.legL,r=p.legR,hip=p.hip,sy=-p.bob;
   part(0,legY,half,th-legY,-12+l*.65,-44+legY*uy-Math.max(0,-l)*.6);
   part(half,legY,tw-half,th-legY,-12+half*ux+r*.65,-44+legY*uy-Math.max(0,-r)*.6);
   ctx.save();ctx.translate(hip,sy);if(side)ctx.scale(.84,1);
   part(arm,split,tw-2*arm,legY-split,-12+arm*ux,bodyTop);
   part(0,split,arm,legY-split,-12+p.armL*.25,bodyTop+p.armL);
   part(tw-arm,split,arm,legY-split,12-arm*ux-p.armR*.25,bodyTop+p.armR);
   if(back){ctx.fillStyle=fi.hairColor;ctx.fillRect(-4,bodyTop,8,3);}
   if(outfit>=40){ctx.fillStyle="#f1c65f";ctx.fillRect(-7,bodyTop+1,3,2);ctx.fillRect(4,bodyTop+1,3,2);}ctx.restore();
  }
  if(!bodyOnly){
   ctx.save();ctx.translate(Math.round(p.hip+p.head),-Math.round(p.bob));let zoom=p.headScale||1;ctx.translate(0,bodyTop);ctx.scale(zoom*(side?.86:1),zoom);ctx.translate(0,-bodyTop);
   part(0,0,tw,split,-12,-44);
   if(fi.points.length&&back){ctx.fillStyle=fi.hairColor;ctx.fillRect(Math.floor(fi.left),Math.floor(fi.top),Math.ceil(fi.right-fi.left),Math.ceil(fi.bottom-fi.top));for(let q of fi.points)ctx.fillRect(Math.floor(q.x*ux-12),Math.floor(q.y*uy-44),Math.ceil(ux),Math.ceil(uy));}
   else if(fi.points.length&&(mood!=="neutral"||side||p.blink)){
    let left=fi.left,right=fi.right,top=fi.top,bottom=fi.bottom,w=right-left,h=bottom-top;if(w>=5&&h>=4){
     let cx=(left+right)/2,eyeY=Math.round(top+h*.43),mouthY=Math.round(bottom-2),ex=Math.max(2,Math.floor(w*.22));ctx.fillStyle=fi.skin;ctx.fillRect(Math.round(left+1),eyeY-1,Math.max(1,Math.floor(w-2)),Math.max(2,mouthY-eyeY+2));ctx.fillStyle="#272331";
     let eyes=side?[Math.round(cx+ex)]:[Math.round(cx-ex),Math.round(cx+ex)];
     for(let x of eyes){if(["happy","laugh","love"].includes(mood)){ctx.fillRect(x-1,eyeY,3,1);ctx.fillRect(x,eyeY-1,1,1);}else if(mood==="sad"||mood==="sleepy"||p.blink){ctx.fillRect(x-1,eyeY,3,1);if(mood==="sad"){ctx.fillStyle="#70d7ff";ctx.fillRect(x,eyeY+1,1,3);ctx.fillStyle="#272331";}}else if(mood==="angry"){ctx.fillRect(x,eyeY,1,3);ctx.fillRect(x+(x<cx?1:-1),eyeY-1,1,1);}else{ctx.fillRect(x,eyeY-1,2,3);}}
     ctx.fillStyle=mood==="sad"?"#85546a":"#ae4e59";if(["happy","laugh","love"].includes(mood)){ctx.fillRect(Math.round(cx)-2,mouthY-1,4,2);ctx.fillStyle="#ffb5a4";ctx.fillRect(Math.round(cx)-1,mouthY,2,1);}else if(mood==="surprised"){ctx.fillRect(Math.round(cx)-1,mouthY-2,2,3);}else if(mood==="sad"){ctx.fillRect(Math.round(cx)-1,mouthY-1,2,1);ctx.fillRect(Math.round(cx)-2,mouthY,1,1);ctx.fillRect(Math.round(cx)+1,mouthY,1,1);}else ctx.fillRect(Math.round(cx)-1,mouthY,2,1);
    }
   }ctx.restore();
  }ctx.restore();
 }
 function text(t,x,y,size=12,color="#fff"){ctx.font="700 "+size+"px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";ctx.lineWidth=3;ctx.strokeStyle="#11131e";ctx.strokeText(t,x,y);ctx.fillStyle=color;ctx.fillText(t,x,y)}
 function bubble(t,slot,maxBottom){ctx.font="600 11px system-ui";let cap=Math.min(128,slot.w-12),lines=[],line="";for(const ch of Array.from(t).slice(0,100)){if(ctx.measureText(line+ch).width>cap-12&&line){lines.push(line);line=ch;}else line+=ch;}if(line)lines.push(line);let maxLines=Math.min(3,Math.floor((maxBottom-slot.top-12)/13));if(maxLines<1)return;let truncated=lines.length>maxLines;lines=lines.slice(0,maxLines);if(truncated){let l=lines.at(-1);while(l.length&&ctx.measureText(l+"…").width>cap-12)l=l.slice(0,-1);lines[lines.length-1]=l+"…";}let width=Math.min(cap,Math.max(28,...lines.map(l=>ctx.measureText(l).width))+12),height=lines.length*13+8,left=slot.x-width/2,top=slot.top+3;ctx.fillStyle="#fff";ctx.beginPath();ctx.roundRect(left,top,width,height,6);ctx.fill();ctx.beginPath();ctx.moveTo(slot.x-4,top+height);ctx.lineTo(slot.x+4,top+height);ctx.lineTo(slot.x,top+height+5);ctx.fill();ctx.fillStyle="#202131";ctx.textAlign="center";ctx.textBaseline="middle";lines.forEach((l,i)=>ctx.fillText(l,slot.x,top+10+i*13));}
 function fitLabel(t,width,size){ctx.font="700 "+size+"px system-ui";let a=Array.from(t);if(ctx.measureText(t).width<=width)return t;while(a.length&&ctx.measureText(a.join("")+"…").width>width)a.pop();return a.join("")+"…";}
 function effects(action,x,y,t,scale){ctx.save();ctx.translate(x,y);if(action==="hearts"||action==="coins"||action==="levelup"){for(let i=0;i<5;i++){let u=(t*0.6+i*.2)%1;let px=(i-2)*13+Math.sin(u*5+i)*5;let py=-45*scale-u*46;ctx.globalAlpha=1-u;ctx.font="bold 17px system-ui";ctx.fillStyle=action==="hearts"?"#ff6f97":"#ffce55";ctx.fillText(action==="hearts"?"♥":action==="coins"?"●":"✦",px,py);}}if(action==="gift"){ctx.fillStyle="#df526c";ctx.fillRect(-11,-26*scale,22,17);ctx.fillStyle="#ffd46e";ctx.fillRect(-2,-26*scale,4,17);ctx.fillRect(-12,-28*scale,24,4);}ctx.restore();}
 function frame(now){
 const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(devicePixelRatio||1,2);
 if(w&&h){
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);ctx.imageSmoothingEnabled=false;
  const epoch=Date.now(),visible=current(),L=M.layout(w,h,visible.length,state.settings.scale,state.settings.spacing??12,state.settings.maxRows??3);
  // Stable ordering for existing occupants; queue excess instead of shrinking indefinitely.
  const eligible=new Set(visible.map(v=>v.id));for(const id of positions.keys())if(!eligible.has(id))positions.delete(id);
  for(const v of visible)if(!positions.has(v.id))positions.set(v.id,{phase:((positions.size+1)*1.618)%6.28,dir:"front",x:0,y:0,ready:false});
  const ordered=[...positions.keys()].map(id=>state.viewers[id]).filter(Boolean).slice(0,L.slots.length);
  const draw=ordered.map((v,i)=>({v,slot:L.slots[i],p:positions.get(v.id)})).sort((a,b)=>a.slot.y-b.slot.y);
  for(const {v,slot,p} of draw){
   let age=Math.max(0,(epoch-v.actionAt)/1000),action=age<4?v.action:"idle",t=now/1000,scale=L.scale;
   let maxX=Math.max(0,(slot.w-50*scale-12)/2),maxY=Math.min(5,Math.max(0,(slot.h-68*scale-62)/2));
   const step=(t+p.phase)%8,walkTime=t-step+Math.min(step,5),wanderX=Math.sin(walkTime*.75+p.phase)*Math.min(13,maxX),wanderY=Math.sin(walkTime*.54+p.phase*1.7)*maxY;
   let dx=wanderX-p.x,dy=wanderY-p.y;
   if(action==="idle"&&Math.abs(dx)+Math.abs(dy)>.025)action="walk";
   if(action==="walk")p.dir=M.direction(dx*100,dy*100,p.dir);else if(action!=="idle")p.dir="front";
   p.x=wanderX;p.y=wanderY;
   const pose=M.pose(action,action==="walk"||action==="idle"?t:age,p.phase);
   let mood="neutral";if(state.settings.expressions!==false){if(age<4&&["gift","dance","coins","peek","levelup"].includes(action))mood="happy";else if(action==="hearts")mood="love";else if(v.bubble&&epoch-v.bubbleAt<8500&&E.allowed(state,v,"bubble"))mood=M.mood(v.bubble);}
   let x=slot.x+p.x,y=slot.y+p.y;
   // Each avatar and its effects/bubble are clipped to a disjoint cell.
   ctx.save();ctx.beginPath();ctx.rect(slot.left+1,slot.top+1,slot.w-2,slot.h-2);ctx.clip();
   ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(scale,scale);sprite(v,false,false,pose,p.dir,mood);ctx.restore();
   effects(action,x,y,age,scale);
   let ly=slot.y+8;const width=slot.w-10;
   if(state.settings.showNickname&&v.name){text(fitLabel(v.name,width,10),slot.x,ly,10);ly+=11;}
   if(state.settings.showUsername!==false){text(fitLabel("@"+v.username.replace(/^@/,""),width,10),slot.x,ly,10,"#e0e5ef");ly+=11;}
   text("Lv. "+v.level,slot.x,ly,10,"#ffdb83");
   if(v.bubble&&epoch-v.bubbleAt<6500&&E.allowed(state,v,"bubble"))bubble(v.bubble,slot,y-44*scale*(pose.headScale||1)-3);
   ctx.restore();
  }
  if(!overlay&&$("capacity")){let label=ordered.length+" / "+visible.length+" avatar tampil · "+L.rows+" jalur";if($("capacity").textContent!==label)$("capacity").textContent=label;}
 }last=now;requestAnimationFrame(frame);}
 function renderTable(){if(overlay)return;const tbody=$("viewers");tbody.replaceChildren();for(let v of Object.values(state.viewers).sort((a,b)=>b.level-a.level)){let tr=document.createElement("tr");const cell=()=>{let c=document.createElement("td");tr.append(c);return c};let name=document.createElement("input");name.value=v.name;name.maxLength=32;name.setAttribute("aria-label","Julukan "+v.username);name.onchange=()=>{v.name=E.clean(name.value,32)||v.username;publish();};cell().append(name);cell().textContent="@"+v.username.replace(/^@/,"");cell().textContent=v.level;let gender=document.createElement("select");for(let g of ["male","female"]){let o=new Option(g==="male"?"Cowok":"Cewek",g);gender.add(o);}gender.value=v.gender;gender.onchange=()=>{v.gender=gender.value;v.base=v.base%15+(v.gender==="female"?15:0);v.outfit=v.base;publish()};cell().append(gender);let outfit=document.createElement("select");for(let id of E.outfits(v))outfit.add(new Option(id<30?"Basic "+(id+1):id===60?"Gift outfit":"Level "+((id-29)*10),String(id)));outfit.value=String(v.outfit);outfit.onchange=()=>{let n=Number(outfit.value);if(E.outfits(v).includes(n)){v.outfit=n;publish()}};cell().append(outfit);let hide=document.createElement("input");hide.type="checkbox";hide.checked=!v.hidden;hide.setAttribute("aria-label","Tampilkan "+v.username);hide.onchange=()=>{v.hidden=!hide.checked;publish()};cell().append(hide);tbody.append(tr)}}
 const roleNames={all:"Semua",follower:"Follower",friend:"Teman",moderator:"Moderator",subscriber:"Subscriber",trusted:"Pilihan streamer"};
 function renderSettings(){if(overlay)return;const root=$("permissions");root.replaceChildren();for(let k of ["avatar","bubble"]){let field=document.createElement("fieldset"),legend=document.createElement("legend");legend.textContent=k==="bubble"?"Bubble chat":k.toUpperCase();field.append(legend);for(let role of E.roles){let label=document.createElement("label"),c=document.createElement("input");c.type="checkbox";c.checked=state.settings[k].includes(role);c.onchange=()=>{let s=new Set(state.settings[k]);c.checked?s.add(role):s.delete(role);state.settings[k]=[...s];publish()};label.append(c," "+roleNames[role]);field.append(label)}root.append(field)}$("blockedWords").value=(state.settings.blockedWords||[]).join(", ");$("giftReward").value=state.settings.giftRewardCoins??100;$("scale").value=state.settings.scale;$("limit").value=state.settings.limit;$("spacing").value=state.settings.spacing??12;$("maxRows").value=state.settings.maxRows??3;$("expressions").checked=state.settings.expressions!==false;$("nickname").checked=!!state.settings.showNickname;$("username").checked=state.settings.showUsername!==false;}
 function event(type,extra={}){let username=E.clean($("user").value,40).replace(/^@/,"");if(!username){status("Masukkan username.");return}let role=$("role").value;let r=E.apply(state,{type,id:"demo:"+username.toLowerCase(),username,roles:role?[role]:[],message:$("msg").value,...extra});let ok=publish(r.speech,r.viewer);if(ok)status("Event simulasi: "+type);}
 if(!overlay){
  $("cloudConnect").onclick=connectCloud;$("cloudPush").onclick=()=>{if(!cloud.key){cloudStatus("Hubungkan cloud dulu.");return;}queueCloud()};$("cloudDisconnect").onclick=()=>{cloud.key="";clearTimeout(cloud.timer);cloud.pending=false;cloudStatus("Cloud terputus.")};$("cloudCopy").onclick=async()=>{let token=$("overlayKey").value.trim();if(token.length<32){cloudStatus("Masukkan overlay key minimal 32 karakter.");return;}const u=new URL("?overlay=1",location.href);u.hash=new URLSearchParams({key:token}).toString();try{await navigator.clipboard.writeText(u.href);cloudStatus("Link overlay cloud disalin. Jangan bagikan ke publik.");}catch{cloudStatus("Clipboard gagal; gunakan browser yang mendukung clipboard.");}};
  const labels=document.createElement("div");labels.innerHTML='<label><input id="nickname" type="checkbox"> Tampilkan julukan avatar (opsional)</label><label><input id="username" type="checkbox"> Tampilkan username TikTok</label>'; $("permissions").after(labels);
  for(let [label,type,extra] of [["Masuk","join",{}],["Komentar","chat",{}],["Sedih 😢","chat",{message:"Aku sedih 😢"}],["Tertawa 😂","chat",{message:"Wkwk 😂"}],["Marah 😡","chat",{message:"Kesal 😡"}],["Tap ×20","like",{count:20}],["Gift kecil","gift",{coins:1}],["Dance","gift",{coins:30}],["Hujan koin","gift",{coins:100}],["Kepala besar","gift",{coins:1000}],["Follow","follow",{}],["Keluar","leave",{}]]){let b=document.createElement("button");b.textContent=label;b.onclick=()=>event(type,extra);$("events").append(b)}
  $("seed").onclick=()=>{["rizkygaming","nabila","dimas","adit","luna","bima","kiki","hana"].forEach((username,i)=>E.apply(state,{id:"demo:"+username,type:"join",username,roles:["follower"]}));publish();};
  $("crowd").onclick=()=>{for(let i=0;i<30;i++){const username="pixel"+String(i+1).padStart(2,"0");const v=E.apply(state,{id:"demo:"+username,type:"join",username,roles:["follower"]}).viewer;v.base=i;v.gender=i<15?"male":"female";v.outfit=i;}publish();status("30 avatar demo dibuat; kapasitas tampilan mengikuti layar.");};
  const link=()=>new URL("?overlay=1",location.href).href;$("open").onclick=()=>window.open(link(),"_blank","noopener");$("copy").onclick=async()=>{try{await navigator.clipboard.writeText(link());status("Link demo disalin")}catch{status(link())}};
  for(let [id,k,parse] of [["blockedWords","blockedWords",x=>x.value.split(",").map(w=>E.clean(w,40)).filter(Boolean).slice(0,100)],["giftReward","giftRewardCoins",x=>Math.max(1,Math.min(100000,Math.floor(Number(x.value)||100)))],["scale","scale",x=>Math.max(.5,Math.min(2,Number(x.value)||1))],["limit","limit",x=>Math.max(1,Math.min(100,Math.floor(Number(x.value)||24)))],["spacing","spacing",x=>Math.max(0,Math.min(40,Number(x.value)||0))],["maxRows","maxRows",x=>Math.max(1,Math.min(5,Math.floor(Number(x.value)||3)))],["expressions","expressions",x=>x.checked],["nickname","showNickname",x=>x.checked],["username","showUsername",x=>x.checked]])$(id).onchange=()=>{state.settings[k]=parse($(id));publish()};
  $("atlas").onchange=()=>{const file=$("atlas").files[0];if(!file||file.type!=="image/png"||file.size>1000000){status("Pilih atlas PNG maksimal 1 MB");return}let reader=new FileReader();reader.onload=()=>{let im=new Image();im.onload=()=>{if(im.width!==360||im.height!==88){status("Atlas harus 360 × 88");return}state.atlas=reader.result;if(publish())status("Atlas 30 karakter dimuat")};im.onerror=()=>status("PNG tidak valid");im.src=reader.result};reader.readAsDataURL(file)};
  renderSettings();renderTable();
 }
 syncAtlas();if(remoteToken)pollOverlay();requestAnimationFrame(frame);
})();

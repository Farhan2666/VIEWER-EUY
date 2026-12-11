'use strict';
const getSession=async()=> (await chrome.storage.session.get('music')).music;
const saveSession=music=>chrome.storage.session.set({music});
async function offscreen(){const contexts=await chrome.runtime.getContexts({contextTypes:['OFFSCREEN_DOCUMENT']});if(!contexts.length)await chrome.offscreen.createDocument({url:'offscreen.html',reasons:['USER_MEDIA'],justification:'Analyze user-approved tab audio and keep local playback controls connected.'});}
async function stop(){try{await chrome.runtime.sendMessage({target:'offscreen',op:'stop'});}catch{}try{await chrome.offscreen.closeDocument();}catch{}await chrome.storage.session.remove('music');}
async function start(m){
 if(!Number.isInteger(m.port)||m.port<1024||m.port>65535||!/^[a-f0-9]{64}$/.test(m.token||'')||!Number.isInteger(m.tabId))throw Error('Kode pairing salah.');
 const tab=await chrome.tabs.get(m.tabId);if(!tab.url?.startsWith('https://www.youtube.com/'))throw Error('Pilih tab YouTube.');
 await stop();let streamId=null;if(m.capture)streamId=await chrome.tabCapture.getMediaStreamId({targetTabId:m.tabId});
 await offscreen();const music={port:m.port,token:m.token,tabId:m.tabId,applied:-1,error:'',ended:null};await saveSession(music);
 const r=await chrome.runtime.sendMessage({target:'offscreen',op:'start',streamId,port:m.port,token:m.token});if(!r?.ok){await stop();throw Error(r?.error||'Audio capture gagal. Coba mode tanpa audio.');}return {ok:true,capture:r.capture};
}
async function sync(m){
 const s=await getSession();if(!s)return {stop:true};
 let tab;try{tab=await chrome.tabs.get(s.tabId);}catch{return {stop:true};}
 if(!tab.url?.startsWith('https://www.youtube.com/'))return {stop:true};
 let p={};try{p=await chrome.tabs.sendMessage(s.tabId,{target:'player',op:'status'});}catch{}
 const r=await fetch('http://127.0.0.1:'+s.port+'/local/music/client',{method:'POST',headers:{'Content-Type':'application/json','X-Viewer-Music':s.token},body:JSON.stringify({player:p,capture:m.capture,applied:s.applied,error:s.error,endedId:s.ended?.id,endedAt:s.ended?.at}),signal:AbortSignal.timeout(2200)});
 if(r.status===403)return {stop:true};if(!r.ok)throw Error('Bridge '+r.status);const cmd=await r.json();
 if(cmd.seq!==s.applied){
  if(cmd.mode==='play'&&cmd.videoId&&p.videoId!==cmd.videoId){
   const wanted='https://www.youtube.com/watch?v='+cmd.videoId;
   if(tab.url!==wanted&&!tab.pendingUrl?.includes(cmd.videoId))await chrome.tabs.update(s.tabId,{url:wanted});
   s.error='Menunggu pemutar YouTube';await saveSession(s);return {ok:true};
  }
  // Do not manipulate ads; wait for the normal player to become available.
  if(p.ad&&cmd.mode==='play')return {ok:true};
  try{const result=await chrome.tabs.sendMessage(s.tabId,{target:'player',op:'mode',mode:cmd.mode});if(result?.ok){s.applied=cmd.seq;s.error='';s.ended=null;}else s.error=result?.error||'Pemutar belum siap';}catch{s.error='Menunggu pemutar YouTube';}
  await saveSession(s);
 }
 return {ok:true};
}
chrome.runtime.onMessage.addListener((m,s,reply)=>{
 if(m?.target!=='worker'||s.id!==chrome.runtime.id)return;
 (async()=>{if(m.op==='start')return start(m);if(m.op==='stop'){await stop();return {ok:true};}if(m.op==='sync')return sync(m);
 if(m.op==='ended'){const current=await getSession();if(current&&s.tab?.id===current.tabId){current.ended={id:m.id,at:m.at};await saveSession(current);}return {ok:true};}
 return {ok:false};})().then(reply,e=>reply({ok:false,error:e.message}));return true;
});
chrome.tabs.onRemoved.addListener(async id=>{const s=await getSession();if(s?.tabId===id)await stop();});

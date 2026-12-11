'use strict';
let ctx=null,stream=null,timer=null,analysis=null,port=0,token='',capture=false,busy=false,syncing=false,tracker=null,analyser=null,bins=null,failures=0;
async function stop(){clearInterval(timer);clearInterval(analysis);timer=analysis=null;capture=false;stream?.getTracks().forEach(t=>t.stop());stream=null;if(ctx){try{await ctx.close();}catch{}ctx=null;}}
async function start(m){await stop();port=m.port;token=m.token;failures=0;
 if(m.streamId){
  try{stream=await navigator.mediaDevices.getUserMedia({audio:{mandatory:{chromeMediaSource:'tab',chromeMediaSourceId:m.streamId}},video:false});ctx=new AudioContext();const source=ctx.createMediaStreamSource(stream);analyser=ctx.createAnalyser();analyser.fftSize=1024;analyser.smoothingTimeConstant=.25;source.connect(analyser);source.connect(ctx.destination);await ctx.resume();bins=new Uint8Array(analyser.frequencyBinCount);tracker=createBeatTracker();capture=true;stream.getAudioTracks()[0]?.addEventListener('ended',()=>{capture=false;});}
  catch(e){await stop();return {ok:false,error:'Analisis audio tidak dapat dimulai: '+e.message};}
 }
 let lastSend=0;
 if(capture)analysis=setInterval(async()=>{if(!capture||!analyser||!ctx)return;analyser.getByteFrequencyData(bins);const now=Date.now(),beat=tracker.sample(bins,ctx.sampleRate,analyser.fftSize,now);if(busy||now-lastSend<100)return;busy=true;lastSend=now;try{const r=await fetch('http://127.0.0.1:'+port+'/local/music/beat',{method:'POST',headers:{'Content-Type':'application/json','X-Viewer-Music':token},body:JSON.stringify(beat),signal:AbortSignal.timeout(1200)});if(r.status===403)await stop();}catch{}finally{busy=false;}},25);
 const sync=async()=>{if(syncing)return;syncing=true;try{const r=await chrome.runtime.sendMessage({target:'worker',op:'sync',capture});if(r?.stop){await stop();return;}if(!r?.ok)throw Error(r?.error||'Sync gagal');failures=0;}catch{if(++failures>12)await stop();}finally{syncing=false;}};
 timer=setInterval(sync,500);void sync();return {ok:true,capture};
}
chrome.runtime.onMessage.addListener((m,s,reply)=>{if(m?.target!=='offscreen'||s.id!==chrome.runtime.id)return;if(m.op==='start'){start(m).then(reply,e=>reply({ok:false,error:e.message}));return true;}if(m.op==='stop'){stop().then(()=>reply({ok:true}));return true;}});

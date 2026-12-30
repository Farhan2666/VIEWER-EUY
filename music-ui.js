'use strict';
const ViewerMusicUI=(()=>{
 function start({overlay=false,sessionId=''}={}){
  let frame=null,revision='',pollTimer=null,stopped=false;
  const $=id=>document.getElementById(id);
  const request=async(op,data)=>{const r=await fetch('/local/music/'+op,{method:data===undefined?'GET':'POST',headers:{'Content-Type':'application/json','X-Viewer-Local':'1','X-Viewer-Session':sessionId},body:data===undefined?undefined:JSON.stringify(data),cache:'no-store',signal:AbortSignal.timeout(3000)});if(!r.ok)throw Error('Music bridge '+r.status);return r.json();};
  const readFrame=async()=>{try{frame=await request('frame');}catch{frame=null;}if(!stopped)pollTimer=setTimeout(readFrame,frame?.playing?125:650);};void readFrame();
  if(!overlay){
   const section=$('musicTools');section.hidden=false;
   const message=t=>$('musicMessage').textContent=t;
   const render=s=>{
    $('musicConnection').textContent=(s.connected?'Brave terhubung':'Brave belum terhubung')+(s.capture?' • audio analyzer aktif':' • beat belum aktif')+(s.error?' • '+s.error:'');
    $('musicMessage').textContent=s.message+(s.pending?' • mencari '+s.pending:'');
    $('musicKeyState').textContent=s.searchReady?'Pencarian judul siap (tanpa API key).':s.hasKey?'API key opsional aktif.':'Hubungkan ekstensi versi 0.2.0 untuk mencari judul tanpa API key.';
    const signature=JSON.stringify([s.current,s.queue,s.mode]);if(signature===revision)return;revision=signature;
    $('musicNow').textContent=s.current?s.current.title+' — '+s.current.by+' ('+s.mode+')':'Belum ada lagu dalam antrean';
    const list=$('musicQueue');list.replaceChildren();s.queue.forEach((song,i)=>{const li=document.createElement('li'),b=document.createElement('button');li.textContent=song.title+' — '+song.by+' ';b.type='button';b.textContent='Hapus';b.onclick=()=>action('control',{action:'remove',index:i});li.append(b);list.append(li);});
   };
   const action=async(op,data)=>{try{const s=await request(op,data);if(s.settings)render(s);return s;}catch(e){message(e.message);return null;}};
   const initial=async()=>{const s=await action('status');if(s){for(const [id,key] of [['musicEnabled','enabled'],['musicAutoClub','autoClub'],['musicDance','dance']])$(id).checked=s.settings[key];$('musicDanceMode').value=s.settings.danceMode??-1;$('musicLights').value=s.settings.lights;$('musicScope').value=s.settings.scope;}};void initial();
   const update=()=>action('config',{enabled:$('musicEnabled').checked,autoClub:$('musicAutoClub').checked,dance:$('musicDance').checked,danceMode:Number($('musicDanceMode').value),lights:Number($('musicLights').value),scope:$('musicScope').value});
   for(const id of ['musicEnabled','musicAutoClub','musicDance','musicDanceMode','musicLights','musicScope'])$(id).onchange=update;
   const openDanceDemo=gift=>{const u=new URL('/',location.origin);u.search=new URLSearchParams({overlay:'1',test:'1',local:'1',dancePreview:$('musicDanceMode').value,count:$('musicDemoCount').value,...(gift?{gift:'1'}:{})});window.open(u.href,'_blank','noopener');};
   $('musicDanceTest').onclick=()=>openDanceDemo(false);
   $('musicGiftDanceTest').onclick=()=>openDanceDemo(true);
   const playlistUrl=(demo=false)=>{const u=new URL('/playlist.html',location.origin);u.searchParams.set('rows',$('playlistRows').value);if(demo)u.searchParams.set('demo','1');return u.href;};
   const updatePlaylistLink=()=>{$('playlistUrl').value=playlistUrl();};
   $('playlistRows').onchange=updatePlaylistLink;updatePlaylistLink();
   $('playlistCopy').onclick=async()=>{try{await navigator.clipboard.writeText(playlistUrl());message('Link playlist disalin. Tambahkan sebagai sumber terpisah.');}catch{$('playlistUrl').focus();$('playlistUrl').select();message('Salin link playlist yang dipilih dengan Ctrl+C.');}};
   $('playlistOpen').onclick=()=>window.open(playlistUrl(),'_blank','noopener');
   $('playlistPreview').onclick=()=>window.open(playlistUrl(true),'_blank','noopener');
   $('musicSaveKey').onclick=async()=>{await action('config',{apiKey:$('musicKey').value.trim()});$('musicKey').value='';};
   $('musicPair').onclick=async()=>{const s=await action('pair',{});if(s){$('musicPairCode').value=s.port+':'+s.token;try{await navigator.clipboard.writeText($('musicPairCode').value);}catch{}message('Masukkan kode ini pada ekstensi di tab YouTube khusus.');}};
   $('musicAdd').onclick=async()=>{const q=$('musicQuery').value.trim();if(q){const s=await action('request',{query:q});if(s?.ok)$('musicQuery').value='';}};
   for(const [id,a] of [['musicPlay','play'],['musicPause','pause'],['musicSkip','skip'],['musicClear','clear']])$(id).onclick=()=>{if(a!=='clear'||confirm('Hapus seluruh antrean lagu?'))action('control',{action:a});};
   const refresh=async()=>{if(stopped)return;try{render(await request('status'));}catch{}setTimeout(refresh,1000);};void refresh();
  }
  return {get:()=>frame,stop(){stopped=true;clearTimeout(pollTimer);}};
 }
 return {start};
})();

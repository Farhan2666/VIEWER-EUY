'use strict';
let ended=null;
const getId=()=>{const id=new URL(location.href).searchParams.get('v');return /^[A-Za-z0-9_-]{11}$/.test(id||'')?id:'';};
const video=()=>document.querySelector('video.html5-main-video')||document.querySelector('video');
const isAd=()=>!!document.querySelector('.html5-video-player.ad-showing');
document.addEventListener('ended',e=>{if(e.target instanceof HTMLVideoElement&&!isAd()&&getId()){ended={id:getId(),at:Date.now()};chrome.runtime.sendMessage({target:'worker',op:'ended',...ended}).catch(()=>{});}},true);
chrome.runtime.onMessage.addListener((m,s,reply)=>{
 if(m?.target!=='player')return;
 const v=video();
 if(m.op==='search'){const u=new URL(location.href);if(u.pathname!=='/results'||u.searchParams.get('search_query')!==m.query){reply({});return;}for(const item of document.querySelectorAll('ytd-video-renderer')){if(item.closest('ytd-ad-slot-renderer,ytd-promoted-sparkles-web-renderer')||item.querySelector('[overlay-style="LIVE"],[overlay-style="UPCOMING"],.badge-style-type-live-now'))continue;const a=item.querySelector('a#video-title[href]');if(!a)continue;const link=new URL(a.getAttribute('href'),location.origin),id=link.searchParams.get('v'),title=(a.getAttribute('title')||a.textContent||'').trim();if(link.origin===location.origin&&link.pathname==='/watch'&&/^[A-Za-z0-9_-]{11}$/.test(id||'')&&title){reply({videoId:id,title});return;}}reply({});return;}
 if(m.op==='status'){reply({videoId:getId(),title:document.title.replace(/\s*-\s*YouTube$/,''),playing:!!v&&!v.paused&&!v.ended&&v.readyState>=2,ended:!!v&&v.ended&&!isAd(),ad:isAd()});return;}
 if(m.op==='mode'){if(!v){reply({ok:false,error:'Pemutar belum siap'});return;}if(m.mode==='pause'){v.pause();reply({ok:true});return;}if(m.mode==='play'){v.play().then(()=>reply({ok:true})).catch(()=>reply({ok:false,error:'Klik Play pada tab YouTube jika autoplay diblokir.'}));return true;}}
});

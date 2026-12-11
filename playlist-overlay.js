'use strict';
(()=>{
 const $=id=>document.getElementById(id),params=new URLSearchParams(location.search);
 const n=params.has('rows')?Number(params.get('rows')):3,rows=Number.isInteger(n)&&n>=0&&n<=5?n:3,demo=params.get('demo')==='1';
 const labels={playing:'NOW PLAYING',paused:'DIJEDA',loading:'MENYIAPKAN',ad:'JEDA IKLAN',idle:'SIAP REQUEST',offline:'BRAVE TERPUTUS'};
 const user=by=>by?'Request: '+(by==='Host'?'Host':'@'+String(by).replace(/^@/,'')):'';
 let last='',failures=0,stopped=false;
 function draw(data){
  if(!data?.enabled){$('panel').hidden=true;last='';return;}
  const queue=Array.isArray(data.queue)?data.queue.slice(0,rows):[],total=Math.max(queue.length,Math.min(30,Number(data.total)||0));
  const key=JSON.stringify([data.state,data.current,queue,total]);if(key===last)return;last=key;
  $('panel').hidden=false;$('panel').classList.toggle('playing',data.state==='playing');
  $('state').textContent=labels[data.state]||'MENUNGGU';
  $('title').textContent=data.current?.title||'Belum ada lagu';$('by').textContent=data.current?user(data.current.by):'Ketik !play di chat LIVE';
  $('queueSection').hidden=rows===0;$('count').textContent=total+' lagu';
  const list=$('queue');list.replaceChildren();queue.forEach((s,i)=>{
   const li=document.createElement('li');li.className='item';const num=document.createElement('span');num.className='number';num.textContent=String(i+1).padStart(2,'0');
   const song=document.createElement('div');song.className='song';const title=document.createElement('div');title.className='row-title';title.textContent=s.title||'Lagu';const by=document.createElement('div');by.className='by';by.textContent=user(s.by);song.append(title,by);li.append(num,song);list.append(li);
  });
  $('empty').hidden=queue.length!==0;$('more').hidden=total<=queue.length;$('more').textContent='+'+Math.max(0,total-queue.length)+' lagu lainnya';
 }
 if(demo){$('demoLabel').hidden=false;draw({enabled:true,state:'playing',current:{title:'Bernadya — Satu Bulan',by:'viewer01'},queue:[{title:'NOAH — Separuh Aku',by:'viewer02'},{title:'Hindia — Evaluasi',by:'viewer03'},{title:'Tulus — Hati-Hati di Jalan',by:'viewer04'}],total:3});return;}
 async function poll(){try{const r=await fetch('/local/music/playlist',{cache:'no-store',signal:AbortSignal.timeout(2500)});if(!r.ok)throw Error();draw(await r.json());failures=0;}catch{if(++failures>=3){$('panel').hidden=true;last='';}}finally{if(!stopped)setTimeout(poll,1000);}}
 window.addEventListener('pagehide',()=>{stopped=true;});void poll();
})();

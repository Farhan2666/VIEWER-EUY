'use strict';
function studioVersion(info){
 // Old clients expose an integer beta. New builds also publish a patch.
 if(!info||!Number.isSafeInteger(info.beta)||info.beta<0)throw Error('Versi tidak valid');
 const version=info.version??('0.9.0-beta.'+info.beta+'.'+(info.revision??0));
 const m=/^(\d+)\.(\d+)\.(\d+)-beta\.(\d+)(?:\.(\d+))?$/.exec(version);
 if(!m)throw Error('Versi tidak valid');
 const parts=m.slice(1).map(n=>Number(n||0));
 if(!parts.every(Number.isSafeInteger)||parts[3]!==info.beta||
    info.revision!=null&&parts[4]!==info.revision)throw Error('Versi tidak konsisten');
 return parts;
}
function studioNewer(next,current){
 const a=studioVersion(next),b=studioVersion(current);
 for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]>b[i];
 return false;
}
function studioBuildPacks($,ML,settings,applyPacks){
  if($('animePackList')){
   const selected=ML.packConfig(settings);
   const list=$('animePackList');list.replaceChildren();
   for(const p of ML.packs.filter(x=>x.id!=='classic'&&x.id!=='ml')){
    const label=document.createElement('label'),cb=document.createElement('input');
    cb.type='checkbox';cb.id='pack_'+p.id;cb.disabled=!p.ready;cb.checked=p.ready&&selected[p.id];cb.onchange=applyPacks;
    const desc=p.ready?' ('+p.count+' karakter · '+p.command+')':' (siap diisi aset sprite)';
    label.append(cb,' '+p.label+desc);
    list.append(label);
   }
  }
}
function studioViewerPage(state,query,index,keep){
 const search=query.trim().toLowerCase(),size=50;
 const profiles=Object.values(state.viewers).concat(keep&&state.archive?Object.values(state.archive):[]);
 const result=profiles.filter(v=>(!keep||keep(v))&&
  (!search||v.username.toLowerCase().includes(search)||v.name.toLowerCase().includes(search)));
 result.sort((a,b)=>b.level-a.level);
 const total=result.length,pages=Math.ceil(total/size);
 index=Math.max(0,Math.min(index,pages-1));
 return {rows:result.slice(index*size,(index+1)*size),total,index,size,pages};
}
function studioRect(s){
 const r=s?.studioBox;
 return Array.isArray(r)&&r.length===4&&r.every(Number.isFinite)&&r[0]>=0&&r[1]>=0&&r[2]>=15&&r[3]>=15&&r[0]+r[2]<=100.001&&r[1]+r[3]<=100.001?r:[0,0,100,100];
}
function placeStudio(el,r){
 const key=r.join(',');
 if(el.dataset.rect===key)return;
 el.dataset.rect=key;
 ['left','top','width','height'].forEach((k,i)=>el.style[k]=r[i]+'%');
}
function launchStudio({get,key,localMode,renderSettings,publish,count}){
 const $=id=>document.getElementById(id),main=document.querySelector('main');
 const sec=id=>$(id).closest('section');
 const oldPreview=sec('preview'),live=sec('liveHost'),notice=main.querySelector('.notice'),header=main.querySelector('header');
 const create=(tag,html='',id='')=>{const el=document.createElement(tag);el.innerHTML=html;if(id)el.id=id;return el};
 const prefsKey=key+':studio22';
 let prefs={};try{prefs=JSON.parse(localStorage.getItem(prefsKey))||{}}catch{}
 prefs.profiles??=[];
 const toast=create('div','','toast');toast.hidden=true;toast.setAttribute('role','status');main.append(toast);
 let delay;function say(t){toast.textContent=t;toast.hidden=false;clearTimeout(delay);delay=setTimeout(()=>toast.hidden=true,3100)}
 function save(){try{localStorage.setItem(prefsKey,JSON.stringify(prefs));return true}catch{say('Penyimpanan browser penuh.');return false}}
 const sidebar=create('aside'),bar=create('div','<button id="menu" aria-label="Menu" aria-expanded="true">☰</button><h1 id="heading"></h1><input id="find" placeholder="Cari fitur..." list="features" aria-label="Cari fitur"><datalist id="features"></datalist><select id="mode" aria-label="Mode"><option>Sederhana</option><option>Lanjutan</option></select><button id="showPreview">Preview</button>','bar'),work=create('div','','work');
 const small=matchMedia('(max-width:760px)');
 main.prepend(sidebar,bar,work);
 sidebar.innerHTML='<div class="brand"><i>V</i><span>Viewer Euy</span></div>';
 const home=create('div','<div id="stats"><div><small>Avatar aktif</small><b id="num"></b></div><div><small>Map aktif</small><b class="accent" id="mapName"></b></div><div><small>FPS preview</small><b id="fps"></b></div></div><div id="home"><div class="stack" id="left"></div><div class="stack" id="right"></div></div>');
 work.append(home);
 const stage=create('div','','stage'),handle=create('div','<i></i>','handle');
 stage.append($('preview'),handle);handle.hidden=true;
 const view=create('section','<div class="row"><h2 style="margin:0 auto 0 0">Preview dunia</h2><button id="edit">Edit posisi</button><button id="closePreview" aria-label="Tutup preview">×</button></div>');
 view.append(stage);
 const controls=create('div','<button id="resetBox">Penuhi layar</button><button id="applyBox" class="primary">Terapkan</button><button id="cancelBox">Batal</button>');controls.className='row';controls.hidden=true;view.append(controls);
 const ratios=create('div','<select id="ratio" aria-label="Rasio layar"><option>16:9</option><option>9:16</option><option>Custom</option></select><button id="size" hidden>Ukuran</button>');ratios.className='row';ratios.append($('open'),$('copy'));view.append(ratios,$('renderStatus'));
 const quick=create('section','<h2>Kontrol cepat</h2><div id="quick"></div><details><summary>Atur tombol</summary><div id="choose"></div></details>');
 const presets=create('section','<h2>Preset LIVE</h2><div class="row"><select id="profiles" aria-label="Preset"></select><button id="use">Terapkan</button><button id="add">Simpan baru</button><button id="del">Hapus</button></div><small>Disimpan di browser ini. Level dan XP tetap.</small>');
 $('left').append(view,presets);$('right').append(quick,live);
 live.querySelector('h2').textContent='TikTok LIVE';
 live.querySelectorAll('p:not([id])').forEach(e=>e.className='simpleHide');
 oldPreview.querySelector('h2').textContent='Uji avatar';oldPreview.append(sec('msg')); // both sets of simulator controls
 // Keep original inputs and listeners, including preset and local sync.
 const tools=create('section','<div class="demoRow"><button id="demoAdd">+ 8 avatar demo</button><button id="demoClear">Bersihkan demo</button><button id="demoMore">Simulator</button></div>','avatarTools');
 $('left').insertBefore(tools,presets);
 $('demoAdd').onclick=()=>$('seed').click();
 $('demoClear').onclick=()=>$('clearDemo').click();
 $('demoMore').onclick=()=>go('Event','Simulator');
 $('demoAdd').hidden=$('seed').hidden;
 $('demoClear').hidden=$('clearDemo').hidden;
 if($('seed').hidden&&$('clearDemo').hidden)$('demoMore').hidden=true;
 const demoRow=tools.querySelector('.demoRow');
 if(demoRow&&[...demoRow.children].every(b=>b.hidden))demoRow.hidden=true;
 $('clearDemo').textContent='Bersihkan avatar demo';
 $('demoClear').title=$('clearDemo').title='Keluarkan avatar demo dari layar. Level dan XP tetap tersimpan.';
 const distance=$('avatarSpacing').closest('label');
 const hint=distance.nextElementSibling;
 hint.textContent='0% bebas · 55% seimbang · 100% renggang';
 distance.firstChild.textContent='Jarak avatar ';
 tools.append(distance,hint);
 $('avatarSpacing').addEventListener('input',()=>$('avatarSpacingValue').textContent=$('avatarSpacing').value+'%');
 const layout=create('section','<h2>Tampilan avatar</h2>','avatarLayout');
 work.append(layout);
 for(const id of ['scale','limit','spacing','expressions','nickname','username'])layout.append($(id).closest('label'));
 const jump=create('button','Atur jarak avatar di Dashboard');jump.onclick=()=>{go('Dashboard');$('avatarSpacing').focus();tools.scrollIntoView({block:'center'})};layout.append(jump);
 const more=create('button','Ukuran & batas avatar');more.onclick=()=>go('Avatar','Tampilan');tools.append(more);
 sec('partyTest').querySelector('h2').after($('giftReward').closest('label'));
 for(const [id,unit] of [['scale','×'],['spacing',' px']]){
  const input=$(id),value=create('output');input.before(value);
  const update=()=>value.textContent=input.value+unit;input.addEventListener('input',update);update();
 }
 oldPreview.querySelector('.row').after($('capacity'),$('status'));
 const erase=create('button','Hapus data demo','eraseDemo');
 erase.hidden=$('clearDemo').hidden;
 $('clearDemo').after(erase);
 erase.onclick=()=>{
  const state=get(),ids=Object.keys({...state.archive,...state.viewers}).filter(id=>id.startsWith('demo:'));
  if(!ids.length)return say('Tidak ada data demo.');
  if(ViewerRaid.live(state.raid))return say('Tunggu hingga raid berakhir.');
  if(!confirm('Hapus '+ids.length+' akun demo beserta XP dan levelnya? Data penonton LIVE tetap tersimpan.'))return;
  for(const id of ids){delete state.viewers[id];if(state.archive)delete state.archive[id];}
  const demo=id=>typeof id==='string'&&id.startsWith('demo:');
  if(demo(state.announcement?.hostId))state.announcement=null;
  if(demo(state.party?.hostId))state.party=null;
  else if(state.party)state.party.participants=state.party.participants.filter(id=>!demo(id));
  for(const v of Object.values({...state.archive,...state.viewers}))if(Array.isArray(v.familiar))v.familiar=v.familiar.filter(x=>!demo(x?.id));
  if(publish())say('Data demo dihapus.');
 };

 $('renderStatus').hidden=true;
 const roster=create('details','<summary>Daftar hero dan perintah</summary>');$('mlNames').before(roster);roster.append($('mlNames'));
 const help=create('details','<summary>Panduan perintah simulator</summary>');const commands=sec('msg').querySelector('p');if(commands){commands.before(help);help.append(commands)}
 const info=create('section','<h2>Antarmuka</h2><label>Aksen <select id="accent"><option>Emerald</option><option>Biru</option><option>Ungu</option><option>Emas</option></select></label><p>Alt + P untuk preview, Alt + D untuk dashboard, Alt + M untuk musik lokal. Tekan / untuk mencari.</p><div id="updates"></div>');
 const links=create('section','<h2>Output siaran</h2><div class="row" id="links"></div><p>Atur posisi dunia di Dashboard. Samakan rasio sumber di Studio dengan preview. Playlist memakai sumber terpisah.</p>');
 for(const id of ['open','copy','liveCopy','studioTest']){const b=create('button');b.textContent=$(id).textContent;b.hidden=$(id).hidden;b.onclick=()=>$(id).click();links.querySelector('#links').append(b)}
 const streamDeckEl=$('streamDeckTools');
 if(localMode&&streamDeckEl){streamDeckEl.hidden=false;window.ViewerStreamDeck?.mount(streamDeckEl);}
 const scoreEl=$('scoreTools');
 if(localMode&&scoreEl){scoreEl.hidden=false;window.ViewerScoreUI?.mount(scoreEl);}
 if(localMode){
  const extra=create('div','<p style="margin:12px 0 6px;font-weight:700">Link overlay terpisah (OBS / TikTok LIVE Studio)</p>','extraLinks');
  for(const [label,path] of [['Avatar Viewer','/index.html?overlay=1'],['Stream Deck','/streamdeck-overlay.html'],['Skor / Counter','/streamdeck-counter.html'],['Playlist Musik','/playlist.html']]){
   const url=location.origin+path;
   const row=create('div','<small style="min-width:110px">'+label+'</small><input readonly style="flex:1;min-width:180px;font-family:monospace;font-size:12px">');
   row.className='row';row.style.marginTop='6px';row.querySelector('input').value=url;
   const cp=create('button','Salin');cp.onclick=()=>navigator.clipboard?.writeText(url).then(()=>say('Disalin: '+label)).catch(()=>say(url));
   const op=create('button','Buka');op.onclick=()=>window.open(url,'_blank','noopener');
   row.append(cp,op);extra.append(row);
  }
  links.append(extra);
 }
 const pages={
 Dashboard:{Utama:home},
 Penonton:{Daftar:sec('viewers'),Akses:sec('permissions')},
 Avatar:{Tampilan:layout,Hero:sec('mlHeroMode'),Outfit:sec('styleGallery'),Atlas:sec('atlas')},
 Dunia:{'Map & performa':sec('environmentMode')},
 Event:{'Boss raid':sec('raidSpawn'),Simulator:oldPreview},
 Gift:{'Gift & pesta':sec('partyTest')},
 Musik:{Playlist:sec('musicEnabled')},
 'Stream Deck':{Deck:streamDeckEl},
 'Skor / Counter':{Skor:scoreEl},
 Overlay:{Output:links,Cloud:sec('cloudConnect')},
 Pengaturan:{Tampilan:info,Akun:$('accountTools'),Server:$('serverControl'),Informasi:notice}
 };
 const paths=['M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z','M15 21v-3a6 6 0 0 0-12 0v3 M9 4a4 4 0 1 0 .01 0 M16 5q7 3 0 7 M18 14q4 1 4 7','M8 3 2 6l2 5 3-1v11h10V10l3 1 2-5-6-3q-4 6-8 0z','M2 5l6-3 8 3 6-3v17l-6 3-8-3-6 3z M8 2v17 M16 5v17','M3 3l5 1 13 16 M21 3l-5 1L3 20 M3 15l5 6 M21 15l-5 6','M3 8h18v5H3z M5 13v8h14v-8 M12 8v13 M12 8Q1 6 7 3q3-2 5 5Q23 6 17 3q-3-2-5 5','M9 18V5l12-3v13 M9 18a3 3 0 1 1-3-3h3 M21 15a3 3 0 1 1-3-3h3','M3 3h5v5H3z M10 3h5v5h-5z M17 3h4v5h-4z M3 10h5v5H3z M10 10h5v5h-5z M17 10h4v5h-4z M3 17h5v4H3z M10 17h5v4h-5z M17 17h4v4h-4z','M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z M9 9v6 M15 9v6 M7 12h4 M13 12h4','M2 4h20v14H2z M12 18v3 M7 21h10','M3 6h6m4 0h8M3 18h11m4 0h3 M9 4h4v4H9z M14 16h4v4h-4z'];
 const tabs=create('div');tabs.className='tabs';work.prepend(tabs);
 const search=new Map(),buttons={},nodes=[];
 Object.entries(pages).forEach(([name,items],i)=>{
  for(const [label,el] of Object.entries(items)){
   if(!el||el.hidden){delete items[label];continue}
   work.append(el);nodes.push(el);
   search.set(name+' · '+label,[name,label]);
   for(const c of el.querySelectorAll('button,label')){const t=c.firstChild?.textContent.trim()||c.textContent.trim();if(t&&t.length<55&&!c.hidden&&!c.closest('[hidden]'))search.set(t,[name,label,c])}
  }
  if(!Object.keys(items).length)return;
  if([0,4,9].includes(i))sidebar.append(create('small',['STUDIO','INTERAKSI','SISTEM'][[0,4,9].indexOf(i)]));
  const b=create('button','<svg viewBox="0 0 24 24"><path d="'+paths[i]+'"/></svg><span>'+name+'</span>');b.title=name;b.setAttribute('aria-label',name);b.onclick=()=>go(name);sidebar.append(b);buttons[name]=b;
 });
 for(const term of ['hapus avatar demo','bersihkan demo','sembunyikan demo'])search.set(term,['Dashboard','Utama',$('demoClear')]);
 search.set('jarak avatar',['Dashboard','Utama',distance]);
 for(const k of search.keys())$('features').append(new Option(k,k));
 header.hidden=true;
 const history=create('section','<h2>Aktivitas terbaru</h2><div id="activity"></div>');
 $('right').append(history);
 let previous='';
 function recent(){
   if(home.hidden||document.hidden)return;
   const cur=get(),now=Date.now(),timeout=cur.settings?.avatarTimeout||60000;
   const rows=Object.values(cur.viewers).filter(v=>v.active&&!v.hidden&&!v.departed&&now-v.lastSeen<timeout).sort((a,b)=>b.lastSeen-a.lastSeen).slice(0,4).map(v=>String(v.username||v.name||'Viewer')+' · Lv. '+(v.level||1));
   const sign=rows.join('|')||'Belum ada avatar aktif';
   if(sign===previous)return;previous=sign;$('activity').replaceChildren();
   for(const row of rows.length?rows:[sign]){const item=create('p');item.textContent=row;$('activity').append(item)}
 }
 recent();setInterval(recent,3500);main.querySelectorAll(':scope > .grid').forEach(e=>e.hidden=true);
 function compact(v){main.classList.toggle('compact',!!v);$('menu').setAttribute('aria-expanded',String(!v))}
 compact(small.matches||prefs.mini);small.onchange=()=>compact(small.matches||prefs.mini);
 $('menu').onclick=()=>{compact(!main.classList.contains('compact'));if(!small.matches){prefs.mini=main.classList.contains('compact');save()}};
 main.addEventListener('click',e=>{if(small.matches&&!sidebar.contains(e.target)&&e.target!==$('menu'))compact(true)},true);
 function go(name,label){
  const items=pages[name];if(!buttons[name])return;
  for(const id of ['scale','spacing'])$(id).dispatchEvent(new Event('input'));
  label??=Object.keys(items)[0];nodes.forEach(n=>n.hidden=n!==items[label]);
  for(const k in buttons)buttons[k].classList.toggle('active',k===name);
  $('heading').textContent=name;tabs.replaceChildren();tabs.hidden=Object.keys(items).length<2;
  for(const k in items){const b=create('button');b.textContent=k;b.classList.toggle('activeTab',k===label);b.onclick=()=>go(name,k);tabs.append(b)}
  if(small.matches)compact(true);window.scrollTo(0,0);
 }
 function find(){const q=$('find').value.trim().toLowerCase();if(!q)return;const match=search.get($('find').value)||[...search].find(([s])=>s.toLowerCase().includes(q))?.[1];if(!match)return say('Fitur tidak ditemukan');if(match[2]?.closest('details'))match[2].closest('details').open=true;if(match[2]?.closest('.simpleHide')){$('mode').value='Lanjutan';$('mode').onchange()}go(match[0],match[1]);$('find').value='';match[2]?.scrollIntoView({block:'center'})}
 $('find').onchange=find;$('find').onkeydown=e=>{if(e.key==='Enter')find()};
 const actions=[['⚔','Mulai boss','raidSpawn'],['◈','Uji gift','giftFxTest'],['▧','Ganti map','Dunia'],['♫','Musik','Musik'],['⊞','Stream Deck','Stream Deck'],['▤','Skor / Counter','Skor / Counter'],['✦','Uji pesta','partyTest'],['◉','Uji raid','raidTest'],['+','8 avatar demo','seed'],['■','Stop boss','raidStop'],['♙','Penonton','Penonton'],['↗','Overlay','Overlay']];
 function refreshQuick(){
  $('quick').replaceChildren();$('choose').replaceChildren();
  for(const [icon,title,id] of actions){
   if((id==='Musik'||id==='Stream Deck'||id==='Skor / Counter')&&!localMode)continue;
   const box=create('label','<input type="checkbox"> '+title);$('choose').append(box);const c=box.firstChild;
   c.checked=(prefs.quick||['raidSpawn','giftFxTest','Dunia',localMode?'Musik':'Overlay']).includes(id);
   c.onchange=()=>{prefs.quick=[...$('choose').querySelectorAll('input:checked')].map(x=>x.value);save();refreshQuick()};c.value=id;
   if(c.checked){const b=create('button','<em>'+icon+'</em>'+title);b.onclick=()=>buttons[id]?go(id):$(id).click();$('quick').append(b)}
  }
 }
 refreshQuick();
 let draft=null;
 function redraw(){
  const r=draft||studioRect(get().settings);placeStudio($('preview'),r);placeStudio(handle,r);
  handle.hidden=controls.hidden=!draft;$('edit').hidden=!!draft;
  const off=!$('previewEnabled').checked;view.hidden=off;$('home').classList.toggle('single',off);$('showPreview').textContent=off?'Buka preview':'Tutup preview';
 }
 function show(force){go('Dashboard');if(force===undefined||force===$('previewEnabled').checked)$('previewEnabled').click();draft=null;redraw()}
 $('closePreview').onclick=$('showPreview').onclick=()=>show();
 $('previewEnabled').addEventListener('change',()=>redraw());
 $('edit').onclick=()=>{draft=studioRect(get().settings).slice();redraw()};
 $('resetBox').onclick=()=>{draft=[0,0,100,100];redraw()};
 $('cancelBox').onclick=()=>{draft=null;redraw()};
 $('applyBox').onclick=()=>{get().settings.studioBox=draft;draft=null;if(publish())say('Posisi disimpan');redraw()};
 handle.onpointerdown=e=>{
  const r=draft.slice(),box=stage.getBoundingClientRect(),resize=e.target!==handle;
  if(!box.width||!box.height)return;
  handle.setPointerCapture(e.pointerId);
  handle.onpointermove=m=>{
   if(!draft)return;
   const dx=100*(m.clientX-e.clientX)/box.width,dy=100*(m.clientY-e.clientY)/box.height;
   const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
   draft=resize?[r[0],r[1],clamp(r[2]+dx,15,100-r[0]),clamp(r[3]+dy,15,100-r[1])]:[clamp(r[0]+dx,0,100-r[2]),clamp(r[1]+dy,0,100-r[3]),r[2],r[3]];redraw()
  };handle.onlostpointercapture=()=>handle.onpointermove=null;
 };
 function ratio(){
  const val=prefs.ratio||'16:9';$('ratio').value=val;$('size').hidden=val!=='Custom';
  const [w,h]=(val==='Custom'?prefs.size||'1:1':val).split(':').map(Number);
  stage.style.aspectRatio=w+'/'+h;stage.style.maxWidth=(460*w/h)+'px'
 }
 $('ratio').onchange=()=>{prefs.ratio=$('ratio').value;save();ratio()};
 $('size').onclick=()=>{const val=prompt('Lebar:tinggi',prefs.size||'1080:1080');if(!val)return;if(!/^[1-9]\d{0,3}:[1-9]\d{0,3}$/.test(val))return say('Contoh ukuran 1080:1920');prefs.size=val;save();ratio()};
 const musicKeys=['musicEnabled','musicAutoClub','musicDance','musicDanceMode','musicLights','musicScope'];
 function profiles(){const list=$('profiles');list.replaceChildren();prefs.profiles.forEach((v,i)=>list.append(new Option(v.name,i)));$('del').disabled=$('use').disabled=!list.length;if(!list.length)list.append(new Option('Belum ada preset',''))}
 $('add').onclick=()=>{
  const name=prompt('Nama preset LIVE')?.trim().slice(0,45);if(!name)return;
  const data=structuredClone(get().settings);for(const k of ['blockedWords','avatar','bubble'])delete data[k];
  const music=localMode?musicKeys.map(k=>$(k).type==='checkbox'?$(k).checked:$(k).value):null;
  prefs.profiles.push({name,data,music,ratio:prefs.ratio,size:prefs.size});if(save())say('Preset disimpan');profiles();$('profiles').selectedIndex=prefs.profiles.length-1;
 };
 $('del').onclick=()=>{if(confirm('Hapus preset terpilih?')){prefs.profiles.splice($('profiles').selectedIndex,1);save();profiles()}};
 $('use').onclick=()=>{
  if(ViewerRaid.live(get().raid))return say('Tunggu sampai raid selesai');
  const p=prefs.profiles[$('profiles').selectedIndex];if(!p)return;
  const state=get(),raw=structuredClone(p.data||{});
  for(const k of ['blockedWords','avatar','bubble'])delete raw[k];
  const clean={...ViewerParty.config(raw),...ViewerRaid.config(raw),...ViewerLive.settings(raw)};
  for(const k of ['blockedWords','avatar','bubble'])delete clean[k];
  if(Number.isFinite(clean.limit))clean.limit=Math.round(clean.limit);
  clean.ttsEnabled=false;
  state.settings={...state.settings,...clean};
  if(localMode&&p.music){musicKeys.forEach((k,i)=>$(k)[$(k).type==='checkbox'?'checked':'value']=p.music[i]);$('musicEnabled').onchange()}
  prefs.ratio=p.ratio;prefs.size=p.size;save();ratio();draft=null;renderSettings();$('mlHeroMode').checked=!!state.settings.mlHeroMode;redraw();if(publish())say('Preset diterapkan')
 };
 function style(){
  document.documentElement.style.setProperty('--a',({Emerald:'#76e5ba',Biru:'#80b8ff',Ungu:'#bf9cff',Emas:'#ebc47b'})[prefs.accent]||'#76e5ba');
  work.classList.toggle('advanced',prefs.mode==='Lanjutan');for(const group of work.querySelectorAll('.advancedGroup'))group.open=prefs.mode==='Lanjutan'
 }
 for(const id of ['accent','mode']){if(prefs[id])$(id).value=prefs[id];$(id).onchange=()=>{prefs[id]=$(id).value;save();style()}}
 for(const ids of [['raidIdle','raidQuiet','raidReward'],['environmentInterval'],['partyMaxParticipants'],['musicLights','musicDanceMode']]){
  const group=create('details','<summary>Pengaturan lanjutan</summary>');group.className='advancedGroup';
  const anchor=$(ids[0]).closest('label');anchor.before(group);
  for(const id of ids)group.append($(id).closest('label'));
 }
 for(const group of work.querySelectorAll('.advancedGroup'))group.open=prefs.mode==='Lanjutan';
 document.addEventListener('keydown',e=>{
  if(e.target.closest('input,select,textarea,[contenteditable]')||e.repeat)return;
  if(e.key==='Escape'){compact(small.matches||prefs.mini);draft=null;redraw()}
  if(e.key==='/'&&!e.ctrlKey){e.preventDefault();$('find').focus()}
  if(e.altKey&&['KeyP','KeyD','KeyM'].includes(e.code)){e.preventDefault();if(e.code==='KeyP')show();else go(e.code==='KeyD'?'Dashboard':'Musik')}
 });
 new MutationObserver(()=>{const t=$('status').textContent;if(t&&!t.includes('tersinkron')&&!t.includes('://'))say(t)}).observe($('status'),{childList:true});
 function stats(){if(home.hidden||document.hidden)return;$('num').textContent=count()+' / '+get().settings.limit;
 const theme=ViewerEnvironment.resolve(get().settings).theme;
 $('mapName').textContent=[...$('environmentTheme').options].find(o=>o.value===theme)?.textContent||theme;
 $('fps').textContent=view.hidden?'Jeda':$('renderStatus').textContent.match(/\d+ FPS/)?.[0]||'—'}
 profiles();style();ratio();go('Dashboard');redraw();stats();setInterval(stats,1000);
 if(localMode){
  const update=create('button','Periksa pembaruan');$('updates').append(update);
  async function check(manual){
   if(update.disabled)return;
   update.disabled=true;
   try{
    const res=await fetch('/version.json',{cache:'no-store',signal:AbortSignal.timeout(3000)});
    if(!res.ok)throw Error();
    const current=await res.json();
    const remote=await fetch('https://viewer-euy.vercel.app/version.json',{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(7000)});
    if(!remote.ok)throw Error();
    const next=await remote.json();
    if(!studioNewer(next,current)){if(manual)say('Belum ada versi yang lebih baru');return;}
    const [major,minor,patch,beta,revision]=studioVersion(next);
    const label=beta+(revision?'.'+revision:'');
    const tag='v'+[major,minor,patch].join('.')+'-local-beta.'+label;
    const project='Farhan2666/VIEWER-EUY';
    const root='https://github.com/'+project;
    const published=await fetch('https://api.github.com/repos/'+project+'/releases/tags/'+tag,{credentials:'omit',signal:AbortSignal.timeout(6000)});
    if(published.status===404){if(manual)say('Beta '+label+' belum dirilis untuk Windows.');return;}
    if(!published.ok)throw Error();
    const release=await published.json();
    if(release.tag_name!==tag||release.draft||!release.assets?.some(a=>/^Viewer-Euy-Windows-x64.*[.]zip$/i.test(a.name)&&a.state==='uploaded')){
     if(manual)say('Paket Windows belum tersedia.');return;
    }
    say('Beta '+label+' tersedia di Pengaturan');update.textContent='Lihat Beta '+label;
    update.onclick=()=>{if(confirm('Buka rilis resmi Beta '+label+'? Instalasi dilakukan manual.'))window.open(root+'/releases/tag/'+tag,'_blank','noopener')};
   }catch{if(manual)say('Pemeriksaan update gagal. Coba lagi nanti.')}
   finally{update.disabled=false;}
  }
  update.onclick=()=>check(true);check(false)
 }
}

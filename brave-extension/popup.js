'use strict';
const $=id=>document.getElementById(id);
async function send(capture){const m=/^(\d{4,5}):([a-f0-9]{64})$/.exec($('pair').value.trim());if(!m){$('status').textContent='Salin kode pairing yang valid.';return;}const port=Number(m[1]);if(port<1024||port>65535)return;
 const [tab]=await chrome.tabs.query({active:true,currentWindow:true});if(!tab?.url?.startsWith('https://www.youtube.com/')){$('status').textContent='Buka tab www.youtube.com terlebih dahulu.';return;}
 $('status').textContent='Menghubungkan...';try{const r=await chrome.runtime.sendMessage({target:'worker',op:'start',port,token:m[2],tabId:tab.id,capture});$('status').textContent=r?.ok?(r.capture?'Terhubung. Analisis audio aktif.':'Terhubung. Kontrol musik saja.'):(r?.error||'Gagal menghubungkan.');}catch(e){$('status').textContent=e.message;}
}
$('start').onclick=()=>send(true);$('control').onclick=()=>send(false);$('stop').onclick=async()=>{try{await chrome.runtime.sendMessage({target:'worker',op:'stop'});$('status').textContent='Terputus.';}catch(e){$('status').textContent=e.message;}};

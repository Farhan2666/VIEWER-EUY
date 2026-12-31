'use strict';

(function () {
  const STYLE_ID = 'viewer-score-ui-styles';
  const CSS = `
    .sc-wrap { display: flex; flex-direction: column; gap: 14px; color: #f1f5f9; }
    .sc-top {
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
      padding: 12px 14px; background: #141824; border: 1px solid #2e364d; border-radius: 12px;
    }
    .sc-title { font-weight: 800; font-size: 14px; display: flex; align-items: center; gap: 8px; }
    .sc-dot { width: 9px; height: 9px; border-radius: 50%; background: #ef4444; box-shadow: 0 0 8px #ef4444; }
    .sc-dot.on { background: #22c55e; box-shadow: 0 0 8px #22c55e; }
    .sc-url { font-family: ui-monospace, SFMono-Regular, monospace; font-size: 12px; color: #7dd3fc; word-break: break-all; margin-top: 3px; }
    .sc-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
    .sc-btn {
      background: #22293c; color: #f1f5f9; border: 1px solid #39435e; border-radius: 8px;
      padding: 7px 11px; font-size: 13px; font-weight: 600; cursor: pointer;
      display: inline-flex; align-items: center; gap: 6px;
    }
    .sc-btn:hover { background: #2d3752; border-color: #baf479; }
    .sc-btn.primary { background: #baf479; color: #14220d; border-color: #baf479; font-weight: 700; }
    .sc-btn.danger { background: rgba(239,68,68,0.16); color: #fca5a5; border-color: rgba(239,68,68,0.45); }

    .sc-preview-wrap {
      background: repeating-conic-gradient(#1f2433 0% 25%, #272d40 0% 50%) 0/18px 18px;
      border: 1px solid #35405c; border-radius: 12px; overflow: hidden; height: 150px;
      position: relative;
    }
    .sc-preview-wrap iframe { width: 100%; height: 100%; border: 0; background: transparent; pointer-events: none; }

    .sc-cards { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
    @media (max-width: 520px) { .sc-cards { grid-template-columns: 1fr; } }
    .sc-card {
      background: #141824; border: 1px solid #2e364d; border-radius: 14px;
      padding: 18px 12px 12px; text-align: center; cursor: pointer; user-select: none;
      transition: transform 0.1s ease, border-color 0.15s ease;
    }
    .sc-card:hover { border-color: var(--sc-c, #22c55e); }
    .sc-card:active { transform: scale(0.97); }
    .sc-val { font-size: 46px; font-weight: 900; color: var(--sc-c, #22c55e); line-height: 1.05; }
    .sc-name { font-size: 13px; font-weight: 800; text-transform: uppercase; color: #e2e8f0; margin-top: 6px; letter-spacing: 0.9px; }
    .sc-hint { font-size: 11px; color: #64748b; margin-top: 2px; }
    .sc-sub { margin-top: 12px; display: flex; justify-content: center; gap: 6px; flex-wrap: wrap; align-items: center; }
    .sc-sub button { padding: 5px 10px; font-size: 12px; border-radius: 7px; min-height: auto; }
    .sc-num {
      width: 68px; text-align: center; padding: 5px 6px; font-size: 13px; font-weight: 700;
      border-radius: 7px; border: 1px solid #39435e; background: #0d1018; color: #f8fafc;
    }

    .sc-panel {
      background: #141824; border: 1px solid #2e364d; border-radius: 12px; padding: 14px;
      display: flex; flex-direction: column; gap: 10px;
    }
    .sc-panel h4 { margin: 0; font-size: 14px; }
    .sc-panel summary { cursor: pointer; font-weight: 700; font-size: 13px; color: #e2e8f0; }
    .sc-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 10px; }
    .sc-edit-row {
      display: grid; grid-template-columns: 1fr 56px 56px auto; gap: 8px; align-items: end;
      padding: 10px; background: #0f131f; border: 1px solid #262e45; border-radius: 10px;
    }
    @media (max-width: 560px) { .sc-edit-row { grid-template-columns: 1fr 1fr; } }
    .sc-field { display: flex; flex-direction: column; gap: 4px; }
    .sc-field label { font-size: 11px; font-weight: 700; text-transform: uppercase; color: #94a3b8; margin: 0; }
    .sc-field input, .sc-field select { width: 100%; padding: 7px 9px; font-size: 13px; }
    .sc-toast {
      position: fixed; bottom: 18px; left: 50%; transform: translateX(-50%);
      background: #1e293b; border: 1px solid #baf479; color: #fff; padding: 8px 14px;
      border-radius: 999px; font-size: 13px; font-weight: 600; opacity: 0;
      pointer-events: none; transition: opacity 0.2s ease; z-index: 10000;
    }
    .sc-toast.show { opacity: 1; }
  `;

  function ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const apiPost = (ep, body) => fetch(`/local/streamdeck${ep}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-viewer-local': '1' },
    body: JSON.stringify(body || {}),
  });

  function mount(container) {
    if (!container || container.dataset.scMounted === '1') return;
    container.dataset.scMounted = '1';
    ensureStyles();

    let state = { counters: [], settings: { counterStyle: {} } };

    container.innerHTML = `
      <div class="sc-wrap">
        <div class="sc-top">
          <div>
            <div class="sc-title">
              <span class="sc-dot" id="sc-dot"></span>
              <span>Skor WIN &amp; LOSS (Overlay Terpisah TikTok LIVE Studio / OBS)</span>
            </div>
            <div class="sc-url" id="sc-url">http://127.0.0.1:17851/streamdeck-counter.html</div>
          </div>
          <div class="sc-row">
            <button type="button" class="sc-btn primary" id="sc-copy">📋 Salin Overlay Skor</button>
            <button type="button" class="sc-btn" id="sc-open">↗ Preview Overlay</button>
            <button type="button" class="sc-btn danger" id="sc-reset-all">↺ Reset Semua</button>
          </div>
        </div>

        <div class="sc-preview-wrap">
          <iframe id="sc-preview-frame" src="/streamdeck-counter.html" title="Preview Skor"></iframe>
        </div>

        <div class="sc-cards" id="sc-cards"></div>

        <div class="sc-panel">
          <h4>🎨 Tema, Font &amp; Tampilan Overlay Skor</h4>
          <div class="sc-grid">
            <div class="sc-field">
              <label>Tema</label>
              <select id="sc-theme">
                <option value="dark-pill">Dark Pill (Klasik)</option>
                <option value="neon-cyber">Neon Cyber Glow</option>
                <option value="minimal-glass">Minimal Glass</option>
                <option value="esports-bold">Esports Bold (Miring)</option>
                <option value="retro-pixel">Retro Pixel</option>
                <option value="clean-outline">Clean Outline (Tanpa Kotak)</option>
                <option value="solid-badge">Solid Badge (Blok Warna)</option>
                <option value="split-chip">Split Chip (Dua Warna)</option>
                <option value="cyber-hud">Cyber HUD (Sudut Miring)</option>
                <option value="gold-luxury">Gold Luxury (Emas)</option>
                <option value="pastel-soft">Pastel Soft (Cerah Kapsul)</option>
                <option value="rgb-border">RGB Gamer (Animasi)</option>
              </select>
            </div>
            <div class="sc-field">
              <label>Jenis Font</label>
              <select id="sc-font">
                <option value="system">Modern Sans (Segoe UI)</option>
                <option value="display">Tebal Display (Impact)</option>
                <option value="mono">Gaming Mono (Consolas)</option>
                <option value="rounded">Rounded (Trebuchet MS)</option>
                <option value="condensed">Esports Condensed</option>
                <option value="serif">Klasik Serif (Georgia)</option>
              </select>
            </div>
            <div class="sc-field">
              <label>Susunan</label>
              <select id="sc-layout">
                <option value="horizontal">Mendatar (Horizontal)</option>
                <option value="vertical">Menurun (Vertical)</option>
              </select>
            </div>
            <div class="sc-field">
              <label>Ukuran Font (<span id="sc-size-lbl">30</span>px)</label>
              <input id="sc-size" type="range" min="16" max="72" value="30" />
            </div>
            <div class="sc-field">
              <label>Lengkung Sudut (<span id="sc-rad-lbl">16</span>px)</label>
              <input id="sc-radius" type="range" min="0" max="36" value="16" />
            </div>
            <div class="sc-field">
              <label>Opasitas Latar (<span id="sc-op-lbl">88</span>%)</label>
              <input id="sc-opacity" type="range" min="0" max="100" value="88" />
            </div>
            <div class="sc-field">
              <label>Jarak Antar Skor (<span id="sc-gap-lbl">14</span>px)</label>
              <input id="sc-gap" type="range" min="0" max="48" value="14" />
            </div>
            <div class="sc-field" style="justify-content:center;gap:8px;">
              <label><input id="sc-icons" type="checkbox" checked style="width:auto;margin-right:6px;" />Tampilkan Ikon/Emoji</label>
              <label><input id="sc-sep" type="checkbox" checked style="width:auto;margin-right:6px;" />Tampilkan Tanda Titik Dua (:)</label>
            </div>
            <div class="sc-field">
              <label>Custom Font (Nama Font PC / Google Font)</label>
              <input id="sc-custom-font" type="text" placeholder="Orbitron, Press Start 2P, Poppins..." list="sc-font-presets" />
              <datalist id="sc-font-presets">
                <option value="Orbitron"></option>
                <option value="Press Start 2P"></option>
                <option value="Bebas Neue"></option>
                <option value="Poppins"></option>
                <option value="Montserrat"></option>
                <option value="Bungee"></option>
                <option value="Audiowide"></option>
                <option value="Righteous"></option>
              </datalist>
            </div>
            <div class="sc-field" style="justify-content:flex-end;">
              <button type="button" class="sc-btn" id="sc-test-anim" style="justify-content:center;">✨ Tes Animasi Tema</button>
            </div>
          </div>
          <div style="padding-top:10px;border-top:1px solid #262e45;display:flex;flex-direction:column;gap:8px;">
            <label style="font-size:13px;font-weight:700;cursor:pointer;">
              <input id="sc-use-colors" type="checkbox" style="width:auto;margin-right:6px;" />Aktifkan Warna Kustom (Override Tema)
            </label>
            <div class="sc-grid" id="sc-color-row">
              <div class="sc-field"><label>Warna Teks</label><input id="sc-text-color" type="color" value="#ffffff" style="height:36px;padding:2px;" /></div>
              <div class="sc-field"><label>Warna Latar</label><input id="sc-bg-color" type="color" value="#0f1117" style="height:36px;padding:2px;" /></div>
              <div class="sc-field"><label>Warna Border</label><input id="sc-border-color" type="color" value="#22c55e" style="height:36px;padding:2px;" /></div>
            </div>
          </div>
          <small>Perubahan tema, font, warna, dan animasi langsung diterapkan real-time di overlay TikTok LIVE Studio / OBS tanpa perlu refresh.</small>
        </div>

        <details class="sc-panel">
          <summary>✏️ Kustom Label, Warna &amp; Ikon WIN / LOSS</summary>
          <div id="sc-custom-list" style="display:flex;flex-direction:column;gap:8px;margin-top:8px;"></div>
          <small id="sc-txt-info"></small>
        </details>
      </div>
      <div class="sc-toast" id="sc-toast"></div>
    `;

    const q = id => container.querySelector('#' + id);
    function toast(msg) {
      const t = q('sc-toast');
      t.textContent = msg;
      t.classList.add('show');
      clearTimeout(t._tm);
      t._tm = setTimeout(() => t.classList.remove('show'), 2000);
    }

    function renderCards() {
      const list = (state.counters || []).filter(c => c.id === 'win' || c.id === 'loss' || c.id === 'lose');
      const items = list.length ? list : (state.counters || []);
      q('sc-cards').innerHTML = items.map(c => `
        <div class="sc-card" style="--sc-c:${esc(c.color)}" data-cid="${esc(c.id)}">
          <div class="sc-val">${c.value}</div>
          <div class="sc-name">${c.icon || ''} ${esc(c.name)}</div>
          <div class="sc-hint">Klik kartu untuk +1</div>
          <div class="sc-sub">
            <button type="button" class="sc-btn" data-cdec="${esc(c.id)}">-1</button>
            <input type="number" min="0" class="sc-num" data-cset="${esc(c.id)}" value="${c.value}" title="Ketik angka lalu Enter" />
            <button type="button" class="sc-btn" data-crst="${esc(c.id)}" title="Reset ke 0">↺</button>
            <button type="button" class="sc-btn" data-cvis="${esc(c.id)}" data-vis="${c.visible === false ? '1' : '0'}" title="Tampil / Sembunyikan di overlay">${c.visible === false ? '🙈' : '👁'}</button>
          </div>
        </div>
      `).join('');

      q('sc-custom-list').innerHTML = items.map(c => `
        <div class="sc-edit-row" data-erow="${esc(c.id)}">
          <div class="sc-field"><label>Label</label><input type="text" maxlength="20" data-ename="${esc(c.id)}" value="${esc(c.name)}" /></div>
          <div class="sc-field"><label>Ikon</label><input type="text" maxlength="4" data-eicon="${esc(c.id)}" value="${esc(c.icon || '')}" style="text-align:center;" /></div>
          <div class="sc-field"><label>Warna</label><input type="color" data-ecolor="${esc(c.id)}" value="${esc(c.color || '#22c55e')}" style="height:36px;padding:2px;" /></div>
          <button type="button" class="sc-btn primary" data-esave="${esc(c.id)}">Simpan</button>
        </div>
      `).join('');
    }

    function renderStyleForm() {
      const cs = state.settings?.counterStyle || {};
      q('sc-theme').value = cs.theme || 'dark-pill';
      q('sc-font').value = cs.font || 'system';
      q('sc-custom-font').value = cs.customFont || '';
      q('sc-layout').value = cs.layout || 'horizontal';
      q('sc-size').value = cs.fontSize ?? 30;
      q('sc-size-lbl').textContent = cs.fontSize ?? 30;
      q('sc-radius').value = cs.radius ?? 16;
      q('sc-rad-lbl').textContent = cs.radius ?? 16;
      q('sc-opacity').value = cs.bgOpacity ?? 88;
      q('sc-op-lbl').textContent = cs.bgOpacity ?? 88;
      q('sc-gap').value = cs.gap ?? 14;
      q('sc-gap-lbl').textContent = cs.gap ?? 14;
      q('sc-icons').checked = cs.showIcons !== false;
      q('sc-sep').checked = cs.showSeparator !== false;
      q('sc-use-colors').checked = Boolean(cs.useCustomColors);
      q('sc-text-color').value = cs.textColor || '#ffffff';
      q('sc-bg-color').value = cs.bgColor || '#0f1117';
      q('sc-border-color').value = cs.borderColor || '#22c55e';
      q('sc-color-row').style.opacity = cs.useCustomColors ? '1' : '0.45';
    }

    async function load() {
      try {
        const res = await fetch('/local/streamdeck/state', { cache: 'no-store' });
        if (!res.ok) return;
        state = await res.json();
        q('sc-url').textContent = `${location.origin}/streamdeck-counter.html`;
        if (state.textDir) q('sc-txt-info').textContent = `File .txt otomatis diperbarui di: ${state.textDir}`;
        renderCards();
        renderStyleForm();
      } catch {}
    }

    let saveTimer;
    function pushStyle() {
      const counterStyle = {
        theme: q('sc-theme').value,
        font: q('sc-font').value,
        customFont: q('sc-custom-font').value.trim(),
        layout: q('sc-layout').value,
        fontSize: Number(q('sc-size').value) || 30,
        radius: Number(q('sc-radius').value) || 0,
        bgOpacity: Number(q('sc-opacity').value) || 0,
        gap: Number(q('sc-gap').value) || 0,
        showIcons: q('sc-icons').checked,
        showSeparator: q('sc-sep').checked,
        useCustomColors: q('sc-use-colors').checked,
        textColor: q('sc-text-color').value,
        bgColor: q('sc-bg-color').value,
        borderColor: q('sc-border-color').value,
      };
      q('sc-size-lbl').textContent = counterStyle.fontSize;
      q('sc-rad-lbl').textContent = counterStyle.radius;
      q('sc-op-lbl').textContent = counterStyle.bgOpacity;
      q('sc-gap-lbl').textContent = counterStyle.gap;
      q('sc-color-row').style.opacity = counterStyle.useCustomColors ? '1' : '0.45';
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => apiPost('/settings', { counterStyle }), 90);
    }

    ['sc-theme', 'sc-font', 'sc-custom-font', 'sc-layout', 'sc-size', 'sc-radius', 'sc-opacity', 'sc-gap', 'sc-icons', 'sc-sep', 'sc-use-colors', 'sc-text-color', 'sc-bg-color', 'sc-border-color']
      .forEach(id => {
        q(id).addEventListener('input', pushStyle);
        q(id).addEventListener('change', pushStyle);
      });

    q('sc-test-anim').onclick = () => {
      q('sc-preview-frame')?.contentWindow?.postMessage({ type: 'sc-test-anim' }, '*');
    };

    q('sc-copy').onclick = () => {
      const u = `${location.origin}/streamdeck-counter.html`;
      navigator.clipboard?.writeText(u).then(() => toast('Link overlay skor disalin!')).catch(() => toast(u));
    };
    q('sc-open').onclick = () => window.open('/streamdeck-counter.html', '_blank', 'noopener');
    q('sc-reset-all').onclick = async () => {
      if (!confirm('Reset skor WIN & LOSS ke 0?')) return;
      await apiPost('/counter/reset-all', {});
      toast('Skor WIN & LOSS direset ke 0');
    };

    q('sc-cards').onclick = async e => {
      if (e.target.closest('[data-cset]')) { e.stopPropagation(); return; }
      const dec = e.target.closest('[data-cdec]');
      if (dec) { e.stopPropagation(); await apiPost('/counter/update', { id: dec.dataset.cdec, delta: -1 }); return; }
      const rst = e.target.closest('[data-crst]');
      if (rst) { e.stopPropagation(); await apiPost('/counter/update', { id: rst.dataset.crst, value: 0 }); return; }
      const vis = e.target.closest('[data-cvis]');
      if (vis) { e.stopPropagation(); await apiPost('/counter/update', { id: vis.dataset.cvis, visible: vis.dataset.vis === '1' }); return; }
      const card = e.target.closest('[data-cid]');
      if (card) await apiPost('/counter/update', { id: card.dataset.cid, delta: 1 });
    };

    q('sc-cards').addEventListener('change', async e => {
      const inp = e.target.closest('[data-cset]');
      if (!inp) return;
      const val = Math.max(0, parseInt(inp.value, 10) || 0);
      await apiPost('/counter/update', { id: inp.dataset.cset, value: val });
      toast(`Skor diset ke ${val}`);
    });

    q('sc-cards').addEventListener('keydown', e => {
      if (e.key === 'Enter' && e.target.closest('[data-cset]')) {
        e.target.blur();
      }
    });

    q('sc-custom-list').onclick = async e => {
      const btn = e.target.closest('[data-esave]');
      if (!btn) return;
      const id = btn.dataset.esave;
      const name = q('sc-custom-list').querySelector(`[data-ename="${id}"]`).value.trim();
      const icon = q('sc-custom-list').querySelector(`[data-eicon="${id}"]`).value.trim();
      const color = q('sc-custom-list').querySelector(`[data-ecolor="${id}"]`).value;
      if (!name) return toast('Label tidak boleh kosong');
      await apiPost('/counter/update', { id, name, icon, color });
      toast(`Tampilan "${name}" disimpan`);
    };

    function connectSSE() {
      const es = new EventSource('/local/streamdeck/events');
      es.onopen = () => q('sc-dot').classList.add('on');
      es.addEventListener('counters', e => { state.counters = JSON.parse(e.data); renderCards(); });
      es.onerror = () => { q('sc-dot').classList.remove('on'); es.close(); setTimeout(connectSSE, 2000); };
    }

    load();
    connectSSE();
  }

  window.ViewerScoreUI = { mount };
})();

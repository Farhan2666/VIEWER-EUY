'use strict';

(function () {
  const STYLE_ID = 'viewer-streamdeck-styles';
  const STYLES = `
    .sd-wrap { display: flex; flex-direction: column; gap: 14px; color: #f1f5f9; }
    .sd-top-bar {
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
      padding: 12px 14px; background: #141824; border: 1px solid #2e364d; border-radius: 12px;
    }
    .sd-status-row { display: flex; align-items: center; gap: 8px; font-weight: 700; font-size: 14px; }
    .sd-dot { width: 9px; height: 9px; border-radius: 50%; background: #ef4444; box-shadow: 0 0 8px #ef4444; }
    .sd-dot.on { background: #22c55e; box-shadow: 0 0 8px #22c55e; }
    .sd-url-line { font-family: ui-monospace, SFMono-Regular, monospace; font-size: 12px; color: #7dd3fc; word-break: break-all; margin-top: 3px; }
    .sd-btn-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
    .sd-btn {
      background: #22293c; color: #f1f5f9; border: 1px solid #39435e; border-radius: 8px;
      padding: 7px 11px; font-size: 13px; font-weight: 600; cursor: pointer;
      display: inline-flex; align-items: center; gap: 6px;
    }
    .sd-btn:hover { background: #2d3752; border-color: #76e5ba; }
    .sd-btn.primary { background: #baf479; color: #14220d; border-color: #baf479; font-weight: 700; }
    .sd-btn.primary:hover { background: #ccf79a; }
    .sd-btn.danger { background: rgba(239,68,68,0.16); color: #fca5a5; border-color: rgba(239,68,68,0.45); }

    .sd-counters { display: grid; grid-template-columns: repeat(auto-fill, minmax(126px, 1fr)); gap: 10px; }
    .sd-counter-card {
      background: #141824; border: 1px solid #2e364d; border-radius: 12px;
      padding: 12px 8px 9px; text-align: center; cursor: pointer; user-select: none;
      transition: transform 0.1s ease, border-color 0.15s ease;
    }
    .sd-counter-card:hover { border-color: var(--sd-c, #76e5ba); }
    .sd-counter-card:active { transform: scale(0.95); }
    .sd-counter-val { font-size: 30px; font-weight: 900; color: var(--sd-c, #76e5ba); line-height: 1.1; }
    .sd-counter-name { font-size: 11px; font-weight: 700; text-transform: uppercase; color: #94a3b8; margin-top: 4px; letter-spacing: 0.6px; }
    .sd-counter-sub { margin-top: 7px; display: flex; justify-content: center; gap: 5px; }
    .sd-counter-sub button { padding: 3px 8px; font-size: 11px; border-radius: 6px; min-height: auto; }

    .sd-toolbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
    .sd-tabs { display: flex; flex-wrap: wrap; gap: 6px; }
    .sd-tab {
      padding: 5px 11px; border-radius: 999px; font-size: 12px; background: #141824;
      border: 1px solid #2e364d; color: #a4acc0; cursor: pointer;
    }
    .sd-tab.active { background: #baf479; color: #14220d; border-color: #baf479; font-weight: 700; }
    .sd-search {
      flex: 1; min-width: 170px; max-width: 280px; background: #141824;
      border: 1px solid #2e364d; border-radius: 8px; padding: 7px 11px; color: #fff; font-size: 13px;
    }

    .sd-dropzone {
      border: 2px dashed #39435e; border-radius: 12px; padding: 12px 14px;
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
      background: rgba(20, 24, 36, 0.7); cursor: pointer; font-size: 13px; color: #a4acc0;
    }
    .sd-dropzone.drag { border-color: #baf479; background: rgba(186, 244, 121, 0.08); color: #fff; }

    .sd-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(156px, 1fr)); gap: 11px; }
    .sd-card {
      background: #141824; border: 1px solid #2e364d; border-radius: 12px; overflow: hidden;
      cursor: pointer; display: flex; flex-direction: column; position: relative;
      transition: transform 0.1s ease, border-color 0.15s ease, box-shadow 0.15s ease;
    }
    .sd-card:hover { border-color: #baf479; }
    .sd-card.firing { transform: scale(0.95); border-color: #22c55e; box-shadow: 0 0 0 3px rgba(34,197,94,0.35); }
    .sd-thumb {
      aspect-ratio: 16 / 11; background: #0d1018; display: flex; align-items: center;
      justify-content: center; overflow: hidden; position: relative;
    }
    .sd-thumb img, .sd-thumb video { width: 100%; height: 100%; object-fit: cover; pointer-events: none; }
    .sd-audio-tile { display: flex; flex-direction: column; align-items: center; gap: 4px; }
    .sd-pill {
      position: absolute; top: 6px; left: 6px; font-size: 10px; font-weight: 800; text-transform: uppercase;
      padding: 2px 6px; border-radius: 5px; background: rgba(0,0,0,0.78); color: #e2e8f0;
    }
    .sd-dur {
      position: absolute; bottom: 6px; right: 6px; font-size: 10px; font-weight: 700;
      padding: 2px 6px; border-radius: 5px; background: rgba(0,0,0,0.78); color: #fff;
    }
    .sd-card-btns { position: absolute; top: 6px; right: 6px; display: flex; gap: 4px; z-index: 2; }
    .sd-icon-btn {
      width: 26px; height: 26px; padding: 0; min-height: auto; justify-content: center;
      border-radius: 6px; background: rgba(11,13,18,0.85); border: 1px solid rgba(255,255,255,0.2); font-size: 12px;
    }
    .sd-card-foot { padding: 7px 9px; border-top: 1px solid #2e364d; }
    .sd-card-title { font-size: 12px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .sd-card-meta { font-size: 10px; color: #94a3b8; display: flex; justify-content: space-between; margin-top: 2px; }

    .sd-modal-bg {
      position: fixed; inset: 0; background: rgba(0,0,0,0.76); backdrop-filter: blur(4px);
      display: none; align-items: center; justify-content: center; z-index: 9999; padding: 14px;
    }
    .sd-modal-bg.open { display: flex; }
    .sd-modal {
      background: #1b2030; border: 1px solid #35405c; border-radius: 14px; width: 100%; max-width: 620px;
      max-height: 90vh; overflow-y: auto; padding: 18px; display: flex; flex-direction: column; gap: 12px;
    }
    .sd-modal h3 { margin: 0; font-size: 16px; display: flex; justify-content: space-between; align-items: center; }
    .sd-preview-box {
      background: #0d1018; border: 1px solid #2e364d; border-radius: 10px; padding: 10px;
      display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; min-height: 130px;
    }
    .sd-preview-box img, .sd-preview-box video { max-width: 100%; max-height: 260px; border-radius: 8px; object-fit: contain; }
    .sd-preview-box audio { width: 100%; }
    .sd-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    @media (max-width: 560px) { .sd-grid-2 { grid-template-columns: 1fr; } }
    .sd-field { display: flex; flex-direction: column; gap: 4px; }
    .sd-field label { font-size: 11px; font-weight: 700; text-transform: uppercase; color: #a4acc0; margin: 0; }
    .sd-field input, .sd-field select { width: 100%; padding: 7px 9px; font-size: 13px; }
    .sd-pos-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 5px; margin-bottom: 6px; }
    .sd-pos-grid button { justify-content: center; padding: 5px; min-height: auto; }
    .sd-stage {
      position: relative; width: 100%; aspect-ratio: 16 / 9;
      background: linear-gradient(to right, rgba(255,255,255,0.05) 1px, transparent 1px),
                  linear-gradient(to bottom, rgba(255,255,255,0.05) 1px, transparent 1px), #0a0c12;
      background-size: 20px 20px; border: 1px solid #2e364d; border-radius: 8px; overflow: hidden; touch-action: none;
    }
    .sd-stage-box {
      position: absolute; background: rgba(186,244,121,0.22); border: 2px solid #baf479;
      border-radius: 4px; cursor: grab; overflow: hidden; user-select: none;
    }
    .sd-stage-box img, .sd-stage-box video { width: 100%; height: 100%; object-fit: contain; pointer-events: none; }
    .sd-stage-coords {
      position: absolute; bottom: 2px; right: 4px; background: rgba(0,0,0,0.8); color: #fff;
      font-size: 10px; font-weight: 700; padding: 1px 4px; border-radius: 4px; pointer-events: none;
    }
    .sd-url-box {
      background: #0d1018; border: 1px solid #2e364d; border-radius: 8px; padding: 9px 10px;
      font-family: ui-monospace, SFMono-Regular, monospace; font-size: 12px; color: #7dd3fc;
      display: flex; justify-content: space-between; align-items: center; gap: 8px; word-break: break-all;
    }
    .sd-trim-box {
      background: #111522; border: 1px solid #2e364d; border-radius: 10px; padding: 10px 12px;
      display: flex; flex-direction: column; gap: 8px;
    }
    .sd-trim-head { display: flex; justify-content: space-between; align-items: center; font-size: 12px; color: #cbd5e1; gap: 8px; flex-wrap: wrap; }
    .sd-trim-badge { background: rgba(186,244,121,0.14); color: #baf479; border: 1px solid rgba(186,244,121,0.35); padding: 2px 8px; border-radius: 999px; font-weight: 700; font-size: 11px; }
    .sd-trim-track {
      position: relative; height: 28px; background: #090c14; border: 1px solid #2e364d;
      border-radius: 8px; user-select: none; touch-action: none; cursor: pointer;
    }
    .sd-trim-range {
      position: absolute; top: 0; bottom: 0; background: rgba(186,244,121,0.22);
      border-top: 2px solid #baf479; border-bottom: 2px solid #baf479; pointer-events: none;
    }
    .sd-trim-playhead {
      position: absolute; top: -2px; bottom: -2px; width: 2px; background: #ffffff;
      box-shadow: 0 0 6px #fff; pointer-events: none;
    }
    .sd-trim-handle {
      position: absolute; top: -3px; bottom: -3px; width: 14px; border-radius: 5px;
      cursor: ew-resize; transform: translateX(-50%); display: flex; align-items: center; justify-content: center;
      font-size: 9px; font-weight: 900; color: #0a0d14;
    }
    .sd-trim-handle.start { background: #22c55e; }
    .sd-trim-handle.end { background: #ef4444; color: #fff; }
    .sd-trim-actions { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; justify-content: space-between; }
    .sd-trim-actions .sd-btn { padding: 5px 9px; font-size: 12px; }
    .sd-toast {
      position: fixed; bottom: 18px; left: 50%; transform: translateX(-50%);
      background: #1e293b; border: 1px solid #baf479; color: #fff; padding: 8px 14px;
      border-radius: 999px; font-size: 13px; font-weight: 600; opacity: 0;
      pointer-events: none; transition: opacity 0.2s ease; z-index: 10000;
    }
    .sd-toast.show { opacity: 1; }
  `;

  function ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent = STYLES;
    document.head.appendChild(s);
  }

  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }
  function fmtDur(sec) {
    if (!isFinite(sec) || sec <= 0) return '';
    return `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
  }

  function apiPost(endpoint, payload) {
    return fetch(`/local/streamdeck${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-viewer-local': '1' },
      body: JSON.stringify(payload || {}),
    });
  }

  function mount(container, opts = {}) {
    if (!container || container.dataset.sdMounted === '1') return;
    container.dataset.sdMounted = '1';
    ensureStyles();

    let state = { items: [], categories: [], counters: [], settings: {}, lanUrls: [], port: 17851 };
    let activeCat = 'All';
    let query = '';
    let previewId = null;

    container.innerHTML = `
      <div class="sd-wrap">
        <div class="sd-top-bar">
          <div>
            <div class="sd-status-row">
              <span class="sd-dot" id="sd-dot"></span>
              <span>Stream Deck Lokal (Overlay Terpisah dari Avatar Viewer)</span>
            </div>
            <div class="sd-url-line" id="sd-overlay-url">http://127.0.0.1:17851/streamdeck-overlay.html</div>
          </div>
          <div class="sd-btn-row">
            <button type="button" class="sd-btn primary" id="sd-copy-overlay">📋 Salin Overlay</button>
            <button type="button" class="sd-btn" id="sd-open-overlay">↗ Preview Overlay</button>
            <button type="button" class="sd-btn" id="sd-lan-btn">📱 Akses HP</button>
            <button type="button" class="sd-btn danger" id="sd-stop-btn">⏹ Stop Live</button>
          </div>
        </div>

        <small style="color:#94a3b8;margin-top:-6px;">Skor Win / Lose / Death sekarang punya menu &amp; link overlay terpisah di sidebar <strong>Skor / Counter</strong>.</small>

        <div class="sd-toolbar">
          <div class="sd-tabs" id="sd-tabs"></div>
          <input id="sd-search" class="sd-search" type="search" placeholder="Cari video, foto, atau audio..." />
        </div>

        <div id="sd-dropzone" class="sd-dropzone">
          <div><strong>Tambah Asset Lokal</strong> — seret file ke sini atau pilih tipe media</div>
          <div class="sd-btn-row" id="sd-add-btns">
            <button type="button" class="sd-btn" data-accept="video/*">🎬 + Video</button>
            <button type="button" class="sd-btn" data-accept="image/*">🖼️ + Foto / GIF</button>
            <button type="button" class="sd-btn" data-accept="audio/*">🔊 + Audio / SFX</button>
          </div>
          <input id="sd-file-input" type="file" multiple accept="image/*,video/*,audio/*" hidden />
        </div>

        <div class="sd-grid" id="sd-grid"></div>
      </div>

      <!-- Preview Modal -->
      <div class="sd-modal-bg" id="sd-preview-modal">
        <div class="sd-modal" style="max-width:500px;">
          <h3><span id="sd-p-title">👁 Preview Asset</span><button type="button" class="sd-btn" id="sd-p-close">✕</button></h3>
          <div class="sd-preview-box" id="sd-p-player"></div>
          <small>Preview ini hanya tampil di perangkat kamu (tidak masuk ke OBS/Live) supaya tidak salah pilih asset.</small>
          <div style="display:flex;justify-content:space-between;gap:8px;">
            <button type="button" class="sd-btn" id="sd-p-edit">⚙️ Edit Pengaturan</button>
            <button type="button" class="sd-btn primary" id="sd-p-fire">🚀 Tampilkan ke OBS</button>
          </div>
        </div>
      </div>

      <!-- Edit Modal -->
      <div class="sd-modal-bg" id="sd-edit-modal">
        <div class="sd-modal">
          <h3><span>⚙️ Edit Asset & Preview Posisi</span><button type="button" class="sd-btn" id="sd-e-close">✕</button></h3>
          <input type="hidden" id="sd-e-id" />
          <div class="sd-preview-box" id="sd-e-preview"></div>
          <div id="sd-e-trim-dock" style="margin-top:-6px;">
          <div class="sd-trim-box" id="sd-e-trim-row">
            <div class="sd-trim-head">
              <strong>?? Potong Waktu Mulai &amp; Selesai</strong>
              <span class="sd-trim-badge" id="sd-trim-info">Penuh</span>
            </div>
            <div class="sd-trim-track" id="sd-trim-track" title="Geser handle hijau (mulai) dan merah (selesai)">
              <div class="sd-trim-range" id="sd-trim-range"></div>
              <div class="sd-trim-playhead" id="sd-trim-head" style="left:0%"></div>
              <div class="sd-trim-handle start" id="sd-trim-hs" title="Geser titik mulai">?</div>
              <div class="sd-trim-handle end" id="sd-trim-he" title="Geser titik selesai">?</div>
            </div>
            <div class="sd-trim-actions">
              <div class="sd-btn-row">
                <button type="button" class="sd-btn" id="sd-trim-set-s">? Set Mulai</button>
                <button type="button" class="sd-btn" id="sd-trim-set-e">Set Selesai ?</button>
                <button type="button" class="sd-btn" id="sd-trim-reset">Reset Penuh</button>
              </div>
              <button type="button" class="sd-btn primary" id="sd-trim-play">? Putar Potongan</button>
            </div>
            <div class="sd-grid-2">
              <div class="sd-field"><label>Mulai (detik)</label><input id="sd-e-start" type="number" min="0" step="0.1" value="0" /></div>
              <div class="sd-field"><label>Selesai (detik, 0 = akhir)</label><input id="sd-e-end" type="number" min="0" step="0.1" value="0" /></div>
            </div>
          </div>
          </div>
          <div class="sd-grid-2">
            <div class="sd-field"><label>Nama Tampilan</label><input id="sd-e-name" type="text" /></div>
            <div class="sd-field"><label>Kategori</label><select id="sd-e-cat"></select></div>
          </div>
          <div id="sd-e-visual">
            <div class="sd-field" style="margin-bottom:8px;">
              <label>Skala (%)</label>
              <div class="sd-btn-row" id="sd-e-scale-row">
                <button type="button" class="sd-btn" data-scale="50">50%</button>
                <button type="button" class="sd-btn" data-scale="75">75%</button>
                <button type="button" class="sd-btn" data-scale="100">100%</button>
                <button type="button" class="sd-btn" data-scale="150">150%</button>
                <button type="button" class="sd-btn" data-scale="200">200%</button>
                <input id="sd-e-scale" type="number" min="10" max="400" style="width:76px;" />
              </div>
            </div>
            <div class="sd-grid-2" style="margin-bottom:8px;">
              <div class="sd-field"><label>Lebar (px)</label><input id="sd-e-w" type="number" min="40" max="1920" /></div>
              <div class="sd-field"><label>Tinggi (px)</label><input id="sd-e-h" type="number" min="40" max="1080" /></div>
            </div>
            <div class="sd-field" style="margin-bottom:8px;">
              <label>Mode Posisi di Overlay</label>
              <select id="sd-e-pos-mode">
                <option value="center">🎯 Otomatis Tengah &amp; Pas Layar (Disarankan)</option>
                <option value="custom">✋ Posisi Manual (Pakai X/Y di bawah)</option>
              </select>
            </div>
            <div class="sd-field" style="margin-bottom:8px;">
              <label>Posisi Kanvas Live (1920×1080) — Klik Grid atau Geser Preview</label>
              <div class="sd-pos-grid" id="sd-e-pos-grid">
                <button type="button" class="sd-btn" data-pos="tl">↖</button>
                <button type="button" class="sd-btn" data-pos="tc">↑</button>
                <button type="button" class="sd-btn" data-pos="tr">↗</button>
                <button type="button" class="sd-btn" data-pos="ml">←</button>
                <button type="button" class="sd-btn" data-pos="mc">•</button>
                <button type="button" class="sd-btn" data-pos="mr">→</button>
                <button type="button" class="sd-btn" data-pos="bl">↙</button>
                <button type="button" class="sd-btn" data-pos="bc">↓</button>
                <button type="button" class="sd-btn" data-pos="br">↘</button>
              </div>
              <div class="sd-stage" id="sd-e-stage">
                <div class="sd-stage-box" id="sd-e-box">
                  <div id="sd-e-box-media" style="width:100%;height:100%;"></div>
                  <span class="sd-stage-coords" id="sd-e-coords">0, 0</span>
                </div>
              </div>
              <div class="sd-grid-2" style="margin-top:6px;">
                <div class="sd-field"><label>X (px)</label><input id="sd-e-x" type="number" /></div>
                <div class="sd-field"><label>Y (px)</label><input id="sd-e-y" type="number" /></div>
              </div>
            </div>
            <div class="sd-grid-2" style="margin-bottom:8px;">
              <div class="sd-field">
                <label>Appear Animation</label>
                <select id="sd-e-appear">
                  <option value="pop">Pop</option><option value="fade-in">Fade In</option>
                  <option value="slide-up">Slide Up</option><option value="slide-down">Slide Down</option>
                  <option value="slide-left">Slide Left</option><option value="slide-right">Slide Right</option>
                  <option value="bounce">Bounce</option><option value="zoom-rotate">Zoom-Rotate</option><option value="flip">Flip</option>
                </select>
              </div>
              <div class="sd-field">
                <label>Disappear Animation</label>
                <select id="sd-e-disappear">
                  <option value="fade-out">Fade Out</option><option value="pop-out">Pop Out</option>
                  <option value="slide-out-down">Slide Down</option><option value="zoom-out">Zoom Out</option>
                </select>
              </div>
            </div>
            <div class="sd-grid-2" style="margin-bottom:8px;">
              <div class="sd-field"><label>Durasi Auto-Hide (detik, 0 = ikut video)</label><input id="sd-e-dur" type="number" min="0" step="0.5" /></div>
              <div class="sd-field"><label>Play Sound Together (SFX)</label><select id="sd-e-paired"></select></div>
            </div>
            <div class="sd-grid-2" style="margin-bottom:8px;">
              <div class="sd-field">
                <label><input id="sd-e-chroma" type="checkbox" style="width:auto;margin-right:6px;" />Auto Chroma Key (Green Screen)</label>
                <input id="sd-e-chroma-col" type="color" value="#00ff00" style="height:36px;" />
              </div>
              <div class="sd-field">
                <label>Toleransi Chroma Key</label>
                <input id="sd-e-chroma-tol" type="range" min="30" max="140" value="75" />
              </div>
            </div>
          </div>
          <div class="sd-grid-2">
            <div class="sd-field"><label>Volume (<span id="sd-e-vol-txt">100</span>%)</label><input id="sd-e-vol" type="range" min="0" max="100" value="100" /></div>
            <div class="sd-field" style="justify-content:center;"><label><input id="sd-e-auto" type="checkbox" checked style="width:auto;margin-right:6px;" />Auto-Hide setelah selesai</label></div>
          </div>
          <div style="display:flex;justify-content:space-between;gap:8px;padding-top:8px;border-top:1px solid #2e364d;">
            <button type="button" class="sd-btn danger" id="sd-e-del">🗑 Hapus</button>
            <div class="sd-btn-row">
              <button type="button" class="sd-btn" id="sd-e-cancel">Batal</button>
              <button type="button" class="sd-btn primary" id="sd-e-save">Simpan</button>
            </div>
          </div>
        </div>
      </div>

      <!-- LAN / HP Modal -->
      <div class="sd-modal-bg" id="sd-lan-modal">
        <div class="sd-modal">
          <h3><span>📱 Akses HP & Link Overlay Terpisah</span><button type="button" class="sd-btn" id="sd-l-close">✕</button></h3>
          <small>Sambungkan HP ke Wi-Fi yang sama dengan PC, lalu buka URL Stream Deck HP di browser HP.</small>
          <div class="sd-field">
            <label>Remote Stream Deck di HP (Wi-Fi Lokal)</label>
            <div class="sd-url-box"><span id="sd-l-remote">-</span><button type="button" class="sd-btn" id="sd-l-copy-remote">Salin</button></div>
          </div>
          <div class="sd-field">
            <label>Overlay Stream Deck (OBS / Live Studio — Terpisah dari Avatar)</label>
            <div class="sd-url-box"><span id="sd-l-overlay">-</span><button type="button" class="sd-btn" id="sd-l-copy-overlay">Salin</button></div>
          </div>
          <div class="sd-field">
            <label>Overlay Counter Saja (Opsional)</label>
            <div class="sd-url-box"><span id="sd-l-counter">-</span><button type="button" class="sd-btn" id="sd-l-copy-counter">Salin</button></div>
          </div>
          <small id="sd-l-folder"></small>
        </div>
      </div>

      <div class="sd-toast" id="sd-toast"></div>
    `;

    const q = id => container.querySelector('#' + id);
    function toast(msg) {
      const t = q('sd-toast');
      t.textContent = msg;
      t.classList.add('show');
      clearTimeout(t._tm);
      t._tm = setTimeout(() => t.classList.remove('show'), 2200);
    }
    function copy(txt) {
      navigator.clipboard?.writeText(txt).then(() => toast('Disalin: ' + txt)).catch(() => toast(txt));
    }
    function baseLocal() { return location.origin; }
    function baseLan() { return (state.lanUrls && state.lanUrls[0]) || location.origin; }

    function renderUrls() {
      const localOverlay = `${baseLocal()}/streamdeck-overlay.html`;
      q('sd-overlay-url').textContent = localOverlay;
      q('sd-l-remote').textContent = `${baseLan()}/streamdeck-remote.html`;
      q('sd-l-overlay').textContent = `${baseLocal()}/streamdeck-overlay.html`;
      q('sd-l-counter').textContent = `${baseLocal()}/streamdeck-counter.html`;
      if (state.mediaDir) q('sd-l-folder').textContent = `Folder penyimpanan media lokal: ${state.mediaDir}`;
    }

    function renderCategories() {
      const cats = ['All', ...(state.categories || [])];
      q('sd-tabs').innerHTML = cats.map(c =>
        `<button type="button" class="sd-tab ${activeCat === c ? 'active' : ''}" data-cat="${esc(c)}">${esc(c)}</button>`
      ).join('') + `<button type="button" class="sd-tab" data-addcat="1">+ Kategori</button>`;
    }

    function renderGrid() {
      const sq = query.trim().toLowerCase();
      const list = (state.items || []).filter(item => {
        if (activeCat !== 'All' && item.category !== activeCat) return false;
        if (sq && !item.name.toLowerCase().includes(sq)) return false;
        return true;
      });
      const grid = q('sd-grid');
      if (!list.length) {
        grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;color:#94a3b8;padding:28px 10px;">Belum ada asset di kategori ini. Tambahkan video, foto, atau audio di atas!</div>`;
        return;
      }
      grid.innerHTML = list.map(item => {
        let thumb = `<div class="sd-audio-tile"><div style="font-size:34px;">🔊</div><small style="color:#7dd3fc;font-weight:700;">AUDIO / SFX</small></div>`;
        if (item.type === 'image') thumb = `<img src="${item.url}" loading="lazy" alt="${esc(item.name)}" />`;
        else if (item.type === 'video') {
          const _st = Math.max(0, Number(item.startTime) || 0);
          const _en = Math.max(0, Number(item.endTime) || 0);
          const _hasTrim = Boolean(item.playUrl && item.playUrl !== item.url);
          const _pu = item.playUrl || item.url;
          const _src = _hasTrim ? _pu : `${_pu}#t=${_st > 0 ? _st : 0.2}`;
          const _td = _en > _st ? (_en - _st) : 0;
          const _lbl = _td > 0 ? `\u2702 ${_td.toFixed(1)}d` : (_st > 0 ? `\u2702 ${_st.toFixed(1)}d\u2192` : 'VIDEO');
          thumb = `<video src="${_src}" data-st="${_hasTrim ? 0 : _st}" data-en="${_hasTrim ? 0 : _en}" data-trim="${_hasTrim ? 1 : 0}" data-td="${_td}" muted loop playsinline preload="metadata"></video><span class="sd-dur">${_lbl}</span>`;
        }
        return `
          <div class="sd-card" data-fire="${item.id}">
            <div class="sd-thumb">
              ${thumb}
              <span class="sd-pill">${item.type}${item.chromaKey ? ' · GS' : ''}</span>
              <div class="sd-card-btns">
                <button type="button" class="sd-btn sd-icon-btn" data-prev="${item.id}" title="Preview lokal (tidak masuk OBS)">${item.type === 'audio' ? '🎧' : '👁'}</button>
                <button type="button" class="sd-btn sd-icon-btn" data-edit="${item.id}" title="Edit posisi & animasi">⚙</button>
              </div>
            </div>
            <div class="sd-card-foot">
              <div class="sd-card-title" title="${esc(item.name)}">${esc(item.name)}</div>
              <div class="sd-card-meta"><span>${esc(item.category)}</span><span>${item.type === 'audio' ? 'Vol ' + (item.volume ?? 100) + '%' : item.appearAnim}</span></div>
            </div>
          </div>
        `;
      }).join('');

      grid.querySelectorAll('.sd-card video').forEach(v => {
        v.onloadedmetadata = () => {
          const _st = Math.max(0, Number(v.dataset.st) || 0);
          const _en = Math.max(0, Number(v.dataset.en) || 0);
          const _isTrim = v.dataset.trim === '1';
          const _td = Math.max(0, Number(v.dataset.td) || 0);
          const b = v.parentElement.querySelector('.sd-dur');
          if (b) {
            if (_isTrim && isFinite(v.duration)) b.textContent = `\u2702 ${v.duration.toFixed(1)}d`;
            else if (_td > 0) b.textContent = `\u2702 ${_td.toFixed(1)}d`;
            else if (_en > _st) b.textContent = `\u2702 ${(_en - _st).toFixed(1)}d`;
            else if (_st > 0 && isFinite(v.duration)) b.textContent = `\u2702 ${Math.max(0, v.duration - _st).toFixed(1)}d`;
            else b.textContent = fmtDur(v.duration) || 'VIDEO';
          }
        };
        v.ontimeupdate = () => {
          const _st = Math.max(0, Number(v.dataset.st) || 0);
          const _en = Math.max(0, Number(v.dataset.en) || 0);
          if (_en > _st && v.currentTime >= _en - 0.03) { try { v.currentTime = _st; } catch {} }
        };
      });
    }

    async function loadState() {
      try {
        const res = await fetch('/local/streamdeck/state', { cache: 'no-store' });
        if (!res.ok) return;
        state = await res.json();
        renderUrls();
        renderCategories();
        renderGrid();
      } catch {}
    }

    function openPreview(id) {
      const item = state.items.find(i => i.id === id);
      if (!item) return;
      previewId = id;
      q('sd-p-title').textContent = `👁 Preview: ${item.name}`;
      const box = q('sd-p-player');
      const _hasTrim = Boolean(item.playUrl && item.playUrl !== item.url);
      const _pu = item.playUrl || item.url;
      if (item.type === 'image') box.innerHTML = `<img src="${item.url}" alt="" />`;
      else if (item.type === 'video') box.innerHTML = `<video src="${_pu}" controls autoplay playsinline></video>`;
      else box.innerHTML = `<div style="font-size:38px;">${'\uD83D\uDD0A'}</div><audio src="${_pu}" controls autoplay></audio>`;
      const pm = box.querySelector('video,audio');
      if (pm && !_hasTrim) {
        const st = Math.max(0, Number(item.startTime) || 0);
        const en = Math.max(0, Number(item.endTime) || 0);
        const seekToStart = () => { if (st > 0) { try { pm.currentTime = st; } catch {} } };
        if (pm.readyState >= 1) seekToStart();
        else pm.addEventListener('loadedmetadata', seekToStart, { once: true });
        if (en > st) {
          pm.addEventListener('timeupdate', () => { if (pm.currentTime >= en - 0.03) { pm.pause(); try { pm.currentTime = st; } catch {} } });
        }
      }
      q('sd-preview-modal').classList.add('open');
    }
    function closePreview() {
      const box = q('sd-p-player');
      box.querySelectorAll('video,audio').forEach(m => { m.pause(); m.src = ''; });
      box.innerHTML = '';
      q('sd-preview-modal').classList.remove('open');
    }

    function updateStageBox() {
      const scale = (Number(q('sd-e-scale').value) || 100) / 100;
      const w = (Number(q('sd-e-w').value) || 480) * scale;
      const h = (Number(q('sd-e-h').value) || 360) * scale;
      const x = Number(q('sd-e-x').value) || 0;
      const y = Number(q('sd-e-y').value) || 0;
      const box = q('sd-e-box');
      box.style.left = `${(x / 1920) * 100}%`;
      box.style.top = `${(y / 1080) * 100}%`;
      box.style.width = `${Math.min(100, (w / 1920) * 100)}%`;
      box.style.height = `${Math.min(100, (h / 1080) * 100)}%`;
      q('sd-e-coords').textContent = `${Math.round(x)}, ${Math.round(y)}`;
    }

    function openEdit(id) {
      const item = state.items.find(i => i.id === id);
      if (!item) return;
      q('sd-e-id').value = item.id;
      q('sd-e-name').value = item.name;
      q('sd-e-cat').innerHTML = (state.categories || []).map(c =>
        `<option value="${esc(c)}" ${c === item.category ? 'selected' : ''}>${esc(c)}</option>`
      ).join('');
      const pv = q('sd-e-preview');
      const bm = q('sd-e-box-media');
      if (item.type === 'image') {
        pv.innerHTML = `<img src="${item.url}" alt="" />`;
        bm.innerHTML = `<img src="${item.url}" alt="" />`;
      } else if (item.type === 'video') {
        pv.innerHTML = `<video src="${item.url}" controls playsinline></video>`;
        bm.innerHTML = `<video src="${item.url}#t=0.2" muted preload="metadata"></video>`;
      } else {
        pv.innerHTML = `<div style="font-size:32px;">🔊</div><audio src="${item.url}" controls></audio>`;
        bm.innerHTML = '';
      }
      q('sd-e-visual').style.display = item.type === 'audio' ? 'none' : 'block';
      q('sd-e-pos-mode').value = item.positionMode === 'custom' ? 'custom' : 'center';
      q('sd-e-scale').value = item.scale ?? 100;
      q('sd-e-w').value = item.width ?? 1120;
      q('sd-e-h').value = item.height ?? 680;
      q('sd-e-x').value = item.x ?? 400;
      q('sd-e-y').value = item.y ?? 200;
      q('sd-e-appear').value = item.appearAnim || 'pop';
      q('sd-e-disappear').value = item.disappearAnim || 'fade-out';
      q('sd-e-dur').value = item.duration ?? 0;
      q('sd-e-trim-row').style.display = item.type === 'image' ? 'none' : 'flex';
      q('sd-e-start').value = Number(item.startTime ?? 0);
      q('sd-e-end').value = Number(item.endTime ?? 0);
      bindTrimPlayer(pv.querySelector('video,audio'));
      q('sd-e-vol').value = item.volume ?? 100;
      q('sd-e-vol-txt').textContent = item.volume ?? 100;
      q('sd-e-auto').checked = item.autoHide !== false;
      q('sd-e-chroma').checked = Boolean(item.chromaKey);
      q('sd-e-chroma-col').value = item.chromaColor || '#00ff00';
      q('sd-e-chroma-tol').value = item.chromaTolerance ?? 75;
      const audios = state.items.filter(i => i.type === 'audio');
      q('sd-e-paired').innerHTML = `<option value="">-- Tanpa suara tambahan --</option>` +
        audios.map(a => `<option value="${a.id}" ${a.id === item.pairedAudioId ? 'selected' : ''}>🔊 ${esc(a.name)}</option>`).join('');
      updateStageBox();
      q('sd-edit-modal').classList.add('open');
    }
    let trimMedia = null;
    let trimDur = 0;
    let trimPreviewActive = false;
    function fmtCut(sec) {
      const s = Math.max(0, Number(sec) || 0);
      const m = Math.floor(s / 60);
      const r = (s % 60).toFixed(1).padStart(4, '0');
      return m + ':' + r;
    }
    function syncTrimUI() {
      const dur = trimDur > 0 ? trimDur : Math.max(10, Number(q('sd-e-end').value) || 0, Number(q('sd-e-start').value) || 0);
      let st = Math.max(0, Number(q('sd-e-start').value) || 0);
      let en = Math.max(0, Number(q('sd-e-end').value) || 0);
      if (en > dur) en = dur;
      if (st > dur) st = dur;
      const effEnd = en > st ? en : dur;
      const pS = (st / dur) * 100;
      const pE = (effEnd / dur) * 100;
      q('sd-trim-hs').style.left = pS + '%';
      q('sd-trim-he').style.left = pE + '%';
      q('sd-trim-range').style.left = pS + '%';
      q('sd-trim-range').style.width = Math.max(0, pE - pS) + '%';
      if (st <= 0 && en <= 0) {
        q('sd-trim-info').textContent = trimDur > 0 ? ('Penuh ? ' + fmtCut(trimDur)) : 'Penuh';
      } else {
        const clipLen = Math.max(0, effEnd - st).toFixed(1);
        q('sd-trim-info').textContent = fmtCut(st) + ' ? ' + (en > 0 ? fmtCut(en) : 'Akhir') + ' (' + clipLen + ' dtk)';
      }
    }
    function bindTrimPlayer(media) {
      trimMedia = media;
      trimDur = 0;
      trimPreviewActive = false;
      q('sd-trim-head').style.left = '0%';
      syncTrimUI();
      if (!media) return;
      const onMeta = () => {
        if (isFinite(media.duration) && media.duration > 0) trimDur = media.duration;
        syncTrimUI();
      };
      if (media.readyState >= 1) onMeta();
      else media.addEventListener('loadedmetadata', onMeta, { once: true });
      const tick = () => {
        if (!media || media !== trimMedia) return;
        if (trimDur > 0) q('sd-trim-head').style.left = Math.min(100, (media.currentTime / trimDur) * 100) + '%';
        if (!media.paused) {
          const st = Math.max(0, Number(q('sd-e-start').value) || 0);
          const en = Math.max(0, Number(q('sd-e-end').value) || 0);
          if (en > st && media.currentTime >= en - 0.03) {
            try { media.currentTime = st; } catch {}
          }
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      media.addEventListener('play', () => {
        const st = Math.max(0, Number(q('sd-e-start').value) || 0);
        const en = Math.max(0, Number(q('sd-e-end').value) || 0);
        if (st > 0 && (media.currentTime < st - 0.1 || (en > st && media.currentTime >= en - 0.05))) {
          try { media.currentTime = st; } catch {}
        }
      });
      media.addEventListener('ended', () => { trimPreviewActive = false; });
    }
    function attachTrimDrag(handleEl, isStart) {
      let dragging = false;
      handleEl.onpointerdown = e => {
        e.stopPropagation();
        dragging = true;
        handleEl.setPointerCapture(e.pointerId);
      };
      handleEl.onpointermove = e => {
        if (!dragging) return;
        const rect = q('sd-trim-track').getBoundingClientRect();
        const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        const dur = trimDur > 0 ? trimDur : Math.max(10, Number(q('sd-e-end').value) || 0);
        const t = Math.round(pct * dur * 10) / 10;
        if (isStart) {
          const en = Number(q('sd-e-end').value) || 0;
          const next = en > 0 ? Math.min(t, Math.max(0, en - 0.1)) : t;
          q('sd-e-start').value = next;
          if (trimMedia) { try { trimMedia.currentTime = next; } catch {} }
        } else {
          const st = Number(q('sd-e-start').value) || 0;
          const next = Math.max(st + 0.1, t);
          q('sd-e-end').value = next >= dur - 0.05 ? 0 : Math.round(next * 10) / 10;
          if (trimMedia) { try { trimMedia.currentTime = next; } catch {} }
        }
        syncTrimUI();
      };
      handleEl.onpointerup = () => { dragging = false; };
    }
    attachTrimDrag(q('sd-trim-hs'), true);
    attachTrimDrag(q('sd-trim-he'), false);
    q('sd-trim-track').onclick = e => {
      if (e.target.closest('.sd-trim-handle') || !trimMedia || !trimDur) return;
      const rect = q('sd-trim-track').getBoundingClientRect();
      const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      try { trimMedia.currentTime = pct * trimDur; } catch {}
    };
    q('sd-trim-set-s').onclick = () => {
      if (!trimMedia) return;
      const t = Math.round(trimMedia.currentTime * 10) / 10;
      q('sd-e-start').value = t;
      const en = Number(q('sd-e-end').value) || 0;
      if (en > 0 && en <= t) q('sd-e-end').value = 0;
      syncTrimUI();
      toast('Mulai diset di ' + fmtCut(t));
    };
    q('sd-trim-set-e').onclick = () => {
      if (!trimMedia) return;
      const t = Math.round(trimMedia.currentTime * 10) / 10;
      const st = Number(q('sd-e-start').value) || 0;
      if (t <= st) { toast('Selesai harus lebih besar dari Mulai'); return; }
      q('sd-e-end').value = t;
      syncTrimUI();
      toast('Selesai diset di ' + fmtCut(t));
    };
    q('sd-trim-reset').onclick = () => {
      q('sd-e-start').value = 0;
      q('sd-e-end').value = 0;
      syncTrimUI();
      toast('Potongan direset ke penuh');
    };
    q('sd-trim-play').onclick = () => {
      if (!trimMedia) return;
      const st = Math.max(0, Number(q('sd-e-start').value) || 0);
      trimPreviewActive = true;
      try { trimMedia.currentTime = st; } catch {}
      trimMedia.play().catch(() => {});
    };
    q('sd-e-start').addEventListener('input', syncTrimUI);
    q('sd-e-end').addEventListener('input', syncTrimUI);

    function closeEdit() {
      const pv = q('sd-e-preview');
      pv.querySelectorAll('video,audio').forEach(m => { m.pause(); m.src = ''; });
      pv.innerHTML = '';
      q('sd-edit-modal').classList.remove('open');
    }

    async function fireItem(id, cardEl) {
      if (cardEl) {
        cardEl.classList.add('firing');
        setTimeout(() => cardEl.classList.remove('firing'), 220);
      }
      await apiPost('/trigger', { id });
    }

    async function uploadFiles(files) {
      const cat = activeCat === 'All' ? '' : activeCat;
      let ok = 0;
      for (const file of files) {
        const res = await fetch('/local/streamdeck/upload', {
          method: 'POST',
          headers: {
            'x-viewer-local': '1',
            'x-filename': encodeURIComponent(file.name),
            'x-category': encodeURIComponent(cat),
          },
          body: file,
        });
        if (res.ok) ok++;
        else {
          const err = await res.json().catch(() => ({}));
          toast(err.error || 'Gagal upload ' + file.name);
        }
      }
      if (ok) { toast(`${ok} asset ditambahkan!`); loadState(); }
    }

    // Event wiring
    q('sd-copy-overlay').onclick = () => copy(`${baseLocal()}/streamdeck-overlay.html`);
    q('sd-open-overlay').onclick = () => window.open('/streamdeck-overlay.html', '_blank', 'noopener');
    q('sd-lan-btn').onclick = () => q('sd-lan-modal').classList.add('open');
    q('sd-stop-btn').onclick = async () => { await apiPost('/stop', {}); toast('Semua overlay Stream Deck dihentikan'); };
    q('sd-l-close').onclick = () => q('sd-lan-modal').classList.remove('open');
    q('sd-l-copy-remote').onclick = () => copy(q('sd-l-remote').textContent);
    q('sd-l-copy-overlay').onclick = () => copy(q('sd-l-overlay').textContent);
    q('sd-l-copy-counter').onclick = () => copy(q('sd-l-counter').textContent);

    q('sd-search').oninput = e => { query = e.target.value; renderGrid(); };

    q('sd-tabs').onclick = async e => {
      const btn = e.target.closest('button');
      if (!btn) return;
      if (btn.dataset.addcat) {
        const name = prompt('Nama kategori baru:');
        if (name) { await apiPost('/category', { name }); loadState(); }
        return;
      }
      if (btn.dataset.cat) { activeCat = btn.dataset.cat; renderCategories(); renderGrid(); }
    };

    const dz = q('sd-dropzone');
    const fi = q('sd-file-input');
    dz.onclick = () => { fi.accept = 'image/*,video/*,audio/*'; fi.click(); };
    q('sd-add-btns').onclick = e => {
      e.stopPropagation();
      const b = e.target.closest('button[data-accept]');
      if (!b) return;
      fi.accept = b.dataset.accept;
      fi.click();
    };
    fi.onchange = () => { if (fi.files.length) uploadFiles(fi.files); fi.value = ''; };
    dz.ondragover = e => { e.preventDefault(); dz.classList.add('drag'); };
    dz.ondragleave = () => dz.classList.remove('drag');
    dz.ondrop = e => { e.preventDefault(); dz.classList.remove('drag'); if (e.dataTransfer.files.length) uploadFiles(e.dataTransfer.files); };

    q('sd-grid').onclick = e => {
      const pv = e.target.closest('[data-prev]');
      if (pv) { e.stopPropagation(); openPreview(pv.dataset.prev); return; }
      const ed = e.target.closest('[data-edit]');
      if (ed) { e.stopPropagation(); openEdit(ed.dataset.edit); return; }
      const card = e.target.closest('[data-fire]');
      if (card) fireItem(card.dataset.fire, card);
    };
    q('sd-grid').addEventListener('mouseover', e => {
      const card = e.target.closest('.sd-card');
      const v = card?.querySelector('video');
      if (v) v.play().catch(() => {});
    });
    q('sd-grid').addEventListener('mouseout', e => {
      const card = e.target.closest('.sd-card');
      if (!card || card.contains(e.relatedTarget)) return;
      const v = card.querySelector('video');
      if (v) { v.pause(); v.currentTime = 0.2; }
    });

    q('sd-p-close').onclick = closePreview;
    q('sd-p-edit').onclick = () => { const id = previewId; closePreview(); if (id) openEdit(id); };
    q('sd-p-fire').onclick = () => { const id = previewId; closePreview(); if (id) fireItem(id); };

    q('sd-e-close').onclick = closeEdit;
    q('sd-e-cancel').onclick = closeEdit;
    q('sd-e-vol').oninput = e => q('sd-e-vol-txt').textContent = e.target.value;
    ['sd-e-scale', 'sd-e-w', 'sd-e-h', 'sd-e-x', 'sd-e-y'].forEach(id => q(id).addEventListener('input', updateStageBox));
    q('sd-e-scale-row').onclick = e => {
      const b = e.target.closest('button[data-scale]');
      if (b) { q('sd-e-scale').value = b.dataset.scale; updateStageBox(); }
    };
    q('sd-e-pos-grid').onclick = e => {
      const b = e.target.closest('button[data-pos]');
      if (!b) return;
      const sc = (Number(q('sd-e-scale').value) || 100) / 100;
      const w = (Number(q('sd-e-w').value) || 480) * sc;
      const h = (Number(q('sd-e-h').value) || 360) * sc;
      const p = 24, pos = b.dataset.pos;
      const xm = { l: p, c: Math.round((1920 - w) / 2), r: Math.round(1920 - w - p) };
      const ym = { t: p, m: Math.round((1080 - h) / 2), b: Math.round(1080 - h - p) };
      q('sd-e-x').value = Math.max(0, xm[pos[1]]);
      q('sd-e-y').value = Math.max(0, ym[pos[0]]);
      q('sd-e-pos-mode').value = pos === 'mc' ? 'center' : 'custom';
      updateStageBox();
    };

    let drag = false, dox = 0, doy = 0;
    const stg = q('sd-e-stage'), sbox = q('sd-e-box');
    sbox.onpointerdown = e => {
      drag = true; sbox.setPointerCapture(e.pointerId);
      const r = sbox.getBoundingClientRect();
      dox = e.clientX - r.left; doy = e.clientY - r.top;
    };
    sbox.onpointermove = e => {
      if (!drag) return;
      const pr = stg.getBoundingClientRect();
      q('sd-e-pos-mode').value = 'custom';
      q('sd-e-x').value = Math.max(0, Math.min(1920, Math.round(((e.clientX - pr.left - dox) / pr.width) * 1920)));
      q('sd-e-y').value = Math.max(0, Math.min(1080, Math.round(((e.clientY - pr.top - doy) / pr.height) * 1080)));
      updateStageBox();
    };
    sbox.onpointerup = () => drag = false;

    q('sd-e-save').onclick = async () => {
      await apiPost('/item/update', {
        id: q('sd-e-id').value,
        name: q('sd-e-name').value.trim(),
        category: q('sd-e-cat').value,
        positionMode: q('sd-e-pos-mode').value,
        scale: Number(q('sd-e-scale').value) || 100,
        width: Number(q('sd-e-w').value) || 1120,
        height: Number(q('sd-e-h').value) || 680,
        x: Number(q('sd-e-x').value) || 0,
        y: Number(q('sd-e-y').value) || 0,
        appearAnim: q('sd-e-appear').value,
        disappearAnim: q('sd-e-disappear').value,
        duration: Number(q('sd-e-dur').value) || 0,
        startTime: Math.max(0, Number(q('sd-e-start').value) || 0),
        endTime: Math.max(0, Number(q('sd-e-end').value) || 0),
        volume: Number(q('sd-e-vol').value) || 100,
        autoHide: q('sd-e-auto').checked,
        pairedAudioId: q('sd-e-paired').value,
        chromaKey: q('sd-e-chroma').checked,
        chromaColor: q('sd-e-chroma-col').value,
        chromaTolerance: Number(q('sd-e-chroma-tol').value) || 75,
      });
      closeEdit();
      toast('Pengaturan asset disimpan!');
      loadState();
    };
    q('sd-e-del').onclick = async () => {
      if (!confirm('Hapus asset ini dari Stream Deck?')) return;
      await apiPost('/item/delete', { id: q('sd-e-id').value });
      closeEdit();
      toast('Asset dihapus');
      loadState();
    };

    function connectSSE() {
      const es = new EventSource('/local/streamdeck/events');
      es.onopen = () => q('sd-dot').classList.add('on');
      es.addEventListener('state_changed', () => loadState());
      es.onerror = () => { q('sd-dot').classList.remove('on'); es.close(); setTimeout(connectSSE, 2000); };
    }

    loadState();
    connectSSE();
  }

  window.ViewerStreamDeck = { mount };
})();

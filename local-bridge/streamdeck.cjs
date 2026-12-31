'use strict';

const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');

const MIME_TYPES = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.m4a': 'audio/mp4',
};

function detectMediaType(filename) {
  const ext = path.extname(filename).toLowerCase();
  if (['.mp4', '.webm', '.mov'].includes(ext)) return 'video';
  if (['.mp3', '.wav', '.ogg', '.m4a'].includes(ext)) return 'audio';
  if (['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg'].includes(ext)) return 'image';
  return 'unknown';
}

function sanitizeCounterName(name) {
  return String(name || '').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48) || 'counter';
}

function buildTrimmedMedia(mediaDir, item) {
  const st = Math.max(0, Number(item.startTime) || 0);
  const en = Math.max(0, Number(item.endTime) || 0);
  const hasTrim = st > 0 || en > st;
  const oldTrim = item.trimmedFilename ? path.join(mediaDir, path.basename(item.trimmedFilename)) : '';
  if (!hasTrim) {
    if (oldTrim && fs.existsSync(oldTrim)) { try { fs.unlinkSync(oldTrim); } catch {} }
    item.trimmedFilename = '';
    item.playUrl = item.url;
    return;
  }
  const srcPath = path.join(mediaDir, path.basename(item.filename));
  if (!fs.existsSync(srcPath)) return;
  const ext = item.type === 'audio' ? path.extname(item.filename).toLowerCase() : '.mp4';
  const tag = crypto.createHash('md5').update(st + ':' + en + ':' + item.id).digest('hex').slice(0, 8);
  const outName = 'trim_' + path.basename(item.filename, path.extname(item.filename)) + '_' + tag + ext;
  const outPath = path.join(mediaDir, outName);
  const args = ['-y', '-v', 'error'];
  if (st > 0) args.push('-ss', String(st));
  if (en > st) args.push('-to', String(en));
  args.push('-i', srcPath);
  if (item.type === 'video') {
    const vEnc = process.platform === 'win32' ? ['-c:v', 'h264_mf', '-b:v', '4M'] : ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-g', '15', '-pix_fmt', 'yuv420p'];
    args.push(...vEnc, '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', outPath);
  } else {
    args.push('-c:a', 'aac', '-b:a', '128k', outPath);
  }
  try {
    execFileSync('ffmpeg', args, { timeout: 25000, stdio: 'pipe' });
    if (fs.existsSync(outPath) && fs.statSync(outPath).size > 0) {
      if (oldTrim && oldTrim !== outPath && fs.existsSync(oldTrim)) { try { fs.unlinkSync(oldTrim); } catch {} }
      item.trimmedFilename = outName;
      item.playUrl = '/local/streamdeck/media/' + outName;
    }
  } catch (err) {
    console.error('[StreamDeck] ffmpeg trim gagal:', err.message);
  }
}

function getLanUrls(port) {
  const nets = os.networkInterfaces();
  const urls = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        urls.push(`http://${net.address}:${port}`);
      }
    }
  }
  return urls;
}

function defaultConfig() {
  return {
    categories: ['Meme', 'SFX', 'Green Screen'],
    items: [],
    counters: [
      { id: 'win', name: 'Win', value: 0, color: '#22c55e', icon: '🏆', visible: true },
      { id: 'loss', name: 'Loss', value: 0, color: '#ef4444', icon: '💀', visible: true },
    ],
    settings: {
      canvasWidth: 1920,
      canvasHeight: 1080,
      showCountersOnObs: false,
      counterStyle: {
        theme: 'dark-pill',
        font: 'system',
        customFont: '',
        layout: 'horizontal',
        fontSize: 30,
        radius: 16,
        bgOpacity: 88,
        gap: 14,
        showIcons: true,
        showSeparator: true,
        useCustomColors: false,
        textColor: '#ffffff',
        bgColor: '#0f1117',
        borderColor: '#22c55e',
      },
    },
  };
}

function createStreamDeck({ dataDir, port, getPort }) {
  const resolvePort = () => (typeof getPort === 'function' ? getPort() : port);
  const mediaDir = path.join(dataDir, 'media');
  const textDir = path.join(dataDir, 'text');
  const configPath = path.join(dataDir, 'config.json');

  for (const dir of [dataDir, mediaDir, textDir]) {
    fs.mkdirSync(dir, { recursive: true });
  }

  function syncCounterTxt(counters) {
    for (const c of counters || []) {
      const fpath = path.join(textDir, `${sanitizeCounterName(c.name)}.txt`);
      try {
        fs.writeFileSync(fpath, `${c.name}: ${c.value}\n`, 'utf8');
      } catch (err) {
        console.error('[StreamDeck] Gagal menulis file counter:', err.message);
      }
    }
  }

  function save(cfg) {
    fs.writeFileSync(configPath, JSON.stringify(cfg, null, 2), 'utf8');
    syncCounterTxt(cfg.counters);
  }

  function load() {
    try {
      if (fs.existsSync(configPath)) {
        const parsed = JSON.parse(fs.readFileSync(configPath, 'utf8'));
        const def = defaultConfig();
        let counters = Array.isArray(parsed.counters) ? parsed.counters : def.counters;
        // Migrate legacy win/lose/death defaults to Win & Loss only while keeping values
        if (counters.some((c) => c.id === 'death') && counters.every((c) => ['win', 'lose', 'loss', 'death'].includes(c.id))) {
          const oldWin = counters.find((c) => c.id === 'win');
          const oldLoss = counters.find((c) => c.id === 'loss' || c.id === 'lose');
          counters = [
            { ...def.counters[0], ...(oldWin || {}), id: 'win' },
            { ...def.counters[1], ...(oldLoss || {}), id: 'loss', name: oldLoss?.name === 'Lose' ? 'Loss' : (oldLoss?.name || 'Loss') },
          ];
        }
        return {
          ...def,
          ...parsed,
          counters,
          settings: {
            ...def.settings,
            ...(parsed.settings || {}),
            showCountersOnObs: false,
            counterStyle: { ...def.settings.counterStyle, ...(parsed.settings?.counterStyle || {}) },
          },
        };
      }
    } catch (err) {
      console.error('[StreamDeck] Gagal memuat config.json:', err.message);
    }
    const cfg = defaultConfig();
    save(cfg);
    return cfg;
  }

  let state = load();
  syncCounterTxt(state.counters);

  const sseClients = new Set();

  function broadcast(eventName, payload) {
    const chunk = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
    for (const res of sseClients) {
      try {
        res.write(chunk);
      } catch {
        sseClients.delete(res);
      }
    }
  }

  setInterval(() => broadcast('ping', { t: Date.now() }), 25000).unref();

  function sendJson(res, code, data) {
    res.writeHead(code, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    });
    res.end(JSON.stringify(data));
  }

  async function readJson(req, maxBytes = 2 * 1024 * 1024) {
    let size = 0;
    const chunks = [];
    for await (const chunk of req) {
      size += chunk.length;
      if (size > maxBytes) throw new Error('Payload terlalu besar');
      chunks.push(chunk);
    }
    const raw = Buffer.concat(chunks).toString('utf8');
    return raw ? JSON.parse(raw) : {};
  }

  function serveMedia(req, res, filename) {
    const safeName = path.basename(filename);
    const filePath = path.join(mediaDir, safeName);
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      return sendJson(res, 404, { error: 'Media tidak ditemukan' });
    }
    const stat = fs.statSync(filePath);
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const range = req.headers.range;

    if (range) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : stat.size - 1;
      if (isNaN(start) || isNaN(end) || start >= stat.size || end >= stat.size) {
        res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` });
        return res.end();
      }
      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${stat.size}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': end - start + 1,
        'Content-Type': contentType,
      });
      return fs.createReadStream(filePath, { start, end }).pipe(res);
    }

    res.writeHead(200, {
      'Content-Length': stat.size,
      'Content-Type': contentType,
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'public, max-age=86400, immutable',
    });
    fs.createReadStream(filePath).pipe(res);
  }

  async function handleRequest(req, res, urlObj) {
    const sub = urlObj.pathname.slice('/local/streamdeck'.length);

    if (req.method === 'GET' && sub === '/events') {
      req.socket?.setNoDelay?.(true);
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      });
      res.flushHeaders?.();
      res.write(`event: init\ndata: ${JSON.stringify({ counters: state.counters, settings: state.settings, items: state.items })}\n\n`);
      sseClients.add(res);
      req.on('close', () => sseClients.delete(res));
      return true;
    }

    if (req.method === 'GET' && sub === '/state') {
      const p = resolvePort();
      sendJson(res, 200, {
        ...state,
        port: p,
        lanUrls: getLanUrls(p),
        mediaDir,
        textDir,
      });
      return true;
    }

    if (req.method === 'GET' && sub.startsWith('/media/')) {
      serveMedia(req, res, decodeURIComponent(sub.slice('/media/'.length)));
      return true;
    }

    if (req.method === 'POST' && sub === '/upload') {
      const rawName = decodeURIComponent(req.headers['x-filename'] || 'upload.bin');
      const category = decodeURIComponent(req.headers['x-category'] || '');
      const ext = path.extname(rawName).toLowerCase();
      const mediaType = detectMediaType(rawName);
      if (mediaType === 'unknown') {
        sendJson(res, 400, { error: `Format file tidak didukung: ${ext || 'tanpa ekstensi'}` });
        return true;
      }
      const id = crypto.randomBytes(6).toString('hex');
      const safeBase = path.basename(rawName, ext).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48) || 'media';
      const storedName = `${safeBase}_${id}${ext}`;
      const destPath = path.join(mediaDir, storedName);

      const ws = fs.createWriteStream(destPath);
      let totalBytes = 0;
      const MAX_UPLOAD = 150 * 1024 * 1024;
      req.on('data', (chunk) => {
        totalBytes += chunk.length;
        if (totalBytes > MAX_UPLOAD) {
          ws.destroy();
          fs.unlink(destPath, () => {});
          req.destroy();
        }
      });
      req.pipe(ws);
      ws.on('finish', () => {
        const chosenCat = category || (mediaType === 'audio' ? 'SFX' : 'Meme');
        const item = {
          id,
          name: path.basename(rawName, ext),
          filename: storedName,
          url: `/local/streamdeck/media/${storedName}`,
          type: mediaType,
          category: chosenCat,
          positionMode: 'center',
          scale: 100,
          width: 1120,
          height: 680,
          lockAspect: true,
          x: 400,
          y: 200,
          appearAnim: 'pop',
          disappearAnim: 'fade-out',
          disappearSpeed: 300,
          duration: mediaType === 'image' ? 4 : 0,
          startTime: 0,
          endTime: 0,
          autoHide: true,
          volume: 100,
          pairedAudioId: '',
          chromaKey: false,
          chromaColor: '#00ff00',
          chromaTolerance: 75,
          createdAt: Date.now(),
        };
        if (!state.categories.includes(chosenCat)) state.categories.push(chosenCat);
        state.items.unshift(item);
        save(state);
        broadcast('state_changed', { reason: 'upload', item });
        sendJson(res, 201, { item });
      });
      ws.on('error', (err) => sendJson(res, 500, { error: err.message }));
      return true;
    }

    if (req.method === 'POST' && sub === '/item/update') {
      const body = await readJson(req);
      const idx = state.items.findIndex((i) => i.id === body.id);
      if (idx === -1) {
        sendJson(res, 404, { error: 'Asset tidak ditemukan' });
        return true;
      }
      const allowed = [
        'name', 'category', 'positionMode', 'scale', 'width', 'height', 'lockAspect',
        'x', 'y', 'appearAnim', 'disappearAnim', 'disappearSpeed',
        'duration', 'startTime', 'endTime', 'autoHide', 'volume', 'pairedAudioId',
        'chromaKey', 'chromaColor', 'chromaTolerance',
      ];
      for (const k of allowed) {
        if (body[k] !== undefined) state.items[idx][k] = body[k];
      }
      if (body.category && !state.categories.includes(body.category)) {
        state.categories.push(body.category);
      }
      if ((body.startTime !== undefined || body.endTime !== undefined) && state.items[idx].type !== 'image') {
        buildTrimmedMedia(mediaDir, state.items[idx]);
      }
      save(state);
      broadcast('state_changed', { reason: 'update', item: state.items[idx] });
      sendJson(res, 200, { item: state.items[idx] });
      return true;
    }

    if (req.method === 'POST' && sub === '/item/delete') {
      const body = await readJson(req);
      const idx = state.items.findIndex((i) => i.id === body.id);
      if (idx === -1) {
        sendJson(res, 404, { error: 'Asset tidak ditemukan' });
        return true;
      }
      const [removed] = state.items.splice(idx, 1);
      const fpath = path.join(mediaDir, removed.filename);
      if (fs.existsSync(fpath)) fs.unlinkSync(fpath);
      if (removed.trimmedFilename) { const tf = path.join(mediaDir, path.basename(removed.trimmedFilename)); if (fs.existsSync(tf)) fs.unlinkSync(tf); }
      save(state);
      broadcast('state_changed', { reason: 'delete', id: body.id });
      sendJson(res, 200, { deleted: body.id });
      return true;
    }

    if (req.method === 'POST' && sub === '/trigger') {
      const body = await readJson(req);
      const item = state.items.find((i) => i.id === body.id);
      if (!item) {
        sendJson(res, 404, { error: 'Asset tidak ditemukan' });
        return true;
      }
      const pairedAudio = item.pairedAudioId
        ? state.items.find((i) => i.id === item.pairedAudioId && i.type === 'audio') || null
        : null;
      const payload = {
        triggerId: crypto.randomBytes(4).toString('hex'),
        item,
        pairedAudio,
        timestamp: Date.now(),
      };
      broadcast('trigger', payload);
      sendJson(res, 200, { ok: true, triggerId: payload.triggerId });
      return true;
    }

    if (req.method === 'POST' && sub === '/stop') {
      const body = await readJson(req);
      broadcast('stop', { id: body.id || null, all: !body.id });
      sendJson(res, 200, { ok: true });
      return true;
    }

    if (req.method === 'POST' && sub === '/category') {
      const body = await readJson(req);
      const clean = String(body.name || '').trim().slice(0, 32);
      if (!clean) {
        sendJson(res, 400, { error: 'Nama kategori kosong' });
        return true;
      }
      if (!state.categories.includes(clean)) {
        state.categories.push(clean);
        save(state);
        broadcast('state_changed', { reason: 'category' });
      }
      sendJson(res, 201, { categories: state.categories });
      return true;
    }

    if (req.method === 'POST' && sub === '/settings') {
      const body = await readJson(req);
      state.settings = { ...state.settings, ...body };
      save(state);
      broadcast('settings', state.settings);
      sendJson(res, 200, { settings: state.settings });
      return true;
    }

    if (req.method === 'POST' && sub === '/counter/create') {
      const body = await readJson(req);
      const name = String(body.name || '').trim().slice(0, 32);
      if (!name) {
        sendJson(res, 400, { error: 'Nama counter kosong' });
        return true;
      }
      const counter = {
        id: crypto.randomBytes(4).toString('hex'),
        name,
        value: parseInt(body.value || '0', 10) || 0,
        color: body.color || '#38bdf8',
        icon: body.icon || '🎯',
        visible: true,
      };
      state.counters.push(counter);
      save(state);
      broadcast('counters', state.counters);
      sendJson(res, 201, { counter, counters: state.counters });
      return true;
    }

    if (req.method === 'POST' && sub === '/counter/update') {
      const body = await readJson(req);
      const idx = state.counters.findIndex((c) => c.id === body.id);
      if (idx === -1) {
        sendJson(res, 404, { error: 'Counter tidak ditemukan' });
        return true;
      }
      if (typeof body.delta === 'number') {
        state.counters[idx].value = Math.max(0, state.counters[idx].value + body.delta);
      }
      if (typeof body.value === 'number') {
        state.counters[idx].value = Math.max(0, body.value);
      }
      if (typeof body.visible === 'boolean') state.counters[idx].visible = body.visible;
      if (body.name) state.counters[idx].name = String(body.name).trim().slice(0, 32);
      if (body.color) state.counters[idx].color = body.color;
      if (body.icon !== undefined) state.counters[idx].icon = body.icon;
      save(state);
      broadcast('counters', state.counters);
      sendJson(res, 200, { counter: state.counters[idx], counters: state.counters });
      return true;
    }

    if (req.method === 'POST' && sub === '/counter/reset-all') {
      for (const c of state.counters) c.value = 0;
      save(state);
      broadcast('counters', state.counters);
      sendJson(res, 200, { ok: true, counters: state.counters });
      return true;
    }

    if (req.method === 'POST' && sub === '/counter/delete') {
      const body = await readJson(req);
      const idx = state.counters.findIndex((c) => c.id === body.id);
      if (idx === -1) {
        sendJson(res, 404, { error: 'Counter tidak ditemukan' });
        return true;
      }
      state.counters.splice(idx, 1);
      save(state);
      broadcast('counters', state.counters);
      sendJson(res, 200, { deleted: body.id, counters: state.counters });
      return true;
    }

    sendJson(res, 404, { error: 'Endpoint Stream Deck tidak ditemukan' });
    return true;
  }

  return { handleRequest, getLanUrls: () => getLanUrls(resolvePort()), mediaDir, textDir };
}

module.exports = { createStreamDeck };

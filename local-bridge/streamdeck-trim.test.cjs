'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { Readable } = require('node:stream');
const vm = require('node:vm');

test('Stream Deck saves a clip, sends it on trigger and restores the source on reset', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewer-deck-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  // Test the bridge even on Windows runners without a media encoder.
  const encoder = t.mock.method(require('node:child_process'), 'execFileSync', (bin, args) => {
    assert.equal(bin, 'ffmpeg');
    fs.writeFileSync(args.at(-1), 'clip');
  });
  const { createStreamDeck } = require('./streamdeck.cjs');
  const source = { id: 'item1', type: 'video', filename: 'source.mp4', url: '/local/streamdeck/media/source.mp4' };
  fs.writeFileSync(path.join(dir, 'config.json'), JSON.stringify({ items: [source] }));
  const deck = createStreamDeck({ dataDir: dir, port: 17851 });
  const original = path.join(deck.mediaDir, source.filename);
  fs.writeFileSync(original, 'unchanged');
  const events = [];
  const request = (route, req, res) => deck.handleRequest(req, res, new URL('/local/streamdeck/' + route, 'http://localhost'));
  const sub = new Readable({ read() {} });
  sub.method = 'GET';
  await request('events', sub, { writeHead() {}, write: msg => events.push(msg) });
  async function post(route, extra = {}) {
    const req = Readable.from([Buffer.from(JSON.stringify({ id: source.id, ...extra }))]);
    req.method = 'POST';
    let response;
    await request(route, req, { writeHead: code => assert.equal(code, 200), end: body => { response = JSON.parse(body); } });
    return response;
  }
  const { item } = await post('item/update', { startTime: 1.6, endTime: 3.8 });
  const args = encoder.mock.calls[0].arguments[1];
  assert.equal(args[args.indexOf('-ss') + 1], '1.6');
  assert.equal(args[args.indexOf('-to') + 1], '3.8');
  assert.equal(item.url, source.url);
  assert.match(item.playUrl, /^\/local\/streamdeck\/media\/trim_.*\.mp4$/);
  assert.equal(fs.readFileSync(path.join(deck.mediaDir, item.trimmedFilename), 'utf8'), 'clip');
  const stored = JSON.parse(fs.readFileSync(path.join(dir, 'config.json'), 'utf8'));
  assert.deepEqual(stored.items[0], item);
  await post('trigger');
  const event = events.find(msg => msg.startsWith('event: trigger\n'));
  assert.deepEqual(JSON.parse(event.split('data: ')[1]).item, item);
  const reset = await post('item/update', { startTime: 0, endTime: 0 });
  assert.equal(reset.item.playUrl, source.url);
  assert.equal(fs.existsSync(path.join(deck.mediaDir, item.trimmedFilename)), false);
  assert.equal(fs.readFileSync(original, 'utf8'), 'unchanged');
  sub.destroy();
});

test('Overlay uses the rendered clip once or seeks within the original when no clip exists', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'streamdeck-overlay.html'), 'utf8');
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const stage = { appendChild() {} };
  const videos = [];
  const context = {
    location: { search: '' }, URLSearchParams,
    EventSource: class { addEventListener() {} },
    document: {
      getElementById: () => stage,
      createElement(tag) {
        const el = { ...stage, style: { setProperty() {} }, classList: { add() {} },
          addEventListener() {}, play: async () => {} };
        if (tag === 'video') videos.push(el);
        return el;
      }
    },
    setTimeout() {}, clearTimeout() {}, requestAnimationFrame() {}
  };
  vm.runInNewContext(script, context);
  const item = { id: 'video', type: 'video', url: '/source.mp4', startTime: 1.6, endTime: 3.8, autoHide: true };
  context.handleTrigger({ triggerId: 'first', item: { ...item, playUrl: '/clip.mp4' } });
  context.handleTrigger({ triggerId: 'second', item });
  assert.deepEqual(videos.map(v => v.src), ['/clip.mp4', '/source.mp4#t=1.6,3.8']);
});

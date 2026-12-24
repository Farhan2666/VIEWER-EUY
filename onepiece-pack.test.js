'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ML = require('./ml-heroes');
const E = require('./engine');
const R = require('./raid');

const ROOT = __dirname;

function pngSize(filePath) {
  const buf = fs.readFileSync(filePath);
  assert.equal(buf.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', `Valid PNG header: ${filePath}`);
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

test('One Piece pack exposes 16 ready characters with 19 genuine clips each and exact PNG dimensions', () => {
  const pack = ML.packs.find(p => p.id === 'onepiece');
  assert.ok(pack);
  assert.equal(pack.ready, true);
  assert.equal(pack.count, 16);

  const opIds = ML.animeIds.filter(id => ML.animeCatalog[id].pack === 'onepiece');
  assert.equal(opIds.length, 16);

  const requiredClips = [
    'idle', 'walk', 'run', 'attack', 'skill',
    'chat', 'wave', 'clap', 'cheer', 'dance', 'gift',
    'jump', 'spin', 'sit', 'sleep', 'panic', 'hurt', 'stance', 'faint'
  ];

  let checkedFiles = 0;
  for (const id of opIds) {
    const h = ML.entry(id);
    assert.ok(h.signatureSkill && h.signatureSkill.length > 0, `${id} has signatureSkill`);
    for (const clipName of requiredClips) {
      const clip = h.clips[clipName];
      assert.ok(clip, `${id} has clip ${clipName}`);
      assert.equal(clip.directions.length, 8);
      for (const page of clip.pages) {
        const full = path.join(ROOT, page.url);
        assert.ok(fs.existsSync(full), `Missing file ${page.url}`);
        const dim = pngSize(full);
        assert.equal(dim.width, page.width, `Width mismatch for ${page.url}`);
        assert.equal(dim.height, page.height, `Height mismatch for ${page.url}`);
        checkedFiles++;
      }
    }
  }
  assert.equal(checkedFiles, 304);

  const pSize = pngSize(path.join(ROOT, 'assets/anime-packs/onepiece/portraits.png'));
  assert.equal(pSize.width, 640);
  assert.equal(pSize.height, 160);
});

test('One Piece avatars respond to all commands and !skill with signature ultimate bubbles', () => {
  const s = E.initial();
  s.settings.avatarPacks = { classic: false, ml: false, onepiece: true };
  let now = 1000;
  const v = E.apply(s, { id: 'v:op-tester', type: 'join', username: 'piratefan', roles: ['follower'] }, now).viewer;

  now += 1000;
  E.apply(s, { id: v.id, type: 'chat', username: 'piratefan', roles: ['follower'], message: '!boa' }, now);
  assert.equal(v.mlHero, 'hancock');

  now += 1000;
  E.apply(s, { id: v.id, type: 'chat', username: 'piratefan', roles: ['follower'], message: '!luffy' }, now);
  assert.equal(v.mlHero, 'luffy');

  const expected = {
    '!dance': 'dance',
    '!wave': 'wave',
    '!clap': 'clap',
    '!jump': 'jump',
    '!cheer': 'cheer',
    '!spin': 'spin',
    '!sit': 'sit',
    '!sleep': 'sleep',
    '!panic': 'panic',
    '!skill': 'skill',
  };

  for (const [cmd, clip] of Object.entries(expected)) {
    now += 1000;
    E.apply(s, { id: v.id, type: 'chat', username: 'piratefan', roles: ['follower'], message: cmd }, now);
    const plan = ML.plan(v, v.action, 0.25, 1.0, 0, s.settings);
    assert.equal(plan.id, 'luffy');
    assert.equal(plan.clip, clip, `${cmd} should map to clip ${clip}`);
  }
  assert.equal(v.bubble, 'Monkey D. Luffy: Gear Second: Red Hawk!');
});

test('One Piece Boss Raid activates sprite combat and deals damage via !skill', () => {
  const s = E.initial();
  s.settings.avatarPacks = { classic: false, ml: false, onepiece: true };
  s.settings.raidEnabled = true;
  let now = 5000;
  const v = E.apply(s, { id: 'live:op-raider1', type: 'join', username: 'strawhat', roles: ['follower'] }, now).viewer;
  E.apply(s, { id: v.id, type: 'chat', username: 'strawhat', roles: ['follower'], message: '!shanks' }, now + 500);
  assert.equal(v.mlHero, 'shanks');

  assert.equal(R.spawn(s, 'op-raid', now + 1000), true);
  assert.equal(s.raid.mlHeroMode, true);
  const hpBefore = s.raid.hp;

  E.apply(s, { id: v.id, type: 'chat', username: 'strawhat', roles: ['follower'], message: '!skill', eventId: 'ev-op-skill-1' }, now + 2000);
  assert.equal(v.bubble, 'Red-Haired Shanks: Divine Departure (Kamusari)!');
  assert.ok(s.raid.hp < hpBefore, 'Boss HP should decrease when using !skill during active raid');
});

'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ML = require('./ml-heroes');
const E = require('./engine');
const R = require('./raid');
const L = require('./live');

const ROOT = __dirname;

function pngSize(filePath) {
  const buf = fs.readFileSync(filePath);
  assert.equal(buf.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', `Valid PNG header: ${filePath}`);
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

test('Naruto pack exposes 30 ready characters with 15 clips each and exact PNG dimensions', () => {
  const pack = ML.packs.find(p => p.id === 'naruto');
  assert.ok(pack);
  assert.equal(pack.ready, true);
  assert.equal(pack.count, 30);

  const narutoIds = ML.animeIds.filter(id => ML.animeCatalog[id].pack === 'naruto');
  assert.equal(narutoIds.length, 30);

  const requiredClips = [
    'idle', 'walk', 'run', 'dance', 'wave', 'jump', 'cheer',
    'spin', 'sit', 'sleep', 'panic', 'attack', 'skill', 'hurt', 'faint'
  ];

  let checkedFiles = 0;
  for (const id of narutoIds) {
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
  assert.equal(checkedFiles, 450);

  // Check portraits.png exists and is valid PNG
  const pSize = pngSize(path.join(ROOT, 'assets/anime-packs/naruto/portraits.png'));
  assert.equal(pSize.width, 800);
  assert.equal(pSize.height, 240);
});

test('Naruto avatars respond to all existing commands and !skill / !jutsu with signature skill bubbles', () => {
  const s = E.initial();
  s.settings.avatarPacks = { classic: false, ml: false, naruto: true };
  let now = 1000;
  const v = E.apply(s, { id: 'v:naruto-tester', type: 'join', username: 'ninjafan', roles: ['follower'] }, now).viewer;

  // Switch via character name and alias
  now += 1000;
  E.apply(s, { id: v.id, type: 'chat', username: 'ninjafan', roles: ['follower'], message: '!lee' }, now);
  assert.equal(v.mlHero, 'rock-lee');
  assert.equal(v.bubble, 'Rock Lee');

  now += 1000;
  E.apply(s, { id: v.id, type: 'chat', username: 'ninjafan', roles: ['follower'], message: '!naruto' }, now);
  assert.equal(v.mlHero, 'naruto');

  const expected = {
    '!dance': 'dance',
    '!wave': 'wave',
    '!jump': 'jump',
    '!cheer': 'cheer',
    '!clap': 'cheer',
    '!spin': 'spin',
    '!sit': 'sit',
    '!sleep': 'sleep',
    '!panic': 'panic',
    '!skill': 'skill',
    '!jutsu': 'skill',
  };

  for (const [cmd, clip] of Object.entries(expected)) {
    now += 1000;
    E.apply(s, { id: v.id, type: 'chat', username: 'ninjafan', roles: ['follower'], message: cmd }, now);
    const plan = ML.plan(v, v.action, 0.25, 1.0, 0, s.settings);
    assert.equal(plan.id, 'naruto');
    assert.equal(plan.clip, clip, `${cmd} should map to clip ${clip}`);
  }
  assert.equal(v.bubble, 'Naruto: Rasengan!');
});

test('Solo Naruto Boss Raid activates sprite combat, deals damage via !skill, and triggers signature skill on combo', () => {
  const s = E.initial();
  s.settings.avatarPacks = { classic: false, ml: false, naruto: true };
  s.settings.raidEnabled = true;
  let now = 5000;
  const v = E.apply(s, { id: 'live:raider1', type: 'join', username: 'uchiha', roles: ['follower'] }, now).viewer;
  E.apply(s, { id: v.id, type: 'chat', username: 'uchiha', roles: ['follower'], message: '!sasuke' }, now + 500);
  assert.equal(v.mlHero, 'sasuke');

  assert.equal(R.spawn(s, 'naruto-raid', now + 1000), true);
  assert.equal(s.raid.mlHeroMode, true);
  const hpBefore = s.raid.hp;

  E.apply(s, { id: v.id, type: 'chat', username: 'uchiha', roles: ['follower'], message: '!skill', eventId: 'ev-skill-1' }, now + 2000);
  assert.equal(v.bubble, 'Sasuke: Chidori!');
  assert.ok(s.raid.hp < hpBefore, 'Boss HP should decrease when using !skill during active raid');

  // Every 3rd attack triggers combo -> signature skill
  const comboPlan = ML.plan(v, 'attack', 0.2, 1.0, 3, s.settings);
  assert.equal(comboPlan.clip, 'skill');
  assert.equal(comboPlan.combinedVfx, true);

  // Settings survive live.js link sanitization
  const clean = L.settings(s.settings);
  assert.equal(clean.avatarPacks.naruto, true);
  assert.equal(clean.avatarPacks.classic, false);
});

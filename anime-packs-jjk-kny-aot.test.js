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

const REQUIRED_CLIPS = [
  'idle', 'walk', 'run', 'attack', 'skill',
  'chat', 'wave', 'clap', 'cheer', 'dance', 'gift',
  'jump', 'spin', 'sit', 'sleep', 'panic', 'hurt', 'stance', 'faint',
];

const NEW_PACKS = [
  {
    id: 'jjk',
    aliasCmd: '!itadori',
    aliasTarget: 'yuji',
    heroCmd: '!gojo',
    heroId: 'gojo',
    heroBubble: 'Satoru Gojo: Hollow Purple!',
    raidCmd: '!sukuna',
    raidId: 'sukuna',
    raidBubble: 'Ryomen Sukuna: Malevolent Shrine: Fuga!',
  },
  {
    id: 'kny',
    aliasCmd: '!hinokami',
    aliasTarget: 'tanjiro',
    heroCmd: '!rengoku',
    heroId: 'rengoku',
    heroBubble: 'Kyojuro Rengoku: Ninth Form: Rengoku!',
    raidCmd: '!zenitsu',
    raidId: 'zenitsu',
    raidBubble: 'Zenitsu Agatsuma: Flaming Thunder God!',
  },
  {
    id: 'aot',
    aliasCmd: '!heichou',
    aliasTarget: 'levi',
    heroCmd: '!eren',
    heroId: 'eren',
    heroBubble: 'Eren Yeager: Attack Titan Lightning Roar!',
    raidCmd: '!mikasa',
    raidId: 'mikasa',
    raidBubble: 'Mikasa Ackerman: Thunder Spear Barrage!',
  },
];

for (const cfg of NEW_PACKS) {
  test(`${cfg.id.toUpperCase()} pack exposes 16 chibi pixel characters with 19 genuine 96x96 clips each and portraits.png`, () => {
    const pack = ML.packs.find(p => p.id === cfg.id);
    assert.ok(pack, `pack ${cfg.id} registered in ViewerMLHeroes.packs`);
    assert.equal(pack.ready, true);
    assert.equal(pack.count, 16);

    const ids = ML.animeIds.filter(id => ML.animeCatalog[id].pack === cfg.id);
    assert.equal(ids.length, 16);

    let checkedFiles = 0;
    for (const id of ids) {
      const h = ML.entry(id);
      assert.equal(h.bodyScale, 0.62, `${id} uses chibi bodyScale 0.62`);
      if (cfg.id === 'jjk' || cfg.id === 'kny') {
        assert.equal(h.smooth, true, `${id} uses smooth Clean 2D Chibi V2 rendering`);
      } else {
        assert.ok(!h.smooth, `${id} uses crisp pixel rendering (smooth falsy)`);
      }
      assert.ok(h.signatureSkill && h.signatureSkill.length > 0, `${id} has signatureSkill`);
      for (const clipName of REQUIRED_CLIPS) {
        const clip = h.clips[clipName];
        assert.ok(clip, `${id} has clip ${clipName}`);
        assert.equal(clip.w, 96);
        assert.equal(clip.h, 96);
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

    const pSize = pngSize(path.join(ROOT, `assets/anime-packs/${cfg.id}/portraits.png`));
    assert.equal(pSize.width, 640);
    assert.equal(pSize.height, 160);
  });

  test(`${cfg.id.toUpperCase()} avatars respond to aliases, emote commands, !skill bubbles, and Boss Raid combat`, () => {
    const s = E.initial();
    s.settings.avatarPacks = { classic: false, ml: false, [cfg.id]: true };
    s.settings.raidEnabled = true;
    let now = 1000;
    const v = E.apply(s, { id: `v:${cfg.id}-tester`, type: 'join', username: `${cfg.id}fan`, roles: ['follower'] }, now).viewer;

    now += 1000;
    E.apply(s, { id: v.id, type: 'chat', username: `${cfg.id}fan`, roles: ['follower'], message: cfg.aliasCmd }, now);
    assert.equal(v.mlHero, cfg.aliasTarget);

    now += 1000;
    E.apply(s, { id: v.id, type: 'chat', username: `${cfg.id}fan`, roles: ['follower'], message: cfg.heroCmd }, now);
    assert.equal(v.mlHero, cfg.heroId);

    for (const [cmd, clip] of Object.entries({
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
    })) {
      now += 1000;
      E.apply(s, { id: v.id, type: 'chat', username: `${cfg.id}fan`, roles: ['follower'], message: cmd }, now);
      const plan = ML.plan(v, v.action, 0.25, 1.0, 0, s.settings);
      assert.equal(plan.id, cfg.heroId);
      assert.equal(plan.clip, clip, `${cfg.id} ${cmd} should map to clip ${clip}`);
    }
    assert.equal(v.bubble, cfg.heroBubble);
  });

  test(`${cfg.id.toUpperCase()} Boss Raid activates sprite combat and deals damage via !skill`, () => {
    const s = E.initial();
    s.settings.avatarPacks = { classic: false, ml: false, [cfg.id]: true };
    s.settings.raidEnabled = true;
    const now = 5000;
    const v = E.apply(s, { id: `live:${cfg.id}-raider1`, type: 'join', username: `${cfg.id}raider`, roles: ['follower'] }, now).viewer;
    E.apply(s, { id: v.id, type: 'chat', username: `${cfg.id}raider`, roles: ['follower'], message: cfg.raidCmd }, now + 500);
    assert.equal(v.mlHero, cfg.raidId);

    assert.equal(R.spawn(s, `${cfg.id}-raid`, now + 1000), true);
    assert.equal(s.raid.mlHeroMode, true);
    const hpBefore = s.raid.hp;

    E.apply(s, { id: v.id, type: 'chat', username: `${cfg.id}raider`, roles: ['follower'], message: '!skill', eventId: `ev-${cfg.id}-skill-1` }, now + 2000);
    assert.equal(v.bubble, cfg.raidBubble);
    assert.ok(s.raid.hp < hpBefore, `${cfg.id} Boss HP should decrease when using !skill during active raid`);
  });
}

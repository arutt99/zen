import { actionCode, readKeys } from '../src/data/keys';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { phrase, signature } from '../src/audio/score';
import { freshSave, parseSave } from '../src/core/save';
import { windTarget } from '../src/sim/wind';
import { FINDS } from '../src/data/finds';
import { WORDS } from '../src/data/words';
import type { Proximate } from '../src/sim/proximity';

test('wind only leads to live, uncollected words or finds, nearest first', () => {
  const item = (id: string, x: number, visible = true): Proximate => ({
    id, x, z: 0, priority: 100, radius: 2, kind: 'context', isAvailable: () => visible,
    onEnter() {}, onTick() {}, onExit() {},
  });
  const targets = [item('sit:bench', 0), item('words:locked', 1, false), item('find:leaf', 10), item('words:pond', 4)];
  const seen = new Set<string>();
  assert.equal(windTarget(targets, seen, 0, 0)?.id, 'words:pond');
  seen.add('pond');
  assert.equal(windTarget(targets, seen, 0, 0)?.id, 'find:leaf');
  seen.add('leaf');
  assert.equal(windTarget(targets, seen, 0, 0), null);
});

test('every memory sounds different and returns in the score', () => {
  const memories = [...Object.keys(WORDS), ...Object.keys(FINDS)];
  const scene = { grove: false, night: false, still: false, memories };
  assert.equal(new Set(memories.map(id => signature(id).join())).size, memories.length);
  memories.forEach((id, i) => assert.deepEqual(phrase(4*i+3, scene).melody, signature(id)));
  const first = phrase(0, scene);
  assert.notDeepEqual(first.melody, phrase(0, { ...scene, grove: true }).melody);
  assert.ok(first.seconds < phrase(0, { ...scene, still: true }).seconds);
  assert.ok(first.seconds < phrase(0, { ...scene, night: true }).seconds);
});

test('pre-music saves, zero levels and corrupt mixer values', () => {
  const s = freshSave();
  const load = (settings: unknown) => parseSave(JSON.stringify({ ...s, settings })).data.settings;
  assert.deepEqual(load({ sound: false, palette: 'classic' }).mix, s.settings.mix);
  const repaired = load({ mix: { music: 0, ambience: -1, effects: 'oops' }, large: true });
  assert.deepEqual(repaired.mix, { ...s.settings.mix, music: 0 });
  assert.equal(repaired.large, true);
});

test('remapped letters stay distinct and leave fixed controls available', () => {
  const swap = readKeys({ W: 'L', L: 'W' });
  assert.equal(actionCode('KeyW', swap), 'KeyL');
  assert.equal(actionCode('KeyL', swap), 'KeyW');
  assert.equal(actionCode('ArrowUp', swap), 'ArrowUp');
  assert.deepEqual(readKeys({ W: 'L' }), {});
  assert.deepEqual(readKeys({ E: 'Escape' }), {});
});

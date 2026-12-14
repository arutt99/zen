import test from 'node:test';
import assert from 'node:assert/strict';
import { backup, readBackup } from '../src/core/backup';
import { freshSave } from '../src/core/save';
import { FINDS } from '../src/data/finds';
import { BUILDINGS, buildingCost } from '../src/data/buildings';
import { PLACES } from '../src/data/places';
import { WALKER, WIND_GRID } from '../src/data/feel';
import { IslandWorld } from '../src/sim/island';
import { CoreLoop } from '../src/sim/loop';
import { GameState } from '../src/sim/state';
import { Trail } from '../src/sim/trail';

const places = Object.values(PLACES);
for (const place of places) {
  test('wind reaches every memory across restored ' + place.name, () => {
    const world = new IslandWorld(place);
    const state = new GameState(places);
    for (const [site, id] of Object.entries(state.siteBuilding)) Object.assign(state.deposits[site], buildingCost(BUILDINGS[id]));
    const loop = new CoreLoop(place, world, state, place.spawn);
    const trail = new Trail(place.halfW, place.halfH);
    for (const goal of [...place.words, ...Object.values(FINDS).filter(f => f.place === place.id)]) {
      const path = trail.route(place.spawn, goal, loop.area);
      assert.ok(path.length, goal.id);
      for (const [i, p] of path.entries()) {
        const prev = path[i - 1] ?? place.spawn;
        assert.ok(Math.hypot(prev.x - p.x, prev.z - p.z) < 1);
        assert.ok(world.walkable(p.x, p.z));
        assert.ok(loop.area.blockers.every(b => Math.hypot(p.x-b.x, p.z-b.z) >= b.r + WALKER.radius));
      }
      const end = path.at(-1)!;
      assert.ok(Math.hypot(end.x-goal.x, end.z-goal.z) <= WIND_GRID.arrival);
    }
  });
}

test('wind reroutes after a new obstacle and never draws a path across impassable water', () => {
  const trail = new Trail(6, 6);
  const from = { x: -4, z: 0 }, goal = { x: 4, z: 0 };
  const path = trail.route(from, goal, { walkable: () => true, blockers: [] });
  assert.ok(path.length);
  const changed = trail.route(from, goal, { walkable: () => true, blockers: [{x: 0,z: 0,r: 2}] });
  assert.ok(changed.length && changed.every(p => Math.hypot(p.x, p.z) > 2));
  assert.equal(trail.route(from, goal, { walkable: x => Math.abs(x) > 1, blockers: [] }).length, 0);
});

test('wandering skips gathering and building but leaves the open trail functional', () => {
  const home = PLACES.home_valley;
  const state = new GameState(places);
  const loop = new CoreLoop(home, new IslandWorld(home), state, home.spawn);
  const tree = loop.nodes.find(n => n.kind === 'tree')!;
  const idle = { x: 0, z: 0 };
  loop.wandering = true;
  Object.assign(loop.walker, { x: tree.x - 1.3, z: tree.z });
  for (let i=0; i<60; i++) loop.step(1/30, idle);
  assert.equal(state.satchel.wood, 0);
  loop.wandering = false;
  for (let i=0; i<60; i++) loop.step(1/30, idle);
  assert.ok(state.satchel.wood > 0);
  loop.wandering = true;
  Object.assign(loop.walker, { x: loop.sites[0].x, z: loop.sites[0].z });
  for (let i=0; i<60; i++) loop.step(1/30, idle);
  assert.equal(state.deposits.shelter.wood, 0);
  const grove = PLACES.bamboo_grove;
  const away = new CoreLoop(grove, new IslandWorld(grove), state, grove.exits[0]);
  away.wandering = true;
  let left = false;
  away.onLeave = () => { left = true; };
  away.step(1/30, idle);
  assert.ok(left);
});

test('portable save survives round trip and rejects accidental edits and invalid files', () => {
  const s = freshSave();
  s.at.place = 'home_valley';
  s.places = [s.at.place];
  s.settings.wander = true;
  s.collection.push('poem_gate');
  const file = backup(s);
  assert.deepEqual(readBackup(file), s);
  for (const bad of ['{}', 'null', file.slice(0,-1), file.replace('poem_gate','poem_hill')]) assert.equal(readBackup(bad), null);
});

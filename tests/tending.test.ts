import test from 'node:test';
import assert from 'node:assert/strict';
import { patches, tasks } from '../src/data/tending';
import { cleared, Tending, loose } from '../src/sim/tending';
import { PLACES } from '../src/data/places';
import { freshSave, parseSave, retreatStore, loadSave, writeSave } from '../src/core/save';
import { backup, readBackup } from '../src/core/backup';
import { IslandWorld } from '../src/sim/island';
import { GameState } from '../src/sim/state';
import { CoreLoop } from '../src/sim/loop';
import { Trail } from '../src/sim/trail';
import { BUILDINGS, buildingCost } from '../src/data/buildings';

const home = PLACES.home_valley;
const jobs = patches(home,'autumn',new Set());
test('care is immediately available, paced, capped, and independently repeatable',()=>{
  const save = freshSave();
  const sim = new Tending(jobs,save.care);
  const p = sim.nearest(home.spawn.x,home.spawn.z,0)!.patch;
  assert.equal(p.task,'leaves');
  assert.equal(sim.stroke(p,1,false,false),false);
  assert.ok(sim.stroke(p,0,true,false));
  assert.equal(sim.stroke(p,0.01,false,true),false);
  for(let i=1;i<p.strokes;i++) assert.ok(sim.stroke(p,1,false,true));
  assert.equal(sim.stroke(p,1,false,true),false);
  assert.equal(cleared(p,save.care,-100),p.strokes);
  assert.equal(cleared(p,save.care,7200000),p.strokes-1);
  assert.equal(cleared(p,save.care,9e10),0);
  sim.tool='Hands';
  const sticks = sim.nearest(3.95,12.3,1)!.patch;
  assert.equal(sticks.task,'sticks');
  assert.ok(sim.stroke(sticks,1,true,false));
  assert.equal(sim.nearest(p.x,p.z,1),null);
  new Tending(patches(home,'winter',new Set()),save.care).breeze();
  assert.equal(cleared(p,save.care,1),p.strokes);
  sim.breeze();
  assert.equal(cleared(p,save.care,1),0);
  assert.equal(cleared(sticks,save.care,1),1);
  assert.deepEqual(save.satchel,{});
  save.at.place=home.id; save.places.push(home.id);
  assert.deepEqual(readBackup(backup(save))?.care,save.care);
});

test('v7 saves repair bad care rows without losing other facts',()=>{
  const save = {...freshSave(),opened:true,care:undefined};
  assert.deepEqual(parseSave(JSON.stringify(save)).data.care,{});
  const fixed = parseSave(JSON.stringify({...save,care:{bad:{at:-1,strokes:1},b:{at:1,strokes:999},c:null,ok:{at:0,strokes:2}}})).data;
  assert.ok(fixed.opened);
  assert.deepEqual(fixed.care,{ok:{at:0,strokes:2}});
});

for(const place of Object.values(PLACES)) test('every tool can reach its work in '+place.name,()=>{
  const state = new GameState(Object.values(PLACES));
  for(const [site,id] of Object.entries(state.siteBuilding)) Object.assign(state.deposits[site],buildingCost(BUILDINGS[id]));
  const loop = new CoreLoop(place,new IslandWorld(place),state,place.spawn);
  const trail = new Trail(place.halfW,place.halfH);
  const all = new Set(place.sites.map(s=>s.building));
  for(const season of ['spring','summer','autumn','winter'] as const) {
    const bare = patches(place,season,new Set());
    assert.ok(bare.every(p=>!p.surface));
    const list = patches(place,season,all);
    assert.equal(new Set(list.map(p=>p.id)).size,list.length);
    const sim = new Tending(list,{});
    assert.ok(loose(sim.nearest(place.spawn.x,place.spawn.z,0)!.patch));
    if (season!=='winter') continue;
    for (const p of list) {
      const route = trail.route(place.spawn,{x:p.x,z:p.z,reach:p.radius-0.08},loop.area);
      const end = route.at(-1);
      assert.ok(end,p.id);
      sim.tool=tasks[p.task][1];
      assert.ok(sim.nearest(end.x,end.z,0),p.id);
      assert.ok(Math.hypot(p.x-end.x,p.z-end.z)<p.radius,p.id);
    }
  }
});

test('a temple visit never overwrites the original valley',()=>{
  const data = new Map<string,string>();
  const store = {getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{data.set(k,v);}};
  const valley = freshSave();
  valley.satchel.wood = 3;
  assert.ok(writeSave(store,valley));
  const visit = retreatStore(store);
  assert.deepEqual(loadSave(visit).data.satchel,{});
  assert.ok(writeSave(visit,freshSave()));
  assert.equal(loadSave(store).data.satchel.wood,3);
  const legacy = parseSave(JSON.stringify({...valley,settings:{...valley.settings,keys:{E:'T'}}})).data;
  assert.deepEqual(legacy.settings.keys,{E:'T',T:'E'});
});

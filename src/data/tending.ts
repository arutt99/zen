import type { BuildingId } from './buildings';
import type { SeasonId } from './seasons';
import type { PlaceDef } from './places';

export const tasks = {
  leaves: ['Sweep leaves', 'Broom', 'rustle', 5],
  petals: ['Sweep petals', 'Broom', 'rustle', 5],
  snow: ['Push snow', 'Shovel', 'powder', 6],
  sticks: ['Gather sticks', 'Hands', 'twigs', 5],
  weeds: ['Pull weeds', 'Hands', 'pluck', 6],
  pond: ['Skim the pond', 'Net', 'skim', 6],
  lantern: ['Wipe the lantern', 'Cloth', 'wipe', 4],
  steps: ['Scrub the steps', 'Brush', 'scrub', 8],
  deck: ['Wash the boards', 'Brush', 'scrub', 8],
  bell: ['Polish the bell', 'Cloth', 'wipe', 8],
  gravel: ['Comb the gravel', 'Rake', 'rake', 7],
  hedge: ['Trim the hedge', 'Shears', 'snip', 6],
  flowers: ['Water flowers', 'Dipper', 'skim', 5],
  gutter: ['Clear the eaves', 'Broom', 'rustle', 6],
} as const;
export type Task = keyof typeof tasks;
export type Tool = typeof tasks[Task][1];
export interface Patch {
  id: string; x: number; z: number; task: Task; radius: number; strokes: number;
  surface?: { x: number; z: number; rot: number; height: number };
}

export function patches(place: PlaceDef, season: SeasonId, done: ReadonlySet<BuildingId>, styles: Readonly<Record<string,string>> = {}): Patch[] {
  const result: Patch[] = [];
  const home = place.id === 'home_valley';
  function add(id: string, task: Task, x: number, z: number, radius = 1.9, surface?: Patch['surface']) {
    result.push({ id: (home ? 'valley_' : 'grove_') + id, task, x, z, radius, strokes: tasks[task][3], surface });
  }
  // Sample by arc length so adjoining bends share a continuous swath.
  let distance = home ? 1.15 : 17, index = 0;
  const cover = season === 'winter' ? 'snow' : season === 'spring' ? 'petals' : 'leaves';
  for (let i = 1; i < place.path.length; i++) {
    const [x,z] = place.path[i-1]!, [u,v] = place.path[i]!;
    const length = Math.hypot(u-x,v-z);
    while (distance < length) {
      add(season + '_' + index++, cover, x+(u-x)*distance/length, z+(v-z)*distance/length, 1.65);
      distance += 2;
    }
    distance -= length;
  }
  if (home) {
    add('sticks','sticks',3.95,12.3);
    add('pine','sticks',-3.5,5);
    add('bank','pond',-9,1.85,2.6);
    add('weeds','weeds',-0.6,11.6);
    add('weeds_north','weeds',2.6,-4);
    add('bench','lantern',-11.4,4.8);
    add('light','lantern',6.4,-0.4);
    add('hedge','hedge',4.6,7.3);
    if (season !== 'winter') add('flowers','flowers',4.5,9);
  } else {
    add('sticks','sticks',-0.25,14);
    add('weeds','weeds',-4.8,4);
    add('pool','pond',-6.1,-5.5,2.6);
    add('light','lantern',-5.2,-8.6);
  }
  for (const {building,x,z,rot = 0} of place.sites) {
    if (!done.has(building)) continue;
    function surface(task: Task, forward: number, height: number, side = 0, radius = 2.25) {
      add(building + '_' + task, task, x+Math.sin(rot)*forward+Math.cos(rot)*side,
        z+Math.cos(rot)*forward-Math.sin(rot)*side, radius, {x,z,rot,height});
    }
    const tile = styles[building] === 'temple';
    switch (building) {
      case 'shelter': surface('deck',0.94,tile ? 0.56 : 0.60); break;
      case 'tea_house': surface('deck',0.83,tile ? 0.56 : 0.60); break;
      case 'meditation_hall':
        surface('steps',2.72,0.2);
        surface('deck',1.63,tile ? 0.68 : 0.78,-1.4,2.8);
        surface('gutter',2.42,tile ? 3.26 : 3.4,1.65,2.8);
        break;
      case 'gravel_garden': surface('gravel',1.02,0.098,0,2.8); break;
      case 'bell_tower': surface('bell',0,3.22,0,3); break;
      case 'wind_shrine': surface('steps',1.17,0.16); break;
    }
  }
  return result;
}

export const refillHours = { path:2, building:12, garden:6 };
export const strokeTime = (p: Patch) => p.task === 'snow' ? 0.82 : p.task === 'sticks' ? 0.49 : 0.64;

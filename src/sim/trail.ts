import { WALKER, WIND_GRID } from '../data/feel';
import type { Blocker, WalkArea } from './walker';

export type Point = { x: number; z: number; reach?: number };
const { step, clearance, arrival } = WIND_GRID;
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);

// A reverse flood fill, built only when a guide is requested or a solid changes.
// Every cell points one step closer to a place where the player can interact.
export class Trail {
  private next = new Int32Array(0);
  private readonly width: number;
  private readonly rows: number;
  private readonly ox: number;
  private readonly oz: number;
  private goal: Point | null = null;
  private solids?: readonly Blocker[];
  private last = -1;
  private path: Point[] = [];

  constructor(halfW: number, halfH: number) {
    this.ox = Math.ceil((halfW + 2) / step);
    this.oz = Math.ceil((halfH + 2) / step);
    this.width = this.ox * 2 + 1;
    this.rows = this.oz * 2 + 1;
  }

  private point(i: number): Point {
    return { x: (i % this.width - this.ox) * step, z: (Math.floor(i / this.width) - this.oz) * step };
  }

  private build(goal: Point, area: WalkArea) {
    this.goal = goal;
    this.solids = area.blockers;
    this.last = -1;
    this.path = [];
    const w = this.width, size = w * this.rows;
    const next = this.next = new Int32Array(size).fill(-1);
    const queue = new Int32Array(size);
    let end = 0;
    for (const b of this.solids) {
      const r = b.r + WALKER.radius + clearance;
      const left = Math.max(0, Math.floor((b.x-r)/step) + this.ox);
      const top = Math.max(0, Math.floor((b.z-r)/step) + this.oz);
      for (let z = top; z < this.rows && (z-this.oz)*step <= b.z+r; z++) {
        for (let x = left; x < w && (x-this.ox)*step <= b.x+r; x++) {
          if (distance(this.point(z*w+x), b) < r) next[z*w+x] = -2;
        }
      }
    }
    for (let i = 0; i < size; i++) {
      const p = this.point(i);
      if (next[i] === -2 || !area.walkable(p.x, p.z)) next[i] = -2;
      else if (distance(p, goal) <= (goal.reach ?? arrival)) {
        next[i] = i;
        queue[end++] = i;
      }
    }
    for (let head = 0; head < end; head++) {
      const i = queue[head];
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        const x = i % w + dx, j = i + dz*w + dx;
        if (x < 0 || x >= w || next[j] !== -1) continue;
        // A diagonal may not squeeze through a blocked corner.
        if (next[i+dx] === -2 || next[i+dz*w] === -2) continue;
        next[j] = i;
        queue[end++] = j;
      }
    }
  }

  route(from: Point, goal: Point, area: WalkArea): readonly Point[] {
    if (this.goal !== goal || this.solids !== area.blockers) this.build(goal, area);
    const x = Math.round(from.x/step) + this.ox, z = Math.round(from.z/step) + this.oz;
    let cell = -1, nearest = Infinity;
    for (let j = z-1; j <= z+1; j++) for (let i = x-1; i <= x+1; i++) {
      const k = j*this.width+i;
      if (i < 0 || i >= this.width || !(this.next[k] >= 0)) continue;
      const d = distance(this.point(k), from);
      if (d < nearest) { nearest = d; cell = k; }
    }
    if (cell === this.last) return this.path;
    this.last = cell;
    this.path = [];
    while (cell >= 0) {
      this.path.push(this.point(cell));
      if (cell === this.next[cell]) break;
      cell = this.next[cell];
    }
    return this.path;
  }
}

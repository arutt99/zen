import { tasks, refillHours, strokeTime, type Patch, type Tool } from '../data/tending';
import { pickTarget, PRIORITY, type Proximate } from './proximity';

export type Care = Record<string,{ at: number; strokes: number }>;
export const loose = (p: Patch) => ['snow','leaves','petals'].includes(p.task);
export { strokeTime };

// Refill one strip at a time. A long absence can only bring back the original patch.
export function cleared(p: Patch, care: Care, now: number) {
  const last = care[p.id];
  if (!last) return 0;
  const interval = (loose(p) ? refillHours.path : p.surface ? refillHours.building : refillHours.garden) * 3600000;
  return Math.max(0, Math.min(p.strokes,last.strokes) - Math.floor(Math.max(0,now-last.at)/interval));
}

interface Spot extends Proximate { patch: Patch }
export class Tending {
  tool: Tool | null = null;
  private spots: Spot[];
  private now = 0;
  private wait = 0;
  constructor(readonly patches: Patch[], readonly care: Care) {
    this.spots = patches.map(p => ({
      id:p.id, reach:p.radius-0.08, x:p.x, z:p.z, radius:p.radius, patch:p, kind:'context', priority:PRIORITY.context,
      label:tasks[p.task][0],
      isAvailable: () => (!this.tool || tasks[p.task][1] === this.tool) && cleared(p,care,this.now) < p.strokes,
      onEnter() {}, onTick() {}, onExit() {},
    }));
  }
  nearest(x:number,z:number,now:number) {
    this.now = now;
    return pickTarget(x,z,this.spots) as Spot | null;
  }
  hint(x:number,z:number) {
    return this.spots.filter(s => s.isAvailable()).sort((a,b) =>
      Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))[0];
  }
  stroke(p:Patch | undefined,dt:number,pressed:boolean,held:boolean) {
    this.wait = Math.max(0,this.wait-dt);
    if (!p || !(pressed || held) || this.wait > 0) return false;
    const n = cleared(p,this.care,this.now);
    if (n >= p.strokes) return false;
    this.care[p.id] = {at:this.now, strokes:n+1};
    this.wait = strokeTime(p);
    return true;
  }
  breeze() {
    for (const p of this.patches) if (loose(p)) delete this.care[p.id];
  }
}

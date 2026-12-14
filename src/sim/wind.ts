import type { Proximate } from './proximity';

// Use live context rules, so the wind can never reveal a locked note or an out-of-season find.
export function windTarget(items: readonly Proximate[], collected: ReadonlySet<string>, x: number, z: number) {
  let best: Proximate | null = null;
  let distance = Infinity;
  for (const item of items) {
    if (!/^(words|find):/.test(item.id) || collected.has(item.id.split(':')[1]) || !item.isAvailable()) continue;
    const d = Math.hypot(item.x - x, item.z - z);
    if (d < distance) { best = item; distance = d; }
  }
  return best;
}

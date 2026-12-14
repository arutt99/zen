// "Air between the eaves". Steps use the same D pentatonic tuning as the tools.
// Long, overlapping breaths underneath a bell melody with room for the birds.
import { pentatonicHz } from './sfx-recipes';

export interface Soundscape {
  grove: boolean;
  night: boolean;
  still: boolean;
  memories: readonly string[];
}

const valley = [[0, 3, 6, 5], [2, 1, 0], [4, 3, 1, 3], [1, 5]];
const grove = [[4, 2, 1], [6, 4, 2, -1], [3, 1, 4], [2, -1]];
const roots = [-10, -11, -12, -9, -11, -13, -12, -10];

// Each discovery has its own little signature. Keep these stable across reloads.
const songs: Record<string, number[]> = {
  poem_gate: [0, 3, 5, 1], poem_pond: [5, 3, 1, 3], poem_hill: [-1, 1, 3, 6],
  poem_bamboo: [2, 2, 4, 1], poem_grove_trail: [4, 2, 1, -1], poem_grove_pool: [3, 6, 4, 3],
  note_shelter: [0, 2, 3, 0], note_hall: [-2, 0, 3, 5], note_tower: [5, 0, 5, 0],
  note_shrine: [4, 6, 7, 4], note_tea: [2, 1, 3, 0],
  find_blossom: [3, 5, 6, 7], find_shell: [2, 4, 2, 4], find_leaf: [6, 5, 3, 1],
  find_camellia: [5, 6, 3, 5], find_shoot: [1, 2, 4, 6], find_feather: [7, 4, 6, 3],
  find_chestnut: [-1, 2, 1, 0], find_pinecone: [3, 1, 0, -2],
};

export function signature(id: string): readonly number[] {
  return songs[id] ?? valley[0];
}

export function phrase(bar: number, scene: Soundscape) {
  const { grove: bamboo, night, still, memories } = scene;
  const root = roots[(bar + (bamboo ? 4 : 0) + (night ? 1 : 0)) % roots.length];
  const air = (bamboo ? grove : valley)[Math.floor(bar / 2) % 4];
  const memory = memories.length && bar % 4 === 3 ? memories[Math.floor(bar / 4) % memories.length] : undefined;
  const melody = memory ? signature(memory) : bar % 2 ? [] : air;
  return { root, melody, seconds: still ? 15 : night ? 12 : 10 };
}

export class Score {
  private next = 0;
  private bar = 0;
  private lastEcho = -1;
  private readonly delay: DelayNode;
  constructor(private ctx: BaseAudioContext, private out: GainNode) {
    const delay = this.delay = ctx.createDelay(2);
    delay.delayTime.value = 0.84;
    const soft = ctx.createBiquadFilter();
    soft.frequency.value = 1450;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.34;
    delay.connect(soft).connect(feedback);
    feedback.connect(delay);
    feedback.connect(out);
  }

  private voice(step: number, at: number, pan: number, pad: boolean, level: number) {
    const ctx = this.ctx;
    const stereo = ctx.createStereoPanner();
    stereo.pan.value = pan;
    stereo.connect(this.out);
    stereo.connect(this.delay);
    const hz = pentatonicHz(step);
    const partials = pad ? [[1, 1], [1.005, 0.52], [2, 0.19]] : [[1, 1], [2.001, 0.28], [3.01, 0.09]];
    for (const [ratio, strength] of partials) {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      const end = at + (pad ? 17 : 5 / Math.sqrt(ratio));
      osc.frequency.value = hz * ratio;
      env.gain.setValueAtTime(0, at);
      env.gain.linearRampToValueAtTime(strength * level, at + (pad ? 4.6 : 0.07));
      if (pad) env.gain.linearRampToValueAtTime(strength * level * 0.22, at + 10.5);
      env.gain.exponentialRampToValueAtTime(0.00001, end);
      osc.connect(env).connect(stereo);
      osc.start(at);
      osc.stop(end);
    }
  }

  echo(notes: readonly number[]) {
    const now = this.ctx.currentTime;
    if (now - this.lastEcho < 0.65) return;
    this.lastEcho = now;
    notes.forEach((n, i) => this.voice(n, now + 0.03 + i * 0.53, (i - 1.5) * 0.28, false, 0.105));
  }

  update(scene: Soundscape) {
    const now = this.ctx.currentTime;
    if (this.next > now + 0.5) return;
    const at = Math.max(this.next, now + 0.04);
    const { root, melody, seconds } = phrase(this.bar++, scene);
    this.next = at + seconds;
    this.voice(root, at, -0.3, true, 0.088);
    this.voice(root + 3, at + 0.65, 0.38, true, 0.058);
    this.voice(root + (scene.grove ? 6 : 5), at + 1.3, 0.1, true, 0.036);
    melody.forEach((step, i) => {
      const offset = [0.5, 0.65, 0.72, 0.86][i] * seconds;
      this.voice(step, at + offset, Math.sin(this.bar + i) * 0.48, false, scene.still ? 0.045 : 0.072);
    });
  }
}

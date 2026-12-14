import * as THREE from 'three';
import { hashString, makeRng, lerp, smoothstep } from '../core/util';
import type { Patch } from '../data/tending';
import { cleared, loose, strokeTime, type Tending } from '../sim/tending';
import { Mats } from './materials';

type Height = (x:number,z:number) => number;
const autumn = [0xe45a19,0xffaf1c,0xba3014,0xffd256,0xd67917];
const spring = [0xffb2bb,0xffefe2,0xee7791];
const green = [0x8ca431,0xc5b631,0x678326];

// One draw call for the whole place. Only moving or newly replenished patches need new matrices.
export class TendingView {
  readonly group = new THREE.Group();
  private mesh: THREE.InstancedMesh;
  private rows: {p:Patch; first:number; shown:number}[] = [];
  private cursor = 0;
  private obj = new THREE.Object3D();
  private tint = new THREE.Color();
  constructor(private sim:Tending, private h:Height, private water:number) {
    const geo = new THREE.IcosahedronGeometry(1,0);
    geo.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position!.count*3).fill(1),3));
    this.mesh = new THREE.InstancedMesh(geo,Mats.figure,sim.patches.length*128);
    this.mesh.frustumCulled = false;
    this.group.add(this.mesh);
    for (const p of sim.patches) {
      const shown = cleared(p,sim.care,Date.now());
      this.rows.push({p,first:this.cursor,shown});
      this.draw(p,shown,false);
    }
    this.mesh.count = this.cursor;
  }
  dispose() {
    this.group.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.dispose();
  }
  update(dt:number,reduced:boolean) {
    const now = Date.now();
    for (const row of this.rows) {
      const to = cleared(row.p,this.sim.care,now);
      if (row.shown === to) continue;
      const step = dt/(strokeTime(row.p)*0.82);
      row.shown = reduced ? to : row.shown + Math.sign(to-row.shown)*Math.min(step,Math.abs(to-row.shown));
      this.cursor = row.first;
      this.draw(row.p,row.shown,reduced);
      this.mesh.instanceMatrix.needsUpdate = true;
      this.mesh.instanceColor!.needsUpdate = true;
    }
  }
  private draw(p:Patch,n:number,reduced:boolean) {
    const rng = makeRng(hashString(p.id)), t = p.task, surface = p.surface;
    const base = surface ? this.h(surface.x,surface.z)-0.05+surface.height : this.h(p.x,p.z);
    const rot = surface?.rot ?? 0, c = Math.cos(rot), s = Math.sin(rot);
    const put = (dx:number,dz:number,y:number,w:number,b:number,d:number,color:number,yaw=0,tilt=0,ground=false) => {
      const x = p.x+dx*c+dz*s, z = p.z+dz*c-dx*s;
      this.obj.position.set(x,(ground?this.h(x,z):base)+y,z);
      this.obj.rotation.set(tilt,yaw+rot,0,'YXZ');
      this.obj.scale.set(Math.max(0.0001,w),Math.max(0.0001,b),Math.max(0.0001,d));
      this.obj.updateMatrix();
      this.mesh.setMatrixAt(this.cursor,this.obj.matrix);
      this.mesh.setColorAt(this.cursor++,this.tint.setHex(color));
    };
    const palette = t==='petals'?spring:p.id.includes('summer')?green:autumn;
    for (let i=0;i<p.strokes;i++) {
      const q = smoothstep(0,1,n-i), left = 1-q, u = (i+0.5)/p.strokes-0.5;
      const lift = reduced ? 0 : Math.sin(q*Math.PI);
      if (loose(p)) {
        const snow = t==='snow';
        for (let j=0;j<(snow?7:17);j++) {
          const x = u*1.9+(rng()-0.5)*0.36, z = snow ? (j-3)*0.29 : rng()*2-1;
          const edge = (x<0?-1:1)*(1.18+rng()*0.34);
          const size = 0.075+rng()*0.1;
          put(lerp(x,edge,q),z+lift*0.12,0.035+rng()*(0.04+q*0.14)+lift*(snow?0.11:rng()*0.48),
            snow?0.36:size,snow?0.12+size*0.45:0.019,snow?0.32:size*0.57,
            snow?0xf5faff:palette[Math.floor(rng()*palette.length)]!,rng()*3,(rng()-0.5)*0.44+lift*2,true);
        }
      } else if (t==='sticks') {
        const yaw = rng()*2.4, dx = u*1.7, dz = rng()-0.5;
        put(dx,dz,0.08+lift*0.4,0.51*left,0.049*left,0.05*left,0x76431e,yaw,0,true);
        put(dx,dz,0.11+lift*0.4,0.28*left,0.032*left,0.033*left,0xa8703a,yaw+0.57,0,true);
        const home = p.id.startsWith('valley');
        put((home?7.25:3.5)-p.x,(home?-2: -9)-p.z+(p.id.endsWith('pine')?0.17:0),
          0.07+i*0.091,0.54*q,0.066*q,0.076*q,0x986038,0.12*rng(),0,true);
      } else if (t==='weeds' || t==='flowers' || t==='hedge') {
        const size = t==='weeds'?left:t==='flowers'?0.48+0.52*q:1;
        if (t==='hedge') put(u*1.8,0,0.33,0.49,0.42+left*rng()*0.38,0.46,0x547337,0,0,true);
        for (let j=0;j<6;j++) {
          put(u*1.85,rng()*0.45-0.22,(t==='hedge'?0.8:0.14)*size+0.21*lift,
            0.07*size,0.065*size,0.32*size*(t==='hedge'?left:1),green[j%3]!,j*1.04,0.54+rng()*0.6,true);
        }
        if (t==='flowers') put(u*1.85,0,size*0.48,size*0.13,size*0.12,size*0.13,0xff9f79,0,0,true);
      } else if (t==='gravel') {
        put(u*2.45,0,0,0.027*q,0.015*q,0.41*q,0x897962);
      } else {
        for (let j=0;j<4;j++) {
          const col = autumn[(i+j)%5]!;
          if (t==='pond') put(u*1.6,rng()*0.67-0.38,this.water-base+0.047+lift*0.36,0.17*left,0.022*left,0.1*left,col,rng()*3);
          if (t==='gutter') put(u*1.9,rng()*0.19,0.06-lift*0.52,0.17*left,0.04*left,0.09*left,col,rng()*3);
          if (t==='lantern' || t==='bell') {
            const a = u*2.55, r = t==='bell'?0.297:0.277;
            put(Math.sin(a)*r,r*Math.cos(a)-(t==='bell'?0.1:0), (t==='bell'?0:1.1)+(rng()-0.5)*0.29,
              0.094*left,0.115*left,0.04*left,0x554c37,a);
          }
          if (t==='deck'||t==='steps') {
            const hall = p.id.includes('meditation_hall');
            const upper = t==='steps' && hall && j>1;
            const dx = -u*(t==='deck'?1.55:hall?1.28:0.88);
            const dz = t==='deck' ? rng()*0.44-0.22 : (upper?-0.30:0)+rng()*0.13-0.065;
            const y = upper ? 0.22 : 0.02;
            put(dx,dz,y,0.17*left,0.035*left,0.098*left,j%2?0x80663c:0x57472e,rng()*3);
            // A short line of suds moves along the wet edge and dissolves.
            const r = lift*(0.035+0.04*rng());
            put(dx+0.065,dz,y+0.045+lift*rng()*0.12,r,r,r,0xcceeed);
          }
        }
      }
    }
  }
}

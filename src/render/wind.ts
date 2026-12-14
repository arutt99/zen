import * as THREE from 'three';

type Point = { x: number; z: number };

// One draw call for a current of light. It shows a bearing, even through foreground branches.
export class Wind {
  private positions = new THREE.BufferAttribute(new Float32Array(84 * 3), 3);
  private material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false,
    uniforms: { scale: { value: 1 }, fade: { value: 1 } },
    vertexShader: `
      uniform float scale;
      void main(){
        vec4 p = modelViewMatrix * vec4(position,1.);
        gl_Position = projectionMatrix * p;
        gl_PointSize = clamp(scale / -p.z, 5., 42.);
      }`,
    fragmentShader: `
      uniform float fade;
      void main(){
        vec2 p = abs(gl_PointCoord - .5) * 2.;
        float r = length(p);
        float star = 1. - smoothstep(.48,.76,p.x + .72*p.y + p.x*p.y*4.);
        float halo = pow(max(0.,1.-r),2.);
        gl_FragColor = vec4(mix(vec3(1.,.55,.09), vec3(1.,1.,.82),star), fade * max(star,halo*.86));
      }`,
  });
  readonly points = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', this.positions), this.material);

  constructor() {
    this.points.frustumCulled = false;
    this.points.renderOrder = 100;
    this.points.visible = false;
  }

  update(from: Point, to: Point | null, height: (x: number, z: number) => number, time: number, scale: number, calm: boolean) {
    this.points.visible = !!to;
    if (!to) return;
    const dx = to.x - from.x, dz = to.z - from.z;
    const d = Math.max(0.01, Math.hypot(dx, dz));
    const t = calm ? 0 : time;
    const n = Math.min(72, Math.floor(d * 3.6));
    const y = height(from.x, from.z), end = height(to.x, to.z);
    for (let i = 0; i < n; i++) {
      const u = ((i + t * 6) % n) / n;
      const curl = Math.sin(u * Math.PI) * Math.sin(u * 9 - t * 1.5) * 0.58;
      this.positions.setXYZ(i, from.x + dx*u - dz/d*curl,
        y + (end-y)*u + 0.85 + Math.sin(u*Math.PI)*0.75 + 0.16*Math.cos(i*17+t*2),
        from.z + dz*u + dx/d*curl);
    }
    for (let i = 0; i < 12; i++) {
      const angle = i * 2.4 + t;
      const u = ((i / 12 + t * 0.29) % 1);
      this.positions.setXYZ(n+i, to.x + Math.sin(angle)*0.42, end + 0.36 + u*1.65, to.z + Math.cos(angle)*0.42);
    }
    this.positions.needsUpdate = true;
    this.points.geometry.setDrawRange(0, n + 12);
    this.material.uniforms.scale.value = scale * 0.28;
    this.material.uniforms.fade.value = 0.82 + 0.14 * Math.sin(t * 2);
  }
}

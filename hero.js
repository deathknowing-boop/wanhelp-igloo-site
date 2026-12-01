// 开场：雾中雪原 + 砖块搭起的发光小屋（滚动驱动拼装）
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// ── 简单值噪声 / fbm（CPU 端，用于地形和贴图） ──
function hash(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, y, oct = 5) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { s += a * vnoise(x * f, y * f); f *= 2.03; a *= 0.5; } return s; }

function noiseTexture(size, fn, repeat) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d'), img = x.createImageData(size, size);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const v = Math.max(0, Math.min(255, fn(i / size, j / size) * 255)), k = (j * size + i) * 4;
    img.data[k] = img.data[k + 1] = img.data[k + 2] = v; img.data[k + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat);
  return t;
}
// 可平铺的颗粒雪纹
export const snowTex = (rep) => noiseTexture(256, (u, v) => {
  const s = 16; const f = (a, b) => vnoise(a * s, b * s) * 0.6 + vnoise(a * s * 3.1, b * s * 3.1) * 0.4;
  return 0.25 + 0.75 * f(u, v);
}, rep);

export function createHero(renderer, envTex, COL) {
  const scene = new THREE.Scene();
  const FOG = new THREE.Color('#c2cac4');
  scene.background = FOG.clone();
  scene.fog = new THREE.FogExp2(FOG, 0.02);
  scene.environment = envTex;

  const camera = new THREE.PerspectiveCamera(32, innerWidth / innerHeight, 0.1, 200);

  scene.add(new THREE.HemisphereLight(0xdfe6e1, 0x3a423d, 0.45));
  const sun = new THREE.DirectionalLight(0xffffff, 1.5);
  sun.position.set(-9, 4.5, 3); scene.add(sun);

  // 天空穹顶（上亮下暗）
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(150, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { a: { value: new THREE.Color('#e3e8e4') }, b: { value: FOG } },
    vertexShader: `varying float vy; void main(){ vy = normalize(position).y; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform vec3 a,b; varying float vy; void main(){ gl_FragColor = vec4(mix(b, a, smoothstep(0.0, 0.35, vy)), 1.); }`,
  })));

  // ── 地形：中间一块平台，四周起伏，远处山脊 ──
  const SZ = 140, SEG = 260;
  const tg = new THREE.PlaneGeometry(SZ, SZ, SEG, SEG); tg.rotateX(-Math.PI / 2);
  const P = tg.attributes.position;
  const heightAt = (x, z) => {
    const r = Math.hypot(x, z);
    const plateau = THREE.MathUtils.smoothstep(r, 3.2, 9);            // 0=平台，1=外圈
    let h = (fbm(x * 0.09, z * 0.09) - 0.4) * 4.2 * plateau;           // 起伏雪丘
    h += (fbm(x * 0.35 + 7, z * 0.35) - 0.5) * 0.55 * (0.4 + plateau);                     // 细碎
    const far = THREE.MathUtils.smoothstep(-z, 14, 60);                  // 远处山
    h += Math.pow(fbm(x * 0.03 + 3, z * 0.03), 2.2) * 26 * far;
    h += THREE.MathUtils.smoothstep(r, 3.0, 0.0) * 0.12;                // 平台微隆
    return h;
  };
  for (let i = 0; i < P.count; i++) P.setY(i, heightAt(P.getX(i), P.getZ(i)));
  tg.computeVertexNormals();
  const snowMap = snowTex(22);
  const terrain = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({
    color: 0x8a938d, roughness: 0.98, metalness: 0, bumpMap: snowMap, bumpScale: 4, envMapIntensity: 0.1,
  }));
  scene.add(terrain);

  // ── 小屋：砖块（圆角盒）拼成，墙＋山墙＋坡顶，门洞 ──
  const bricks = [];       // {pos, rot, size, delay, row}
  const BW = 0.8, BH = 0.42, BD = 0.4, ROWS = 6, HW = 2.0, HD = 1.6, base = 0.21;
  const add = (x, y, z, w, h, d, rx = 0, ry = 0, rz = 0, row = 0) => bricks.push({ pos: new THREE.Vector3(x, y, z), rot: new THREE.Euler(rx, ry, rz), size: new THREE.Vector3(w, h, d), row });
  for (let r = 0; r < ROWS; r++) {
    const y = base + r * BH, off = (r % 2) * BW * 0.5;
    // 前后墙（沿 x）
    for (let k = -3; k <= 3; k++) {
      const x = k * BW + off; if (Math.abs(x) > HW - BW * 0.25) continue;
      if (!(Math.abs(x) < 0.55 && r < 4)) add(x, y, HD, BW, BH, BD, 0, 0, 0, r);   // 前墙留门洞
      add(x, y, -HD, BW, BH, BD, 0, 0, 0, r);
    }
    // 侧墙（沿 z）
    for (let k = -2; k <= 2; k++) {
      const z = k * BW + off; if (Math.abs(z) > HD - BW * 0.35) continue;
      add(-HW, y, z, BD, BH, BW, 0, 0, 0, r); add(HW, y, z, BD, BH, BW, 0, 0, 0, r);
    }
  }
  // 门楣
  add(0, base + 4 * BH, HD, 1.3, BH, BD + 0.04, 0, 0, 0, 4);
  // 山墙（两侧三角）
  const wallTop = base + ROWS * BH - BH * 0.5, ridge = wallTop + 1.55, slope = Math.atan2(ridge - wallTop, HD + 0.35);
  for (let r = 0; r < 3; r++) {
    const y = wallTop + BH * 0.5 + r * BH, half = (HD) * (1 - (r + 0.8) / 3.6);
    for (let z = -half + BW * 0.5; z <= half - BW * 0.3; z += BW) { add(-HW, y, z, BD, BH, BW, 0, 0, 0, ROWS + r); add(HW, y, z, BD, BH, BW, 0, 0, 0, ROWS + r); }
  }
  // 坡顶：两面，每面 4 排 × 6 块
  const rl = Math.hypot(HD + 0.35, ridge - wallTop);
  for (const s of [1, -1]) for (let i = 0; i < 4; i++) for (let k = 0; k < 6; k++) {
    const t = (i + 0.5) / 4, x = -HW - 0.1 + (k + 0.5) * ((2 * HW + 0.2) / 6) + (i % 2 ? 0.12 : -0.12);
    const z = s * (HD + 0.35) * (1 - t), y = wallTop + (ridge - wallTop) * t + 0.12;
    add(x, y, z, (2 * HW + 0.2) / 6, 0.2, rl / 4, s * slope, 0, 0, ROWS + 3 + i);
  }
  const maxRow = Math.max(...bricks.map(b => b.row));
  const rnd = () => Math.random();
  bricks.forEach(b => {
    b.delay = (b.row / maxRow) * 0.75 + rnd() * 0.12;
    const out = new THREE.Vector3(b.pos.x, 0, b.pos.z).normalize();
    b.from = b.pos.clone().add(out.multiplyScalar(1.2 + rnd() * 2.2)).add(new THREE.Vector3((rnd() - 0.5) * 1.5, 2.2 + rnd() * 3.5 + b.row * 0.25, (rnd() - 0.5) * 1.5));
    b.fromRot = new THREE.Euler(rnd() * 3, rnd() * 3, rnd() * 3);
    b.phase = rnd() * 6.28;
  });

  const bGeo = new RoundedBoxGeometry(1, 1, 1, 3, 0.16);
  const bMat = new THREE.MeshStandardMaterial({ color: 0x66706a, roughness: 0.92, bumpMap: snowTex(1), bumpScale: 3, envMapIntensity: 0.12 });
  const inst = new THREE.InstancedMesh(bGeo, bMat, bricks.length);
  inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(inst);

  // 屋内发光体（从砖缝透出来）
  const glowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#eaffc8'), fog: false });
  const core = new THREE.Group();
  const cb = new THREE.Mesh(new THREE.BoxGeometry(2 * HW - 0.35, ROWS * BH - 0.05, 2 * HD - 0.35), glowMat); cb.position.y = base + ROWS * BH * 0.5 - BH * 0.5; core.add(cb);
  const roofIn = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-HD + 0.15, 0), new THREE.Vector2(HD - 0.15, 0), new THREE.Vector2(0, ridge - wallTop - 0.25)]), { depth: 2 * HW - 0.35, bevelEnabled: false }), glowMat);
  roofIn.rotation.y = Math.PI / 2; roofIn.position.set(-HW + 0.175, wallTop, 0); core.add(roofIn);
  scene.add(core);
  const inner = new THREE.PointLight(0xeaffd0, 0, 14, 1.6); inner.position.set(0, 1.2, 2.6); scene.add(inner);
  // 门口地面的光斑
  const spill = new THREE.Mesh(new THREE.CircleGeometry(2.6, 48), new THREE.MeshBasicMaterial({ color: 0xf0ffd8, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  spill.rotation.x = -Math.PI / 2; spill.position.set(0, 0.08, HD + 1.2); spill.scale.set(1, 0.7, 1); scene.add(spill);

  // ── 飘雪 ──
  const SN = 2500, sp = new Float32Array(SN * 3), ss = new Float32Array(SN);
  for (let i = 0; i < SN; i++) { sp[i * 3] = (rnd() - 0.5) * 40; sp[i * 3 + 1] = rnd() * 14; sp[i * 3 + 2] = (rnd() - 0.5) * 30; ss[i] = rnd(); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('aS', new THREE.BufferAttribute(ss, 1));
  const snow = new THREE.Points(sg, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTime: { value: 0 }, uPR: { value: renderer.getPixelRatio() } },
    vertexShader: `attribute float aS; uniform float uTime,uPR; varying float vA;
      void main(){ vec3 p = position; float t = uTime*(0.5+aS*0.6);
        p.y = mod(p.y - t, 14.) - 1.; p.x = mod(p.x + t*1.4 + sin(t+aS*20.)*0.5 + 20., 40.) - 20.;
        vec4 mv = modelViewMatrix*vec4(p,1.); gl_Position = projectionMatrix*mv;
        gl_PointSize = min((1.0+aS*2.2)*uPR*(9./-mv.z), 6.*uPR); vA = (0.5+0.5*aS)*smoothstep(2.5,6.,-mv.z); }`,
    fragmentShader: `varying float vA; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(1.), smoothstep(.5,0.,d)*vA*.85); }`,
  }));
  scene.add(snow);

  // ── 追踪点（屏幕上的数字＋连线） ──
  const trackIdx = [];
  const front = bricks.map((b, i) => [b, i]).filter(([b]) => b.pos.z > HD - 0.01 && b.row >= 1 && b.row <= 5);
  for (let k = 0; k < 4; k++) trackIdx.push(front[Math.floor((k + 0.5) / 4 * front.length)][1]);
  const trackNums = trackIdx.map(() => 20 + Math.floor(rnd() * 70));

  // ── 每帧更新 ──
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), qa = new THREE.Quaternion(), tmpP = new THREE.Vector3(), sc = new THREE.Vector3();
  const worldPos = bricks.map(() => new THREE.Vector3());
  let lastNum = 0;
  function update(dt, t, hp, mouse) {
    // 拼装进度：起始时下面几排已就位
    const P = 0.5 + THREE.MathUtils.smoothstep(hp, 0, 0.6) * 0.6;
    let placed = 0;
    bricks.forEach((b, i) => {
      const a = THREE.MathUtils.smootherstep((P * 1.45 - b.delay) / 0.42, 0, 1);
      placed += a;
      const hover = (1 - a);
      tmpP.lerpVectors(b.from, b.pos, a);
      tmpP.y += Math.sin(a * Math.PI) * 0.6 + Math.sin(t * 0.9 + b.phase) * 0.12 * hover;
      q.setFromEuler(b.rot); qa.setFromEuler(new THREE.Euler(b.fromRot.x + t * 0.15 * hover, b.fromRot.y, b.fromRot.z));
      qa.slerp(q, a);
      sc.copy(b.size).multiply(new THREE.Vector3(0.93, 0.9, 0.96));
      m4.compose(tmpP, qa, sc); inst.setMatrixAt(i, m4);
      worldPos[i].copy(tmpP);
    });
    inst.instanceMatrix.needsUpdate = true;
    const done = placed / bricks.length;
    // 发光体只跟着已砌好的高度长
    const wallDone = THREE.MathUtils.clamp((done - 0.2) / 0.55, 0.05, 1);
    cb.scale.y = wallDone; cb.position.y = base - BH * 0.5 + (ROWS * BH) * wallDone * 0.5;
    roofIn.visible = done > 0.9;
    const glow = 0.3 + done * 0.6 + THREE.MathUtils.smoothstep(hp, 0.6, 0.92) * 1.8;
    glowMat.color.set('#eaffc8').multiplyScalar(glow * (1 + Math.sin(t * 2.1) * 0.04));
    inner.intensity = glow * 3.5;
    spill.material.opacity = 0.015 + glow * 0.025;
    snow.material.uniforms.uTime.value = t;

    // 镜头：远景 → 绕近 → 推进门口
    const a1 = THREE.MathUtils.smoothstep(hp, 0, 0.7), a2 = THREE.MathUtils.smoothstep(hp, 0.72, 1);
    const ang = THREE.MathUtils.lerp(0.62, 0.38, a1) * (1 - a2) + mouse.x * 0.05;
    const dist = THREE.MathUtils.lerp(17, 13, a1) - a2 * 9.2;
    const camY = THREE.MathUtils.lerp(2.3, 1.9, a1) - a2 * 0.75 + mouse.y * 0.15;
    camera.position.set(Math.sin(ang) * dist, camY, Math.cos(ang) * dist);
    camera.lookAt(0, THREE.MathUtils.lerp(1.9, 1.6, a1) - a2 * 0.6, 0);
    camera.fov = 32 + a2 * 14; camera.updateProjectionMatrix();

    // 数字每隔一会儿跳一下
    if (t - lastNum > 0.6) { lastNum = t; trackNums.forEach((n, k) => (trackNums[k] = Math.max(10, Math.min(99, n + Math.round((rnd() - 0.5) * 6))))); }
  }
  // 屏幕坐标
  const v = new THREE.Vector3();
  function trackers() {
    return trackIdx.map((i, k) => {
      v.copy(worldPos[i]).project(camera);
      return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (-v.y * 0.5 + 0.5) * innerHeight, n: trackNums[k], vis: v.z < 1 };
    });
  }
  return { scene, camera, update, trackers };
}

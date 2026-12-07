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
  const FOG = new THREE.Color('#d3d9d5');   // 白场提亮，屋顶从远山里跳出来
  scene.background = FOG.clone();
  scene.fog = new THREE.FogExp2(FOG, 0.016);
  scene.environment = envTex;

  const camera = new THREE.PerspectiveCamera(32, innerWidth / innerHeight, 0.1, 200);

  scene.add(new THREE.HemisphereLight(0xdfe6e1, 0x3a423d, 0.32));
  const sun = new THREE.DirectionalLight(0xffffff, 2.1);
  sun.position.set(-6, 10, 9.5);   // 主光挪到相机左前上方（方位约 32°、仰角约 42°），正墙亮、右墙暗
  scene.add(sun); scene.add(sun.target);
  // 柔和投影：砖块投到雪地上、雪丘互相遮挡
  const PR_H = { value: renderer.getPixelRatio() };
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04; sun.shadow.radius = 4;
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 34 });

  // GLSL 值噪声，给天空、雾带用
  const GN = `float gh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float gn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
      return mix(mix(gh(i), gh(i+vec2(1,0)), f.x), mix(gh(i+vec2(0,1)), gh(i+vec2(1,1)), f.x), f.y); }
    float gfbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++){ s += a * gn(p); p *= 2.03; a *= .5; } return s; }
  `;
  const skyTime = { value: 0 };
  // 天空穹顶（上亮下暗，带缓慢飘动的云）
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(150, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { a: { value: new THREE.Color('#eef1ef') }, b: { value: FOG }, uTime: skyTime },
    vertexShader: `varying vec3 vd; void main(){ vd = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: GN + `uniform vec3 a,b; uniform float uTime; varying vec3 vd;
      void main(){ float vy = vd.y; vec3 c = mix(b, a, smoothstep(0.0, 0.35, vy));
        vec2 q = vd.xz / max(vy + 0.12, 0.05) * 0.6 + vec2(uTime * 0.012, 0.);
        float cl = smoothstep(0.42, 0.85, gfbm(q)) * smoothstep(0.02, 0.25, vy);
        c = mix(c, c * 0.9 + 0.08, cl * 0.6);
        gl_FragColor = vec4(c, 1.); }`,
  })));

  // ── 地形：中间一块平台，四周起伏，远处山脊 ──
  const SZ = 170, SEG = 240;
  const tg = new THREE.PlaneGeometry(SZ, SZ, SEG, SEG); tg.rotateX(-Math.PI / 2);
  const P = tg.attributes.position;
  const heightAt = (x, z) => {
    const r = Math.hypot(x, z);
    const plateau = THREE.MathUtils.smoothstep(r, 3.2, 9);            // 0=平台，1=外圈
    const ridge = (u, v) => 1 - Math.abs(fbm(u, v, 4) * 2 - 1);       // 山脊状噪声
    let h = -THREE.MathUtils.smoothstep(r, 3.4, 16) * 2.6;              // 小屋坐在一个土丘上，四周往下落
    h += (fbm(x * 0.09, z * 0.09) - 0.42) * 4.6 * plateau;             // 起伏雪丘
    h += (Math.pow(ridge(x * 0.16 + 5, z * 0.16), 3) - 0.3) * 1.6 * plateau;   // 风蚀出的棱
    h += (fbm(x * 0.45 + 7, z * 0.45) - 0.5) * 0.6 * (0.35 + plateau);           // 细碎
    const far = THREE.MathUtils.smoothstep(Math.hypot(x, z * 1.2), 18, 62);       // 外圈远山
    // 屋脊正后方（镜头视线延长线，约 -x,-z 方向 0.5rad）压低远山，让小屋轮廓干净；高峰留在两侧
    let da = Math.atan2(-x, -z) - 0.5; da = Math.atan2(Math.sin(da), Math.cos(da));
    const behind = 1 - 0.6 * Math.exp(-da * da / 0.09);
    h += (Math.pow(fbm(x * 0.028 + 3, z * 0.028), 2.0) * 30 + Math.pow(ridge(x * 0.05, z * 0.05 + 2), 4) * 9) * far * behind;
    h += THREE.MathUtils.smoothstep(r, 3.0, 0.0) * 0.12;                // 平台微隆
    return h;
  };
  for (let i = 0; i < P.count; i++) P.setY(i, heightAt(P.getX(i), P.getZ(i)));
  tg.computeVertexNormals();
  // 按坡度上色：陡坡露出深色岩石，平处是积雪，形成 igloo 那种山体层次
  const N = tg.attributes.normal, vc = new Float32Array(P.count * 3);
  const rock = new THREE.Color(0x48514c), snowC = new THREE.Color(0xaab2ad), cc = new THREE.Color();
  for (let i = 0; i < P.count; i++) {
    const ny = N.getY(i), y = P.getY(i);
    const k = THREE.MathUtils.smoothstep(ny, 0.62, 0.86) * (0.85 + 0.15 * fbm(P.getX(i) * 0.6, P.getZ(i) * 0.6, 3)) + THREE.MathUtils.smoothstep(y, 14, 24) * 0.25;
    cc.copy(rock).lerp(snowC, Math.min(1, k)); vc.set([cc.r, cc.g, cc.b], i * 3);
  }
  tg.setAttribute('color', new THREE.BufferAttribute(vc, 3));
  const snowMap = snowTex(22);
  const terrain = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({
    color: 0xffffff, vertexColors: true, roughness: 0.96, metalness: 0, bumpMap: snowMap, bumpScale: 5, envMapIntensity: 0.12,
  }));
  terrain.receiveShadow = true;
  const houseAO = { value: 0 };   // 墙脚接触压暗：随落砖进度出现
  terrain.material.onBeforeCompile = sh => {
    sh.uniforms.uAO = houseAO;
    sh.vertexShader = 'varying vec2 vXZ;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvXZ = (modelMatrix * vec4(transformed, 1.)).xz;');
    sh.fragmentShader = 'uniform float uAO; varying vec2 vXZ;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n{ vec2 q = abs(vXZ) - vec2(2.15, 1.75); float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.); diffuseColor.rgb *= 1. - uAO * 0.32 * (1. - smoothstep(-0.1, 0.45, d)); }');
  };
  scene.add(terrain);

  // ── 远处一层层飘动的雾带（面朝镜头的大片，噪声滚动） ──
  const fogTime = { value: 0 };
  const banks = [[-20, 0.4, 80, 6, 0.4, 0.9], [-32, 2.2, 120, 10, 0.5, -0.6], [-48, 4.5, 160, 16, 0.6, 0.45]].map(([z, y, w, h, op, sp], i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false,
      uniforms: { uTime: fogTime, uCol: { value: FOG.clone().lerp(new THREE.Color('#ffffff'), 0.25) }, uOp: { value: op }, uSp: { value: sp }, uSeed: { value: i * 7.3 } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: GN + `uniform float uTime, uOp, uSp, uSeed; uniform vec3 uCol; varying vec2 vUv;
        void main(){ vec2 q = vec2(vUv.x * 5., vUv.y * 1.3) + vec2(uTime * 0.035 * uSp + uSeed, -uTime * 0.01);
          float n = gfbm(q + gfbm(q * 1.7 + uTime * 0.02) * 0.8);
          float a = smoothstep(0.35, 0.75, n) * smoothstep(0., 0.35, vUv.y) * smoothstep(1., 0.55, vUv.y) * smoothstep(0., 0.12, vUv.x) * smoothstep(1., 0.88, vUv.x);
          gl_FragColor = vec4(uCol, a * uOp); }`,
    }));
    m.position.set(0, y, z); m.renderOrder = 2; scene.add(m); return m;
  });

  // ── 贴地吹雪：低空快速横飘的细雪 ──
  // 每粒雪沿 x 吹过一段 SPAN，起点和终点的地面高度预先算好，着色器里插值
  const DN = 1800, SPAN = 7, dp = new Float32Array(DN * 3), ds = new Float32Array(DN), dh = new Float32Array(DN * 2);
  for (let i = 0; i < DN; i++) {
    const x = (Math.random() - 0.5) * 44, z = (Math.random() - 0.5) * 30 - 1;
    dp[i * 3] = x; dp[i * 3 + 1] = Math.random(); dp[i * 3 + 2] = z; ds[i] = Math.random();
    dh[i * 2] = heightAt(x, z); dh[i * 2 + 1] = heightAt(x + SPAN, z);
  }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); dg.setAttribute('aS', new THREE.BufferAttribute(ds, 1)); dg.setAttribute('aH', new THREE.BufferAttribute(dh, 2));
  const drift = new THREE.Points(dg, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTime: fogTime, uPR: PR_H },
    vertexShader: `attribute float aS; attribute vec2 aH; uniform float uTime,uPR; varying float vA;
      void main(){ vec3 p = position; float f = fract(uTime * (0.25 + aS * 0.3) + aS * 17.);
        p.x += f * ${SPAN}.;
        float gust = 0.5 + 0.5 * sin(uTime * 0.7 + p.x * 0.15 + aS * 3.);
        p.y = mix(aH.x, aH.y, f) + 0.06 + p.y * (0.2 + gust * 0.8) + sin(f * 9. + aS * 30.) * 0.07;
        vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv;
        gl_PointSize = min((0.8 + aS * 1.6) * uPR * (9. / -mv.z), 4. * uPR);
        vA = (0.3 + 0.5 * aS) * gust * sin(f * 3.14159) * smoothstep(2., 5., -mv.z); }`,
    fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(1.), smoothstep(.5, 0., d) * vA); }`,
  }));
  scene.add(drift);

  // ── 小屋：砖块（圆角盒）拼成，墙＋山墙＋坡顶，门洞 ──
  const bricks = [];       // {pos, rot, size, delay, row}
  const BW = 0.8, BH = 0.42, BD = 0.4, ROWS = 6, HW = 2.0, HD = 1.6, base = 0.21, DW = 0.6, LW = 0.85;   // DW 门洞半宽，LW 门楣半宽
  const add = (x, y, z, w, h, d, rx = 0, ry = 0, rz = 0, row = 0) => bricks.push({ pos: new THREE.Vector3(x, y, z), rot: new THREE.Euler(rx, ry, rz), size: new THREE.Vector3(w, h, d), row });
  for (let r = 0; r < ROWS; r++) {
    const y = base + r * BH, off = (r % 2) * BW * 0.5;
    // 前后墙（沿 x）
    for (let k = -3; k <= 3; k++) {
      const x = k * BW + off; if (Math.abs(x) > HW - BW * 0.25) continue;
      add(x, y, -HD, BW, BH, BD, 0, 0, 0, r);
      // 前墙：门洞两侧按门框切成半砖，门洞边缘每排都对齐
      const cut = r < 4 ? DW : r === 4 ? LW : 0;
      let a = x - BW / 2, b = x + BW / 2;
      const segs = cut ? [[a, Math.min(b, -cut)], [Math.max(a, cut), b]] : [[a, b]];
      for (const [s0, s1] of segs) if (s1 - s0 > 0.14) add((s0 + s1) / 2, y, HD, s1 - s0, BH, BD, 0, 0, 0, r);
    }
    // 侧墙（沿 z）
    for (let k = -2; k <= 2; k++) {
      const z = k * BW + off; if (Math.abs(z) > HD - BW * 0.35) continue;
      add(-HW, y, z, BD, BH, BW, 0, 0, 0, r); add(HW, y, z, BD, BH, BW, 0, 0, 0, r);
    }
  }
  // 门楣
  add(0, base + 4 * BH, HD + 0.02, 2 * LW, BH, BD + 0.06, 0, 0, 0, 4);
  // 山墙（两侧三角）
  const wallTop = base + ROWS * BH - BH * 0.5, ridge = wallTop + 1.55, slope = Math.atan2(ridge - wallTop, HD + 0.35);
  for (let r = 0; r < 3; r++) {
    const y = wallTop + BH * 0.5 + r * BH, half = (HD) * (1 - (r + 0.8) / 3.6);
    for (let z = -half + BW * 0.5; z <= half - BW * 0.3; z += BW) { add(-HW, y, z, BD, BH, BW, 0, 0, 0, ROWS + r); add(HW, y, z, BD, BH, BW, 0, 0, 0, ROWS + r); }
  }
  // 坡顶：两面，每面 4 排 × 6 块
  const rl = Math.hypot(HD + 0.35, ridge - wallTop);
  for (const s of [1, -1]) for (let i = 0; i < 4; i++) for (let k = 0; k < 6; k++) {
    const W = (2 * HW + 0.64) / 6, t = (i + 0.5) / 4, L = k ? -HW - 0.32 + k * W + (i % 2 ? 0.12 : -0.12) : -HW - 0.32, R = k < 5 ? -HW - 0.32 + (k + 1) * W + (i % 2 ? 0.12 : -0.12) : HW + 0.32, x = (L + R) / 2;   // 错缝只在中间，两端瓦头收齐成一条斜线
    const z = s * (HD + 0.35) * (1 - t), y = wallTop + (ridge - wallTop) * t + 0.12;
    add(x, y + 0.035 * i, z, R - L, 0.12, rl / 4 + 0.12, s * (slope - 0.07), 0, 0, ROWS + 3 + i);   // 每排比坡面缓约 4°，下沿翘出、上沿压进上一排底下，读出逐排搭接
  }
  for (let k = 0; k < 6; k++) { const W = (2 * HW + 0.64) / 6; add(-HW - 0.32 + (k + 0.5) * W, ridge + 0.2, 0, W + 0.02, 0.19, 0.19, Math.PI / 4, 0, 0, ROWS + 7); }
  for (const sx of [-1, 1]) for (const s of [1, -1]) add(sx * (HW + 0.34), (wallTop + ridge) / 2 + 0.14, s * (HD + 0.35) / 2, 0.07, 0.17, rl + 0.12, s * slope, 0, 0, ROWS + 7);   // 山墙封檐板：压住瓦片侧切口和阶梯砖的锯齿缝   // 盖脊瓦：一排倒 V，包住两坡交缝
  const maxRow = Math.max(...bricks.map(b => b.row));
  const rnd = () => Math.random();
  bricks.forEach(b => {
    b.delay = (b.row / maxRow) * 0.75 + rnd() * 0.12;
    const out = new THREE.Vector3(b.pos.x, 0, b.pos.z).normalize();
    b.from = b.pos.clone().add(out.multiplyScalar(1.2 + rnd() * 2.2)).add(new THREE.Vector3((rnd() - 0.5) * 1.5, 2.2 + rnd() * 3.5 + b.row * 0.25, (rnd() - 0.5) * 1.5));
    b.fromRot = new THREE.Euler(rnd() * 3, rnd() * 3, rnd() * 3);
    b.phase = rnd() * 6.28;
  });

  const bGeo = new RoundedBoxGeometry(1, 1, 1, 3, 0.055);   // 倒角再收约三分之一：亮边只剩细线，整面墙先读成墙
  const bMat = new THREE.MeshStandardMaterial({ color: 0x5f6a63, roughness: 0.92, bumpMap: snowTex(1), bumpScale: 0.6, envMapIntensity: 0.12 });
  // 砖块边缘一圈克制的冷白 Fresnel，把小屋轮廓从远山里切出来
  bMat.onBeforeCompile = sh => {
    sh.vertexShader = 'varying float vWY; varying float vLY;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 wp = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nwp = instanceMatrix * wp;\n#endif\nvWY = (modelMatrix * wp).y; vLY = position.y; }');
    sh.fragmentShader = 'varying float vWY; varying float vLY;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(0.82, 1., smoothstep(-0.5, -0.4, vLY)) * mix(1., 0.95, smoothstep(0.42, 0.5, vLY));\ndiffuseColor.rgb *= 1. - 0.24 * smoothstep(1.95, 2.5, vWY) * (1. - smoothstep(2.55, 2.75, vWY));')   // 檐下两层砖压暗，读出挑檐
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.rgb += vec3(0.82, 0.88, 0.9) * pow(1. - max(dot(normal, normalize(vViewPosition)), 0.), 3.) * 0.14;'); };
  const inst = new THREE.InstancedMesh(bGeo, bMat, bricks.length);
  inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  inst.castShadow = true; inst.receiveShadow = true;
  // 每块砖 ±5% 明度、轻微冷暖差，不再是一模一样的灰块
  { const c = new THREE.Color(); bricks.forEach((b, i) => { const v = 0.93 + rnd() * 0.12, w = (rnd() - 0.5) * 0.04; if (b.size.y < 0.2) { const u = (0.56 + rnd() * 0.07) * (b.size.x < 0.1 ? 0.8 : 1); inst.setColorAt(i, c.setRGB(u * 0.94, u * 0.98, u * 1.06)); } else inst.setColorAt(i, c.setRGB(v * (1 + w), v, v * (1 - w))); }); inst.instanceColor.needsUpdate = true; }   // 瓦片偏深冷石板色，和墙砖分开
  scene.add(inst);

  // 屋内发光体（从砖缝透出来）
  const glowTex = (() => {   // 屋内光：底部最亮、往上渐暗，带一点不均匀，看起来像光而不是一块色板
    const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 256, 0, 0); g.addColorStop(0, '#ffffff'); g.addColorStop(0.4, '#cfe0b6'); g.addColorStop(0.8, '#6f8a66'); g.addColorStop(1, '#3e5238');   // 檐下压暗，不再整条亮绿缝
    x.fillStyle = g; x.fillRect(0, 0, 64, 256);
    const hz = x.createLinearGradient(0, 0, 64, 0); hz.addColorStop(0, 'rgba(18,34,20,0.5)'); hz.addColorStop(0.3, 'rgba(18,34,20,0)'); hz.addColorStop(0.7, 'rgba(18,34,20,0)'); hz.addColorStop(1, 'rgba(18,34,20,0.5)');
    x.fillStyle = hz; x.fillRect(0, 0, 64, 256);   // 两侧内角压暗，门洞中央最亮，读出纵深
    for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(255,255,255,${Math.random() * 0.06})`; x.fillRect(Math.random() * 64, Math.random() * 256, 6, 18); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const glowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#eaffc8'), map: glowTex, fog: false });
  const core = new THREE.Group();
  const cb = new THREE.Mesh(new THREE.BoxGeometry(2 * HW - 0.35, ROWS * BH - 0.05, 2 * HD - 1.1), glowMat); cb.position.y = base + ROWS * BH * 0.5 - BH * 0.5; core.add(cb);
  const roofIn = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-HD + 0.15, 0), new THREE.Vector2(HD - 0.15, 0), new THREE.Vector2(0, ridge - wallTop - 0.25)]), { depth: 2 * HW - 0.35, bevelEnabled: false }), glowMat);
  roofIn.rotation.y = Math.PI / 2; roofIn.position.set(-HW + 0.175, wallTop, 0); core.add(roofIn);
  scene.add(core);
  { const jm = new THREE.MeshStandardMaterial({ color: 0x56615a, roughness: 0.9, envMapIntensity: 0.12 }), dz = 0.5, dh = 4 * BH;
    for (const sx of [-1, 1]) { const j = new THREE.Mesh(new THREE.BoxGeometry(0.06, dh, dz), jm); j.position.set(sx * (DW + 0.03), base - BH / 2 + dh / 2, HD - 0.2 - dz / 2 + 0.05); j.receiveShadow = true; core.add(j); }
    const so = new THREE.Mesh(new THREE.BoxGeometry(2 * DW + 0.12, 0.06, dz), jm); so.position.set(0, base - BH / 2 + dh - 0.03, HD - 0.2 - dz / 2 + 0.05); so.receiveShadow = true; core.add(so); }
  // 灰浆内衬：砖缝里透出深灰浆而不是空洞；门洞处挖空，只让门口透光
  const mortar = new THREE.Group();
  { const mm = new THREE.MeshStandardMaterial({ color: 0x48514c, roughness: 0.96, bumpMap: bMat.bumpMap, bumpScale: 0.7, envMapIntensity: 0.1, side: THREE.DoubleSide }), H = ROWS * BH, y0 = base - BH / 2, HE = H + 0.4;   // 灰浆抬到中冷灰，带砂浆颗粒，不再像黑背板；前后墙往上补到瓦下，封住檐下暗带
    const front = new THREE.Shape([new THREE.Vector2(-HW, 0), new THREE.Vector2(HW, 0), new THREE.Vector2(HW, HE), new THREE.Vector2(-HW, HE)]);
    front.holes.push(new THREE.Path([new THREE.Vector2(-DW, 0), new THREE.Vector2(-DW, 4 * BH), new THREE.Vector2(DW, 4 * BH), new THREE.Vector2(DW, 0)].reverse()));
    const f = new THREE.Mesh(new THREE.ShapeGeometry(front), mm); f.position.set(0, y0, HD - 0.04); mortar.add(f);
    const b = new THREE.Mesh(new THREE.PlaneGeometry(2 * HW, HE), mm); b.position.set(0, y0 + HE / 2, -HD + 0.04); mortar.add(b);
    for (const sx of [-1, 1]) { const s = new THREE.Mesh(new THREE.PlaneGeometry(2 * HD, H), mm); s.rotation.y = Math.PI / 2; s.position.set(sx * (HW - 0.04), y0 + H / 2, 0); mortar.add(s); }
    const th = new THREE.Mesh(new THREE.BoxGeometry(2 * DW + 0.16, 0.07, BD + 0.12), new THREE.MeshStandardMaterial({ color: 0x3a423e, roughness: 0.9, envMapIntensity: 0.12 }));   // 门槛石
    th.position.set(0, y0 + 0.035, HD + 0.02); mortar.add(th);
  }
  mortar.visible = false; scene.add(mortar);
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
    uniforms: { uTime: { value: 0 }, uPR: PR_H },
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
  // 锚点放在右侧山墙上（镜头看得到的那面），标签排成一列放到小屋右侧留白处
  for (const row of [4, 3, 2, 1]) {
    const c = bricks.map((b, i) => [b, i]).filter(([b]) => b.pos.x > HW - 0.01 && b.row === row && b.size.y === BH).sort((p, q) => Math.abs(p[0].pos.z) - Math.abs(q[0].pos.z));
    trackIdx.push(c[0][1]);
  }
  const OUTLINE = [[HW + 0.2, base - BH / 2, HD + 0.2], [HW + 0.2, base - BH / 2, -HD - 0.2], [HW + 0.3, wallTop + 0.3, HD + 0.35], [HW + 0.3, wallTop + 0.3, -HD - 0.35], [-HW - 0.3, wallTop + 0.3, HD + 0.35], [HW + 0.3, ridge, 0]].map(a => new THREE.Vector3(...a));
  // 标签有实际含义：拼装进度、已砌砖数、香港经纬度
  let doneNow = 0, placedNow = 0;

  // ── 每帧更新 ──
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), qa = new THREE.Quaternion(), tmpP = new THREE.Vector3(), sc = new THREE.Vector3();
  const worldPos = bricks.map(() => new THREE.Vector3()), eTmp = new THREE.Euler(), SQ = new THREE.Vector3(0.91, 0.87, 0.96);
  const GLOW_BASE = new THREE.Color('#eaffc8');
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
      q.setFromEuler(b.rot); qa.setFromEuler(eTmp.set(b.fromRot.x + t * 0.15 * hover, b.fromRot.y, b.fromRot.z));
      qa.slerp(q, a);
      sc.copy(b.size).multiply(SQ);
      m4.compose(tmpP, qa, sc); inst.setMatrixAt(i, m4);
      worldPos[i].copy(tmpP);
    });
    inst.instanceMatrix.needsUpdate = true;
    const done = placed / bricks.length; doneNow = done; placedNow = Math.round(placed);
    // 发光体只跟着已砌好的高度长
    const wallDone = THREE.MathUtils.clamp((done - 0.2) / 0.55, 0.05, 1);
    cb.scale.y = wallDone; cb.position.y = base - BH * 0.5 + (ROWS * BH) * wallDone * 0.5;
    roofIn.visible = done > 0.9; mortar.visible = done > 0.9; houseAO.value = THREE.MathUtils.smoothstep(done, 0.05, 0.4);
    const glow = 0.12 + done * 0.22 + THREE.MathUtils.smoothstep(hp, 0.6, 0.92) * 2.0;   // 平时克制，推门时才亮
    glowMat.color.copy(GLOW_BASE).multiplyScalar(glow * (1 + Math.sin(t * 2.1) * 0.04));
    inner.intensity = glow * 3.5;
    spill.material.opacity = 0.015 + glow * 0.025;
    snow.material.uniforms.uTime.value = t; skyTime.value = t; fogTime.value = t;

    // 镜头：远景 → 绕近 → 推进门口
    const a1 = THREE.MathUtils.smoothstep(hp, 0, 0.7), a2 = THREE.MathUtils.smoothstep(hp, 0.72, 1);
    const ang = THREE.MathUtils.lerp(0.62, 0.38, a1) * (1 - a2) + mouse.x * 0.05;
    const dist = THREE.MathUtils.lerp(17, 13, a1) - a2 * 9.2;
    const camY = THREE.MathUtils.lerp(2.3, 1.9, a1) - a2 * 0.75 + mouse.y * 0.15;
    camera.position.set(Math.sin(ang) * dist, camY, Math.cos(ang) * dist);
    camera.lookAt(0, THREE.MathUtils.lerp(1.9, 1.6, a1) - a2 * 0.6, 0);
    camera.fov = baseFov() + a2 * 14; camera.updateProjectionMatrix();

  }
  // 竖屏：保证横向视野不小于 1.25 宽屏时的范围，房子不被裁掉
  function baseFov() { const a = innerWidth / innerHeight; if (a >= 1.25) return 32; return Math.min(64, 2 * Math.atan(Math.tan(16 * Math.PI / 180) * 1.25 / a) * 180 / Math.PI); }
  // 屏幕坐标
  const v = new THREE.Vector3();
  const STEPS = ['01 发需求', '02 收报价', '03 师傅上门', '04 完工'], STEP_AT = [0.25, 0.5, 0.75, 0.97];
  function trackers() {
    // Wanhelp 一单的四步，跟着砌墙进度逐个打勾
    const lab = STEPS.map((n, k) => (doneNow >= STEP_AT[k] ? '✓ ' : '· ') + n);
    let mx = -1e9, y0 = 1e9, y1 = -1e9;
    OUTLINE.forEach(o => { v.copy(o).project(camera); const sx = (v.x * 0.5 + 0.5) * innerWidth, sy = (-v.y * 0.5 + 0.5) * innerHeight; mx = Math.max(mx, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy); });
    const narrow = innerWidth < 600;   // 竖屏手机：房子右边没位置，四步排到房子下面
    const lx = narrow ? innerWidth / 2 - 56 : Math.min(mx + 44, innerWidth - 130), gap = narrow ? 26 : Math.max(24, Math.min(30, (y1 - y0) * 0.14)), top = narrow ? y1 + 34 : y0 + (y1 - y0) * 0.3;
    return trackIdx.map((i, k) => {
      v.copy(worldPos[i]).project(camera);
      const ok = Number.isFinite(lx + top + v.x + v.y);   // 窗口尺寸为 0（面板隐藏）时投影是 NaN，直接隐藏
      return ok ? { ax: (v.x * 0.5 + 0.5) * innerWidth, ay: (-v.y * 0.5 + 0.5) * innerHeight, x: lx, y: top + k * gap, n: lab[k], vis: v.z < 1, on: doneNow >= STEP_AT[k] } : { ax: 0, ay: 0, x: 0, y: 0, n: lab[k], vis: false };
    });
  }
  return { scene, camera, update, trackers, setPR: pr => (PR_H.value = pr) };
}

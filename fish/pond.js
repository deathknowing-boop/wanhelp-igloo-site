// Wanhelp 鱼塘 · 3D 场景：浅塘、水面涟漪、会打工的大肥鱼
// 默认：Tripo 3D 模型（assets/dafeiyu-v2.glb：在打勾版 dafeiyu.glb 上收短长发、放大尾巴和耳鳍；?m=v1 用原版；Mixamo 骨架 + 13 段动作）；?fish=sprite 退回立绘精灵；?fish=whale 为原创胖鲸鱼
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';

const R = 11;          // 鱼塘半径
const SURF = 3.0;      // 水面高度
const rand = (a, b) => a + Math.random() * (b - a);
// 手机流畅档：触屏 / 窄屏自动开（?lite=1 强开，?lite=0 关）。像素比封顶 1.5、阴影图 1024 且每 3 帧更新一次、
// 只有大肥鱼投影（水草、石头、萤火虫这些小东西不投）、不保留绘图缓冲；网页上的毛玻璃也关掉（style.css 的 body.lite）
// 手机独立版 m.html（window.FISH_M）：在流畅档之上再关实时阴影（鱼脚下本来就有圆形影子）、用减面模型（*-m.glb，面数 40%、贴图 1K）
export const MOBILE = !!window.FISH_M;
const _LQ = new URLSearchParams(location.search).get('lite');
export const LITE = MOBILE || (_LQ !== null ? _LQ !== '0' : (matchMedia('(pointer:coarse)').matches || Math.min(screen.width, screen.height) < 600));

export function createPond(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: !LITE, powerPreference: 'high-performance' });
  const DPR_MAX = Math.min(devicePixelRatio, LITE ? 1.5 : 2);
  renderer.setPixelRatio(DPR_MAX);
  if (LITE) { document.body.classList.add('lite'); renderer.shadowMap.autoUpdate = false; }
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.shadowMap.enabled = !MOBILE;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const BG = new THREE.Color('#eef3ee');
  scene.background = BG;
  scene.fog = new THREE.Fog(BG, 34, 70);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.32;

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 200);
  const camBase = new THREE.Vector3(0, 17, 17);
  const look = new THREE.Vector3(0, 0.8, 0), lookGoal = new THREE.Vector3(0, 0.8, 0);
  let lookOffsetX = 0;

  // 光
  const hemi = new THREE.HemisphereLight('#ffffff', '#9fb5a8', 0.55); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fffaf0', 1.7);
  sun.position.set(-8, 20, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(LITE ? 1024 : 2048, LITE ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 50 });
  sun.shadow.bias = -0.0005; sun.shadow.radius = 4;
  scene.add(sun);

  // ── 昼夜：按香港时间换天色、光、水色；夜里萤火虫出来、蜻蜓回去睡 ──
  const nightU = { value: 0 };
  const SKY = [ // [时, 背景, 天光强度, 太阳色, 太阳强度, 曝光, 夜]
    [0, '#1c2b38', 0.32, '#a9bcff', 0.45, 0.9, 1], [5, '#1c2b38', 0.32, '#a9bcff', 0.45, 0.9, 1],
    [6.5, '#f1e2d6', 0.45, '#ffcfa3', 1.1, 0.9, 0.25], [8.5, '#eef3ee', 0.55, '#fffaf0', 1.7, 0.92, 0],
    [16.5, '#eef3ee', 0.55, '#fffaf0', 1.7, 0.92, 0], [18, '#f3d9c3', 0.47, '#ffb685', 1.15, 0.92, 0.25],
    [19.5, '#4f5b78', 0.45, '#c3b8ff', 0.7, 0.9, 0.75], [21, '#1c2b38', 0.32, '#a9bcff', 0.45, 0.9, 1], [24, '#1c2b38', 0.32, '#a9bcff', 0.45, 0.9, 1]];
  const _c1 = new THREE.Color(), _c2 = new THREE.Color();
  let hour = 12;
  // ── 下雨：水面随机起小涟漪，天色、阳光跟着暗一点；雨丝是网页上的 CSS 层（.rainfx），俯视镜头下 3D 雨丝看不清 ──
  const bgBase = BG.clone(), RAIN_GREY = new THREE.Color('#7d8b90'); let expBase = 0.92, sunBase = 1.7, hemiBase = 0.55, envBase = 0.32, rain = 0, rainGoal = 0, rainRip = 0;
  function applyRainLight() { sun.intensity = sunBase * (1 - 0.5 * rain); hemi.intensity = hemiBase * (1 - 0.15 * rain); BG.copy(bgBase).lerp(RAIN_GREY, rain * (0.45 - 0.3 * nightU.value)); scene.environmentIntensity = envBase * (1 - 0.35 * rain);
    renderer.toneMappingExposure = expBase * (1 - 0.12 * rain); }
  function rainStep(dt) {
    const was = rain; rain += (rainGoal - rain) * Math.min(1, dt * 0.4); if (Math.abs(rain - rainGoal) < 0.002) rain = rainGoal;
    if (rain === 0) { if (was) applyRainLight(); return; } applyRainLight();
    rainRip += dt * 5 * rain; while (rainRip > 1) { rainRip--; const a = rand(0, 6.28), r = Math.sqrt(Math.random()) * R * 0.92; addRipple(Math.cos(a) * r, Math.sin(a) * r, 0.25); }
  }
  function setHour(h) {
    hour = ((h % 24) + 24) % 24; let i = 0; while (SKY[i + 1][0] <= hour && i < SKY.length - 2) i++;
    const a = SKY[i], b = SKY[i + 1], k = (hour - a[0]) / (b[0] - a[0] || 1), L = (x, y) => x + (y - x) * k;
    BG.copy(_c1.set(a[1])).lerp(_c2.set(b[1]), k); bgBase.copy(BG);
    hemi.intensity = L(a[2], b[2]); hemi.groundColor.set('#9fb5a8').lerp(_c1.set('#2b3a44'), L(a[6], b[6]));
    sun.color.copy(_c1.set(a[3])).lerp(_c2.set(b[3]), k); sun.intensity = L(a[4], b[4]); sunBase = sun.intensity; hemiBase = hemi.intensity; applyRainLight();
    renderer.toneMappingExposure = expBase = L(a[5], b[5]); nightU.value = L(a[6], b[6]);
    envBase = 0.32 * (1 - 0.5 * nightU.value); scene.environmentIntensity = envBase;
    const nk = nightU.value;   // 地面、塘边石板夜里一起暗下来，不然一圈白边很亮
    ground.material.color.set('#f1f5f0').lerp(_c1.set('#33434d'), nk); floor.material.color.set('#ffffff').lerp(_c1.set('#5d7480'), nk); rimMat.color.set('#eaf0e7').lerp(_c1.set('#56656b'), nk);
    for (const m of rockMats) { m.userData.c0 ??= m.color.clone(); m.color.copy(m.userData.c0).lerp(_c1.set('#4a5a5e'), nk * 0.8); }
  }

  // ───────── 池塘 ─────────
  // 塘底：深一点的碗（鱼站着也整条泡在水里），沙地纹理 + 由深到浅的颜色
  const FD = 2.1;
  const floorY = (x, z) => { const r = Math.min(Math.hypot(x, z) / R, 1); return -FD * (1 - r * r) * (1 - 0.25 * r) + 0.07 * Math.sin(x * 1.3) * Math.cos(z * 1.1); };
  const noiseTex = (size, fn) => { const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); fn(g, size);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const sandTex = noiseTex(512, (g, n) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 9000; i++) { const v = 200 + Math.random() * 55 | 0; g.fillStyle = `rgba(${v - 18},${v},${v - 10},${rand(0.15, 0.5)})`;
      g.beginPath(); g.arc(Math.random() * n, Math.random() * n, rand(0.6, 2.2), 0, 7); g.fill(); }
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(150,175,160,${rand(0.05, 0.12)})`; g.beginPath();
      g.ellipse(Math.random() * n, Math.random() * n, rand(10, 40), rand(4, 14), rand(0, 3), 0, 7); g.fill(); } });
  sandTex.repeat.set(5, 5);
  const floorGeo = new THREE.CircleGeometry(R, 128, 0, Math.PI * 2);
  floorGeo.rotateX(-Math.PI / 2);
  { const p = floorGeo.attributes.position, c = [];
    const deep = new THREE.Color('#79ad9c'), mid = new THREE.Color('#a9cdb8'), edge = new THREE.Color('#e1ebe1');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z) / R;
      p.setY(i, floorY(x, z));
      const col = r < 0.6 ? deep.clone().lerp(mid, r / 0.6) : mid.clone().lerp(edge, Math.pow((r - 0.6) / 0.4, 1.3)); c.push(col.r, col.g, col.b);
    }
    floorGeo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    floorGeo.computeVertexNormals(); }
  const floor = new THREE.Mesh(floorGeo, new THREE.MeshStandardMaterial({ vertexColors: true, map: sandTex, roughness: 0.95 }));
  floor.receiveShadow = true; scene.add(floor);

  // 外圈地面（白色，接到背景）
  const ground = new THREE.Mesh(new THREE.RingGeometry(R + 0.5, 70, 128), new THREE.MeshStandardMaterial({ color: '#f1f5f0', roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = SURF + 0.35; ground.receiveShadow = true; scene.add(ground);

  // 塘边：圆角石板压边（车床截面）+ 内壁由浅到深
  const rimMat = new THREE.MeshPhysicalMaterial({ color: '#eaf0e7', roughness: 0.62, sheen: 0.35, sheenColor: '#ffffff' });
  { const pts = [], w = 1.15, h = 0.42;
    for (let i = 0; i <= 16; i++) { const a = Math.PI * (i / 16); pts.push(new THREE.Vector2(R + 0.05 + w / 2 - Math.cos(a) * w / 2, SURF + 0.05 + Math.sin(a) * h)); }
    const rim = new THREE.Mesh(new THREE.LatheGeometry(pts, 180), rimMat); rim.castShadow = rim.receiveShadow = true; scene.add(rim); }
  { const g = new THREE.CylinderGeometry(R + 0.12, R + 0.02, SURF + 0.3, 160, 6, true), p = g.attributes.position, c = [];
    const top = new THREE.Color('#dbe8df'), bot = new THREE.Color('#8fbba8');
    for (let i = 0; i < p.count; i++) { const k = p.getY(i) / (SURF + 0.3) + 0.5; const col = bot.clone().lerp(top, k); c.push(col.r, col.g, col.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    const wall = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.BackSide }));
    wall.position.y = (SURF + 0.3) / 2 - 0.15; wall.receiveShadow = true; scene.add(wall); }

  // 石头：噪声扭过的二十面体，几种灰绿；塘边一圈半浸在水里的大石，塘底散一些卵石
  const rockGeos = [0, 1, 2].map(seed => { const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i);
      const n = 1 + 0.16 * Math.sin(v.x * 2.3 + seed * 1.7) * Math.cos(v.y * 2.9 + seed) + 0.09 * Math.sin(v.z * 4.1 + v.x * 1.3 + seed * 3) + 0.05 * Math.sin(v.y * 7 + seed);
      v.multiplyScalar(n); v.y *= 0.62; p.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals(); return g; });
  const rockMats = ['#dfe6dc', '#cfdacd', '#bccbbd', '#e8ece4'].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 }));
  const addRock = (x, y, z, s, sq = 1) => { const m = new THREE.Mesh(rockGeos[Math.random() * 3 | 0], rockMats[Math.random() * 4 | 0]);
    m.scale.set(s * rand(1, 1.5), s * sq * rand(0.8, 1.1), s * rand(0.9, 1.3)); m.position.set(x, y, z); m.rotation.set(rand(-0.15, 0.15), rand(0, 6), rand(-0.15, 0.15));
    m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
  for (let i = 0; i < 34; i++) { const a = i / 34 * Math.PI * 2 + rand(-0.06, 0.06); if (Math.random() < 0.3) continue;
    const r = R + rand(-0.35, 0.25), s = rand(0.45, 0.95); addRock(Math.cos(a) * r, SURF + rand(-0.05, 0.25), Math.sin(a) * r, s, 0.8); }
  for (let i = 0; i < 30; i++) { const a = rand(0, Math.PI * 2), r = rand(R * 0.45, R * 0.97), x = Math.cos(a) * r, z = Math.sin(a) * r, s = rand(0.18, 0.55);
    addRock(x, floorY(x, z) + s * 0.15, z, s, 0.7); }

  // 水草：一丛丛细长叶片，根部深绿、叶尖嫩绿，顶点着色器里按高度弯着摆（根不动）
  const weeds = [], weedSpots = [];
  const weedU = { value: 0 };
  const bladeGeo = (() => { const g = new THREE.PlaneGeometry(1, 1, 1, 10); g.translate(0, 0.5, 0); const p = g.attributes.position, c = [];
    const a = new THREE.Color('#2f7a52'), b = new THREE.Color('#a6dc84');
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) * (1 - y * 0.85) * (0.6 + 0.4 * Math.sin(Math.min(y * 3.2, 1.57))));
      const col = a.clone().lerp(b, Math.pow(y, 0.8)); c.push(col.r, col.g, col.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g; })();
  const weedMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide });
  weedMat.onBeforeCompile = sh => { sh.uniforms.wT = weedU;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float wT;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec4 o = modelMatrix * vec4(0., 0., 0., 1.); float ph = o.x * .7 + o.z * .9; float y = position.y;
          transformed.x += y * y * (.35 * sin(wT * .9 + ph) + .12); transformed.z += y * y * .25 * cos(wT * .7 + ph * 1.3); }`); };
  for (let i = 0; i < 11; i++) {
    const a = i / 11 * Math.PI * 2 + rand(-0.2, 0.2), r = rand(R * 0.74, R * 0.92), x = Math.cos(a) * r, z = Math.sin(a) * r;
    const g = new THREE.Group(); g.position.set(x, floorY(x, z) - 0.05, z); weedSpots.push({ x, z, r: 0.75 });
    const n = 6 + (Math.random() * 6 | 0);
    for (let k = 0; k < n; k++) {
      const h = rand(1.4, SURF - floorY(x, z) - 0.25), m = new THREE.Mesh(bladeGeo, weedMat);
      m.scale.set(rand(0.16, 0.26), h, 1); m.position.set(rand(-0.35, 0.35), 0, rand(-0.35, 0.35)); m.rotation.y = rand(0, Math.PI);
      m.castShadow = true; g.add(m); weeds.push(m);
    }
    scene.add(g);
  }

  // 荷叶：带缺口、边缘微翘的叶子，叶脉纹理；两片上开着荷花
  const pads = [];
  const padTex = noiseTex(256, (g, n) => { const c = n / 2;
    const gr = g.createRadialGradient(c, c, 4, c, c, c); gr.addColorStop(0, '#b4dc8a'); gr.addColorStop(0.75, '#8cc96a'); gr.addColorStop(1, '#6aa957');
    g.fillStyle = gr; g.fillRect(0, 0, n, n); g.strokeStyle = 'rgba(230,245,200,.55)'; g.lineWidth = 1.6;
    for (let k = 0; k < 22; k++) { const a = k / 22 * Math.PI * 2; g.beginPath(); g.moveTo(c, c); g.quadraticCurveTo(c + Math.cos(a + 0.08) * c * 0.5, c + Math.sin(a + 0.08) * c * 0.5, c + Math.cos(a) * c * 0.97, c + Math.sin(a) * c * 0.97); g.stroke(); }
    g.fillStyle = '#d8efb6'; g.beginPath(); g.arc(c, c, 5, 0, 7); g.fill(); });
  const padGeo = (() => { const g = new THREE.CircleGeometry(1, 64, 0.3, Math.PI * 2 - 0.3); g.rotateX(-Math.PI / 2); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getZ(i)); p.setY(i, Math.pow(r, 6) * 0.08 + r * 0.02); }
    g.computeVertexNormals(); return g; })();
  const padMat = new THREE.MeshStandardMaterial({ map: padTex, roughness: 0.55, side: THREE.DoubleSide });
  const petalMat = new THREE.MeshStandardMaterial({ color: '#f7c9d4', roughness: 0.5, emissive: '#f5b3c3', emissiveIntensity: 0.12 });
  const petalGeo = new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55); petalGeo.scale(0.11, 0.3, 0.05); petalGeo.translate(0, 0.17, 0);
  const lotus = () => { const g = new THREE.Group();
    for (const [n, tilt, sc] of [[8, 0.85, 1], [6, 0.45, 0.85]]) for (let k = 0; k < n; k++) { const m = new THREE.Mesh(petalGeo, petalMat);
      const a = k / n * Math.PI * 2 + sc; const o = new THREE.Group(); o.rotation.y = a; m.rotation.x = tilt; m.scale.setScalar(sc); o.add(m); g.add(o); }
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.06, 16), new THREE.MeshStandardMaterial({ color: '#f2d36b', roughness: 0.6 }));
    core.position.y = 0.06; g.add(core); g.traverse(o => o.castShadow = true); return g; };
  for (let i = 0; i < 7; i++) {
    const a = rand(0, Math.PI * 2), r = rand(R * 0.6, R * 0.9), s = rand(0.6, 1.0);
    const m = new THREE.Mesh(padGeo, padMat); m.scale.setScalar(s); m.position.set(Math.cos(a) * r, SURF + 0.03, Math.sin(a) * r);
    m.rotation.y = rand(0, 6); m.castShadow = true; m.receiveShadow = true; m.userData.ph = rand(0, 6); scene.add(m); pads.push(m);
    if (i < 2) { const l = lotus(); l.position.set(0.15, 0.05, -0.1); l.scale.setScalar(1.3 / s); m.add(l); }
  }

  // 焦散：塘底一层加法混合的光网（参考《风之杖》式 Voronoi 焦散，两层错开叠加）
  const caustic = new THREE.Mesh(floorGeo.clone(), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { t: { value: 0 }, nk: nightU },
    vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position+vec3(0.,.02,0.),1.); }`,
    fragmentShader: `uniform float t; uniform float nk; varying vec3 vP;
      vec2 h2(vec2 p){ p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))); return fract(sin(p)*43758.5453); }
      float vor(vec2 p, float tt){ vec2 g=floor(p), f=fract(p); float d1=8., d2=8.;
        for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 o=vec2(x,y), h=h2(g+o); h=.5+.45*sin(tt+6.2831*h);
          float d=length(o+h-f); if(d<d1){ d2=d1; d1=d; } else if(d<d2) d2=d; }
        return d2-d1; }
      void main(){ float r=length(vP.xz)/${R.toFixed(1)}; vec2 q=vP.xz*.75;
        float a=vor(q+vec2(t*.05,0.), t*.6), b=vor(q*1.3+vec2(0.,t*.04)+3.1, t*.5+1.);
        float v=(1.-smoothstep(.0,.12,a))*.6+(1.-smoothstep(.0,.09,b))*.4;
        gl_FragColor=vec4(vec3(.95,1.,.88)*v*.16*(1.-r*r)*(1.-.8*nk),1.); }`,
  }));
  scene.add(caustic);

  // 水面：按水深上色（岸边浅、塘心深）、岸边和荷叶边一圈泡沫、水面亮纹、涟漪（含鱼游过的尾迹）
  const MAXR = 20;
  const ripples = Array.from({ length: MAXR }, () => new THREE.Vector4(0, 0, -99, 0));
  let ri = 0;
  const padU = Array.from({ length: 8 }, () => new THREE.Vector3(0, 0, 0));
  pads.forEach((m, i) => padU[i].set(m.position.x, m.position.z, m.scale.x));
  const water = new THREE.Mesh(new THREE.CircleGeometry(R + 0.1, 160, 0, Math.PI * 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { t: { value: 0 }, rp: { value: ripples }, pd: { value: padU }, nk: nightU },
    vertexShader: `uniform float t; uniform vec4 rp[${MAXR}]; varying vec3 vW; varying float vH;
      void main(){ vec3 p=position; float h=.03*sin(p.x*.9+t*1.2)+.03*cos(p.y*1.1-t)+.02*sin((p.x+p.y)*2.+t*2.);
        for(int i=0;i<${MAXR};i++){ float age=t-rp[i].z; if(age>0.&&age<3.){ float d=distance(p.xy,rp[i].xy); float w=d-age*3.2;
          h += .22*rp[i].w*exp(-w*w*3.)*(1.-age/3.)*sin(w*6.); } }
        vH=h; vec4 wp=modelMatrix*vec4(p.x,p.y,h,1.); vW=wp.xyz; gl_Position=projectionMatrix*viewMatrix*wp; }`,
    fragmentShader: `varying vec3 vW; varying float vH; uniform float t; uniform float nk; uniform vec3 pd[8];
      vec2 h2(vec2 p){ p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))); return fract(sin(p)*43758.5453); }
      float vor(vec2 p, float tt){ vec2 g=floor(p), f=fract(p); float d1=8., d2=8.;
        for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 o=vec2(x,y), h=h2(g+o); h=.5+.45*sin(tt+6.2831*h);
          float d=length(o+h-f); if(d<d1){ d2=d1; d1=d; } else if(d<d2) d2=d; }
        return d2-d1; }
      void main(){ vec3 dx=dFdx(vW), dy=dFdy(vW); vec3 n=normalize(cross(dx,dy)); if(n.y<0.) n=-n;
        vec3 v=normalize(cameraPosition-vW); float f=pow(1.-max(dot(n,v),0.),3.);
        vec3 l=normalize(vec3(-.4,1.,.5)); float sp=pow(max(dot(reflect(-l,n),v),0.),80.);
        float rr=length(vW.xz)/${R.toFixed(1)}, r1=min(rr,1.);
        float dep=clamp(${FD.toFixed(2)}*(1.-r1*r1)*(1.-.25*r1)/${FD.toFixed(2)},0.,1.);
        vec3 col=mix(vec3(.80,.95,.88), vec3(.42,.72,.68), smoothstep(.1,.9,dep));
        col=mix(col, vec3(1.), f*.6);
        // 岸边泡沫：一圈断续的白边，随水晃
        float wob=.5+.5*sin(atan(vW.z,vW.x)*23.+t*1.4)*sin(atan(vW.z,vW.x)*9.-t*.9);
        float rim=smoothstep(.955-.02*wob,.975,rr);
        // 荷叶边一圈细泡沫
        float pf=0.; for(int i=0;i<8;i++){ if(pd[i].z>0.){ float d=distance(vW.xz,pd[i].xy)-pd[i].z*1.02; pf=max(pf,(1.-smoothstep(0.,.12,abs(d-.06)))*.8); } }
        // 水面亮纹（卡通水面常用的 Voronoi 细线）
        float g=1.-smoothstep(0.,.05,vor(vW.xz*.45+vec2(t*.03,-t*.02), t*.4));
        float pch=smoothstep(.35,.9,.5+.5*sin(vW.x*.35+t*.15)*sin(vW.z*.3-t*.12+1.7));
        float gl=g*.18*pch*(1.-rim)*(.4+.6*dep);
        float foam=max(rim,pf)+clamp(vH*2.-.25,0.,1.)*.6;
        col=mix(col, vec3(1.), clamp(foam+gl,0.,1.));
        col*=mix(1.,.38,nk); col+=vec3(.25,.3,.45)*f*nk*.5;
        float a=.06+.08*smoothstep(.2,1.,dep)+f*.3+sp*.7+clamp(vH*1.2,0.,.18)+foam*.75+gl;
        gl_FragColor=vec4(col+sp, clamp(a,0.,1.)); }`,
  }));
  water.rotation.x = -Math.PI / 2; water.position.y = SURF; water.renderOrder = 2; scene.add(water);

  // 水面漂着的花瓣，跟着水流慢慢转圈
  const floaters = [];
  { const fg = new THREE.CircleGeometry(1, 12); fg.scale(0.16, 0.09, 1); fg.rotateX(-Math.PI / 2);
    const fm = [new THREE.MeshStandardMaterial({ color: '#f7c9d4', roughness: 0.6, side: THREE.DoubleSide }),
                new THREE.MeshStandardMaterial({ color: '#cfe8a8', roughness: 0.6, side: THREE.DoubleSide })];
    for (let i = 0; i < 18; i++) { const m = new THREE.Mesh(fg, fm[i % 3 === 0 ? 1 : 0]); const s = rand(0.7, 1.3); m.scale.setScalar(s);
      m.userData = { a: rand(0, 6.28), r: rand(2, R * 0.92), w: rand(0.015, 0.04) * (Math.random() < .5 ? -1 : 1), ph: rand(0, 6), spin: rand(-0.4, 0.4) };
      m.renderOrder = 3; scene.add(m); floaters.push(m); } }

  // 光柱：从水面斜着照下去的几道淡光，慢慢明暗变化
  const shafts = [];
  { const sg = new THREE.PlaneGeometry(1, 1, 1, 8); sg.translate(0, -0.5, 0);
    const sm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { t: { value: 0 }, nk: nightU },
      vertexShader: `varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform float t; uniform float nk; varying vec2 vU; uniform float ph;
        void main(){ float x=abs(vU.x-.5)*2.; float a=(1.-smoothstep(.2,1.,x))*pow(vU.y,1.6)*(.55+.45*sin(t*.5+ph));
          gl_FragColor=vec4(vec3(1.,.98,.86)*a*.2*(1.-nk),1.); }` });
    for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(sg, sm.clone()); m.material.uniforms = { t: sm.uniforms.t, nk: nightU, ph: { value: rand(0, 6.28) } };
      const a = rand(0, 6.28), r = rand(1.5, R * 0.7); const depth = SURF - floorY(Math.cos(a) * r, Math.sin(a) * r);
      m.position.set(Math.cos(a) * r, SURF - 0.02, Math.sin(a) * r); m.scale.set(rand(1.2, 2.4), depth / Math.cos(0.35), 1);
      m.userData.lean = 0.35; m.renderOrder = 1; scene.add(m); shafts.push(m); } }

  // 蜻蜓：在水面上飞来飞去，偶尔停在荷叶上
  const flies = [];
  { const bodyM = new THREE.MeshStandardMaterial({ color: '#2f8f9a', roughness: 0.35, metalness: 0.2 });
    const eyeM = new THREE.MeshStandardMaterial({ color: '#1b3d4a', roughness: 0.2 });
    const wingM = new THREE.MeshStandardMaterial({ color: '#e8f6ff', roughness: 0.1, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false });
    const wingG = new THREE.CircleGeometry(1, 16); wingG.scale(0.36, 0.08, 1); wingG.rotateX(-Math.PI / 2); wingG.translate(0.36, 0, 0);
    for (let i = 0; i < 3; i++) { const g = new THREE.Group();
      const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 0.7, 8), bodyM); tail.rotation.x = Math.PI / 2; tail.position.z = -0.38; g.add(tail);
      const th = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), bodyM); th.scale.set(1, 0.9, 1.4); g.add(th);
      for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), eyeM); e.position.set(sx * 0.05, 0.02, 0.11); g.add(e); }
      const wings = [];
      for (const [sx, z] of [[1, 0.03], [-1, 0.03], [1, -0.07], [-1, -0.07]]) { const w = new THREE.Mesh(wingG, wingM); w.position.set(0, 0.04, z);
        w.rotation.y = sx > 0 ? -0.15 * Math.sign(z + .01) : Math.PI + 0.15 * Math.sign(z + .01); w.userData.sx = sx; g.add(w); wings.push(w); }
      g.traverse(o => o.castShadow = true); g.scale.setScalar(1.7);
      g.position.set(rand(-6, 6), SURF + 2, rand(-6, 6));
      g.userData = { wings, state: 'fly', goal: new THREE.Vector3(), timer: 0, pad: null, ph: rand(0, 6), yaw: 0 };
      scene.add(g); flies.push(g); } }
  function flyStep(dt, t) {
    for (const d of flies) { const u = d.userData; u.timer -= dt; d.visible = nightU.value < 0.6;
      if (u.timer <= 0) {
        if (u.state === 'fly' && Math.random() < 0.55) { u.pad = pads[Math.random() * pads.length | 0]; u.state = 'land'; u.timer = 12; }
        else { u.state = 'fly'; u.pad = null; const a = rand(0, 6.28), r = rand(0, R * 0.85); u.goal.set(Math.cos(a) * r, SURF + rand(0.9, 2.6), Math.sin(a) * r); u.timer = rand(1.8, 4); }
      }
      if (u.state === 'land') { u.goal.copy(u.pad.position).add(tmpF.set(0.25, 0.12, 0.1).multiplyScalar(u.pad.scale.x)); }
      if (u.state === 'rest') { d.position.copy(u.pad.position).add(tmpF.set(0.25, 0.12, 0.1).multiplyScalar(u.pad.scale.x)); }
      else { tmpF.copy(u.goal).sub(d.position); const dist = tmpF.length();
        if (u.state === 'land' && dist < 0.08) { u.state = 'rest'; u.timer = rand(3, 7); }
        const sp = Math.min(dist * 2.2, 4.5); d.position.addScaledVector(tmpF.normalize(), sp * dt);
        d.position.y += Math.sin(t * 9 + u.ph) * 0.004;
        if (dist > 0.2) { const gy = Math.atan2(tmpF.x, tmpF.z); let dy = gy - u.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); u.yaw += dy * Math.min(1, dt * 8); } }
      d.rotation.y = u.yaw;
      const flap = u.state === 'rest' ? 0.12 + Math.sin(t * 0.8 + u.ph) * 0.05 : Math.sin(t * 60 + u.ph) * 0.6;
      u.wings.forEach((w, k) => { w.rotation.z = w.userData.sx * (k < 2 ? flap : -flap); });
    } }
  const tmpF = new THREE.Vector3();
  // 萤火虫：夜里在水面上慢慢飘、一闪一闪
  const ffN = MOBILE ? 14 : 28, ffPos = new Float32Array(ffN * 3), ffSeed = Array.from({ length: ffN }, () => [rand(0, 6.28), rand(1, R * 0.95), rand(0, 6.28), rand(0.3, 1.8)]);
  const ffGeo = new THREE.BufferGeometry(); ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
  const ffTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d');
    const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(240,255,170,1)'); gr.addColorStop(0.3, 'rgba(210,255,120,.6)'); gr.addColorStop(1, 'rgba(200,255,100,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
  const ffMat = new THREE.PointsMaterial({ map: ffTex, size: 0.55, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
  const fireflies = new THREE.Points(ffGeo, ffMat); fireflies.renderOrder = 4; scene.add(fireflies);
  function ffStep(t) {
    const nk = nightU.value; ffMat.opacity = Math.max(0, nk - 0.3) / 0.7 * (0.75 + 0.25 * Math.sin(t * 3)); fireflies.visible = nk > 0.3;
    if (!fireflies.visible) return;
    for (let i = 0; i < ffN; i++) { const [a, r, ph, hh] = ffSeed[i], aa = a + t * 0.05 * (i % 2 ? 1 : -1);
      ffPos[i * 3] = Math.cos(aa) * r + Math.sin(t * 0.7 + ph) * 0.6; ffPos[i * 3 + 1] = SURF + hh + Math.sin(t * 1.1 + ph) * 0.3; ffPos[i * 3 + 2] = Math.sin(aa) * r + Math.cos(t * 0.6 + ph) * 0.6; }
    ffGeo.attributes.position.needsUpdate = true;
  }

  // 气泡
  const bubbleGeo = new THREE.SphereGeometry(1, 12, 10);
  const bubbleMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.1, metalness: 0, transparent: true, opacity: 0.6, depthWrite: false });
  const bubbles = [];
  function bubble(pos, n = 3) {
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(bubbleGeo, bubbleMat); const s = rand(0.05, 0.13); m.scale.setScalar(s);
      m.position.copy(pos).add(new THREE.Vector3(rand(-.15, .15), i * 0.18, rand(-.15, .15)));
      m.userData.v = rand(0.9, 1.5); scene.add(m); bubbles.push(m);
    }
  }

  // 饲料
  const pellets = [];
  const pelletGeo = new THREE.SphereGeometry(0.11, 10, 8);
  const pelletMat = new THREE.MeshStandardMaterial({ color: '#e0a23c', roughness: 0.6 });
  function drop(x, z) {
    addRipple(x, z); addRipple(x, z, 0.5);
    // 惊鱼：落点附近的鱼先往外一窜，冒一串泡泡，再回头抢食
    for (const f of fishes) { const dx = f.root.position.x - x, dz = f.root.position.z - z, d = Math.hypot(dx, dz);
      if (d < 3.2) { f.scare = 0.75; f.scareDir = new THREE.Vector3(dx / (d || 1), 0, dz / (d || 1)); f.rest = 0; f.happy = 0;
        bubble(f.root.position.clone().add(new THREE.Vector3(0, 1.4 * f.scale, 0)), 3); hooks.onScare && hooks.onScare(f); } }
    // 停在附近荷叶上的蜻蜓被惊飞
    for (const d of flies) if (d.userData.pad && Math.hypot(d.position.x - x, d.position.z - z) < 4) { d.userData.timer = 0; d.userData.state = 'fly'; d.userData.pad = null; }
    for (let i = 0; i < 5; i++) {
      const m = new THREE.Mesh(pelletGeo, pelletMat);
      m.position.set(x + rand(-.5, .5), SURF - 0.05, z + rand(-.5, .5)); m.userData.v = rand(.25, .45); m.castShadow = true;
      scene.add(m); pellets.push(m);
    }
  }
  function addRipple(x, z, amp = 1) { ripples[ri].set(x, -z, clock.elapsedTime, amp); ri = (ri + 1) % MAXR; }

  // ───────── 鱼 ─────────
  const fishes = [];
  const hatMat = new THREE.MeshPhysicalMaterial({ color: '#C9F55A', roughness: 0.3, clearcoat: 0.6 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#17201A', roughness: 0.3 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.2 });
  const blushMat = new THREE.MeshStandardMaterial({ color: '#ff9fa6', roughness: 0.8, transparent: true, opacity: 0.55 });

  function bodyGeo() {
    const g = new THREE.SphereGeometry(1, 48, 32);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const taper = z < 0 ? 1 + z * 0.42 : 1 - z * z * 0.08;
      x *= 0.86 * taper; y *= (y < 0 ? 0.66 : 0.78) * taper; z *= 1.18;
      p.setXYZ(i, x, y, z);
    }
    g.computeVertexNormals(); return g;
  }
  const BODY = bodyGeo();
  const flukeShape = new THREE.Shape();
  flukeShape.moveTo(0, 0.1);
  flukeShape.bezierCurveTo(0.25, -0.05, 0.7, -0.1, 0.95, 0.25);
  flukeShape.bezierCurveTo(0.7, -0.35, 0.3, -0.6, 0, -0.42);
  flukeShape.bezierCurveTo(-0.3, -0.6, -0.7, -0.35, -0.95, 0.25);
  flukeShape.bezierCurveTo(-0.7, -0.1, -0.25, -0.05, 0, 0.1);
  const FLUKE = new THREE.ExtrudeGeometry(flukeShape, { depth: 0.07, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 3, curveSegments: 16 });
  FLUKE.translate(0, 0, -0.035); FLUKE.rotateX(Math.PI / 2);

  // Q 版大肥鱼：面朝镜头的立绘，按工种换姿势；?fish=whale 退回原来的 3D 胖鲸鱼
  const QPOSE = { boss: 'B_3', aircon: 'A_4', sofa: 'B_4', drop: 'A_3', lamp: 'C_3', spray: 'C_1', mic: 'A_2', clap: 'C_4', laptop: 'C_2', eat: 'A_1' };
  const qtex = {}, texLoader = new THREE.TextureLoader();
  function qTexture(k) {
    if (!qtex[k]) { const t = texLoader.load(`./assets/q/${k}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; qtex[k] = t; }
    return qtex[k];
  }
  const shadowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(20,45,35,.42)'); gr.addColorStop(1, 'rgba(20,45,35,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });
  const shadowGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({ color: '#C9F55A', transparent: true, opacity: 0.85, depthWrite: false });
  const ringGeo = new THREE.RingGeometry(0.72, 0.86, 48).rotateX(-Math.PI / 2);
  const FISH_MODE = new URLSearchParams(location.search).get('fish');
  const USE_WHALE = FISH_MODE === 'whale';

  // ── 3D 大肥鱼：一个 GLB，每条鱼 SkeletonUtils.clone 一份 + 自己的 AnimationMixer ──
  const M3_H = 2.1;                         // 站立身高（和立绘一样高）
  const QS = new URLSearchParams(location.search);
  const FLM = QS.get('flm');   // 调试：?flm=std 毛绒版用回 PBR 材质对比
  const SWIM_PITCH = +(QS.get('sp') ?? 0.32), SWIM_Y = +(QS.get('sy') ?? 0.35);   // 游泳时身子抬起的角度、高度
  // 停下来时按工种表演的动作（参考「gpt+tripo 完整角色」视频：待机摇摆、唱跳、比心、挥手）
  const ACTS = { boss: ['standing_relax', 'look_around'], mic: ['sing_01', 'dance_03'], clap: ['cheer', 'dance_01'], aircon: ['look_around', 'idle'],
    sofa: ['standing_relax', 'dance_03'], spray: ['dance_01', 'idle'], drop: ['look_around', 'dance_03'], lamp: ['idle', 'look_around'],
    laptop: ['standing_relax', 'idle'], eat: ['dance_01', 'idle'] };
  const HAPPY = ['cheer', 'heart_pose', 'laugh_01'];
  // 毛绒版 / 女仆 Q 版多出来的动作：只在模型带这些动作时混进待机表演
  const EXTRA = ['clap', 'make_a_call_01', 'play_mobile_game', 'sit', 'scratch', 'swagger', 'greet_01', 'heart_pose', 'wave_goodbye_01'];
  let m3 = null;                            // { scene, clips: {name: clip}, k }
  const FACE = new URLSearchParams(location.search).get('face');   // 调试：?face=blink|happy 固定表情
  const SMILEY = new Set(['cheer', 'heart_pose', 'laugh_01', 'dance_01', 'dance_03', 'sing_01', 'greet_01', 'wave_goodbye_01', 'bow', 'clap', 'swagger']);
  const pickGeo = new THREE.CapsuleGeometry(0.42, 1.1, 4, 8).translate(0, 1.0, 0);
  const pickMat = new THREE.MeshBasicMaterial({ visible: false });
  // 多个大肥鱼模型：main = 女仆装（打勾版），fluffy = 冬季毛绒版（v16）。每条鱼按 f.skin 挑，没载入完先用 main，载入后换上
  const MODELS = {
    main: { url: QS.get('m') === 'v1' ? './assets/dafeiyu.glb' : MOBILE ? './assets/dafeiyu-v2-m.glb' : './assets/dafeiyu-v2.glb', face: 'dafeiyu', chub: true, headC: [-0.017, 0.665, 0.0], headR: 0.2 },
    fluffy: { url: MOBILE ? './assets/dafeiyu-fluffy-m.glb' : './assets/dafeiyu-fluffy.glb', face: null, chub: false, matte: 0.8, toon: true, headC: [0, 0.64, 0.02], headR: 0.22 },
    // v17 女仆 Q 版：GPT 按 Q 版素材出三视图 → Tripo H3.5 预览版；脸的线稿、张嘴都保住了，不用再投脸
    maid: { url: MOBILE ? './assets/dafeiyu-maid-m.glb?v=1' : './assets/dafeiyu-maid.glb?v=4', face: null, chub: false, matte: 0.8, toon: true, headC: [0, 0.58, 0.02], headR: 0.22 },
    // v22 AI 猫娘访客：照大肥鱼 v1 做法（GPT 出闭嘴 3D 手办正面 → Tripo 自带多视图 → H3.5 高精度 → Mixamo 绑骨 + 23 段预设）
    ...Object.fromEntries(['claude', 'gpt', 'gem', 'grok'].map(k => ['ai_' + k, { url: `./assets/ai-${k}${MOBILE ? '-m' : ''}.glb?v=1`, face: null, chub: false, matte: 0.8, toon: true, headC: [0, 0.6, 0.02], headR: 0.22 }])),
    // v29（12-10）新一批 Tripo 模型（用户给的三视图 → H3.5 多视图）：q2 = 用户 Q 版设定（鱼苗 / 小肥鱼阶段），elder = 大肥鱼成年版（塘主），
    // ai_*_x = Claude / Gemini 猫娘成年版（SSR 形态）。h = 相对身高（成年版比 Q 版高）
    q2: { url: `./assets/dafeiyu-q2${MOBILE ? '-m' : ''}.glb?v=1`, face: null, chub: false, matte: 0.8, toon: true, headC: [0, 0.6, 0.02], headR: 0.22 },
    elder: { url: `./assets/dafeiyu-adult${MOBILE ? '-m' : ''}.glb?v=1`, face: null, chub: false, matte: 0.8, toon: true, headC: [0, 0.8, 0.02], headR: 0.14 },
    ...Object.fromEntries(['claude', 'gem'].map(k => ['ai_' + k + '_x', { url: `./assets/ai-${k}-adult${MOBILE ? '-m' : ''}.glb?v=1`, face: null, chub: false, matte: 0.8, toon: true, h: 1.3, headC: [0, 0.8, 0.02], headR: 0.14 }])),
  };
  const m3s = {};
  function loadModel(key) {
    const M = MODELS[key];
    new GLTFLoader().load(M.url, gltf => {
      gltf.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false;
        const mm = o.material; if (mm) { mm.envMapIntensity = 0.7; if (mm.roughness !== undefined) mm.roughness = Math.max(mm.roughness, 0.55); mm.metalness = 0;
          if (M.matte) { mm.roughnessMap = mm.metalnessMap = null; mm.roughness = M.matte; mm.envMapIntensity = 0.35; mm.needsUpdate = true; }
          // 插画风：不要高光和环境反射，只留漫反射（贴图颜色原样），法线贴图减弱
          if (M.toon && FLM !== 'std') { o.material = new THREE.MeshLambertMaterial({ map: mm.map, normalMap: mm.normalMap, normalScale: new THREE.Vector2(0.35, 0.35) }); mm.dispose(); } } } });
      const box = new THREE.Box3().setFromObject(gltf.scene);
      swayWeights(gltf.scene);
      if (M.chub) chubby(gltf.scene);
      // 表情：同一张贴图的几个改版（闭眼 / 笑眼 / 挤眼 / 晕 / 哭），每条鱼一份材质，换 map 就换表情
      // 闭眼时法线贴图也换成眼睛处抹平的版本，不然原来眼珠的凹凸还透出一圈
      const fc = {};
      let base = null, nb = null; gltf.scene.traverse(o => { if (o.isMesh && o.material?.map) { base = o.material.map; nb = o.material.normalMap; } });
      const ld = (file, like, cb) => new THREE.TextureLoader().load(file, t => {
        t.flipY = like.flipY; t.colorSpace = like.colorSpace; t.wrapS = like.wrapS; t.wrapT = like.wrapT; t.channel = like.channel;
        t.anisotropy = like.anisotropy; cb(t); });
      if (base && M.face) { fc.open = base; fc.nOpen = nb;
        for (const k of ['blink', 'happy', 'squint', 'dizzy', 'cry']) ld(`./assets/${M.face}-${k}.jpg`, base, t => fc[k] = t);
        if (nb) ld(`./assets/${M.face}-closed-n.jpg`, nb, t => fc.nClosed = t); }
      const H = box.max.y - box.min.y;
      m3s[key] = { key, scene: gltf.scene, clips: Object.fromEntries(gltf.animations.map(c => [c.name, c])), k: M3_H * (M.h || 1) / H, faces: fc,
        headC: new THREE.Vector3(...M.headC), headR: M.headR };
      if (key === 'main') m3 = m3s.main;
      for (const f of fishes) if (f.q && (modelOf(f) === m3s[key]) && f.m3key !== key) { if (f.m3) detach3D(f); attach3D(f); }
    }, undefined, e => console.warn(M.url + ' 载入失败', e));
  }
  const modelOf = f => f.ai ? (f.adult && m3s['ai_' + f.ai + '_x']) || m3s['ai_' + f.ai] || null : m3s[f.skin] || m3s.main;
  // 换皮（长大、猫娘变身）：模型已载入就当场换，没载入的等载入回调自己换
  // 新模型按需载入：有鱼要用到才下载（手机省流量）；?m3=old 全部退回旧模型
  const asked = new Set(['main']);
  function need(f) { if (USE_WHALE || FISH_MODE === 'sprite' || QS.get('m3') === 'old') return;
    const k = f.ai ? (f.adult && MODELS['ai_' + f.ai + '_x'] ? 'ai_' + f.ai + '_x' : null) : f.skin && MODELS[f.skin] ? f.skin : null;
    if (k && !asked.has(k)) { asked.add(k); loadModel(k); } }
  function setSkin(f, o) { Object.assign(f, o); need(f); if (f.m3 && modelOf(f) && modelOf(f) !== f.mdl) { detach3D(f); attach3D(f); } }
  if (!USE_WHALE && FISH_MODE !== 'sprite') { loadModel('main'); // 12-08 用户：只留第一个接入的打勾版，毛绒版、Q 版不再载入（MODELS 里保留，?m3=all 可对比）
    if (QS.get('m3') === 'all') { loadModel('fluffy'); loadModel('maid'); }
    for (const k of ['claude', 'gpt', 'gem', 'grok']) loadModel('ai_' + k);
  }
  // 体型：原模型偏瘦，按骨头把腰、肚子、四肢往外推一点，做成 3–4 岁小孩的圆滚身材（只改一次，克隆共用这份几何）
  const CHUB = { Hips: ['Spine', 1.3], Spine: ['Spine1', 1.5], Spine1: ['Spine2', 1.45], Spine2: ['Neck', 1.2],
    LeftUpLeg: ['LeftLeg', 1.18], RightUpLeg: ['RightLeg', 1.18], LeftLeg: ['LeftFoot', 1.1], RightLeg: ['RightFoot', 1.1],
    LeftArm: ['LeftForeArm', 1.22], RightArm: ['RightForeArm', 1.22], LeftForeArm: ['LeftHand', 1.15], RightForeArm: ['RightHand', 1.15] };
  // 头发和尾巴：自动绑骨没有这两样的骨头，就在顶点着色器里按「离发根多远」轻轻摆。
  // 权重只看绑定姿势下的位置（身后 + 头以下 + 腿以上），同一位置的点权重相同，接缝不会裂开
  function swayWeights(root) {
    const ss = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
    root.traverse(o => { if (!o.isSkinnedMesh) return;
      const p = o.geometry.attributes.position, w = new Float32Array(p.count);
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const back = ss(-0.02, -0.11, z), side = ss(0.2, 0.29, Math.abs(x)) * ss(0.02, -0.04, z);
        w[i] = Math.max(back, side) * ss(0.62, 0.3, y) * ss(0.08, 0.15, y); }
      o.geometry.setAttribute('sway', new THREE.BufferAttribute(w, 1)); });
  }
  // 鱼在水下：越深越往水色里融，身上再落一层晃动的焦散光斑（和塘底同一种光），不像贴在水面上的一层
  const fishT = { value: 0 };
  function addSway(mat, u) {
    mat.onBeforeCompile = sh => { sh.uniforms.uSway = u; sh.uniforms.uT = fishT; sh.uniforms.uNk = nightU;
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;\nuniform float uT;\nuniform float uNk;')
        .replace('#include <dithering_fragment>', `#include <dithering_fragment>
        { float under = smoothstep(${SURF.toFixed(2)} + 0.05, ${SURF.toFixed(2)} - 0.15, vWP.y), dep = clamp((${SURF.toFixed(2)} - vWP.y) / 4.5, 0., 1.);
          float c1 = 0.5 + 0.5 * sin(vWP.x * 2.1 + uT * 1.3 + sin(vWP.z * 1.7 + uT)), c2 = 0.5 + 0.5 * sin(vWP.z * 2.3 - uT * 1.1 + sin(vWP.x * 1.5 - uT * .7));
          float cs = pow(c1 * c2, 3.) * under * (1. - dep * .6);
          gl_FragColor.rgb += vec3(.9, 1., .86) * cs * .22;
          gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(vec3(.64, .82, .76), vec3(.1, .17, .24), uNk), under * (.07 + .18 * dep));
          // 轮廓光：边缘一圈淡青白，把鱼从水里「勾」出来
          float rim = pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 2.5);
          gl_FragColor.rgb += mix(vec3(.85, .97, 1.), vec3(.55, .7, 1.), uNk) * rim * .32; }`);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float sway;\nuniform vec4 uSway;\nvarying vec3 vWP;')
        .replace('#include <project_vertex>', '#include <project_vertex>\n vWP = (modelMatrix * vec4(transformed, 1.0)).xyz;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
        { float w = sway * sway, t = uSway.x, ph = uSway.z + position.y * 7.0;
          transformed.x += w * uSway.y * sin(t * 1.9 + ph);
          transformed.z += w * uSway.y * (0.7 * sin(t * 1.4 + ph * 1.3) - uSway.w); }`); };
    mat.customProgramCacheKey = () => 'dafeiyu-sway';
  }
  function chubby(root) {
    root.updateMatrixWorld(true);
    root.traverse(o => {
      if (!o.isSkinnedMesh) return;
      const sk = o.skeleton, pos = o.geometry.attributes.position, si = o.geometry.attributes.skinIndex, sw = o.geometry.attributes.skinWeight;
      const head = sk.bones.map((b, i) => new THREE.Vector3().applyMatrix4(new THREE.Matrix4().copy(sk.boneInverses[i]).invert()).applyMatrix4(o.bindMatrixInverse));
      const idx = n => sk.bones.findIndex(b => b.name === 'mixamorig' + n);
      const seg = sk.bones.map(b => { const c = CHUB[b.name.replace('mixamorig', '')]; if (!c) return null;
        const j = idx(c[0]); return j < 0 ? null : { k: c[1] - 1, a: null, b: head[j] }; });
      seg.forEach((sg, i) => { if (sg) sg.a = head[i]; });
      const v = new THREE.Vector3(), d = new THREE.Vector3(), ab = new THREE.Vector3(), cp = new THREE.Vector3();
      for (let n = 0; n < pos.count; n++) {
        v.fromBufferAttribute(pos, n); d.set(0, 0, 0);
        for (let c = 0; c < 4; c++) {
          const w = sw.getComponent(n, c), sg = seg[si.getComponent(n, c)]; if (!w || !sg) continue;
          ab.subVectors(sg.b, sg.a); const tt = THREE.MathUtils.clamp(cp.subVectors(v, sg.a).dot(ab) / ab.lengthSq(), 0, 1);
          cp.copy(sg.a).addScaledVector(ab, tt); d.addScaledVector(cp.subVectors(v, cp), w * sg.k);
        }
        pos.setXYZ(n, v.x + d.x, v.y + d.y, v.z + d.z);
      }
      pos.needsUpdate = true; o.geometry.computeBoundingBox(); o.geometry.computeBoundingSphere();
    });
  }
  // 抬头看镜头：动作播完后再转头骨（限制角度，不扭断脖子）
  const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _id = new THREE.Quaternion();
  function lookCam(f, weight, maxAng, cam = camera) {
    for (const [b, fw, share] of f.lookBones) {
      b.updateWorldMatrix(true, false);
      b.getWorldQuaternion(_q); b.getWorldPosition(_v);
      const cur = _v2.copy(fw).applyQuaternion(_q);
      const tgt = _v.subVectors(cam.position, _v).normalize();
      _q2.setFromUnitVectors(cur, tgt);
      const ang = 2 * Math.acos(Math.min(1, Math.abs(_q2.w)));
      const k = weight * share * (ang > 1e-4 ? Math.min(1, maxAng / ang) : 0);
      _q2.slerpQuaternions(_id, _q2, k);
      _q.premultiply(_q2);                                  // 新的世界朝向
      b.parent.getWorldQuaternion(_q2); b.quaternion.copy(_q2.invert().multiply(_q));
    }
  }
  // 头部碰撞球（模型坐标，绑定姿势）：中心在脸后面一点，半径盖住脸和刘海
    const _hc = new THREE.Vector3(), _hp = new THREE.Vector3(), _sp = new THREE.Vector3(), _tg = new THREE.Vector3(), _q3 = new THREE.Quaternion();
  function handsOff(f) {
    const hb = f.headBone; if (!hb) return;
    hb.updateWorldMatrix(true, false); _hc.copy(f.headC).applyMatrix4(hb.matrixWorld);
    const r = f.mdl.headR * f.mdl.k * f.scale * 1.08;
    for (const [arm, fore, ...pts] of f.arms) for (const hand of pts) {
      for (let it = 0; it < 2; it++) {
        hand.updateWorldMatrix(true, false); hand.getWorldPosition(_hp);
        const d = _hp.distanceTo(_hc); if (d >= r) break;
        _tg.subVectors(_hp, _hc); if (_tg.lengthSq() < 1e-8) _tg.set(0, 0, 1); _tg.setLength(r).add(_hc);
        arm.getWorldPosition(_sp);
        _q3.setFromUnitVectors(_v.subVectors(_hp, _sp).normalize(), _v2.subVectors(_tg, _sp).normalize());
        arm.getWorldQuaternion(_q); _q.premultiply(_q3);
        arm.parent.getWorldQuaternion(_q2); arm.quaternion.copy(_q2.invert().multiply(_q));
        arm.updateWorldMatrix(false, true);
      }
    }
  }
  function detach3D(f) {
    f.holder.removeFromParent(); f.proxy.removeFromParent(); f.mixer.stopAllAction();
    f.body.traverse(o => { if (o.isMesh && o.material) o.material.dispose(); });
    f.m3 = false; f.cur = null;
  }
  function attach3D(f) {
    const md = modelOf(f); if (!md) return;
    const body = skClone(md.scene); body.scale.setScalar(md.k);
    const holder = new THREE.Group(); holder.rotation.order = 'YXZ'; holder.add(body); f.g.add(holder);
    f.root.updateMatrixWorld(true);
    // 记下脖子、头在绑定姿势下的「正前方」（模型朝 +Z）
    const lookBones = [['Spine2', 0.25], ['Neck', 0.45], ['Head', 1]].map(([n, share]) => { const b = body.getObjectByName('mixamorig' + n); if (!b) return null;
      const q0 = b.getWorldQuaternion(new THREE.Quaternion()).invert(); return [b, new THREE.Vector3(0, 0, 1).applyQuaternion(q0), share]; }).filter(Boolean);
    let faceMat = null;
    const swayU = { value: new THREE.Vector4(0, 0.02, rand(0, 6), 0) };
    body.traverse(o => { if (o.isMesh && o.material?.map) { o.material = o.material.clone(); faceMat = o.material; addSway(o.material, swayU); } });
    const bone = n => body.getObjectByName('mixamorig' + n);
    const headBone = bone('Head');
    const headC = headBone ? headBone.worldToLocal(body.localToWorld(md.headC.clone())) : null;
    const arms = ['Left', 'Right'].map(s => [bone(s + 'Arm'), bone(s + 'ForeArm'), bone(s + 'Hand'), bone(s + 'HandMiddle4') || bone(s + 'HandMiddle3') || bone(s + 'Hand')]).filter(a => a.every(Boolean));
    const mixer = new THREE.AnimationMixer(body), acts = {};
    for (const [n, c] of Object.entries(md.clips)) acts[n] = mixer.clipAction(c);
    f.sp.visible = false;
    const proxy = new THREE.Mesh(pickGeo, pickMat); proxy.userData.fish = f; f.g.add(proxy);
    Object.assign(f, { m3: true, m3key: md.key, mdl: md, body, holder, mixer, acts, proxy, lookBones, cur: null, mode: '', yaw: rand(-1, 1), rest: 0, shot: 0,
      faceMat, swayU, headBone, headC, arms, blinkT: rand(1, 4), blinkOn: 0 });
    f.mixer.setTime(rand(0, 5));
    play(f, 'idle', 0);
    if (f.egg) holder.visible = false;
  }
  // 表情：表演开心动作 / 刚吃到东西时笑眼；其余时间每 2–5 秒眨一次眼（偶尔连眨两下）
  function face(f, dt) {
    const faces = f.mdl?.faces; if (!f.faceMat || !faces?.open) return;
    let k = 'open';
    if (f.dizzy > 0) k = faces.dizzy ? 'dizzy' : 'blink';
    else if (f.face && faces[f.face]) k = f.face;
    else if (f.sleep) k = 'blink';
    else if (SMILEY.has(f.curName) || f.happy > 0) k = 'happy';
    else {
      f.blinkT -= dt;
      if (f.blinkT < 0) { f.blinkOn = 0.12; f.blinkT = Math.random() < 0.2 ? 0.25 : rand(2, 5); }
      if (f.blinkOn > 0) { f.blinkOn -= dt; k = 'blink'; }
    }
    if (FACE) k = FACE;
    const t = faces[k] || faces.open, n = (t !== faces.open && faces.nClosed) || faces.nOpen;
    if (f.faceMat.map !== t) f.faceMat.map = t;
    if (n && f.faceMat.normalMap !== n) f.faceMat.normalMap = n;
  }
  // 图鉴正脸照：单独一个摄影棚场景，克隆一份模型，按鱼的工种摆一个动作、换表情，正面半身拍（不受水下姿势影响）
  const POSE = { boss: ['standing_relax', 1.2, 'open'], aircon: ['greet_01', 0.9, 'happy'], sofa: ['wave_goodbye_01', 1.0, 'happy'], mic: ['sing_01', 1.6, 'happy'],
    clap: ['cheer', 0.7, 'happy'], spray: ['laugh_01', 0.8, 'happy'], drop: ['look_around', 1.0, 'open'], lamp: ['idle', 1.0, 'open'], laptop: ['standing_relax', 2.0, 'open'], eat: ['dance_01', 0.6, 'happy'] };
  const studios = {};
  function portrait(f, size) {
    const md = f.mdl || m3, faces = md.faces;
    if (!studios[md.key]) {
      const sc = new THREE.Scene(); sc.environment = scene.environment; sc.environmentIntensity = 0.45;
      sc.add(new THREE.HemisphereLight('#ffffff', '#9fb8b0', 1.5));
      const key = new THREE.DirectionalLight('#fff6ea', 2.4); key.position.set(1.6, 3, 4); sc.add(key);
      const rim = new THREE.DirectionalLight('#cfe9ff', 1.2); rim.position.set(-2.5, 2, -3); sc.add(rim);
      const body = skClone(md.scene); body.scale.setScalar(md.k); sc.add(body);
      let mat = null; body.traverse(o => { if (o.isMesh && o.material?.map) { o.material = o.material.clone(); mat = o.material; } });
      sc.updateMatrixWorld(true);
      const lookBones = [['Spine2', 0.25], ['Neck', 0.45], ['Head', 1]].map(([n, share]) => { const b = body.getObjectByName('mixamorig' + n); if (!b) return null;
        const q0 = b.getWorldQuaternion(new THREE.Quaternion()).invert(); return [b, new THREE.Vector3(0, 0, 1).applyQuaternion(q0), share]; }).filter(Boolean);
      studios[md.key] = { sc, body, mat, lookBones, mixer: new THREE.AnimationMixer(body), cam: new THREE.PerspectiveCamera(24, 1, 0.1, 50), bg: new THREE.Color() };
    }
    const st = studios[md.key], [clip, tt, ex] = POSE[f.boss ? 'boss' : f.job] || POSE.lamp;
    st.mixer.stopAllAction(); const c = md.clips[clip] || md.clips.idle;
    if (c) { const a = st.mixer.clipAction(c); a.reset().play(); st.mixer.setTime(Math.min(tt, c.duration - 0.05)); }
    const fx = FACE || ex; if (st.mat && faces.open) { st.mat.map = faces[fx] || faces.open; st.mat.normalMap = (fx !== 'open' && faces.nClosed) || faces.nOpen; }
    st.sc.background = st.bg.set(f.color || '#9fd3c7').lerp(new THREE.Color('#ffffff'), 0.62);
    const W = canvas.width, H = canvas.height, cam = st.cam; cam.aspect = W / H; cam.updateProjectionMatrix();
    const cy = M3_H * 0.63; cam.position.set(M3_H * 0.3, cy + M3_H * 0.16, M3_H * 2.05); cam.lookAt(0, cy, 0); cam.updateMatrixWorld();
    st.sc.updateMatrixWorld(true); lookCam(st, 1, 0.9, cam);
    const ex0 = renderer.toneMappingExposure; renderer.toneMappingExposure = 1;
    renderer.render(st.sc, cam); renderer.toneMappingExposure = ex0;
    const out = document.createElement('canvas'); out.width = out.height = size; const m = Math.min(W, H);
    out.getContext('2d').drawImage(canvas, (W - m) / 2, (H - m) / 2, m, m, 0, 0, size, size);
    renderer.render(scene, camera); return out;
  }
  function play(f, name, fade = 0.4, once = false) {
    const a = f.acts[name]; if (!a || (f.cur === a && !once)) return;
    a.reset(); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = once; a.enabled = true; a.setEffectiveWeight(1);
    if (once) a.time = 0; else a.time = rand(0, a.getClip().duration);
    if (f.cur && f.cur !== a) a.crossFadeFrom(f.cur, fade, false);
    a.play(); f.cur = a; f.curName = name;
  }
  // 一次性表演：play 指定时长（长动作只取前几秒），结束后回到状态机
  function act(f, name, dur) {
    if (!f.m3 || !f.acts[name]) return;
    play(f, name, 0.3, true); f.shot = Math.min(dur || 3.2, f.acts[name].getClip().duration - 0.2); f.mode = 'shot';
    f.rest = Math.max(f.rest, f.shot + 0.5);
  }

  function makeFish(o) {
    if (USE_WHALE) return makeWhale(o);
    const root = new THREE.Group();
    const g = new THREE.Group(); root.add(g);
    const pose = o.ai ? 'ai_' + o.ai : QPOSE[o.boss ? 'boss' : o.job] || 'A_2';
    const mat = new THREE.SpriteMaterial({ map: qTexture(pose), alphaTest: 0.08, toneMapped: false, fog: false });
    if (o.mine || o.visitor) mat.depthTest = false;
    const sp = new THREE.Sprite(mat); sp.center.set(0.5, 0.06); sp.scale.set(1.62, 2.08, 1); sp.renderOrder = o.mine ? 3 : 2; g.add(sp);
    const shadow = new THREE.Mesh(shadowGeo, shadowMat); shadow.scale.set(1.9, 1, 1.2); root.add(shadow);
    let ring = null; if (o.mine || o.visitor) { ring = new THREE.Mesh(ringGeo, o.color ? ringMat.clone() : ringMat); if (o.color) ring.material.color.set(o.color).lerp(new THREE.Color('#C9F55A'), 0.25); root.add(ring); }
    root.scale.setScalar(o.scale || 1);
    const a = rand(0, Math.PI * 2), r = rand(2, R * 0.7);
    root.position.set(Math.cos(a) * r, rand(0.9, 2.1), Math.sin(a) * r);
    scene.add(root);
    const f = { ...o, q: true, pose, root, g, sp, shadow, ring, flip: 1, vel: new THREE.Vector3(rand(-1, 1), 0, rand(-1, 1)), target: new THREE.Vector3(),
      ph: rand(0, 6), happy: 0, turn: 0, wander: 0, ate: 0, nextBubble: rand(2, 8) };
    newTarget(f); sp.userData.fish = f; fishes.push(f);
    need(f); if (modelOf(f)) attach3D(f);
    return f;
  }

  function makeWhale(o) {
    const root = new THREE.Group();
    const g = new THREE.Group(); root.add(g);
    const base = new THREE.Color(o.color), belly = base.clone().lerp(new THREE.Color('#f6faf3'), 0.75);
    const bg = BODY.clone(); { const p = bg.attributes.position, c = [];
      for (let i = 0; i < p.count; i++) { const k = THREE.MathUtils.smoothstep(-p.getY(i), 0.05, 0.35);
        const col = base.clone().lerp(belly, k); c.push(col.r, col.g, col.b); }
      bg.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); }
    const mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.48, sheen: 0.5, sheenColor: '#ffffff', clearcoat: 0.25 });
    const body = new THREE.Mesh(bg, mat); body.castShadow = true; g.add(body);
    const tail = new THREE.Group(); tail.position.set(0, 0.02, -1.0); g.add(tail);
    const stalk = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.35, 4, 12), mat.clone()); stalk.material.vertexColors = false; stalk.material.color = base;
    stalk.rotation.x = Math.PI / 2; stalk.position.z = -0.15; tail.add(stalk);
    const fluke = new THREE.Mesh(FLUKE, stalk.material); fluke.position.z = -0.42; fluke.castShadow = true; tail.add(fluke);
    const fins = [-1, 1].map(s => { const f = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), stalk.material);
      f.scale.set(0.34, 0.06, 0.18); f.position.set(s * 0.74, -0.25, 0.25); f.castShadow = true; g.add(f); return f; });
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), darkMat); eye.position.set(s * 0.46, 0.12, 0.92); g.add(eye);
      const hl = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), whiteMat); hl.position.set(s * 0.46 + s * 0.04, 0.2, 1.03); g.add(hl);
      const bl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), blushMat); bl.scale.set(1, 0.5, 0.4); bl.position.set(s * 0.58, -0.06, 0.82); g.add(bl);
    }
    const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.022, 6, 16, Math.PI), darkMat);
    mouth.position.set(0, -0.08, 1.16); mouth.rotation.set(0, 0, Math.PI); g.add(mouth);
    if (o.hat) {
      const hat = new THREE.Group(); hat.position.set(0, 0.58, 0.12); hat.rotation.x = -0.12; g.add(hat);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.5, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), hatMat); dome.scale.y = 0.78; dome.castShadow = true; hat.add(dome);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.05, 32), hatMat); brim.position.set(0, 0.02, 0.1); brim.scale.z = 1.1; hat.add(brim);
      const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.8), hatMat); ridge.position.y = 0.33; hat.add(ridge);
    }
    root.scale.setScalar(o.scale || 1);
    const a = rand(0, Math.PI * 2), r = rand(2, R * 0.7);
    root.position.set(Math.cos(a) * r, rand(0.9, 2.1), Math.sin(a) * r);
    scene.add(root);
    const f = { ...o, root, g, tail, fins, vel: new THREE.Vector3(rand(-1, 1), 0, rand(-1, 1)), target: new THREE.Vector3(),
      ph: rand(0, 6), happy: 0, turn: 0, wander: 0, ate: 0, nextBubble: rand(2, 8) };
    newTarget(f); body.userData.fish = f; fishes.push(f);
    return f;
  }
  function newTarget(f) {
    const a = rand(0, Math.PI * 2), r = Math.sqrt(Math.random()) * (R - 2.5) * (f.scale > 1.4 ? 0.7 : 1);
    f.target.set(Math.cos(a) * r, rand(0.9, 2.2), Math.sin(a) * r); f.wander = rand(4, 9);
  }
  function removeFish(f) { scene.remove(f.root); fishes.splice(fishes.indexOf(f), 1); }

  // 蛋：领养后先是一颗蛋，躺在塘底，点几下孵出来
  const eggGeo = (() => { const g = new THREE.SphereGeometry(1, 36, 28); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = 1 - 0.16 * y; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
    g.scale(0.42, 0.55, 0.42); g.translate(0, 0.55, 0); g.computeVertexNormals(); return g; })();
  const spotGeo = new THREE.SphereGeometry(1, 12, 8);
  function setEgg(f, on) {
    f.egg = on; if (f.holder) f.holder.visible = !on; if (f.sp) f.sp.visible = !on && !f.m3; if (f.stars) f.stars.visible = false;
    if (on && !f.eggM) {
      const base = new THREE.Color(f.color || '#7fc49a'), shell = base.clone().lerp(new THREE.Color('#fbfff6'), 0.62);
      const m = new THREE.Mesh(eggGeo, new THREE.MeshPhysicalMaterial({ color: shell, roughness: 0.38, clearcoat: 0.5, sheen: 0.4, sheenColor: '#ffffff' }));
      m.castShadow = true; m.userData.fish = f;
      const sm = new THREE.MeshStandardMaterial({ color: base, roughness: 0.5 });
      for (let i = 0; i < 7; i++) { const a = i * 2.4, y = 0.25 + (i % 3) * 0.25, r = 0.42 * (1 - 0.16 * (y / 0.55 - 1)) * Math.sqrt(1 - ((y - 0.55) / 0.55) ** 2);
        const d = new THREE.Mesh(spotGeo, sm); d.scale.set(0.07 + (i % 2) * 0.03, 0.07, 0.025); d.position.set(Math.sin(a) * r, y, Math.cos(a) * r); d.lookAt(0, y, 0); m.add(d); }
      f.eggM = m; f.g.add(m);
    }
    if (f.eggM) f.eggM.visible = on;
    if (!on) { const p = f.root.position; addRipple(p.x, p.z, 1.4); bubble(p.clone().add(new THREE.Vector3(0, 0.6, 0)), 10); f.happy = 1; }
  }
  function shakeEgg(f) { f.eggShake = 1; bubble(f.root.position.clone().add(new THREE.Vector3(0, 0.9, 0)), 2); }

  // 摇晕时头上转的小星星
  const starGeo = (() => { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.09 : 0.2;
    i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ShapeGeometry(sh); })();
  const starMat = new THREE.MeshBasicMaterial({ color: '#ffd84a', side: THREE.DoubleSide, toneMapped: false });
  function makeStars() { const g = new THREE.Group();
    for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(starGeo, starMat); const a = i / 3 * Math.PI * 2; m.position.set(Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5); m.rotation.x = -0.5; g.add(m); }
    return g; }

  // 交互
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(-9, -9);
  const surfPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -SURF);
  const tmpS = new THREE.Vector3();
  const pointer = new THREE.Vector3(), hasPointer = { v: false };
  let hovered = null;
  function setPointer(x, y) { ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); }
  function pickFish() {
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(fishes.map(f => f.egg ? f.eggM : f.m3 ? f.proxy : f.q ? f.sp : f.g.children[0]), false);
    return hits.length ? hits[0].object.userData.fish : null;
  }
  // 点到鱼的哪儿：上 1/3 算头，下 1/3 算尾巴，中间算身子
  function pickZone() {
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(fishes.map(f => f.egg ? f.eggM : f.m3 ? f.proxy : f.q ? f.sp : f.g.children[0]), false);
    if (!hits.length) return null; const h = hits[0], f = h.object.userData.fish; let zone = 'body';
    if (f.m3 && !f.egg) { const k = (h.point.y - f.root.position.y - f.g.position.y * f.scale) / (M3_H * f.scale * ((f.mdl && MODELS[f.mdl.key]?.h) || 1)); zone = k > 0.64 ? 'head' : k < 0.34 ? 'tail' : 'body'; }
    return { fish: f, zone };
  }
  const holdPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(SURF + 0.35));
  function moveHold(f, x, y) {
    setPointer(x, y); ray.setFromCamera(ndc, camera); const p = new THREE.Vector3(); if (!ray.ray.intersectPlane(holdPlane, p)) return;
    const r = Math.hypot(p.x, p.z); if (r > R - 1) { p.x *= (R - 1) / r; p.z *= (R - 1) / r; } f.holdAt.copy(p);
    // 左右来回甩 5 次（1.4 秒内）就晕
    const s = f.shk, dx = x - (s.x ?? x); s.x = x;
    if (Math.abs(dx) > 5) { const sg = Math.sign(dx);
      if (s.sign && sg !== s.sign) { const now = performance.now(); s.flips = s.flips.filter(t => now - t < 1400); s.flips.push(now);
        if (s.flips.length >= 5 && !(f.dizzy > 0)) { f.dizzy = 4.5; s.flips = []; hooks.onDizzy && hooks.onDizzy(f); } }
      s.sign = sg; }
  }
  function hold(f, x, y) {
    if (!f.m3 || f.egg) return false;
    f.held = true; f.falling = false; f.sleep = false; f.holdAt = f.root.position.clone(); f.shk = { flips: [] };
    addRipple(f.root.position.x, f.root.position.z, 1.1); act(f, 'cheer', 99); f.shot = 99; moveHold(f, x, y); return true;
  }
  function release(f) { if (!f.held) return; f.held = false; f.falling = true; f.splashed = false; f.fallV = 0; f.shot = 0.2; f.rest = 0; }
  function nudge(f, kind) {
    const p = f.root.position;
    if (kind === 'poke') { tmp2.set(p.x - camera.position.x, 0, p.z - camera.position.z).normalize(); f.vel.addScaledVector(tmp2, 4.5); f.rest = 0; f.mode = ''; }
    if (kind === 'tail') { addRipple(p.x, p.z, 1.3); bubble(p.clone().add(new THREE.Vector3(0, 0.4, 0)), 4); }
  }
  function surfaceHit() {
    ray.setFromCamera(ndc, camera); const p = new THREE.Vector3();
    if (!ray.ray.intersectPlane(surfPlane, p)) return null;
    return Math.hypot(p.x, p.z) < R - 0.6 ? p : null;
  }

  // 尺寸
  function resize() {
    const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    const narrow = w < 820;
    camBase.set(0, narrow ? 24 : 16, narrow ? 22 : 17.5);
    lookOffsetX = narrow ? 0 : -4.2;
  }
  addEventListener('resize', resize); resize();

  // 动画
  const clock = new THREE.Clock();
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), q = new THREE.Quaternion(), m4 = new THREE.Matrix4();
  const UP = new THREE.Vector3(0, 1, 0), camRight = new THREE.Vector3();
  let mx = 0, my = 0, focus = null, focusK = 0.5;
  const hooks = { onEat: null, frame: null, ticks: [] };
  let shakeAmt = 0, zoom = 1, zoomGoal = 1; const shakeV = new THREE.Vector3();

  // 自适应分辨率：连续 3 秒平均每帧超过 24ms 就降一档像素比（2 → 1.5 → 1.25 → 1）；页面在后台时不算
  const DPR_STEPS = [DPR_MAX, ...(LITE ? [1.25, 1, 0.85] : [1.5, 1.25, 1]).filter(x => x < DPR_MAX)]; let dprI = 0, perfAcc = 0, perfN = 0, perfLast = performance.now();
  function adaptDpr() {
    const now = performance.now(), ft = now - perfLast; perfLast = now; if (document.hidden || ft > 250) { perfAcc = perfN = 0; return; }
    perfAcc += ft; perfN++; if (perfAcc < 3000) return;
    const avg = perfAcc / perfN; perfAcc = perfN = 0;
    if (dprI < DPR_STEPS.length - 1 && (avg > 45 || (avg > (LITE ? 19 : 24) && DPR_STEPS[dprI + 1] >= (LITE ? 0.85 : 1.25)))) { dprI++; renderer.setPixelRatio(DPR_STEPS[dprI]); resize(); }
  }
  let frameN = 0;
  function step() {
    adaptDpr();
    const dt = THREE.MathUtils.clamp(clock.getDelta(), 1 / 240, 0.05) * (hooks.slow || 1), t = clock.elapsedTime;
    water.material.uniforms.t.value = t; caustic.material.uniforms.t.value = t;
    weedU.value = t; fishT.value = t;
    shafts[0] && (shafts[0].material.uniforms.t.value = t);
    for (const m of shafts) { m.quaternion.copy(camera.quaternion); m.rotation.set(0, Math.atan2(camera.position.x - m.position.x, camera.position.z - m.position.z), 0); m.rotateZ(m.userData.lean); }
    flyStep(dt, t); ffStep(t);
    for (const p of pads) { p.position.y = SURF + 0.03 + Math.sin(t + p.userData.ph) * 0.025; p.rotation.y += dt * 0.02; }
    for (const m of floaters) { const u = m.userData; u.a += u.w * dt; const rr = u.r + Math.sin(t * 0.2 + u.ph) * 0.4;
      m.position.set(Math.cos(u.a) * rr, SURF + 0.035 + Math.sin(t * 1.3 + u.ph) * 0.02, Math.sin(u.a) * rr); m.rotation.y += u.spin * dt; }

    // 饲料下沉
    for (let i = pellets.length - 1; i >= 0; i--) {
      const p = pellets[i]; p.position.y -= p.userData.v * dt; p.position.x += Math.sin(t * 2 + i) * 0.003;
      if (p.position.y < floorY(p.position.x, p.position.z) + 0.1) { scene.remove(p); pellets.splice(i, 1); }
    }
    // 气泡上浮
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i]; b.position.y += b.userData.v * dt; b.position.x += Math.sin(t * 4 + i) * 0.004;
      if (b.position.y > SURF - 0.05) { scene.remove(b); bubbles.splice(i, 1); if (Math.random() < 0.3) addRipple(b.position.x, b.position.z); }
    }

    const ptr = hasPointer.v ? surfaceHit() : null;
    for (const f of fishes) {
      const pos = f.root.position;
      if (f.scaleGoal && Math.abs(f.scale - f.scaleGoal) > 1e-3) { f.scale = THREE.MathUtils.damp(f.scale, f.scaleGoal, 1.2, dt); f.root.scale.setScalar(f.scale); }
      if (f.egg && f.eggM) {
        const lo = floorY(pos.x, pos.z) + 0.02; pos.y = THREE.MathUtils.damp(pos.y, lo, 2, dt); f.vel.set(0, 0, 0); f.g.position.y = 0;
        f.eggShake = Math.max(0, (f.eggShake || 0) - dt * 1.6);
        f.eggM.rotation.z = Math.sin(t * 20) * 0.22 * f.eggShake + Math.sin(t * 1.3 + f.ph) * 0.035;
        f.eggM.rotation.x = Math.sin(t * 0.9 + f.ph) * 0.025;
        f.shadow.position.y = (floorY(pos.x, pos.z) - pos.y) / f.scale + 0.05;
        if (f.ring) { f.ring.position.y = f.shadow.position.y + 0.01; f.ring.scale.setScalar(1 + Math.sin(t * 3) * 0.06); }
        f.nextBubble -= dt; if (f.nextBubble < 0) { f.nextBubble = rand(3, 7); bubble(pos.clone().add(tmp2.set(0, 1.1 * f.scale, 0)), 1); }
        continue;
      }
      // 被拎起来：跟着手走，左右晃就荡；松手后掉回水里，溅一圈水花
      if (f.held) { const px = pos.x; pos.lerp(f.holdAt, 1 - Math.exp(-dt * 14)); f.vel.set(0, 0, 0);
        f.dangle = THREE.MathUtils.damp(f.dangle || 0, THREE.MathUtils.clamp(-(pos.x - px) / dt * 0.07, -0.7, 0.7), 6, dt); }
      else if (f.falling) { f.fallV += 20 * dt; pos.y -= f.fallV * dt;
        if (!f.splashed && pos.y < SURF - 0.4) { f.splashed = true; f.fallV *= 0.2; addRipple(pos.x, pos.z, 1.8); addRipple(pos.x + 0.5, pos.z - 0.3, 1);
          bubble(pos.clone().add(new THREE.Vector3(0, 0.5, 0)), 6); hooks.onSplash && hooks.onSplash(f); }
        if (f.splashed && pos.y <= Math.max(floorY(pos.x, pos.z) + 0.12, SURF - M3_H * f.scale - 0.3)) f.falling = false; }
      const free = !f.held && !f.falling && !f.hooked, dozy = f.sleep || f.dizzy > 0;
      if (free) {
      let goal = f.target, speed = f.scale > 1.4 ? 1.1 : 1.6, chasing = false;
      // 最近的饲料
      let best = null, bd = 7;
      if (!dozy) for (const p of pellets) { const d = p.position.distanceTo(pos); if (d < bd) { bd = d; best = p; } }
      if (best) { goal = best.position; speed = 3.4; chasing = true; }
      if (f.scare > 0) { f.scare -= dt; chasing = true; goal = tmpS.copy(pos).addScaledVector(f.scareDir, 6); speed = 6.5; }
      else if (ptr && f.curious && !dozy && tmp2.set(ptr.x, pos.y, ptr.z).distanceTo(pos) < 5) { goal = tmp2.set(ptr.x, 2.2, ptr.z); speed = 2.2; }
      if (f.watch && !dozy && !chasing) { goal = tmpS.copy(f.watch).setY(pos.y); speed = 2.4; f.rest = 0; f.wander = 1; chasing = pos.distanceTo(goal) > 0.8; }
      const resting = f.m3 && !chasing && (f.rest > 0 || dozy);
      if (f.m3 && !chasing) f.rest -= dt;
      f.wander -= dt;
      if (!chasing && !resting && (f.wander < 0 || pos.distanceTo(f.target) < 1)) {
        newTarget(f);
        if (f.m3 && Math.random() < 0.3) { f.rest = rand(4, 8); let l = ACTS[f.boss ? 'boss' : f.job] || ACTS.eat; if (f.acts.clap && Math.random() < 0.55) l = EXTRA.filter(n => f.acts[n]); f.restAct = l[Math.random() * l.length | 0]; if (f.restAct === 'sit' || f.restAct === 'play_mobile_game') f.rest += 3; }
      }
      if (resting) { tmp.set(0, 0, 0); }
      else { tmp.copy(goal).sub(pos); const d = tmp.length();
        tmp.normalize().multiplyScalar(speed * Math.min(1, d / 1.2 + 0.3)); }
      // 分离
      for (const o of fishes) if (o !== f) { tmp2.copy(pos).sub(o.root.position); const dd = tmp2.length(), rr = (f.scale + o.scale) * 1.3;
        if (dd < rr && dd > 0.001) tmp.addScaledVector(tmp2.normalize(), (rr - dd) * 2.2); }
      // 绕开水草丛
      for (const w of weedSpots) { const dx = pos.x - w.x, dz = pos.z - w.z, dd = Math.hypot(dx, dz), rr = w.r + 0.75 * f.scale;
        if (dd < rr && dd > 0.001) { tmp.x += dx / dd * (rr - dd) * 3; tmp.z += dz / dd * (rr - dd) * 3; } }
      // 边界
      const rr = Math.hypot(pos.x, pos.z); if (rr > R - 2) { tmp.x -= pos.x / rr * (rr - R + 2) * 3; tmp.z -= pos.z / rr * (rr - R + 2) * 3; }
      f.vel.lerp(tmp, 1 - Math.exp(-dt * (chasing ? 3 : 1.4)));
      pos.addScaledVector(f.vel, dt);
      if (f.m3) { const lo = floorY(pos.x, pos.z) + 0.12, top = M3_H * f.scale * (1 - 0.5 * (f.swimK || 0)) + 0.3;
        pos.y = THREE.MathUtils.clamp(pos.y, lo, Math.max(lo, SURF - top)); if (f.sleep) pos.y = THREE.MathUtils.damp(pos.y, lo, 0.8, dt); }
      else pos.y = THREE.MathUtils.clamp(pos.y, 0.7, SURF - 0.7 * f.scale);
      if (best && best.position.distanceTo(pos) < 0.75 * f.scale + 0.3) {
        scene.remove(best); pellets.splice(pellets.indexOf(best), 1); f.happy = 1; f.ate++;
        if (f.m3 && f.mode !== 'shot' && !pellets.some(p => p.position.distanceTo(pos) < 4)) act(f, HAPPY[Math.random() * HAPPY.length | 0], 3);
        bubble(pos.clone().add(new THREE.Vector3(0, 0.6 * f.scale, 0)), 2); hooks.onEat && hooks.onEat(f);
      }
      }
      if (f.m3) {
        const v = Math.hypot(f.vel.x, f.vel.z);
        // 状态：一次性表演 > 游泳 > 原地表演 / 待机
        if (f.mode === 'shot') { f.shot -= dt; if (f.shot <= 0) f.mode = ''; }
        if (f.mode !== 'shot') {
          // 平时都是游泳姿态（慢下来也在原地划水），只有停下表演时才站起来
          const want = dozy && v < 0.8 ? 'idle' : f.rest > 0 && f.restAct && v < 0.8 ? f.restAct : 'swim';
          if (want !== f.curName) play(f, want, want === 'swim' || f.mode === 'swim' ? 0.5 : 0.6);
          f.mode = want === 'swim' ? 'swim' : 'stand';
        }
        if (f.acts.swim) f.acts.swim.timeScale = 0.55 + Math.min(v, 3) * 0.4;
        // 朝向：游的时候朝前进方向；停下来面向镜头
        // 游的时候身子也往镜头偏一点（卡通片的「侧身对观众」），配合转头，横着游也能看到正脸
        const camYaw = Math.atan2(camera.position.x - pos.x, camera.position.z - pos.z);
        let goalYaw = camYaw;
        if (f.mode === 'swim') { const vy = Math.atan2(f.vel.x, f.vel.z), df = Math.atan2(Math.sin(camYaw - vy), Math.cos(camYaw - vy));
          goalYaw = vy + THREE.MathUtils.clamp(df * 0.5, -0.8, 0.8);
          if (v < 0.6) goalYaw = camYaw; }   // 原地划水时正面对着镜头
        let dy = goalYaw - f.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
        f.yaw += dy * (1 - Math.exp(-dt * (f.mode === 'swim' ? 4 : 2.2)));
        f.holder.rotation.y = f.yaw;
        // 游泳：游泳动作本身是趴平的，只把身子前端微微抬起、头抬起来看镜头；站着时踩水上下浮
        const swimK = THREE.MathUtils.damp(f.swimK || 0, f.mode === 'swim' ? 1 : 0, 4, dt); f.swimK = swimK;
        f.ph += dt * (1.6 + v);
        f.g.position.y = Math.sin(f.ph) * 0.07 * (1 - swimK) + swimK * (SWIM_Y + Math.sin(f.ph * 2) * 0.04);
        f.holder.rotation.x = -SWIM_PITCH * swimK - 0.28 * (1 - swimK);   // 站着时身子微微后仰，脸朝上对着镜头
        if (!f.held) f.dangle = THREE.MathUtils.damp(f.dangle || 0, 0, 4, dt);
        if (f.dizzy > 0) f.dizzy -= dt;
        const thr = f.thrash || 0;   // 钓鱼：被钩住 / 吊出水面时拼命扭
        f.holder.rotation.z = Math.sin(f.ph * 0.5) * 0.04 * (1 - swimK) + (f.dangle || 0) + (f.dizzy > 0 ? Math.sin(t * 7) * 0.22 * Math.min(1, f.dizzy) : 0) + thr * (Math.sin(t * 17) * 0.38 + Math.sin(t * 7.3) * 0.2);
        if (thr) { f.holder.rotation.x += thr * Math.sin(t * 11.5) * 0.3; f.holder.rotation.y += thr * Math.sin(t * 9) * 0.5; }
        if (f.dizzy > 0 && !f.stars) { f.stars = makeStars(); f.root.add(f.stars); }
        if (f.stars) { f.stars.visible = f.dizzy > 0; f.stars.rotation.y += dt * 4; f.stars.position.y = M3_H + 0.1 + f.g.position.y; }
        if (f.happy > 0) f.happy -= dt * 0.8;
        f.mixer.update(dt);
        face(f, dt);
        // 尾迹：游得快、离水面近时，身后留下一串小涟漪
        f.wake = (f.wake || 0) - dt;
        if (f.mode === 'swim' && v > 0.9 && f.wake < 0 && pos.y + M3_H * f.scale * 0.6 > SURF - 1.6) {
          f.wake = 0.45; addRipple(pos.x - f.vel.x / v * 0.5, pos.z - f.vel.z / v * 0.5, 0.3); }
        // 游得越快头发、尾巴摆得越大，并往身后飘一点
        { const sv = f.swayU.value, sp = Math.min(v / 3, 1); sv.x += dt * (1 + sp * 1.5);
          sv.y = THREE.MathUtils.damp(sv.y, 0.032 + sp * 0.04 + (f.mode === 'shot' ? 0.015 : 0), 3, dt);
          sv.w = THREE.MathUtils.damp(sv.w, sp * 0.05, 3, dt); }
        f.holder.updateMatrixWorld(true);
        lookCam(f, f.sleep ? 0.12 : f.mode === 'shot' ? 0.75 : 1, f.mode === 'swim' ? 1.7 : 1.0);
        handsOff(f);
        f.shadow.position.y = (floorY(pos.x, pos.z) - pos.y) / f.scale + 0.05;
        if (f.ring) { f.ring.position.y = f.shadow.position.y + 0.01; f.ring.scale.setScalar(1 + Math.sin(t * 3) * 0.06); }
        f.nextBubble -= dt; if (f.nextBubble < 0) { f.nextBubble = rand(5, 12); tmp2.set(0, 2.1 * f.scale, 0).add(pos); bubble(tmp2, 2); }
        continue;
      }
      if (f.q) {
        const sp = f.vel.length();
        camRight.setFromMatrixColumn(camera.matrixWorld, 0);
        const side = f.vel.x * camRight.x + f.vel.z * camRight.z;
        f.flipCd = (f.flipCd || 0) - dt;
        if (Math.abs(side) > 0.6 && f.flipCd <= 0 && (side > 0 ? -1 : 1) !== f.flip) { f.flip = -f.flip; f.flipCd = 1.2; }
        f.ph += dt * (2.2 + sp * 1.6);
        const k = Math.max(f.happy, 0);
        if (f.happy > 0) f.happy -= dt * 0.8;
        const want = k > 0 && !f.ai ? 'A_1' : f.pose;
        if (f.sp.material.map !== qTexture(want)) f.sp.material.map = qTexture(want);
        f.sx = THREE.MathUtils.clamp((f.sx ?? f.flip) + Math.sign(f.flip - (f.sx ?? f.flip)) * dt * 7, -1, 1);
        const sq = 1 + Math.sin(f.ph * 2) * 0.025 + k * 0.12;
        f.sp.scale.set(1.62 * f.sx * (1 + k * 0.08), 2.08 * sq, 1);
        f.sp.material.rotation = Math.sin(f.ph) * 0.07 * (0.4 + Math.min(sp, 2) * 0.3);
        f.g.position.y = Math.sin(f.ph * 0.5) * 0.08 + k * Math.abs(Math.sin(k * 9)) * 0.35;
        f.shadow.position.y = -pos.y / f.scale + 0.04; f.shadow.material.opacity = 1;
        if (f.ring) { f.ring.position.y = f.shadow.position.y + 0.01; f.ring.scale.setScalar(1 + Math.sin(t * 3) * 0.06); }
        f.nextBubble -= dt; if (f.nextBubble < 0) { f.nextBubble = rand(5, 12);
          tmp2.set(0, 2.1 * f.scale, 0).add(pos); bubble(tmp2, 2); }
        continue;
      }
      // 朝向
      const sp = f.vel.length();
      if (sp > 0.05) {
        tmp2.copy(pos).add(f.vel); m4.lookAt(tmp2, pos, UP); q.setFromRotationMatrix(m4);
        const before = f.root.quaternion.clone();
        f.root.quaternion.slerp(q, 1 - Math.exp(-dt * 3));
        const tr = THREE.MathUtils.lerp(f.turn, before.angleTo(f.root.quaternion) / dt * Math.sign(f.vel.x * Math.cos(f.root.rotation.y) - f.vel.z * Math.sin(f.root.rotation.y)), 0.1);
        f.turn = Number.isFinite(tr) ? tr : 0;
      }
      f.ph += dt * (2.5 + sp * 2.2);
      f.tail.rotation.x = Math.sin(f.ph) * 0.45;
      f.g.rotation.x = Math.sin(f.ph - 0.6) * 0.05;
      f.g.rotation.z = THREE.MathUtils.clamp(-f.turn * 0.25, -0.4, 0.4);
      f.fins[0].rotation.z = 0.3 + Math.sin(f.ph * 0.7) * 0.25; f.fins[1].rotation.z = -0.3 - Math.sin(f.ph * 0.7) * 0.25;
      if (f.happy > 0) { f.happy -= dt * 1.2; const k = Math.max(f.happy, 0); f.g.scale.set(1 + k * 0.12, 1 - k * 0.1, 1 + k * 0.12); f.g.rotation.y = k * Math.PI * 2; }
      else f.g.rotation.y = 0;
      f.nextBubble -= dt; if (f.nextBubble < 0) { f.nextBubble = rand(5, 12);
        tmp2.set(0, 0, 1.2 * f.scale).applyQuaternion(f.root.quaternion).add(pos); bubble(tmp2, 2); }
    }

    // 镜头：鼠标视差 + 关注我的鱼
    if (focus) lookGoal.set(focus.root.position.x * focusK + lookOffsetX * 0.6 * (1 - focusK), focusK > 0.5 ? focus.root.position.y + 1.1 * focus.scale : 0.8, focus.root.position.z * focusK); // focusK=1：镜头对准这条鱼（特写、录视频）
    else lookGoal.set(lookOffsetX, 0.8, 0);
    look.lerp(lookGoal, 1 - Math.exp(-dt * 1.2));
    camera.position.set(camBase.x + look.x + mx * 1.6, camBase.y - my * 1.0, camBase.z + look.z * 0.6);
    zoom = THREE.MathUtils.damp(zoom, zoomGoal, 1.6, dt); if (zoom !== 1) camera.position.lerp(look, 1 - zoom);
    shakeAmt = Math.max(0, shakeAmt - dt * 2.2);
    if (shakeAmt > 0) { shakeV.set(Math.sin(t * 61), Math.sin(t * 47 + 1), Math.sin(t * 53 + 2)).multiplyScalar(shakeAmt * shakeAmt * 0.35); camera.position.add(shakeV); }
    camera.lookAt(look);
    for (const fn of hooks.ticks) fn(dt, t);
    rainStep(dt);

    if (LITE) { if (frameN % 120 === 0) scene.traverse(o => { if (o.castShadow && !o.isSkinnedMesh) o.castShadow = false; });
      if (frameN % 3 === 0) renderer.shadowMap.needsUpdate = true; frameN++; }
    renderer.render(scene, camera);
    hooks.frame && hooks.frame(t);
    requestAnimationFrame(step);
  }
  const HIDE = new URLSearchParams(location.search).get('hide') || '';
  if (HIDE.includes('water')) water.visible = false;
  if (HIDE.includes('caustic')) caustic.visible = false;
  if (HIDE.includes('wall')) wall.visible = false;
  requestAnimationFrame(step);

  function screenOf(f, out = {}) {
    tmp.copy(f.root.position); tmp.y += (f.q ? 2.45 : f.egg ? 1.2 : 1.75) * f.scale; tmp.project(camera);
    out.x = (tmp.x + 1) / 2 * innerWidth; out.y = (1 - tmp.y) / 2 * innerHeight; out.vis = tmp.z < 1; return out;
  }

  return {
    hooks, fishes, makeFish, removeFish, drop, bubble, screenOf, scene, water, caustic, camera,
    setFocus(f, k = 0.5) { focus = f; focusK = k; },
    setMouse(x, y) { setPointer(x, y); hasPointer.v = true; mx = x / innerWidth - 0.5; my = y / innerHeight - 0.5; },
    pick(x, y) { setPointer(x, y); return pickFish(); },
    pickZone(x, y) { setPointer(x, y); return pickZone(); },
    hold, moveHold, release, nudge, setHour, setRain(v) { rainGoal = v; }, get rain() { return rain; },
    addRipple, floorY, SURF, R, M3_H, renderer, play(f, name, fade, once) { play(f, name, fade, once); },
    shake(a) { shakeAmt = Math.max(shakeAmt, a); }, setZoom(z) { zoomGoal = z; }, get dpr() { return renderer.getPixelRatio(); }, setEgg, shakeEgg, grow(f, s) { f.scaleGoal = s; }, setSkin, get hour() { return hour; }, get night() { return nightU.value; },
    surfaceAt(x, y) { setPointer(x, y); return surfaceHit(); },
    act(f, name, dur) { act(f, name, dur); },
    portrait(f, size = 256) { return f.m3 && m3 ? portrait(f, size) : null; },
    snapshot(f, size = 640, solo = false) {
      if (f.m3) {
        const hid = solo ? fishes.filter(o => o !== f && o.root.visible) : []; hid.forEach(o => o.root.visible = false); // 给我的鱼单独拍一张近景：临时机位渲染到画布，裁中间方块
        const W = canvas.width, H = canvas.height, cam = new THREE.PerspectiveCamera(30, W / H, 0.1, 100);
        const p = f.root.position, h = M3_H * f.scale * ((f.mdl && MODELS[f.mdl.key]?.h) || 1), fy = f.yaw; // 成年版更高，机位跟着拉远
        const c0 = new THREE.Vector3(p.x, p.y + f.g.position.y * f.scale + h * 0.52, p.z);
        cam.position.set(c0.x + Math.sin(fy) * h * 1.85, c0.y + h * 0.3, c0.z + Math.cos(fy) * h * 1.85); cam.lookAt(c0);
        const wv = water.visible; water.visible = false; renderer.render(scene, cam); water.visible = wv;
        const c = document.createElement('canvas'); c.width = c.height = size; const m = Math.min(W, H);
        c.getContext('2d').drawImage(canvas, (W - m) / 2, (H - m) / 2, m, m, 0, 0, size, size);
        hid.forEach(o => o.root.visible = true); renderer.render(scene, camera); return c;
      }
      const s = screenOf(f); const dpr = renderer.getPixelRatio();
      const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d');
      let cx = s.x, cy = s.y + 50, half = 190;
      if (f.q) { const top = screenOf(f, {}); tmp.copy(f.root.position); tmp.y += f.g.position.y * f.scale; tmp.project(camera);
        const footY = (1 - tmp.y) / 2 * innerHeight, footX = (tmp.x + 1) / 2 * innerWidth, h = Math.max(footY - top.y, 40);
        cx = footX; cy = footY - h * 0.42; half = h * 0.62; }
      g.drawImage(canvas, (cx - half) * dpr, (cy - half) * dpr, half * 2 * dpr, half * 2 * dpr, 0, 0, size, size);
      const img = f.q && qTexture(f.pose).image;
      if (img && img.width) { // 立绘用原图重画，避免屏幕像素放大发糊
        g.fillStyle = 'rgba(238,243,238,.55)'; g.fillRect(0, 0, size, size);
        const ih = size * 0.8, iw = ih * img.width / img.height;
        g.save(); g.translate(size / 2, size * 0.9); if (f.flip < 0) g.scale(-1, 1); g.drawImage(img, -iw / 2, -ih, iw, ih); g.restore(); }
      return c;
    },
  };
}

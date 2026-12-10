// Wanhelp 鱼塘 · 钓鱼
// 玩法参考：动物森友会（浮漂先轻点几下，猛地一沉才收竿）、Stardew / 猫猫钓游记（拉扯时看张力条）、
// Webfishing / Dredge（鱼会跃出水面挣扎，钓上来吊在线上乱扭，滴水）。
// 流程：抛竿 → 等鱼 → 轻啄 → 咬钩（限时收竿）→ 拉扯（按住收线，鱼冲刺时松手，张力别爆、也别全松）→ 吊出水面挣扎 → 放生 / 收进鱼篓
import * as THREE from 'three';
import { sfx, initAudio } from './sfx.js?v=3';
import { t as tr, EN, fanLine } from './i18n.js?v=2';
import { track } from './track.js?v=1';

const IDLE_TIP = '点水面抛竿 · 按住拖动可以甩竿 · 冒泡的地方鱼多';
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
const clamp = THREE.MathUtils.clamp, damp = THREE.MathUtils.damp;

// ───── 鱼种（全部程序化建模）─────
// w：出现权重；str：力气；cm：尺寸范围；rar：稀有度 1–4；night：只在夜里；erratic：乱窜
export const SPECIES = [
  { key: 'crucian', name: '小鲫鱼', w: 30, str: 0.55, cm: [9, 22], rar: 1, body: '#9aa48a', belly: '#e9e4c8', fin: '#7d8a6e', shape: [1, 0.42, 0.3],
    desc: '塘里最常见的打工仔，每天准时上班。', hint: '到处都有' },
  { key: 'tilapia', name: '罗非鱼', w: 24, str: 0.7, cm: [15, 34], rar: 1, body: '#6f7f86', belly: '#c9d3cf', fin: '#5a6a70', shape: [1, 0.48, 0.3], stripes: '#55656b',
    desc: '自称「非洲来的外劳」，力气大，脾气好。', hint: '到处都有' },
  { key: 'loach', name: '泥鳅', w: 14, str: 0.6, cm: [10, 20], rar: 2, body: '#8a7650', belly: '#cbb98a', fin: '#6d5c3c', shape: [1.5, 0.22, 0.2], erratic: true, spots: '#4d3f25',
    desc: '滑不溜手，钓它的时候线会乱跳。', hint: '咬钩后会乱窜' },
  { key: 'koi', name: '锦鲤', w: 9, str: 0.8, cm: [25, 55], rar: 2, body: '#f4f1ea', belly: '#ffffff', fin: '#f6d8c4', shape: [1, 0.4, 0.3], patches: '#e8542b',
    desc: '传说钓到会接到大单。塘主说是他养的，要收费。', hint: '白身红斑，运气好才见' },
  { key: 'puffer', name: '河豚', w: 6, str: 0.65, cm: [12, 26], rar: 3, body: '#d9c27a', belly: '#f6efd2', fin: '#b9a25a', shape: [0.8, 0.62, 0.62], spots: '#8b7a3a', puff: true,
    desc: '一拎出水就气鼓鼓。别戳，会更鼓。', hint: '出水会鼓起来' },
  { key: 'pleco', name: '清道夫', w: 7, str: 1.05, cm: [28, 50], rar: 3, body: '#4a4338', belly: '#7a6f5c', fin: '#3a342b', shape: [1.2, 0.34, 0.36], spots: '#2a251e',
    desc: '塘里的清洁组主管，劲大，很难拉。', hint: '力气最大的常客' },
  { key: 'glow', name: '夜光鱼', w: 8, str: 0.75, cm: [14, 30], rar: 3, body: '#3aa8a0', belly: '#bff5ea', fin: '#7ff0e0', shape: [1.1, 0.36, 0.26], night: true, glow: '#5fffe6',
    desc: '只在夜班出没，身上会发光，像冷气机的指示灯。', hint: '只在夜里出现' },
  { key: 'crab', name: '小螃蟹', w: 6, str: 0.5, cm: [5, 12], rar: 2, crab: true, body: '#e06a3b', belly: '#f2a77c', fin: '#c5522a',
    desc: '横着上岸，夹着钩子不放。', hint: '会夹住鱼钩' },
  { key: 'catfish', name: '塘角鱼', w: 10, str: 0.85, cm: [18, 40], rar: 2, body: '#3d3a36', belly: '#8d8577', fin: '#2e2b28', shape: [1.35, 0.3, 0.3], barbels: true, nightK: 2.2,
    desc: '香港塘边老面孔，胡须长，夜里特别精神。', hint: '夜里更容易遇到' },
  { key: 'goldfish', name: '金鱼', w: 7, str: 0.45, cm: [6, 15], rar: 2, body: '#f07a2a', belly: '#ffd08a', fin: '#f6a35c', shape: [0.85, 0.6, 0.42], tailK: 1.9,
    desc: '不知道谁从旺角金鱼街放生的，尾巴比身子还大。', hint: '尾巴很大很飘' },
  { key: 'aircon', name: '冷气鱼', w: 3.5, str: 0.9, cm: [20, 38], rar: 3, body: '#eef5f8', belly: '#ffffff', fin: '#7cc3e6', shape: [1.1, 0.44, 0.3], vents: '#9fb4bf', glow: '#bfe9ff',
    desc: 'Wanhelp 冷气清洗组的吉祥物。身上有出风口，摸起来凉凉的。', hint: '白色带条纹，冷冰冰' },
  { key: 'golden', name: '金龙鱼', w: 1.2, str: 1.2, cm: [40, 80], rar: 4, body: '#f2c14e', belly: '#fff1b8', fin: '#e8a020', shape: [1.25, 0.38, 0.26], glow: '#ffcf4a', shiny: true,
    desc: '塘主的镇塘之宝。钓到记得别告诉他。', hint: '传说级，极少出现' },
];
export const JUNK = [
  { key: 'slipper', name: '旧拖鞋', junk: true, rar: 0, desc: '一只蓝白拖。另一只还在塘底。', hint: '杂物' },
  { key: 'can', name: '汽水罐', junk: true, rar: 0, desc: '柠檬茶，已经喝完了。谁扔的？', hint: '杂物' },
  { key: 'filter', name: '冷气滤网', junk: true, rar: 0, desc: '阿鲸洗完冷气忘了收。脏得发灰。', hint: '杂物' },
  { key: 'helmet', name: '安全帽', junk: true, rar: 0, desc: '装修组的黄色安全帽，里面住了一只田螺。', hint: '杂物' },
  { key: 'driver', name: '师傅的螺丝刀', junk: true, rar: 0, desc: '装衣柜组找了一整天的那把。', hint: '杂物' },
];
// 英文模式：鱼种名字 / 介绍 / 提示直接换成英文（存档、图鉴、委托都按 key，不受影响）
if (EN) for (const s of [...SPECIES, ...JUNK]) { s.name = tr(s.name); s.desc = tr(s.desc); s.hint = tr(s.hint); }
export const ALL = [...SPECIES, ...JUNK];

// 给一个 BufferGeometry 按高度上色（背深肚浅）
function tint(geo, top, bottom) {
  const c1 = new THREE.Color(top), c2 = new THREE.Color(bottom), pos = geo.attributes.position, col = [];
  geo.computeBoundingBox(); const { min, max } = geo.boundingBox;
  for (let i = 0; i < pos.count; i++) { const k = clamp((pos.getY(i) - min.y) / (max.y - min.y || 1), 0, 1); const c = c2.clone().lerp(c1, THREE.MathUtils.smoothstep(k, 0.25, 0.7)); col.push(c.r, c.g, c.b); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return geo;
}
const eyeGeo = new THREE.SphereGeometry(0.075, 10, 8), eyeMat = new THREE.MeshBasicMaterial({ color: '#111' });
const glintGeo = new THREE.SphereGeometry(0.025, 6, 5), glintMat = new THREE.MeshBasicMaterial({ color: '#fff' });

// 鱼的模型：长度 1（头朝 +x），尾巴单独一组好摆动
function buildFish(sp) {
  const g = new THREE.Group(); g.userData.sp = sp;
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: sp.shiny ? 0.5 : 0.05 });
  if (sp.glow) { mat.emissive = new THREE.Color(sp.glow); mat.emissiveIntensity = sp.night ? 0.55 : 0.25; }
  const finMat = new THREE.MeshStandardMaterial({ color: sp.fin, roughness: 0.6, side: THREE.DoubleSide, transparent: true, opacity: 0.92 });
  if (sp.crab) return buildCrab(sp, g);
  const [L, H, W] = sp.shape;
  const bodyGeo = tint(new THREE.SphereGeometry(0.5, 28, 18), sp.body, sp.belly);
  bodyGeo.scale(L, H, W); // 长 L、高 H、宽 W 的椭球
  // 头圆尾尖：x<0 的一半往尾巴收
  { const p = bodyGeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); if (x < 0) { const k = 1 + x / (L * 0.5) * 0.45; p.setY(i, p.getY(i) * k); p.setZ(i, p.getZ(i) * k); } } p.needsUpdate = true; bodyGeo.computeVertexNormals(); }
  const body = new THREE.Mesh(bodyGeo, mat); body.castShadow = true; g.add(body); g.userData.body = body;
  // 花纹：斑块 / 条纹 / 斑点，用小的扁球贴在身上
  const deco = (color, list) => { const m = new THREE.MeshStandardMaterial({ color, roughness: 0.5 }); for (const [x, y, z, s, sx] of list) {
    const d = new THREE.Mesh(new THREE.SphereGeometry(s, 12, 8), m); d.scale.set(sx || 1.3, 1, 0.35); d.position.set(x, y, z); body.add(d); const d2 = d.clone(); d2.position.z = -z; body.add(d2); } };
  if (sp.patches) deco(sp.patches, [[0.22, 0.1, W * 0.42, 0.13], [-0.05, 0.13, W * 0.38, 0.15, 1.6], [-0.28, 0.04, W * 0.3, 0.09]]);
  if (sp.stripes) deco(sp.stripes, [[0.12, 0.02, W * 0.47, 0.05, 0.4], [-0.02, 0.02, W * 0.47, 0.055, 0.4], [-0.16, 0.02, W * 0.42, 0.05, 0.4]]);
  if (sp.vents) deco(sp.vents, [0.12, 0.06, 0, -0.06].map(y => [0.02, y, W * 0.44, 0.02, 9]));
  if (sp.spots) { const L2 = []; for (let i = 0; i < 6; i++) L2.push([rand(-0.35, 0.3) * L, rand(0, H * 0.4), W * 0.43, 0.035, 1]); deco(sp.spots, L2); }
  // 眼睛
  for (const s of [1, -1]) { const e = new THREE.Mesh(eyeGeo, eyeMat); e.position.set(L * 0.33, H * 0.12, s * W * 0.36); g.add(e);
    const gl = new THREE.Mesh(glintGeo, glintMat); gl.position.set(L * 0.36, H * 0.16, s * W * 0.42); g.add(gl); }
  // 尾巴（三角形，在 tail 组里摆）
  const tail = new THREE.Group(); tail.position.x = -L * 0.46; g.add(tail); g.userData.tail = tail;
  const ts = new THREE.Shape(); ts.moveTo(0, 0); ts.lineTo(-0.38, 0.28); ts.quadraticCurveTo(-0.28, 0, -0.38, -0.28); ts.lineTo(0, 0);
  const tm = new THREE.Mesh(new THREE.ShapeGeometry(ts), finMat); tm.scale.setScalar(Math.max(0.7, H * 1.6) * (sp.tailK || 1)); if (sp.tailK) tm.scale.x *= 1.25; tail.add(tm);
  if (sp.barbels) { const bm = new THREE.MeshStandardMaterial({ color: sp.fin, roughness: 0.7 }); for (const s of [1, -1]) for (const k of [0, 1]) {
    const pts = [0, 1, 2, 3].map(i => new THREE.Vector3(L * 0.48 + i * 0.07, -H * 0.05 - i * 0.04 * (k + 1), s * (W * 0.18 + i * 0.07 * (k ? 1.4 : 0.8))));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, 0.012, 4), bm)); } }
  // 背鳍、胸鳍
  const ds = new THREE.Shape(); ds.moveTo(0.15, 0); ds.quadraticCurveTo(0, 0.2, -0.2, 0.16); ds.lineTo(-0.22, 0); ds.lineTo(0.15, 0);
  const dorsal = new THREE.Mesh(new THREE.ShapeGeometry(ds), finMat); dorsal.position.set(0, H * 0.42, 0); dorsal.scale.setScalar(Math.max(0.6, H * 1.5)); g.add(dorsal);
  const pecs = []; for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.ShapeGeometry(ds), finMat); p.scale.setScalar(0.45); p.position.set(L * 0.12, -H * 0.12, s * W * 0.4); p.rotation.set(s * 1.2, 0, -2.5); g.add(p); pecs.push(p); }
  g.userData.pecs = pecs;
  // 河豚：鼓起来用的刺
  if (sp.puff) { const sm = new THREE.MeshStandardMaterial({ color: sp.fin }); const spikes = new THREE.Group(); spikes.visible = false;
    for (let i = 0; i < 26; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.12, 5), sm); const v = new THREE.Vector3().randomDirection(); v.x *= 0.8;
      c.position.copy(v).multiplyScalar(0.36); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v); spikes.add(c); }
    g.add(spikes); g.userData.spikes = spikes; }
  return g;
}
function buildCrab(sp, g) {
  const mat = new THREE.MeshStandardMaterial({ color: sp.body, roughness: 0.55 });
  const shell = new THREE.Mesh(tint(new THREE.SphereGeometry(0.4, 20, 12), sp.body, sp.belly), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }));
  shell.scale.set(1, 0.45, 0.8); shell.castShadow = true; g.add(shell); g.userData.body = shell;
  for (const s of [1, -1]) {
    const claw = new THREE.Group(); claw.position.set(0.3, 0.05, s * 0.32); g.add(claw);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.3, 6), mat); arm.rotation.z = -1.2; arm.position.x = 0.1; claw.add(arm);
    const pin = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), mat); pin.scale.set(1.3, 0.8, 0.7); pin.position.set(0.26, 0.08, 0); claw.add(pin);
    (g.userData.claws ||= []).push(claw);
    for (let i = 0; i < 3; i++) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.36, 5), mat); leg.position.set(-0.1 + i * 0.13 - 0.1, -0.05, s * 0.36); leg.rotation.x = s * 1.0; g.add(leg); (g.userData.legs ||= []).push(leg); }
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.14, 5), mat); stalk.position.set(0.25, 0.2, s * 0.09); g.add(stalk);
    const e = new THREE.Mesh(eyeGeo, eyeMat); e.position.set(0.25, 0.28, s * 0.09); g.add(e);
  }
  return g;
}
function buildJunk(j) {
  const g = new THREE.Group(); g.userData.sp = j;
  const M = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 });
  if (j.key === 'slipper') { const sole = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.36), M('#3c6fb8')); g.add(sole);
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.05, 6, 14, Math.PI), M('#f2f2f2')); strap.rotation.y = Math.PI / 2; strap.position.x = 0.18; g.add(strap); }
  if (j.key === 'can') { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.5, 16), new THREE.MeshStandardMaterial({ color: '#e8c33a', metalness: 0.6, roughness: 0.35 })); c.rotation.z = Math.PI / 2; g.add(c);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.162, 0.162, 0.2, 16), M('#2f8a4a')); band.rotation.z = Math.PI / 2; g.add(band); }
  if (j.key === 'filter') { const f = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.04, 0.5), M('#8d9290')); g.add(f);
    for (let i = -3; i <= 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.05, 0.5), M('#5d625f')); b.position.x = i * 0.11; g.add(b); } }
  if (j.key === 'helmet') { const h = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), M('#f2c12e')); g.add(h);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.03, 20), M('#e3b021')); brim.position.set(0.05, 0, 0); g.add(brim);
    const ridge = new THREE.Mesh(new THREE.TorusGeometry(0.325, 0.03, 6, 24, Math.PI), M('#e3b021')); ridge.rotation.y = Math.PI / 2; g.add(ridge);
    const snail = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.035, 6, 10), M('#7a5a3a')); snail.position.set(-0.05, 0.08, 0.27); g.add(snail); }
  if (j.key === 'driver') { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.36, 10), M('#e5542b')); h.rotation.z = Math.PI / 2; h.position.x = -0.2; g.add(h);
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.5, 8), new THREE.MeshStandardMaterial({ color: '#c9ccd0', metalness: 0.8, roughness: 0.3 })); s.rotation.z = Math.PI / 2; s.position.x = 0.22; g.add(s); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

// ───── 缩略图：单独一个小渲染器，把模型拍成图（图鉴、收获卡片用）─────
const thumbs = {}; let tR = null, tScene, tCam;
// 收进鱼篓换鱼票：稀有度为主，个头和完美收线加成
export function priceOf(c) {
  if (!c) return 0; if (c.npc) return Math.round((c.npc.boss ? 40 : c.npc.mine ? 8 : 15) * (c.perfect ? 1.3 : 1)); const sp = c.sp; if (sp.junk) return 2;
  const sz = sp.cm ? (c.cm - sp.cm[0]) / Math.max(1, sp.cm[1] - sp.cm[0]) : 0.5;
  return Math.round((4 + sp.rar * sp.rar * 4) * (0.75 + Math.max(0, Math.min(1, sz)) * 0.5) * (c.perfect ? 1.3 : 1));
}
export function fishThumb(key, w = 240, h = 150) {
  const ck = key + ':' + w; if (thumbs[ck]) return thumbs[ck];
  const sp = ALL.find(s => s.key === key); if (!sp) return '';
  try {
    if (!tR) { const cv = document.createElement('canvas'); tR = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, preserveDrawingBuffer: true });
      tR.setPixelRatio(1); tR.toneMapping = THREE.ACESFilmicToneMapping; tR.toneMappingExposure = 1.05; tR.setClearColor(0, 0);
      tScene = new THREE.Scene(); tScene.add(new THREE.HemisphereLight('#ffffff', '#9fb3a6', 2.2)); const dl = new THREE.DirectionalLight('#ffffff', 2); dl.position.set(1.5, 3, 4); tScene.add(dl);
      tCam = new THREE.PerspectiveCamera(28, 1.6, 0.1, 20); tCam.position.set(0.1, 0.42, 2.35); tCam.lookAt(0, 0, 0); }
    tR.setSize(w, h, false); tCam.aspect = w / h; tCam.updateProjectionMatrix();
    const m = sp.junk ? buildJunk(sp) : buildFish(sp);
    if (sp.crab) { m.rotation.set(0.5, -Math.PI / 2 + 0.5, 0); m.scale.setScalar(1.25); }
    else if (sp.junk) { m.rotation.set(0.5, 0.5, 0.15); m.scale.setScalar(1.05); }
    else { const L = sp.shape[0]; m.scale.setScalar(Math.min(1.25, 1.5 / L)); m.rotation.set(0.12, -0.25, 0.08); if (m.userData.tail) m.userData.tail.rotation.y = 0.35; }
    tScene.add(m); tR.render(tScene, tCam); thumbs[ck] = tR.domElement.toDataURL('image/png'); tScene.remove(m);
    m.traverse(o => { if (o.isMesh) { o.geometry !== eyeGeo && o.geometry !== glintGeo && o.geometry.dispose(); } });
  } catch (e) { thumbs[ck] = ''; }
  return thumbs[ck];
}

// ───── 主体 ─────
export function createFishing(pond, ui) {
  // 钓鱼里的提示、气泡都是写死的中文：在出口统一过一遍字典（英文再过一遍不变）
  { const toast0 = ui.toast, say0 = ui.say; ui = { ...ui, toast: m => toast0(tr(m)), say: (f, m, ms) => say0(f, tr(m), ms) }; }
  const NN = f => (ui.npcName ? ui.npcName(f) : f.name);
  const { scene, camera, SURF, R } = pond;
  const root = new THREE.Group(); root.visible = false; scene.add(root);

  // 鱼竿：一节一节的锥管，按张力弯
  const rodMat = new THREE.MeshStandardMaterial({ color: '#1F6E43', roughness: 0.4, metalness: 0.2 });
  const gripMat = new THREE.MeshStandardMaterial({ color: '#17201A', roughness: 0.8 });
  const tipMat = new THREE.MeshStandardMaterial({ color: '#C9F55A', roughness: 0.4 });
  const SEG = 8, rodSegs = [];
  for (let i = 0; i < SEG; i++) { const r0 = 0.1 * (1 - i / SEG) + 0.018, r1 = 0.1 * (1 - (i + 1) / SEG) + 0.018;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, 1, 8), i < 2 ? gripMat : i === SEG - 1 ? tipMat : rodMat); root.add(m); rodSegs.push(m); }
  const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 16), new THREE.MeshStandardMaterial({ color: '#C9F55A', roughness: 0.4, metalness: 0.3 })); root.add(reel);
  const reelHandle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.22), gripMat); reel.add(reelHandle); reelHandle.position.set(0.1, 0.08, 0);
  // 鱼线
  const lineMat = new THREE.MeshBasicMaterial({ color: '#f5f5f0', transparent: true, opacity: 0.9 });
  let lineMesh = null; const LP = 28;
  // 浮漂
  const bob = new THREE.Group();
  { const top = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#e5402b', roughness: 0.35 }));
    const bot = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35 }));
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.28, 6), new THREE.MeshStandardMaterial({ color: '#17201A' })); stick.position.y = 0.26;
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ color: '#C9F55A' })); tip.position.y = 0.4;
    bob.add(top, bot, stick, tip); bob.traverse(o => o.isMesh && (o.castShadow = true)); }
  bob.visible = false; scene.add(bob);
  // 水花粒子（小白球，受重力，落回水面就消失）
  const dropGeo = new THREE.SphereGeometry(0.06, 6, 5), dropMat = new THREE.MeshStandardMaterial({ color: '#e8f6ff', roughness: 0.1, transparent: true, opacity: 0.85 });
  const drops = [];
  function splash(p, n = 14, power = 1, up = 1) {
    for (let i = 0; i < n; i++) { const m = new THREE.Mesh(dropGeo, dropMat); m.position.copy(p); const a = Math.random() * Math.PI * 2, s = rand(0.8, 2.4) * power;
      m.userData.v = new THREE.Vector3(Math.cos(a) * s, rand(3, 6.5) * power * up, Math.sin(a) * s); m.scale.setScalar(rand(0.6, 1.4)); scene.add(m); drops.push(m); }
  }
  function drip(p, n = 1) { for (let i = 0; i < n; i++) { const m = new THREE.Mesh(dropGeo, dropMat); m.position.copy(p).add(new THREE.Vector3(rand(-0.15, 0.15), 0, rand(-0.15, 0.15)));
    m.userData.v = new THREE.Vector3(rand(-0.3, 0.3), rand(-0.5, 0.3), rand(-0.3, 0.3)); m.scale.setScalar(rand(0.4, 0.8)); scene.add(m); drops.push(m); } }
  // 白色泡沫尾迹（拉扯时鱼在水下游过的地方）
  const foamGeo = new THREE.CircleGeometry(0.16, 10), foams = [];
  function foam(x, z, s = 1) { const m = new THREE.Mesh(foamGeo, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.75, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(x + rand(-0.12, 0.12), SURF + 0.02, z + rand(-0.12, 0.12)); m.scale.setScalar(s * rand(0.7, 1.3)); m.renderOrder = 2; m.userData.k = 0; scene.add(m); foams.push(m); }
  // 稀有鱼的金粉
  const sparkGeo = new THREE.OctahedronGeometry(0.07, 0), sparks = [];
  function sparkle(p, n = 24, color = '#ffd35a') { const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending });
    for (let i = 0; i < n; i++) { const m = new THREE.Mesh(sparkGeo, mat.clone()); m.position.copy(p); m.userData.v = new THREE.Vector3().randomDirection().multiplyScalar(rand(1.5, 4.5)); m.userData.v.y += 2; m.userData.k = 0; m.userData.life = rand(0.8, 1.5); scene.add(m); sparks.push(m); } }
  const flashEl = document.createElement('div'); flashEl.className = 'fishflash'; document.body.appendChild(flashEl);
  function flash(color = '#fff') { flashEl.style.background = color; flashEl.classList.remove('go'); void flashEl.offsetWidth; flashEl.classList.add('go'); }
  let slowT = 0;
  // 鱼群冒泡点：水面冒泡的位置，抛到附近咬钩快、稀有鱼多；每 35–60 秒换个地方
  const bubGeo = new THREE.SphereGeometry(0.1, 10, 8), bubMat = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#bfe9ff', emissiveIntensity: 0.35, roughness: 0.05, transparent: true, opacity: 0.9 }), bubs = [];
  let rushT = 0, rushCd = rand(240, 420);
  const hot = { pos: new THREE.Vector3(), t: 0, life: 0, used: false };
  function moveHot() { const a = rand(0, Math.PI * 2), r = rand(2.5, R - 3.5); hot.pos.set(Math.cos(a) * r - 1, SURF, Math.sin(a) * r * 0.65 - 0.5); hot.t = 0; hot.life = rushT > 0 ? rand(10, 16) : rand(35, 60); hot.used = false; }
  // 鱼群：几条小鱼影绕着冒泡点游
  const school = new THREE.Group(); scene.add(school); school.visible = false;
  const schMat = new THREE.MeshBasicMaterial({ color: '#21463a', transparent: true, opacity: 0, depthWrite: false });
  for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.CircleGeometry(0.5, 14), schMat); m.rotation.x = -Math.PI / 2; m.userData = { a: i / 6 * Math.PI * 2 + rand(-0.3, 0.3), r: rand(0.45, 1.0), w: rand(0.5, 0.9) * (i % 2 ? 1 : -1), s: rand(0.36, 0.55) }; m.scale.set(m.userData.s, m.userData.s * 0.4, 1); m.renderOrder = 1; school.add(m); }
  moveHot();
  const nearHot = (x, z) => !hot.used && Math.hypot(x - hot.pos.x, z - hot.pos.z) < 1.8;
  // 水下的鱼影（等鱼靠近浮漂、拉扯时用）
  const shadowMat = new THREE.MeshBasicMaterial({ color: '#1d3a30', transparent: true, opacity: 0, depthWrite: false });
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.5, 20), shadowMat); shadow.rotation.x = -Math.PI / 2; shadow.renderOrder = 1; scene.add(shadow);

  // HUD
  const hud = document.createElement('div'); hud.className = 'fishhud hidden';
  hud.innerHTML = `<div class="fh-tip mono" id="fhTip"></div>
    <div class="fh-fight hidden" id="fhFight">
      <div class="fh-row"><span class="mono">${tr('张力')}</span><div class="fh-bar ten"><i class="safe"></i><i class="danger"></i><b id="fhTen"></b></div></div>
      <div class="fh-row"><span class="mono">${tr('距离')}</span><div class="fh-bar prog"><b id="fhProg"></b><em id="fhIcon">🐟</em><u>${tr('岸')}</u></div></div>
      <div class="fh-help mono" id="fhHelp">${tr('按住 收线 · 鱼冲的时候松手')}</div>
    </div>
    <div class="fh-alert" id="fhAlert">!</div><div class="fh-rush mono" id="fhRush"></div>`;
  document.body.appendChild(hud);
  const $h = id => hud.querySelector('#' + id);
  const card = document.createElement('div'); card.className = 'catchcard hidden'; document.body.appendChild(card);

  // 状态
  let on = false, st = 'off', tSt = 0, holding = false;
  function startRush() { rushT = 60; rushCd = rand(240, 420); moveHot(); hot.life = 14; $h('fhRush').classList.add('on'); sfx.win(2); pond.shake(0.2); ui.onRush && ui.onRush(true); cheer(['鱼汛来了！', '快快快，鱼都出来了！'], 1); }
  const bobPos = new THREE.Vector3(), bobGoal = new THREE.Vector3(), castFrom = new THREE.Vector3();
  let biteWin = 0, nibbles = 0, nextNib = 0, catchObj = null, prey = null, npc = null;
  let p = 0, T = 0, run = 0, runT = 0, runDir = 1, calmT = 0, slackT = 0, leapT = 0, fightT = 0, tickT = 0, strainT = 0;
  const fishPos = new THREE.Vector3(), fishVel = new THREE.Vector3(), shore = new THREE.Vector3(), startPos = new THREE.Vector3();
  const hang = new THREE.Vector3(), hangV = new THREE.Vector3();
  let dangle = { a: 0, v: 0, b: 0, bv: 0 }, flop = 0, flopT = 0;
  const tip = new THREE.Vector3(), base = new THREE.Vector3(), tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
  const ray = new THREE.Raycaster(); const ndc = new THREE.Vector2();
  // 甩竿：拖动时竿梢跟着手（弹簧），松手回弹；空竿时浮漂吊在竿梢摆，钓上来时猎物跟着甩（单摆受竿梢加速度驱动）
  const sw = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 }; let drag = null, whooshCd = 0, teaseCd = 0, teaseN = 0, wasBig = false;
  const tipPrev = new THREE.Vector3(), tipVel = new THREE.Vector3(), tipAcc = new THREE.Vector3(), camR = new THREE.Vector3(), camU = new THREE.Vector3();
  const idleP = { a: 0, v: 0, b: 0, bv: 0 }, IDLE_L = 1.1;
  function pend(P, L, dt) { // 竿梢加速度推动单摆：横向加速度推 a，纵深推 b，上下加速度改变等效重力
    const g = Math.max(2, 9.8 + clamp(tipAcc.y, -60, 60)), ax = clamp(tipAcc.x, -80, 80), az = clamp(tipAcc.z, -80, 80);
    P.v += (-g / L * Math.sin(P.a) - ax / L * Math.cos(P.a)) * dt; P.bv += (-g / L * Math.sin(P.b) - az / L * Math.cos(P.b)) * dt;
    P.v = clamp(P.v, -16, 16); P.bv = clamp(P.bv, -12, 12); P.a += P.v * dt; P.b += P.bv * dt; }

  function tipText(s) { $h('fhTip').textContent = tr(s); $h('fhTip').classList.toggle('on', !!s); }
  function alertOn(v, txt = '!') { const a = $h('fhAlert'); a.textContent = txt; a.classList.toggle('on', v); }
  function rodPoint(x, y, dist, out) { ndc.set(x, y); ray.setFromCamera(ndc, camera); return out.copy(ray.ray.origin).addScaledVector(ray.ray.direction, dist); }
  const narrow = () => innerWidth < 820;

  function set(s) { st = s; tSt = 0; }
  function enter() {
    if (on) return; on = true; root.visible = true; hud.classList.remove('hidden'); initAudio();
    set('idle'); tipText(IDLE_TIP); document.body.classList.add('fishing'); tipPrev.set(0, 0, 0); tipVel.set(0, 0, 0); idleP.a = idleP.v = idleP.b = idleP.bv = 0;
  }
  function exit() {
    if (!on) return; if (st === 'fight' || st === 'landed' || st === 'yank') return ui.toast('先把手上这条处理完');
    on = false; root.visible = false; bob.visible = false; hud.classList.add('hidden'); card.classList.add('hidden'); cleanupCatch(true);
    if (lineMesh) lineMesh.visible = false; set('off'); const cp = ui.companion && ui.companion(); if (cp) cp.watch = null; document.body.classList.remove('fishing'); pond.setZoom(1); pond.setFocus(ui.focusDefault());
  }

  // 选这一竿会钓到什么
  function cheer(lines, chance = 1) { const c = ui.companion && ui.companion(); if (c && !c.hooked && !c.sleep && Math.random() < chance) ui.say(c, pick(lines), 1800); }
  function rollCatch(isHot, bait = {}) {
    if (isHot || bait.twice) { const a = rollCatch(false, { ...bait, twice: false }), b = rollCatch(false, { ...bait, twice: false }); const rr = x => x.npc ? 2.5 : x.sp.junk ? 0 : x.sp.rar; return rr(a) >= rr(b) ? a : b; }
    // 兜底：上一竿没收干净、还挂着 hooked 的大肥鱼放回去，不然它再也钓不到
    for (const f of pond.fishes) if (f.hooked && f !== npc) release(f);
    const night = pond.night > 0.5, fishes = pond.fishes.filter(f => f.m3 && !f.egg && !f.visitor && !f.held && !f.falling && !f.hooked && !f.home);
    const mine = fishes.find(f => f.mine), boss = fishes.find(f => f.boss), npcs = fishes.filter(f => !f.mine && !f.boss);
    const r = Math.random();
    if (boss && r < 0.05) return { npc: boss };
    if (mine && r < 0.14) return { npc: mine };
    if (npcs.length && r < 0.5) return { npc: pick(npcs) };
    if (Math.random() < (bait.junk ?? 0.1)) return { sp: pick(JUNK) };
    const wet = pond.rain > 0.5, RAINK = { catfish: 1.8, loach: 1.6 };
    const pool = SPECIES.filter(s => !s.night || night || bait.night), wt = s => s.w * (night ? (s.night ? 2.5 : s.nightK || 1) : 1) * ((bait.boost && bait.boost[s.key]) || 1) * ((wet && RAINK[s.key]) || 1);
    let w = Math.random() * pool.reduce((n, s) => n + wt(s), 0);
    for (const s of pool) { w -= wt(s); if (w <= 0) return { sp: s }; }
    return { sp: pool[0] };
  }

  // 抛竿
  function cast(x, z) {
    if (st !== 'idle') return; initAudio(); sfx.cast();
    bobGoal.set(x, SURF, z); castFrom.copy(bob.visible ? bob.position : tip); bobPos.copy(tip); bob.visible = true; set('cast'); tipText('');
  }
  // 收竿：咬钩窗口内成功，否则吓跑 / 空竿
  function strike() {
    if (st === 'wait' || st === 'approach') { if (npc) { release(npc); npc = null; } reelIn('还没鱼咬钩…'); return; }
    if (st === 'nibble') { sfx.lose(); spook('太早了，鱼被吓跑了'); return; }
    if (st === 'bite') { sfx.hook(); startFight(); return; }
  }
  function spook(msg) { addR(bobPos, 1.2); shadowMat.opacity = 0; prey = null; npc && release(npc); npc = null; reelIn(msg); }
  function reelIn(msg) { set('reel'); alertOn(false); if (msg) ui.toast(msg); }

  function startFight() {
    set('fight'); alertOn(false); const c = catchObj; fightT = 0; clean = true; p = 0.25; T = 0.35; run = 0; calmT = rand(0.8, 1.6); slackT = 0; leapT = rand(2.5, 5);
    fishPos.copy(bobPos).setY(SURF - 0.5); startPos.copy(fishPos); fishVel.set(0, 0, 0);
    // 岸边：浮漂和鱼竿之间、靠近镜头那侧的塘边
    tmp.copy(base).setY(0); const r = Math.hypot(tmp.x, tmp.z) || 1; shore.set(tmp.x / r * (R - 1.4), SURF - 0.3, tmp.z / r * (R - 1.4));
    $h('fhFight').classList.remove('hidden'); $h('fhIcon').textContent = c.npc ? '🐳' : c.sp.junk ? '❓' : c.sp.crab ? '🦀' : c.sp.rar >= 4 ? '🐉' : '🐟';
    $h('fhHelp').textContent = tr(narrow() ? '按住屏幕收线 · 鱼冲的时候松手' : '按住鼠标 / 空格 收线 · 鱼冲的时候松手');
    if (c.sp?.junk) p = 0.45;
    splash(bobPos, 18, 1); addR(bobPos, 2); bob.visible = false; sfx.splash(1); pond.shake(0.5); pond.setZoom(0.86);
    if (c.npc) { npc = c.npc; npc.hooked = true; if (npc.sleep) { npc.sleep = false; npc.wokeUntil = Date.now() + 90000; } npc.thrash = 0.5; pond.setFocus(npc); ui.say(npc, npcLine(npc, 'hooked'), 2500); }
    else { prey = buildCatchMesh(c.sp); scene.add(prey); prey.scale.setScalar(catchLen(c) * 0.9); pond.setFocus({ root: { position: fishPos } }); }
  }
  function strength() { const c = catchObj; if (c.npc) return c.npc.boss ? 1.25 : c.npc.mine ? 0.7 : 0.85; if (c.sp.junk) return 0.35; return c.sp.str * (0.75 + 0.5 * c.sizeK); }
  function catchLen(c) { return c.sp.crab ? 0.5 + c.sizeK * 0.25 : c.sp.junk ? 0.9 : 0.55 + c.cm / 45; }

  function buildCatchMesh(sp) { const m = sp.junk ? buildJunk(sp) : buildFish(sp); return m; }

  function npcLine(f, k) {
    if (f.ai) return pick({ hooked: [f.grab, '诶？我是来串门的！'], landed: ['我只是来做客的…', '被、被钓上来了？'], free: ['谢谢放我回去～这点鱼票收好', '下次换个饵钓我吧'] }[k]);
    const L = {
      hooked: f.boss ? ['谁敢钓塘主？！', '你知道我是谁吗！'] : f.wokeUntil > Date.now() + 85000 && !f.mine ? ['Zzz……啊？！我在睡觉啊！', '半夜钓鱼你有没有良心！'] : f.mine ? ['主人你钓我？！', '是我啊！是我！'] : ['咦？我的饲料怎么有线？', '放开我！我还要开工！', '救命——'],
      landed: f.boss ? ['放我下来！扣你一个月饲料！', '这是对塘主的不尊重！'] : f.mine ? [tr('{o}……你认真的？', { o: ui.owner() }), '我以为你爱我……'] : ['放我下来！我要回去打工！', '我不好吃的！真的！', '我上有老下有小……'],
      free: f.boss ? ['哼，这次放你一马。鱼票拿去，别说出去。'] : f.mine ? ['下次钓别的鱼啦！', '吓死我了，要抱抱'] : ['谢谢不吃之恩！鱼票收好～', '回去跟大家讲我被钓了！', '这点鱼票是我今天的工钱……'],
    }; return pick(L[k]);
  }

  // 每帧
  pond.hooks.ticks.push((dt, t) => {
    // 水花粒子
    for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i], v = d.userData.v; v.y -= 18 * dt; d.position.addScaledVector(v, dt);
      if (d.position.y < SURF && v.y < 0) { if (Math.random() < 0.25) pond.addRipple(d.position.x, d.position.z, 0.25); scene.remove(d); drops.splice(i, 1); } }
    for (let i = foams.length - 1; i >= 0; i--) { const m = foams[i]; m.userData.k += dt; const k = m.userData.k / 1.1; m.scale.multiplyScalar(1 + dt * 0.9); m.material.opacity = 0.75 * (1 - k);
      if (k >= 1) { scene.remove(m); m.material.dispose(); foams.splice(i, 1); } }
    for (let i = sparks.length - 1; i >= 0; i--) { const m = sparks[i], u = m.userData; u.k += dt; u.v.multiplyScalar(Math.exp(-dt * 2.2)); u.v.y -= 1.5 * dt; m.position.addScaledVector(u.v, dt); m.rotation.y += dt * 8; m.rotation.x += dt * 5;
      m.material.opacity = 1 - u.k / u.life; m.scale.setScalar((1 - u.k / u.life) * (0.8 + Math.sin(u.k * 25) * 0.3));
      if (u.k > u.life) { scene.remove(m); m.material.dispose(); sparks.splice(i, 1); } }
    // 慢动作：只靠真实时间恢复
    if (slowT > 0) { slowT -= dt / (pond.hooks.slow || 1); pond.hooks.slow = slowT > 0 ? 0.3 + 0.7 * (1 - Math.min(1, slowT / 0.7)) ** 2 : 1; }
    for (let i = bubs.length - 1; i >= 0; i--) { const b = bubs[i]; b.userData.k += dt; b.position.y = SURF - 0.1 + Math.min(b.userData.k * 0.5, 0.14); b.scale.setScalar(b.userData.s * (1 + b.userData.k * 0.4));
      if (b.userData.k > b.userData.life) { scene.remove(b); bubs.splice(i, 1); if (Math.random() < 0.5) pond.addRipple(b.position.x, b.position.z, 0.18); } }
    if (!on) return; tSt += dt;
    // 鱼汛：钓着钓着每 4–7 分钟来一次，持续 60 秒
    if (rushT > 0) { rushT -= dt; $h('fhRush').textContent = tr('🐟 鱼汛 {s}s · 咬钩快、稀有鱼多', { s: Math.ceil(rushT) }); if (rushT <= 0) { $h('fhRush').classList.remove('on'); ui.onRush && ui.onRush(false); } }
    else { rushCd -= dt; if (rushCd <= 0 && (st === 'idle' || st === 'wait' || st === 'reel')) startRush(); }
    hot.t += dt; if (hot.t > hot.life) moveHot();
    { const vis = !hot.used && st !== 'fight' && st !== 'yank' && st !== 'landed'; const fade = Math.min(1, hot.t / 1.5, (hot.life - hot.t) / 1.5);
      schMat.opacity = damp(schMat.opacity, vis ? 0.34 * Math.max(0, fade) : 0, 4, dt); school.visible = schMat.opacity > 0.01; school.position.set(hot.pos.x, SURF + 0.015, hot.pos.z);
      for (const m of school.children) { const u = m.userData; u.a += u.w * dt; m.position.set(Math.cos(u.a) * u.r, 0, Math.sin(u.a) * u.r * 0.8); m.rotation.z = -(u.a + Math.sign(u.w) * Math.PI / 2) + Math.sin(t * 6 + u.a) * 0.15; } }
    if (!hot.used && st !== 'fight' && st !== 'yank' && st !== 'landed') { if (Math.random() < dt * 9) { const b = new THREE.Mesh(bubGeo, bubMat); const a = rand(0, 6.3), r = rand(0, 0.55);
        b.position.set(hot.pos.x + Math.cos(a) * r, SURF - 0.1, hot.pos.z + Math.sin(a) * r); b.userData = { k: 0, life: rand(0.4, 0.9), s: rand(0.5, 1.3) }; scene.add(b); bubs.push(b); }
      if (Math.random() < dt * 1.2) pond.addRipple(hot.pos.x + rand(-0.3, 0.3), hot.pos.z + rand(-0.3, 0.3), 0.5); }
    // 鱼竿位置：跟着镜头，像手拿着
    const nr = narrow(); rodPoint(nr ? 0.55 : 0.62, nr ? -1.05 : -1.12, nr ? 9 : 10, base);
    const pull = st === 'fight' ? T : st === 'landed' || st === 'yank' ? 0.6 : st === 'bite' ? 0.3 : 0.05;
    const aimX = st === 'fight' ? clamp((fishPos.x - base.x) * 0.03, -0.25, 0.25) : 0;
    rodPoint((nr ? 0.2 : 0.36) + aimX, nr ? -0.38 : -0.42, nr ? 13 : 14, tip);
    // 钓上来：竿子高高举起，猎物吊在画面中间展示
    if (st === 'yank' || st === 'landed') { rodPoint(nr ? 0.05 : 0.2, nr ? 0.42 : 0.6, nr ? 11 : 10, tmp); showK = Math.min(1, showK + dt * 2.5); }
    else showK = Math.max(0, showK - dt * 2);
    if (showK > 0) { if (!(st === 'yank' || st === 'landed')) rodPoint(nr ? 0.05 : 0.2, nr ? 0.42 : 0.6, nr ? 11 : 10, tmp); const e = showK * showK * (3 - 2 * showK); tip.lerp(tmp, e); }
    // 抛竿 / 收竿的竿子动作
    if (st === 'cast' && tSt < 0.25) tip.y += (0.25 - tSt) * 10;
    if (st === 'reel') tip.y += Math.sin(Math.min(tSt / 0.5, 1) * Math.PI) * 1.2;
    if (st === 'fight' && holding) tip.y -= 0.12 + Math.sin(t * 30) * 0.03;
    // 弯：tip 往鱼的方向拉
    const target = st === 'fight' ? fishPos : st === 'landed' || st === 'yank' ? hang : bobPos;
    if (st !== 'idle' && st !== 'reel') { tmp.copy(target).sub(tip); const d = tmp.length(); if (d > 0.01) tip.addScaledVector(tmp.normalize(), Math.min(d * 0.1, pull * 1.6)); }
    tip.x += Math.sin(t * 1.3) * 0.03; tip.y += Math.sin(t * 1.7) * 0.03;
    { const k = drag ? 140 : 70, c = drag ? 16 : 6, tx = drag ? sw.tx : 0, ty = drag ? sw.ty : 0;
      sw.vx += ((tx - sw.x) * k - sw.vx * c) * dt; sw.vy += ((ty - sw.y) * k - sw.vy * c) * dt; sw.x += sw.vx * dt; sw.y += sw.vy * dt;
      if (st !== 'idle' && st !== 'landed' && !drag) { sw.x = damp(sw.x, 0, 8, dt); sw.y = damp(sw.y, 0, 8, dt); }
      camR.set(1, 0, 0).applyQuaternion(camera.quaternion); camU.set(0, 1, 0).applyQuaternion(camera.quaternion);
      tip.addScaledVector(camR, sw.x).addScaledVector(camU, sw.y); }
    if (dt > 0) { tmp.copy(tip).sub(tipPrev).divideScalar(dt); if (tipPrev.lengthSq() === 0) tmp.set(0, 0, 0); tipAcc.copy(tmp).sub(tipVel).divideScalar(dt); tipVel.copy(tmp); tipPrev.copy(tip); }
    whooshCd -= dt; teaseCd -= dt;
    if (tipVel.length() > 9 && whooshCd < 0 && (st === 'idle' || st === 'landed')) { whooshCd = 0.28; sfx.whoosh(Math.min(1, tipVel.length() / 20)); }
    // 画竿：二次曲线，控制点在 base 和 tip 之间往上抬，张力大时更弯
    const ctrl = tmp2.copy(base).lerp(tip, 0.55); ctrl.y += 0.9 - pull * 0.6;
    let prev = base.clone();
    for (let i = 0; i < SEG; i++) { const s1 = (i + 1) / SEG; const q = new THREE.Vector3().copy(base).multiplyScalar((1 - s1) ** 2).addScaledVector(ctrl, 2 * (1 - s1) * s1).addScaledVector(tip, s1 * s1);
      const m = rodSegs[i]; m.position.copy(prev).lerp(q, 0.5); tmp.copy(q).sub(prev); m.scale.set(1, tmp.length(), 1); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tmp.normalize()); prev = q; }
    reel.position.copy(base).lerp(tip, 0.1); reel.position.y -= 0.18; reel.quaternion.copy(rodSegs[1].quaternion); reel.rotateZ(Math.PI / 2);
    if (st === 'fight' && holding) reel.rotation.x += dt * 20; reelHandle.rotation.y = t * (st === 'fight' && holding ? 20 : 0);

    // 状态机
    if (st === 'cast') { const k = Math.min(tSt / 0.7, 1); bobPos.lerpVectors(castFrom, bobGoal, k); bobPos.y += Math.sin(k * Math.PI) * 3.2;
      if (k >= 1) { set('wait'); sfx.plop(); addR(bobGoal, 1.4); splash(bobGoal, 8, 0.6); const isHot = nearHot(bobGoal.x, bobGoal.z), bait = (!forced && ui.useBait && ui.useBait()) || {};
        tipText(isHot ? '抛进鱼群了！鱼很快会来…' : bait.name ? tr('用{bait}等鱼…（点一下可以收竿）', { bait: bait.name }) : '等鱼上钩…（点一下可以收竿）'); track('cast'); catchObj = forced || (ui.firstAI && ui.firstAI()) || rollCatch(isHot, rushT > 0 ? { ...bait, twice: true } : bait); forced = null; prepCatch(catchObj);
        if (bait.wait) catchObj.wait *= bait.wait; if (pond.rain > 0.5) catchObj.wait *= 0.7;
        if (rushT > 0) catchObj.wait *= 0.5;
        if (isHot) { cheer(['这里鱼多！', '好位置！'], 0.7); catchObj.wait *= 0.35; catchObj.hot = true; hot.used = true; hot.life = Math.min(hot.life, hot.t + (rushT > 0 ? 1.2 : 4)); } } }
    if (st === 'wait' && tSt > catchObj.wait) { set('approach'); if (catchObj.npc) { npc = catchObj.npc; npc.hooked = true; npc.thrash = 0; if (npc.sleep) { npc.sleep = false; npc.wokeUntil = Date.now() + 90000; }
      // 离得太远就先挪到浮漂附近的水下（看不见），不用游很久
      const pos = npc.root.position, dx = pos.x - bobPos.x, dz = pos.z - bobPos.z, dd = Math.hypot(dx, dz);
      if (dd > 3.2) { pos.x = bobPos.x + dx / dd * 3; pos.z = bobPos.z + dz / dd * 3; } } }
    if (st === 'approach') {
      if (npc) { // 大肥鱼游过来咬
        tmp.copy(bobPos).setY(SURF - pond.M3_H * npc.scale * 0.55); const pos = npc.root.position; tmp2.copy(tmp).sub(pos); const d = tmp2.length();
        npc.vel.copy(tmp2).setY(0).normalize().multiplyScalar(Math.min(3.2, d * 1.8)); pos.lerp(tmp, 1 - Math.exp(-dt * 1.8));
        if (d < 0.9 || tSt > 3) { set('nibble'); nibbles = nibN(); nextNib = rand(0.3, 0.8); }
      } else { const k = Math.min(tSt / 1.6, 1); shadowMat.opacity = 0.32 * Math.min(1, tSt) * (catchObj.sp.junk ? 0.4 : 1);
        tmp.copy(bobPos).add(tmp2.set(Math.cos(catchObj.ang) * 2.6 * (1 - k), 0, Math.sin(catchObj.ang) * 2.6 * (1 - k))); shadow.position.set(tmp.x, SURF - 0.35, tmp.z);
        shadow.scale.set(catchLen(catchObj) * 1.1, catchLen(catchObj) * 0.5, 1); shadow.rotation.z = catchObj.ang;
        if (k >= 1) { set('nibble'); nibbles = catchObj.sp.junk ? 0 : nibN(); nextNib = rand(0.3, 0.8); } }
    }
    if (st === 'nibble') { nextNib -= dt;
      if (nextNib < 0) { if (nibbles-- > 0) { bobDip = 0.13; addR(bobPos, 0.4); sfx.nibble(); nextNib = rand(0.4, 0.9); if (npc) npc.thrash = 0.15; }
        else { set('bite'); biteWin = (catchObj.sp?.junk ? 1.2 : catchObj.npc?.boss ? 0.75 : rand(0.75, 1.05) * (catchObj.sp?.rar >= 3 ? 0.85 : 1)) * (1 + 0.6 * EZ()); bobDip = 0.55; addR(bobPos, 1.5); splash(bobPos, 10, 0.7);
          sfx.bite(); alertOn(true); pond.shake(0.25); if (navigator.vibrate && navigator.userActivation?.hasBeenActive) navigator.vibrate(60); tipText('');
          if (npc) { npc.thrash = 0.6; ui.say(npc, '啊呜！', 1200); } else cheer(['咬了咬了！快点！', '就是现在！', '沉了沉了！']); } } }
    if (st === 'bite' && tSt > biteWin) { alertOn(false); shadowMat.opacity = 0; sfx.lose(); if (npc) { ui.say(npc, '饵我吃了，拜拜～', 2000); release(npc); npc = null; } reelIn(catchObj.sp?.junk ? '钩子松了' : '鱼把饵吃了跑掉了…'); cheer(['慢了一点点！', '浮漂沉下去就要点呀'], 0.8); }
    // 浮漂：轻晃、轻啄下沉、咬钩时沉下去
    bobDip = damp(bobDip, 0, 7, dt);
    if (st === 'wait' || st === 'approach' || st === 'nibble' || st === 'bite') {
      bob.position.copy(bobPos); bob.position.y = SURF - 0.06 + Math.sin(t * 2.2) * 0.025 - bobDip * (st === 'bite' ? 1.8 : 1) - (st === 'bite' ? 0.18 + Math.sin(t * 30) * 0.03 : 0);
      bob.rotation.z = Math.sin(t * 1.6) * 0.08 + (st === 'bite' ? Math.sin(t * 22) * 0.2 : 0);
      if (st === 'approach' || st === 'nibble') { if (Math.random() < dt * 0.6) addR(bobPos, 0.2); }
    } else if (st === 'cast') { bob.position.copy(bobPos); }
    else if (st === 'idle') { pend(idleP, IDLE_L, dt); bob.visible = true;
      bob.position.set(tip.x + Math.sin(idleP.a) * IDLE_L, tip.y - Math.cos(idleP.a) * Math.cos(idleP.b) * IDLE_L - 0.4, tip.z + Math.sin(idleP.b) * IDLE_L); bob.rotation.z = idleP.a * 0.8; }

    // 收竿回来
    if (st === 'reel') { const k = Math.min(tSt / 0.45, 1); bob.position.lerpVectors(bobPos, tip, k); bob.position.y += Math.sin(k * Math.PI) * 1.2;
      if (k >= 1) { bob.visible = false; shadowMat.opacity = 0; set('idle'); tipText(IDLE_TIP); pond.setZoom(1); pond.setFocus(ui.focusDefault()); } }

    if (st === 'fight') fight(dt, t);
    if (st === 'yank') yank(dt, t);
    if (st === 'landed') landed(dt, t);
    if (st === 'gone') { if (tSt > 0.1) { set('idle'); tipText(IDLE_TIP); } }
    // 自己的鱼来围观：游到浮漂 / 正在拉的鱼旁边（靠岸那侧），不挡线
    const comp = ui.companion && ui.companion();
    if (comp && !comp.hooked) { const watching = ['wait', 'approach', 'nibble', 'bite', 'fight'].includes(st);
      if (watching) { const at = st === 'fight' ? fishPos : bobPos; tmp2.copy(base).sub(at).setY(0).normalize(); comp.watch = (comp.watch || new THREE.Vector3()).copy(at).addScaledVector(tmp2, 2.6).add(tmp.set(-tmp2.z, 0, tmp2.x).multiplyScalar(1.6)); }
      else comp.watch = null; }

    // 鱼线
    let end;
    if (st === 'cast' || st === 'wait' || st === 'approach' || st === 'nibble' || st === 'bite' || st === 'reel' || st === 'idle') end = tmp.copy(bob.position).setY(bob.position.y + 0.38);
    else if (st === 'fight') end = tmp.copy(fishPos).setY(Math.max(fishPos.y, SURF - 0.2));
    else if (st === 'yank' || st === 'landed') end = tmp.copy(hang);
    drawLine(end, st === 'fight' ? T : st === 'yank' || st === 'landed' ? 0.6 : st === 'cast' ? 0 : st === 'idle' ? 1 : 0.15, t);
  });
  let bobDip = 0, showK = 0, forced = null; const EZ = () => (ui.easy ? ui.easy() : 0);
  const nibN = () => Math.random() < 0.35 * (1 + EZ()) ? 0 : 1 + (Math.random() * (EZ() > 0.5 ? 2 : 3) | 0);   // 轻啄次数：新手少啄几下

  function prepCatch(c) {
    c.wait = (c.npc ? rand(0.8, 2) : rand(0.9, 2.8) * (c.sp.rar >= 3 ? 1.3 : 1)) * (1 - 0.35 * EZ()); c.ang = Math.random() * Math.PI * 2;
    if (c.sp) { const [a, b] = c.sp.cm || [0, 0]; c.sizeK = Math.random() ** 1.6; c.cm = Math.round(a + (b - a) * c.sizeK); }
    else c.sizeK = 0.5;
  }

  function drawLine(end, tension, t) {
    if (!end || !isFinite(end.x + end.y + end.z + tip.x + tip.y + tip.z)) { if (lineMesh) lineMesh.visible = false; return; } // 偶发 NaN（鱼被拉走那一帧）时不画线，免得 TubeGeometry 抛错
    const pts = [], sag = (1 - clamp(tension, 0, 1)) * 0.6 * tip.distanceTo(end) / 6;
    for (let i = 0; i <= LP; i++) { const s = i / LP; const q = new THREE.Vector3().lerpVectors(tip, end, s); q.y -= Math.sin(s * Math.PI) * sag;
      if (tension > 0.85) q.addScaledVector(tmp2.set(Math.sin(t * 60 + s * 9), 0, 0), Math.sin(s * Math.PI) * 0.02); pts.push(q); }
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), LP, 0.018 * (1 + pond.dpr * 0.15), 4, false);
    if (lineMesh) { lineMesh.geometry.dispose(); lineMesh.geometry = geo; } else { lineMesh = new THREE.Mesh(geo, lineMat); lineMesh.renderOrder = 5; scene.add(lineMesh); }
    lineMesh.visible = true;
    lineMat.color.set(tension > 0.85 ? '#ff5a3c' : tension > 0.65 ? '#ffc04a' : '#f5f5f0');
  }

  function addR(v, a) { pond.addRipple(v.x, v.z, a); }

  // ───── 拉扯 ─────
  function fight(dt, t) {
    fightT += dt; const S = strength(), c = catchObj, erratic = c.sp?.erratic;
    // 鱼的节奏：平静 ↔ 冲刺；冲刺前有 0.3 秒水花预警
    if (run > 0) { runT -= dt; if (runT <= 0) { run = 0; calmT = rand(0.9, 2.2) / (0.6 + S * 0.5); } }
    else { calmT -= dt; if (calmT < 0.3 && calmT + dt >= 0.3) { splash(fishPos.clone().setY(SURF), 6, 0.5); alertOn(true, '!!'); setTimeout(() => st === 'fight' && run <= 0 && alertOn(false), 400); }
      if (calmT <= 0) { run = 1; runT = rand(0.7, 1.5) * (erratic ? 0.6 : 1) * (0.8 + S * 0.15); runDir = Math.random() < 0.5 ? -1 : 1; splash(fishPos.clone().setY(SURF), 10, 0.8); sfx.splash(0.6); pond.shake(0.22); alertOn(false); } }
    // 张力和距离
    const reelK = holding ? 1 : 0;
    let lineK = (ui.gear && ui.gear().thick) ? 0.82 : 1;
    const ez = EZ(); lineK *= 1 - 0.3 * ez;
    if (holding) { T += (0.32 + run * 1.0 * S) * lineK * dt; p += (0.18 / (0.75 + S * 0.35)) * (1 + 0.3 * ez) * (1 - run * 0.7) * dt; }
    else { T -= (0.7 - run * 0.2) * dt; p -= (0.012 + run * 0.045 * S) * dt; }
    T += run * 0.12 * S * lineK * dt; T = clamp(T, 0, 1.05);
    if (erratic && Math.random() < dt * 2) T += rand(-0.06, 0.1);
    if (T > 0.9 || slackT > 1.2) clean = false;
    // 线太松：鱼会脱钩
    if (T < 0.08) slackT += dt; else slackT = Math.max(0, slackT - dt * 2);
    // 音效
    if (holding) { tickT -= dt; if (tickT < 0) { tickT = 0.07; sfx.tick(); } }
    if (T > 0.8) { strainT -= dt; if (strainT < 0) { strainT = 0.25; sfx.strain(); } }
    // 鱼在水里的位置：从咬钩点往岸边，冲刺时横着窜、往外拉
    tmp.lerpVectors(startPos, shore, clamp(p, 0, 1)); const side = tmp2.copy(shore).sub(startPos).setY(0).normalize(); const perp = new THREE.Vector3(-side.z, 0, side.x);
    tmp.addScaledVector(perp, Math.sin(fightT * (erratic ? 3.1 : 1.3)) * 1.4 * (1 - p) + run * runDir * 1.2);
    tmp.y = SURF - 0.22 + Math.sin(fightT * 5) * 0.08;
    const r = Math.hypot(tmp.x, tmp.z); if (r > R - 1.2) { tmp.x *= (R - 1.2) / r; tmp.z *= (R - 1.2) / r; }
    const prevX = fishPos.x, prevZ = fishPos.z; fishPos.lerp(tmp, 1 - Math.exp(-dt * (run ? 4 : 2)));
    fishVel.set((fishPos.x - prevX) / dt, 0, (fishPos.z - prevZ) / dt);
    // 跃出水面
    leapT -= dt; if (leapT < 0 && !c.sp?.junk && !(c.npc && c.npc.boss && Math.random() < 0.5)) { leapT = rand(3, 6) / (0.6 + S * 0.4); leap = 1; splash(fishPos.clone().setY(SURF), 14, 0.9); sfx.splash(0.9); pond.shake(0.3); }
    if (leap > 0) { leap -= dt * 1.4; fishPos.y = SURF - 0.22 + Math.sin((1 - Math.max(leap, 0)) * Math.PI) * 1.8; if (leap <= 0) { splash(fishPos.clone().setY(SURF), 12, 0.8); addR(fishPos, 1.6); sfx.splash(0.7); } }
    if (Math.random() < dt * (3 + run * 10)) addR(fishPos, 0.4 + run * 0.6);
    // 水下影子 + 泡沫尾迹：让人看得到鱼在哪、往哪冲
    { const L = c.npc ? 1.6 : catchLen(c); shadow.position.set(fishPos.x, SURF + 0.01, fishPos.z); shadow.scale.set(L * 1.05, L * 0.42, 1);
      if (fishVel.lengthSq() > 0.05) shadow.rotation.z = Math.atan2(fishVel.z, fishVel.x) * -1 + 0; shadowMat.opacity = damp(shadowMat.opacity, leap > 0 ? 0.12 : 0.3, 6, dt);
      const sp2 = fishVel.length(); if (Math.random() < dt * (4 + sp2 * 5 + run * 10)) foam(fishPos.x - fishVel.x * 0.08, fishPos.z - fishVel.z * 0.08, 0.6 + run * 0.6 + Math.min(sp2, 3) * 0.15); }
    if (run && Math.random() < dt * 8) splash(fishPos.clone().setY(SURF), 2, 0.5);
    poseCatch(dt, t, run ? 1 : 0.5, 'water');
    // HUD
    $h('fhTen').style.width = (clamp(T, 0, 1) * 100) + '%'; $h('fhTen').className = T > 0.85 ? 'hot' : T < 0.1 ? 'cold' : '';
    $h('fhProg').style.width = (clamp(p, 0, 1) * 100) + '%'; $h('fhIcon').style.left = (clamp(p, 0, 1) * 100) + '%';
    $h('fhFight').classList.toggle('shake', T > 0.85 || run > 0);
    $h('fhHelp').textContent = tr(T > 0.85 ? '要断了！松手！' : slackT > 1 ? '线太松了，快收线！' : run ? '鱼在冲！先松手' : holding ? '收线中…' : (narrow() ? '按住屏幕收线' : '按住鼠标 / 空格 收线'));
    if (npc && Math.random() < dt * 0.25) ui.say(npc, pick(['呜哇——', '我不要上岸！', '放手放手！', '救命啊塘主！']), 1500);
    // 结局
    if (T >= 1) return lose('snap');
    if (p <= 0 || slackT > 2.8 + 1.6 * ez) return lose('escape');
    if (p >= 1) { set('yank'); shadowMat.opacity = 0; c.perfect = clean && !c.sp?.junk && fightT > 2; sfx.splash(1.2); splash(fishPos.clone().setY(SURF), 22, 1.2); addR(fishPos, 2.4); pond.shake(0.5);
      $h('fhFight').classList.add('hidden'); hang.copy(fishPos); hangV.set(0, 9, 0); alertOn(false);
      const rr = c.npc ? (c.npc.boss ? 4 : 3) : c.sp.junk ? 0 : c.sp.rar;
      if (rr >= 3) { slowT = rr >= 4 ? 1.1 : 0.7; pond.hooks.slow = 0.3; flash(rr >= 4 ? 'rgba(255,214,90,.55)' : 'rgba(255,255,255,.45)'); } else flash('rgba(255,255,255,.22)'); }
  }
  let leap = 0, clean = true;
  function lose(why) {
    $h('fhFight').classList.add('hidden'); alertOn(false); shadowMat.opacity = 0;
    if (why === 'snap') { sfx.snap(); pond.shake(0.6); ui.toast('线断了！张力太大，鱼冲的时候要松手'); }
    else { sfx.lose(); ui.toast(slackT > 2.7 ? '线太松，鱼脱钩了' : '鱼挣脱跑掉了…'); }
    splash(fishPos.clone().setY(SURF), 10, 0.7); addR(fishPos, 1.4);
    if (why !== 'snap') { bobPos.copy(fishPos).setY(SURF); bob.position.copy(bobPos); bob.visible = true; }
    if (npc) { ui.say(npc, why === 'snap' ? '嘿嘿，线断了！' : '溜了溜了～', 2200); release(npc); npc = null; }
    if (prey) { const m = prey; prey = null; escapeAnim(m); }
    ui.onLose && ui.onLose(why); cheer(why === 'snap' ? ['线断了……下次轻点拉', '太用力啦'] : ['跑了……下次一定！', '差一点点！'], 1); pond.setZoom(1); pond.setFocus(ui.focusDefault()); set(why === 'snap' ? 'gone' : 'reel'); if (why === 'snap') { tipText(IDLE_TIP); }
    catchObj = null;
  }
  function escapeAnim(m) { let k = 0; const dir = new THREE.Vector3(rand(-1, 1), 0, rand(-1, 1)).normalize();
    const f = dt => { k += dt; m.position.addScaledVector(dir, dt * 5); m.position.y -= dt * 1.5; m.rotation.y = Math.atan2(-dir.z, dir.x);
      if (m.userData.tail) m.userData.tail.rotation.y = Math.sin(k * 30) * 0.6; m.traverse(o => { if (o.material && 'opacity' in o.material) { o.material.transparent = true; o.material.opacity = Math.max(0, 1 - k); } });
      if (k > 1) { scene.remove(m); pond.hooks.ticks.splice(pond.hooks.ticks.indexOf(f), 1); } }; pond.hooks.ticks.push(f); }

  // 拉出水面：鱼被甩到竿子下面，吊着挣扎
  function yank(dt, t) {
    tmp.copy(tip).add(tmp2.set(0, -hangL(), 0)); // 吊着的位置
    const k = Math.min(tSt / 0.55, 1); hang.lerpVectors(fishPos, tmp, k * k * (3 - 2 * k)); hang.y += Math.sin(k * Math.PI) * 2.2;
    if (Math.random() < dt * 30) drip(hang, 1);
    poseCatch(dt, t, 1.2, 'air');
    if (k >= 1) { set('landed'); dangle = { a: 0.6, v: 0, b: 0, bv: 0 }; flop = 1; flopT = 0; onLanded();
      const c = catchObj, rr = c.npc ? (c.npc.boss ? 4 : 3) : c.sp.junk ? 0 : c.sp.rar;
      if (rr >= 2) sparkle(hang, rr >= 4 ? 60 : rr >= 3 ? 34 : 14, rr >= 4 ? '#ffcf4a' : c.sp?.glow || '#fff3a8'); }
  }
  function landed(dt, t) {
    const anchor = tmp.copy(tip); const L = hangL();
    // 摆：单摆 + 鱼自己扭动时给的冲量
    flopT -= dt; if (flopT < 0) { flopT = rand(0.4, 1.3) * (catchObj?.sp?.junk ? 3 : 1); flop = rand(0.6, 1.2); dangle.v += rand(-2.5, 2.5) * flop; dangle.bv += rand(-2, 2) * flop;
      if (!catchObj?.sp?.junk) { drip(hang, 3); sfx.splash(0.15); } }
    flop = damp(flop, 0.25, 1.5, dt);
    pend(dangle, L, dt); dangle.v *= Math.exp(-dt * 0.6); dangle.bv *= Math.exp(-dt * 0.6);
    // 戏耍：甩得够高算一下，甩够 4 下就晕了（带回家抽卡更容易出好卡）
    { const big = Math.abs(Math.sin(dangle.a)) > 0.8 || Math.cos(dangle.a) < 0 || Math.abs(dangle.b) > 0.9;
      if (big && !wasBig && teaseCd < 0 && drag) { teaseCd = 0.35; teaseN++; tease(teaseN); } wasBig = big; }
    hang.set(anchor.x + Math.sin(dangle.a) * L, anchor.y - Math.cos(dangle.a) * Math.cos(dangle.b) * L, anchor.z + Math.sin(dangle.b) * L);
    if (Math.random() < dt * 4) drip(hang, 1);
    if ((catchObj?.sp?.rar >= 4 || catchObj?.npc?.boss) && Math.random() < dt * 6) sparkle(hang, 1, '#ffcf4a');
    poseCatch(dt, t, flop, 'air');
  }

  // 摆鱼的姿势：水里横着游；空中头朝上吊着，身子左右甩、尾巴狂拍
  function poseCatch(dt, t, energy, where) {
    if (npc) {
      const pos = npc.root.position;
      if (where === 'water') { tmp.copy(fishPos); tmp.y = SURF - pond.M3_H * npc.scale * 0.75 + (fishPos.y - (SURF - 0.22)); pos.lerp(tmp, 1 - Math.exp(-dt * 6)); npc.vel.copy(fishVel).setY(0); if (npc.vel.lengthSq() < 0.01) npc.vel.set(0.01, 0, 0); npc.thrash = 0.35 + energy * 0.4; npc.face = 'squint'; }
      else { tmp.copy(hang); tmp.y -= pond.M3_H * npc.scale * 0.95; pos.lerp(tmp, 1 - Math.exp(-dt * 12)); npc.vel.set(0, 0, 0); npc.thrash = 0.4 + energy * 0.6; npc.dangle = clamp(-dangle.a, -0.7, 0.7); npc.face = energy > 0.3 || flop > 0.5 ? 'squint' : 'cry'; }
      return;
    }
    if (!prey) return; const m = prey, sp = m.userData.sp, tail = m.userData.tail;
    if (where === 'water') { m.position.copy(fishPos); const ang = Math.atan2(-fishVel.z, fishVel.x); if (fishVel.lengthSq() > 0.05) m.rotation.set(0, ang, 0);
      m.rotation.z = Math.sin(t * 12) * 0.12 * energy; m.rotation.x = Math.sin(t * 9) * 0.25 * energy; if (tail) tail.rotation.y = Math.sin(t * (14 + energy * 14)) * (0.4 + energy * 0.3); }
    else { const big = Math.min(catchLen(catchObj), 1.45) * (1.35 + 0.25 * Math.min(1, tSt * 4)) * (st === 'landed' ? 1 : 0.9) * (sp.puff && st === 'landed' ? 1 + Math.min(1, tSt * 3) * 0.45 + Math.sin(t * 4) * 0.03 : 1); m.scale.setScalar(damp(m.scale.x, big, 8, dt));
      m.position.copy(hang); if (!sp.junk) m.position.y -= m.scale.x * 0.5;
      // 头朝上被钩着嘴（junk 斜挂）
      const wig = Math.sin(t * (16 + energy * 10)) * 0.45 * energy + Math.sin(t * 7) * 0.15 * energy;
      m.lookAt(camera.position);   // 侧面（+z）对着镜头
      if (sp.junk) { m.rotateZ(0.6 + dangle.a * 0.5); m.rotateY(Math.sin(t * 0.8) * 0.6); }
      else if (sp.crab) { m.rotateX(-0.4 + wig * 0.2); m.rotateZ(dangle.a + wig * 0.3); m.rotateY(-Math.PI / 2 + Math.sin(t * 1.5) * 0.4); for (const l of m.userData.legs || []) l.rotation.z = Math.sin(t * 25 + l.position.x * 9) * 0.6 * energy; for (const c of m.userData.claws || []) c.rotation.z = Math.sin(t * 8) * 0.5; }
      else { m.rotateZ(Math.PI / 2 - dangle.a * 0.6 + wig * 0.5); m.rotateX(wig * 0.9); m.rotateY(Math.sin(t * 1.3) * 0.35); }
      if (tail) tail.rotation.y = Math.sin(t * (18 + energy * 16)) * (0.5 + energy * 0.5);
      for (const pc of m.userData.pecs || []) pc.rotation.y = Math.sin(t * 20) * 0.5 * energy;
      if (sp.puff && st === 'landed') { const k = Math.min(1, tSt * 3); m.userData.body.scale.set(1, 1 + k * 0.35, 1 + k * 0.35); if (m.userData.spikes) { m.userData.spikes.visible = k > 0.3; m.userData.spikes.scale.setScalar(0.8 + k * 0.5); } }
    }
  }

  // 钓上来了：出卡片
  function hangL() { return npc ? 1.2 : 1.6; }
  function tease(n) { const c = catchObj; if (!c) return; sfx.splash(0.3); drip(hang, 4); pond.shake(0.12);
    if (npc) { if (n === 1) ui.say(npc, pick(['哇啊啊——', '别甩！别甩！', '呀——！']), 1400); if (n === 3) ui.say(npc, pick(['头……头好晕……', '我要吐泡泡了……', '世界在转圈圈……']), 1800);
      if (n >= 4) { npc.dizzy = 4; if (!c.teased) { c.teased = true; ui.toast('它被甩晕了！现在带回家抽卡，SSR / UR 概率翻倍'); sfx.dizzy(); sfx.win(1); sparkle(hang, 18, '#9fdcff'); } } }
    else if (n === 4 && !c.teased) { c.teased = true; ui.toast(c.sp.junk ? '甩了个寂寞' : '甩得它晕头转向'); } }
  function onLanded() {
    const c = catchObj; const sp = c.npc ? null : c.sp; pond.setZoom(1); pond.shake(0.3);
    teaseN = 0; wasBig = false; tipText(c.npc ? '按住拖动鱼竿，甩一甩戏耍它～' : '按住拖动鱼竿可以甩一甩');
    if (c.npc) { pond.act(c.npc, c.npc.acts?.scared_01 ? 'scared_01' : 'cheer', 99); c.npc.shot = 99; ui.say(c.npc, npcLine(c.npc, 'landed'), 4000); sfx.win(2); }
    else sfx.win(sp.junk ? 0 : sp.rar);
    if (c.perfect) setTimeout(() => sfx.win(1), 350);
    if (c.npc && c.npc.ai) track('catch-ai'); const locked = c.locked = !!(c.npc && ui.aiLocked && ui.aiLocked(c)); if (locked && ui.onGate) ui.onGate(c); // 第 2 条 AI 猫娘起要注册才能带走
    const res = ui.onCatch(c); // { isNew, isRecord, quest, streak }
    const mul = 1 + Math.min(0.5, Math.max(0, (res.streak || 1) - 1) * 0.1); c.price = Math.round(priceOf(c) * (sp && !sp.junk ? mul : 1));
    const stars = sp && !sp.junk ? '★'.repeat(sp.rar) + '☆'.repeat(4 - sp.rar) : '';
    const name = c.npc ? NN(c.npc) : sp.name;
    if (c.npc) c.price = priceOf(c);
    const desc = (c.npc ? tr(c.npc.boss ? '塘主本鱼。钓到塘主的人，传说会被扣一个月饲料——不过放它回去，它会塞给你一大把鱼票封口。' : c.npc.mine ? '你自己的鱼。它看你的眼神有点受伤。' : c.npc.ai ? '{name}是来鱼塘串门的 AI 猫娘，被你钓上来了。放她回去，她会塞给你鱼票当谢礼。' : '{name}正在上班，被你钓上来了。放它回去，它会塞给你鱼票当谢礼。', { name }) : sp.desc)
      + (EN && c.npc?.ai ? `<small class="cc-fan" style="display:block;margin-top:6px;font-size:11px;opacity:.55">${fanLine(c.npc.ai)}</small>` : '');
    const size = c.npc ? '' : sp.junk ? '' : `<b class="cm">${c.cm}<small>cm</small></b>`;
    card.innerHTML = `<div class="cc-top mono">${res.isNew ? `<span class="new">${tr(c.npc ? (c.npc.ai ? 'NEW 访客' : 'NEW 大肥鱼') : 'NEW 图鉴')}</span>` : ''}${res.isRecord ? `<span class="rec">${tr('新纪录')}</span>` : ''}${c.npc && !res.isNew ? `<span class="new">${tr('第 {n} 次', { n: res.n })}</span>` : ''}${c.perfect ? `<span class="perf">${tr('完美收线')}</span>` : ''}${res.streak >= 2 && sp && !sp.junk ? `<span class="streak">${tr('连钓 ×{n}', { n: res.streak })}</span>` : ''}<span class="stars">${stars}</span></div>
      ${sp ? `<img class="cc-pic" src="${fishThumb(sp.key)}" alt="">` : ui.snap ? `<img class="cc-pic npc" src="${ui.snap(c.npc)}" alt="">` : ''}<h3>${name}${c.npc && ui.npcSub ? `<small class="cc-sub">${ui.npcSub(c.npc)}</small>` : size}</h3><p>${desc}</p>
      ${res.quest ? `<div class="cc-q mono">${res.quest}</div>` : ''}<div class="cc-row">${c.npc ? (locked ? gateRow(c) : npcRow(c))
        : sp.junk ? `<button class="cta" data-c="keep">${tr('收好 +{p}票', { p: c.price })}<span>✓</span></button><button class="ghost mono" data-c="free">${tr('扔回去')}</button>`
        : `<button class="cta" data-c="keep">${tr('收进鱼篓 +{p}票', { p: c.price })}<span>✓</span></button><button class="ghost mono" data-c="free">${tr('放生')}</button><button class="ghost mono" data-c="share">${tr('晒一晒')}</button>`}</div>`;
    card.classList.remove('hidden'); card.classList.add('pop'); setTimeout(() => card.classList.remove('pop'), 500);
    bindCard(c);
  }
  function npcRow(c) { return `<button class="cta" data-c="free">${tr('放它回去 +{p}票', { p: c.price })}<span>↓</span></button>${ui.onHome ? `<button class="cta home" data-c="home">${tr('带回家 · 变卡片')}<span>🃏</span></button>` : ''}<button class="ghost mono" data-c="share">${tr('晒一晒')}</button>${ui.softReg && ui.softReg(c) ? `<a class="ghost mono" data-c="reg" href="${ui.regUrl}" target="_blank" rel="noopener">Join Wanhelp free (optional) ↗</a>` : ''}`; }
  // 注册门槛（硬）：只有注册按钮，鱼不能放、不能收、也不能再抛竿；从注册页回来后才出现「我已注册」
  function gateRow(c) { const back = ui.regBack && ui.regBack();
    return `<div class="cc-gate"><b>${tr(back ? '注册好了吗？' : '要注册 Wanhelp 才能继续钓鱼')}</b><small>${tr(back ? '注册 / 登入完成后点下面的按钮，把{name}带回家，继续钓。' : '第 2 次钓到 AI 猫娘，要先免费注册 Wanhelp（Google 一键或邮箱验证码），注册完回到这里，才能把{name}带回家、继续钓鱼。', { name: NN(c.npc) })}</small></div>`
    + (back ? `<button class="cta" data-c="regdone">${tr('我已注册 / 登入，继续')}<span>✓</span></button><a class="ghost mono" data-c="reg" href="${ui.regUrl}" target="_blank" rel="noopener">${tr('还没注册，去注册 ↗')}</a>`
      : `<a class="cta reg" data-c="reg" href="${ui.regUrl}" target="_blank" rel="noopener">${tr('免费注册 / 登入')}<span>↗</span></a>`); }
  function regReturned() { const c = catchObj; if (st !== 'landed' || !c || !c.locked) return; card.querySelector('.cc-row').innerHTML = gateRow(c); bindCard(c); }
  function bindCard(c) {
    card.querySelectorAll('[data-c]').forEach(b => b.onclick = e => { e.stopPropagation();
      if (b.dataset.c === 'share') return ui.onShare && ui.onShare(c);
      if (b.dataset.c === 'reg') { ui.onRegClick && ui.onRegClick(); return; }
      if (b.dataset.c === 'regdone') { ui.onReg && ui.onReg('ai_catgirl'); c.locked = false; card.querySelector('.cc-row').innerHTML = npcRow(c); bindCard(c); ui.toast('欢迎加入 Wanhelp！把她带回家吧～'); return; }
      finish(b.dataset.c); }); }
  function finish(kind) {
    if (st !== 'landed') return; card.classList.add('hidden'); const c = catchObj;
    if (c.npc && kind === 'home') { const f = c.npc; npc = null; goHome(f, c); }
    else if (c.npc) { const f = c.npc; f.hooked = false; f.face = null; f.thrash = 0; f.dangle = 0; f.shot = 0.2; f.falling = true; f.splashed = false; f.fallV = 0; f.rest = 0; f.dizzy = 3;
      setTimeout(() => ui.say(f, npcLine(f, 'free'), 3000), 1200); npc = null; ui.onKeep && ui.onKeep(c, c.price); ui.onFree && ui.onFree(c); }
    else if (kind === 'free') { const m = prey; prey = null; const v = new THREE.Vector3(rand(-1, 1), 4, rand(-2, -0.5)); let k = 0;
      const fall = dt => { k += dt; v.y -= 18 * dt; m.position.addScaledVector(v, dt); m.rotation.z += dt * 6;
        if (m.position.y < SURF && !m.userData.sp2) { m.userData.sp2 = 1; splash(m.position.clone().setY(SURF), 14, 0.8); addR(m.position, 1.6); sfx.splash(0.8); pond.hooks.ticks.splice(pond.hooks.ticks.indexOf(fall), 1); escapeAnim(m); } };
      pond.hooks.ticks.push(fall); ui.onFree && ui.onFree(c); }
    else { const m = prey; prey = null; sfx.pop(); ui.onKeep && ui.onKeep(c, c.price); let k = 0; const s0 = m.scale.x;
      const shrink = dt => { k += dt * 3; m.scale.setScalar(s0 * Math.max(0, 1 - k) * (1 + Math.sin(k * 9) * 0.2)); m.position.y += dt * 2; if (k >= 1) { scene.remove(m); pond.hooks.ticks.splice(pond.hooks.ticks.indexOf(shrink), 1); } };
      pond.hooks.ticks.push(shrink); }
    catchObj = null; pond.setZoom(1); pond.setFocus(ui.focusDefault()); set('idle'); tipText(IDLE_TIP);
  }
  // 带回家：化成一道光收进卡册；20 秒后它自己从天上掉回塘里上班
  function goHome(f, c) { const at = f.root.position.clone(); at.y += pond.M3_H * f.scale * 0.5; sparkle(at, 40, '#ffe27a'); sparkle(at, 20, '#9fdcff'); sfx.pop(); flash('rgba(255,236,170,.5)');
    f.thrash = 0; f.dangle = 0; f.face = null; f.home = true; let k = 0; const s0 = f.root.scale.x;
    const shrink = dt => { k += dt * 2.5; f.root.scale.setScalar(s0 * Math.max(0.01, 1 - k)); f.root.position.y += dt * 3; if (k >= 1) { f.root.visible = false; f.root.scale.setScalar(s0); pond.hooks.ticks.splice(pond.hooks.ticks.indexOf(shrink), 1); } };
    pond.hooks.ticks.push(shrink); ui.onHome(c);
    setTimeout(() => { const a = rand(0, 6.28), r = rand(2, R - 4); f.root.position.set(Math.cos(a) * r, SURF + 6, Math.sin(a) * r * 0.6); f.root.visible = true; f.home = false;
      f.hooked = false; f.falling = true; f.splashed = false; f.fallV = 0; f.shot = 0.2; f.rest = 0; f.dizzy = 2; setTimeout(() => ui.say(f, pick(['我回来上班了！', '卡册里那个是我吗？好看吗！', '在你家玩了一圈，回塘啦～']), 2800), 1500); }, 20000); }
  function release(f) { if (!f) return; f.hooked = false; f.face = null; f.thrash = 0; f.dangle = 0; f.vel.set(rand(-2, 2), 0, rand(-2, 2)); }
  function cleanupCatch(force) { if (prey) { scene.remove(prey); prey = null; } if (npc) { release(npc); npc = null; } shadowMat.opacity = 0; catchObj = null; alertOn(false); $h('fhFight').classList.add('hidden'); }

  // 输入：按下 = 收竿 / 开始收线；松开 = 停止收线；点水面 = 抛竿
  function down(x, y) {
    if (!on) return false; initAudio();
    if (st === 'idle' && ui.gated && ui.gated()) { ui.showGate(); return true; }
    if (st === 'idle') { if (x < 0) { const pt = randomSpot(); cast(pt.x, pt.z); return true; } drag = { sx: x, sy: y, x, y, t0: performance.now(), moved: false, vx: 0, vy: 0, lt: performance.now() }; sw.tx = sw.x; sw.ty = sw.y; return true; }
    if (st === 'landed') { drag = { sx: x, sy: y, x, y, t0: performance.now(), moved: false, vx: 0, vy: 0, lt: performance.now() }; return true; }
    if (st === 'fight') { holding = true; return true; }
    if (st === 'wait' || st === 'approach' || st === 'nibble' || st === 'bite') { strike(); if (st === 'fight') holding = true; return true; }
    return true;
  }
  function move(x, y) { if (!on || !drag) return; const now = performance.now(), dtm = Math.max(1, now - drag.lt);
    drag.vx = (x - drag.x) / dtm * 1000; drag.vy = (y - drag.y) / dtm * 1000; drag.x = x; drag.y = y; drag.lt = now;
    if (Math.hypot(x - drag.sx, y - drag.sy) > 10) drag.moved = true;
    const H = innerHeight, K = narrow() ? 7 : 6; sw.tx = clamp((x - drag.sx) / H * K, -3, 3); sw.ty = clamp(-(y - drag.sy) / H * K, -2.5, 2.5); }
  function up() { holding = false; const d = drag; drag = null; if (!d || !on) return;
    if (st !== 'idle') return;
    const quick = performance.now() - d.t0 < 450;
    if (!d.moved && quick) { const pt = pond.surfaceAt(d.sx, d.sy); if (pt) cast(pt.x, pt.z); else ui.toast('点水面抛竿'); return; }
    // 甩竿抛出：往上（往前）一甩松手，浮漂顺势飞出去
    if (d.vy < -900 && performance.now() - d.lt < 120) { const pt = pond.surfaceAt(d.x, d.y) || randomSpot(); cast(pt.x, pt.z); ui.toast('甩竿抛出！'); } }
  function randomSpot() { const a = rand(0, Math.PI * 2), r = rand(2, R - 3); return { x: Math.cos(a) * r - 2, z: Math.sin(a) * r * 0.6 - 1 }; }
  addEventListener('keydown', e => { if (!on || e.repeat || e.target.closest?.('input,textarea')) return; if (e.code === 'Space') { e.preventDefault(); down(-1, -1) ; } if (e.code === 'Escape') exit(); });
  addEventListener('keyup', e => { if (e.code === 'Space') up(); });
  addEventListener('blur', up);

  return {
    enter, exit, down, up, move, regReturned, setRod(color, metal = 0.2) { rodMat.color.set(color); rodMat.metalness = metal; rodMat.roughness = metal > 0.5 ? 0.25 : 0.4; }, get on() { return on; }, get state() { return st; }, get busy() { return on && st !== 'idle' && st !== 'off'; },
    // 调试 / 测试用
    _roll(h) { return rollCatch(!!h); }, _rush() { startRush(); }, _force(k) { forced = typeof k === 'object' ? k : k === 'ai' ? { npc: pond.fishes.find(f => f.ai && f.m3 && !f.home && !f.hooked) } : k === 'npc' ? { npc: pond.fishes.find(f => f.m3 && !f.egg && !f.boss && !f.mine && !f.sleep) } : k === 'boss' ? { npc: pond.fishes.find(f => f.boss) } : { sp: ALL.find(s => s.key === k) }; }, get _t() { return { p, T, run, slackT }; }, get _hot() { return hot; },
    preview(key, size = 120) { // 给图鉴画缩略图
      const sp = ALL.find(s => s.key === key); return sp;
    },
  };
}

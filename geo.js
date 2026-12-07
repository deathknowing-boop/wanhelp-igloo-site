// 展品几何：生成 12 件展品的网格并表面采样成点云。
// 在 Web Worker 里跑（geo-worker.js），不阻塞开场；Worker 不可用时主线程动态 import 兜底。
import * as THREE from 'three';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// ───────── 造型：用几何体表面采样成点云 ─────────
export const N = 60000;

function shapeFromPts(arr) { const s = new THREE.Shape(); arr.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); return s; }
const EXT = (depth, bevel = 0.06) => ({ depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 6, curveSegments: 32 });

function geoLogo() {
  // 原创几何 W（Wanhelp 首字母）
  const W = shapeFromPts([
    [-1.35, 1], [-0.95, 1], [-0.62, -0.38], [-0.22, 0.75], [0.22, 0.75], [0.62, -0.38], [0.95, 1], [1.35, 1],
    [0.82, -1], [0.42, -1], [0, 0.22], [-0.42, -1], [-0.82, -1],
  ]);
  const g = new THREE.ExtrudeGeometry(W, EXT(0.5, 0.11));
  g.center();
  return [g];
}
function geoSofa() {
  const box = (w, h, d, x, y, z, tone, r = 0.3) => { const g = new RoundedBoxGeometry(w, h, d, 5, Math.min(w, h, d) * r); g.translate(x, y, z); g.userData.tone = tone; return g; };
  const out = [
    box(2.6, 0.38, 1.15, 0, -0.42, 0.05),     // 座
    box(2.6, 0.95, 0.32, 0, 0.18, -0.48),     // 靠背
    box(0.32, 0.72, 1.2, -1.42, -0.18, 0.05), // 扶手
    box(0.32, 0.72, 1.2, 1.42, -0.18, 0.05),
    ...[-0.63, 0.63].map(x => { const g = box(1.22, 0.24, 0.95, 0, 0, 0, 'lime'); const P = g.attributes.position; for (let k = 0; k < P.count; k++) if (P.getY(k) > 0.05) P.setY(k, P.getY(k) + 0.022 * (1 - (P.getX(k) / 0.61) ** 2) * (1 - (P.getZ(k) / 0.475) ** 2)); g.computeVertexNormals(); g.translate(x, -0.11, 0.1); return g; }),   // 坐垫：顶面中间微鼓
    box(1.2, 0.62, 0.2, -0.63, 0.2, -0.27, 'lime', 0.45), box(1.2, 0.62, 0.2, 0.63, 0.2, -0.27, 'lime', 0.45),   // 靠垫
    ...[-1, 1].map(sx => { const g = new RoundedBoxGeometry(0.46, 0.42, 0.2, 6, 0.08); { const P = g.attributes.position; for (let k = 0; k < P.count; k++) { const e = Math.max((P.getX(k) / 0.23) ** 2, (P.getY(k) / 0.21) ** 2); P.setZ(k, P.getZ(k) * (1 - 0.6 * e)); P.setX(k, P.getX(k) * (1 - 0.08 * (P.getY(k) / 0.21) ** 2)); } g.computeVertexNormals(); } g.rotateX(sx < 0 ? -0.28 : -0.2); g.rotateZ(sx < 0 ? -0.16 : 0.05); g.rotateY(sx < 0 ? 0.18 : -0.08); g.translate(sx * (sx < 0 ? 0.98 : 1.03), sx < 0 ? 0.2 : 0.24, sx < 0 ? -0.02 : -0.05); g.userData.tone = 'white'; return g; }),   // 抱枕：中间鼓、四边收薄，后仰微斜
    fin(box(2.66, 0.05, 1.18, 0, -0.62, 0.05, 'dark', 0.4), 'satin'),   // 底框
  ];
  // 底框正面：上下两道镀铬包边夹一条拉丝钢饰板，饰板上等距 6 颗内六角镀铬螺栓（底框是钢架，前脸用螺栓锁住，不是一块平板）
  out.push(fin(rbox(2.62, 0.008, 0.008, 0, -0.597, 0.642, 'white', 0.004), 'chrome'), fin(rbox(2.62, 0.008, 0.008, 0, -0.643, 0.642, 'white', 0.004), 'chrome'),
    fin(rbox(2.6, 0.03, 0.004, 0, -0.62, 0.641, 'white', 0.002), 'steel'));
  [-1.1, -0.66, -0.22, 0.22, 0.66, 1.1].forEach(x => { out.push(fin(cyl(0.011, 0.006, x, -0.62, 0.645, 'white', Math.PI / 2), 'chrome'));
    const h = new THREE.CircleGeometry(0.005, 6); h.translate(x, -0.62, 0.6485); h.userData.tone = 'dark'; out.push(fin(h, 'rubber')); });
  // 抱枕一圈青柠滚边（沿前后片缝合的中缝走）+ 正中一颗压进去的包布扣，和抱枕同样的倾斜摆放
  [-1, 1].forEach(sx => { const xf = g => { g.rotateX(sx < 0 ? -0.28 : -0.2); g.rotateZ(sx < 0 ? -0.16 : 0.05); g.rotateY(sx < 0 ? 0.18 : -0.08); g.translate(sx * (sx < 0 ? 0.98 : 1.03), sx < 0 ? 0.2 : 0.24, sx < 0 ? -0.02 : -0.05); return g; };
    const w = 0.238, h = 0.218, r = 0.08, pts = [];
    for (let q = 0; q < 4; q++) { const cx = (q === 0 || q === 3 ? 1 : -1) * (w - r), cy = (q < 2 ? 1 : -1) * (h - r);
      for (let i = 0; i <= 5; i++) { const a = q * Math.PI / 2 + i / 5 * Math.PI / 2, y = cy + Math.sin(a) * r; pts.push(new THREE.Vector3((cx + Math.cos(a) * r) * (1 - 0.08 * (y / 0.21) ** 2), y, 0)); } }
    const t = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 96, 0.015, 6, true); t.userData.tone = 'lime'; out.push(fin(xf(t), 'cloth'));
    const b = ball(0.026, 0, 0, 0, 'lime'); b.scale(1, 1, 0.45); b.translate(0, 0, 0.094); out.push(fin(xf(b), 'cloth'));
    const d = new THREE.TorusGeometry(0.036, 0.007, 6, 24); d.scale(1, 1, 0.5); d.translate(0, 0, 0.09); d.userData.tone = 'white'; out.push(fin(xf(d), 'cloth')); });
  // 靠垫上的拉扣、坐垫边的滚边
  [-1.0, -0.63, -0.26, 0.26, 0.63, 1.0].forEach((x, i) => { const b = ball(0.034, 0, 0, 0, 'lime'); b.scale(1, 1, 0.45); b.translate(x, i % 2 ? 0.3 : 0.12, -0.172); out.push(b); });   // 包布扣：同色软包、压进靠垫，不再像五金孔
  // 拉扣周围一圈压褶（暗环假凹陷）
  [-1.0, -0.63, -0.26, 0.26, 0.63, 1.0].forEach((x, i) => { const t = new THREE.TorusGeometry(0.044, 0.008, 8, 32); t.scale(1, 1, 0.5); t.translate(x, i % 2 ? 0.3 : 0.12, -0.176); t.userData.tone = 'green'; out.push(t); });
  // 坐垫顶面一圈包边滚条（闭合圆角矩形）
  [-0.63, 0.63].forEach(x => {
    const w = 0.58, d = 0.455, r = 0.06, y = 0.0, pts = [];
    for (let q = 0; q < 4; q++) { const cx = (q === 0 || q === 3 ? 1 : -1) * (w - r), cz = (q < 2 ? 1 : -1) * (d - r) + 0.1;
      for (let i = 0; i <= 4; i++) { const a = q * Math.PI / 2 + i / 4 * Math.PI / 2; pts.push(new THREE.Vector3(x + cx + Math.cos(a) * r, y, cz + Math.sin(a) * r)); } }
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 160, 0.014, 8, true); g.userData.tone = 'green'; out.push(g);
  });
  // 坐垫底边也包一圈滚条（上下两道滚条夹住侧面，才像真的拉链坐垫套）
  [-0.63, 0.63].forEach(x => {
    const w = 0.6, d = 0.47, r = 0.07, y = -0.222, pts = [];
    for (let q = 0; q < 4; q++) { const cx = (q === 0 || q === 3 ? 1 : -1) * (w - r), cz = (q < 2 ? 1 : -1) * (d - r) + 0.1;
      for (let i = 0; i <= 4; i++) { const a = q * Math.PI / 2 + i / 4 * Math.PI / 2; pts.push(new THREE.Vector3(x + cx + Math.cos(a) * r, y, cz + Math.sin(a) * r)); } }
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 160, 0.012, 8, true); g.userData.tone = 'green'; out.push(g);
  });
  // 靠垫正面一圈滚边
  [-0.63, 0.63].forEach(x => { const w = 0.55, h = 0.27, r = 0.1, pts = [];
    for (let q = 0; q < 4; q++) { const cx = (q === 0 || q === 3 ? 1 : -1) * (w - r), cy = (q < 2 ? 1 : -1) * (h - r);
      for (let i = 0; i <= 4; i++) { const a = q * Math.PI / 2 + i / 4 * Math.PI / 2; pts.push(new THREE.Vector3(x + cx + Math.cos(a) * r, 0.2 + cy + Math.sin(a) * r, -0.168)); } }
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 120, 0.011, 8, true); g.userData.tone = 'mint'; out.push(g); });
  // 座框正面一道同色明线（短针脚）
  for (let x = -1.2; x <= 1.21; x += 0.06) out.push(fin(rbox(0.035, 0.008, 0.006, x, -0.36, 0.627, 'mint', 0.4), 'cloth'));
  // 座框正面中缝：竖向双针明线把正面分成左右两片，对上两块坐垫；右侧坐垫下缝口夹一枚织唛（白底、青柠条、深色字线）
  [-0.022, 0.022].forEach(dx => { for (let y = -0.565; y <= -0.255; y += 0.05) out.push(fin(rbox(0.006, 0.03, 0.006, dx, y, 0.627, 'mint', 0.4), 'cloth')); });
  { const lx = 0.95, ly = -0.27, lz = 0.632;
    out.push(fin(rbox(0.11, 0.075, 0.006, lx, ly, lz, 'white', 0.15), 'cloth'), fin(rbox(0.11, 0.016, 0.007, lx, ly + 0.022, lz + 0.001, 'lime', 0.2), 'cloth'));
    [[0.07, -0.006], [0.045, -0.024]].forEach(([w, dy]) => out.push(fin(rbox(w, 0.007, 0.007, lx, ly + dy, lz + 0.001, 'dark', 0.3), 'cloth')));
    [-0.048, 0.048].forEach(dx => out.push(fin(rbox(0.006, 0.065, 0.008, lx + dx, ly, lz + 0.002, 'mint', 0.3), 'cloth'))); }
  // 靠背露出的上沿一道明线；两侧扶手顶面各两道顺长明线（双针车缝）
  for (let x = -1.2; x <= 1.21; x += 0.06) out.push(fin(rbox(0.035, 0.008, 0.006, x, 0.585, -0.318, 'mint', 0.4), 'cloth'));
  [-1.42, 1.42].forEach(ax => [-0.045, 0.045].forEach(dx => { for (let z = -0.46; z <= 0.57; z += 0.06) out.push(fin(rbox(0.006, 0.006, 0.035, ax + dx, 0.181, z, 'mint', 0.4), 'cloth')); }));
  // 右扶手搭一只毛毡遥控器挂袋：顶面压一条搭片、内侧垂下一片，垂片上缝一只口袋（白色明线收口），袋里插着遥控器，露出带青柠电源键的上半截
  { const x0 = 1.26, z = 0.32;
    out.push(fin(box(0.2, 0.014, 0.22, 1.39, 0.185, z, 'dark', 0.4), 'cloth'), fin(box(0.014, 0.34, 0.22, x0 - 0.008, 0.02, z, 'dark', 0.4), 'cloth'));
    out.push(fin(rbox(0.026, 0.17, 0.2, x0 - 0.026, -0.05, z, 'dark', 0.3), 'cloth'), fin(rbox(0.004, 0.006, 0.18, x0 - 0.04, 0.028, z, 'white', 0.4), 'cloth'));
    out.push(fin(rbox(0.022, 0.22, 0.065, x0 - 0.03, 0.03, z + 0.04, 'dark', 0.35), 'gloss'));
    out.push(fin(ball(0.011, x0 - 0.042, 0.115, z + 0.04, 'lime'), 'anod'));
    [[0.08, 0.025], [0.08, 0.055], [0.055, 0.025], [0.055, 0.055]].forEach(([y, dz]) => out.push(fin(rbox(0.004, 0.012, 0.014, x0 - 0.042, y, z + dz - 0.0, 'white', 0.4), 'satin'))); }
  // 锥形木脚
  [[-1.12, 0.5], [1.12, 0.5], [-1.12, -0.4], [1.12, -0.4]].forEach(([x, z]) =>   // 脚收进来，站在展台最上一级，不再悬在台阶外
   out.push(fin(rod(0.07, 0.045, [x, -0.64, z], [x * 1.03, -0.9, z * 1.08], 'dark'), 'satin'), fin(cyl(0.05, 0.05, x * 1.03, -0.88, z * 1.08, 'white'), 'chrome')));   // 木脚 + 镀铬脚套
  // 每条木脚顶上一块拉丝钢安装板（四颗镀铬螺丝钉进底框），脚底镀铬套下再垫一片黑橡胶防滑垫
  [[-1.12, 0.5], [1.12, 0.5], [-1.12, -0.4], [1.12, -0.4]].forEach(([x, z]) => {
    out.push(fin(rbox(0.17, 0.014, 0.17, x, -0.652, z, 'white', 0.3), 'steel'));
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, c]) => out.push(fin(cyl(0.011, 0.008, x + a * 0.062, -0.661, z + c * 0.062, 'white'), 'chrome')));
    out.push(fin(cyl(0.042, 0.014, x * 1.03, -0.912, z * 1.08, 'dark'), 'rubber')); });
  // 扶手正面滚边内侧一圈镀铬泡钉（复古沙发的钉饰）：沿内缩一圈的圆角矩形等距排开，半颗钉头压进布面
  [-1.42, 1.42].forEach(x => { const w = 0.105, h = 0.305, r = 0.05, pts = [];
    for (let q = 0; q < 4; q++) { const cx = (q === 0 || q === 3 ? 1 : -1) * (w - r), cy = (q < 2 ? 1 : -1) * (h - r);
      for (let i = 0; i <= 6; i++) { const a = q * Math.PI / 2 + i / 6 * Math.PI / 2; pts.push(new THREE.Vector3(x + cx + Math.cos(a) * r, -0.18 + cy + Math.sin(a) * r, 0.65)); } }
    const c = new THREE.CatmullRomCurve3(pts, true), n = 34;
    for (let i = 0; i < n; i++) { const p = c.getPointAt(i / n), b = ball(0.0115, 0, 0, 0, 'white'); b.scale(1, 1, 0.55); b.translate(p.x, p.y, p.z); out.push(fin(b, 'chrome')); } });
  // 扶手正面一圈滚边
  [-1.42, 1.42].forEach(x => { const w = 0.15, h = 0.35, r = 0.08, pts = [];
    for (let q = 0; q < 4; q++) { const cx = (q === 0 || q === 3 ? 1 : -1) * (w - r), cy = (q < 2 ? 1 : -1) * (h - r);
      for (let i = 0; i <= 4; i++) { const a = q * Math.PI / 2 + i / 4 * Math.PI / 2; pts.push(new THREE.Vector3(x + cx + Math.cos(a) * r, -0.18 + cy + Math.sin(a) * r, 0.655)); } }
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 120, 0.016, 8, true); g.userData.tone = 'green'; out.push(g); });
  // 靠背前上棱一圈包边滚条：沿靠背正面和顶面交接的圆角棱走，两侧顺竖棱往下收进扶手后面（真布艺沙发靠背的轮廓都靠这道滚条撑出来）
  { const X = 1.232, Y = 0.627, r = 0.07, z = -0.348, pts = [new THREE.Vector3(-X, 0.12, z), new THREE.Vector3(-X, 0.4, z)];
    for (let i = 0; i <= 6; i++) { const a = Math.PI - i / 6 * Math.PI / 2; pts.push(new THREE.Vector3(-X + r + Math.cos(a) * r, Y - r + Math.sin(a) * r, z)); }
    for (let i = 0; i <= 6; i++) { const a = Math.PI / 2 - i / 6 * Math.PI / 2; pts.push(new THREE.Vector3(X - r + Math.cos(a) * r, Y - r + Math.sin(a) * r, z)); }
    pts.push(new THREE.Vector3(X, 0.4, z), new THREE.Vector3(X, 0.12, z));
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.017, 8, false); g.userData.tone = 'green'; out.push(g); }
  // 左扶手上搭一条针织毯：顶面一块 + 外侧垂下一块 + 卷边，垂下部分两道青柠条纹
  { // 一整片顺着扶手顶面绕过外角垂下的毯子（中线偏移出厚度后挤出），不再是两块板拼接
    const c = [], t = 0.032, R = 0.09, cx = -1.58 + R, cy = 0.18 - R;
    for (let i = 0; i <= 6; i++) c.push([-1.3 + (cx + 0.02 - -1.3) * i / 6, 0.18 + t / 2 - 0.006 * Math.sin(i / 6 * Math.PI)]);
    for (let i = 1; i <= 10; i++) { const a = Math.PI / 2 + i / 10 * Math.PI / 2; c.push([cx + 0.02 + Math.cos(a) * (R + 0.02 + t / 2), cy + Math.sin(a) * (R + t / 2)]); }
    for (let i = 1; i <= 8; i++) c.push([-1.58 - t / 2 - 0.02 - 0.012 * Math.sin(i / 8 * Math.PI), cy - (cy + 0.3) * i / 8]);
    const N = c.map((p, i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); return [-dy / l, dx / l]; });
    const pts = [...c.map((p, i) => [p[0] + N[i][0] * t / 2, p[1] + N[i][1] * t / 2]), ...c.map((p, i) => [p[0] - N[i][0] * t / 2, p[1] - N[i][1] * t / 2]).reverse()];
    const g = new THREE.ExtrudeGeometry(shapeFromPts(pts), { depth: 0.72, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.008, bevelSegments: 3, curveSegments: 8 });
    g.translate(0, 0, 0.12 - 0.36); g.userData.tone = 'white'; out.push(fin(g, 'cloth')); }
  [-0.12, -0.18].forEach(y => out.push(fin(rbox(0.02, 0.03, 0.75, -1.645, y, 0.12, 'lime', 0.4), 'cloth')));
  [-0.27, -0.12, 0.03, 0.18, 0.33, 0.48].forEach(z => out.push(fin(rbox(0.012, 0.07, 0.012, -1.635, -0.34, z, 'white', 0.4), 'cloth')));   // 流苏
  return out.map(g => { g.translate(0, 0.25, 0); g.scale(1.05, 1.25, 1.05); return g; });
}
function geoWrench() {
  const R = 0.5, cy = 0.75, hw = 0.17, pts = [];
  const a0 = Math.atan2(-Math.sqrt(R * R - hw * hw), hw);
  for (let a = a0; a <= Math.PI / 3; a += 0.06) pts.push([Math.cos(a) * R, cy + Math.sin(a) * R]);
  pts.push([0.18, cy + 0.42], [0.18, cy - 0.02], [-0.18, cy - 0.02], [-0.18, cy + 0.42]);
  for (let a = (2 * Math.PI) / 3; a <= Math.PI - a0; a += 0.06) pts.push([Math.cos(a) * R, cy + Math.sin(a) * R]);
  pts.push([-hw, -1.05]);
  for (let a = Math.PI; a <= 2 * Math.PI; a += 0.15) pts.push([Math.cos(a) * hw, -1.05 + Math.sin(a) * hw]);
  pts.push([hw, -1.05]);
  const s = shapeFromPts(pts);
  const hole = new THREE.Path(); hole.absarc(0, -0.95, 0.07, 0, Math.PI * 2, true); s.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(s, EXT(0.42, 0.07));
  g.computeBoundingBox(); const C = g.boundingBox.getCenter(new THREE.Vector3()), zf = g.boundingBox.max.z - C.z;
  const out = [g];
  [1, -1].forEach(sd => {   // 正反两面
    out.push(fin(rbox(0.2, 0.62, 0.03, 0, -0.42, C.z + sd * (zf + 0.002), 'dark', 0.5), 'rubber'));   // 手柄防滑胶条
    for (let i = 0; i < 9; i++) out.push(fin(rbox(0.17, 0.022, 0.02, 0, -0.68 + i * 0.065, C.z + sd * (zf + 0.018), 'dark', 0.5), 'rubber'));   // 胶条横向防滑棱
    const t = []; segText(t, '17', 0, 0, 0, 0.13); t.forEach(q => { q.translate(-0.05, 0, 0); q.rotateZ(Math.PI / 2); q.translate(0, 0.08, C.z + sd * (zf + 0.004)); q.userData.tone = 'white'; out.push(fin(q, 'chrome')); });   // 钢印尺寸，顺着手柄方向
    [-1, 1].forEach(sx => out.push(fin(rbox(0.008, 1.0, 0.006, sx * 0.145, -0.3, C.z + sd * (zf + 0.002), 'white', 0.003), 'chrome')));   // 手柄锻造侧棱高光线
    [-0.78, 0.2].forEach(y => out.push(fin(rbox(0.29, 0.006, 0.006, 0, y, C.z + sd * (zf + 0.002), 'white', 0.003), 'chrome')));   // 棱线两端收口
    { const len = Math.PI * 2 - (Math.PI / 3 + 0.5); const arc = new THREE.TorusGeometry(0.4, 0.008, 6, 80, len); arc.rotateZ(Math.PI * 2 / 3 + 0.25); arc.translate(0, cy, C.z + sd * (zf + 0.001)); arc.userData.tone = 'white'; out.push(fin(arc, 'chrome')); }   // 头部车削台阶线，避开开口
    { const b = new THREE.TorusGeometry(0.075, 0.012, 8, 32); b.translate(0, cy - 0.22, C.z + sd * (zf - 0.004)); b.userData.tone = 'lime'; out.push(fin(b, 'anod')); }   // 头部中心一枚青柠铆标
    const r = new THREE.TorusGeometry(0.1, 0.018, 10, 40); r.translate(0, -0.95, C.z + sd * (zf - 0.005)); r.userData.tone = 'lime'; out.push(fin(r, 'anod'));   // 挂孔护圈
    { const cv = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, C.z + sd * (zf - 0.004))), true, 'centripetal'); const e = new THREE.TubeGeometry(cv, 140, 0.011, 4, true); e.userData.tone = 'white'; out.push(fin(e, 'chrome')); }   // 外轮廓抛光倒角：沿整圈边缘一道镀铬亮线，像锻打后抛出来的斜边
  });
  // 正面头部左侧沿圆弧钢印「CR-V」（铬钒钢材质标，真扳手头上都打这个），字头朝外、顺弧往上读
  { const h = 0.07, w = 0.042, t = 0.008, L = { C: [[0, h / 2, w, t], [0, -h / 2, w, t], [-w / 2, 0, t, h]], R: [[-w / 2, 0, t, h], [0, h / 2, w, t], [0, 0, w, t], [w / 2, h / 4, t, h / 2], ['d', w / 2 * 0.1, -h / 4, t, h / 2 * 1.15, 0.45]], '-': [[0, 0, w * 0.7, t]], V: [['d', -w / 4, 0, t, h * 1.03, 0.29], ['d', w / 4, 0, t, h * 1.03, -0.29]] };
    const str = 'CR-V', r0 = 0.31, step = 0.19, z = C.z + zf + 0.004;
    [...str].forEach((ch, i) => { const th = Math.PI + (str.length - 1) / 2 * step - i * step;
      L[ch].forEach(q => { const d = q[0] === 'd', [x, y, bw, bh, rot] = d ? q.slice(1) : q; const g = rbox(bw, bh, 0.006, 0, 0, 0, 'white', 0.3); if (d) g.rotateZ(rot); g.translate(x, y, 0);
        g.rotateZ(th - Math.PI / 2); g.translate(r0 * Math.cos(th), cy + r0 * Math.sin(th), z); out.push(fin(g, 'chrome')); }); }); }
  // 正面头部右侧沿圆弧再钢印「15°」：开口相对手柄偏转的角度（真开口扳手头上都标），与 CR-V 同一圈半径；字头朝里、顺弧往上读，从镜头看是正的
  { const h = 0.07, w = 0.042, t = 0.008, L = { 1: [[0, 0, t, h]], 5: [[0, h / 2, w, t], [-w / 2, h / 4, t, h / 2], [0, 0, w, t], [w / 2, -h / 4, t, h / 2], [0, -h / 2, w, t]] };
    const str = '15o', r0 = 0.31, step = 0.15, z = C.z + zf + 0.004;
    [...str].forEach((ch, i) => { const th = -0.12 - step + i * step, X = g => { g.rotateZ(th + Math.PI / 2); g.translate(r0 * Math.cos(th), cy + r0 * Math.sin(th), z); out.push(fin(g, 'chrome')); };
      if (ch === 'o') { const o = new THREE.TorusGeometry(0.013, 0.004, 6, 20); o.translate(-0.01, h / 2 - 0.013, 0); o.userData.tone = 'white'; X(o); return; }
      L[ch].forEach(([x, y, bw, bh]) => { const g = rbox(bw, bh, 0.006, 0, 0, 0, 'white', 0.3); g.translate(x, y, 0); X(g); }); }); }
  // 手柄两侧窄面：锻造工字槽（深色拉丝钢凹槽 + 上下两道镀铬棱线），左侧槽底再压一道青柠阳极细线
  //   左侧窄面因头部弧线收尾点略外，是一条微斜线：按真实斜率把槽条转过去贴面
  { const tl = pts[pts.findIndex(q => q[1] === -1.05) - 1], k = (tl[0] + hw) / (tl[1] + 1.05);
    [-1, 1].forEach(sx => { const rz = sx < 0 ? -Math.atan(k) : 0, x = sx < 0 ? -hw + k * 0.63 - 0.072 : hw + 0.072;
      const P = (g, dx) => g.rotateZ(rz).translate(x + dx, -0.42, 0);
      out.push(fin(P(rbox(0.008, 1.0, 0.17, 0, 0, C.z, 'dark', 0.3), 0), 'steel'));
      [-1, 1].forEach(sz => out.push(fin(P(rbox(0.01, 1.02, 0.012, 0, 0, C.z + sz * 0.092, 'white', 0.004), sx * 0.002), 'chrome')));
      if (sx < 0) out.push(fin(P(rbox(0.006, 0.8, 0.018, 0, 0, C.z, 'lime', 0.004), -0.004), 'anod')); }); }
  [-1, 1].forEach(sx => out.push(fin(rbox(0.03, 0.38, 0.46, sx * 0.1, cy + 0.24, C.z, 'white', 0.3), 'chrome')));   // 开口两侧夹持面
  out.push(fin(rbox(0.2, 0.03, 0.46, 0, cy + 0.055, C.z, 'white', 0.3), 'chrome'));
  // 开口里卡着一颗 17 号六角螺母：对边正好贴住两侧夹持面，中间穿一截带螺纹的螺栓，两头露出来
  { const ny = cy + 0.19, hp = [], rr = 0.083 / Math.cos(Math.PI / 6);
    for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; hp.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
    const ns = shapeFromPts(hp), nh = new THREE.Path(); nh.absarc(0, 0, 0.042, 0, Math.PI * 2, true); ns.holes.push(nh);
    const n = new THREE.ExtrudeGeometry(ns, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.008, bevelSegments: 2, curveSegments: 16 });
    n.translate(0, ny, C.z - 0.11); n.userData.tone = 'white'; out.push(fin(n, 'steel'));
    const b = cyl(0.04, 0.62, 0, 0, 0, 'white', Math.PI / 2); b.translate(0, ny, C.z); out.push(fin(b, 'chrome'));
    for (let i = 0; i < 22; i++) { const z = -0.3 + i * 0.0286; if (Math.abs(z) < 0.13) continue; const t = new THREE.TorusGeometry(0.04, 0.006, 4, 20); t.translate(0, ny, C.z + z); t.userData.tone = 'white'; out.push(fin(t, 'chrome')); } }
  // 挂孔里穿一只双圈镀铬钥匙环（真扳手挂墙板、串成一挂的那种），绕过手柄尾端、往一侧斜垂
  [-0.013, 0.013].forEach(dx => { const k = new THREE.TorusGeometry(0.21, 0.012, 8, 72); k.rotateY(Math.PI / 2); k.scale(1, 1, 1.5); k.translate(dx, -0.21, 0); k.rotateZ(0.45); k.translate(0, -0.95, C.z); k.userData.tone = 'white'; out.push(fin(k, 'chrome')); });
  return out.map(q => { if (q !== g) q.translate(-C.x, -C.y, -C.z); else g.center(); q.rotateZ(-0.62); q.scale(1.25, 1.25, 1.25); return q; });
}
function geoDrop() {
  const prof = [];
  for (let i = 0; i <= 64; i++) { const t = (i / 64) * Math.PI; prof.push(new THREE.Vector2(Math.sin(t) * Math.pow(Math.sin(t / 2), 1.1) * 1.0, Math.cos(t) * 1.25)); }
  const g = new THREE.LatheGeometry(prof, 96); g.translate(0, 0.1, 0); g.userData.tone = 'mint';
  const out = [g];
  // 落点：一汪薄水面 + 两圈涟漪
  { const p = new THREE.CylinderGeometry(0.62, 0.64, 0.02, 64); p.translate(0, -1.502, 0); p.userData.tone = 'mint'; out.push(p);
    const m = new THREE.TorusGeometry(0.625, 0.014, 10, 96); m.rotateX(Math.PI / 2); m.scale(1, 0.7, 1); m.translate(0, -1.494, 0); m.userData.tone = 'mint'; out.push(m); }   // 水面边缘一圈表面张力形成的圆润水边
  [[0.82, 0.012], [1.08, 0.008]].forEach(([r, t]) => { const q = new THREE.TorusGeometry(r, t, 8, 96); q.rotateX(Math.PI / 2); q.scale(1, 1, 1); q.translate(0, -1.49, 0); q.userData.tone = 'white'; out.push(fin(q, 'glass')); });
  // 水冠：落点边缘一圈向外翻的细水柱，柱尖挂一颗水珠
  for (let i = 0; i < 12; i++) {
    const h = 0.12 + 0.07 * Math.abs(Math.sin(i * 2.3)), a = (i / 12) * Math.PI * 2 + 0.13;
    const c = new THREE.CylinderGeometry(0.007, 0.028, h, 10); c.translate(0, h / 2, 0);
    const b = new THREE.SphereGeometry(0.02 + 0.008 * Math.abs(Math.cos(i * 1.7)), 12, 10); b.translate(0, h + 0.012, 0);
    [c, b].forEach(q => { q.rotateZ(-0.38); q.translate(0.6, -1.5, 0); q.rotateY(a); q.userData.tone = 'mint'; out.push(q); });
  }
  // 水冠薄壁：水柱根部连成一圈向外微张的薄水膜，上沿呈波浪齿，齿尖正对每根水柱
  { const w = new THREE.CylinderGeometry(0.635, 0.6, 1, 120, 1, true), P = w.attributes.position;
    for (let k = 0; k < P.count; k++) { const x = P.getX(k), z = P.getZ(k), top = P.getY(k) > 0, ph = Math.atan2(-z, x);
      const crest = Math.pow(0.5 + 0.5 * Math.cos(12 * (ph - 0.13)), 3); P.setY(k, top ? -1.5 + 0.035 + 0.07 * crest : -1.505); if (top) { const rr = 0.6 + 0.37 * (0.035 + 0.07 * crest); const q = Math.hypot(x, z); P.setX(k, x / q * rr); P.setZ(k, z / q * rr); } }
    w.computeVertexNormals(); w.userData.tone = 'mint'; out.push(w); }
  // 回弹水柱：落点正中央往上弹起的一根细水柱（Worthington jet），根部一圈隆起，柱顶挂一颗即将断开的水珠
  { const j = new THREE.LatheGeometry([[0, -1.5], [0.11, -1.5], [0.075, -1.47], [0.04, -1.42], [0.026, -1.34], [0.02, -1.29], [0, -1.285]].map(([x, y]) => new THREE.Vector2(x, y)), 32); j.userData.tone = 'mint'; out.push(j);
    const t = new THREE.TorusGeometry(0.13, 0.016, 8, 48); t.rotateX(Math.PI / 2); t.scale(1, 0.6, 1); t.translate(0, -1.492, 0); t.userData.tone = 'mint'; out.push(t);
    const b = new THREE.SphereGeometry(0.036, 16, 12); b.scale(1, 1.15, 1); b.translate(0, -1.245, 0); b.userData.tone = 'mint'; out.push(b); }
  // 焦散光斑：水滴像透镜把光聚到水面上，落点一侧留一圈发亮的弯月形亮边 + 内里一层淡淡的亮斑
  { const cx = 0.3, cz = 0.26, ang = Math.atan2(cz, cx);
    [[0.11, 0.007, 1], [0.065, 0.005, 0.75]].forEach(([r, t, k]) => { const q = new THREE.TorusGeometry(r, t, 6, 64, Math.PI * 1.3 * k); q.rotateZ(-Math.PI * 0.65 * k); q.rotateX(Math.PI / 2); q.scale(1.35, 1, 0.85); q.rotateY(-ang); q.translate(cx, -1.489, cz); out.push(fin(q, 'led')); q.userData.tone = 'white'; });
    const d = new THREE.CircleGeometry(0.1, 40); d.rotateX(-Math.PI / 2); d.scale(1.3, 1, 0.8); d.rotateY(-ang); d.translate(cx, -1.4905, cz); d.userData.tone = 'white'; out.push(fin(d, 'glass')); }
  // 溅起的小水珠
  [[0.78, -1.28, 0.2, 0.07], [-0.7, -1.2, -0.25, 0.055], [0.25, -1.08, -0.72, 0.045], [-0.35, -1.33, 0.62, 0.04]].forEach(([x, y, z, r]) => {
    const d = new THREE.LatheGeometry(prof.map(v => new THREE.Vector2(v.x * r, v.y * r)), 24); d.translate(x, y, z); d.userData.tone = 'mint'; out.push(d); });
  // 水滴底部内侧一道聚光亮弧：水滴像凸透镜，把上方来的光聚在背光一侧的下缘，形成一弯发亮的月牙
  [[0.4, -0.84, 0.011, 1.6], [0.32, -0.88, 0.006, 1.2]].forEach(([r, y, t, arc]) => { const q = new THREE.TorusGeometry(r, t, 6, 48, arc); q.rotateZ(-arc / 2); q.rotateX(Math.PI / 2); q.rotateY(-Math.PI / 2 - 0.35); q.rotateX(0.45); q.translate(0, y, 0); q.userData.tone = 'white'; out.push(fin(q, 'led')); });
  // 水滴左上方映出一扇四格窗：四块贴着曲面弯成枕形的淡亮窗格（格间留出窗棂的缝），像水面反光而不是贴图，读成「透亮的水」而不是一块绿胶
  { const P = (t, ph) => { const r = Math.sin(t) * Math.pow(Math.sin(t / 2), 1.1) * 1.004; return [r * Math.sin(ph), Math.cos(t) * 1.25 + 0.1, r * Math.cos(ph)]; };
    const t0 = 1.12, t1 = 1.46, p0 = -0.78, p1 = -0.38, gt = 0.012, gp = 0.014, tm = (t0 + t1) / 2, pm = (p0 + p1) / 2;
    [[t0, tm - gt], [tm + gt, t1]].forEach(([ta, tb]) => [[p0, pm - gp], [pm + gp, p1]].forEach(([pa, pb]) => {
      const q = new THREE.PlaneGeometry(1, 1, 6, 6), A = q.attributes.position;
      for (let k = 0; k < A.count; k++) { const u = A.getX(k) + 0.5, v = 0.5 - A.getY(k); A.setXYZ(k, ...P(ta + (tb - ta) * v, pa + (pb - pa) * u)); }
      q.computeVertexNormals(); q.userData.tone = 'white'; out.push(fin(q, 'codeW')); })); }
  // 右侧轮廓内一道窄亮缘：透明水滴背光一侧，光在水里折射后沿边缘透出一条细亮边（真水滴照片里最典型的高光），贴着曲面做成弯带，中段最宽、两头收尖
  { const P = (t, ph) => { const r = Math.sin(t) * Math.pow(Math.sin(t / 2), 1.1) * 1.012; return [r * Math.sin(ph), Math.cos(t) * 1.25 + 0.1, r * Math.cos(ph)]; };
    [[1.0, 2.5, 1.2, 0.045], [1.5, 2.25, 1.06, 0.018]].forEach(([ta, tb, ph, hw]) => {
      const q = new THREE.PlaneGeometry(1, 1, 2, 40), A = q.attributes.position;
      for (let k = 0; k < A.count; k++) { const u = A.getX(k), v = 0.5 - A.getY(k); A.setXYZ(k, ...P(ta + (tb - ta) * v, ph - u * 2 * hw * Math.pow(Math.sin(Math.PI * v), 0.7))); }
      q.computeVertexNormals(); q.userData.tone = 'white'; out.push(fin(q, 'glint')); }); }
  // 水滴里的几颗气泡
  [[0.18, -0.55, 0.25, 0.06], [-0.22, -0.2, 0.1, 0.04], [0.05, -0.8, -0.2, 0.035], [0.3, -0.35, -0.05, 0.025]].forEach(([x, y, z, r]) => { const b = new THREE.SphereGeometry(r, 16, 12); b.translate(x, y, z); b.userData.tone = 'white'; out.push(fin(b, 'glass')); });
  return out;
}
function geoHouse() {
  const out = [];
  const rb = (w, h, d, x, y, z, tone, r = 0.3) => { const g = new RoundedBoxGeometry(w, h, d, 5, Math.min(w, h, d) * r); g.translate(x, y, z); g.userData.tone = tone; out.push(g); return g; };
  rb(2.0, 1.3, 1.5, 0, -0.45, 0, 'white', 0.12);
  const roof = new THREE.ExtrudeGeometry(shapeFromPts([[-1.3, 0], [1.3, 0], [0, 1.05]]), EXT(1.6, 0.09));
  roof.translate(0, 0.2, -0.8); out.push(roof);
  rb(0.3, 0.62, 0.3, 0.62, 0.75, -0.2);
  rb(0.48, 0.8, 0.14, 0, -0.71, 0.76, 'lime');
  rb(0.42, 0.36, 0.12, -0.62, -0.35, 0.76, 'lime'); rb(0.42, 0.36, 0.12, 0.62, -0.35, 0.76, 'lime');
  return out.map(g => { g.scale(1.1, 1.1, 1.1); return g; });  // tone 跟着 userData 走
}

const UP = new THREE.Vector3(0, 1, 0);
function rbox(w, h, d, x, y, z, tone, r = 0.3) { const g = new RoundedBoxGeometry(w, h, d, 5, Math.min(w, h, d) * r); g.translate(x, y, z); g.userData.tone = tone; return g; }
function rod(r0, r1, a, b, tone) {   // 从 a 到 b 的圆柱
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
  const g = new THREE.CylinderGeometry(r1, r0, d.length(), 40, 1);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
  g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); g.userData.tone = tone; return g;
}
function ball(r, x, y, z, tone) { const g = new THREE.SphereGeometry(r, 40, 24); g.translate(x, y, z); g.userData.tone = tone; return g; }
function keycap(w, h, d, x, y, z, tone) { const g = new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * 0.35); g.translate(x, y, z); g.userData.tone = tone; return g; }
function tube(pts, r, tone) { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 64, r, 10); g.userData.tone = tone; return g; }
function cyl(r, h, x, y, z, tone, rx = 0) { const g = new THREE.CylinderGeometry(r, r, h, 40); if (rx) g.rotateX(rx); g.translate(x, y, z); g.userData.tone = tone; return g; }

function geoLamp() {
  const base = new THREE.CylinderGeometry(0.62, 0.72, 0.16, 64); base.translate(-0.25, -1.3, 0); base.userData.tone = 'white'; base.userData.fin = 'paint';
  const shR = g => { g.rotateZ(0.75); g.translate(0.72, 0.55, 0); return g; };
  const shade = shR(new THREE.CylinderGeometry(0.2, 0.72, 0.78, 64, 1, true)); shade.userData.tone = 'lime'; shade.userData.fin = 'paint';
  const shadeIn = shR(new THREE.CylinderGeometry(0.19, 0.7, 0.76, 64, 1, true)); shadeIn.userData.tone = 'white'; shadeIn.userData.fin = 'satin';
  const rim = new THREE.TorusGeometry(0.72, 0.03, 10, 64); rim.rotateX(Math.PI / 2); rim.translate(0, -0.39, 0); shR(rim); rim.userData.tone = 'dark'; rim.userData.fin = 'chrome';
  const out = [base, fin(cyl(0.5, 0.03, -0.25, -1.21, 0, 'dark'), 'chrome'), fin(cyl(0.07, 0.06, 0.1, -1.2, 0.35, 'lime'), 'satin'), fin(cyl(0.085, 0.02, 0.1, -1.23, 0.35, 'white'), 'chrome'),   // 底座压圈、开关
    fin(cyl(0.7, 0.03, -0.25, -1.395, 0, 'dark'), 'rubber'),   // 底座防滑胶圈
    fin(rod(0.08, 0.07, [-0.25, -1.22, 0], [-0.05, 0.45, 0]), 'paint'), fin(ball(0.13, -0.05, 0.45, 0, 'dark'), 'chrome'), fin(cyl(0.05, 0.3, -0.05, 0.45, 0, 'white', Math.PI / 2), 'satin'),
    fin(rod(0.065, 0.06, [-0.05, 0.45, 0], [0.5, 0.92, 0]), 'paint'), fin(ball(0.11, 0.5, 0.92, 0, 'dark'), 'chrome'), shade, shadeIn, rim, fin(ball(0.2, 0.88, 0.38, 0, 'white'), 'led'),
    fin(tube([[-0.6, -1.3, -0.3], [-0.95, -1.36, -0.5], [-1.3, -1.38, -0.2], [-1.6, -1.38, 0.3]], 0.025, 'dark'), 'rubber')];   // 电线
  // 灯头供电线：从底座顶面出线，贴着下臂、绕过肘关节背后、再贴上臂进灯座壳，三只青柠线夹把线卡在臂上（真摇臂台灯的走线方式）
  { const c = new THREE.CatmullRomCurve3([[-0.33, -1.2, -0.12], [-0.3, -0.9, -0.1], [-0.2, -0.3, -0.095], [-0.11, 0.3, -0.09], [-0.1, 0.5, -0.16], [0.05, 0.6, -0.11], [0.4, 0.85, -0.095], [0.6, 0.95, -0.06]].map(p => new THREE.Vector3(...p)));
    const t = new THREE.TubeGeometry(c, 90, 0.016, 6, false); t.userData.tone = 'dark'; out.push(fin(t, 'rubber'));
    [[[-0.25, -1.22, 0], [-0.05, 0.45, 0], 0.3], [[-0.25, -1.22, 0], [-0.05, 0.45, 0], 0.7], [[-0.05, 0.45, 0], [0.5, 0.92, 0], 0.55]].forEach(([a, b, u]) => {
      const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A).normalize(), p = A.clone().lerp(B, u);
      const k = new THREE.TorusGeometry(0.082, 0.014, 6, 28); k.scale(1, 1.25, 1); k.translate(0, -0.02, 0);
      k.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d));
      const side = new THREE.Vector3(0, 0, -1).projectOnPlane(d).normalize();   // 夹子往后偏，把线一起包住
      k.translate(p.x + side.x * 0.03, p.y + side.y * 0.03, p.z + side.z * 0.03); k.userData.tone = 'lime'; out.push(fin(k, 'satin')); }); }
  // 灯罩侧面调光手柄：镀铬底座片 + 镀铬短杆 + 青柠胶头（真建筑师台灯用它扳灯头角度）
  { const y = -0.05, r = 0.2 + (0.39 - y) / 0.78 * 0.52;
    const pl = new THREE.CylinderGeometry(0.05, 0.05, 0.016, 24); pl.rotateX(Math.PI / 2); pl.translate(0, y, r + 0.006); pl.userData.tone = 'white'; out.push(fin(shR(pl), 'chrome'));
    const st = new THREE.CylinderGeometry(0.018, 0.022, 0.16, 16); st.rotateX(Math.PI / 2); st.translate(0, y, r + 0.09); st.userData.tone = 'white'; out.push(fin(shR(st), 'chrome'));
    const kn = new THREE.SphereGeometry(0.048, 20, 14); kn.scale(1, 1, 1.35); kn.translate(0, y, r + 0.2); kn.userData.tone = 'lime'; out.push(fin(shR(kn), 'satin'));
    const ring = new THREE.TorusGeometry(0.03, 0.006, 6, 24); ring.translate(0, y, r + 0.145); ring.userData.tone = 'white'; out.push(fin(shR(ring), 'chrome')); }
  // 灯罩尾部灯座壳 + 散热槽
  { const h = new THREE.CylinderGeometry(0.17, 0.21, 0.16, 48); h.translate(0, 0.46, 0); shR(h); h.userData.tone = 'dark'; out.push(fin(h, 'satin'));
    for (let i = 0; i < 8; i++) { const v = rbox(0.012, 0.1, 0.03, 0, 0.46, 0.19, 'dark', 0.4); v.rotateY(i / 8 * Math.PI * 2); shR(v); out.push(fin(v, 'gloss')); } }
  // 两段臂旁的平衡弹簧（螺旋管，平行于臂、往前偏一点）
  const spring = (a, b, dz) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), pts = [], n = 160, turns = 16;
    for (let i = 0; i <= n; i++) { const t = i / n, p = A.clone().lerp(B, t), ang = t * turns * Math.PI * 2; p.x += Math.cos(ang) * 0.03; p.z += dz + Math.sin(ang) * 0.03; pts.push(p); }
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 400, 0.007, 6); g.userData.tone = 'white'; return fin(g, 'steel'); };
  out.push(spring([-0.12, -0.75, 0], [-0.07, 0.15, 0], 0.13), spring([0.08, 0.6, 0], [0.38, 0.85, 0], 0.12));
  out.push(fin(rod(0.012, 0.012, [-0.12, -0.75, 0.13], [-0.2, -0.95, 0.03], 'white'), 'chrome'), fin(rod(0.012, 0.012, [-0.07, 0.15, 0.13], [-0.05, 0.3, 0.05], 'white'), 'chrome'));   // 弹簧挂钩
  // 灯罩上两道冲压加强筋（细、半嵌进罩面，读成压出来的筋而不是缠上去的线）
  [-0.1, 0.15].forEach(y => { const r = 0.2 + 0.52 * (0.39 - y) / 0.78 + 0.001; const t = new THREE.TorusGeometry(r, 0.005, 6, 80); t.rotateX(Math.PI / 2); t.translate(0, y, 0); shR(t); t.userData.tone = 'lime'; out.push(fin(t, 'paint')); });
  // 灯罩顶部两排交错的散热孔：顺着锥面倾斜贴合，深色小圆孔一圈 28 个（真金属灯罩在灯泡上方开孔散热）
  [[0.29, 0], [0.235, 0.5]].forEach(([y, off]) => { const r = 0.2 + 0.52 * (0.39 - y) / 0.78 + 0.002;
    for (let i = 0; i < 28; i++) { const h = new THREE.CircleGeometry(0.014, 12); h.rotateX(-0.588); h.translate(0, y, r); h.rotateY((i + off) / 28 * Math.PI * 2); shR(h); h.userData.tone = 'dark'; out.push(fin(h, 'rubber')); } });
  // 底座上的 U 形铰链夹片：臂根像是被夹住转动，而不是直接插进底座
  [0.1, -0.1].forEach(z => out.push(fin(rbox(0.22, 0.26, 0.03, -0.25, -1.1, z, 'dark', 0.3), 'satin')));
  out.push(fin(rbox(0.26, 0.04, 0.24, -0.25, -1.2, 0, 'dark', 0.3), 'satin'));
  // 底座上沿一道青柠描线，压圈外一圈车削细纹
  { const t = new THREE.TorusGeometry(0.625, 0.006, 6, 96); t.rotateX(Math.PI / 2); t.translate(-0.25, -1.222, 0); t.userData.tone = 'lime'; out.push(fin(t, 'paint')); }
  { const t = new THREE.TorusGeometry(0.53, 0.004, 4, 96); t.rotateX(Math.PI / 2); t.translate(-0.25, -1.221, 0); t.userData.tone = 'white'; out.push(fin(t, 'chrome')); }
  // 底座正面斜壁上贴一块亮黑铭牌（顺着锥面弯），印一道青柠字线 + 一道白色规格字线，两端各一颗镀铬铆钉
  { const sec = (dr, h, y, t0, w, tone, f) => { const g = new THREE.CylinderGeometry(0.67 - (y + h / 2) * 0.625 + dr, 0.67 - (y - h / 2) * 0.625 + dr, h, 16, 1, true, t0, w); g.translate(-0.25, -1.3 + y, 0); g.userData.tone = tone; out.push(fin(g, f)); };
    sec(0.004, 0.085, 0, -0.12, 0.42, 'dark', 'gloss');
    sec(0.007, 0.016, 0.017, -0.04, 0.2, 'lime', 'code');
    sec(0.007, 0.01, -0.018, -0.04, 0.27, 'white', 'codeW');
    [-0.09, 0.27].forEach(t => { const r = 0.67 + 0.006, b = ball(0.011, 0, 0, 0, 'white'); b.translate(-0.25 + r * Math.sin(t), -1.3, r * Math.cos(t)); out.push(fin(b, 'chrome')); }); }
  // 电线出线处的胶质护套
  out.push(fin(rod(0.045, 0.032, [-0.5, -1.3, -0.24], [-0.68, -1.33, -0.36], 'dark'), 'rubber'));
  // 关节旋钮：阳极青柠
  [[-0.25, -1.1, 0.13], [-0.05, 0.45, 0.16], [0.5, 0.92, 0.13]].forEach(([x, y, z]) => out.push(fin(cyl(0.07, 0.05, x, y, z, 'lime', Math.PI / 2), 'anod'), fin(cyl(0.025, 0.012, x, y, z + 0.03, 'white', Math.PI / 2), 'chrome')));
  // 关节旋钮外缘一圈滚花竖齿（手拧不打滑），旋钮和臂之间垫一片拉丝钢摩擦垫圈
  [[-0.25, -1.1, 0.13], [-0.05, 0.45, 0.16], [0.5, 0.92, 0.13]].forEach(([x, y, z]) => {
    for (let i = 0; i < 30; i++) { const r = rbox(0.009, 0.008, 0.042, 0.07, 0, 0, 'lime', 0.4); r.rotateZ(i / 30 * Math.PI * 2); r.translate(x, y, z); out.push(fin(r, 'anod')); }
    out.push(fin(cyl(0.078, 0.008, x, y, z - 0.031, 'white', Math.PI / 2), 'steel')); });
  // 电线：中段一只串接开关（亮黑壳 + 青柠翘板），末端插头（白壳 + 两根镀铬插脚），不再是一截剪断的线头
  { const cv = new THREE.CatmullRomCurve3([[-0.6, -1.3, -0.3], [-0.95, -1.36, -0.5], [-1.3, -1.38, -0.2], [-1.6, -1.38, 0.3]].map(p => new THREE.Vector3(...p)));
    const at = (u, parts) => { const p = cv.getPoint(u), tg = cv.getTangent(u), ry = Math.atan2(tg.x, tg.z); parts.forEach(g => { g.rotateY(ry); g.translate(p.x, p.y, p.z); out.push(g); }); };
    at(0.66, [fin(rbox(0.1, 0.06, 0.22, 0, 0.01, 0, 'dark', 0.4), 'gloss'), fin(rbox(0.05, 0.02, 0.09, 0, 0.045, 0.01, 'lime', 0.4), 'satin'), fin(rbox(0.104, 0.006, 0.224, 0, -0.005, 0, 'white', 0.3), 'chrome')]);
    const e = cv.getPoint(1), tg = cv.getTangent(1), ry = Math.atan2(tg.x, tg.z);
    [fin(rbox(0.17, 0.11, 0.17, 0, 0.02, 0.07, 'white', 0.35), 'satin'), fin(rod(0.04, 0.028, [0, 0, -0.04], [0, 0, 0.0], 'dark'), 'rubber'),
      ...[-0.04, 0.04].map(x => fin(rbox(0.012, 0.035, 0.1, x, 0.02, 0.2, 'white', 0.3), 'chrome'))].forEach(g => { g.rotateY(ry); g.translate(e.x, e.y + 0.025, e.z); out.push(g); });
    out.push(fin(rbox(0.12, 0.004, 0.004, 0, 0, 0, 'lime', 0.4), 'paint').rotateY(ry).translate(e.x, e.y + 0.1, e.z) ); }
  return out;
}
// 七段数码管文字：每段一块发光小条，s 为字高
function segText(out, str, x, y, z, s = 0.1) {
  const SEG = { a: [0, 1, 1], b: [1, 0.5, 0], c: [1, -0.5, 0], d: [0, -1, 1], e: [-1, -0.5, 0], f: [-1, 0.5, 0], g: [0, 0, 1] };
  const DIG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
  const w = s * 0.5, t = s * 0.1;
  [...str].forEach((ch, i) => { const cx = x + i * w * 1.5; if (!DIG[ch]) return;
    [...DIG[ch]].forEach(k => { const [sx, sy, hz] = SEG[k]; out.push(fin(rbox(hz ? w * 0.9 : t, hz ? t : s * 0.45, 0.004, cx + sx * w / 2, y + sy * s / 2, z, 'lime', 0.5), 'led')); }); });
}
function geoAircon() {
  const out = [rbox(2.6, 0.95, 0.8, 0, 0.25, 0, 'green', 0.275)];
  // 两端白色端盖：和机身同样的圆角，绿白分色，像双色注塑外壳
  [-1, 1].forEach(sx => out.push(fin(rbox(0.5, 0.95, 0.8, sx * 1.2, 0.25, 0, 'white', 0.44), 'satin')));
  // 端盖外侧面一组竖向侧进风槽
  [-1, 1].forEach(sx => {
    for (let i = 0; i < 5; i++) out.push(fin(rbox(0.01, 0.28, 0.026, sx * 1.449, 0.25, -0.12 + i * 0.06, 'dark', 0.45), 'rubber')); });
  // 上半：进风格栅——暗槽里一张拉丝钢滤网，前面一排同色栅条
  out.push(fin(rbox(1.98, 0.36, 0.02, 0, 0.46, 0.392, 'dark', 0.3), 'rubber'), fin(rbox(1.92, 0.32, 0.01, 0, 0.46, 0.398, 'white', 0.3), 'steel'));
  for (let i = 0; i < 6; i++) { const g = new RoundedBoxGeometry(1.92, 0.02, 0.045, 4, 0.008); g.rotateX(0.27); g.translate(0, 0.6 - i * 0.056, 0.41); g.userData.tone = 'green'; out.push(g); }
  [-0.98, 0.98].forEach(x => out.push(rbox(0.06, 0.38, 0.06, x, 0.46, 0.405, 'green', 0.35)));
  // 滤网拉手：两张滤网下沿各伸出一片白色拉片（三道防滑棱 + 一枚朝上的青柠箭头），真机清洗时就捏这里把滤网往上抽
  [-0.5, 0.5].forEach(x => { out.push(fin(rbox(0.17, 0.06, 0.022, x, 0.292, 0.432, 'white', 0.3), 'satin'));
    for (let i = 0; i < 3; i++) out.push(fin(rbox(0.012, 0.036, 0.006, x - 0.05 + i * 0.022, 0.292, 0.445, 'dark', 0.4), 'rubber'));
    const a = new THREE.ExtrudeGeometry(shapeFromPts([[-0.022, -0.014], [0.022, -0.014], [0, 0.018]]), { depth: 0.004, bevelEnabled: false });
    a.translate(x + 0.045, 0.292, 0.443); a.userData.tone = 'lime'; out.push(fin(a, 'anod')); });
  // 顶部进风口：一排细槽
  out.push(fin(rbox(1.9, 0.012, 0.44, 0, 0.723, -0.02, 'dark', 0.4), 'rubber'));
  for (let i = 0; i < 9; i++) out.push(rbox(1.9, 0.016, 0.022, 0, 0.73, -0.21 + i * 0.048, 'green', 0.4));
  // 下半：光面面板 + 分缝，显示屏（亮黑玻璃 + 24° 数码管 + 指示灯），镀铬铭牌
  out.push(fin(rbox(1.94, 0.012, 0.012, 0, 0.26, 0.405, 'dark', 0.4), 'rubber'));
  out.push(fin(rbox(0.36, 0.13, 0.014, 0.72, 0.13, 0.405, 'dark', 0.3), 'gloss'));
  segText(out, '24', 0.64, 0.135, 0.414, 0.07);
  out.push(fin(new THREE.TorusGeometry(0.009, 0.003, 6, 16).translate(0.74, 0.163, 0.414), 'led'));
  [0.81, 0.84].forEach((x, i) => out.push(fin(ball(0.008, x, 0.12 + i * 0.03, 0.41, 'lime'), 'led')));
  out.push(fin(rbox(0.16, 0.022, 0.006, -0.72, 0.13, 0.405, 'white', 0.4), 'chrome'));
  // 显示屏左侧补齐运行状态：上面一枚六角雪花（制冷模式），下面三格由矮到高的风速条，点亮两格（中风）、第三格暗着
  [0, Math.PI / 3, -Math.PI / 3].forEach(r => { const g = rbox(0.036, 0.005, 0.004, 0, 0, 0, 'lime', 0.4); g.rotateZ(r + Math.PI / 2); g.translate(0.578, 0.158, 0.414); out.push(fin(g, 'led')); });
  [0, 1, 2].forEach(i => { const h = 0.012 + i * 0.008; out.push(fin(rbox(0.008, h, 0.004, 0.565 + i * 0.013, 0.085 + h / 2, 0.414, i < 2 ? 'lime' : 'dark', 0.3), i < 2 ? 'led' : 'panel')); });
  // 右端盖正面一个应急手动开关（遥控器丢了也能开机）：亮黑凹槽里一颗白色胶钮，钮面一枚青柠小点，下方一道细字线
  out.push(fin(rbox(0.13, 0.05, 0.012, 1.1, 0.13, 0.402, 'dark', 0.45), 'gloss'), fin(rbox(0.09, 0.026, 0.016, 1.1, 0.13, 0.406, 'white', 0.45), 'rubber'),
    fin(ball(0.006, 1.1, 0.13, 0.415, 'lime'), 'anod'), fin(rbox(0.08, 0.007, 0.004, 1.1, 0.085, 0.402, 'white', 0.4), 'codeW'));
  // 铭牌下两行细字线；显示屏左侧一颗遥控接收窗（亮黑 + 镀铬圈）
  [[0.13, -0.722], [0.09, -0.735]].forEach(([w, x], i) => out.push(fin(rbox(w, 0.008, 0.004, x, 0.1 - i * 0.022, 0.408, 'white', 0.4), 'codeW')));
  out.push(fin(cyl(0.026, 0.012, 0.48, 0.13, 0.406, 'dark', Math.PI / 2), 'gloss'), fin(new THREE.TorusGeometry(0.028, 0.004, 6, 24).translate(0.48, 0.13, 0.411), 'chrome'));
  // 前面板左下贴一张能源标签（香港冷气机出厂都贴在正面）：白底贴纸、深绿抬头条、五级能效色阶条由短到长，一级用青柠，右侧黑色箭头指着一级
  { const lx = -0.32, ly = 0.115, lz = 0.407;
    out.push(fin(rbox(0.17, 0.21, 0.004, lx, ly, lz, 'white', 0.2), 'satin'), fin(rbox(0.15, 0.028, 0.003, lx, ly + 0.08, lz + 0.003, 'green', 0.3), 'satin'));
    for (let i = 0; i < 5; i++) { const w = 0.05 + i * 0.016; out.push(fin(rbox(w, 0.017, 0.003, lx - 0.072 + w / 2, ly + 0.042 - i * 0.026, lz + 0.003, i ? 'green' : 'lime', 0.3), 'satin')); }
    const ar = new THREE.ExtrudeGeometry(shapeFromPts([[0.03, 0.012], [0.03, -0.012], [0, 0]]), { depth: 0.003, bevelEnabled: false }); ar.translate(lx + 0.03, ly + 0.042, lz + 0.002); ar.userData.tone = 'dark'; out.push(fin(ar, 'satin'));
    out.push(fin(rbox(0.11, 0.006, 0.003, lx - 0.01, ly - 0.088, lz + 0.003, 'dark', 0.4), 'satin')); }
  // 出风口：暗腔 + 一排竖向导风片 + 下压的横向导风板（青柠包边）
  out.push(fin(rbox(2.4, 0.2, 0.46, 0, -0.1, 0.14, 'dark', 0.3), 'rubber'));
  for (let i = 0; i < 13; i++) out.push(fin(rbox(0.016, 0.16, 0.2, -1.14 + i * 0.19, -0.1, 0.24, 'white', 0.4), 'satin'));
  // 横向导风板：顺着机身下前圆角弯的一片弧形板（不再是悬在前面的平板），前缘一道青柠细边
  (() => { const zc = 0.16, yc = 0.02, R = 0.258, t = 0.026, pts = [];
    for (let i = 0; i <= 24; i++) { const a = -1.72 + i / 24 * 1.56; pts.push([-(zc + (R + t / 2) * Math.cos(a)), yc + (R + t / 2) * Math.sin(a)]); }
    for (let i = 24; i >= 0; i--) { const a = -1.72 + i / 24 * 1.56; pts.push([-(zc + (R - t / 2) * Math.cos(a)), yc + (R - t / 2) * Math.sin(a)]); }
    const g = new THREE.ExtrudeGeometry(shapeFromPts(pts), { depth: 2.42, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.008, bevelSegments: 3 });
    g.translate(0, 0, -1.21); g.rotateY(Math.PI / 2); g.userData.tone = 'white'; out.push(fin(g, 'satin'));
    const a = -0.16, e = new THREE.CylinderGeometry(0.011, 0.011, 2.42, 12); e.rotateZ(Math.PI / 2); e.translate(0, yc + (R + 0.004) * Math.sin(a), zc + (R + 0.004) * Math.cos(a)); e.userData.tone = 'lime'; out.push(fin(e, 'satin'));
    [-1.215, 1.215].forEach(x => { const c = new THREE.CylinderGeometry(0.03, 0.03, 0.02, 20); c.rotateZ(Math.PI / 2); c.translate(x, yc + R * Math.sin(-0.95), zc + R * Math.cos(-0.95)); c.userData.tone = 'white'; out.push(fin(c, 'chrome')); });   // 导风板两端转轴盖
  })();
  // 背后：挂墙板、包着保温棉的铜管 + 一根排水管
  out.push(fin(rbox(2.5, 0.08, 0.1, 0, 0.66, -0.38, 'dark', 0.4), 'rubber'));
  out.push(fin(tube([[-1.15, -0.05, -0.32], [-1.3, -0.3, -0.34], [-1.36, -0.55, -0.3], [-1.38, -0.75, -0.28]], 0.055, 'white'), 'satin'));
  out.push(fin(tube([[-1.05, -0.12, -0.3], [-1.12, -0.4, -0.3], [-1.18, -0.6, -0.26], [-1.15, -0.78, -0.22]], 0.022, 'dark'), 'rubber'));
  { // 排水管做成波纹管：沿管身一圈圈细棱；管口一只镀铬喉箍；保温管下口露出镀铬喇叭口螺母
    const cv = new THREE.CatmullRomCurve3([[-1.05, -0.12, -0.3], [-1.12, -0.4, -0.3], [-1.18, -0.6, -0.26], [-1.15, -0.78, -0.22]].map(p => new THREE.Vector3(...p)));
    const up = new THREE.Vector3(0, 0, 1);
    for (let i = 1; i < 22; i++) { const u = i / 22, p = cv.getPoint(u), tg = cv.getTangent(u); const r = new THREE.TorusGeometry(0.024, 0.005, 6, 20); r.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, tg)); r.translate(p.x, p.y, p.z); r.userData.tone = 'dark'; out.push(fin(r, 'rubber')); }
    { const p = cv.getPoint(0.06), tg = cv.getTangent(0.06), c = new THREE.CylinderGeometry(0.032, 0.032, 0.03, 20); c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), tg)); c.translate(p.x, p.y, p.z); c.userData.tone = 'white'; out.push(fin(c, 'chrome')); }
    const n = new THREE.CylinderGeometry(0.045, 0.045, 0.05, 6); n.translate(-1.38, -0.79, -0.28); n.userData.tone = 'white'; out.push(fin(n, 'chrome'));
  }
  // 右端底下垂一根白色电源线，末端一只香港常用的 BS1363 方脚三脚插头：线从插头底进（吊着时朝上），正面三只钢脚——两片横向火线零线脚根部套黑色绝缘套、一根竖向地脚，侧面一枚青柠保险丝盖
  { out.push(fin(tube([[1.25, -0.2, -0.26], [1.32, -0.4, -0.22], [1.4, -0.6, -0.14], [1.4, -0.76, -0.1]], 0.016, 'white'), 'satin'));
    out.push(fin(cyl(0.024, 0.08, 1.25, -0.2, -0.26, 'dark'), 'rubber'));   // 机身出线护套
    const X = 1.4, Y = -0.87, Z = -0.1;
    out.push(fin(rbox(0.15, 0.17, 0.07, X, Y, Z, 'white', 0.25), 'satin'), fin(cyl(0.024, 0.05, X, Y + 0.1, Z, 'white'), 'satin'), fin(cyl(0.02, 0.03, X, Y + 0.128, Z, 'dark'), 'rubber'));
    [-0.042, 0.042].forEach(dx => { out.push(fin(rbox(0.028, 0.016, 0.055, X + dx, Y + 0.035, Z + 0.06, 'white', 0.15), 'steel'), fin(rbox(0.031, 0.019, 0.022, X + dx, Y + 0.035, Z + 0.045, 'dark', 0.2), 'rubber')); });
    out.push(fin(rbox(0.017, 0.034, 0.065, X, Y - 0.042, Z + 0.065, 'white', 0.15), 'steel'));
    out.push(fin(rbox(0.012, 0.07, 0.03, X + 0.078, Y - 0.01, Z, 'lime', 0.4), 'satin'), fin(rbox(0.004, 0.05, 0.012, X + 0.085, Y - 0.01, Z, 'white', 0.3), 'chrome')); }
  for (let i = 0; i < 4; i++) { const t = new THREE.TorusGeometry(0.058, 0.006, 6, 24); t.rotateX(Math.PI / 2); t.rotateZ(0.12); t.translate(-1.3 - i * 0.015, -0.22 - i * 0.1, -0.33); t.userData.tone = 'lime'; out.push(t); }   // 管上的扎带
  return out.map(g => { g.translate(0, 0.15, 0); return g; });
}
function fin(g, f) { g.userData.fin = f; return g; }
function geoWasher() {
  const Z = 0.75, cy = -0.25, out = [];
  const disc = (r, z, tone, f, seg = 64) => { const g = new THREE.CircleGeometry(r, seg); g.translate(0, cy, z); g.userData.tone = tone; return f ? fin(g, f) : g; };
  const torus = (R, t, z, tone, f, x = 0, y = cy) => { const g = new THREE.TorusGeometry(R, t, 24, 128); g.translate(x, y, z); g.userData.tone = tone; return f ? fin(g, f) : g; };
  // 机身：后箱 + 前面板分两块，侧面看得到一道钣金接缝；前面板挖出筒口
  out.push(rbox(1.9, 2.3, 1.12, 0, -0.1, -0.19, 'green', 0.07));
  { const w = 0.95 - 0.03, h = 1.15 - 0.03, r = 0.1, sh = new THREE.Shape();
    sh.moveTo(-w + r, -h); sh.lineTo(w - r, -h); sh.quadraticCurveTo(w, -h, w, -h + r); sh.lineTo(w, h - r); sh.quadraticCurveTo(w, h, w - r, h); sh.lineTo(-w + r, h); sh.quadraticCurveTo(-w, h, -w, h - r); sh.lineTo(-w, -h + r); sh.quadraticCurveTo(-w, -h, -w + r, -h);
    const hole = new THREE.Path(); hole.absarc(0, cy + 0.1, 0.47, 0, Math.PI * 2, true); sh.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.34, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 4, curveSegments: 48 });
    g.translate(0, -0.1, Z - 0.34 - 0.03 + 0.0); g.userData.tone = 'green'; out.push(g); }
  out.push(fin(rbox(1.905, 0.012, 1.0, 0, 0.6, -0.19, 'dark', 0.3), 'rubber'));   // 顶部一圈细分缝（收在轮廓内，不再冒出一圈黑边）
  out.push(fin(rbox(1.94, 0.05, 1.54, 0, 1.075, 0, 'white', 0.4), 'satin'));     // 台面
  // 筒：拉丝不锈钢内筒 + 筒底一圈圈小孔 + 三根提升筋 + 一团青柠毛巾
  { const d = new THREE.CylinderGeometry(0.47, 0.44, 0.36, 64, 1, true); d.rotateX(Math.PI / 2); d.translate(0, cy, Z - 0.2); d.userData.tone = 'white'; out.push(fin(d, 'steel')); }
  out.push(disc(0.45, Z - 0.37, 'white', 'steel'));
  for (let ring = 1; ring <= 4; ring++) { const n = ring * 7; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + ring * 0.3, rr = ring * 0.085; const h = new THREE.CircleGeometry(0.013, 10); h.translate(Math.cos(a) * rr, cy + Math.sin(a) * rr, Z - 0.368); h.userData.tone = 'dark'; out.push(fin(h, 'rubber')); } }
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + 0.5, g = rbox(0.06, 0.09, 0.3, 0, 0, 0, 'white', 0.4); g.translate(0, 0.42, 0); g.rotateZ(a); g.translate(0, cy, Z - 0.2); out.push(fin(g, 'steel')); }
  { const t = new THREE.SphereGeometry(0.22, 32, 20); const P = t.attributes.position; for (let k = 0; k < P.count; k++) { const x = P.getX(k), y = P.getY(k), z = P.getZ(k); const w = 1 + 0.12 * Math.sin(x * 22) * Math.sin(z * 19 + y * 9); P.setXYZ(k, x * w * 1.35, y * w * 0.62, z * w * 0.9); } t.computeVertexNormals(); t.translate(-0.06, cy - 0.27, Z - 0.2); t.userData.tone = 'lime'; out.push(fin(t, 'cloth')); }
  // 门：橡胶门封、白色门框、内外两圈镀铬饰边、鼓起的深色玻璃
  out.push(torus(0.475, 0.045, Z + 0.0, 'dark', 'rubber'));
  out.push(torus(0.555, 0.085, Z + 0.06, 'white', 'satin'));
  out.push(torus(0.645, 0.02, Z + 0.075, 'white', 'chrome'), torus(0.468, 0.014, Z + 0.1, 'white', 'chrome'));
  { const R = 0.78, th = Math.asin(0.47 / R), g = new THREE.SphereGeometry(R, 64, 12, 0, Math.PI * 2, 0, th); g.rotateX(Math.PI / 2); g.translate(0, cy, Z + 0.08 - R * Math.cos(th)); g.userData.tone = 'dark'; out.push(fin(g, 'glass')); }
  out.push(fin(rbox(0.06, 0.34, 0.07, 0.6, cy, Z + 0.11, 'white', 0.45), 'chrome'));   // 门把手
  [0.18, -0.18].forEach(dy => out.push(fin(rbox(0.12, 0.12, 0.05, -0.62, cy + dy, Z + 0.04, 'white', 0.35), 'chrome')));   // 铰链
  // 控制面板：洗衣液抽屉（带分缝和抠手）、亮黑显示屏 + 青柠数码管、按键、拉丝旋钮 + 刻度点
  const PY = 0.84;
  out.push(fin(rbox(1.72, 0.34, 0.05, 0, PY, Z + 0.02, 'white', 0.3), 'satin'));
  out.push(fin(rbox(0.54, 0.25, 0.02, -0.52, PY, Z + 0.04, 'dark', 0.3), 'rubber'), fin(rbox(0.52, 0.23, 0.04, -0.52, PY, Z + 0.05, 'white', 0.3), 'satin'));
  out.push(fin(rbox(0.3, 0.035, 0.02, -0.52, PY - 0.08, Z + 0.072, 'dark', 0.45), 'rubber'));
  out.push(fin(rbox(0.38, 0.17, 0.02, 0.05, PY + 0.01, Z + 0.05, 'dark', 0.25), 'gloss'));
  { const SEG = { a: [0, 1, 1], b: [1, 0.5, 0], c: [1, -0.5, 0], d: [0, -1, 1], e: [-1, -0.5, 0], f: [-1, 0.5, 0], g: [0, 0, 1] }, DIG = { 1: 'bc', 2: 'abged', 8: 'abcdefg' };
    const seg = (x, y, k) => { const [sx, sy, hz] = SEG[k]; out.push(fin(rbox(hz ? 0.036 : 0.008, hz ? 0.008 : 0.034, 0.004, x + sx * 0.02, y + sy * 0.038, Z + 0.062, 'lime', 0.5), 'led')); };
    [[1, -0.07], [2, 0.03], [8, 0.1]].forEach(([d, x]) => [...DIG[d]].forEach(k => seg(x, PY + 0.01, k)));
    [0.022, -0.002].forEach(dy => out.push(fin(rbox(0.01, 0.01, 0.004, -0.015, PY + 0.01 + dy, Z + 0.062, 'lime', 0.5), 'led')));
    out.push(fin(rbox(0.03, 0.008, 0.004, 0.17, PY - 0.03, Z + 0.062, 'lime', 0.5), 'led')); }
  [0.3, 0.38].forEach((x, i) => { out.push(fin(cyl(0.032, 0.03, x, PY, Z + 0.055, 'white', Math.PI / 2), 'chrome'), cyl(0.024, 0.03, x, PY, Z + 0.07, i ? 'lime' : 'white', Math.PI / 2)); });
  { const KX = 0.64; out.push(torus(0.125, 0.014, Z + 0.06, 'white', 'chrome', KX, PY));
    out.push(fin(cyl(0.11, 0.1, KX, PY, Z + 0.1, 'white', Math.PI / 2), 'steel'), fin(cyl(0.08, 0.02, KX, PY, Z + 0.155, 'white', Math.PI / 2), 'chrome'));
    for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, g = rbox(0.012, 0.02, 0.09, 0, 0, 0, 'white', 0.4); g.translate(0, 0.113, 0); g.rotateZ(a); g.translate(KX, PY, Z + 0.1); out.push(fin(g, 'steel')); }   // 滚花
    out.push(rbox(0.016, 0.05, 0.01, KX, PY + 0.045, Z + 0.168, 'lime', 0.4));
    for (let i = 0; i < 9; i++) { const a = Math.PI * (0.95 - i * 0.2); out.push(ball(0.009, KX + Math.cos(a) * 0.165, PY + Math.sin(a) * 0.15, Z + 0.05, i === 3 ? 'lime' : 'dark')); } }
  // 底部：踢脚分缝、过滤器小门、可调脚（镀铬螺杆 + 橡胶垫）
  out.push(fin(rbox(1.66, 0.012, 0.012, 0, -0.98, Z + 0.035, 'dark', 0.4), 'rubber'));
  out.push(fin(rbox(0.4, 0.22, 0.012, 0.58, -1.11, Z + 0.03, 'dark', 0.3), 'rubber'), rbox(0.38, 0.2, 0.03, 0.58, -1.11, Z + 0.04, 'green', 0.3));
  out.push(fin(rbox(0.12, 0.025, 0.02, 0.58, -1.04, Z + 0.06, 'dark', 0.45), 'rubber'));
  [[-0.75, 0.6], [0.75, 0.6], [-0.75, -0.6], [0.75, -0.6]].forEach(([x, z]) => { out.push(fin(cyl(0.045, 0.1, x, -1.28, z, 'white'), 'chrome'), fin(cyl(0.11, 0.05, x, -1.345, z, 'dark'), 'rubber')); });
  return out.map(g => { g.scale(0.92, 0.92, 0.92); return g; });
}
function geoSpray() {
  const sh = new THREE.CubicBezierCurve(new THREE.Vector2(0.22, 0.5), new THREE.Vector2(0.4, 0.42), new THREE.Vector2(0.56, 0.2), new THREE.Vector2(0.56, -0.1));   // 瓶肩一条连续曲线，高光不再断两次
  const bot = new THREE.QuadraticBezierCurve(new THREE.Vector2(0.56, -1.2), new THREE.Vector2(0.56, -1.32), new THREE.Vector2(0.48, -1.32));
  const prof = [new THREE.Vector2(0, 0.62), new THREE.Vector2(0.2, 0.62), ...sh.getPoints(10), ...bot.getPoints(5), new THREE.Vector2(0, -1.32)];
  const body = new THREE.LatheGeometry(prof, 80); body.userData.tone = 'mint'; body.userData.fin = 'bottle';
  const label = new THREE.CylinderGeometry(0.575, 0.575, 0.62, 80, 1, true); label.translate(0, -0.55, 0); label.userData.tone = 'white'; label.userData.fin = 'cloth';
  const trig = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.43, 0.98, 0], [0.43, 0.74, 0], [0.465, 0.57, 0], [0.52, 0.45, 0]].map(p => new THREE.Vector3(...p))), 40, 0.065, 16); trig.scale(1, 1, 1.85); trig.userData.tone = 'lime'; trig.userData.fin = 'satin';   // 扳机：一根扁椭圆截面的弯管，前侧自然内凹，没有拼接折痕
  const trig2 = new THREE.SphereGeometry(0.065, 16, 12); trig2.scale(1, 1, 1.85); trig2.translate(0.52, 0.45, 0); trig2.userData.tone = 'lime'; trig2.userData.fin = 'satin';   // 圆钝末端
  [trig, trig2].forEach(g => { g.translate(-0.43, -0.95, 0); g.rotateZ(0.22); g.translate(0.45, 0.95, 0); });   // 扳机以根部为轴外摆约 13°，和瓶颈留出空隙
  const out = [body, label, rod(0.24, 0.22, [0, 0.58, 0], [0, 0.86, 0], 'white'),
    fin((() => { const g = rbox(0.95, 0.34, 0.42, 0.2, 1.0, 0, 'green', 0.18); const P = g.attributes.position; for (let k = 0; k < P.count; k++) { const t = Math.max(0, (0.2 - P.getX(k)) / 0.475); P.setZ(k, P.getZ(k) * (1 - 0.1 * t)); if (P.getY(k) < 1.0) P.setY(k, P.getY(k) + 0.035 * t * (1.0 - P.getY(k)) / 0.17); } return g; })(), 'satin'), fin(rbox(0.22, 0.18, 0.22, 0.74, 1.02, 0, 'lime', 0.3), 'satin'), trig, trig2,
    (() => { const g = new THREE.TorusGeometry(0.056, 0.008, 8, 32); g.rotateY(Math.PI / 2); g.translate(0.905, 1.02, 0); g.userData.tone = 'dark'; return g; })(),   // 喷嘴台肩一圈深色限位环
    tube([[0, 0.6, 0], [0.05, 0, 0.1], [0.12, -0.8, 0.05], [0.25, -1.25, 0]], 0.022, 'mint')];      // 吸管：淡绿，读成泡在瓶里而不是画在瓶外
  { const nz = new THREE.LatheGeometry([[0, 0.0], [0.075, 0.0], [0.075, 0.05], [0.055, 0.06], [0.055, 0.11], [0.03, 0.115], [0.022, 0.1], [0, 0.1]].map(([x, y]) => new THREE.Vector2(x, y)), 24); nz.rotateZ(-Math.PI / 2); nz.translate(0.85, 1.02, 0); nz.userData.tone = 'lime'; nz.userData.fin = 'satin'; out.push(nz);   // 两级台肩喷嘴，端面内凹出喷孔
    const hole = cyl(0.02, 0.01, 0, 0, 0, 'dark'); hole.rotateZ(Math.PI / 2); hole.translate(0.952, 1.02, 0); out.push(hole); }
  { const c = new THREE.LatheGeometry([[0.2, 0.59], [0.262, 0.592], [0.262, 0.61], [0.248, 0.62], [0.27, 0.632], [0.27, 0.86], [0.2, 0.865]].map(([x, y]) => new THREE.Vector2(x, y)), 48); c.userData.tone = 'white'; c.userData.fin = 'satin'; out.push(c);
    for (let i = 0; i < 36; i++) { const r = rbox(0.018, 0.2, 0.02, 0, 0.745, 0.272, 'white', 0.4); r.rotateY(i / 36 * Math.PI * 2); out.push(fin(r, 'satin')); } }   // 套筒竖向防滑齿   // 一体主套筒（约占颈圈 75%）+ 薄底缘，上沿嵌进喷头底面
  { const d = new THREE.CylinderGeometry(0.045, 0.045, 0.012, 20); d.rotateX(Math.PI / 2); d.translate(0, 0, 0.58); d.rotateY(0.3); d.translate(0, -0.53, 0); d.userData.tone = 'lime'; out.push(d); }   // 标签右侧一枚青柠小圆标
  { const t = new THREE.CylinderGeometry(0.578, 0.578, 0.02, 80, 1, true); t.translate(0, -0.252, 0); t.userData.tone = 'lime'; out.push(t); }   // 标签上缘一道青柠窄边
  [[-0.4, 0.86, 0.034], [-0.5, 0.56, 0.014], [-0.56, 0.38, 0.014]].forEach(([y, w, h]) => { const t = new THREE.CylinderGeometry(0.579, 0.579, h, 24, 1, true, -0.46, w);   // 左对齐一粗两细，不再是居中倒梯形占位条
 t.translate(0, y, 0); t.userData.tone = 'green'; out.push(t); });   // 字只印在正面一块，不再整圈缠胶带   // 字线改深绿细线，不再把瓶身切成几截  // 标签上的字线
  { const v = cyl(0.018, 0.01, 0, 0, 0, 'dark'); v.translate(0.2, 0.82, 0.21); v.rotateX(0); out.push(v); }
  // 标签字线下方印一条条形码：粗细不一的深色竖条贴着瓶身弧面排开，下面一行细小的数字线
  { let th = -0.46; const ws = [2, 1, 1, 3, 1, 2, 1, 1, 2, 3, 1, 1, 2, 1, 3, 1, 2, 1, 1, 2, 1, 3, 1, 1, 2], u = 0.0085;
    ws.forEach((w, i) => { if (i % 2 === 0) { const b = new THREE.CylinderGeometry(0.5795, 0.5795, i === 0 || i === ws.length - 1 ? 0.13 : 0.115, 2, 1, true, th, w * u); b.translate(0, i === 0 || i === ws.length - 1 ? -0.7225 : -0.715, 0); b.userData.tone = 'dark'; out.push(fin(b, 'paint')); } th += w * u; });
    [0, 1, 2].forEach(k => { const b = new THREE.CylinderGeometry(0.5795, 0.5795, 0.012, 6, 1, true, -0.45 + k * 0.105, 0.085); b.translate(0, -0.8, 0); b.userData.tone = 'dark'; out.push(fin(b, 'paint')); }); }
  // 标签左侧印一枚化学品警示菱形（深色粗边框 + 正中一个感叹号），下面两道短字线写注意事项——真清洁剂标签都有这枚标
  { const ph = -0.84, wrap = (g, z) => { g.translate(0, 0, z); g.rotateY(ph); g.translate(0, -0.55, 0); return g; }, s2 = 0.072;
    [[1, 1], [1, -1], [-1, -1], [-1, 1]].forEach(([x, y]) => { const g = rbox(0.016, s2 * 1.414 + 0.014, 0.003, 0, 0, 0, 'dark', 0.002); g.rotateZ(x * y > 0 ? Math.PI / 4 : -Math.PI / 4); g.translate(x * s2 / 2, y * s2 / 2, 0); out.push(fin(wrap(g, 0.586), 'paint')); });
    out.push(fin(wrap(rbox(0.014, 0.05, 0.003, 0, 0.012, 0, 'dark', 0.003), 0.587), 'paint'), fin(wrap(rbox(0.014, 0.013, 0.003, 0, -0.03, 0, 'dark', 0.003), 0.587), 'paint'));
    [[-0.1, 0.12], [-0.125, 0.08]].forEach(([y, w]) => { const t = new THREE.CylinderGeometry(0.5792, 0.5792, 0.011, 8, 1, true, ph - w / 2 / 0.58, w / 0.58); t.translate(0, -0.55 + y, 0); t.userData.tone = 'dark'; out.push(fin(t, 'paint')); }); }
  // 喷头侧面一块亮黑铭牌，印一道青柠字线；顶面后段防滑横纹
  [1, -1].forEach(sz => { out.push(fin(rbox(0.34, 0.13, 0.008, 0.44, 1.0, sz * 0.211, 'dark', 0.4), 'gloss'), fin(rbox(0.2, 0.022, 0.004, 0.41, 1.0, sz * 0.216, 'lime', 0.4), 'code')); });
  for (let i = 0; i < 6; i++) out.push(fin(rbox(0.022, 0.014, 0.26, -0.18 + i * 0.06, 1.171, 0, 'green', 0.4), 'satin'));
  // 标签下缘也收一道青柠窄边；标签下方瓶身左前侧一排压印刻度（长短交替）
  { const t = new THREE.CylinderGeometry(0.578, 0.578, 0.014, 80, 1, true); t.translate(0, -0.855, 0); t.userData.tone = 'lime'; out.push(t); }
  for (let i = 0; i < 5; i++) { const g = rbox(i % 2 ? 0.05 : 0.09, 0.008, 0.006, (i % 2 ? 0.05 : 0.09) / 2 - 0.02, -0.93 - i * 0.06, 0.562, 'white', 0.4); g.rotateY(-0.45); out.push(fin(g, 'satin')); }
  // 喷头侧面开关旋钮：ON/OFF 两档小凸点
  [0.06, -0.06].forEach((dz, i) => { const k = cyl(0.012, 0.01, 0.955, 1.02 + (i ? -0.04 : 0.04), dz, i ? 'dark' : 'lime'); k.rotateZ(0); out.push(fin(k, 'satin')); });
  // 吸管末端过滤头：灰钢网筒 + 两道镀铬箍；扳机根部一根镀铬转轴销，两侧露出端帽
  { const f = cyl(0.045, 0.1, 0.25, -1.23, 0, 'white'); out.push(fin(f, 'steel'));
    [-1.185, -1.275].forEach(y => { const t = new THREE.TorusGeometry(0.046, 0.007, 8, 24); t.rotateX(Math.PI / 2); t.translate(0.25, y, 0); t.userData.tone = 'white'; out.push(fin(t, 'chrome')); });
    for (let i = 0; i < 4; i++) { const t = new THREE.TorusGeometry(0.0465, 0.003, 4, 24); t.rotateX(Math.PI / 2); t.translate(0.25, -1.21 + i * 0.016 - 0.01, 0); t.userData.tone = 'dark'; out.push(fin(t, 'rubber')); } }
  { const pin = cyl(0.026, 0.27, 0, 0, 0, 'white'); pin.rotateX(Math.PI / 2); pin.translate(0.45, 0.93, 0); out.push(fin(pin, 'chrome'));
    [1, -1].forEach(sz => { const c = cyl(0.036, 0.012, 0, 0, 0, 'white'); c.rotateX(Math.PI / 2); c.translate(0.45, 0.93, sz * 0.135); out.push(fin(c, 'chrome')); }); }
  // 扳机和瓶颈之间露出泵腔：白色泵筒从套筒伸出，镀铬活塞杆顶向扳机，杆外一圈拉丝钢回位弹簧
  { const y = 0.82;
    out.push(fin(rod(0.058, 0.058, [0.22, y, 0], [0.34, y, 0], 'white'), 'satin'), fin(cyl(0.064, 0.012, 0, 0, 0, 'white'), 'chrome'));
    out[out.length - 1].rotateZ(Math.PI / 2); out[out.length - 1].translate(0.34, y, 0);
    out.push(fin(rod(0.018, 0.018, [0.34, y, 0], [0.47, y, 0], 'white'), 'chrome'));
    const pts = []; for (let i = 0; i <= 120; i++) { const t = i / 120, a = t * Math.PI * 2 * 6; pts.push([0.35 + t * 0.11, y + Math.cos(a) * 0.036, Math.sin(a) * 0.036]); }
    out.push(fin(tube(pts, 0.006, 'white'), 'steel')); }
  // 瓶里装大半瓶清洁液：贴着内壁的一段液柱，液面在标签上沿往上一点，和瓶壁相接处一圈微微爬高的弯月面
  { const lp = [new THREE.Vector2(0, -0.16), new THREE.Vector2(0.52, -0.16), new THREE.Vector2(0.535, -0.145), new THREE.Vector2(0.54, -0.17), new THREE.Vector2(0.54, -1.2), new THREE.Vector2(0.52, -1.28), new THREE.Vector2(0.46, -1.3), new THREE.Vector2(0, -1.3)];
    const l = new THREE.LatheGeometry(lp, 64); l.userData.tone = 'green'; out.push(fin(l, 'glass')); }
  // 扳机正面四道防滑指棱：顺着扁椭圆截面弯成半圈，沿扳机外侧等距排开，跟扳机一起外摆；瓶颈露出一圈 PET 支撑环
  { const cv = new THREE.CatmullRomCurve3([[0.43, 0.98, 0], [0.43, 0.74, 0], [0.465, 0.57, 0], [0.52, 0.45, 0]].map(p => new THREE.Vector3(...p)));
    [0.4, 0.5, 0.6, 0.7].forEach(u => { const p = cv.getPointAt(u), t = cv.getTangentAt(u);
      const r = new THREE.TorusGeometry(0.064, 0.011, 6, 20, 2.1); r.rotateZ(-0.5); r.rotateX(Math.PI / 2); r.scale(1, 1, 1.85); r.rotateZ(Math.atan2(t.x, -t.y)); r.translate(p.x, p.y, 0); r.userData.tone = 'green';
      r.translate(-0.43, -0.95, 0); r.rotateZ(0.22); r.translate(0.45, 0.95, 0); out.push(fin(r, 'satin')); }); }
  { const t = new THREE.TorusGeometry(0.228, 0.014, 10, 48); t.rotateX(Math.PI / 2); t.translate(0, 0.565, 0); t.userData.tone = 'mint'; out.push(fin(t, 'bottle')); }
  // 瓶底一圈注塑加强环
  { const t = new THREE.TorusGeometry(0.5, 0.018, 10, 80); t.rotateX(Math.PI / 2); t.translate(0, -1.29, 0); t.userData.tone = 'mint'; out.push(fin(t, 'bottle')); }
  return out.map(g => { g.translate(0, 0.1, 0); return g; });
}

function geoLaptop() {
  // 底座：银色铝壳 + 下沉的键盘区；键帽哑光深色，两颗青柠功能键
  const out = [rbox(2.7, 0.12, 1.75, 0, -0.7, 0.2, 'white', 0.35), fin(rbox(2.3, 0.02, 0.8, 0, -0.643, 0.0, 'dark', 0.4), 'rubber'),
    fin(rbox(0.86, 0.008, 0.46, 0, -0.637, 0.7, 'white', 0.4), 'satin')];   // 触控板：磨砂玻璃
  for (let r = 0; r < 5; r++) for (let c = 0; c < 14; c++) {
    if (r === 4 && c > 3 && c < 10 || r === 4 && c > 10) continue;   // 底排右侧三格让给倒 T 方向键
    const acc = (r === 2 && c === 13) || (r === 0 && c === 0);
    out.push(fin(keycap(0.13, 0.03, 0.12, -1.0 + c * 0.155, -0.62, -0.29 + r * 0.145, acc ? 'lime' : 'dark'), 'satin'));
    { const k = (r * 7 + c * 3) % 5, w = k === 0 ? 0.05 : 0.026;   // 键帽左上角背光字符：多数是一个字母方块，少数是一道功能键短横
      out.push(fin(rbox(w, 0.003, k === 0 ? 0.008 : 0.026, -1.0 + c * 0.155 - 0.032 + w / 2, -0.6035, -0.29 + r * 0.145 - 0.025, acc ? 'dark' : 'white', 0.002), acc ? 'gloss' : 'codeW')); }
  }
  out.push(fin(keycap(0.9, 0.03, 0.12, 0, -0.62, -0.29 + 4 * 0.145, 'dark'), 'satin'));   // 空格
  // 倒 T 方向键：左右两颗下半高、中间上下两颗叠放，每颗印一枚背光小三角（真机键盘右下角的样子）
  { const z0 = -0.29 + 4 * 0.145, y = -0.622;
    [[11, 1, -Math.PI / 2], [12, 1, Math.PI], [12, -1, 0], [13, 1, Math.PI / 2]].forEach(([c, lo, rot]) => {
      const x = -1.0 + c * 0.155, z = z0 + (lo > 0 ? 0.031 : -0.031);
      out.push(fin(keycap(0.13, 0.03, 0.056, x, y, z, 'dark'), 'satin'));
      const tr = new THREE.ShapeGeometry(shapeFromPts([[-0.011, -0.008], [0.011, -0.008], [0, 0.011]]));
      tr.rotateZ(rot); tr.rotateX(-Math.PI / 2); tr.translate(x, -0.6035, z); tr.userData.tone = 'white'; out.push(fin(tr, 'codeW')); }); }
  // 顶排半高功能键：13 颗矮键 + 最右一颗电源键（深色 + 青柠指示环），每颗印一道背光短横
  for (let c = 0; c < 14; c++) { const x = -1.0 + c * 0.155, z = -0.378;
    out.push(fin(keycap(0.13, 0.025, 0.05, x, -0.622, z, 'dark'), 'satin'));
    if (c < 13) out.push(fin(rbox(0.03, 0.003, 0.006, x, -0.6075, z, 'white', 0.002), 'codeW'));
    else { const t = new THREE.TorusGeometry(0.014, 0.0035, 6, 20); t.rotateX(-Math.PI / 2); t.translate(x, -0.607, z); t.userData.tone = 'lime'; out.push(fin(t, 'led')); } }
  // 键盘两侧扬声器孔
  [-1.24, 1.24].forEach(x => { for (let r = 0; r < 12; r++) for (let c = 0; c < 3; c++) { const h = new THREE.CircleGeometry(0.009, 8); h.rotateX(-Math.PI / 2); h.translate(x + (c - 1) * 0.035, -0.639, -0.33 + r * 0.06 + (c % 2) * 0.03); h.userData.tone = 'dark'; out.push(fin(h, 'rubber')); } });
  // 触控板一圈钻切亮边；底座前沿上棱一道高光倒角
  [[0.88, 0.006, 0, 0.47], [0.88, 0.006, 0, 0.93], [0.006, 0.46, -0.44, 0.7], [0.006, 0.46, 0.44, 0.7]].forEach(([w, d, x, z]) => out.push(fin(rbox(w, 0.01, d, x, -0.637, z, 'white', 0.003), 'chrome')));
  out.push(fin(rbox(2.6, 0.008, 0.008, 0, -0.645, 1.073, 'white', 0.004), 'chrome'));
  out.push(fin(rbox(0.16, 0.012, 0.012, 0, -0.69, 1.077, 'dark', 0.4), 'rubber'));   // 前沿开盖凹口
  out.push(fin(ball(0.012, 1.05, -0.66, 1.07, 'lime'), 'led'));                    // 前沿电源指示灯
  [[-1.1, 0.95], [1.1, 0.95], [-1.1, -0.55], [1.1, -0.55]].forEach(([x, z]) => out.push(fin(cyl(0.06, 0.03, x, -0.77, z, 'dark'), 'rubber')));   // 脚垫
  [[-1.36, 0.1], [-1.36, 0.32], [1.36, 0.2]].forEach(([x, z], i) => out.push(fin(rbox(0.03, i === 2 ? 0.045 : 0.035, i === 2 ? 0.045 : 0.11, x, -0.7, z, 'dark', 0.3), 'gloss')));   // 侧面接口
  // 左侧接口插着 USB-C 充电线：拉丝钢插头 + 青柠充电指示 + 橡胶护套，线身垂到桌面向后绕走
  { const z = 0.32, y = -0.7;
    out.push(fin(rbox(0.12, 0.05, 0.085, -1.42, y, z, 'white', 0.3), 'steel'), fin(rbox(0.004, 0.022, 0.05, -1.36, y, z, 'white', 0.01), 'chrome'));
    out.push(fin(rbox(0.004, 0.012, 0.012, -1.48, y + 0.012, z + 0.03, 'lime', 0.4), 'led'));
    out.push(fin(rod(0.026, 0.02, [-1.48, y, z], [-1.6, y, z], 'dark'), 'rubber'));
    out.push(fin(tube([[-1.6, y, z], [-1.72, y - 0.01, z], [-1.8, -0.76, z - 0.06], [-1.84, -0.772, z - 0.4], [-1.7, -0.776, z - 0.75], [-1.45, -0.778, z - 0.85], [-1.15, -0.778, z - 0.75]], 0.018, 'dark'), 'rubber')); }
  // 屏幕：阳极氧化绿色顶盖、亮黑边框、自发光的屏，屏上一段带缩进的代码 + 光标
  const scr = [fin(rbox(2.7, 1.7, 0.08, 0, 0, 0, 'green', 0.3), 'anod'), fin(rbox(2.6, 1.6, 0.02, 0, 0, 0.042, 'dark', 0.25), 'gloss'),
    fin(rbox(2.42, 1.4, 0.01, 0, 0.03, 0.053, 'dark', 0.2), 'screen'), fin(ball(0.016, 0, 0.765, 0.05, 'dark'), 'gloss')];
  scr.push(fin(rbox(0.2, 0.022, 0.004, 0, -0.735, 0.054, 'white', 0.4), 'chrome'));   // 下边框镀铬字标
  const code = [[0, [[0.3, 'l'], [0.5, 'w']]], [1, [[0.2, 'w'], [0.6, 'l'], [0.25, 'w']]], [2, [[0.45, 'w'], [0.3, 'l']]], [2, [[0.3, 'l'], [0.55, 'w']]], [1, [[0.15, 'w']]],
    [1, [[0.35, 'l'], [0.4, 'w'], [0.2, 'l']]], [2, [[0.6, 'w']]], [0, [[0.15, 'w']]]];
  code.forEach(([ind, segs], li) => { let x = -1.05 + ind * 0.14; const y = 0.58 - li * 0.13;
    out.push(); scr.push(fin(rbox(0.06, 0.035, 0.006, -1.13, y, 0.06, 'dark', 0.4), 'codeW'));   // 行号
    segs.forEach(([w, t]) => { scr.push(fin(rbox(w * 0.82, 0.034, 0.006, (x + w / 2 + 1.05) * 0.82 - 1.05, y, 0.06, t === 'l' ? 'lime' : 'white', 0.45), t === 'l' ? 'code' : 'codeW')); x += w + 0.05; }); });
  scr.push(fin(rbox(0.03, 0.08, 0.006, -1.05 + 0.14 + 0.2, 0.58 - 8 * 0.13, 0.06, 'lime', 0.3), 'code'));   // 光标
  // 右侧 AI 对话窗：几条一左一右的气泡
  scr.push(fin(rbox(0.78, 1.12, 0.006, 0.7, 0.03, 0.058, 'dark', 0.06), 'panel'));
  [[0.45, 0.42, 'l', 1], [0.2, 0.5, 'w', -1], [-0.05, 0.36, 'l', 1], [-0.3, 0.55, 'w', -1]].forEach(([y, w, t, side]) => scr.push(fin(rbox(w, 0.15, 0.006, 0.7 + side * (0.33 - w / 2), y, 0.063, t === 'l' ? 'lime' : 'white', 0.35), t === 'l' ? 'code' : 'codeW')));
  // 窗口标题栏：三颗圆点 + 两个标签页（当前页亮）
  scr.push(fin(rbox(2.4, 0.075, 0.006, 0, 0.685, 0.058, 'dark', 0.3), 'panel'));
  [['lime', -1.13], ['white', -1.07], ['white', -1.01]].forEach(([t, x]) => { const d = new THREE.CircleGeometry(0.016, 16); d.translate(x, 0.685, 0.0625); d.userData.tone = t; scr.push(fin(d, t === 'lime' ? 'code' : 'codeW')); });
  scr.push(fin(rbox(0.34, 0.05, 0.004, -0.72, 0.685, 0.063, 'dark', 0.3), 'screen'), fin(rbox(0.2, 0.016, 0.004, -0.74, 0.685, 0.066, 'white', 0.4), 'codeW'), fin(rbox(0.16, 0.016, 0.004, -0.33, 0.685, 0.064, 'white', 0.4), 'panel'));
  // 标题栏右端系统状态区：Wi-Fi 三道弧 + 电池（白框、青柠电量、正极小凸）+ 七段数字时钟 10:48，真机菜单栏右上角的样子
  { const y = 0.685, z = 0.064;
    [0.012, 0.022, 0.032].forEach(r => { const a = new THREE.TorusGeometry(r, 0.0032, 4, 14, Math.PI / 2); a.rotateZ(Math.PI / 4); a.translate(0.7, y - 0.016, z); a.userData.tone = 'white'; scr.push(fin(a, 'codeW')); });
    { const d = new THREE.CircleGeometry(0.005, 10); d.translate(0.7, y - 0.016, z); d.userData.tone = 'white'; scr.push(fin(d, 'codeW')); }
    [[0.07, 0.004, 0.8, y + 0.015], [0.07, 0.004, 0.8, y - 0.015], [0.004, 0.034, 0.767, y], [0.004, 0.034, 0.833, y]].forEach(([w, h, x, yy]) => scr.push(fin(rbox(w, h, 0.004, x, yy, z, 'white', 0.001), 'codeW')));
    scr.push(fin(rbox(0.046, 0.022, 0.004, 0.795, y, z, 'lime', 0.002), 'code'), fin(rbox(0.006, 0.014, 0.004, 0.839, y, z, 'white', 0.002), 'codeW'));
    const t = []; segText(t, '10', 0.9, y, z, 0.04); segText(t, '48', 0.975, y, z, 0.04);
    t.forEach(g => { g.userData.tone = 'white'; scr.push(fin(g, 'codeW')); });
    [0.009, -0.009].forEach(dy => { const d = new THREE.CircleGeometry(0.0035, 8); d.translate(0.951, y + dy, z); d.userData.tone = 'white'; scr.push(fin(d, 'codeW')); }); }
  // 气泡里印两行深色字，气泡不再是实心色块；底部输入框 + 青柠发送键
  [[0.45, 0.42, 1], [0.2, 0.5, -1], [-0.05, 0.36, 1], [-0.3, 0.55, -1]].forEach(([y, w, side]) => { const cx = 0.7 + side * (0.33 - w / 2);
    [[0.03, 0.8], [-0.03, 0.5]].forEach(([dy, k]) => scr.push(fin(rbox(w * k - 0.06, 0.018, 0.004, cx - w * (1 - k) / 2, y + dy, 0.0665, 'dark', 0.4), 'gloss'))); });
  scr.push(fin(rbox(0.66, 0.06, 0.004, 0.67, -0.5, 0.062, 'dark', 0.4), 'screen'), fin(rbox(0.3, 0.014, 0.004, 0.52, -0.5, 0.065, 'white', 0.4), 'panel'));
  { const d = new THREE.CircleGeometry(0.024, 20); d.translate(0.96, -0.5, 0.065); d.userData.tone = 'lime'; scr.push(fin(d, 'code')); }
  // 鼠标指针尖点在青柠发送键上：标准箭头光标，白色本体 + 一圈深色描边（描边层是同一箭头放大一点垫在后面），屏幕像正被人用着
  { const P = [[0, 0], [0, -0.11], [0.026, -0.085], [0.044, -0.126], [0.06, -0.119], [0.043, -0.079], [0.078, -0.079]], tx = 0.962, ty = -0.502;
    [[1.32, -0.004, 0.0675, 'dark', 'gloss'], [1, 0, 0.0705, 'white', 'codeW']].forEach(([k, o, z, t, f]) => {
      const g = new THREE.ExtrudeGeometry(shapeFromPts(P.map(([x, y]) => [(x - 0.026) * k + 0.026, (y + 0.06) * k - 0.06])), { depth: 0.003, bevelEnabled: false });
      g.translate(tx + o, ty - o, z); g.userData.tone = t; scr.push(fin(g, f)); }); }
  // 屏幕底部一条程序坞：半透明圆角底条 + 6 枚应用图标（当前运行的编辑器用青柠，下面一颗运行指示点）
  scr.push(fin(rbox(0.86, 0.1, 0.004, -0.45, -0.6, 0.058, 'dark', 0.45), 'panel'));
  for (let i = 0; i < 6; i++) { const x = -0.8 + i * 0.14, on = i === 1;
    scr.push(fin(rbox(on ? 0.075 : 0.06, on ? 0.065 : 0.055, 0.005, x, -0.595, 0.062, on ? 'lime' : 'white', 0.35), on ? 'code' : 'codeW'));
    if (on || i === 4) { const d = new THREE.CircleGeometry(0.007, 10); d.translate(x, -0.64, 0.0625); d.userData.tone = on ? 'lime' : 'white'; scr.push(fin(d, on ? 'code' : 'codeW')); } }
  scr.forEach(g => { g.translate(0, 0.86, 0); g.rotateX(-0.2); g.translate(0, -0.66, -0.62); out.push(g); });
  { const h = new THREE.CylinderGeometry(0.055, 0.055, 2.1, 32); h.rotateZ(Math.PI / 2); h.translate(0, -0.64, -0.63); h.userData.tone = 'dark'; out.push(fin(h, 'rubber')); }   // 转轴
  return out.map(g => { g.translate(0, 0.2, 0.1); return g; });
}
function geoMic() {
  const out = [];
  // 机身：下半截绿色烤漆壳（车床轮廓），顶部收口接网罩
  const bodyP = []; for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + i / 12 * Math.PI / 2; bodyP.push(new THREE.Vector2(Math.cos(a) * 0.45, 0.15 + Math.sin(a) * 0.45)); }
  bodyP.push(new THREE.Vector2(0.45, 0.7), new THREE.Vector2(0.43, 0.72));
  const body = new THREE.LatheGeometry(bodyP, 64); body.userData.tone = 'green'; body.userData.fin = 'paint'; out.push(body);
  // 分件缝：机身两道细金属环 + 颈部较粗的收口环
  [0.28, 0.5].forEach(y => { const t = new THREE.TorusGeometry(0.455, 0.012, 10, 96); t.rotateX(Math.PI / 2); t.translate(0, y, 0); t.userData.tone = 'white'; t.userData.fin = 'chrome'; out.push(t); });
  const collar = new THREE.TorusGeometry(0.462, 0.03, 14, 96); collar.rotateX(Math.PI / 2); collar.translate(0, 0.74, 0); collar.userData.tone = 'white'; collar.userData.fin = 'chrome'; out.push(collar);
  // 网罩内胆：深色吸音海绵
  const coreP = [new THREE.Vector2(0.42, 0.74), new THREE.Vector2(0.42, 1.05)];
  for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI / 2; coreP.push(new THREE.Vector2(Math.cos(a) * 0.42, 1.05 + Math.sin(a) * 0.42)); }
  const core = new THREE.LatheGeometry(coreP, 48); core.userData.tone = 'dark'; core.userData.fin = 'rubber'; out.push(core);
  // 金属网罩：横向细环 + 8 条经线筋
  const R = 0.455;
  for (let y = 0.8; y <= 1.05; y += 0.05) { const t = new THREE.TorusGeometry(R, 0.007, 6, 96); t.rotateX(Math.PI / 2); t.translate(0, y, 0); t.userData.tone = 'white'; t.userData.fin = 'chrome'; out.push(t); }
  for (let a = 0.11; a < Math.PI / 2 - 0.05; a += 0.11) { const t = new THREE.TorusGeometry(Math.cos(a) * R, 0.007, 6, 72); t.rotateX(Math.PI / 2); t.translate(0, 1.05 + Math.sin(a) * R, 0); t.userData.tone = 'white'; t.userData.fin = 'chrome'; out.push(t); }
  for (let k = 0; k < 8; k++) {
    const ph = k / 8 * Math.PI * 2, pts = [[Math.cos(ph) * R, 0.76, Math.sin(ph) * R], [Math.cos(ph) * R, 1.05, Math.sin(ph) * R]];
    for (let i = 1; i <= 6; i++) { const a = i / 6 * Math.PI / 2 * 0.97; pts.push([Math.cos(ph) * Math.cos(a) * R, 1.05 + Math.sin(a) * R, Math.sin(ph) * Math.cos(a) * R]); }
    out.push(fin(tube(pts, 0.011, 'white'), 'chrome'));
  }
  out.push(fin(ball(0.03, 0, 1.05 + R, 0, 'white'), 'chrome'));   // 顶部铆点
  // 网罩里正对前方的大振膜咪头：贴着海绵的一片青柠振膜（球面薄片）+ 镀铬压圈 + 中心一颗镀铬背极螺丝，隔着两层网能看见
  { const d = new THREE.SphereGeometry(0.426, 40, 8, 0, Math.PI * 2, 0, 0.36); d.rotateX(Math.PI / 2); d.translate(0, 1.0, 0); d.userData.tone = 'lime'; out.push(fin(d, 'anod'));
    const r = new THREE.TorusGeometry(0.426 * Math.sin(0.36), 0.011, 8, 48); r.translate(0, 1.0, 0.426 * Math.cos(0.36)); r.userData.tone = 'white'; out.push(fin(r, 'chrome'));
    out.push(fin(ball(0.018, 0, 1.0, 0.428, 'white'), 'chrome')); }
  // 内层细网：经纬更密更细的拉丝钢丝，夹在海绵和外罩之间
  const Ri = 0.438;
  for (let y = 0.775; y <= 1.05; y += 0.025) { const t = new THREE.TorusGeometry(Ri, 0.0035, 4, 96); t.rotateX(Math.PI / 2); t.translate(0, y, 0); t.userData.tone = 'white'; t.userData.fin = 'steel'; out.push(t); }
  for (let a = 0.055; a < Math.PI / 2 - 0.08; a += 0.055) { const t = new THREE.TorusGeometry(Math.cos(a) * Ri, 0.0035, 4, 72); t.rotateX(Math.PI / 2); t.translate(0, 1.05 + Math.sin(a) * Ri, 0); t.userData.tone = 'white'; t.userData.fin = 'steel'; out.push(t); }
  for (let k = 0; k < 24; k++) {
    if (k % 3 === 0) continue;   // 与外罩经线错开
    const ph = k / 24 * Math.PI * 2, pts = [[Math.cos(ph) * Ri, 0.76, Math.sin(ph) * Ri], [Math.cos(ph) * Ri, 1.05, Math.sin(ph) * Ri]];
    for (let i = 1; i <= 5; i++) { const a = i / 5 * Math.PI / 2 * 0.9; pts.push([Math.cos(ph) * Math.cos(a) * Ri, 1.05 + Math.sin(a) * Ri, Math.sin(ph) * Math.cos(a) * Ri]); }
    out.push(fin(tube(pts, 0.004, 'white'), 'steel'));
  }
  // 支架 + 带滚花圈的旋钮
  const yoke = new THREE.TorusGeometry(0.62, 0.05, 16, 64, Math.PI); yoke.rotateZ(Math.PI); yoke.translate(0, 0.5, 0); yoke.userData.tone = 'white'; yoke.userData.fin = 'steel'; out.push(yoke);
  [-0.64, 0.64].forEach(x => {
    const k = cyl(0.1, 0.1, 0, 0, 0, 'dark'); k.rotateZ(Math.PI / 2); k.translate(x, 0.5, 0); out.push(fin(k, 'rubber'));
    for (let j = 0; j < 24; j++) { const g = rbox(0.09, 0.012, 0.02, 0, 0, 0, 'dark', 0.4); g.translate(0, 0.1, 0); g.rotateX(j / 24 * Math.PI * 2); g.translate(x + Math.sign(x) * 0.005, 0.5, 0); out.push(fin(g, 'rubber')); }   // 旋钮防滑纹
    { const c = cyl(0.06, 0.012, 0, 0, 0, 'white'); c.rotateZ(Math.PI / 2); c.translate(x + Math.sign(x) * 0.056, 0.5, 0); out.push(fin(c, 'chrome')); }   // 旋钮端面镀铬盖
    for (let j = 0; j < 3; j++) { const t = new THREE.TorusGeometry(0.102, 0.006, 6, 40); t.rotateY(Math.PI / 2); t.translate(x + Math.sign(x) * (-0.03 + j * 0.03), 0.5, 0); t.userData.tone = 'white'; t.userData.fin = 'chrome'; out.push(t); }
    const w = cyl(0.13, 0.015, 0, 0, 0, 'white'); w.rotateZ(Math.PI / 2); w.translate(x - Math.sign(x) * 0.055, 0.5, 0); out.push(fin(w, 'chrome'));   // 垫片
  });
  // 正面指示灯：深色胶圈包住
  const bez = new THREE.TorusGeometry(0.062, 0.013, 12, 48); bez.translate(0, 0.39, 0.445); bez.userData.tone = 'dark'; bez.userData.fin = 'rubber'; out.push(bez);
  // 机身侧前方：指向性拨档开关（亮黑槽 + 镀铬拨块）＋ 旁边三颗档位标记（心形/8字/全向），整组贴着机身弧面
  { const th = -0.62, grp = [fin(rbox(0.05, 0.17, 0.02, 0, 0.38, 0.452, 'dark', 0.3), 'gloss'), fin(rbox(0.042, 0.045, 0.03, 0, 0.43, 0.46, 'white', 0.35), 'chrome')];
    [0.43, 0.38, 0.33].forEach((y, i) => { const t = new THREE.TorusGeometry(0.011, 0.003, 6, 20); t.translate(0.055, y, 0.452); t.userData.tone = i === 0 ? 'lime' : 'white'; grp.push(fin(t, i === 0 ? 'code' : 'codeW')); });
    grp.forEach(g => { g.rotateY(th); out.push(g); }); }
  // 机身另一侧前方：3.5mm 耳机监听口（镀铬圈 + 亮黑孔 + 内里一圈拉丝钢触环）＋ 下方一枚白色耳机图标（弧形头梁 + 两只耳罩），整组贴弧面
  { const th = 0.62, grp = [];
    const ring = new THREE.TorusGeometry(0.03, 0.007, 10, 32); ring.translate(0, 0.42, 0.455); ring.userData.tone = 'white'; grp.push(fin(ring, 'chrome'));
    const hole = cyl(0.024, 0.02, 0, 0.42, 0.448, 'dark', Math.PI / 2); grp.push(fin(hole, 'gloss'));
    const tip = new THREE.TorusGeometry(0.012, 0.003, 6, 20); tip.translate(0, 0.42, 0.459); tip.userData.tone = 'white'; grp.push(fin(tip, 'steel'));
    const arc = new THREE.TorusGeometry(0.022, 0.0035, 6, 24, Math.PI); arc.translate(0, 0.335, 0.452); arc.userData.tone = 'white'; grp.push(fin(arc, 'codeW'));
    [-1, 1].forEach(sx => grp.push(fin(rbox(0.011, 0.02, 0.004, sx * 0.022, 0.33, 0.452, 'white', 0.4), 'codeW')));
    grp.forEach(g => { g.rotateY(th); out.push(g); }); }
  // 立杆锁紧套：橡胶套上三道防滑槽 + 侧面一颗镀铬蝶形锁紧螺丝；底座顶面三圈车削纹
  [-0.86, -0.9, -0.94].forEach(y => { const t = new THREE.TorusGeometry(0.121, 0.006, 6, 40); t.rotateX(Math.PI / 2); t.translate(0, y, 0); t.userData.tone = 'dark'; out.push(fin(t, 'rubber')); });
  out.push(fin(rod(0.018, 0.018, [0.11, -0.9, 0.04], [0.2, -0.9, 0.07], 'white'), 'chrome'), fin(rbox(0.03, 0.1, 0.06, 0.215, -0.9, 0.075, 'white', 0.35), 'chrome'));
  [0.3, 0.4, 0.56].forEach(r => { const t = new THREE.TorusGeometry(r, 0.004, 4, 96); t.rotateX(Math.PI / 2); t.translate(0, -1.21, 0); t.userData.tone = 'white'; out.push(fin(t, 'chrome')); });
  const base = new THREE.CylinderGeometry(0.62, 0.7, 0.14, 64); base.translate(0, -1.28, 0); base.userData.tone = 'white'; base.userData.fin = 'steel';
  const baseRim = new THREE.TorusGeometry(0.62, 0.012, 8, 96); baseRim.rotateX(Math.PI / 2); baseRim.translate(0, -1.21, 0); baseRim.userData.tone = 'dark'; baseRim.userData.fin = 'chrome';
  // 底座顶面前方：静音键（橡胶座 + 镀铬键帽 + 青柠指示环）＋ 右侧增益旋钮（防滑纹 + 镀铬顶盖 + 青柠指针 + 一圈刻度点）
  { const y0 = -1.1875, mz = 0.36;
    out.push(fin(cyl(0.078, 0.026, 0, y0 + 0.013, mz, 'dark'), 'rubber'), fin(cyl(0.058, 0.022, 0, y0 + 0.032, mz, 'white'), 'chrome'));
    { const t = new THREE.TorusGeometry(0.068, 0.006, 6, 40); t.rotateX(Math.PI / 2); t.translate(0, y0 + 0.027, mz); t.userData.tone = 'lime'; out.push(fin(t, 'led')); }
    const kx = 0.27, kz = 0.25;
    out.push(fin(cyl(0.052, 0.06, kx, y0 + 0.03, kz, 'dark'), 'rubber'), fin(cyl(0.04, 0.008, kx, y0 + 0.064, kz, 'white'), 'chrome'));
    for (let j = 0; j < 16; j++) { const a = j / 16 * Math.PI * 2; out.push(fin(rbox(0.012, 0.05, 0.012, kx + Math.cos(a) * 0.053, y0 + 0.03, kz + Math.sin(a) * 0.053, 'dark', 0.3), 'rubber')); }
    { const p = rbox(0.008, 0.004, 0.032, 0, 0, 0, 'lime', 0.002); p.rotateY(-0.6); p.translate(kx + 0.01, y0 + 0.069, kz + 0.016); out.push(fin(p, 'led')); }
    for (let j = 0; j < 7; j++) { const a = Math.PI * (0.25 + j / 6 * 1.5) + Math.PI / 2; const d = new THREE.CircleGeometry(0.007, 10); d.rotateX(-Math.PI / 2); d.translate(kx + Math.cos(a) * 0.085, y0 + 0.002, kz + Math.sin(a) * 0.085); d.userData.tone = j === 6 ? 'lime' : 'white'; out.push(fin(d, j === 6 ? 'code' : 'codeW')); } }
  // 底座右后侧插一根 XLR 话筒线：底座侧壁一圈镀铬插座圈，拉丝钢卡侬插头（一颗青柠锁扣按钮）+ 橡胶尾套，黑色线身落到桌面绕向右前再往后走
  { const P = (r, a, y) => [r * Math.cos(a), y, -r * Math.sin(a)], a0 = 0.53, y = -1.29;
    { const c = new THREE.TorusGeometry(0.05, 0.01, 8, 28); c.rotateY(Math.PI / 2 - a0); c.translate(...P(0.69, a0, y)); c.rotateY(0); c.userData.tone = 'white'; out.push(fin(c, 'chrome')); }
    out.push(fin(rod(0.042, 0.042, P(0.69, a0, y), P(0.84, a0, y), 'white'), 'steel'), fin(rod(0.046, 0.046, P(0.7, a0, y), P(0.72, a0, y), 'white'), 'chrome'));
    out.push(fin(ball(0.013, ...P(0.79, a0 - 0.05, y + 0.03), 'lime'), 'led'));
    out.push(fin(rod(0.034, 0.024, P(0.84, a0, y), P(0.95, a0, y), 'dark'), 'rubber'));
    out.push(fin(tube([P(0.95, a0, y), P(1.02, a0, y - 0.02), P(1.08, a0 - 0.1, -1.355), P(1.16, 0.15, -1.358), P(1.2, -0.25, -1.358), P(1.32, -0.38, -1.358), P(1.45, -0.05, -1.358), P(1.55, 0.45, -1.358), P(1.6, 1.0, -1.358)], 0.02, 'dark'), 'rubber')); }
  // 机身和立杆之间的 5/8" 螺纹转接：镀铬六角锁紧螺母 + 青柠垫圈，下面一段露出的拉丝钢螺纹（一圈圈细牙），真话筒就是这样拧在支架上的
  { const n = new THREE.CylinderGeometry(0.095, 0.095, 0.05, 6); n.translate(0, -0.335, 0); n.userData.tone = 'white'; out.push(fin(n, 'chrome'));
    [1, -1].forEach(d => { const c = new THREE.CylinderGeometry(0.088, 0.088, 0.006, 24); c.translate(0, -0.335 + d * 0.026, 0); c.userData.tone = 'white'; out.push(fin(c, 'chrome')); });   // 螺母上下倒角面
    out.push(fin(cyl(0.085, 0.012, 0, -0.367, 0, 'lime'), 'anod'));
    for (let i = 0; i < 7; i++) { const t = new THREE.TorusGeometry(0.058, 0.0055, 5, 28); t.rotateX(Math.PI / 2); t.translate(0, -0.383 - i * 0.013, 0); t.userData.tone = 'white'; out.push(fin(t, 'steel')); } }
  // 立杆做成伸缩两节：上节细镀铬管插进下节粗拉丝管，上节刻四道高度刻线，下节管口一圈镀铬收口
  out.push(fin(rod(0.075, 0.075, [0, -0.9, 0], [0, -1.22, 0], 'white'), 'steel'));
  [-0.55, -0.62, -0.69, -0.76].forEach((y, i) => { const t = new THREE.TorusGeometry(0.0505, 0.003, 4, 32); t.rotateX(Math.PI / 2); t.translate(0, y, 0); t.userData.tone = i === 1 ? 'lime' : 'dark'; out.push(fin(t, i === 1 ? 'anod' : 'rubber')); });
  { const t = new THREE.TorusGeometry(0.077, 0.008, 6, 32); t.rotateX(Math.PI / 2); t.translate(0, -1.0, 0); t.userData.tone = 'white'; out.push(fin(t, 'chrome')); }
  out.push(fin(rod(0.05, 0.05, [0, -0.12, 0], [0, -0.9, 0], 'white'), 'chrome'), base, baseRim, fin(cyl(0.12, 0.12, 0, -0.9, 0, 'dark'), 'rubber'), fin(cyl(0.5, 0.025, 0, -1.2, 0, 'dark'), 'gloss'), fin(ball(0.04, 0, 0.39, 0.432, 'lime'), 'led'),
    fin(cyl(0.09, 0.14, 0, -0.19, 0, 'white'), 'steel'), fin(cyl(0.1, 0.02, 0, -0.255, 0, 'white'), 'chrome'),   // 底部 XLR 接口：拉丝钢 + 镀铬锁圈
    fin(cyl(0.72, 0.025, 0, -1.365, 0, 'dark'), 'rubber'),   // 底座防滑胶垫
    fin(rbox(0.24, 0.07, 0.02, 0, 0.12, 0.44, 'dark', 0.3), 'gloss'), fin(rbox(0.13, 0.014, 0.006, 0, 0.12, 0.452, 'lime', 0.4), 'code'),   // 机身铭牌：亮黑小牌 + 青柠字线
    fin(tube([[0, -1.25, -0.5], [0, -1.32, -0.9], [0.4, -1.35, -1.2], [1.0, -1.35, -1.2]], 0.03, 'dark'), 'rubber'));
  return out;
}
function geoClap() {
  const out = [fin(rbox(2.3, 1.55, 0.16, 0, -0.4, 0, 'green', 0.12), 'paint')];
  out.push(fin(rbox(2.12, 1.38, 0.02, 0, -0.42, 0.075, 'dark', 0.2), 'gloss'));   // 亚克力书写面
  [-0.15, -0.5, -0.85].forEach(y => out.push(fin(rbox(2.0, 0.03, 0.02, 0, y, 0.09, 'white', 0.4), 'satin')));
  out.push(fin(rbox(0.03, 0.7, 0.02, 0.3, -0.5, 0.09, 'white', 0.4), 'satin'));
  [[-0.7, -0.24, 0.42], [0.55, -0.24, 0.28], [-0.7, -0.59, 0.36], [0.55, -0.59, 0.28], [-0.62, -0.94, 0.6]].forEach(([x, y, w]) => out.push(fin(rbox(w, 0.045, 0.01, x, y, 0.09, 'lime', 0.4), 'code')));   // 标签
  { const t = []; segText(t, '12', -0.05, -0.33, 0.092, 0.17); segText(t, '3', 0.8, -0.33, 0.092, 0.17); segText(t, '24', -0.05, -0.68, 0.092, 0.17); segText(t, '1', 0.8, -0.68, 0.092, 0.17);
    t.forEach(g => { g.userData.tone = 'white'; out.push(fin(g, 'codeW')); }); }   // 粉笔数字：场次 / 镜次
  // 擦过的粉笔残影：上一条的场次 11、镜次 2 没擦干净，淡淡留在新数字旁边；再加几簇板擦斜抹留下的细白痕
  { const t = []; segText(t, '11', -0.33, -0.31, 0.087, 0.17); segText(t, '2', 0.52, -0.35, 0.087, 0.15); segText(t, '23', -0.36, -0.7, 0.087, 0.15);
    t.forEach(g => { g.userData.tone = 'white'; out.push(fin(g, 'smear')); });
    [[-0.3, -0.32, 0.34, 0.09, 0.12], [0.6, -0.36, 0.26, 0.08, -0.1], [-0.32, -0.7, 0.3, 0.08, 0.18], [0.1, -0.98, 0.42, 0.06, -0.05], [0.62, -0.72, 0.2, 0.07, 0.25]].forEach(([x, y, w, h, r]) => {
      for (let i = 0; i < 4; i++) { const g = rbox(w * (0.7 + (i % 2) * 0.3), 0.008, 0.002, 0, 0, 0, 'white', 0.45); g.translate((i - 1.5) * 0.02, (i - 1.5) * h / 4, 0); g.rotateZ(r); g.translate(x, y, 0.0865); out.push(fin(g, 'smear')); } }); }
  // 顶栏：片名两行粉笔字线 + 青柠小标签 + 日期
  out.push(fin(rbox(0.32, 0.045, 0.01, -0.72, 0.17, 0.09, 'lime', 0.4), 'code'));
  [[-0.38, 0.06, 1.0], [-0.52, -0.04, 0.72]].forEach(([x, y, w]) => { const g = rbox(w, 0.032, 0.008, x, y, 0.088, 'white', 0.4); out.push(fin(g, 'codeW')); });
  { const t = []; segText(t, '1203', 0.62, 0.02, 0.092, 0.12); t.forEach(g => { g.userData.tone = 'white'; out.push(fin(g, 'codeW')); }); }
  // 顶栏日期下方：INT/EXT · DAY/NIGHT 四个粉笔勾选框（白色细框 + 左侧一道短字线），内景、日景两格涂成青柠表示已勾选
  [[0.26, 1], [0.45, 0], [0.71, 1], [0.9, 0]].forEach(([x, on]) => { const y = -0.098, b = 0.05, t = 0.007;
    [[b, t, 0, b / 2], [b, t, 0, -b / 2], [t, b, -b / 2, 0], [t, b, b / 2, 0]].forEach(([w, h, dx, dy]) => out.push(fin(rbox(w, h, 0.008, x + dx, y + dy, 0.089, 'white', 0.3), 'codeW')));
    out.push(fin(rbox(0.04, 0.012, 0.006, x - 0.06, y, 0.088, 'white', 0.4), 'codeW'));
    if (on) out.push(fin(rbox(0.032, 0.032, 0.008, x, y, 0.09, 'lime', 0.3), 'code')); });
  // 底栏右侧补齐：一行粉笔签名线 + 帧率 25（真场记板底栏写导演 / 摄影 / 帧率）
  out.push(fin(rbox(0.46, 0.028, 0.008, 0.2, -0.95, 0.088, 'white', 0.4), 'codeW'), fin(rbox(0.26, 0.028, 0.008, 0.1, -1.01, 0.088, 'white', 0.4), 'codeW'));
  { const t = []; segText(t, '25', 0.78, -0.98, 0.092, 0.12); t.forEach(g => { g.userData.tone = 'white'; out.push(fin(g, 'codeW')); }); }
  // 右侧夹一支白板笔：亮黑笔杆 + 青柠笔帽 + 镀铬笔夹
  out.push(fin(rod(0.042, 0.042, [1.2, -0.42, 0.04], [1.2, -1.05, 0.04], 'dark'), 'gloss'));
  out.push(fin(rod(0.048, 0.048, [1.2, -0.2, 0.04], [1.2, -0.44, 0.04], 'lime'), 'anod'), fin(ball(0.048, 1.2, -0.2, 0.04, 'lime'), 'anod'));
  out.push(fin(rod(0.026, 0.012, [1.2, -1.05, 0.04], [1.2, -1.1, 0.04], 'dark'), 'rubber'));
  out.push(fin(rbox(0.03, 0.2, 0.018, 1.2, -0.33, 0.1, 'white', 0.4), 'chrome'));
  [[-1.05, 0.25], [1.05, 0.25], [-1.05, -1.07], [1.05, -1.07]].forEach(([x, y]) => out.push(fin(cyl(0.035, 0.02, x, y, 0.085, 'white', Math.PI / 2), 'chrome')));   // 角钉
  // 左下角斜贴一截白色美纹纸胶带（两端手撕锯齿口），盖住角钉，上面用记号笔写了两道机位字线——片场常见的临时标记
  { const L = 0.19, H = 0.05, sh = new THREE.Shape(); sh.moveTo(-L, -H);
    [[-L + 0.012, -0.3], [-L - 0.01, 0.1], [-L + 0.008, 0.5], [-L - 0.006, 0.9]].forEach(([x, f]) => sh.lineTo(x, -H + 2 * H * f));
    sh.lineTo(-L, H); sh.lineTo(L, H);
    [[L - 0.01, 0.75], [L + 0.008, 0.45], [L - 0.012, 0.15]].forEach(([x, f]) => sh.lineTo(x, -H + 2 * H * f));
    sh.lineTo(L, -H); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.004, bevelEnabled: false }); g.userData.tone = 'white';
    const ink = [rbox(0.16, 0.012, 0.003, -0.04, 0.012, 0.005, 'dark', 0.4), rbox(0.09, 0.012, 0.003, -0.075, -0.018, 0.005, 'dark', 0.4), rbox(0.04, 0.04, 0.003, 0.11, 0, 0.005, 'lime', 0.3)];
    [[g, 'cloth'], [ink[0], 'paint'], [ink[1], 'paint'], [ink[2], 'paint']].forEach(([m, f]) => { m.rotateZ(-0.785); m.translate(-0.98, -1.0, 0.098); out.push(fin(m, f)); }); }
  // 板子下沿窄边：一排校色色块（白→青柠→薄荷→绿→深，循环两遍，中间夹一格镀铬），上下各压一道细黑线，真场记板拿它给调色对色
  { const tones = ['white', 'lime', 'mint', 'green', 'dark'], y = -1.143, z = 0.082, w = 0.16, n = 11, x0 = -(n - 1) / 2 * (w + 0.012);
    for (let i = 0; i < n; i++) { const t = i === 5 ? 'white' : tones[(i < 5 ? i : i - 6) % 5]; out.push(fin(rbox(w, 0.042, 0.006, x0 + i * (w + 0.012), y, z, t, 0.15), i === 5 ? 'chrome' : 'satin')); }
    [y + 0.026, y - 0.026].forEach(yy => out.push(fin(rbox(n * (w + 0.012), 0.006, 0.005, 0, yy, z + 0.001, 'dark', 0.3), 'gloss'))); }
  // 笔绳：板右侧边打一个镀铬气眼，一根黑色弹力绳垂下来系到笔帽顶，绳头一颗小结（真场记板防丢笔的做法）
  { const e = new THREE.TorusGeometry(0.03, 0.009, 8, 24); e.rotateY(Math.PI / 2); e.translate(1.152, 0.12, 0); e.userData.tone = 'white'; out.push(fin(e, 'chrome')); }
  out.push(fin(cyl(0.021, 0.01, 1.147, 0.12, 0, 'dark'), 'rubber'));
  { const c = new THREE.CatmullRomCurve3([[1.16, 0.12, 0.0], [1.26, 0.09, 0.03], [1.33, -0.02, 0.07], [1.3, -0.11, 0.06], [1.22, -0.142, 0.045], [1.2, -0.148, 0.04]].map(p => new THREE.Vector3(...p)));
    const t = new THREE.TubeGeometry(c, 40, 0.008, 5, false); t.userData.tone = 'dark'; out.push(fin(t, 'rubber'));
    out.push(fin(ball(0.016, 1.2, -0.148, 0.04, 'dark'), 'rubber')); }
  // 拍板：白底 + 斜纹（平行四边形挤出）
  const stripe = (x0) => { const sh = new THREE.Shape(), w = 0.22, k = 0.16;
    sh.moveTo(x0 - w / 2 - k, -0.15); sh.lineTo(x0 + w / 2 - k, -0.15); sh.lineTo(x0 + w / 2 + k, 0.15); sh.lineTo(x0 - w / 2 + k, 0.15); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.19, bevelEnabled: false }); g.translate(0, 0, -0.095); g.userData.tone = 'dark'; return fin(g, 'satin'); };
  const stick = (lift) => {
    const parts = [fin(rbox(2.3, 0.3, 0.18, 0, 0, 0, 'white', 0.25), 'satin')];
    for (let i = 0; i < 5; i++) parts.push(stripe(-0.8 + i * 0.4));
    parts.push(fin(rbox(2.24, 0.014, 0.186, -0.02, lift ? -0.146 : 0.146, 0, 'white', 0.4), 'chrome'));   // 两片拍板相碰的一面各包一条金属击打条
    parts.push(fin(rbox(0.05, 0.31, 0.19, 1.14, 0, 0, 'dark', 0.35), 'rubber'));   // 拍板右端橡胶护头
    parts.forEach(g => { if (lift) { g.translate(1.15, 0.15, 0); g.rotateZ(0.3); g.translate(-1.15, 0.6, 0); } else g.translate(0, 0.53, 0); out.push(g); });
  };
  stick(false); stick(true);
  // 铰链：钢片 + 销轴 + 螺丝
  out.push(fin(rbox(0.16, 0.5, 0.012, -1.06, 0.53, 0.1, 'white', 0.3), 'steel'));
  out.push(fin(rod(0.05, 0.05, [-1.15, 0.53, -0.12], [-1.15, 0.53, 0.12], 'white'), 'chrome'), fin(cyl(0.045, 0.03, -1.15, 0.53, 0.135, 'lime', Math.PI / 2), 'anod'));
  [0.38, 0.68].forEach(y => out.push(fin(cyl(0.022, 0.015, -1.04, y, 0.11, 'white', Math.PI / 2), 'chrome')));
  return out.map(g => { g.translate(0, 0.1, 0); return g; });
}

function triArea(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); let s = 0;
  for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2); s += b.sub(a).cross(c.sub(a)).length() / 2; }
  return s;
}
function sample(geos) {
  const pos = new Float32Array(N * 3), nrm = new Float32Array(N * 3);
  const areas = geos.map(triArea), tot = areas.reduce((a, b) => a + b, 0);
  const p = new THREE.Vector3(), n = new THREE.Vector3();
  let k = 0;
  geos.forEach((g, gi) => {
    const cnt = gi === geos.length - 1 ? N - k : Math.round((N * areas[gi]) / tot);
    const s = new MeshSurfaceSampler(new THREE.Mesh(g)).build();
    for (let i = 0; i < cnt && k < N; i++, k++) {
      s.sample(p, n);
      const inward = Math.pow(Math.random(), 3.0) * 0.07;      // 让表面有厚度
      p.addScaledVector(n, -inward);
      p.x += (Math.random() - 0.5) * 0.012; p.y += (Math.random() - 0.5) * 0.012;
      pos.set([p.x, p.y, p.z], k * 3); nrm.set([n.x, n.y, n.z], k * 3);
    }
  });
  return { pos, nrm };
}
const BUILDERS = { logo: geoLogo, sofa: geoSofa, wrench: geoWrench, drop: geoDrop, lamp: geoLamp, aircon: geoAircon, washer: geoWasher, spray: geoSpray, laptop: geoLaptop, mic: geoMic, clap: geoClap, house: geoHouse };

// 一件展品：按色调合并好的网格 + 点云 + 包围盒 + 粒子化外缘半径，全是可转移的 TypedArray
const WIND = new THREE.Vector3(0.78, 0.5, -0.36);
export function buildSlide(key) {
  const geos = BUILDERS[key](), shape = sample(geos), v = new THREE.Vector3();
  let extent = 0; for (let i = 0; i < shape.pos.length; i += 3) { v.fromArray(shape.pos, i); extent = Math.max(extent, v.length() + v.dot(WIND) * 0.3); }
  const bb = new THREE.Box3(); geos.forEach(g => { g.computeBoundingBox(); bb.union(g.boundingBox); });
  const byTone = {};
  geos.forEach(geo => { const t = (geo.userData.tone || 'green') + '|' + (geo.userData.fin || ''); const n = geo.index ? geo.toNonIndexed() : geo.clone(); Object.keys(n.attributes).forEach(k => { if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k); }); (byTone[t] ||= []).push(n); });
  const parts = Object.entries(byTone).map(([t, list]) => { const [tone, fin] = t.split('|'), m = mergeGeometries(list), at = m.attributes;
    return { tone, fin, pos: at.position.array, nrm: at.normal.array, uv: at.uv ? at.uv.array : null }; });
  return { key, shape, extent, y0: bb.min.y, y1: bb.max.y, parts };
}
export function transferList(d) { return [d.shape.pos.buffer, d.shape.nrm.buffer, ...d.parts.flatMap(p => [p.pos.buffer, p.nrm.buffer, p.uv && p.uv.buffer].filter(Boolean))]; }

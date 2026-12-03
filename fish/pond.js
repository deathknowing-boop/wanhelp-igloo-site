// Wanhelp 鱼塘 · 3D 场景：浅塘、水面涟漪、会打工的大肥鱼
// 默认：Tripo 3D 模型（assets/dafeiyu.glb，Mixamo 骨架 + 13 段动作）；?fish=sprite 退回立绘精灵；?fish=whale 为原创胖鲸鱼
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';

const R = 11;          // 鱼塘半径
const SURF = 3.0;      // 水面高度
const rand = (a, b) => a + Math.random() * (b - a);

export function createPond(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.shadowMap.enabled = true;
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
  scene.add(new THREE.HemisphereLight('#ffffff', '#9fb5a8', 0.55));
  const sun = new THREE.DirectionalLight('#fffaf0', 1.7);
  sun.position.set(-8, 20, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 50 });
  sun.shadow.bias = -0.0005; sun.shadow.radius = 4;
  scene.add(sun);

  // 塘底：浅碗
  const floorGeo = new THREE.CircleGeometry(R, 96, 0, Math.PI * 2);
  floorGeo.rotateX(-Math.PI / 2);
  { const p = floorGeo.attributes.position, c = [];
    const deep = new THREE.Color('#7fb3a1'), edge = new THREE.Color('#d6e2d8');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z) / R;
      p.setY(i, -0.9 * (1 - r * r) + 0.06 * Math.sin(x * 1.3) * Math.cos(z * 1.1));
      const col = deep.clone().lerp(edge, Math.pow(r, 1.6)); c.push(col.r, col.g, col.b);
    }
    floorGeo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    floorGeo.computeVertexNormals(); }
  const floor = new THREE.Mesh(floorGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  floor.receiveShadow = true; scene.add(floor);

  // 外圈地面（白色，接到背景）
  const ground = new THREE.Mesh(new THREE.RingGeometry(R + 0.5, 70, 96), new THREE.MeshStandardMaterial({ color: '#f1f5f0', roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = SURF + 0.35; ground.receiveShadow = true; scene.add(ground);

  // 塘边：玉石圆环
  const rimMat = new THREE.MeshPhysicalMaterial({ color: '#e9efe6', roughness: 0.55, sheen: 0.4, sheenColor: '#ffffff' });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(R + 0.2, 0.62, 24, 160), rimMat);
  rim.rotation.x = -Math.PI / 2; rim.scale.z = 0.55; rim.position.y = SURF + 0.2; rim.castShadow = rim.receiveShadow = true; scene.add(rim);
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.2, R - 0.2, SURF + 1.2, 128, 1, true),
    new THREE.MeshStandardMaterial({ color: '#cfe0d6', roughness: 0.9, side: THREE.BackSide }));
  wall.position.y = (SURF - 1.2) / 2 + 0.1; wall.receiveShadow = true; scene.add(wall);

  // 卵石
  const pebbleMat = new THREE.MeshStandardMaterial({ color: '#d7e0d6', roughness: 0.8 });
  const pebbleGeo = new THREE.SphereGeometry(1, 16, 12);
  for (let i = 0; i < 26; i++) {
    const a = rand(0, Math.PI * 2), r = rand(R * 0.55, R * 0.95);
    const m = new THREE.Mesh(pebbleGeo, pebbleMat);
    const s = rand(0.25, 0.7); m.scale.set(s * rand(1, 1.6), s * 0.55, s);
    const x = Math.cos(a) * r, z = Math.sin(a) * r, rr = r / R;
    m.position.set(x, -0.9 * (1 - rr * rr) + 0.05, z); m.rotation.y = rand(0, 6);
    m.castShadow = m.receiveShadow = true; scene.add(m);
  }

  // 水草（品牌绿的软条）
  const weeds = [];
  const weedMat = new THREE.MeshStandardMaterial({ color: '#5fa77d', roughness: 0.7 });
  for (let i = 0; i < 6; i++) {
    const a = rand(0, Math.PI * 2), r = rand(R * 0.72, R * 0.92);
    const g = new THREE.Group(); g.position.set(Math.cos(a) * r, -0.5 * (1 - (r / R) ** 2), Math.sin(a) * r);
    const n = 3 + (Math.random() * 3 | 0);
    for (let k = 0; k < n; k++) {
      const h = rand(1.0, 2.0);
      const geo = new THREE.CapsuleGeometry(0.09, h, 4, 8); geo.translate(0, h / 2, 0);
      const m = new THREE.Mesh(geo, weedMat); m.position.set(rand(-0.3, 0.3), 0, rand(-0.3, 0.3));
      m.userData.ph = rand(0, 6); m.castShadow = true; g.add(m); weeds.push(m);
    }
    scene.add(g);
  }

  // 荷叶
  const pads = [];
  const padMat = new THREE.MeshStandardMaterial({ color: '#8cc96a', roughness: 0.6 });
  for (let i = 0; i < 5; i++) {
    const a = rand(0, Math.PI * 2), r = rand(R * 0.62, R * 0.9), s = rand(0.55, 0.95);
    const geo = new THREE.CylinderGeometry(s, s, 0.06, 40, 1, false, 0.35, Math.PI * 2 - 0.35);
    const m = new THREE.Mesh(geo, padMat); m.position.set(Math.cos(a) * r, SURF + 0.04, Math.sin(a) * r);
    m.rotation.y = rand(0, 6); m.castShadow = true; m.userData.ph = rand(0, 6); scene.add(m); pads.push(m);
  }

  // 焦散：塘底一层加法混合的光纹
  const caustic = new THREE.Mesh(floorGeo.clone(), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { t: { value: 0 } },
    vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position+vec3(0.,.02,0.),1.); }`,
    fragmentShader: `uniform float t; varying vec3 vP;
      float c(vec2 p){ vec2 i=p; float s=0.; for(int k=0;k<3;k++){ float tt=t*.35*(1.-.3*float(k));
        i = p + vec2(cos(tt-i.x)+sin(tt+i.y), sin(tt-i.y)+cos(tt+i.x)); s += 1./length(vec2(p.x/(sin(i.x+tt)), p.y/(cos(i.y+tt))));}
        s/=3.; return pow(clamp(1.17-pow(s,1.4),0.,1.),6.); }
      void main(){ float r=length(vP.xz)/${R.toFixed(1)}; float v=c(vP.xz*.55); gl_FragColor=vec4(vec3(.92,1.,.86)*v*.12*(1.-r*r),1.); }`,
  }));
  scene.add(caustic);

  // 水面：透明，带涟漪
  const MAXR = 8;
  const ripples = Array.from({ length: MAXR }, () => new THREE.Vector3(0, 0, -99));
  let ri = 0;
  const water = new THREE.Mesh(new THREE.CircleGeometry(R + 0.1, 160, 0, Math.PI * 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { t: { value: 0 }, rp: { value: ripples } },
    vertexShader: `uniform float t; uniform vec3 rp[${MAXR}]; varying vec3 vW; varying float vH;
      void main(){ vec3 p=position; float h=.03*sin(p.x*.9+t*1.2)+.03*cos(p.y*1.1-t)+.02*sin((p.x+p.y)*2.+t*2.);
        for(int i=0;i<${MAXR};i++){ float age=t-rp[i].z; if(age>0.&&age<3.){ float d=distance(p.xy,rp[i].xy); float w=d-age*3.2;
          h += .22*exp(-w*w*3.)*(1.-age/3.)*sin(w*6.); } }
        vH=h; vec4 wp=modelMatrix*vec4(p.x,p.y,h,1.); vW=wp.xyz; gl_Position=projectionMatrix*viewMatrix*wp; }`,
    fragmentShader: `varying vec3 vW; varying float vH; uniform float t;
      void main(){ vec3 dx=dFdx(vW), dy=dFdy(vW); vec3 n=normalize(cross(dx,dy)); if(n.y<0.) n=-n;
        vec3 v=normalize(cameraPosition-vW); float f=pow(1.-max(dot(n,v),0.),3.);
        vec3 l=normalize(vec3(-.4,1.,.5)); float sp=pow(max(dot(reflect(-l,n),v),0.),80.);
        vec3 col=mix(vec3(.70,.90,.86), vec3(1.), f*.7);
        float a=.05+f*.35+sp*.7+clamp(vH*1.2,0.,.18);
        gl_FragColor=vec4(col+sp, a); }`,
  }));
  water.rotation.x = -Math.PI / 2; water.position.y = SURF; water.renderOrder = 2; scene.add(water);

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
    addRipple(x, z);
    for (let i = 0; i < 5; i++) {
      const m = new THREE.Mesh(pelletGeo, pelletMat);
      m.position.set(x + rand(-.5, .5), SURF - 0.05, z + rand(-.5, .5)); m.userData.v = rand(.25, .45); m.castShadow = true;
      scene.add(m); pellets.push(m);
    }
  }
  function addRipple(x, z) { ripples[ri].set(x, -z, clock.elapsedTime); ri = (ri + 1) % MAXR; }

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
  const SWIM_PITCH = +(QS.get('sp') ?? 0.85), SWIM_Y = +(QS.get('sy') ?? 0.35);   // 游泳时身子抬起的角度、高度
  // 停下来时按工种表演的动作（参考「gpt+tripo 完整角色」视频：待机摇摆、唱跳、比心、挥手）
  const ACTS = { boss: ['standing_relax', 'look_around'], mic: ['sing_01', 'dance_03'], clap: ['cheer', 'dance_01'], aircon: ['look_around', 'idle'],
    sofa: ['standing_relax', 'dance_03'], spray: ['dance_01', 'idle'], drop: ['look_around', 'dance_03'], lamp: ['idle', 'look_around'],
    laptop: ['standing_relax', 'idle'], eat: ['dance_01', 'idle'] };
  const HAPPY = ['cheer', 'heart_pose', 'laugh_01'];
  let m3 = null;                            // { scene, clips: {name: clip}, k }
  const faces = {};                         // open / blink / happy 三张贴图
  const FACE = new URLSearchParams(location.search).get('face');   // 调试：?face=blink|happy 固定表情
  const SMILEY = new Set(['cheer', 'heart_pose', 'laugh_01', 'dance_01', 'dance_03', 'sing_01', 'greet_01', 'wave_goodbye_01', 'bow']);
  const pickGeo = new THREE.CapsuleGeometry(0.42, 1.1, 4, 8).translate(0, 1.0, 0);
  const pickMat = new THREE.MeshBasicMaterial({ visible: false });
  if (!USE_WHALE && FISH_MODE !== 'sprite') {
    new GLTFLoader().load('./assets/dafeiyu.glb', gltf => {
      const box = new THREE.Box3().setFromObject(gltf.scene);
      gltf.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false;
        const mm = o.material; if (mm) { mm.envMapIntensity = 0.7; if (mm.roughness !== undefined) mm.roughness = Math.max(mm.roughness, 0.55); mm.metalness = 0; } } });
      swayWeights(gltf.scene);
      chubby(gltf.scene);
      // 表情：同一张贴图的两个改版（眼睛闭上 / ^ ^ 笑眼加腮红），每条鱼一份材质，换 map 就换表情
      // 闭眼时法线贴图也换成眼睛处抹平的版本，不然原来眼珠的凹凸还透出一圈
      let base = null, nb = null; gltf.scene.traverse(o => { if (o.isMesh && o.material?.map) { base = o.material.map; nb = o.material.normalMap; } });
      const ld = (file, like, cb) => new THREE.TextureLoader().load(file, t => {
        t.flipY = like.flipY; t.colorSpace = like.colorSpace; t.wrapS = like.wrapS; t.wrapT = like.wrapT; t.channel = like.channel;
        t.anisotropy = like.anisotropy; cb(t); });
      if (base) { faces.open = base; faces.nOpen = nb;
        for (const k of ['blink', 'happy']) ld(`./assets/dafeiyu-${k}.jpg`, base, t => faces[k] = t);
        if (nb) ld('./assets/dafeiyu-closed-n.jpg', nb, t => faces.nClosed = t); }
      m3 = { scene: gltf.scene, clips: Object.fromEntries(gltf.animations.map(c => [c.name, c])), k: M3_H / (box.max.y - box.min.y) };
      for (const f of fishes) if (f.q) attach3D(f);
    }, undefined, e => console.warn('dafeiyu.glb 载入失败，继续用立绘', e));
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
  function addSway(mat, u) {
    mat.onBeforeCompile = sh => { sh.uniforms.uSway = u;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float sway;\nuniform vec4 uSway;')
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
  function lookCam(f, weight, maxAng) {
    for (const [b, fw, share] of f.lookBones) {
      b.updateWorldMatrix(true, false);
      b.getWorldQuaternion(_q); b.getWorldPosition(_v);
      const cur = _v2.copy(fw).applyQuaternion(_q);
      const tgt = _v.subVectors(camera.position, _v).normalize();
      _q2.setFromUnitVectors(cur, tgt);
      const ang = 2 * Math.acos(Math.min(1, Math.abs(_q2.w)));
      const k = weight * share * (ang > 1e-4 ? Math.min(1, maxAng / ang) : 0);
      _q2.slerpQuaternions(_id, _q2, k);
      _q.premultiply(_q2);                                  // 新的世界朝向
      b.parent.getWorldQuaternion(_q2); b.quaternion.copy(_q2.invert().multiply(_q));
    }
  }
  function attach3D(f) {
    const body = skClone(m3.scene); body.scale.setScalar(m3.k);
    const holder = new THREE.Group(); holder.rotation.order = 'YXZ'; holder.add(body); f.g.add(holder);
    f.root.updateMatrixWorld(true);
    // 记下脖子、头在绑定姿势下的「正前方」（模型朝 +Z）
    const lookBones = [['Spine2', 0.25], ['Neck', 0.45], ['Head', 1]].map(([n, share]) => { const b = body.getObjectByName('mixamorig' + n); if (!b) return null;
      const q0 = b.getWorldQuaternion(new THREE.Quaternion()).invert(); return [b, new THREE.Vector3(0, 0, 1).applyQuaternion(q0), share]; }).filter(Boolean);
    let faceMat = null;
    const swayU = { value: new THREE.Vector4(0, 0.02, rand(0, 6), 0) };
    body.traverse(o => { if (o.isMesh && o.material?.map) { o.material = o.material.clone(); faceMat = o.material; addSway(o.material, swayU); } });
    const mixer = new THREE.AnimationMixer(body), acts = {};
    for (const [n, c] of Object.entries(m3.clips)) acts[n] = mixer.clipAction(c);
    f.sp.visible = false;
    const proxy = new THREE.Mesh(pickGeo, pickMat); proxy.userData.fish = f; f.g.add(proxy);
    Object.assign(f, { m3: true, body, holder, mixer, acts, proxy, lookBones, cur: null, mode: '', yaw: rand(-1, 1), rest: 0, shot: 0,
      faceMat, swayU, blinkT: rand(1, 4), blinkOn: 0 });
    f.mixer.setTime(rand(0, 5));
    play(f, 'idle', 0);
  }
  // 表情：表演开心动作 / 刚吃到东西时笑眼；其余时间每 2–5 秒眨一次眼（偶尔连眨两下）
  function face(f, dt) {
    if (!f.faceMat || !faces.open) return;
    let k = 'open';
    if (SMILEY.has(f.curName) || f.happy > 0) k = 'happy';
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
    const pose = QPOSE[o.boss ? 'boss' : o.job] || 'A_2';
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
    if (m3) attach3D(f);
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

  // 交互
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(-9, -9);
  const surfPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -SURF);
  const pointer = new THREE.Vector3(), hasPointer = { v: false };
  let hovered = null;
  function setPointer(x, y) { ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); }
  function pickFish() {
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(fishes.map(f => f.m3 ? f.proxy : f.q ? f.sp : f.g.children[0]), false);
    return hits.length ? hits[0].object.userData.fish : null;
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
  let mx = 0, my = 0, focus = null;
  const hooks = { onEat: null, frame: null };

  function step() {
    const dt = THREE.MathUtils.clamp(clock.getDelta(), 1 / 240, 0.05), t = clock.elapsedTime;
    water.material.uniforms.t.value = t; caustic.material.uniforms.t.value = t;
    for (const w of weeds) { w.rotation.z = Math.sin(t * 0.8 + w.userData.ph) * 0.18; w.rotation.x = Math.cos(t * 0.6 + w.userData.ph) * 0.12; }
    for (const p of pads) { p.position.y = SURF + 0.04 + Math.sin(t + p.userData.ph) * 0.03; p.rotation.y += dt * 0.02; }

    // 饲料下沉
    for (let i = pellets.length - 1; i >= 0; i--) {
      const p = pellets[i]; p.position.y -= p.userData.v * dt; p.position.x += Math.sin(t * 2 + i) * 0.003;
      if (p.position.y < -0.4) { scene.remove(p); pellets.splice(i, 1); }
    }
    // 气泡上浮
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i]; b.position.y += b.userData.v * dt; b.position.x += Math.sin(t * 4 + i) * 0.004;
      if (b.position.y > SURF - 0.05) { scene.remove(b); bubbles.splice(i, 1); if (Math.random() < 0.3) addRipple(b.position.x, b.position.z); }
    }

    const ptr = hasPointer.v ? surfaceHit() : null;
    for (const f of fishes) {
      const pos = f.root.position;
      let goal = f.target, speed = f.scale > 1.4 ? 1.1 : 1.6, chasing = false;
      // 最近的饲料
      let best = null, bd = 7;
      for (const p of pellets) { const d = p.position.distanceTo(pos); if (d < bd) { bd = d; best = p; } }
      if (best) { goal = best.position; speed = 3.4; chasing = true; }
      else if (ptr && f.curious && tmp2.set(ptr.x, pos.y, ptr.z).distanceTo(pos) < 5) { goal = tmp2.set(ptr.x, 2.2, ptr.z); speed = 2.2; }
      const resting = f.m3 && !chasing && f.rest > 0;
      if (f.m3 && !chasing) f.rest -= dt;
      f.wander -= dt;
      if (!chasing && !resting && (f.wander < 0 || pos.distanceTo(f.target) < 1)) {
        newTarget(f);
        if (f.m3 && Math.random() < 0.3) { f.rest = rand(4, 8); const l = ACTS[f.boss ? 'boss' : f.job] || ACTS.eat; f.restAct = l[Math.random() * l.length | 0]; }
      }
      if (resting) { tmp.set(0, 0, 0); }
      else { tmp.copy(goal).sub(pos); const d = tmp.length();
        tmp.normalize().multiplyScalar(speed * Math.min(1, d / 1.2 + 0.3)); }
      // 分离
      for (const o of fishes) if (o !== f) { tmp2.copy(pos).sub(o.root.position); const dd = tmp2.length(), rr = (f.scale + o.scale) * 1.3;
        if (dd < rr && dd > 0.001) tmp.addScaledVector(tmp2.normalize(), (rr - dd) * 2.2); }
      // 边界
      const rr = Math.hypot(pos.x, pos.z); if (rr > R - 2) { tmp.x -= pos.x / rr * (rr - R + 2) * 3; tmp.z -= pos.z / rr * (rr - R + 2) * 3; }
      f.vel.lerp(tmp, 1 - Math.exp(-dt * (chasing ? 3 : 1.4)));
      pos.addScaledVector(f.vel, dt);
      pos.y = THREE.MathUtils.clamp(pos.y, 0.7, SURF - 0.7 * f.scale);
      if (best && best.position.distanceTo(pos) < 0.75 * f.scale + 0.3) {
        scene.remove(best); pellets.splice(pellets.indexOf(best), 1); f.happy = 1; f.ate++;
        if (f.m3 && f.mode !== 'shot' && !pellets.some(p => p.position.distanceTo(pos) < 4)) act(f, HAPPY[Math.random() * HAPPY.length | 0], 3);
        bubble(pos.clone().add(new THREE.Vector3(0, 0.6 * f.scale, 0)), 2); hooks.onEat && hooks.onEat(f);
      }
      if (f.m3) {
        const v = Math.hypot(f.vel.x, f.vel.z);
        // 状态：一次性表演 > 游泳 > 原地表演 / 待机
        if (f.mode === 'shot') { f.shot -= dt; if (f.shot <= 0) f.mode = ''; }
        if (f.mode !== 'shot') {
          // 平时都是游泳姿态（慢下来也在原地划水），只有停下表演时才站起来
          const want = f.rest > 0 && f.restAct && v < 0.8 ? f.restAct : 'swim';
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
        // 游泳：身子从趴平抬成斜的，头露出来往前游（狗刨式）；站着时踩水上下浮
        const swimK = THREE.MathUtils.damp(f.swimK || 0, f.mode === 'swim' ? 1 : 0, 4, dt); f.swimK = swimK;
        f.ph += dt * (1.6 + v);
        f.g.position.y = Math.sin(f.ph) * 0.07 * (1 - swimK) + swimK * (SWIM_Y + Math.sin(f.ph * 2) * 0.04);
        f.holder.rotation.x = -SWIM_PITCH * swimK - 0.28 * (1 - swimK);   // 站着时身子微微后仰，脸朝上对着镜头
        f.holder.rotation.z = Math.sin(f.ph * 0.5) * 0.04 * (1 - swimK);
        if (f.happy > 0) f.happy -= dt * 0.8;
        f.mixer.update(dt);
        face(f, dt);
        // 游得越快头发、尾巴摆得越大，并往身后飘一点
        { const sv = f.swayU.value, sp = Math.min(v / 3, 1); sv.x += dt * (1 + sp * 1.5);
          sv.y = THREE.MathUtils.damp(sv.y, 0.032 + sp * 0.04 + (f.mode === 'shot' ? 0.015 : 0), 3, dt);
          sv.w = THREE.MathUtils.damp(sv.w, sp * 0.05, 3, dt); }
        f.holder.updateMatrixWorld(true);
        lookCam(f, f.mode === 'shot' ? 0.75 : 1, f.mode === 'swim' ? 1.3 : 1.0);
        f.shadow.position.y = -pos.y / f.scale + 0.04;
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
        const want = k > 0 ? 'A_1' : f.pose;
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
    if (focus) lookGoal.set(focus.root.position.x * 0.5 + lookOffsetX * 0.3, 0.8, focus.root.position.z * 0.5);
    else lookGoal.set(lookOffsetX, 0.8, 0);
    look.lerp(lookGoal, 1 - Math.exp(-dt * 1.2));
    camera.position.set(camBase.x + look.x + mx * 1.6, camBase.y - my * 1.0, camBase.z + look.z * 0.6);
    camera.lookAt(look);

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
    tmp.copy(f.root.position); tmp.y += (f.q ? 2.45 : 1.75) * f.scale; tmp.project(camera);
    out.x = (tmp.x + 1) / 2 * innerWidth; out.y = (1 - tmp.y) / 2 * innerHeight; out.vis = tmp.z < 1; return out;
  }

  return {
    hooks, fishes, makeFish, removeFish, drop, bubble, screenOf, scene, water, caustic, camera,
    setFocus(f) { focus = f; },
    setMouse(x, y) { setPointer(x, y); hasPointer.v = true; mx = x / innerWidth - 0.5; my = y / innerHeight - 0.5; },
    pick(x, y) { setPointer(x, y); return pickFish(); },
    surfaceAt(x, y) { setPointer(x, y); return surfaceHit(); },
    act(f, name, dur) { act(f, name, dur); },
    snapshot(f, size = 640) {
      if (f.m3) { // 给我的鱼单独拍一张近景：临时机位渲染到画布，裁中间方块
        const W = canvas.width, H = canvas.height, cam = new THREE.PerspectiveCamera(30, W / H, 0.1, 100);
        const p = f.root.position, h = M3_H * f.scale, fy = f.yaw;
        const c0 = new THREE.Vector3(p.x, p.y + f.g.position.y * f.scale + h * 0.52, p.z);
        cam.position.set(c0.x + Math.sin(fy) * h * 1.85, c0.y + h * 0.3, c0.z + Math.cos(fy) * h * 1.85); cam.lookAt(c0);
        const wv = water.visible; water.visible = false; renderer.render(scene, cam); water.visible = wv;
        const c = document.createElement('canvas'); c.width = c.height = size; const m = Math.min(W, H);
        c.getContext('2d').drawImage(canvas, (W - m) / 2, (H - m) / 2, m, m, 0, 0, size, size);
        renderer.render(scene, camera); return c;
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

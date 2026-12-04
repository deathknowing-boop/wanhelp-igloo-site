// 大肥鱼卡牌：钓上来的大肥鱼「带回家」→ 抽一张卡收进家里的卡册
// 稀有度 N / R / SR / SSR / UR；插画是 GPT 按 Q 版素材出的（assets/cards/*.webp），卡框、闪卡、抽卡动画都在这里用 CSS 做
import { sfx } from './sfx.js?v=2';

export const RARITY = {
  N:   { w: 50, rank: 0, label: 'N',   color: '#c9d3cc', name: '普通' },
  R:   { w: 30, rank: 1, label: 'R',   color: '#5ab8ff', name: '稀有' },
  SR:  { w: 14, rank: 2, label: 'SR',  color: '#b37bff', name: '超稀有' },
  SSR: { w: 5,  rank: 3, label: 'SSR', color: '#ffc93c', name: '特级稀有' },
  UR:  { w: 1,  rank: 4, label: 'UR',  color: '#ff6ad5', name: '传说' },
};
export const CARDS = [
  { id: 'n1',   r: 'N',   name: '塘边打招呼', line: '「今天也来钓我了吗？」——每天第一个跟你挥手的鱼。' },
  { id: 'n2',   r: 'N',   name: '码头叉腰',   line: '码头是我罩的。钓鱼先交保护费（一条蚯蚓）。' },
  { id: 'n3',   r: 'N',   name: '傲娇抱臂',   line: '才、才不是因为想见你才咬钩的！' },
  { id: 'r1',   r: 'R',   name: '加油打气',   line: '张力条红了就松手！我在水里给你喊加油！' },
  { id: 'r2',   r: 'R',   name: '被钩吓一跳', line: '咬到一半才发现有钩子，整条鱼弹了起来。' },
  { id: 'r3',   r: 'R',   name: '就是你了',   line: '指着你说：下一竿，我要钓你。' },
  { id: 'sr1',  r: 'SR',  name: '抱紧鱼票',   line: '打工一个月的鱼票全在这袋里，谁都别想抢。' },
  { id: 'sr2',  r: 'SR',  name: '塘边演唱会', line: '收工以后的夜场。全塘的鱼都来听，塘主坐第一排。' },
  { id: 'ssr1', r: 'SSR', name: '海底宫殿的眨眼', line: '塘底下其实有座宫殿。她眨一下眼，水母就全亮了。' },
  { id: 'ur1',  r: 'UR',  name: '星海鲸王',   line: '传说中骑着星空巨鲸巡塘的鲸王陛下。敬礼的时候，整片星海都会安静下来。' },
];
const ORDER = ['UR', 'SSR', 'SR', 'R', 'N'];
const art = c => `./assets/cards/${c.id}.webp`;

export function initCards({ S, save, toast, onChange }) {
  const F = () => (S().fishing.cards ||= { got: {}, draws: 0, pity: 0, log: [] });
  // 抽一张：完美收线 SR 以上 ×1.5；甩晕了 SSR/UR ×2；塘主保底 SR；10 抽没出 SSR 必出 SSR
  function roll(o = {}) {
    const C = F(); let w = {}; for (const k in RARITY) w[k] = RARITY[k].w;
    if (o.perfect) { w.SR *= 1.5; w.SSR *= 1.5; w.UR *= 1.5; }
    if (o.teased) { w.SSR *= 2; w.UR *= 2; }
    if (o.boss) { w.N = 0; w.R = 0; w.SSR *= 2; w.UR *= 2; }
    if (C.pity >= 9) { w.N = w.R = w.SR = 0; }
    let x = Math.random() * Object.values(w).reduce((a, b) => a + b, 0), r = 'N';
    for (const k of Object.keys(w)) { x -= w[k]; if (x <= 0) { r = k; break; } }
    const pool = CARDS.filter(c => c.r === r); const c = pool[Math.random() * pool.length | 0];
    C.draws++; C.pity = RARITY[r].rank >= 3 ? 0 : C.pity + 1;
    const isNew = !C.got[c.id]; C.got[c.id] = (C.got[c.id] || 0) + 1;
    C.log.unshift({ id: c.id, from: o.from || '', d: Date.now() }); C.log.length = Math.min(C.log.length, 30);
    save(); onChange && onChange(); return { card: c, isNew, n: C.got[c.id] };
  }

  // 卡面 HTML（抽卡和卡册共用）
  function face(c, n = 1, from = '') {
    const R = RARITY[c.r]; const stars = '★'.repeat(Math.min(5, n)) + '☆'.repeat(Math.max(0, 5 - Math.min(5, n)));
    return `<div class="tc tc-${c.r.toLowerCase()}" style="--rc:${R.color}">
      <div class="tc-art" style="background-image:url(${art(c)})"></div>
      <div class="tc-foil"></div><div class="tc-glit"></div><div class="tc-shine"></div>
      <div class="tc-frame"></div>
      <div class="tc-top"><b class="tc-r">${R.label}</b><span class="tc-brand mono">WANHELP · 鱼塘</span></div>
      <div class="tc-bot"><div class="tc-name">${c.name}</div><div class="tc-stars mono">${stars}</div><div class="tc-line">${c.line}</div>${from ? `<div class="tc-from mono">钓到：${from}</div>` : ''}</div>
    </div>`;
  }
  // 鼠标 / 手指移动时卡片倾斜，闪光层跟着走
  function tilt(el) {
    const tc = el.querySelector('.tc'); if (!tc) return;
    const mv = e => { const r = tc.getBoundingClientRect(), p = e.touches ? e.touches[0] : e; const x = (p.clientX - r.left) / r.width, y = (p.clientY - r.top) / r.height;
      tc.style.setProperty('--mx', (x * 100).toFixed(1) + '%'); tc.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      tc.style.transform = `rotateY(${(x - 0.5) * 22}deg) rotateX(${(0.5 - y) * 22}deg)`; };
    const lv = () => { tc.style.transform = ''; tc.style.removeProperty('--mx'); tc.style.removeProperty('--my'); };
    el.addEventListener('pointermove', mv); el.addEventListener('pointerleave', lv);
  }

  // 抽卡演出：卡背落下 → 按稀有度发光、抖动 → 点一下（或 1.6 秒后）翻面 → 闪卡
  function reveal(res, from) {
    const { card: c, isNew, n } = res, R = RARITY[c.r], rank = R.rank;
    const ov = document.createElement('div'); ov.className = `gacha g-${c.r.toLowerCase()}`; ov.style.setProperty('--rc', R.color);
    ov.innerHTML = `<div class="g-rays"></div><div class="g-burst"></div>
      <div class="g-stage"><div class="g-card"><div class="g-back"><div class="g-emb">🐳</div><div class="mono g-bt">WANHELP<br>大肥鱼卡</div></div><div class="g-front">${face(c, n, from)}</div></div></div>
      <div class="g-info"><div class="g-tag mono">${isNew ? 'NEW · 新卡入册' : `重复 · 星级 ${Math.min(5, n)}★`}</div><div class="g-rn"><b>${R.label}</b> ${R.name}</div>
        <div class="row"><button class="cta" data-g="ok">收进卡册<span>✓</span></button><button class="ghost mono" data-g="album">看卡册</button></div></div>
      <div class="g-hint mono">点卡片翻开</div>`;
    document.body.appendChild(ov); sfx.charge(rank >= 3 ? 9 : 6);
    // 稀有卡多抖一会儿
    setTimeout(() => ov.classList.add('glow'), 500);
    let flipped = false; const flip = () => { if (flipped) return; flipped = true; ov.classList.add('flip'); sfx.flip(); setTimeout(() => { ov.classList.add('done'); sfx.reveal(rank); tilt(ov.querySelector('.g-front')); }, 420); };
    const auto = setTimeout(flip, 1500 + rank * 350);
    ov.querySelector('.g-card').onclick = () => { clearTimeout(auto); flip(); };
    ov.querySelector('[data-g=ok]').onclick = () => close();
    ov.querySelector('[data-g=album]').onclick = () => { close(); album(); };
    function close() { ov.classList.add('out'); setTimeout(() => ov.remove(), 300); }
  }

  function draw(o = {}) { const res = roll(o); reveal(res, o.from); return res; }

  // 家里的卡册
  function album(focus) {
    const C = F(); const got = CARDS.filter(c => C.got[c.id]).length;
    const ov = document.createElement('div'); ov.className = 'album';
    const cells = ORDER.flatMap(r => CARDS.filter(c => c.r === r)).map(c => C.got[c.id]
      ? `<button class="al-c" data-id="${c.id}">${face(c, C.got[c.id])}<span class="al-n mono">×${C.got[c.id]}</span></button>`
      : `<div class="al-c lock" style="--rc:${RARITY[c.r].color}"><div class="al-q">？</div><b class="mono">${c.r}</b></div>`).join('');
    ov.innerHTML = `<div class="al-box"><button class="x al-x">×</button>
      <div class="dt mono">我的家 · 大肥鱼卡册</div><h2>卡册 ${got}/${CARDS.length}</h2>
      <p class="mono al-sub">钓上大肥鱼 → 选「带回家」抽一张。甩晕了再带回家 SSR/UR 翻倍；完美收线更容易出 SR 以上；钓到塘主保底 SR；10 抽内必出 SSR。<br>已抽 ${C.draws} 次 · 距保底还剩 ${10 - C.pity} 抽 · 重复的卡会升星（最多 5★）</p>
      <div class="al-rates mono">${ORDER.map(r => `<span style="--rc:${RARITY[r].color}"><b>${r}</b> ${(RARITY[r].w)}%</span>`).join('')}</div>
      <div class="al-grid">${cells}</div></div>`;
    document.body.appendChild(ov);
    const close = () => { ov.classList.add('out'); setTimeout(() => ov.remove(), 250); };
    ov.querySelector('.al-x').onclick = close; ov.onclick = e => { if (e.target === ov) close(); };
    ov.querySelectorAll('.al-c[data-id]').forEach(b => b.onclick = () => big(CARDS.find(c => c.id === b.dataset.id), C.got[b.dataset.id]));
    if (focus) big(CARDS.find(c => c.id === focus), C.got[focus]);
  }
  function big(c, n) {
    const ov = document.createElement('div'); ov.className = `gacha g-${c.r.toLowerCase()} flip done solo`; ov.style.setProperty('--rc', RARITY[c.r].color);
    ov.innerHTML = `<div class="g-rays"></div><div class="g-stage"><div class="g-card"><div class="g-front">${face(c, n)}</div></div></div><div class="g-hint mono">移动鼠标 / 手指看闪光 · 点空白处关闭</div>`;
    document.body.appendChild(ov); tilt(ov.querySelector('.g-front'));
    ov.onclick = e => { if (!e.target.closest('.g-card')) { ov.classList.add('out'); setTimeout(() => ov.remove(), 250); } };
  }
  const count = () => { const C = F(); return [CARDS.filter(c => C.got[c.id]).length, CARDS.length]; };
  return { draw, album, count, roll, reveal, big };
}

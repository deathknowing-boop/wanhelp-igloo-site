// 大肥鱼卡牌：钓上来的大肥鱼「带回家」→ 抽一张卡收进家里的卡册
// 稀有度 N / R / SR / SSR / UR；插画是 GPT 按 Q 版素材出的（assets/cards/*.webp），卡框、闪卡、抽卡动画都在这里用 CSS 做
import { sfx } from './sfx.js?v=3';
import { t as tr, EN, fanLine } from './i18n.js?v=2';

export const RARITY = {
  N:   { w: 50, rank: 0, label: 'N',   color: '#c9d3cc', name: '普通' },
  R:   { w: 30, rank: 1, label: 'R',   color: '#5ab8ff', name: '稀有' },
  SR:  { w: 14, rank: 2, label: 'SR',  color: '#b37bff', name: '超稀有' },
  SSR: { w: 5,  rank: 3, label: 'SSR', color: '#ffc93c', name: '特级稀有' },
  UR:  { w: 1,  rank: 4, label: 'UR',  color: '#ff6ad5', name: '传说' },
};
// 系列（卡池）：常驻三个 + 限定两个
export const SERIES = {
  day:   { name: '塘边日常',   en: 'POND DAYS',    icon: '🌿' },
  work:  { name: '打工季',     en: 'PART-TIME',    icon: '🎣' },
  live:  { name: '夜场演唱会', en: 'NIGHT LIVE',   icon: '🎤' },
  abyss: { name: '深海宫殿',   en: 'ABYSS PALACE', icon: '🪼', limited: true },
  star:  { name: '星海传说',   en: 'STAR SEA',     icon: '🐋', limited: true },
  ai:    { name: 'AI 猫娘客串', en: 'AI GUESTS',    icon: '🐾', limited: true },
};
// 属性
export const ATTR = {
  sun:   { name: '晴', icon: '☀', c: '#ffb43c' },
  water: { name: '水', icon: '💧', c: '#3fa9f5' },
  moon:  { name: '夜', icon: '☾', c: '#8a7dff' },
  gold:  { name: '财', icon: '◈', c: '#f2c230' },
  star:  { name: '星', icon: '✦', c: '#ff7ad9' },
};
// st = [萌力, 打工, 好运]；sk = 技能名 + 一句卡面描述
export const CARDS = [
  { id: 'n1',   no: 1,  r: 'N',   s: 'day',   a: 'sun',   role: '治愈', st: [62, 40, 48],    name: '塘边打招呼', sk: ['早安挥手', '每天第一个跟你挥手的鱼，看到它今天就会顺。'], line: '「今天也来钓我了吗？」' },
  { id: 'n2',   no: 2,  r: 'N',   s: 'day',   a: 'sun',   role: '守护', st: [50, 58, 42],    name: '码头叉腰',   sk: ['码头罩着', '码头是我罩的，钓鱼先交保护费（一条蚯蚓）。'], line: '「这片水域，归我管。」' },
  { id: 'n3',   no: 3,  r: 'N',   s: 'day',   a: 'water', role: '傲娇', st: [66, 38, 46],    name: '傲娇抱臂',   sk: ['才不是为了你', '嘴上说不要，鱼钩一下水就第一个游过来。'], line: '「才、才不是因为想见你才咬钩的！」' },
  { id: 'r1',   no: 4,  r: 'R',   s: 'work',  a: 'water', role: '应援', st: [70, 72, 60],    name: '加油打气',   sk: ['加油喊麦', '张力条红了就松手！它在水里给你喊加油。'], line: '「坚持住！我看好你！」' },
  { id: 'r2',   no: 5,  r: 'R',   s: 'work',  a: 'water', role: '搞笑', st: [78, 55, 66],    name: '被钩吓一跳', sk: ['弹射起步', '咬到一半才发现有钩子，整条鱼原地弹起。'], line: '「等等这个饲料怎么有线？！」' },
  { id: 'r3',   no: 6,  r: 'R',   s: 'work',  a: 'sun',   role: '挑战', st: [72, 76, 62],    name: '就是你了',   sk: ['锁定目标', '指着你宣布：下一竿，我要钓你。'], line: '「下一竿，轮到我钓你！」' },
  { id: 'sr1',  no: 7,  r: 'SR',  s: 'work',  a: 'gold',  role: '招财', st: [82, 90, 98],    name: '抱紧鱼票',   sk: ['鱼票守财奴', '打工一个月的鱼票全在这袋里，谁都别想抢。'], line: '「这些都是我的血汗鱼票！」' },
  { id: 'sr2',  no: 8,  r: 'SR',  s: 'live',  a: 'moon',  role: '偶像', st: [96, 80, 84],    name: '塘边演唱会', sk: ['安可！', '收工后的夜场，全塘的鱼都来听，塘主坐第一排。'], line: '「下一首，献给今天被钓上来的大家～」' },
  { id: 'ssr1', no: 9,  r: 'SSR', s: 'abyss', a: 'water', role: '梦幻', st: [118, 96, 110],  name: '海底宫殿的眨眼', sk: ['水母灯海', '塘底下其实有座宫殿。她眨一下眼，水母就全亮了。'], line: '「欢迎光临～这是只有你知道的秘密哦。」' },
  { id: 'ai_claude', no: 11, r: 'SSR', s: 'ai', a: 'sun',  role: '学者', st: [112, 120, 104], name: '湖心书阁的黄昏', sk: ['第 42 页', '把塘主的委托全排进书签里，翻到哪页，哪条鱼就上钩。'], line: '「这一章讲的是你——要听吗？」', ai: 'claude' },
  { id: 'ai_gpt',    no: 12, r: 'SSR', s: 'ai', a: 'moon', role: '龙女', st: [116, 106, 112], name: '月下龙翼',     sk: ['有问必答', '月光下展开龙翼，问她什么都会认真回答，连鱼会不会咬钩都算得出。'], line: '「你好呀，今晚想听什么故事？」', ai: 'gpt' },
  { id: 'ai_gem',    no: 13, r: 'SSR', s: 'ai', a: 'star', role: '星猫', st: [120, 98, 118],  name: '银河栈桥的双星', sk: ['一眼今天一眼明天', '红眼看今天、金眼看明天，她甩一竿，银河里的星星就掉进塘里。'], line: '「喵～这条鱼，明天也会来哦。」', ai: 'gem' },
  { id: 'ai_grok',   no: 14, r: 'SSR', s: 'ai', a: 'gold', role: '女王', st: [108, 118, 114], name: '血月王座',     sk: ['斧头是装饰', '坐在血月下的王座上宣布：今天全塘的饲料她包了。'], line: '「哼，这片塘，本女王罩了。」', ai: 'grok' },
  // AI 猫娘 Q 版卡：钓到哪只就从她自己的 N / R / SR / SSR 里抽
  { id: 'ai_claude_n',  no: 15, r: 'N',  s: 'ai', a: 'sun',   role: '书虫', st: [64, 52, 50],  name: '塘边读书',   sk: ['再看一页', '坐在石头上看书，大肥鱼从水里探头跟着看。'], line: '「这本书里也有鱼哦。」', ai: 'claude' },
  { id: 'ai_claude_r',  no: 16, r: 'R',  s: 'ai', a: 'water', role: '秘书', st: [72, 84, 62],  name: '委托记录员', sk: ['全部记下了', '塘主派的单她一条条记好，谁接了哪单一清二楚。'], line: '「下一位，请说你的委托。」', ai: 'claude' },
  { id: 'ai_claude_sr', no: 17, r: 'SR', s: 'ai', a: 'moon',  role: '讲述', st: [92, 90, 86],  name: '码头夜读会', sk: ['睡前故事', '灯笼亮起来，全塘的鱼游到码头听她讲故事。'], line: '「从前，有一条很胖的鲸鱼……」', ai: 'claude' },
  { id: 'ai_gpt_n',     no: 18, r: 'N',  s: 'ai', a: 'water', role: '问候', st: [66, 46, 52],  name: '荷叶上的早安', sk: ['你好呀', '站在荷叶上跟每个来钓鱼的人打招呼。'], line: '「早上好，今天想钓什么？」', ai: 'gpt' },
  { id: 'ai_gpt_r',     no: 19, r: 'R',  s: 'ai', a: 'sun',   role: '教练', st: [70, 80, 66],  name: '钓鱼小课堂', sk: ['一步一步来', '拿着小黑板教你：红了就松手，沉下去就点。'], line: '「这一步很重要，我们再看一遍。」', ai: 'gpt' },
  { id: 'ai_gpt_sr',    no: 20, r: 'SR', s: 'ai', a: 'moon',  role: '守护', st: [90, 84, 94],  name: '雨夜龙翼伞', sk: ['别淋湿了', '下雨的晚上，她张开龙翼给小鱼们挡雨。'], line: '「靠过来一点，这边不会淋到。」', ai: 'gpt' },
  { id: 'ai_gem_n',     no: 21, r: 'N',  s: 'ai', a: 'water', role: '好奇', st: [70, 40, 56],  name: '猫爪捞鱼',   sk: ['喵一下', '蹲在塘边用爪子拨水，想捞那条小金鱼。'], line: '「喵！差一点点！」', ai: 'gem' },
  { id: 'ai_gem_r',     no: 22, r: 'R',  s: 'ai', a: 'star',  role: '占卜', st: [74, 62, 82],  name: '鱼汛水晶球', sk: ['看见明天', '水晶球里游着明天的鱼，她说冒泡的地方有好货。'], line: '「我看到了……你下一竿会很幸运。」', ai: 'gem' },
  { id: 'ai_gem_sr',    no: 23, r: 'SR', s: 'ai', a: 'star',  role: '星钓', st: [94, 78, 98],  name: '流星雨夜钓', sk: ['钓一颗星', '流星雨的晚上甩一竿，钩上来的是一颗星星。'], line: '「许个愿吧，它已经上钩了～」', ai: 'gem' },
  { id: 'ai_grok_n',    no: 24, r: 'N',  s: 'ai', a: 'sun',   role: '午睡', st: [60, 36, 60],  name: '抱斧午睡',   sk: ['五分钟就好', '抱着大斧头在塘边睡着了，大肥鱼来戳她也不醒。'], line: '「唔……谁敢吵本女王……」', ai: 'grok' },
  { id: 'ai_grok_r',    no: 25, r: 'R',  s: 'ai', a: 'sun',   role: '大方', st: [76, 70, 70],  name: '一斧开西瓜', sk: ['见者有份', '一斧头劈开大西瓜，分给全塘的鱼。'], line: '「排队！每条鱼都有！」', ai: 'grok' },
  { id: 'ai_grok_sr',   no: 26, r: 'SR', s: 'ai', a: 'gold',  role: '霸气', st: [88, 92, 90],  name: '金鱼奖杯',   sk: ['本女王第一', '钓上一条金鱼高高举起，宣布今天的冠军是她。'], line: '「看到没？这才叫钓鱼！」', ai: 'grok' },
  { id: 'ur1',  no: 10, r: 'UR',  s: 'star',  a: 'star',  role: '王者', st: [135, 128, 140], name: '星海鲸王',   sk: ['星海号令', '骑着星空巨鲸巡塘的鲸王陛下。她敬礼时，整片星海都会安静。'], line: '「以鲸王之名——今夜，全塘放假！」' },
];
// 英文模式：卡面文字整体换成英文（卡册存档按 id，不受影响）；系列的英文小字和英文名重复，隐藏
if (EN) {
  for (const k in RARITY) RARITY[k].name = tr(RARITY[k].name);
  for (const k in SERIES) { SERIES[k].name = tr(SERIES[k].name); SERIES[k].en = ''; }
  for (const k in ATTR) ATTR[k].name = tr(ATTR[k].name);
  for (const c of CARDS) { c.role = tr(c.role); c.name = tr(c.name); c.sk = [tr(c.sk[0]), tr(c.sk[1])]; c.line = tr(c.line); }
}
const FAN = c => (EN && c.ai ? `<div class="g-fan mono" style="font-size:10px;opacity:.6;margin-top:4px">${fanLine(c.ai)}</div>` : '');
const ORDER = ['UR', 'SSR', 'SR', 'R', 'N'];
const art = c => `./assets/cards/${c.id}.webp`, ui = n => `./assets/cards/ui/${n}.webp`;

export function initCards({ S, save, toast, onChange }) {
  const F = () => (S().fishing.cards ||= { got: {}, draws: 0, pity: 0, log: [] });
  // 抽一张：完美收线 SR 以上 ×1.5；甩晕了 SSR/UR ×2；塘主保底 SR；10 抽没出 SSR 必出 SSR
  function roll(o = {}) {
    const C = F(); let w = {}; for (const k in RARITY) w[k] = RARITY[k].w;
    if (o.perfect) { w.SR *= 1.5; w.SSR *= 1.5; w.UR *= 1.5; }
    if (o.teased) { w.SSR *= 2; w.UR *= 2; }
    if (o.boss) { w.N = 0; w.R = 0; w.SSR *= 2; w.UR *= 2; }
    if (o.guest) { w.SSR *= 3; }
    if (o.guestX) { w.SSR *= 2; }   // v29 成年形态的猫娘：SSR（成年版卡）再翻倍
    if (C.pity >= 9) { w.N = w.R = w.SR = 0; }
    let x = Math.random() * Object.values(w).reduce((a, b) => a + b, 0), r = 'N';
    for (const k of Object.keys(w)) { x -= w[k]; if (x <= 0) { r = k; break; } }
    // 钓到 AI 猫娘：只抽她自己的卡（她没有的稀有度按她有的里面重抽）
    const own = o.guest ? CARDS.filter(c => c.ai === o.guest) : [];
    if (own.length && !own.some(c => c.r === r)) { const ws = own.map(c => w[c.r] || 0.5), t = ws.reduce((a, b) => a + b, 0); let y = Math.random() * t; r = own[ws.findIndex(v => (y -= v) <= 0)]?.r || own[0].r; }
    const pool = own.length ? own.filter(c => c.r === r) : CARDS.filter(c => c.r === r && !c.ai);
    const c = pool[Math.random() * pool.length | 0];
    C.draws++; C.pity = RARITY[r].rank >= 3 ? 0 : C.pity + 1;
    const isNew = !C.got[c.id]; C.got[c.id] = (C.got[c.id] || 0) + 1;
    C.log.unshift({ id: c.id, from: o.from || '', d: Date.now() }); C.log.length = Math.min(C.log.length, 30);
    save(); onChange && onChange(); return { card: c, isNew, n: C.got[c.id] };
  }

  // 卡面 HTML（抽卡和卡册共用）：GPT 出的卡框和稀有度字标 + CSS 排的系列、属性、编号、数值、技能
  // n = 拿到的张数，重复的卡算「突破」（最多 4 次）
  function face(c, n = 1, from = '') {
    const R = RARITY[c.r], S = SERIES[c.s], A = ATTR[c.a], lb = Math.min(4, Math.max(0, n - 1));
    const stars = '★'.repeat(R.rank + 1), lab = [tr('萌力'), tr('打工'), tr('好运')], tot = c.st.reduce((a, b) => a + b, 0);
    const pips = Array.from({ length: 4 }, (_, i) => `<i class="${i < lb ? 'on' : ''}"></i>`).join('');
    return `<div class="tc tc-${c.r.toLowerCase()}" style="--rc:${R.color};--ac:${A.c}">
      <div class="tc-art" style="background-image:url(${art(c)})"></div>
      <div class="tc-foil"></div><div class="tc-glit"></div><div class="tc-shine"></div>
      <div class="tc-plate"></div>
      <img class="tc-fr" src="${ui('frame_' + c.r.toLowerCase())}" alt="" draggable="false">
      <div class="tc-rk"><img src="${ui('logo_' + c.r.toLowerCase())}" alt="${R.label}" draggable="false"><span class="tc-st">${stars}</span></div>
      <div class="tc-at"><b>${A.icon}</b><span>${A.name}</span></div>
      <div class="tc-no mono">No.${String(c.no).padStart(3, '0')}<small>/${String(CARDS.length).padStart(3, '0')}</small></div>
      <div class="tc-bot">
        <div class="tc-ser"><span>${S.icon} ${S.name}</span><em class="mono">${S.en}</em>${S.limited ? `<b>${tr('限定')}</b>` : ''}</div>
        <div class="tc-name">${c.name}</div>
        <div class="tc-tags"><span class="tc-role">${c.role}</span><span class="tc-lb" title="${tr('突破 {lb}/4', { lb })}">${pips}</span><span class="tc-tot mono">${tr('综合')} <b>${tot}</b></span></div>
        <div class="tc-sts">${c.st.map((v, i) => `<div><span>${lab[i]}</span><i style="--v:${Math.min(100, v / 1.5)}%"></i><b class="mono">${v}</b></div>`).join('')}</div>
        <div class="tc-sk"><b>${tr('技能 · {s}', { s: c.sk[0] })}</b>${c.sk[1]}</div>
        ${from ? `<div class="tc-from mono">${tr('钓到：{from}', { from })}</div>` : ''}
      </div>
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
      <div class="g-stage"><div class="g-card"><div class="g-back"><div class="g-emb">🐳</div><div class="mono g-bt">WANHELP<br>${tr('大肥鱼卡')}</div></div><div class="g-front">${face(c, n, from)}</div></div></div>
      <div class="g-info"><div class="g-tag mono">${isNew ? tr('NEW · 新卡入册') : n <= 5 ? tr('重复 · 突破 {n}/4', { n: n - 1 }) : tr('重复 · 已满突破')}</div><div class="g-rn"><b>${R.label}</b> ${R.name} · ${SERIES[c.s].icon} ${SERIES[c.s].name}</div><div class="g-line">${c.line}</div>${FAN(c)}
        <div class="row"><button class="cta" data-g="ok">${tr('收进卡册')}<span>✓</span></button><button class="ghost mono" data-g="album">${tr('看卡册')}</button></div></div>
      <div class="g-hint mono">${tr('点卡片翻开')}</div>`;
    document.body.appendChild(ov); sfx.duck(5 + rank); sfx.charge(rank >= 3 ? 9 : 6);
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
    const cell = c => C.got[c.id]
      ? `<button class="al-c" data-id="${c.id}">${face(c, C.got[c.id])}<span class="al-n mono">×${C.got[c.id]}</span></button>`
      : `<div class="al-c lock" style="--rc:${RARITY[c.r].color}"><div class="al-q">？</div><b class="mono">${c.r}</b><small class="mono">No.${String(c.no).padStart(3, '0')}</small></div>`;
    const cells = Object.entries(SERIES).map(([k, S]) => { const cs = CARDS.filter(c => c.s === k), g = cs.filter(c => C.got[c.id]).length;
      return `<div class="al-sec"><div class="al-sh"><span>${S.icon} ${S.name}</span><em class="mono">${S.en}</em>${S.limited ? `<b>${tr('限定')}</b>` : ''}<i class="mono">${g}/${cs.length}</i></div>${EN && k === 'ai' ? `<div class="mono" style="font-size:11px;opacity:.6;margin:-2px 0 6px">${fanLine()}</div>` : ''}<div class="al-row">${cs.map(cell).join('')}</div></div>`; }).join('');
    ov.innerHTML = `<div class="al-box"><button class="x al-x">×</button>
      <div class="dt mono">${tr('我的家 · 大肥鱼卡册')}</div><h2>${tr('卡册 {a}/{b}', { a: got, b: CARDS.length })}</h2>
      <p class="mono al-sub">${tr('钓上大肥鱼 → 选「带回家」抽一张。甩晕了再带回家 SSR/UR 翻倍；完美收线更容易出 SR 以上；钓到塘主保底 SR；10 抽内必出 SSR。')}<br>${tr('已抽 {d} 次 · 距保底还剩 {p} 抽 · 重复的卡算突破（最多 4 次）', { d: C.draws, p: 10 - C.pity })}</p>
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
    ov.innerHTML = `<div class="g-rays"></div><div class="g-stage"><div class="g-card"><div class="g-front">${face(c, n)}</div></div></div><div class="g-info"><div class="g-rn"><b>${RARITY[c.r].label}</b> ${RARITY[c.r].name} · ${SERIES[c.s].icon} ${SERIES[c.s].name}</div><div class="g-line">${c.line}</div>${FAN(c)}</div><div class="g-hint mono">${tr('移动鼠标 / 手指看闪光 · 点空白处关闭')}</div>`;
    document.body.appendChild(ov); tilt(ov.querySelector('.g-front'));
    ov.onclick = e => { if (!e.target.closest('.g-card')) { ov.classList.add('out'); setTimeout(() => ov.remove(), 250); } };
  }
  const count = () => { const C = F(); return [CARDS.filter(c => C.got[c.id]).length, CARDS.length]; };
  return { draw, album, count, roll, reveal, big };
}

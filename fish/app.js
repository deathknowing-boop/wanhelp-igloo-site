import { createPond, MOBILE } from './pond.js?v=56';
import { createFishing, ALL as FISH_ALL, fishThumb, priceOf } from './fishing.js?v=33';
import { sfx } from './sfx.js?v=3';
import { initCards } from './cards.js?v=7';
import { JOBS, PERSONAS, COLORS, TRAITS, PTOUCH, STAGES, jobOf, personaOf, diary, weekly, reply, localReply, today, learnFact, addFact, factText, chatAct } from './brain.js?v=7';
import { FISH_API, LINKS } from './config.js?v=1';
import { t, tA, EN, applyDom, fanLine } from './i18n.js?v=2';
import { track } from './track.js?v=1';

const $ = id => document.getElementById(id);
applyDom();   // 英文模式：静态 HTML 换成英文（?lang=en）
// 显示用：示例鱼名字、组名、性格名过一遍字典（存档和图鉴 key 仍用中文）
const NM = f => (f.mine || f.visitor ? f.name : t(f.name)), JOB = k => t(jobOf(k).label), PER = k => t(personaOf(k).label);
const pond = createPond($('gl'));
const KEY = 'wanhelp-fish-v1';
const store = { load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } },
  save(s) { localStorage.setItem(KEY, JSON.stringify(s)); } };
let S = store.load();             // { fish, feeds:{date:n}, lastFed, chat:[] }
S.feeds ||= {}; S.chat ||= []; S.fishing ||= { dex: {}, total: 0 }; S.fishing.coins ||= 0; S.fishing.inv ||= {}; S.fishing.bait ||= 'worm';

$('gameLink').href = LINKS.game;
// 分享出去的链接统一指向 fish/ 首页（手机打开会自动转到 m.html）
const HOME = location.origin + location.pathname.replace(/m\.html$/, '');

// ───── 示例鱼（NPC）─────
const NPC = [
  { name: '塘主', boss: true, skin: 'elder', color: '#1F6E43', scale: 1.9, hat: true, job: 'boss', persona: 'stingy', line: '今天每条鱼都要接一单。' },
  { name: '阿鲸', color: '#5b8db8', job: 'aircon', persona: 'hard' },
  { name: '波波', color: '#7fc49a', job: 'sofa', persona: 'stubborn' },
  { name: '墨墨', color: '#2d4b5c', job: 'mic', persona: 'lazy' },
  { name: '小卷', color: '#3f8f68', job: 'clap', persona: 'hard' },
  { name: '圆圆', color: '#d9c27a', job: 'spray', persona: 'stingy' },
  { name: '胖达', color: '#1F6E43', job: 'drop', persona: 'stubborn' },
  { name: '豆豆', color: '#7fc49a', job: 'laptop', persona: 'lazy' },
  { name: '虾米', color: '#d9c27a', job: 'clap', persona: 'shy', scale: 0.6, fry: true, hat: false, skin: 'q2' },
  { name: '泡泡', color: '#5b8db8', job: 'lamp', persona: 'drama', scale: 0.62, fry: true, hat: false, skin: 'q2' },
];
// 手机版：塘里少放几条示例鱼（塘主 + 三种模型各两条），每条都还能钓
const NPC_ON = MOBILE ? NPC.filter(n => ['塘主', '阿鲸', '波波', '墨墨', '胖达', '虾米', '泡泡'].includes(n.name)) : NPC;
for (const n of NPC_ON) pond.makeFish({ ...n, hat: n.hat ?? Math.random() < 0.6, scale: n.scale || 0.95 + Math.random() * 0.25, curious: Math.random() < 0.5 });
// ───── AI 猫娘访客（Q 版 3D 模型：能点、能喂；3D 模型载入后也能钓上来，钓到给鱼票、放回）─────
const AI_GUESTS = [
  { name: 'Claude', ai: 'claude', color: '#E8823A', job: 'laptop', persona: 'hard', sub: 'AI 访客 · 爱看书',
    lines: ['这本书讲的是鱼塘经济学，要听吗？', '我帮塘主把委托排好了～', '慢慢来，先把线放稳', '今天也认真打工了吗？', '书签夹在第 42 页'],
    eat: ['谢谢，我边吃边看书', '这粒饲料很有学问', '嗯…味道值得写进笔记'], grab: '书、书要掉了——！' },
  { name: 'GPT', ai: 'gpt', color: '#B9A7E8', job: 'mic', persona: 'shy', sub: 'AI 访客 · 小白龙',
    lines: ['你好呀，有什么可以帮你的吗？', '尾巴别拉，会害羞的', '我能猜到下一条上钩的是谁哦', '翅膀晒晒太阳～', '要不要听我讲个故事？'],
    eat: ['好吃！谢谢你～', '龙也爱吃饲料的', '再一粒就一粒…'], grab: '哇，比飞起来还高！' },
  { name: 'Gemini', ai: 'gem', color: '#8B6BE8', job: 'clap', persona: 'drama', sub: 'AI 访客 · 星星猫',
    lines: ['喵～一只眼看今天，一只眼看明天', '这里的星星掉进水里了！', '比个耶，拍照要拍好看点', '我两种颜色的眼睛都在看你', '尾巴蓬起来了，有大鱼！'],
    eat: ['喵！好吃', '还要还要～', '鱼塘的饲料是星星味'], grab: '喵呜！放、放我下来！' },
  { name: 'Grok', ai: 'grok', color: '#C0392B', job: 'drop', persona: 'stubborn', sub: 'AI 访客 · 大斧头',
    lines: ['哼，这塘里谁最会钓？我先来', '大斧头是装饰，别怕', '塘主的饲料我包了！', '敢戳我？胆子不小嘛', '今天想看点刺激的'],
    eat: ['还行，再来十粒', '哼，勉强好吃', '就这？……再给一粒'], grab: '喂！谁准你拎我的！' },
];
if (EN) for (const g of AI_GUESTS) { g.sub = t(g.sub); g.lines = tA(g.lines); g.eat = tA(g.eat); g.grab = t(g.grab); }
// v29：Claude / Gemini 有成年版模型，每次打开 30% 以「成年形态」来串门（?adult=1 必出、?adult=0 不出）；钓到成年形态 SSR 更容易出
const ADULT_Q = new URLSearchParams(location.search).get('adult');
for (const g of AI_GUESTS) { const ad = (g.ai === 'claude' || g.ai === 'gem') && ADULT_Q !== '0' && (ADULT_Q === '1' || Math.random() < 0.3);
  pond.makeFish({ ...g, adult: ad, sub: ad ? t('AI 访客 · 成年形态') : g.sub, hat: false, scale: 1, curious: true }); }

// ───── 名牌 ─────
const tagEls = new Map();
function tagFor(f) {
  let el = tagEls.get(f); if (el) return el;
  el = document.createElement('div'); el.className = 'ft' + (f.mine ? ' mine' : '') + (f.boss ? ' boss' : '');
  $('tags').appendChild(el); tagEls.set(f, el); renderTag(f); return el;
}
function renderTag(f, say) {
  const el = tagEls.get(f); if (!el) return;
  const sub = (f.ai ? f.sub : f.boss ? t('塘主 · 每日派单') : f.visitor ? t('朋友的鱼 · 等你喂') : f.egg ? t('孵化中 · 点蛋') : f.fry ? `${f.mine ? t('我的鱼苗') + ' · ' : ''}${t('{job}组见习', { job: JOB(f.job) })}` : `${t('{job}组', { job: JOB(f.job) })}${f.mine ? ' · ' + t('我的鱼') : ''}`) + (f.sleep ? ' · 💤' : '');
  el.innerHTML = `${NM(f)} <i>${sub}</i>${say ? `<span class="say">${say}</span>` : ''}`;
}
function sayTag(f, text, ms = 3500) { renderTag(f, text); clearTimeout(f._say); f._say = setTimeout(() => renderTag(f), ms); }
let hovered = null;
pond.hooks.frame = () => {
  const o = {};
  for (const f of pond.fishes) {
    const el = tagFor(f); pond.screenOf(f, o);
    el.style.transform = `translate(${o.x}px,${o.y - 10}px) translate(-50%,-100%)`;
    el.style.display = o.vis ? '' : 'none';
    el.classList.toggle('dim', !(f.mine || f.boss || f.visitor || f === hovered || f._say || f === held));
  }
};
const LINES = tA(['收工啦～', '饲料！', '今日又是打工的一天', '有人叫我？', '谢谢老板', '吃饱继续开工', '这粒最大']);
pond.hooks.onEat = f => {
  if (f.mine) { sayTag(f, [t('好食！'), t('饱了一点'), t('再来一粒？'), t('谢谢{o}', { o: owner() }), stageOf() === 'fry' ? t('吃饱快快长大') : t('这粒最大')][Math.random() * 5 | 0]); bump(f, 3, 0.3); }
  else if (f.ai) sayTag(f, pick1(f.eat), 2400);
  else if (f.visitor) { sayTag(f, t('谢谢你！我会转告主人')); visitFed++; if (visitFed === 3) toast(t('{name} 吃饱了。要不要也领一条？', { name: f.name })); }
  else if (f.boss) sayTag(f, t('吃我的饲料，明天多接一单。'));
  else if (Math.random() < 0.5) sayTag(f, LINES[Math.random() * LINES.length | 0], 2200);
};
$('count').textContent = pond.fishes.length;

// ───── 点击：喂食 / 点鱼 ─────
// 点水面喂食；点鱼：摸头 / 戳肚子 / 碰尾巴反应不同；按住鱼拖动 = 拎出水面，左右甩会晕；双击我的鱼 = 聊天
let downAt = null, downHit = null, held = null;
const pick1 = a => a[Math.random() * a.length | 0];
$('gl').addEventListener('pointermove', e => {
  pond.setMouse(e.clientX, e.clientY);
  if (fishing.on) return fishing.move(e.clientX, e.clientY);
  if (held) return pond.moveHold(held, e.clientX, e.clientY);
  if (downHit && downAt && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 8 && pond.hold(downHit.fish, e.clientX, e.clientY)) {
    held = downHit.fish; downHit = null; $('gl').classList.add('grab'); grabbed(held); return;
  }
  const z = pond.pickZone(e.clientX, e.clientY); hovered = z && z.fish;
  $('gl').style.cursor = z ? (z.zone === 'head' ? 'grab' : 'help') : 'pointer';
});
$('gl').addEventListener('pointerdown', e => { if (fishing.on) { fishing.down(e.clientX, e.clientY); $('gl').setPointerCapture(e.pointerId); return; } downAt = [e.clientX, e.clientY]; downHit = pond.pickZone(e.clientX, e.clientY); if (downHit) $('gl').setPointerCapture(e.pointerId); });
$('gl').addEventListener('pointerup', e => {
  if (fishing.on) return fishing.up();
  if (held) { pond.release(held); held = null; $('gl').classList.remove('grab'); downAt = downHit = null; return; }
  const hit = downHit; downHit = null;
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return;
  if (hit) return clickFish(hit.fish, hit.zone);
  const p = pond.surfaceAt(e.clientX, e.clientY); if (p) feedAt(p.x, p.z);
});
$('gl').addEventListener('pointercancel', () => fishing.up());
$('gl').addEventListener('dblclick', e => { if (fishing.on) return; const z = pond.pickZone(e.clientX, e.clientY); if (z && z.fish.mine && !z.fish.egg) openChat(); });

const TOUCH = {
  head: { act: ['heart_pose', 'laugh_01'], say: ['摸头好舒服～', '再摸一下嘛', '头发不要弄乱啦（其实很开心）', '嘿嘿'], m: 4, a: 0.6, fx: '♥' },
  body: { act: [], say: ['别戳肚子！', '痒痒痒——', '我会害羞的', '肚子是用来装饲料的'], m: 1, a: 0.1, fx: '♪', nudge: 'poke' },
  tail: { act: ['look_around'], say: ['尾巴不可以碰！', '哼，甩你一脸水', '尾巴是鱼的尊严', '谁？谁碰我尾巴？'], m: -2, a: 0, fx: '💢', nudge: 'tail' },
};
const BOSS_TOUCH = { head: '摸塘主的头？扣你三粒饲料。', body: '戳我？我记账了。', tail: '再碰尾巴就让你去通渠。' };
if (EN) { for (const k in TOUCH) TOUCH[k].say = tA(TOUCH[k].say); for (const k in BOSS_TOUCH) BOSS_TOUCH[k] = t(BOSS_TOUCH[k]); }
function clickFish(f, zone = 'body') {
  // 连点太多会烦
  const now = Date.now(); f._taps = (f._taps || []).filter(t => now - t < 6000); f._taps.push(now);
  if (f.egg) return tapEgg(f);
  if (f.sleep) return wake(f);
  if (f._taps.length > 6) { f._taps = []; pond.nudge(f, 'poke'); sayTag(f, t(pick1(['你够了！', '我要报警了', '让我静静'])), 2500); if (f.mine) bump(f, -3, -0.3); return; }
  const T = TOUCH[zone], PT = PTOUCH[f.persona];
  const say1 = () => PT && Math.random() < 0.5 ? t(pick1(PT[zone])) : pick1(T.say);
  if (f.mine) logEv(zone);
  if (T.act.length) pond.act(f, pick1(T.act), 3);
  if (T.nudge) pond.nudge(f, T.nudge);
  if (f.boss) return sayTag(f, BOSS_TOUCH[zone]);
  if (f.ai) { sayTag(f, pick1(f.lines), 2800); fx(f, T.fx, T.m < 0); return; }
  if (f.mine) {
    const S2 = stats(); let line = say1(), dm = zone === 'tail' ? T.m * (TRAITS[f.persona]?.temper ?? 1) : T.m;
    if (zone === 'head') gainXp('pat', 1);
    if (zone === 'tail' && S2.aff >= 60) { line = t('只有{o}可以碰哦', { o: owner() }); dm = 2; }
    if (zone === 'head' && S2.aff >= 70 && Math.random() < 0.5) line = t('最喜欢{o}摸头了', { o: owner() });
    sayTag(f, line, 2600); bump(f, dm, T.a, T.fx); return;
  }
  sayTag(f, zone === 'head' && !f.visitor && Math.random() < 0.4 ? t('我在{job}组{x}，{p}。', { job: JOB(f.job), x: f.fry ? t('见习') : '', p: PER(f.persona) }) : say1(), 2600);
  fx(f, T.fx, T.m < 0);
}
function grabbed(f) {
  const PT = PTOUCH[f.persona];
  sayTag(f, f.ai ? f.grab : f.boss ? t('放我下来！我是塘主！') : PT && Math.random() < 0.5 ? t(PT.grab) : t(pick1(['哇——飞起来了', '放我下来！', '好高好高', '你要带我去哪？'])), 2500);
}
pond.hooks.onDizzy = f => { const PT = PTOUCH[f.persona]; sayTag(f, f.boss ? t('……扣、扣你工钱……') : PT && Math.random() < 0.5 ? t(PT.dizzy) : t(pick1(['世界在转……', '晕晕晕', '星星……好多星星'])), 3500); if (f.mine) { logEv('dizzy'); bump(f, -8, -1.2, '@_@'); } else fx(f, '@_@', true); };
pond.hooks.onSplash = f => { if (f.dizzy > 0) return; sayTag(f, f.boss ? t('水溅到我的账本了！') : t(pick1(['噗通！', '好凉！', '再来一次！', '水花满分'])), 2200); if (f.mine) { logEv('splash'); gainXp('play', 1); bump(f, 2, 0.1, '💦'); } };
pond.hooks.onScare = f => { if (f.sleep) wake(f, t('谁扔东西吵醒我……')); else if (f.mine) bump(f, -1, 0); };
function wake(f, line) {
  f.sleep = false; f.wokeUntil = Date.now() + 45000; renderTag(f); pond.act(f, 'look_around', 3);
  const late = isLate();
  sayTag(f, line || (f.mine ? (stats().aff >= 50 ? t('是{o}啊……那陪你一下', { o: owner() }) : t('揉眼……几点了？')) : f.boss ? t('半夜吵塘主，明天加你班。') : t(pick1(['揉眼……几点了？', '唔……还没天亮', '我在做梦吃饲料……']))), 3200);
  if (f.mine) { if (late) logEv('woke'); bump(f, late ? -3 : 0, 0); }
}
function feedAt(x, z) {
  pond.drop(x, z);
  const d = today(); S.feeds[d] = (S.feeds[d] || 0) + 1; S.lastFed = Date.now(); store.save(S);
  $('fedToday').textContent = S.feeds[d]; if (S.fish) gainXp('feed', 2); updateDock();
}
$('fedToday').textContent = S.feeds[today()] || 0;

// ───── 我的鱼 ─────
let mine = null;
function spawnMine(greet = true) {
  if (!S.fish) return;
  S.grow ||= { xp: 100, stage: 'adult', ms: {} };   // 老用户：直接算长成了
  const stg = STAGES.find(s => s.key === stageOf());
  mine = pond.makeFish({ ...S.fish, skin: skinOf(stageOf()), mine: true, hat: stageOf() !== 'fry', scale: stg.scale, curious: true, fry: stageOf() === 'fry' });
  if (stageOf() === 'egg') pond.setEgg(mine, true);
  pond.setFocus(mine); $('count').textContent = pond.fishes.length;
  show('dock'); schedule(); updateDock();
  const g = greet && visitGreeting(); if (g) setTimeout(() => { if (mine.egg) return sayTag(mine, t('（蛋里传来咚咚声）'), 4000); if (mine.sleep) wake(mine, g); else { sayTag(mine, g, 5000); pond.act(mine, 'greet_01', 3); } }, 1500);
}
function hungerOf() {
  if (!S.lastFed) return 0.35;
  const h = (Date.now() - S.lastFed) / 36e5; return Math.max(0, 1 - h / 72);   // 72 小时饿瘪
}
function updateDock() {
  if (!S.fish) return;
  const f = S.fish, days = Math.floor((Date.now() - f.born) / 864e5) + 1;
  $('myName').textContent = f.name;
  const stg = STAGES.find(x => x.key === stageOf());
  $('myMeta').textContent = t('{stage} · {persona} · {job}组 · 领养第 {days} 天 · 你来看了 {v} 天', { stage: t(stg.label), persona: PER(f.persona), job: JOB(f.job), days, v: S.visit?.days || 1 });
  const h = hungerOf(); $('hunger').style.width = Math.round(h * 100) + '%';
  $('hunger').style.background = h < 0.25 ? '#d9534f' : h < 0.5 ? '#e0a23c' : '#1F6E43';
  $('hungerTxt').textContent = t(h < 0.05 ? '饿瘪了' : h < 0.25 ? '好饿' : h < 0.6 ? '还行' : '饱饱');
  const st = stats(), en = energy();
  const setBar = (id, v, txt, col) => { $(id).style.width = Math.round(v) + '%'; $(id).style.background = col; $(id + 'Txt').textContent = t(txt); };
  setBar('sMood', st.mood, st.mood > 75 ? '超开心' : st.mood > 55 ? '不错' : st.mood > 35 ? '一般' : '低落', st.mood > 35 ? '#e2557a' : '#8a7f95');
  setBar('sEnergy', en, mine?.sleep ? '睡觉中' : en > 60 ? '精神' : en > 30 ? '有点累' : '好困', '#e0a23c');
  setBar('sAff', st.aff, st.aff >= 80 ? '最亲' : st.aff >= 60 ? '亲近' : st.aff >= 35 ? '熟络' : '陌生', '#5b8db8');
  const G = S.grow || { xp: 100, stage: 'adult' }, nx = STAGES.find(x => x.xp > G.xp && x.key !== 'fry' && x.key !== 'egg');
  if (G.stage === 'egg') setBar('sGrow', (G.taps || 0) / 5 * 100, t('点蛋 {n}/5', { n: G.taps || 0 }), '#7fc49a');
  else if (nx) { const pv = G.stage === 'fry' ? 0 : 30; setBar('sGrow', (G.xp - pv) / (nx.xp - pv) * 100, `${G.xp}/${nx.xp} → ${t(nx.label)}`, '#7fc49a'); }
  else setBar('sGrow', 100, '已长成', '#7fc49a');
  $('thought').textContent = '💭 ' + thought(st, en, h);
  saveBook();
  $('owner').textContent = t('它叫你：{o} ✎', { o: owner() });
}

// ───── 心情 / 精力 / 好感（参考 DSH dsh_soul：数值跟着互动和时间走）─────
const QH = new URLSearchParams(location.search).get('hour');
function hourNow() { if (QH !== null) return +QH; const [h, m] = new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Hong_Kong', hour12: false }).split(':').map(Number); return h + m / 60; }
// 几点睡、几点起看性格：摸鱼 22 点就睡、卷王熬到半夜
const sleepWin = p => (TRAITS[p] || TRAITS.stingy).sleep;
const isLate = (h = hourNow(), p = S.fish?.persona) => { const [a, b] = sleepWin(p); return a > 12 ? (h >= a || h < b) : (h >= a && h < b); };
function energy(h = hourNow()) {   // 起床后 1.5 小时最精神，越晚越累，睡觉时见底
  const b = sleepWin(S.fish?.persona)[1];
  if (isLate(h)) return 6; if (h < b + 1.5) return 30 + (h - b) / 1.5 * 70; return Math.max(10, 100 - (h - b - 1.5) / 15 * 88);
}
const owner = () => S.owner || t('主人');
function stats() {
  const st = S.st ||= { mood: 60, aff: 20, t: Date.now() };
  const hrs = (Date.now() - st.t) / 36e5; st.mood = 55 + (st.mood - 55) * Math.exp(-hrs / 6); st.t = Date.now();   // 心情慢慢回到平常
  if (hungerOf() < 0.25) st.mood = Math.min(st.mood, 40);
  return st;
}
function bump(f, dm, da, mark) {
  if (!S.fish) return; const st = stats();
  st.mood = Math.max(0, Math.min(100, st.mood + dm)); st.aff = Math.max(0, Math.min(100, st.aff + da)); store.save(S); updateDock();
  if (f && mark !== undefined) fx(f, mark, dm < 0);
}
function fx(f, text, down) {
  if (!text) return; const o = pond.screenOf(f, {}); if (!o.vis) return;
  const el = document.createElement('div'); el.className = 'fx' + (down ? ' down' : ''); el.textContent = text;
  el.style.left = o.x + 'px'; el.style.top = (o.y - 30) + 'px'; document.body.appendChild(el); setTimeout(() => el.remove(), 1400);
}
function thought(st, en, h) {
  const o = { o: owner() };
  if (mine?.egg) return t(pick1(['咚咚……外面是谁？', '蛋里好挤，想出去看看', '听到{o}的声音了']), o);
  if (mine?.sleep) return t(pick1(['Zzz……梦到饲料下雨了', 'Zzz……明天要接三单……', 'Zzz……{o}……']), o);
  if (mine?.dizzy > 0) return t('世界还在转……谁把我甩成这样的');
  if (h < 0.25) return t('肚子咕咕叫，{o}在哪？', o);
  if (en < 25) return t('好困，想去荷叶下面躺一下');
  if (st.mood < 35) return t('今日有点不开心，要摸摸头才会好');
  if (st.aff >= 70 && st.mood > 65) return t('今日{o}有来看我，开心到想跳舞', o);
  if (st.mood > 75) return t('心情超好，等下给大家表演一个');
  if (EN) return t('今天也在塘里认真打工');   // 日记是中文，英文模式不拿日记末句
  const d = todayDiary().text.split('\n'); return d[d.length - 1];
}
$('owner').onclick = () => { const v = prompt(t('它怎么叫你？（最多 6 个字）'), owner()); if (v === null) return; S.owner = v.trim().replace(/[<>&"]/g, '').slice(0, EN ? 12 : 6) || ''; store.save(S); updateDock(); };

// ───── 回头客：记得你来过几天、隔了多久 ─────
function visitGreeting() {
  const v = S.visit ||= { last: null, days: 0, streak: 0 }, d = today(), y = today(new Date(Date.now() - 864e5));
  let line = null;
  if (v.last !== d) {
    const gap = v.last ? Math.round((new Date(d) - new Date(v.last)) / 864e5) : 0;
    v.days++; v.streak = v.last === y ? v.streak + 1 : 1;
    if (gap >= 2) { const st = stats(); st.aff = Math.max(0, st.aff - 2 * (gap - 1)); line = t('{o}，你 {gap} 天没来了……我以为你不要我了', { o: owner(), gap }); }
    else if (v.streak >= 2) line = t('连续 {n} 天来看我，{o}最好了！', { n: v.streak, o: owner() });
    else if (v.last) line = t('{o}来啦！今日第一个见到你', { o: owner() });
    v.best = Math.max(v.best || 0, v.streak);
    if (v.last) { bump(null, 6, 0.8); gainXp('visit', 8); }
    v.last = d;
  } else if (S.seen && Date.now() - S.seen > 30 * 60e3) line = t('又见面啦，{o}', { o: owner() });
  S.seen = Date.now(); store.save(S);
  const like = (S.mem || []).filter(x => x.k === 'like');
  if (line && like.length && Math.random() < 0.4) line += t('。上次你说喜欢{v}，还喜欢吗？', { v: like[like.length - 1].v });
  if (line && isLate()) line = t('这么晚还来？我刚睡着……不过见到你还是开心');
  return line;
}
setInterval(() => { if (S.fish && !document.hidden) { S.seen = Date.now(); store.save(S); } }, 60000);
setInterval(updateDock, 60000);

function show(which) {
  for (const id of ['hero', 'adopt', 'dock', 'visit']) $(id).classList.toggle('hidden', id !== which);
}

// ───── 领养表单 ─────
const form = { persona: PERSONAS[0].key, job: JOBS[0].key, color: COLORS[0] };
function chips(el, items, keyName, render) {
  el.innerHTML = '';
  for (const it of items) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'chip';
    const val = typeof it === 'string' ? it : it.key; render(b, it);
    if (val === form[keyName]) b.classList.add('on');
    b.onclick = () => { form[keyName] = val; [...el.children].forEach(c => c.classList.remove('on')); b.classList.add('on'); };
    el.appendChild(b);
  }
}
chips($('fPersona'), PERSONAS, 'persona', (b, p) => b.innerHTML = `${t(p.label)}<small>${t(p.desc)}</small>`);
chips($('fJob'), JOBS, 'job', (b, j) => b.innerHTML = `${t(j.label)}${j.side ? `<small>${t('副业')}</small>` : ''}`);
chips($('fColor'), COLORS, 'color', (b, c) => { b.style.background = c; b.setAttribute('aria-label', c); });

$('goAdopt').onclick = $('visitAdopt').onclick = () => { show('adopt'); setTimeout(() => $('fName').focus(), 50); };
$('cancelAdopt').onclick = () => show(visitor ? 'visit' : 'hero');
$('doAdopt').onclick = () => {
  const name = $('fName').value.trim().replace(/[<>&"]/g, '') || tA(['阿肥', '肥仔', '鼓鼓', '团团'])[Math.random() * 4 | 0];
  const own = $('fOwner').value.trim().replace(/[<>&"]/g, '').slice(0, EN ? 12 : 6);
  S = { fish: { name, persona: form.persona, job: form.job, color: form.color, born: Date.now() }, feeds: S.feeds || {}, chat: [], lastFed: S.lastFed,
    owner: own, st: { mood: 70, aff: 20, t: Date.now() }, visit: { last: today(), days: 1, streak: 1, best: 1 }, seen: Date.now(),
    grow: { xp: 0, stage: 'egg', taps: 0, ms: { egg: today() } }, log: {}, book: {}, fishing: S.fishing };
  store.save(S); spawnMine(false);
  setTimeout(() => sayTag(mine, t('（一颗蛋沉到了塘底）'), 4000), 900);
  toast(t('{name}还是一颗蛋，点它 5 下孵出来。', { name }));
};
$('release').onclick = () => {
  if (!confirm(t('真的放生 {name}？日记和聊天记录会一起清掉。', { name: S.fish.name }))) return;
  pond.removeFish(mine); tagEls.get(mine)?.remove(); mine = null; pond.setFocus(null);
  S = { feeds: {}, chat: [], fishing: S.fishing, reg: S.reg }; store.save(S); show('hero'); $('count').textContent = pond.fishes.length;
};

// 我的鱼动作
document.querySelectorAll('.act').forEach(b => b.onclick = () => {
  const a = b.dataset.a;
  if (a === 'feed' && mine) { const p = mine.root.position; feedAt(p.x + (Math.random() - .5) * 2, p.z + 1.5); }
  if (a === 'chat') openChat();
  if (a === 'diary') openDiary();
  if (a === 'week') openWeek();
});

// ───── 聊天 ─────
function openChat() {
  if (!S.fish) return; if (stageOf() === 'egg') return toast(t('还在蛋里，孵出来才能聊天'));
  $('chat').classList.remove('hidden'); $('chatName').textContent = S.fish.name;
  if (!S.chat.length) S.chat.push({ who: 'fish', text: t('我是{name}，在{job}组打工。想问什么？', { name: S.fish.name, job: JOB(S.fish.job) }) });
  drawChat(); updateChatMode(); $('chatIn').focus();
}
function updateChatMode() {
  const n = (S.mem || []).length;
  $('chatMode').textContent = t(FISH_API ? 'DeepSeek 驱动 · AI 生成内容' : '离线脑子 · 不联网') + (n ? t(' · 记得你 {n} 件事', { n }) : '');
}
function drawChat() {
  $('msgs').innerHTML = ''; for (const m of S.chat.slice(-40)) addMsg(m.who, m.text);
}
function addMsg(who, text) {
  const d = document.createElement('div'); d.className = 'm ' + who; d.textContent = text; $('msgs').appendChild(d);
  $('msgs').scrollTop = 1e9; return d;
}
$('chatForm').onsubmit = async e => {
  e.preventDefault(); const msg = $('chatIn').value.trim(); if (!msg) return; $('chatIn').value = '';
  S.chat.push({ who: 'me', text: msg }); addMsg('me', msg);
  const typing = addMsg('fish typing', '……');
  const fact = learnFact(msg); if (fact) { S.mem = addFact(S.mem, fact); logEv('learn'); }
  // 每台设备每天最多 30 句走 DeepSeek，超了换离线脑子（省钱）
  const d0 = today(); if (S.aiDay?.d !== d0) S.aiDay = { d: d0, n: 0 };
  const useAI = FISH_API && S.aiDay.n < 30, st = stats();
  const ctx = { stage: stageOf(), mood: st.mood, aff: st.aff, energy: energy(), owner: S.owner || '', days: Math.floor((Date.now() - S.fish.born) / 864e5) + 1,
    mem: S.mem || [], diary: todayDiary().text, time: new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Hong_Kong', hour: '2-digit', minute: '2-digit' }) };
  const hist = S.chat.slice(0, -1).map(m => ({ role: m.who === 'me' ? 'user' : 'assistant', content: m.text }));
  const [r] = await Promise.all([useAI ? reply(S.fish, hist, msg, ctx) : Promise.resolve({ text: EN ? enReply(ctx) : localReply(S.fish, msg, ctx), ai: false }), new Promise(r => setTimeout(r, 500))]);
  if (r.ai) S.aiDay.n++;
  if (r.limited || (FISH_API && !useAI && S.aiDay.n >= 30 && !S.aiDay.told)) { S.aiDay.told = true; toast(t('今天聊太多啦，它换成离线脑子陪你')); }
  const ans = r.text;
  typing.remove(); S.chat.push({ who: 'fish', text: ans }); S.chat = S.chat.slice(-60); store.save(S); addMsg('fish', ans);
  const a = chatAct(msg); if (mine && a && !mine.sleep) pond.act(mine, a, 4);
  mine && sayTag(mine, ans.length > 26 ? ans.slice(0, 26) + '…' : ans); bump(mine, fact ? 2 : 1, fact ? 1 : 0.5); logEv('chat'); gainXp('chat', 1);
  updateChatMode();
};
// 英文模式的离线回复（中文离线脑子按关键词回中文，英文模式用这一小池）
const EN_REPLY = [
  'Blub! Today\'s gig was tiring, but I got paid in pellets.', 'I cleaned three aircons today. Feed me as a reward?', 'I\'m saving tickets for a bigger lily pad.',
  'Tell me more! My brain is small but my heart is big.', 'Hehe, I like chatting with you, {o}.', 'If your home needs fixing, post a job on the Wanhelp app — handymen quote, you pick.',
  'My diary is still in Chinese. I\'m learning English, one bubble at a time!', 'Shh… the Pond Keeper is watching. Act busy!'];
function enReply(ctx) {
  if (ctx.stage === 'fry') return pick1(['I\'m still little… can you say that simpler?', 'Blub? (tilts head)']);
  if (ctx.energy < 25) return 'Yawn… so sleepy. Talk tomorrow, ' + owner() + '?';
  if (ctx.mood < 35) return 'Feeling a bit down today… a head pat would help.';
  return pick1(EN_REPLY).replace('{o}', owner());
}
document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => $(b.dataset.close).classList.add('hidden'));
$('modal').onclick = e => { if (e.target === $('modal') && !$('modal').dataset.lock) $('modal').classList.add('hidden'); };

// ───── 日记 / 周报 / 分享卡 ─────
function modal(html) { delete $('modal').dataset.lock; $('modalBody').parentElement.classList.remove('wide'); $('modalBody').innerHTML = html; $('modal').classList.remove('hidden'); }
function openDiary() {
  const d = todayDiary(); saveBook();
  const past = Object.keys(S.book || {}).filter(k => k < d.date).sort().reverse().slice(0, 14);
  modal(`<div class="dt mono">${t('{date} · {name}的{title}', { date: d.date, name: S.fish.name, title: t(d.title) })}</div><h2>${t('今日收工')}</h2><div class="body">${esc(d.text)}</div>${EN ? `<p class="mono book-h">${t('（日记由离线脑子用中文写成）')}</p>` : ''}
    <div class="row"><button class="cta" id="mkDiary">${t('生成分享卡')}<span>↓</span></button></div>
    ${past.length ? `<h3 class="mono book-h">${t('日记本 · 以前的 {n} 篇', { n: past.length })}</h3><div class="book">${past.map(k => `<details><summary class="mono">${k}</summary><div class="body">${esc(S.book[k])}</div></details>`).join('')}</div>` : `<p class="mono book-h">${t('日记本：每天来看它，这里会一天天攒起来。')}</p>`}`);
  $('mkDiary').onclick = () => shareCard(t('打工日记'), d.date, d.text);
}
function todayDiary() { return diary(S.fish, S.feeds[today()] || 0, new Date(), (S.log || {})[today()] || {}, stageOf(), S.owner || '你'); }
function saveBook() {
  if (!S.fish) return; const B = S.book ||= {}; B[today()] = todayDiary().text; store.save(S);
  for (const k of Object.keys(B).sort().slice(0, -30)) delete B[k];
}
function openWeek() {
  const w = weekly(S.fish, S.feeds);
  const tag = t(w.tag), text = t('本周出勤 {s} 班，被你喂了 {t} 次（{d} 天有来看我）。\n本周人格：{tag}。\n下周继续去{job}组打工。', { s: w.shifts, t: w.total, d: w.days, tag, job: JOB(S.fish.job) });
  modal(`<div class="dt mono">${t('近 7 天 · {name}', { name: S.fish.name })}</div><h2>${t('本周打工报告')}</h2>
    <div class="stats"><div><b>${w.shifts}</b><span class="mono">${t('出勤班次')}</span></div><div><b>${w.total}</b><span class="mono">${t('被喂次数')}</span></div><div><b>${tag}</b><span class="mono">${t('本周人格')}</span></div></div>
    <div class="body">${esc(text)}</div><div class="row"><button class="cta" id="mkWeek">${t('生成分享卡')}<span>↓</span></button></div>`);
  $('mkWeek').onclick = () => shareCard(t('本周打工报告'), today(), text);
}
const esc = s => s.replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]));

const QIMG = new Image(); QIMG.src = './assets/dafeiyu-go.webp';
function shareCard(title, date, text) {
  const W = 1080, mc = document.createElement('canvas').getContext('2d'); mc.font = '34px -apple-system,"PingFang HK",sans-serif';
  const nLines = text.split('\n').reduce((n, p) => n + wrap(mc, p, W - 240).length, 0);
  const H = Math.max(1440, 1100 + nLines * 54 + 260), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const stg = STAGES.find(x => x.key === stageOf()), st = stats(), days = Math.floor((Date.now() - S.fish.born) / 864e5) + 1;
  g.fillStyle = '#eef3ee'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#fff'; round(g, 60, 60, W - 120, H - 120, 18); g.fill();
  g.fillStyle = '#C9F55A'; g.fillRect(60, 60, W - 120, 12);
  g.fillStyle = '#17201A'; g.font = '800 54px -apple-system,"PingFang HK",sans-serif'; g.fillText(t('Wanhelp 鱼塘'), 110, 170);
  g.font = '28px Menlo,monospace'; g.globalAlpha = .6; g.fillText(`${date} · ${title}`, 110, 220); g.globalAlpha = 1;
  if (mine) { const snap = pond.snapshot(mine, 560); g.save(); round(g, 260, 260, 560, 560, 280); g.clip(); g.drawImage(snap, 260, 260); g.restore();
    g.strokeStyle = '#C9F55A'; g.lineWidth = 10; round(g, 260, 260, 560, 560, 280); g.stroke(); }
  g.fillStyle = '#17201A'; g.font = '800 64px -apple-system,"PingFang HK",sans-serif'; g.textAlign = 'center';
  g.fillText(S.fish.name, W / 2, 910);
  g.font = '30px Menlo,monospace'; g.globalAlpha = .65; g.fillText(`${t(stg.label)} · ${PER(S.fish.persona)} · ${t('{job}组', { job: JOB(S.fish.job) })}`, W / 2, 960);
  g.fillText(t('领养第 {days} 天 · 心情 {m} · 好感 {a}', { days, m: Math.round(st.mood), a: Math.round(st.aff) }), W / 2, 1004); g.globalAlpha = 1;
  g.textAlign = 'left'; g.font = '34px -apple-system,"PingFang HK",sans-serif'; let y = 1090;
  for (const para of text.split('\n')) for (const line of wrap(g, para, W - 240)) { g.fillText(line, 120, y); y += 54; }
  if (QIMG.complete && QIMG.naturalWidth) g.drawImage(QIMG, 736, 566, 198, 266);
  g.fillStyle = '#C9F55A'; round(g, 110, H - 200, W - 220, 90, 45); g.fill();
  g.fillStyle = '#17201A'; g.font = '700 32px -apple-system,"PingFang HK",sans-serif'; g.textAlign = 'center';
  g.fillText(t('领一条会打工的大肥鱼 → Wanhelp 鱼塘'), W / 2, H - 143);
  const url = c.toDataURL('image/png');
  modal(`<div class="dt mono">${t('长按或点下载保存，发小红书 / IG / 朋友圈')}</div><h2>${esc(t('{title}分享卡', { title }))}</h2><img src="${url}" alt="${t('分享卡')}">
    <div class="row"><a class="cta" href="${url}" download="${esc(S.fish.name)}-${date}.png">${t('下载图片')}<span>↓</span></a><button class="ghost mono" id="cpLink">${t('复制鱼塘链接')}</button></div>`);
  $('cpLink').onclick = () => copy(HOME, t('链接已复制'));
}
// 晒鱼卡：钓到的东西做成一张竖图
function catchShare(c) {
  const W = 1080, H = 1440, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  const sp = c.npc ? null : c.sp, date = today(), F = S.fishing;
  const name = c.npc ? (c.npc.boss ? t('塘主') : NM(c.npc)) : sp.name;
  g.fillStyle = '#eef3ee'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; round(g, 60, 60, W - 120, H - 120, 18); g.fill();
  g.fillStyle = sp?.rar >= 4 || c.npc?.boss ? '#f2c14e' : '#C9F55A'; g.fillRect(60, 60, W - 120, 12);
  g.fillStyle = '#17201A'; g.font = '800 54px -apple-system,"PingFang HK",sans-serif'; g.fillText(t('Wanhelp 鱼塘 · 钓鱼'), 110, 170);
  g.font = '28px Menlo,monospace'; g.globalAlpha = .6; g.fillText(`${date} · ${owner() ? t('{o} 钓到了', { o: owner() }) : t('今日渔获')}`, 110, 220); g.globalAlpha = 1;
  const grd = g.createRadialGradient(W / 2, 560, 40, W / 2, 560, 420); grd.addColorStop(0, sp?.rar >= 4 ? 'rgba(242,193,78,.45)' : 'rgba(201,245,90,.4)'); grd.addColorStop(1, 'rgba(201,245,90,0)');
  g.fillStyle = grd; g.fillRect(100, 260, W - 200, 600);
  const finishCard = () => {
    g.textAlign = 'center'; g.fillStyle = '#17201A'; g.font = '800 76px -apple-system,"PingFang HK",sans-serif'; g.fillText(name, W / 2, 940);
    g.font = '700 40px Menlo,monospace'; g.fillStyle = '#1F6E43';
    const sub = c.npc ? t('（已放回塘里）') : sp.junk ? t('杂物') : `${c.cm} cm  ${'★'.repeat(sp.rar)}${'☆'.repeat(4 - sp.rar)}`; g.fillText(sub, W / 2, 1000);
    const badges = []; if (c.perfect) badges.push(t('完美收线')); if (!c.npc && !sp.junk && F.dex[sp.key]?.n === 1) badges.push(t('图鉴新收录')); if (c.npc?.boss) badges.push(t('钓到塘主'));
    if (badges.length) { g.font = '700 28px -apple-system,"PingFang HK",sans-serif'; const bw = badges.map(b => g.measureText(b).width + 44); let x = W / 2 - (bw.reduce((a, b) => a + b, 0) + (bw.length - 1) * 16) / 2;
      badges.forEach((b, i) => { g.fillStyle = '#1F6E43'; round(g, x, 1030, bw[i], 50, 8); g.fill(); g.fillStyle = '#C9F55A'; g.fillText(b, x + bw[i] / 2, 1065); x += bw[i] + 16; }); }
    g.textAlign = 'left'; g.fillStyle = '#17201A'; g.font = '34px -apple-system,"PingFang HK",sans-serif'; g.globalAlpha = .75;
    const desc = c.npc ? (c.npc.boss ? t('塘主本鱼。传说钓到塘主会被扣一个月饲料。') : t('{name}正在上班，被我钓上来了。放回去了，别告诉它老板。', { name })) : sp.desc;
    let y = 1150; for (const line of wrap(g, desc, W - 240)) { g.fillText(line, 120, y); y += 52; } g.globalAlpha = 1;
    g.font = '26px Menlo,monospace'; g.globalAlpha = .55; g.fillText(t('钓手 Lv.{lv} · 鱼篓 {n} 次 · 图鉴 {a}/{b}', { lv: anglerLv(), n: F.total, a: FISH_ALL.filter(x => !x.junk && F.dex[x.key]).length, b: FISH_ALL.filter(x => !x.junk).length }), 120, y + 6); g.globalAlpha = 1;
    g.fillStyle = '#C9F55A'; round(g, 110, H - 200, W - 220, 90, 45); g.fill();
    g.fillStyle = '#17201A'; g.font = '700 32px -apple-system,"PingFang HK",sans-serif'; g.textAlign = 'center'; g.fillText(t('来 Wanhelp 鱼塘钓一竿 → 也能领一条会打工的大肥鱼'), W / 2, H - 143);
    const url = cv.toDataURL('image/png');
    modal(`<div class="dt mono">${t('长按或点下载保存，发小红书 / IG / 朋友圈')}</div><h2>${t('晒鱼卡')}</h2><img src="${url}" alt="${t('晒鱼卡')}">
      <div class="row"><a class="cta" href="${url}" download="wanhelp-${EN ? 'catch' : '钓鱼'}-${esc(name)}-${date}.png">${t('下载图片')}<span>↓</span></a><button class="ghost mono" id="cpLink">${t('复制鱼塘链接')}</button></div>`);
    $('cpLink').onclick = () => copy(HOME, t('链接已复制'));
  };
  if (c.npc) { const snap = pond.portrait(c.npc, 560) || pond.snapshot(c.npc, 560); g.save(); round(g, 260, 280, 560, 560, 280); g.clip(); g.drawImage(snap, 260, 280); g.restore(); finishCard(); }
  else { const img = new Image(); img.onload = () => { g.drawImage(img, 120, 280, W - 240, (W - 240) / 1.6); finishCard(); }; img.onerror = finishCard; img.src = fishThumb(sp.key, 840, 525); }
}
function round(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function wrap(g, s, max) { const out = []; let line = ''; for (const ch of (EN ? s.split(/(?<= )/) : s)) { if (g.measureText(line + ch).width > max) { out.push(line); line = ch; } else line += ch; } out.push(line); return out; }

// ───── 成长：鱼蛋 → 鱼苗 → 小肥鱼 → 大肥鱼（喂食、摸头、聊天、每天来看都长经验，每天有上限）─────
function stageOf() { return S.grow?.stage || 'adult'; }
const XP_CAP = { feed: 20, pat: 8, chat: 5, visit: 8, play: 6 };
function gainXp(kind, n) {
  const G = S.grow; if (!S.fish || !G || G.stage === 'egg' || G.stage === 'adult') return;
  const d = today(); if (G.capDay !== d) { G.capDay = d; G.cap = {}; }
  const add = Math.min(n, (XP_CAP[kind] ?? 99) - (G.cap[kind] || 0)); if (add <= 0) return;
  G.cap[kind] = (G.cap[kind] || 0) + add; G.xp += add;
  const next = [...STAGES].reverse().find(x => x.xp > 0 && G.xp >= x.xp);
  if (next && STAGES.indexOf(next) > STAGES.findIndex(x => x.key === G.stage)) setStage(next.key);
  store.save(S);
}
// v29：鱼苗、小肥鱼用新 Q 版模型（q2），长成大肥鱼换回打勾版
function skinOf(st) { return st === 'adult' ? undefined : 'q2'; }
const GROW_LINE = { fry: n => t('我出生啦！你就是{n}吗？', { n }), teen: () => t('我长大了一圈！现在是小肥鱼了'), adult: () => t('我长成大肥鱼了！明天开始独立接单') };
function setStage(k) {
  const G = S.grow; G.stage = k; (G.ms ||= {})[k] = today(); logEv('grow', k); store.save(S);
  if (!mine) return;
  const stg = STAGES.find(x => x.key === k);
  if (k === 'fry') pond.setEgg(mine, false);
  pond.grow(mine, stg.scale); mine.fry = k === 'fry'; pond.setSkin(mine, { skin: skinOf(k) }); renderTag(mine);
  setTimeout(() => { pond.act(mine, k === 'fry' ? 'greet_01' : 'cheer', 4); sayTag(mine, GROW_LINE[k](owner()), 5000); fx(mine, k === 'fry' ? '🐣' : '⬆'); }, 400);
  bump(null, 10, 3); toast(k === 'fry' ? t('{name}孵出来了！喂它、摸头、聊天，它会慢慢长大。', { name: S.fish.name }) : t('{name}长成{stage}了！', { name: S.fish.name, stage: t(stg.label) }));
  updateDock();
}
function tapEgg(f) {
  const G = S.grow; if (!f.mine || !G || G.stage !== 'egg') return;
  G.taps = (G.taps || 0) + 1; pond.shakeEgg(f); store.save(S);
  if (G.taps >= 5) { G.xp = 0; setStage('fry'); return; }
  sayTag(f, t(['咚咚', '（蛋晃了一下）', '咔……', '蛋壳裂了一条缝！'][G.taps - 1] || '咔'), 1800); fx(f, '·'.repeat(G.taps)); updateDock();
}
// 今天发生过的事，写进日记
function logEv(k, v) {
  if (!S.fish) return; const L = (S.log ||= {})[today()] ||= {};
  if (k === 'grow') (L.grow ||= []).push(v); else L[k] = (L[k] || 0) + 1;
  for (const d of Object.keys(S.log).sort().slice(0, -30)) delete S.log[d];
  store.save(S);
}
// 成长档案：参考养成游戏的「档案页」——头像＋阶段进化线、亲密度等级和解锁、性格雷达、出勤日历、徽章墙、它记得的事、回忆时间线
const BOND = [[0, '陌生', '它还在偷偷观察你'], [20, '认识', '记住了你的称呼'], [35, '熟络', '见到你会主动打招呼'], [60, '亲近', '尾巴只给你一个人碰'], [80, '最亲', '把你当成家人']];
const BADGES = [
  ['feed1', '🍙', '第一口饲料', d => d.feeds >= 1], ['feed50', '🍱', '喂了 50 次', d => d.feeds >= 50],
  ['pat10', '🤚', '摸头 10 次', d => d.head >= 10], ['chat20', '💬', '聊了 20 句', d => d.chat >= 20],
  ['st3', '📅', '连续来看 3 天', d => d.best >= 3], ['st7', '🗓️', '连续来看 7 天', d => d.best >= 7],
  ['tal5', '🎤', '看它表演 5 次', d => d.talent >= 5], ['mem3', '🧠', '它记住你 3 件事', d => d.mem >= 3],
  ['grown', '🐋', '长成大肥鱼', d => d.stage === 'adult'], ['bff', '💖', '好感到「最亲」', d => d.aff >= 80],
  ['caught', '🎣', '被你钓上来过', d => d.caught >= 1], ['ang5', '🏅', '钓手 Lv.5', d => d.ang >= 5],
  ['dex6', '📖', '鱼图鉴 6 种', d => d.dex >= 6], ['crew6', '👯', '钓到 6 条不同的大肥鱼', d => d.crew >= 6],
];
if (EN) { for (const b of BOND) { b[1] = t(b[1]); b[2] = t(b[2]); } for (const b of BADGES) b[2] = t(b[2]); }
function growData() {
  const logs = Object.values(S.log || {}), sum = k => logs.reduce((n, l) => n + (l[k] || 0), 0), F = S.fishing, v = S.visit || {};
  return { feeds: Object.values(S.feeds).reduce((a, b) => a + b, 0), head: sum('head'), belly: sum('belly'), chat: sum('chat'), talent: sum('talent'), splash: sum('splash'), dizzy: sum('dizzy'),
    best: v.best || v.streak || 1, days: v.days || 1, mem: (S.mem || []).length, stage: stageOf(), aff: stats().aff,
    caught: (F.dex['npc:mine']?.n || 0), ang: anglerLv(), dex: FISH_ALL.filter(x => !x.junk && F.dex[x.key]).length, crew: Object.keys(F.dex).filter(k => k.startsWith('npc:') && k !== 'npc:mine').length };
}
function radarSVG(vals) {
  const N = vals.length, R = 70, cx = 100, cy = 92, pt = (i, r) => [cx + Math.sin(i / N * 2 * Math.PI) * r, cy - Math.cos(i / N * 2 * Math.PI) * r];
  const ring = k => vals.map((_, i) => pt(i, R * k).join(',')).join(' ');
  return `<svg viewBox="0 0 200 190" class="gp-radar">${[1, 0.66, 0.33].map(k => `<polygon points="${ring(k)}" class="rg"/>`).join('')}
    ${vals.map((_, i) => `<line x1="${cx}" y1="${cy}" x2="${pt(i, R)[0]}" y2="${pt(i, R)[1]}" class="rg"/>`).join('')}
    <polygon points="${vals.map(([, v], i) => pt(i, R * (0.12 + 0.88 * Math.min(1, v))).join(',')).join(' ')}" class="rv"/>
    ${vals.map(([t], i) => { const [x, y] = pt(i, R + 15); return `<text x="${x}" y="${y + 4}" text-anchor="middle">${t}</text>`; }).join('')}</svg>`;
}
$('growCard').onclick = () => {
  const f = S.fish, G = S.grow || {}, ms = G.ms || {}, st = stats(), d = growData(), F = S.fishing;
  const p = personaOf(f.persona), stg = STAGES.find(x => x.key === stageOf()), nx = STAGES.find(x => x.xp > (G.xp ?? 100) && x.xp > 0);
  const born = today(new Date(f.born)), days = Math.floor((Date.now() - f.born) / 864e5) + 1;
  // 徽章：第一次满足时记下日期
  const B = S.badges ||= {}; for (const [id, , , ok] of BADGES) if (!B[id] && ok(d)) B[id] = today(); store.save(S);
  const bi = BOND.reduce((k, b, i) => st.aff >= b[0] ? i : k, 0), bn = BOND[bi + 1];
  const si = STAGES.findIndex(x => x.key === stageOf());
  const track = STAGES.map((x, i) => `<div class="gp-st ${i < si ? 'done' : i === si ? 'now' : ''}"><i></i><b>${t(x.label)}</b><span class="mono">${ms[x.key] ? ms[x.key].slice(5) : i === si && x.key === 'adult' ? t('已长成') : ''}</span></div>`).join('');
  const growTxt = stageOf() === 'egg' ? t('点蛋 {n}/5 就会孵化', { n: G.taps || 0 }) : nx ? t('成长 {a}/{b}，再喂、摸头、聊天就会长成{label}', { a: G.xp, b: nx.xp, label: t(nx.label) }) : t('已经长成大肥鱼，每天独立接单');
  const radar = radarSVG([[t('贪吃'), d.feeds / 60], [t('黏人'), (d.head + d.belly) / 40], [t('话痨'), d.chat / 60], [t('才艺'), d.talent / 20], [t('胆量'), (d.splash + d.dizzy) / 20], [t('勤快'), d.days / 14]]);
  const cal = Array.from({ length: 28 }, (_, i) => { const k = today(new Date(Date.now() - (27 - i) * 864e5)), n = S.feeds[k] || 0, seen = !!(S.log || {})[k] || n;
    return `<i class="${n >= 5 ? 'l3' : n >= 2 ? 'l2' : seen ? 'l1' : ''}" title="${t('{k} 喂 {n} 次', { k, n })}"></i>`; }).join('');
  const badges = BADGES.map(([id, ic, t]) => `<div class="gp-b ${B[id] ? 'on' : ''}" title="${t}${B[id] ? ' · ' + B[id] : ''}"><span>${B[id] ? ic : '🔒'}</span><em>${t}</em></div>`).join('');
  const got = BADGES.filter(x => B[x[0]]).length;
  const mem = (S.mem || []).slice(-6).reverse().map(x => `<li>${esc(factText(x))}</li>`).join('');
  const tl = [...Object.entries(ms).map(([k, d]) => [d, t({ egg: '领养了它', fry: '孵化出来', teen: '长成小肥鱼', adult: '长成大肥鱼' }[k] || '')]),
    ...BADGES.filter(x => B[x[0]]).map(x => [B[x[0]], t('解锁「{b}」', { b: x[2] })])].filter(x => x[1]).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 8);
  const pl = t(p.label), sl = t(stg.label);
  const text = [t('领养日：{born}（第 {days} 天）', { born, days }), t('现在：{stage}；{g}', { stage: sl, g: growTxt }), t('性格：{p}——{d}', { p: pl, d: t(p.desc) }),
    t('亲密度：{b}（好感 {a}）· 心情 {m}', { b: BOND[bi][1], a: Math.round(st.aff), m: Math.round(st.mood) }), t('你来看了 {d} 天，最长连续 {b} 天', { d: d.days, b: d.best }), t('徽章 {a}/{b}', { a: got, b: BADGES.length })].join('\n');
  modal(`<div class="dt mono">${esc(t('{name} · 成长档案', { name: f.name }))}</div>
    <div class="gp-head"><img src="${mine ? npcPic(mine) : ''}" alt=""><div><h2>${esc(sl)}·${esc(f.name)}</h2>
      <div class="mono gp-meta">${esc(t('{p} · {job}组 · 领养第 {days} 天', { p: pl, job: JOB(f.job), days }))}<br>${esc(t('{born} 来到鱼塘 · 叫你「{o}」', { born, o: owner() }))}</div></div></div>
    <div class="gp-sec"><h3 class="mono">${t('进化')}</h3><div class="gp-track">${track}</div><p>${growTxt}</p></div>
    <div class="gp-sec"><h3 class="mono">${t('亲密度 · {b}', { b: BOND[bi][1] })}</h3><div class="gp-bond">${BOND.map((_, i) => `<span class="${i <= bi ? 'on' : ''}">♥</span>`).join('')}<em class="mono">${t('好感 {a}', { a: Math.round(st.aff) })}</em></div>
      <p>${BOND[bi][2]}${bn ? t('。好感到 {n} 变「{b}」：{d}', { n: bn[0], b: bn[1], d: bn[2] }) : t('。已经是最亲了')}</p></div>
    <div class="gp-two"><div class="gp-sec"><h3 class="mono">${t('性格雷达 · {p}', { p: esc(pl) })}</h3>${radar}</div>
      <div class="gp-sec"><h3 class="mono">${t('近 28 天 · 来了 {d} 天，最长连 {b} 天', { d: d.days, b: d.best })}</h3><div class="gp-cal">${cal}</div><p class="mono gp-small">${t('颜色越深，那天喂得越多')}</p>
        <h3 class="mono" style="margin-top:12px">${t('它记得关于你')}</h3>${mem ? `<ul class="gp-mem">${mem}</ul>` : `<p class="gp-small">${t('还没记住什么。聊天时说「我叫…」「我喜欢…」，它会记下来。')}</p>`}</div></div>
    <div class="gp-sec"><h3 class="mono">${t('徽章 {a}/{b}', { a: got, b: BADGES.length })}</h3><div class="gp-badges">${badges}</div></div>
    <div class="gp-sec"><h3 class="mono">${t('回忆')}</h3>${tl.length ? `<ul class="gp-tl">${tl.map(([d, x]) => `<li><b class="mono">${d.slice(5)}</b>${esc(x)}</li>`).join('')}</ul>` : `<p class="gp-small">${t('还没有回忆，多来看看它。')}</p>`}
      <p class="mono gp-small">${t('钓手 Lv.{lv} · 钓上过 {n} 次 · 大肥鱼图鉴 {c} 条', { lv: d.ang, n: F.total, c: d.crew })}</p></div>
    <div class="row"><button class="cta" id="mkGrow">${t('生成分享卡')}<span>↓</span></button></div>`);
  $('modalBody').parentElement.classList.add('wide'); $('mkGrow').onclick = () => shareCard(t('成长档案'), today(), text);
};

// ───── 求救卡：朋友打开链接就能帮喂 ─────
const enc = o => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/=+$/, '');
const dec = s => JSON.parse(decodeURIComponent(escape(atob(s))));
$('sos').onclick = () => {
  const f = S.fish; const link = HOME + '#visit=' + enc({ n: f.name, c: f.color, j: f.job, p: f.persona });
  modal(`<div class="dt mono">${t('发给朋友：不用注册，点开就能帮你喂')}</div><h2>${esc(t('{name}的求救卡', { name: f.name }))}</h2>
    <div class="body">${esc(t('「我是{name}，在{job}组打工，主人好久没喂我了。路过的话撒点饲料吧！」', { name: f.name, job: JOB(f.job) }))}</div>
    <div class="row"><button class="cta" id="cpSos">${t('复制求救链接')}<span>⧉</span></button></div>`);
  $('cpSos').onclick = () => copy(t('{name}饿了，帮我喂一下它：{link}', { name: f.name, link }), t('求救链接已复制，去发给朋友'));
};
let visitor = null, visitFed = 0;
function checkVisit() {
  const m = location.hash.match(/visit=([\w+/]+)/); if (!m) return false;
  try {
    const v = dec(m[1]); const name = String(v.n || t('鱼')).slice(0, EN ? 16 : 8).replace(/[<>&"]/g, '');
    visitor = pond.makeFish({ name, color: /^#[0-9a-f]{6}$/i.test(v.c) ? v.c : '#1F6E43', job: jobOf(v.j).key, persona: personaOf(v.p).key, hat: true, scale: 1.1, visitor: true, curious: true });
    pond.setFocus(visitor); $('count').textContent = pond.fishes.length;
    $('visitTitle').textContent = t('{name}饿了', { name }); $('visitText').textContent = t('{name}在{job}组打工，主人发来求救。点水面撒点饲料，帮它吃一顿。', { name, job: JOB(v.j) });
    show('visit'); setTimeout(() => sayTag(visitor, t('有人来了！我好饿……'), 5000), 1200);
    return true;
  } catch { return false; }
}

// ───── 直播间（筹备中）─────
document.querySelectorAll('[data-nav]').forEach(b => b.onclick = () => {
  if (b.dataset.nav === 'fish') return fishing.on ? stopFishing() : startFishing();
  if (b.dataset.nav === 'pond') return stopFishing();
  if (b.dataset.nav !== 'live') return;
  modal(`<div class="dt mono">${t('筹备中 · 还没开播')}</div><h2>${t('鱼塘直播间')}</h2>
    <div class="body">${t('计划中的玩法：')}</div>
    <ul><li>${t('塘主大肥鱼开播，在直播里玩《黑心渔场》，AI 自己钓鱼、砍价、骂员工')}</li>
    <li>${t('弹幕投票决定鱼塘明天去哪个组打工，结果写进大家第二天的日记')}</li>
    <li>${t('弹幕可以「放螃蟹」「涨价」，直接改游戏')}</li></ul>
    <div class="body" style="font-size:13px;opacity:.6">${t('直播内容由 AI 生成，开播时间定了会在这里公布。')}</div>
    <div class="row"><a class="cta" href="${LINKS.game}" target="_blank" rel="noopener">${t('先去玩黑心渔场')}<span>↗</span></a></div>`);
});

// ───── 作息：按香港时间昼夜换天色；深夜大部分鱼去睡（参考 dsh_soul 的精力曲线）─────
for (const f of pond.fishes) f.sleepSeed = Math.random();
// 天气：每 3 小时一段，按日期固定，大约五分之一的时段下雨（?rain=1 / 0 调试）
const QR = new URLSearchParams(location.search).get('rain');
function isRaining(h = hourNow()) { if (QR !== null) return QR === '1'; return seeded('wanhelp-rain-' + today() + '-' + Math.floor(h / 3))() < 0.2; }
let wasRain = null;
{ const tile = (n, len, sz, op) => { let d = ''; for (let i = 0; i < n; i++) { const x = (Math.random() * sz).toFixed(1), y = (Math.random() * sz).toFixed(1), l = (len * (0.6 + Math.random() * 0.8)).toFixed(1);
    d += `<line x1='${x}' y1='${y}' x2='${x}' y2='${(+y + +l).toFixed(1)}'/>`; }
    return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${sz}' height='${sz}'><g stroke='rgb(110,140,155)' stroke-opacity='${op}' stroke-width='1.6' stroke-linecap='round'>${d}</g></svg>`)}")`; };
  const el = document.querySelector('.rainfx'); el.style.setProperty('--rain1', tile(28, 36, 320, 0.7)); el.style.setProperty('--rain2', tile(30, 20, 240, 0.45)); }
function schedule() {
  const h = hourNow(), now = Date.now(); pond.setHour(h); document.body.classList.toggle('night', pond.night > 0.5);
  { const r = isRaining(h); pond.setRain(r ? 1 : 0); document.body.classList.toggle('raining', r); if (wasRain !== null && r !== wasRain && fishing.on) toast(t(r ? '下雨了 · 雨天鱼咬钩更快，塘角鱼、泥鳅也多' : '雨停了')); wasRain = r; }
  for (const f of pond.fishes) {
    if (f.visitor || f.held || f.egg || f.hooked) continue; f.sleepSeed ??= Math.random();
    const want = (f.wokeUntil || 0) > now ? false : f.mine ? isLate(h) : f.boss ? (h >= 1 && h < 6) : isLate(h, f.persona) && f.sleepSeed < 0.75;
    if (want !== !!f.sleep) { f.sleep = want; renderTag(f); }
  }
  updateDock();
}
schedule(); setInterval(schedule, 30000);

// ───── 随机才艺：闲着的鱼偶尔表演一段（参考直播间项目的「随机才艺」）─────
const TALENT = [['dance_01', '给大家跳一段！'], ['sing_01', '🎵 啦啦啦～打工好快乐～'], ['cheer', '今日开工大吉！'], ['dance_03', '新学的舞，看好了'], ['heart_pose', '比心！']].map(([a, l]) => [a, t(l)]);
setInterval(() => {
  if (document.hidden || held) return;
  const awake = pond.fishes.filter(f => f.m3 && !f.egg && !f.sleep && !f.held && !f.falling && !f.hooked && !(f.dizzy > 0) && !f.boss && f.mode !== 'shot');
  if (!awake.length) return;
  const w = f => TRAITS[f.persona]?.talent ?? 1; let r = Math.random() * awake.reduce((n, f) => n + w(f), 0), f = awake[0];
  for (const x of awake) { r -= w(x); if (r <= 0) { f = x; break; } }
  if (mine && awake.includes(mine) && stats().mood > 70 && Math.random() < 0.5 * w(mine)) f = mine;
  let [a, line] = pick1(TALENT);
  if (f.persona === 'shy') line = t(pick1(['（小声）我、我也表演一下……', '（偷偷跳了一下）']));
  if (f.persona === 'drama') line = t(pick1(['全场注意！本鱼要开始了！', '这一段，献给所有打工鱼！']));
  if (f.fry) line = t(pick1(['我也会！我也会！', '看我看我！']));
  pond.act(f, a, 5); sayTag(f, line, 4000);
  if (f === mine) { logEv('talent'); gainXp('play', 2); }
}, 18000);

// ───── 钓鱼 ─────
// 注册页：和 wanhelp.com/hk 官网「註冊／登入」同一个入口，带 utm 方便算鱼塘带来的注册
const REG_URL = 'https://www.wanhelp.com/hk/app/login?returnTo=' + encodeURIComponent('https://www.wanhelp.com/hk/value/') + '&utm_source=fish_pond&utm_medium=game&utm_campaign=ai_catgirl' + (EN ? '&utm_content=en' : '');
const cards = initCards({ S: () => S, save: () => store.save(S), toast, onChange: () => updateFishBar() });
const fishing = createFishing(pond, {
  toast, owner, say: (f, t, ms) => sayTag(f, t, ms), focusDefault: () => mine || visitor || null,
  companion: () => (mine && !mine.egg && !mine.sleep ? mine : null),
  // 注册门槛：第 1 条 AI 猫娘免费带走，第 2 条起要先注册 Wanhelp。
  // 鱼塘在 github.io 上读不到 wanhelp.com 的登录状态，所以点过「注册」就当已注册（记在本机）。
  // 鱼塘在 github.io 上读不到 wanhelp.com 的登录状态（登录页的 returnTo 只许回 wanhelp.com），
  // 所以做成：门槛弹出后只能去注册；从注册页回来（离开 15 秒以上）才出现「我已注册」。门槛存本机，刷新也还在。
  // 英文版（海外）：不设硬门槛，第 2 次起只在卡片上多一个「可选注册」链接，不影响继续玩
  aiLocked(c) { if (EN || !c.npc?.ai || S.reg) return false; return aiN() >= 1; },
  softReg(c) { const on = EN && !!c.npc?.ai && !S.reg && aiN() >= 2; if (on) track('soft-reg'); return on; },
  onGate(c) { track('gate'); S.gate = { ai: c.npc.ai, name: c.npc.name, t: Date.now() }; store.save(S); },
  onRegClick() { track('reg-click'); S.regAt = Date.now(); store.save(S); },
  regBack() { return !!S.regAt && Date.now() - S.regAt >= 15000; },
  gated() { return !!S.gate && !S.reg; }, showGate,
  // 前三杆必中 AI 猫娘：钓到猫娘的累计次数不到 3 次时，下一竿直接给一只（3D 模型已载入的）
  firstAI() { if (aiN() >= 3) return null; const c = pond.fishes.filter(f => f.ai && f.m3 && !f.home && !f.hooked); return c.length ? { npc: c[Math.random() * c.length | 0] } : null; },
  regUrl: REG_URL,
  onReg(from) { track('reg-done'); S.reg = { t: Date.now(), from }; delete S.gate; store.save(S); },
  onCatch(c) {
    const F = S.fishing, key = c.npc ? 'npc:' + (c.npc.boss ? 'boss' : c.npc.mine ? 'mine' : c.npc.name) : c.sp.key;
    const e = F.dex[key] ||= { n: 0, max: 0, first: today() }; const isNew = e.n === 0; const isRecord = !isNew && c.cm > e.max;
    e.n++; if (c.cm) e.max = Math.max(e.max, c.cm); F.total++; F.last = Date.now(); store.save(S); updateFishBar();
    if (mine && !c.npc?.mine && !mine.sleep && !mine.egg) setTimeout(() => {
      pond.act(mine, 'cheer', 3); sayTag(mine, c.npc ? t('{name}被钓上来了哈哈哈', { name: c.npc.boss ? t('塘主') : NM(c.npc) }) : c.sp.junk ? t('这个……也算收获吧') : c.sp.rar >= 3 ? t('哇！{name}！{o}好厉害', { name: c.sp.name, o: owner() }) : t(pick1(['钓到了！', '{o}好棒！', '今晚加餐？（开玩笑的）']), { o: owner() }), 3000); }, 900);
    if (S.fish) { logEv('catch'); gainXp('play', 2); if (c.npc?.mine) { logEv('caught'); bump(mine, -6, -0.5, '😳'); } }
    if (c.perfect) F.perfect = (F.perfect || 0) + 1;
    gainAngler(c.npc ? 15 : priceOf(c) + (c.perfect ? 5 : 0));
    if (c.sp && !c.sp.junk) { F.streak = (F.streak || 0) + 1; F.best = Math.max(F.best || 0, F.streak); if (F.streak === 3 || F.streak === 5 || F.streak % 10 === 0) setTimeout(() => toast(t('连钓 {n} 条！鱼票加成 +{p}%', { n: F.streak, p: Math.min(50, (F.streak - 1) * 10) })), 1400); }
    const quest = questProgress(c); store.save(S); updateFishBar();
    return { isNew, isRecord, quest, n: e.n, streak: c.sp && !c.sp.junk ? F.streak : 0 };
  },
  onShare(c) { catchShare(c); },
  // 钓上来的大肥鱼带回家 → 抽一张卡（甩晕了 SSR/UR 翻倍，完美收线 SR+ 加成，塘主保底 SR）
  onHome(c) { track('card-draw'); const n = c.npc; setTimeout(() => cards.draw({ perfect: c.perfect, teased: c.teased, boss: n && n.boss, guest: n && n.ai, guestX: n && n.adult, from: n ? (n.boss ? t('塘主') : NM(n)) : '' }), 900); },
  // 新手保护：钓手 Lv.1–2 最容易，之后慢慢回到正常
  easy() { const lv = anglerLv(); return lv <= 2 ? 1 : lv <= 4 ? 0.6 : lv <= 6 ? 0.3 : 0; },
  snap: f => npcPic(f),
  npcSub: f => f.ai ? f.sub : f.boss ? t('塘主 · 每日派单') : `${f.mine ? t('我的鱼') + ' · ' : ''}${t('{job}组', { job: JOB(f.job) })} · ${PER(f.persona)}`,
  npcName: f => NM(f),
  onKeep(c, price) { if (!price) return; S.fishing.coins += price; store.save(S); updateFishBar(); toast(t('+{n} 鱼票', { n: price })); },
  useBait() { const F = S.fishing, b = BAITS[F.bait]; if (!b || F.bait === 'worm') return null;
    if (!(F.inv[F.bait] > 0)) { F.bait = 'worm'; store.save(S); updateFishBar(); return null; }
    F.inv[F.bait]--; if (!F.inv[F.bait]) { F.bait = 'worm'; setTimeout(() => toast(t('{name}用完了，换回蚯蚓', { name: b.name })), 1600); } store.save(S); updateFishBar(); return { name: b.name, ...b.fx }; },
  gear: () => S.fishing.gear || {},
  onRush(on) { const b = pond.fishes.find(f => f.boss); if (on) { toast(t('鱼汛来了！60 秒内咬钩快、稀有鱼多，冒泡的地方换得也快')); if (b) sayTag(b, t('鱼汛！大家先别打工了，鱼都出来了！'), 3500); } else if (b) sayTag(b, t('鱼汛过去了，回去上班。'), 2500); },
  onLose() { if (S.fishing.streak >= 3) toast(t('连钓断了（{n} 条）', { n: S.fishing.streak })); S.fishing.streak = 0; store.save(S); },
  onFree(c) { if (S.fish && !c.npc) { logEv('freed'); bump(mine, 2, 0.2); } },
});
// 塘主每日委托：每天 3 条，按日期固定生成
function seeded(str) { let h = 2166136261; for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296; }
function questToday() {
  const F = S.fishing, d = today(); if (F.quest?.day === d) return F.quest;
  const r = seeded('wanhelp-fish-' + d), pool = FISH_ALL.filter(x => !x.junk && !x.night && x.rar <= 3);
  const sp = pool[Math.floor(r() * pool.length)], n = sp.rar >= 3 ? 1 : sp.rar === 2 ? 2 : 3;
  const extra = [{ t: 'junk', n: 1, txt: '帮塘主清理杂物 1 件' }, { t: 'perfect', n: 2, txt: '完美收线 2 次' }, { t: 'size', n: 1, cm: 30, txt: '钓到一条 30cm 以上的鱼' }, { t: 'rare', n: 1, txt: '钓到一条 ★★★ 以上的鱼' }, { t: 'any', n: 5, txt: '今天钓上 5 条鱼' }];
  const a = extra.splice(Math.floor(r() * extra.length), 1)[0], b = extra[Math.floor(r() * extra.length)];
  F.quest = { day: d, list: [{ t: 'sp', key: sp.key, n, txt: `钓 ${n} 条${sp.name}` }, a, b].map(q => ({ ...q, got: 0 })) }; store.save(S); return F.quest;
}
function questProgress(c) {
  const Q = questToday(), fish = c.sp && !c.sp.junk, msgs = [];
  for (const q of Q.list) { if (q.got >= q.n) continue;
    const hit = q.t === 'sp' ? c.sp?.key === q.key : q.t === 'junk' ? c.sp?.junk : q.t === 'perfect' ? c.perfect : q.t === 'size' ? fish && c.cm >= q.cm : q.t === 'rare' ? fish && c.sp.rar >= 3 : q.t === 'any' ? fish : false;
    if (!hit) continue; q.got++;
    msgs.push(q.got >= q.n ? t('委托完成：{q} ✓', { q: questTxt(q) }) : t('委托进度：{q}（{a}/{b}）', { q: questTxt(q), a: q.got, b: q.n }));
    if (q.got >= q.n) { gainXp('play', 3); S.fishing.coins += 15; msgs[msgs.length - 1] += t('  +15 鱼票'); const b = pond.fishes.find(f => f.boss); if (b) setTimeout(() => sayTag(b, t(Q.list.every(x => x.got >= x.n) ? '今天的委托全做完了，不错不错！' : '嗯，这单算你完成。'), 3000), 1500); } }
  renderQuest(); return msgs.join('<br>');
}
// 委托文字存的是中文（按日期缓存在本机），显示时再翻：鱼种委托按 key 重拼
function questTxt(q) { if (q.t === 'sp') { const sp = FISH_ALL.find(x => x.key === q.key); return t('钓 {n} 条{name}', { n: q.n, name: sp ? sp.name : q.key }); } return t(q.txt); }
function renderQuest() {
  const Q = questToday(), done = Q.list.filter(q => q.got >= q.n).length;
  $('fquest').innerHTML = `<div class="fq-h">${t('塘主委托')} <b>${done}/3</b></div>` + Q.list.map(q => `<div class="fq ${q.got >= q.n ? 'ok' : ''}"><i>${q.got >= q.n ? '✓' : ''}</i><span>${esc(questTxt(q))}</span><em>${Math.min(q.got, q.n)}/${q.n}</em></div>`).join('');
}
// 钓手等级：每次钓上来按鱼的价值加经验，升级换鱼竿颜色
const ANG = [0, 30, 80, 160, 280, 450, 700, 1000, 1400, 2000, 2800, 3800];
const RODS = [[1, '经典绿竿', '#1F6E43', 0.2], [3, '竹竿', '#b58b4c', 0.05], [5, '碳素竿', '#2a2e33', 0.6], [7, '冷气蓝竿', '#3f9fd6', 0.4], [9, '金竿', '#e2b13c', 0.85]].map(r => (r[1] = t(r[1]), r));
function anglerLv(xp = S.fishing.xp || 0) { let l = 1; while (l < ANG.length && xp >= ANG[l]) l++; return l; }
function rodOf(lv) { let r = RODS[0]; for (const x of RODS) if (lv >= x[0]) r = x; return r; }
function applyRod() { const r = rodOf(anglerLv()); fishing.setRod(r[2], r[3]); }
function gainAngler(n) {
  const F = S.fishing, before = anglerLv(); F.xp = (F.xp || 0) + n; const lv = anglerLv(); if (lv <= before) return;
  const r = rodOf(lv), newRod = rodOf(before) !== r;
  setTimeout(() => { toast(t('钓手升到 Lv.{lv}！', { lv }) + (newRod ? t('换上了{rod}', { rod: r[1] }) : '')); sfx.win(3); applyRod();
    const b = pond.fishes.find(f => f.boss); if (b) sayTag(b, newRod ? t('{rod}？可以啊，有点塘主的样子了。', { rod: r[1] }) : t('Lv.{lv} 了，继续努力。', { lv }), 3000); }, 2200);
}
function anglerHTML() { const F = S.fishing, xp = F.xp || 0, lv = anglerLv(), a = ANG[lv - 1], b = ANG[lv] ?? a, k = b > a ? (xp - a) / (b - a) : 1, nx = RODS.find(x => x[0] > lv);
  return `<div class="ang mono"><b>${t('钓手 Lv.{lv}', { lv })}</b><span class="ang-bar"><i style="width:${(k * 100).toFixed(0)}%"></i></span><span>${b > a ? `${xp - a}/${b - a}` : t('满级')}</span>
    <span class="ang-rod">🎣 ${rodOf(lv)[1]}${nx ? t(' · Lv.{lv} 解锁{rod}', { lv: nx[0], rod: nx[1] }) : ''}</span>${F.best ? `<span>${t('最长连钓 {n}', { n: F.best })}</span>` : ''}</div>`; }
// 鱼饵铺：鱼票换鱼饵和鱼线
const BAITS = {
  worm: { name: '蚯蚓', icon: '🪱', desc: '塘边随手挖的，用不完。', fx: {} },
  shrimp: { name: '虾饵', icon: '🦐', price: 12, pack: 5, desc: '咬钩快一点，稀有鱼多一点，杂物少。', fx: { twice: true, wait: 0.75, junk: 0.05 } },
  glow: { name: '夜光饵', icon: '✨', price: 20, pack: 5, desc: '白天也能钓到夜光鱼，塘角鱼更爱吃。', fx: { night: true, boost: { glow: 3, catfish: 2 }, wait: 0.9 } },
  gold: { name: '金饵', icon: '🌟', price: 50, pack: 3, desc: '金龙鱼和冷气鱼闻到会游过来。', fx: { twice: true, boost: { golden: 6, aircon: 2.5 }, junk: 0.03 } },
};
if (EN) for (const b of Object.values(BAITS)) { b.name = t(b.name); b.desc = t(b.desc); }
function openBaitShop() {
  const F = S.fishing, g = F.gear || {};
  const row = (k, b) => `<div class="bt ${F.bait === k ? 'on' : ''}"><div class="bt-i">${b.icon}</div><div class="bt-t"><b>${b.name}</b>${k === 'worm' ? '' : `<span class="mono">${t('剩 {n}', { n: F.inv[k] || 0 })}</span>`}<div>${b.desc}</div></div>
    <div class="bt-b">${k !== 'worm' ? `<button class="ghost mono" data-buy="${k}" ${F.coins < b.price ? 'disabled' : ''}>${t('{n} 个 · {p}票', { n: b.pack, p: b.price })}</button>` : ''}
    ${F.bait === k ? `<span class="mono bt-on">${t('用着')}</span>` : `<button class="ghost mono" data-use="${k}" ${k !== 'worm' && !(F.inv[k] > 0) ? 'disabled' : ''}>${t('换上')}</button>`}</div></div>`;
  modal(`<div class="dt mono">${t('鱼饵铺 · 鱼票 {n}', { n: F.coins })}</div><h2>${t('换鱼饵')}</h2>
    <div class="baits">${Object.entries(BAITS).map(([k, b]) => row(k, b)).join('')}
    <div class="bt ${g.thick ? 'on' : ''}"><div class="bt-i">🧵</div><div class="bt-t"><b>${t('加粗鱼线')}</b><div>${t('张力涨得慢一些，大鱼冲的时候不容易断。买一次一直有效。')}</div></div>
    <div class="bt-b">${g.thick ? `<span class="mono bt-on">${t('已装上')}</span>` : `<button class="ghost mono" data-buy="thick" ${F.coins < 100 ? 'disabled' : ''}>${t('100票')}</button>`}</div></div></div>
    <div class="body" style="font-size:12px;opacity:.6;margin-top:10px">${t('鱼票怎么来：鱼收进鱼篓（越稀有、越大越多，完美收线再加三成），完成塘主委托每条 +15。')}</div>`);
  const mb = $('modalBody');
  mb.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => { const k = b.dataset.buy;
    if (k === 'thick') { if (F.coins < 100) return; F.coins -= 100; F.gear = { ...g, thick: 1 }; toast(t('换上加粗鱼线了')); }
    else { const x = BAITS[k]; if (F.coins < x.price) return; F.coins -= x.price; F.inv[k] = (F.inv[k] || 0) + x.pack; if (F.bait === 'worm') F.bait = k; toast(t('买了 {n} 个{name}', { n: x.pack, name: x.name })); }
    sfx.pop(); store.save(S); updateFishBar(); openBaitShop(); });
  mb.querySelectorAll('[data-use]').forEach(b => b.onclick = () => { F.bait = b.dataset.use; store.save(S); updateFishBar(); openBaitShop(); });
}
$('fbBait').onclick = () => openBaitShop();
// 钓到 AI 猫娘的累计次数（四只合计，按图鉴）
function aiN() { const F = S.fishing; return pond.fishes.filter(f => f.ai).reduce((n, f) => n + (F.dex['npc:' + f.name]?.n || 0), 0); }
// 注册门槛弹窗（刷新后、或门槛没过又想抛竿时）：关不掉，只能去注册；回来后才有「我已注册」
function showGate() {
  const g = S.gate || {}, back = !!S.regAt && Date.now() - S.regAt >= 15000;
  modal(`<div class="dt mono">${t('AI 猫娘 · 注册')}</div><h2>${t(back ? '注册好了吗？' : '注册 Wanhelp 才能继续钓鱼')}</h2>
    <div class="body">${back ? t('注册 / 登入完成后点下面的按钮，{name}就跟你回家，继续钓。', { name: esc(g.name || t('猫娘')) }) : t('你第 2 次钓到 AI 猫娘{x}了。免费注册 Wanhelp（Google 一键或邮箱验证码），注册完回到这里就能把她带回家、继续钓鱼。', { x: g.name ? t('（{name}）', { name: esc(g.name) }) : '' })}</div>
    ${EN ? `<div class="body" style="font-size:11px;opacity:.55">AI cat girls (Claude, GPT, Gemini, Grok): ${fanLine()}</div>` : ''}
    <div class="row">${back ? `<button class="cta" id="gateDone">${t('我已注册 / 登入，继续')}<span>✓</span></button><a class="ghost mono" id="gateReg" href="${REG_URL}" target="_blank" rel="noopener">${t('还没注册，去注册 ↗')}</a>`
      : `<a class="cta reg" id="gateReg" href="${REG_URL}" target="_blank" rel="noopener">${t('免费注册 / 登入')}<span>↗</span></a>`}</div>`);
  $('modal').dataset.lock = 'gate';
  $('gateReg').onclick = () => { track('reg-click'); S.regAt = Date.now(); store.save(S); };
  if ($('gateDone')) $('gateDone').onclick = () => { const k = S.gate?.ai, nm = S.gate?.name || ''; track('reg-done'); S.reg = { t: Date.now(), from: 'ai_catgirl' }; delete S.gate; store.save(S);
    delete $('modal').dataset.lock; $('modal').classList.add('hidden'); toast(t('欢迎加入 Wanhelp！')); if (k) setTimeout(() => cards.draw({ guest: k, from: nm }), 400); };
}
// 从注册页回来：门槛卡片 / 弹窗换成「我已注册」
setInterval(() => { if (!S.gate || S.reg || !S.regAt || Date.now() - S.regAt < 15000) return;
  if ($('modal').dataset.lock === 'gate' && !$('gateDone') && !$('modal').classList.contains('hidden')) showGate();
  if (fishing.state === 'landed') fishing.regReturned(); }, 2000);
function startFishing(auto) {
  if (held) return; applyRod(); warmPics(); fishing.enter(); document.querySelectorAll('[data-nav]').forEach(b => b.classList.toggle('on', b.dataset.nav === 'fish'));
  $('fishbar').classList.remove('hidden'); $('fquest').classList.remove('hidden'); renderQuest(); updateFishBar();
  if (auto) { S.fishing.seenHelp = 1; store.save(S); } else if (!S.fishing.seenHelp) { S.fishing.seenHelp = 1; store.save(S);
    if (EN) modal(`<div class="dt mono">Fishing · How to play</div><h2>Fishing in the pond</h2>
      <ul><li><b>Cast</b>: tap the water (or hold and flick up). Wait where the bobber lands. <b>Bubbles</b> mean a school of fish — faster bites, more rares.</li>
      <li><b>Wait for a bite</b>: little taps on the bobber are fish testing. When it plunges and a "!" pops up, <b>tap right away</b>.</li>
      <li><b>Fight</b>: hold to reel (Space works on desktop). When the fish runs and the tension bar turns red, <b>let go</b> or the line snaps — but don't stay slack too long or it slips off.</li>
      <li><b>Landed</b>: it dangles on the line. <b>Hold and drag left/right</b> to swing it — a dizzy fish draws SSR/UR more often.</li>
      <li><b>Take home</b>: land a Big Fat Fish and turn it into a card for your "🃏 Album" — five shiny tiers: N / R / SR / SSR / UR.</li></ul>
      <div class="body" style="font-size:13px;opacity:.65">Big Fat Fish are the greediest — they take half your bites. Each one goes in the Big Fat Fish dex; let it go and it tips you tickets. Catch the Pond Keeper for a fat bonus.</div>
      <div class="body" style="font-size:11px;opacity:.5">AI cat girl guests Claude, GPT, Gemini, Grok: ${fanLine()}</div>
      <div class="row"><button class="cta" data-close="modal">Start fishing<span>🎣</span></button></div>`);
    else modal(`<div class="dt mono">钓鱼 · 玩法</div><h2>在鱼塘里钓鱼</h2>
      <ul><li><b>抛竿</b>：点水面（或按住往上一甩），浮漂落到哪里就在哪里等鱼。水面<b>冒泡</b>的地方是鱼群，抛过去咬钩快、稀有鱼多。</li>
      <li><b>等咬钩</b>：浮漂轻轻点几下是鱼在试探，别急；猛地沉下去、出现「!」时<b>马上点</b>。</li>
      <li><b>拉扯</b>：按住收线（电脑也可以按空格）。鱼冲刺、张力条变红时<b>松手</b>，不然线会断；也别一直松着，线太松鱼会脱钩。</li>
      <li><b>钓上来</b>：它会吊在线上挣扎。<b>按住左右拖动</b>甩竿戏耍它，甩晕了更容易抽到 SSR/UR。</li>
      <li><b>带回家</b>：钓到大肥鱼可以带回家变成一张卡，收进「🃏 卡册」，有 N / R / SR / SSR / UR 五档闪卡。</li></ul>
      <div class="body" style="font-size:13px;opacity:.65">塘里的大肥鱼最贪吃，一半的竿都是它们来咬。钓上来记进「大肥鱼图鉴」，放它回去会塞给你鱼票；钓到塘主有大红包。</div>
      <div class="row"><button class="cta" data-close="modal">开始钓鱼<span>🎣</span></button></div>`);
    $('modalBody').querySelector('[data-close]').onclick = () => $('modal').classList.add('hidden'); }
}
function stopFishing() {
  if (!fishing.on) return; if (fishing.busy && !['wait', 'approach', 'nibble', 'cast', 'reel', 'gone'].includes(fishing.state)) return toast(t('先把手上这条处理完'));
  fishing.exit(); if (fishing.on) return;
  document.querySelectorAll('[data-nav]').forEach(b => b.classList.toggle('on', b.dataset.nav === 'pond')); $('fishbar').classList.add('hidden'); $('fquest').classList.add('hidden');
}
function updateFishBar() {
  const F = S.fishing, sp = FISH_ALL.filter(x => !x.junk), got = sp.filter(x => F.dex[x.key]).length;
  $('fbDex').innerHTML = `${t('图鉴')} <b>${got}/${sp.length}</b>`; { const [a, b] = cards.count(); $('fbCards').innerHTML = `🃏 <b>${a}/${b}</b>`; } $('fbTotal').textContent = F.total; $('fbCoin').textContent = F.coins || 0;
  { const b = BAITS[F.bait] || BAITS.worm; $('fbBait').firstChild.textContent = b.icon + ' '; $('fbBaitN').textContent = F.bait === 'worm' ? b.name : `${b.name}×${F.inv[F.bait] || 0}`; } $('fbMute').textContent = sfx.muted ? '🔇' : '🔊'; $('fbMusic').style.opacity = sfx.music ? 1 : 0.35;
}
$('fbDex').onclick = () => openDex();
$('fbCards').onclick = () => cards.album();
$('fbMute').onclick = () => { sfx.setMuted(!sfx.muted); updateFishBar(); };
$('fbMusic').onclick = () => { sfx.setMusic(!sfx.music); updateFishBar(); toast(t(sfx.music ? '背景音乐：开' : '背景音乐：关')); };
$('fbExit').onclick = () => stopFishing();
$('fquest').onclick = () => $('fquest').classList.toggle('open');
// 大肥鱼照片：用 3D 场景拍一张，缓存
const picCache = new Map();
// 头像用静态图（3D 现拍的在手机上太糊）：AI 猫娘用斗蛐蛐同款正脸，大肥鱼用 Q 版正脸
const FACE_PIC = { ai: k => `./assets/face/ai_${k}.webp`, dafeiyu: './assets/face/dafeiyu-q.webp' };
function npcPic(f) { if (f.ai) return FACE_PIC.ai(f.ai); if (f.m3 && !f.visitor && !f.egg && !f.fry) return FACE_PIC.dafeiyu; let u = picCache.get(f); if (!u) { try { u = (pond.portrait(f, 240) || pond.snapshot(f, 200, true)).toDataURL('image/jpeg', 0.86); } catch { u = ''; } picCache.set(f, u); } return u; }
// 进钓鱼前趁大家在正常游，先给每条大肥鱼拍好照片（钓起来时再拍会是倒吊的）
function warmPics() { pond.fishes.filter(f => f.m3 && !f.visitor && !f.egg && !f.hooked && !picCache.has(f)).forEach((f, i) => setTimeout(() => !f.hooked && npcPic(f), 200 + i * 120)); }
function openDex() {
  const F = S.fishing;
  const cell = x => { const e = F.dex[x.key]; const st = x.junk ? '' : '★'.repeat(x.rar);
    return `<div class="dx ${e ? 'got' : ''}${x.rar >= 4 ? ' leg' : ''}"><img class="dxi" src="${fishThumb(x.key)}" alt=""><div class="dxn">${e ? esc(x.name) : '？？？'}</div><div class="dxs mono">${st}</div>
      <div class="dxm mono">${e ? (x.junk ? `×${e.n}` : t('×{n} · 最大 {m}cm', { n: e.n, m: e.max })) : esc(x.hint)}</div></div>`; };
  const crew = pond.fishes.filter(f => f.m3 && !f.visitor && !f.egg), ck = f => 'npc:' + (f.boss ? 'boss' : f.mine ? 'mine' : f.name), gotN = crew.filter(f => F.dex[ck(f)]).length;
  const crewCell = f => { const e = F.dex[ck(f)]; return `<div class="dx crew ${e ? 'got' : ''}${f.mine ? ' me' : ''}${f.boss ? ' leg' : ''}"><img class="dxi" src="${npcPic(f)}" alt=""><div class="dxn">${e || f.mine ? esc(NM(f)) : '？？？'}</div>
    <div class="dxm mono">${e ? t('钓过 {n} 次', { n: e.n }) : f.boss ? t('塘主很少咬钩') : esc(t('{job}组', { job: JOB(f.job) }))}</div></div>`; };
  modal(`<div class="dt mono">${t('鱼篓 · 一共钓上 {n} 次', { n: F.total })}</div><h2>${t('钓鱼图鉴')} <button class="ghost mono tankbtn" id="openTank">${t('🐠 看水缸')}</button></h2>
    ${anglerHTML()}<h3 class="mono dex-h">${t('大肥鱼图鉴 {a}/{b} · 放回去有鱼票', { a: gotN, b: crew.length })}</h3><div class="dex">${crew.map(crewCell).join('')}</div>
    <h3 class="mono dex-h">${t('鱼和蟹')}</h3><div class="dex">${FISH_ALL.filter(x => !x.junk).map(cell).join('')}</div>
    <h3 class="mono" style="margin:14px 0 6px;font-size:12px;opacity:.6">${t('杂物')}</h3><div class="dex small">${FISH_ALL.filter(x => x.junk).map(cell).join('')}</div>
    `);
  $('openTank').onclick = () => openTank();
}
// 我的水缸：每种钓到过的鱼按最大纪录的大小养一条，点水面撒饲料
let tankRAF = 0;
function openTank() {
  const F = S.fishing, got = FISH_ALL.filter(x => !x.junk && F.dex[x.key]);
  modal(`<div class="dt mono">${t('我的水缸 · {n} 种', { n: got.length })}</div><h2>${t('水缸')}</h2>
    <div class="tank" id="tank"><div class="tank-sand"></div><div class="tank-weed a"></div><div class="tank-weed b"></div><div class="tank-weed c"></div>
    ${got.length ? '' : `<div class="tank-empty mono">${t('还没钓到鱼，钓上来的鱼会按最大纪录住进来')}</div>`}<div class="tank-say mono" id="tankSay"></div></div>
    <div class="body" style="font-size:12px;opacity:.6;margin-top:8px">${t('点水面撒饲料，点鱼看它的纪录。')}<a href="#" id="backDex">${t('← 回图鉴')}</a></div>`);
  $('backDex').onclick = e => { e.preventDefault(); cancelAnimationFrame(tankRAF); openDex(); };
  const tank = $('tank'), W = tank.clientWidth, H = tank.clientHeight, food = [];
  const fish = got.map(x => { const e = F.dex[x.key], k = x.cm ? Math.min(1.5, Math.max(0.7, e.max / 32)) : 1;
    const el = document.createElement('img'); el.src = fishThumb(x.key); el.className = 'tank-f'; el.style.width = (105 * k) + 'px'; tank.appendChild(el);
    const f = { x: Math.random() * (W - 80), y: 20 + Math.random() * (H - 110), vx: (Math.random() < 0.5 ? -1 : 1) * (14 + Math.random() * 18), vy: 0, el, w: 105 * k, sp: x, e, ph: Math.random() * 6, turn: 0 };
    el.onclick = ev => { ev.stopPropagation(); const s = $('tankSay'); s.textContent = t('{name} · 最大 {m}cm · 钓过 {n} 次', { name: x.name, m: e.max, n: e.n }); s.classList.add('on'); clearTimeout(s._t); s._t = setTimeout(() => s.classList.remove('on'), 2200); f.vy = -30; };
    return f; });
  tank.onclick = ev => { const r = tank.getBoundingClientRect(); for (let i = 0; i < 5; i++) { const d = document.createElement('i'); d.className = 'tank-food'; tank.appendChild(d);
    food.push({ x: ev.clientX - r.left + (Math.random() - 0.5) * 24, y: Math.max(4, ev.clientY - r.top - 40) + Math.random() * 8, el: d }); } sfx.pop(); };
  let last = performance.now();
  const step = now => { if ($('modal').classList.contains('hidden') || !document.body.contains(tank)) return; const dt = Math.min(0.05, (now - last) / 1000); last = now;
    for (const p of food) { p.y = Math.min(H - 34, p.y + 22 * dt); p.el.style.transform = `translate(${p.x}px,${p.y}px)`; }
    for (const f of fish) { f.ph += dt;
      const cx = f.x + f.w / 2, cy = f.y + f.w * 0.3; let tgt = null, bd = 1e9; for (const p of food) { const d = Math.hypot(p.x - cx, p.y - cy); if (d < bd) { bd = d; tgt = p; } }
      if (tgt) { const sp = 70; f.vx += Math.sign(tgt.x - cx) * sp * 2 * dt; f.vy += Math.sign(tgt.y - cy) * sp * 1.5 * dt; f.vx = Math.max(-sp, Math.min(sp, f.vx)); f.vy = Math.max(-sp * 0.6, Math.min(sp * 0.6, f.vy));
        if (bd < f.w * 0.35) { tgt.el.remove(); food.splice(food.indexOf(tgt), 1); f.vy -= 10; } }
      else { f.vy *= 1 - dt * 1.5; if (Math.abs(f.vx) < 12) f.vx += Math.sign(f.vx || 1) * 10 * dt; if (Math.random() < dt * 0.15) f.vx = -f.vx; }
      f.x += f.vx * dt; f.y += (f.vy + Math.sin(f.ph * 1.7) * 4) * dt;
      if (f.x < 0) { f.x = 0; f.vx = Math.abs(f.vx); } if (f.x > W - f.w) { f.x = W - f.w; f.vx = -Math.abs(f.vx); }
      f.y = Math.max(6, Math.min(H - 40 - f.w * 0.55, f.y));
      const dir = f.vx < 0 ? -1 : 1; f.turn += (dir - f.turn) * Math.min(1, dt * 6);
      f.el.style.transform = `translate(${f.x}px,${f.y}px) scaleX(${f.turn.toFixed(3)}) rotate(${(Math.sin(f.ph * 3) * 3 - f.vy * 0.08 * dir).toFixed(2)}deg)`; }
    tankRAF = requestAnimationFrame(step); };
  cancelAnimationFrame(tankRAF); tankRAF = requestAnimationFrame(step);
}

// ───── 杂项 ─────
function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 3200); }
async function copy(text, ok) { try { await navigator.clipboard.writeText(text); toast(ok); } catch { prompt(t('复制这段：'), text); } }
setInterval(() => { $('clock').textContent = 'HKT ' + new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Hong_Kong' }); }, 1000);
// 塘主定时派单喊话
setInterval(() => { const b = pond.fishes.find(f => f.boss); if (b && Math.random() < 0.6) sayTag(b, t(['开工了开工了！', '冷气组今日单最多。', '谁在摸鱼？我看到了。', '饲料是要扣工钱的。'][Math.random() * 4 | 0])); }, 9000);

if (!checkVisit()) { if (S.fish) spawnMine(); else show('hero'); }
// 打开就是钓鱼模式（点水面直接抛竿）；朋友的探访链接除外
if (EN && S.gate && !S.reg) { delete S.gate; store.save(S); }
if (!location.hash.includes('visit=')) { startFishing(true); if (S.gate && !S.reg) showGate(); }
else if (S.fish) spawnMine(), show('visit');
window.__pond = pond; window.__fishing = fishing; window.__cards = cards;

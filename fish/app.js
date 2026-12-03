import { createPond } from './pond.js?v=15';
import { JOBS, PERSONAS, COLORS, jobOf, personaOf, diary, weekly, reply, today } from './brain.js?v=2';
import { FISH_API, LINKS } from './config.js?v=1';

const $ = id => document.getElementById(id);
const pond = createPond($('gl'));
const KEY = 'wanhelp-fish-v1';
const store = { load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } },
  save(s) { localStorage.setItem(KEY, JSON.stringify(s)); } };
let S = store.load();             // { fish, feeds:{date:n}, lastFed, chat:[] }
S.feeds ||= {}; S.chat ||= [];

$('gameLink').href = LINKS.game;
$('chatMode').textContent = FISH_API ? 'DeepSeek 驱动 · AI 生成内容' : '离线脑子 · 不联网';

// ───── 示例鱼（NPC）─────
const NPC = [
  { name: '塘主', boss: true, color: '#1F6E43', scale: 1.9, hat: true, job: 'boss', persona: 'stingy', line: '今天每条鱼都要接一单。' },
  { name: '阿鲸', color: '#5b8db8', job: 'aircon', persona: 'hard' },
  { name: '波波', color: '#7fc49a', job: 'sofa', persona: 'stubborn' },
  { name: '墨墨', color: '#2d4b5c', job: 'mic', persona: 'lazy' },
  { name: '小卷', color: '#3f8f68', job: 'clap', persona: 'hard' },
  { name: '圆圆', color: '#d9c27a', job: 'spray', persona: 'stingy' },
  { name: '胖达', color: '#1F6E43', job: 'drop', persona: 'stubborn' },
  { name: '豆豆', color: '#7fc49a', job: 'laptop', persona: 'lazy' },
];
for (const n of NPC) pond.makeFish({ ...n, hat: n.hat ?? Math.random() < 0.6, scale: n.scale || 0.95 + Math.random() * 0.25, curious: Math.random() < 0.5 });

// ───── 名牌 ─────
const tagEls = new Map();
function tagFor(f) {
  let el = tagEls.get(f); if (el) return el;
  el = document.createElement('div'); el.className = 'ft' + (f.mine ? ' mine' : '') + (f.boss ? ' boss' : '');
  $('tags').appendChild(el); tagEls.set(f, el); renderTag(f); return el;
}
function renderTag(f, say) {
  const el = tagEls.get(f); if (!el) return;
  const sub = f.boss ? '塘主 · 每日派单' : f.visitor ? '朋友的鱼 · 等你喂' : `${jobOf(f.job).label}组${f.mine ? ' · 我的鱼' : ''}`;
  el.innerHTML = `${f.name} <i>${sub}</i>${say ? `<span class="say">${say}</span>` : ''}`;
}
function sayTag(f, text, ms = 3500) { renderTag(f, text); clearTimeout(f._say); f._say = setTimeout(() => renderTag(f), ms); }
let hovered = null;
pond.hooks.frame = () => {
  const o = {};
  for (const f of pond.fishes) {
    const el = tagFor(f); pond.screenOf(f, o);
    el.style.transform = `translate(${o.x}px,${o.y - 10}px) translate(-50%,-100%)`;
    el.style.display = o.vis ? '' : 'none';
    el.classList.toggle('dim', !(f.mine || f.boss || f.visitor || f === hovered || f._say));
  }
};
const LINES = ['收工啦～', '饲料！', '今日又是打工的一天', '有人叫我？', '谢谢老板', '吃饱继续开工', '这粒最大'];
pond.hooks.onEat = f => {
  if (f.mine) { sayTag(f, ['好食！', '饱了一点', '再来一粒？', '谢谢主人'][Math.random() * 4 | 0]); updateDock(); }
  else if (f.visitor) { sayTag(f, '谢谢你！我会转告主人'); visitFed++; if (visitFed === 3) toast(`${f.name} 吃饱了。要不要也领一条？`); }
  else if (f.boss) sayTag(f, '吃我的饲料，明天多接一单。');
  else if (Math.random() < 0.5) sayTag(f, LINES[Math.random() * LINES.length | 0], 2200);
};
$('count').textContent = pond.fishes.length;

// ───── 点击：喂食 / 点鱼 ─────
let downAt = null;
$('gl').addEventListener('pointermove', e => { pond.setMouse(e.clientX, e.clientY); hovered = pond.pick(e.clientX, e.clientY); $('gl').style.cursor = hovered ? 'help' : 'pointer'; });
$('gl').addEventListener('pointerdown', e => downAt = [e.clientX, e.clientY]);
$('gl').addEventListener('pointerup', e => {
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return;
  const f = pond.pick(e.clientX, e.clientY);
  if (f) return clickFish(f);
  const p = pond.surfaceAt(e.clientX, e.clientY); if (p) feedAt(p.x, p.z);
});
function clickFish(f) {
  pond.act(f, f.boss ? 'look_around' : ['greet_01', 'wave_goodbye_01', 'bow', 'heart_pose'][Math.random() * 4 | 0], 3);
  if (f.mine) return openChat();
  if (f.boss) return sayTag(f, ['点我干嘛？去领一条鱼来打工。', '我是塘主，负责派单和扣饲料。', '想看我被打？去玩黑心渔场。'][Math.random() * 3 | 0]);
  const j = jobOf(f.job);
  sayTag(f, `我在${j.label}组，${personaOf(f.persona).label}，${['今日刚收工', '准备去开工', '在等派单'][Math.random() * 3 | 0]}。`);
}
function feedAt(x, z) {
  pond.drop(x, z);
  const d = today(); S.feeds[d] = (S.feeds[d] || 0) + 1; S.lastFed = Date.now(); store.save(S);
  $('fedToday').textContent = S.feeds[d]; updateDock();
}
$('fedToday').textContent = S.feeds[today()] || 0;

// ───── 我的鱼 ─────
let mine = null;
function spawnMine() {
  if (!S.fish) return;
  mine = pond.makeFish({ ...S.fish, mine: true, hat: true, scale: 1.15, curious: true });
  pond.setFocus(mine); $('count').textContent = pond.fishes.length;
  show('dock'); updateDock();
}
function hungerOf() {
  if (!S.lastFed) return 0.35;
  const h = (Date.now() - S.lastFed) / 36e5; return Math.max(0, 1 - h / 72);   // 72 小时饿瘪
}
function updateDock() {
  if (!S.fish) return;
  const f = S.fish, days = Math.floor((Date.now() - f.born) / 864e5) + 1;
  $('myName').textContent = f.name;
  $('myMeta').textContent = `${personaOf(f.persona).label} · ${jobOf(f.job).label}组 · 领养第 ${days} 天`;
  const h = hungerOf(); $('hunger').style.width = Math.round(h * 100) + '%';
  $('hunger').style.background = h < 0.25 ? '#d9534f' : h < 0.5 ? '#e0a23c' : '#1F6E43';
  $('hungerTxt').textContent = h < 0.05 ? '饿瘪了' : h < 0.25 ? '好饿' : h < 0.6 ? '还行' : '饱饱';
}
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
chips($('fPersona'), PERSONAS, 'persona', (b, p) => b.innerHTML = `${p.label}<small>${p.desc}</small>`);
chips($('fJob'), JOBS, 'job', (b, j) => b.innerHTML = `${j.label}${j.side ? '<small>副业</small>' : ''}`);
chips($('fColor'), COLORS, 'color', (b, c) => { b.style.background = c; b.setAttribute('aria-label', c); });

$('goAdopt').onclick = $('visitAdopt').onclick = () => { show('adopt'); setTimeout(() => $('fName').focus(), 50); };
$('cancelAdopt').onclick = () => show(visitor ? 'visit' : 'hero');
$('doAdopt').onclick = () => {
  const name = $('fName').value.trim().replace(/[<>&"]/g, '') || ['阿肥', '肥仔', '鼓鼓', '团团'][Math.random() * 4 | 0];
  S = { fish: { name, persona: form.persona, job: form.job, color: form.color, born: Date.now() }, feeds: S.feeds || {}, chat: [], lastFed: S.lastFed };
  store.save(S); spawnMine();
  setTimeout(() => sayTag(mine, `我是${name}！明天开始去${jobOf(form.job).label}组打工。`, 5000), 900);
  toast('它游进鱼塘了。点它可以聊天，点水面可以喂。');
};
$('release').onclick = () => {
  if (!confirm(`真的放生 ${S.fish.name}？日记和聊天记录会一起清掉。`)) return;
  pond.removeFish(mine); tagEls.get(mine)?.remove(); mine = null; pond.setFocus(null);
  S = { feeds: {}, chat: [] }; store.save(S); show('hero'); $('count').textContent = pond.fishes.length;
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
  if (!S.fish) return;
  $('chat').classList.remove('hidden'); $('chatName').textContent = S.fish.name;
  if (!S.chat.length) S.chat.push({ who: 'fish', text: `我是${S.fish.name}，在${jobOf(S.fish.job).label}组打工。想问什么？` });
  drawChat(); $('chatIn').focus();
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
  const [ans] = await Promise.all([reply(S.fish, S.chat.map(m => ({ role: m.who === 'me' ? 'user' : 'assistant', content: m.text })), msg), new Promise(r => setTimeout(r, 500))]);
  typing.remove(); S.chat.push({ who: 'fish', text: ans }); S.chat = S.chat.slice(-60); store.save(S); addMsg('fish', ans);
  mine && sayTag(mine, ans.length > 26 ? ans.slice(0, 26) + '…' : ans);
};
document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => $(b.dataset.close).classList.add('hidden'));
$('modal').onclick = e => { if (e.target === $('modal')) $('modal').classList.add('hidden'); };

// ───── 日记 / 周报 / 分享卡 ─────
function modal(html) { $('modalBody').innerHTML = html; $('modal').classList.remove('hidden'); }
function openDiary() {
  const d = diary(S.fish, S.feeds[today()] || 0);
  modal(`<div class="dt mono">${d.date} · ${S.fish.name}的${d.title}</div><h2>今日收工</h2><div class="body">${esc(d.text)}</div>
    <div class="row"><button class="cta" id="mkDiary">生成分享卡<span>↓</span></button></div>`);
  $('mkDiary').onclick = () => shareCard('打工日记', d.date, d.text);
}
function openWeek() {
  const w = weekly(S.fish, S.feeds);
  const text = `本周出勤 ${w.shifts} 班，被你喂了 ${w.total} 次（${w.days} 天有来看我）。\n本周人格：${w.tag}。\n下周继续去${jobOf(S.fish.job).label}组打工。`;
  modal(`<div class="dt mono">近 7 天 · ${S.fish.name}</div><h2>本周打工报告</h2>
    <div class="stats"><div><b>${w.shifts}</b><span class="mono">出勤班次</span></div><div><b>${w.total}</b><span class="mono">被喂次数</span></div><div><b>${w.tag}</b><span class="mono">本周人格</span></div></div>
    <div class="body">${esc(text)}</div><div class="row"><button class="cta" id="mkWeek">生成分享卡<span>↓</span></button></div>`);
  $('mkWeek').onclick = () => shareCard('本周打工报告', today(), text);
}
const esc = s => s.replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]));

const QIMG = new Image(); QIMG.src = './assets/dafeiyu-go.webp';
function shareCard(title, date, text) {
  const W = 1080, H = 1440, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = '#eef3ee'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#fff'; round(g, 60, 60, W - 120, H - 120, 18); g.fill();
  g.fillStyle = '#C9F55A'; g.fillRect(60, 60, W - 120, 12);
  g.fillStyle = '#17201A'; g.font = '800 54px -apple-system,"PingFang HK",sans-serif'; g.fillText('Wanhelp 鱼塘', 110, 170);
  g.font = '28px Menlo,monospace'; g.globalAlpha = .6; g.fillText(`${date} · ${title}`, 110, 220); g.globalAlpha = 1;
  if (mine) { const snap = pond.snapshot(mine, 560); g.save(); round(g, 260, 260, 560, 560, 280); g.clip(); g.drawImage(snap, 260, 260); g.restore();
    g.strokeStyle = '#C9F55A'; g.lineWidth = 10; round(g, 260, 260, 560, 560, 280); g.stroke(); }
  g.fillStyle = '#17201A'; g.font = '800 64px -apple-system,"PingFang HK",sans-serif'; g.textAlign = 'center';
  g.fillText(S.fish.name, W / 2, 910);
  g.font = '30px Menlo,monospace'; g.globalAlpha = .65; g.fillText(`${personaOf(S.fish.persona).label} · ${jobOf(S.fish.job).label}组`, W / 2, 960); g.globalAlpha = 1;
  g.textAlign = 'left'; g.font = '34px -apple-system,"PingFang HK",sans-serif'; let y = 1040;
  for (const para of text.split('\n')) for (const line of wrap(g, para, W - 240)) { g.fillText(line, 120, y); y += 54; }
  if (QIMG.complete && QIMG.naturalWidth) g.drawImage(QIMG, 736, 566, 198, 266);
  g.fillStyle = '#C9F55A'; round(g, 110, H - 200, W - 220, 90, 45); g.fill();
  g.fillStyle = '#17201A'; g.font = '700 32px -apple-system,"PingFang HK",sans-serif'; g.textAlign = 'center';
  g.fillText('领一条会打工的大肥鱼 → Wanhelp 鱼塘', W / 2, H - 143);
  const url = c.toDataURL('image/png');
  modal(`<div class="dt mono">长按或点下载保存，发小红书 / IG / 朋友圈</div><h2>${esc(title)}分享卡</h2><img src="${url}" alt="分享卡">
    <div class="row"><a class="cta" href="${url}" download="${esc(S.fish.name)}-${date}.png">下载图片<span>↓</span></a><button class="ghost mono" id="cpLink">复制鱼塘链接</button></div>`);
  $('cpLink').onclick = () => copy(location.origin + location.pathname, '链接已复制');
}
function round(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function wrap(g, s, max) { const out = []; let line = ''; for (const ch of s) { if (g.measureText(line + ch).width > max) { out.push(line); line = ch; } else line += ch; } out.push(line); return out; }

// ───── 求救卡：朋友打开链接就能帮喂 ─────
const enc = o => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/=+$/, '');
const dec = s => JSON.parse(decodeURIComponent(escape(atob(s))));
$('sos').onclick = () => {
  const f = S.fish; const link = location.origin + location.pathname + '#visit=' + enc({ n: f.name, c: f.color, j: f.job, p: f.persona });
  modal(`<div class="dt mono">发给朋友：不用注册，点开就能帮你喂</div><h2>${esc(f.name)}的求救卡</h2>
    <div class="body">「我是${esc(f.name)}，在${jobOf(f.job).label}组打工，主人好久没喂我了。路过的话撒点饲料吧！」</div>
    <div class="row"><button class="cta" id="cpSos">复制求救链接<span>⧉</span></button></div>`);
  $('cpSos').onclick = () => copy(`${f.name}饿了，帮我喂一下它：${link}`, '求救链接已复制，去发给朋友');
};
let visitor = null, visitFed = 0;
function checkVisit() {
  const m = location.hash.match(/visit=([\w+/]+)/); if (!m) return false;
  try {
    const v = dec(m[1]); const name = String(v.n || '鱼').slice(0, 8).replace(/[<>&"]/g, '');
    visitor = pond.makeFish({ name, color: /^#[0-9a-f]{6}$/i.test(v.c) ? v.c : '#1F6E43', job: jobOf(v.j).key, persona: personaOf(v.p).key, hat: true, scale: 1.1, visitor: true, curious: true });
    pond.setFocus(visitor); $('count').textContent = pond.fishes.length;
    $('visitTitle').textContent = `${name}饿了`; $('visitText').textContent = `${name}在${jobOf(v.j).label}组打工，主人发来求救。点水面撒点饲料，帮它吃一顿。`;
    show('visit'); setTimeout(() => sayTag(visitor, '有人来了！我好饿……', 5000), 1200);
    return true;
  } catch { return false; }
}

// ───── 直播间（筹备中）─────
document.querySelectorAll('[data-nav]').forEach(b => b.onclick = () => {
  if (b.dataset.nav !== 'live') return;
  modal(`<div class="dt mono">筹备中 · 还没开播</div><h2>鱼塘直播间</h2>
    <div class="body">计划中的玩法：</div>
    <ul><li>塘主大肥鱼开播，在直播里玩《黑心渔场》，AI 自己钓鱼、砍价、骂员工</li>
    <li>弹幕投票决定鱼塘明天去哪个组打工，结果写进大家第二天的日记</li>
    <li>弹幕可以「放螃蟹」「涨价」，直接改游戏</li></ul>
    <div class="body" style="font-size:13px;opacity:.6">直播内容由 AI 生成，开播时间定了会在这里公布。</div>
    <div class="row"><a class="cta" href="${LINKS.game}" target="_blank" rel="noopener">先去玩黑心渔场<span>↗</span></a></div>`);
});

// ───── 杂项 ─────
function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 3200); }
async function copy(text, ok) { try { await navigator.clipboard.writeText(text); toast(ok); } catch { prompt('复制这段：', text); } }
setInterval(() => { $('clock').textContent = 'HKT ' + new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Hong_Kong' }); }, 1000);
// 塘主定时派单喊话
setInterval(() => { const b = pond.fishes.find(f => f.boss); if (b && Math.random() < 0.6) sayTag(b, ['开工了开工了！', '冷气组今日单最多。', '谁在摸鱼？我看到了。', '饲料是要扣工钱的。'][Math.random() * 4 | 0]); }, 9000);

if (!checkVisit()) { if (S.fish) spawnMine(); else show('hero'); }
else if (S.fish) spawnMine(), show('visit');
window.__pond = pond;

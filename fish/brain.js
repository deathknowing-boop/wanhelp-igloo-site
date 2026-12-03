// 鱼的脑子：离线版（模板＋规则，零成本）。config.js 里填了 FISH_API 就改走大模型。
import { FISH_API } from './config.js';

export const JOBS = [
  { key: 'aircon', label: '冷气清洗', verb: '洗冷气', place: '一部分体机', thing: '隔尘网', side: false },
  { key: 'sofa', label: '家具安装', verb: '装家具', place: '一个衣柜', thing: '螺丝', side: false },
  { key: 'drop', label: '水电急修', verb: '通渠', place: '厨房的去水位', thing: '扳手', side: false },
  { key: 'lamp', label: '灯具安装', verb: '装灯', place: '客厅吊灯', thing: '电线', side: false },
  { key: 'spray', label: '家居清洁', verb: '执屋', place: '一间退租的房', thing: '喷壶', side: false },
  { key: 'mic', label: '配音', verb: '录旁白', place: '一条广告', thing: '话筒', side: true },
  { key: 'clap', label: '视频剪辑', verb: '剪片', place: '一条 Vlog', thing: '时间线', side: true },
  { key: 'laptop', label: 'AI 开发', verb: '写代码', place: '一个小程序', thing: 'bug', side: true },
];
export const PERSONAS = [
  { key: 'stingy', label: '抠门', desc: '一分钱掰两半花' },
  { key: 'stubborn', label: '嘴硬', desc: '输了也说是战术' },
  { key: 'hard', label: '卷王', desc: '一天想接三单' },
  { key: 'lazy', label: '摸鱼', desc: '本鱼就是来摸的' },
];
export const COLORS = ['#1F6E43', '#3f8f68', '#7fc49a', '#2d4b5c', '#5b8db8', '#d9c27a'];

export const jobOf = k => JOBS.find(j => j.key === k) || JOBS[0];
export const personaOf = k => PERSONAS.find(p => p.key === k) || PERSONAS[0];

// 稳定随机：同一天同一条鱼写出来的东西一样
function seeded(str) { let h = 2166136261; for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 10000) / 10000; }; }
const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
export const today = (d = new Date()) => d.toLocaleDateString('sv-SE', { timeZone: 'Asia/Hong_Kong' });

const TONE = {
  stingy: { tail: ['今日饭钱省了两粒饲料，开心。', '老板说要请饮茶，我决定打包。', '算了一下，今日净赚三粒饲料。'],
    hi: ['来啦？先说好，聊天不收钱，喂食另计。', '你来得正好，我刚算完账。'], idk: ['这个我不懂，但听起来要花钱，先不了。', '能不能讲点省钱的？'] },
  stubborn: { tail: ['今日有点小失误，但那是战术性失误。', '有人说我游得慢，我那是在观察水流。', '虽然被师傅笑了，但我觉得我做得对。'],
    hi: ['哼，我才没有等你。', '你终于来了，我刚刚完全没在发呆。'], idk: ['这题我会，只是现在不想答。', '我本来就知道，只是想听你先讲。'] },
  hard: { tail: ['明天我要接两单！不，三单！', '今日效率比昨日高一成，继续卷。', '收工前我又自己复盘了一次流程。'],
    hi: ['在！今天有什么活？', '我刚收工，随时可以再开一单！'], idk: ['这个我不熟，但我可以学！', '记下了，收工后去查。'] },
  lazy: { tail: ['今日摸了四次鱼，被老板发现一次。', '其实我大部分时间在荷叶下面睡觉。', '明天的事，明天的鱼会处理。'],
    hi: ['……嗯？你叫我？我刚醒。', '来了来了，先让我游完这个圈。'], idk: ['好难，听不懂，我继续睡了。', '这个问题留给明天的我。'] },
};

const EVENTS = {
  aircon: ['拆开隔尘网，里面的灰可以砌一座城堡', '风轮洗完转起来，整间屋都静了', '客户问点解冷气有怪味，我指了指隔尘网'],
  sofa: ['说明书第 7 步和第 8 步顺序印反了', '多出一粒螺丝，全组鱼研究了十分钟', '装好的衣柜，门一关就很顺'],
  drop: ['渠里捞出一只袜子，客户说不是他的', '水一冲就顺了，客户鼓掌', '我第一次知道去水位可以塞成这样'],
  lamp: ['吊灯比想象中重，我叫了只大鱼一起抬', '开关一按就亮，那一秒很有成就感', '灯罩里面住了三只小飞虫'],
  spray: ['退租执屋，抽油烟机比我还油', '玻璃擦完，客户以为窗是开的', '床底找到一盒去年的月饼'],
  mic: ['录了十二条，第一条最好', '客户说要「温暖但有力」，我想了一个下午', '粤语版比普通话版多录了三次'],
  clap: ['把四十分钟素材剪成六十秒', '客户说要「有感觉」，我加了慢镜头', '导出进度条卡在 99% 半小时'],
  laptop: ['修了一个 bug，又生出两个', '小程序终于跑起来，按钮会动了', '客户说「改个颜色就好」，改了一晚'],
};

export function diary(fish, feedsToday = 0, d = new Date()) {
  const r = seeded(fish.name + today(d)); const j = jobOf(fish.job), tone = TONE[fish.persona] || TONE.stingy;
  const hours = 2 + Math.floor(r() * 4), mood = feedsToday > 2 ? '吃得很饱' : feedsToday > 0 ? '吃了几粒' : '肚子空空';
  const lines = [
    `今日接了一单：去${j.place}${j.verb}，做了 ${hours} 个钟。`,
    `${pick(r, EVENTS[j.key])}。`,
    feedsToday ? `收工回塘，你喂了我 ${feedsToday} 次，${mood}。` : `收工回塘，${mood}，你今日还没喂我。`,
    pick(r, tone.tail),
  ];
  return { date: today(d), title: pick(r, ['打工日记', '收工记录', '今日报告']), text: lines.join('\n') };
}

export function weekly(fish, feeds) {
  const days = Object.keys(feeds).filter(k => k >= today(new Date(Date.now() - 6 * 864e5))).length;
  const total = Object.entries(feeds).filter(([k]) => k >= today(new Date(Date.now() - 6 * 864e5))).reduce((s, [, v]) => s + v, 0);
  const r = seeded(fish.name + 'w' + today());
  const tag = { stingy: '省钱鱼', stubborn: '嘴硬鱼', hard: '卷王鱼', lazy: '摸鱼大师' }[fish.persona];
  return { days, total, shifts: 5 + Math.floor(r() * 3), tag };
}

// ───── 聊天 ─────
const RULES = [
  [/你好|hi|hello|哈喽|在吗|喂/i, (f, t) => pick(Math.random, t.hi)],
  [/饿|吃|喂|饲料/, () => pick(Math.random, ['饿！点一下水面就有饲料掉下来。', '我闻到饲料的味道了，在哪在哪？'])],
  [/今日|今天|做咗|做了|做乜|咩|收工|日记/, f => { return diary(f, 0).text.split('\n').slice(0, 2).join('\n'); }],
  [/工作|打工|接单|上班|做什么|干嘛/, f => { const j = jobOf(f.job); return `我在 Wanhelp ${j.label}${j.side ? '接单' : '组'}打工，专门${j.verb}。${j.side ? '你会这个的话，也可以在 Wanhelp App 接单。' : '家里要' + j.verb + '的话，在 Wanhelp App 发需求，师傅报价，你自己拣。'}`; }],
  [/价|钱|多少|贵|便宜|报价/, () => '价钱要看具体情况，我是鱼，报不准。在 Wanhelp App 发需求，师傅会直接报价给你比较。'],
  [/冷气|空调/, () => '冷气最好夏天前洗一次，隔尘网可以自己先拆出来冲水。整部机拆洗就交给师傅。'],
  [/漏水|渠塞|塞|跳掣|水电/, () => '先关总水掣或者电掣，拍几张相，再在 App 发需求。涉及电的不要自己拆，叫持牌师傅。'],
  [/装|衣柜|床|家具|宜家|IKEA/i, () => '家具安装最怕说明书印错，所以我们会带齐工具。在 App 写清楚型号和数量，报价会准啲。'],
  [/清洁|执屋|退租|开荒/, () => '退租执屋按面积同时数报价，先影几张相放上 App，师傅心里有数。'],
  [/直播|B站|b站|视频/, () => '鱼塘直播间正在筹备：弹幕可以决定我们明天打什么工。关注页面下面的消息。'],
  [/游戏|渔场|玩/, () => '想玩的话，页面下面有《大肥鱼的黑心渔场》，可以去给塘主打工（她很抠）。'],
  [/名字|你是谁|叫什么/, f => `我叫${f.name}，是一条${personaOf(f.persona).label}的打工鱼。`],
  [/爱|喜欢|可爱/, () => pick(Math.random, ['鱼脸红了。', '再说一次，我录下来。'])],
  [/累|辛苦|休息/, f => f.persona === 'lazy' ? '累？我一直都在休息。' : '收工就睡，明天又是一条好鱼。'],
];

export function localReply(fish, msg) {
  const tone = TONE[fish.persona] || TONE.stingy;
  for (const [re, fn] of RULES) if (re.test(msg)) return fn(fish, tone);
  return pick(Math.random, tone.idk);
}

export async function reply(fish, history, msg) {
  if (!FISH_API) return localReply(fish, msg);
  try {
    const j = jobOf(fish.job), p = personaOf(fish.persona);
    const res = await fetch(FISH_API, { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ fish: { name: fish.name, job: j.label, persona: p.label + '：' + p.desc }, history: history.slice(-8), msg: msg.slice(0, 200) }) });
    if (!res.ok) throw 0; const d = await res.json(); return d.reply || localReply(fish, msg);
  } catch { return localReply(fish, msg); }
}

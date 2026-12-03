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
  { key: 'shy', label: '社恐', desc: '被看久了会脸红' },
  { key: 'drama', label: '戏精', desc: '一点小事演三集' },
];
// 性格的作息和脾气：几点睡、几点起；才艺多不多；碰尾巴有多气
export const TRAITS = {
  stingy: { sleep: [23, 6.5], talent: 1, temper: 1 },
  stubborn: { sleep: [23.5, 7], talent: 1, temper: 1.5 },
  hard: { sleep: [0.5, 6], talent: 1.2, temper: 1 },
  lazy: { sleep: [22, 8.5], talent: 0.6, temper: 0.5 },
  shy: { sleep: [22.5, 7], talent: 0.4, temper: 0.8 },
  drama: { sleep: [23.5, 7.5], talent: 2, temper: 1.3 },
};
// 性格专属反应（一半概率替换通用台词）
export const PTOUCH = {
  stingy: { head: ['摸头免费，喂食收费', '摸一下抵一粒饲料哦'], body: ['戳肚子要收钱的', '肚子里只有省下来的饲料'], tail: ['碰尾巴罚三粒饲料！', '这条尾巴很贵的'], grab: '放下来！飞行要收费的！', dizzy: '晕……晕了也要记账……' },
  stubborn: { head: ['我才没有很喜欢被摸头', '哼……再摸一下也不是不行'], body: ['我一点都不怕痒（抖）', '不痒，完全不痒'], tail: ['我是故意让你碰到的', '尾巴是战术性摆在那里的'], grab: '我本来就想飞，不是你拎的', dizzy: '我没晕，是世界在转' },
  hard: { head: ['摸完头我要去接下一单了', '充电完成！'], body: ['别戳了，我在想报价', '戳完记得给好评'], tail: ['尾巴是用来加速的！', '别挡我开工'], grab: '放我下来，单还没接完！', dizzy: '晕着也能干活……吧' },
  lazy: { head: ['摸着摸着就困了', '再摸我就睡着了'], body: ['肚子是用来躺的', '戳我也不起来'], tail: ['尾巴懒得动', '碰吧，我懒得生气'], grab: '好啊，反正我也懒得游', dizzy: '晕了正好睡一觉' },
  shy: { head: ['（脸红到冒泡）', '唔……谢、谢谢'], body: ['不、不要戳……', '（缩成一团）'], tail: ['呀！', '（躲到水草后面）'], grab: '好多人在看……放我下来……', dizzy: '（晕得说不出话）' },
  drama: { head: ['这是我鱼生最幸福的一刻！', '我要把这一下写进回忆录'], body: ['啊——我受伤了——（倒）', '你戳中了我的心！'], tail: ['尾巴！我的尾巴！！我不行了', '这份仇我记三集'], grab: '我飞起来了！我是天空的鱼！', dizzy: '我看到了……太奶……' },
};
export const STAGES = [
  { key: 'egg', label: '鱼蛋', xp: 0, scale: 1.4 },
  { key: 'fry', label: '鱼苗', xp: 0, scale: 0.6 },
  { key: 'teen', label: '小肥鱼', xp: 30, scale: 0.85 },
  { key: 'adult', label: '大肥鱼', xp: 100, scale: 1.15 },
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
  shy: { tail: ['今日跟客户讲了一句话，紧张到冒了一串泡泡。', '收工后躲在水草里，终于可以放松了。', '其实我很想跟大家玩，只是不知道怎么开口。'],
    hi: ['……你、你好。', '（从水草后面探出头）你来了啊。'], idk: ['这个……我不太会……对不起。', '可以问简单一点的吗……'] },
  drama: { tail: ['今日是我鱼生中最跌宕起伏的一天，没有之一。', '如果把今天拍成剧，至少要拍三集。', '我决定原谅今天所有的委屈，因为我是一条大度的鱼。'],
    hi: ['你终于来了！我等你等到水都凉了！', '命运让我们再次相遇！'], idk: ['这个问题……太深奥了，我需要一个人静静。', '你这样问，我的心好乱。'] },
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

// 日记：打工的事＋今天真的发生过的互动（log）＋成长里程碑
// log: { head, body, tail, dizzy, splash, chat, talent, woke, friend, grow: ['fry'|'teen'|'adult'] }
export function diary(fish, feedsToday = 0, d = new Date(), log = {}, stage = 'adult', owner = '你') {
  const r = seeded(fish.name + today(d)); const j = jobOf(fish.job), tone = TONE[fish.persona] || TONE.stingy;
  const hours = 2 + Math.floor(r() * 4), mood = feedsToday > 2 ? '吃得很饱' : feedsToday > 0 ? '吃了几粒' : '肚子空空';
  const P = fish.persona, lines = [];
  const g = log.grow || [];
  if (g.includes('fry')) lines.push(pick(r, ['今天我从蛋里出来了！第一眼看到的是' + owner + '。', '咔嚓一声，我孵出来了。水好凉，世界好大。']));
  if (g.includes('teen')) lines.push('今天照水面，发现自己长大了一圈，变成小肥鱼了！');
  if (g.includes('adult')) lines.push(pick(r, ['今天正式长成大肥鱼！可以独立接单了。', '我长成大肥鱼了，帽子终于戴得稳了。']));
  if (stage === 'egg') lines.push('我还在蛋里，听得到外面有人敲蛋壳。');
  else if (stage === 'fry') lines.push(`今日跟着${j.label}组的师傅见习，帮忙递${j.thing}。`);
  else { lines.push(`今日接了一单：去${j.place}${j.verb}，做了 ${hours} 个钟。`); lines.push(`${pick(r, EVENTS[j.key])}。`); }
  lines.push(feedsToday ? `收工回塘，${owner}喂了我 ${feedsToday} 次，${mood}。` : `收工回塘，${mood}，${owner}今日还没喂我。`);
  const ev = [];
  if (log.head) ev.push(log.head >= 5 ? `${owner}摸了我 ${log.head} 次头，${P === 'stubborn' ? '我勉强接受了' : P === 'shy' ? '脸红了一整天' : '头发都乱了，但很开心'}` : `${owner}摸了我 ${log.head} 次头`);
  if (log.body) ev.push(`肚子被戳了 ${log.body} 次${P === 'drama' ? '，伤势严重' : ''}`);
  if (log.tail) ev.push(`尾巴被碰了 ${log.tail} 次${P === 'stingy' ? '，按规矩要罚饲料' : P === 'lazy' ? '，懒得记仇' : '，记仇中'}`);
  if (log.dizzy) ev.push(`被拎起来甩晕了 ${log.dizzy} 次${P === 'drama' ? '，差点看到太奶' : '，现在还有点晕'}`);
  else if (log.splash) ev.push(`被拎出水面又噗通掉回去 ${log.splash} 次`);
  if (log.caught) ev.push(`被主人用鱼竿钓上来了${log.caught > 1 ? ` ${log.caught} 次` : ''}${P === 'drama' ? '，这是我鱼生最大的背叛' : P === 'stingy' ? '，饵还挺好吃，不亏' : '，吓得鳞都竖起来了'}`);
  else if (log.catch) ev.push(`看主人钓鱼，钓上来 ${log.catch} 次${log.freed ? `，放生了 ${log.freed} 条，主人人真好` : ''}`);
  if (log.talent) ev.push(P === 'shy' ? '鼓起勇气给大家表演了一下' : `给全塘表演了 ${log.talent} 次才艺`);
  if (log.chat) ev.push(`跟${owner}聊了 ${log.chat} 句`);
  if (log.woke) ev.push(`半夜被吵醒 ${log.woke} 次${P === 'lazy' ? '，非常不满' : ''}`);
  if (log.friend) ev.push(`有 ${log.friend} 位路过的朋友喂了我`);
  if (log.learn) ev.push(`${owner}跟我讲了 ${log.learn} 件自己的事，我记在小本本上了`);
  if (ev.length) lines.push('今天还发生了：' + ev.join('；') + '。');
  lines.push(pick(r, tone.tail));
  return { date: today(d), title: pick(r, ['打工日记', '收工记录', '今日报告']), text: lines.join('\n') };
}

export function weekly(fish, feeds) {
  const days = Object.keys(feeds).filter(k => k >= today(new Date(Date.now() - 6 * 864e5))).length;
  const total = Object.entries(feeds).filter(([k]) => k >= today(new Date(Date.now() - 6 * 864e5))).reduce((s, [, v]) => s + v, 0);
  const r = seeded(fish.name + 'w' + today());
  const tag = { stingy: '省钱鱼', stubborn: '嘴硬鱼', hard: '卷王鱼', lazy: '摸鱼大师', shy: '害羞鱼', drama: '戏精鱼' }[fish.persona] || '打工鱼';
  return { days, total, shifts: 5 + Math.floor(r() * 3), tag };
}

// ───── 聊天 ─────
const RULES = [
  [/想死|不想活|自杀|轻生|结束生命/, () => '你这样说我好担心……先抱抱你。可以打撒玛利亚防止自杀会 2389 2222，有真人陪你聊，我也一直在塘里等你。'],
  [/病了|生病|住院|不舒服|发烧|感冒|头痛|肚痛/, () => pick(Math.random, ['要好好休息、多喝水，不舒服就去看医生。我在塘里给你吐泡泡打气！', '快去休息！病好了再来喂我，我等你。'])],
  [/不开心|难过|好累|心情不好|压力|烦/, () => pick(Math.random, ['摸摸你的头（用鳍）。要不要喂我几粒饲料，看我吃东西会开心一点？', '辛苦了。累的话先休息，鱼塘一直在这里。'])],
  [/你好|hi|hello|哈喽|在吗|喂/i, (f, t) => pick(Math.random, t.hi)],
  [/再见|拜拜|bye/i, () => pick(Math.random, ['拜拜！明天记得来喂我。', '再见～我会在塘里等你。'])],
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

// ───── 记忆：从你的话里记下关于你的事（只存在这台设备）─────
// 返回 { k, v, say }：k 是种类，v 是内容；同种类的新说法会覆盖旧的（喜欢/讨厌可以记多条）
const FACT_RULES = [
  [/我(?:叫|的名字是)([\u4e00-\u9fa5A-Za-z]{1,6})/, 'name', v => `记住了，你叫${v}！`],
  [/我(?:最)?(?:喜欢|爱)(?:吃|喝|看|玩|听)?([^，。！？,.!?]{1,10})/, 'like', v => `原来你喜欢${v}，我记下了！`],
  [/我(?:不喜欢|讨厌|怕)([^，。！？,.!?]{1,10})/, 'dislike', v => `知道了，你不喜欢${v}，我不提。`],
  [/我(?:住在|住喺)([\u4e00-\u9fa5]{2,6})/, 'live', v => `${v}啊，我记住了。`],
  [/我(?:是一?个?|做)([\u4e00-\u9fa5]{2,6}?)(?:的)?(?:$|[，。！,.!])/, 'job', v => `${v}好厉害！我记住了。`],
  [/我(?:养了|有一?[只条个]?)(猫|狗|仓鼠|兔子|鹦鹉|乌龟|鱼)/, 'pet', v => `你也养了${v}！下次带它来塘边玩。`],
  [/我(?:的)?生日(?:是|在)?([0-9一二三四五六七八九十]{1,2}月[0-9一二三四五六七八九十]{1,3}[日号]?)/, 'bday', v => `${v}！我会记得给你庆祝。`],
];
const MULTI = new Set(['like', 'dislike']);
export function learnFact(msg) {
  if (/\d{6,}|@|电话|手机号|身份证/.test(msg)) return null;   // 不记号码、邮箱、证件
  for (const [re, k, say] of FACT_RULES) { const m = msg.match(re); if (m) { const v = m[1].trim(); if (v && !/你|它|什么|啥/.test(v)) return { k, v, say: say(v) }; } }
  return null;
}
export function addFact(list = [], f) {
  const out = list.filter(x => !(x.k === f.k && (!MULTI.has(f.k) || x.v === f.v)));
  out.push({ k: f.k, v: f.v, t: Date.now() }); return out.slice(-12);
}
const FACT_TXT = { name: v => `你叫${v}`, like: v => `你喜欢${v}`, dislike: v => `你不喜欢${v}`, live: v => `你住在${v}`, job: v => `你是${v}`, pet: v => `你养了${v}`, bday: v => `你的生日是${v}` };
export const factText = f => (FACT_TXT[f.k] || (v => v))(f.v);

// ctx：{ stage, mood, aff, energy, owner, days, mem:[], diary, hour, asleep }
export function localReply(fish, msg, ctx = {}) {
  const tone = TONE[fish.persona] || TONE.stingy, o = ctx.owner || '你', mem = ctx.mem || [];
  const fact = learnFact(msg); if (fact) return fact.say;
  if (/记得|还记得|认得|记住.*什么/.test(msg)) {
    if (!mem.length) return `我记得${o}每次都来喂我！不过你还没跟我讲过你的事，讲讲嘛。`;
    return `当然记得！${mem.slice(-3).map(factText).join('，')}。`;
  }
  if (/几岁|多大|年纪|几天/.test(msg)) return `我被领养 ${ctx.days || 1} 天了，现在是${{ fry: '鱼苗', teen: '小肥鱼', adult: '大肥鱼' }[ctx.stage] || '大肥鱼'}。`;
  if (/心情|开心吗|高兴吗|怎么样|还好吗/.test(msg)) return ctx.mood > 75 ? '超开心！今天想给全塘表演。' : ctx.mood > 50 ? '还不错，再摸摸头会更好。' : '有点闷闷的……你陪我一下就好了。';
  if (/喜欢我吗|爱我吗|我们.*熟/.test(msg)) return ctx.aff >= 70 ? `最喜欢${o}了！` : ctx.aff >= 35 ? '嗯……挺喜欢的，多来看我就更喜欢。' : '我们才刚认识嘛，多来喂我几次再说。';
  if (/晚安|睡觉|去睡/.test(msg)) return pick(Math.random, [`晚安${o}，明天见！`, '我也要去荷叶下面睡了，晚安～']);
  if (/早安|早晨|早上好/.test(msg)) return ctx.energy > 60 ? '早晨！今天精神满满，准备开工！' : '早……（还没醒透）';
  if (/跳舞|跳个舞/.test(msg)) return '看好了，给你跳一段！';
  if (/唱歌|唱首|唱个/.test(msg)) return '🎵 啦啦啦～打工好快乐～';
  if (/比心|爱心/.test(msg)) return '比心！♥';
  for (const [re, fn] of RULES) if (re.test(msg)) return fn(fish, tone);
  // 偶尔提起记得的事
  const like = mem.filter(x => x.k === 'like'); if (like.length && Math.random() < 0.3) return `说起来，${o}不是喜欢${pick(Math.random, like).v}吗？今天有没有去？`;
  if (ctx.stage === 'fry') return pick(Math.random, ['我还小，听不太懂……可以再讲简单一点吗？', '咕噜？（歪头）']);
  return pick(Math.random, tone.idk);
}

// 聊天里点的动作：返回要播的动作名
export function chatAct(msg) {
  if (/跳舞|跳个舞/.test(msg)) return 'dance_01';
  if (/唱歌|唱首|唱个/.test(msg)) return 'sing_01';
  if (/比心|爱心/.test(msg)) return 'heart_pose';
  if (/再见|拜拜|bye/i.test(msg)) return 'wave_goodbye_01';
  if (/你好|哈喽|hello|hi\b/i.test(msg)) return 'greet_01';
  if (/哈哈|好笑|笑死/.test(msg)) return 'laugh_01';
  return null;
}

// 返回 { text, ai, limited }
export async function reply(fish, history, msg, ctx = {}) {
  const local = () => ({ text: localReply(fish, msg, ctx), ai: false });
  if (!FISH_API || learnFact(msg)) return local();   // 记事的话本地就能答，不花钱
  try {
    const j = jobOf(fish.job), p = personaOf(fish.persona);
    const res = await fetch(FISH_API, { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ fish: { name: fish.name, job: j.label, persona: p.label + '：' + p.desc, stage: ctx.stage, mood: Math.round(ctx.mood), aff: Math.round(ctx.aff),
        energy: ctx.energy > 60 ? '充足' : ctx.energy > 30 ? '一般' : '很困', owner: ctx.owner, days: ctx.days, time: ctx.time },
        memory: (ctx.mem || []).map(factText), diary: ctx.diary, history: history.slice(-8), msg: msg.slice(0, 200) }) });
    if (res.status === 429) return { ...local(), limited: true };
    if (!res.ok) throw 0; const d = await res.json(); return d.reply ? { text: d.reply, ai: true } : local();
  } catch { return local(); }
}

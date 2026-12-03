// Wanhelp 鱼塘 · 大肥鱼聊天代理（Cloudflare Worker）
// 作用：网页把鱼的状态和你的话发过来 → 这里拼人设提示词 → 调 DeepSeek → 过滤后返回一句话。
// Key 只放在 Worker 的 secret 里，网页拿不到。
//
// 需要的配置（部署步骤见同目录 README.md）：
//   secret  DEEPSEEK_KEY     DeepSeek API Key（必填）
//   KV      FISH_KV          计数用（可选；不绑就只在单个实例内存里计数，不够严）
//   vars    ALLOW_ORIGINS    允许的网页来源，逗号分隔（默认见下）
//           DAILY_LIMIT      全站每天最多调几次 DeepSeek（默认 1500，约几块钱人民币封顶）
//           PER_IP_LIMIT     每个 IP 每天最多几次（默认 40）
//           MODEL            默认 deepseek-chat

const DEF_ORIGINS = 'https://deathknowing-boop.github.io,http://localhost:8731,http://127.0.0.1:8731';
const mem = new Map();   // 没绑 KV 时的兜底计数

// 进出两道过滤：命中就不调模型 / 不放出去。只拦明显不该在一只打工鱼嘴里出现的东西。
const BLOCK = /习近平|共产党|六四|天安门事件|法轮|台独|港独|藏独|疆独|反送中|光复香港|时代革命|色情|约炮|裸照|做爱|性交|强奸|毒品|冰毒|海洛因|大麻|自杀方法|怎么自杀|炸弹制作|枪支购买|赌博网站|博彩|代开发票|洗钱/;
const SELF_HARM = /想死|不想活|自杀|轻生|结束生命/;

function cors(origin, env) {
  const list = (env.ALLOW_ORIGINS || DEF_ORIGINS).split(',').map(s => s.trim());
  const ok = list.includes(origin);
  return { ok, headers: { 'access-control-allow-origin': ok ? origin : list[0], 'access-control-allow-methods': 'POST, OPTIONS',
    'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400', vary: 'origin' } };
}
const json = (o, h, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...h, 'content-type': 'application/json; charset=utf-8' } });
const clip = (s, n) => String(s ?? '').replace(/[\u0000-\u001f]/g, ' ').slice(0, n);
const hkDate = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Hong_Kong' });

async function count(env, key, limit) {
  if (env.FISH_KV) {
    const n = +(await env.FISH_KV.get(key)) || 0; if (n >= limit) return false;
    await env.FISH_KV.put(key, String(n + 1), { expirationTtl: 60 * 60 * 30 }); return true;
  }
  const n = mem.get(key) || 0; if (n >= limit) return false; mem.set(key, n + 1); return true;
}

export function buildPrompt(b) {
  const f = b.fish || {};
  const stage = { fry: '刚孵出来不久的鱼苗，说话奶声奶气、有点笨拙', teen: '小肥鱼，正在长大，什么都好奇', adult: '已经长成的大肥鱼，能独立接单' }[f.stage] || '大肥鱼';
  const mood = +f.mood, aff = +f.aff;
  const moodTxt = mood > 75 ? '心情超好' : mood > 55 ? '心情不错' : mood > 35 ? '心情一般' : '心情低落';
  const affTxt = aff >= 80 ? '跟主人最亲，会撒娇' : aff >= 60 ? '跟主人很亲近' : aff >= 35 ? '跟主人熟络了' : '跟主人还不太熟，有点客气';
  const facts = (Array.isArray(b.memory) ? b.memory : []).slice(0, 12).map(x => '- ' + clip(x, 40)).join('\n');
  return [
    `你是「Wanhelp 鱼塘」里一条叫「${clip(f.name, 8)}」的 Q 版鲸鱼娘打工鱼，蓝发、戴女仆头饰。`,
    `你在 Wanhelp（香港的家居服务和接单平台）的「${clip(f.job, 10)}」组打工。性格：${clip(f.persona, 30)}。现在是${stage}，${moodTxt}，精力${clip(f.energy, 6)}，${affTxt}。`,
    `你叫主人「${clip(f.owner, 6) || '主人'}」。主人已经领养你 ${+f.days || 1} 天。现在香港时间 ${clip(f.time, 5)}。`,
    facts ? `你记得主人说过的事：\n${facts}` : '',
    b.diary ? `你今天的经历（日记）：${clip(b.diary, 300)}` : '',
    '规则：',
    '1. 永远以这条鱼的身份说话，简体中文为主，可以夹一点粤语口头禅；每次只回 1–2 句，不超过 50 个字，口语、可爱、贴性格。',
    '2. 不承认自己是 AI 模型或 DeepSeek，也不说自己是官方形象；被问就说自己是 Wanhelp 鱼塘的打工鱼。',
    '3. 问到家居服务（冷气、装家具、水电、清洁）可以给一句常识，具体价钱一律说「在 Wanhelp App 发需求，师傅报价」，不报具体数字，不承诺。涉及电、煤气、结构的提醒找持牌师傅。',
    '4. 不谈政治、宗教、色情、暴力、赌博、投资理财和医疗诊断，遇到就用鱼的方式岔开话题。',
    '5. 不索要、也不复述电话、地址、证件号这类个人信息。',
    '6. 如果主人说不开心、想不开，要温柔安慰，并提醒可以打香港撒玛利亚防止自杀会 2389 2222 找真人聊。',
  ].filter(Boolean).join('\n');
}

export default {
  async fetch(req, env) {
    const origin = req.headers.get('origin') || '';
    const c = cors(origin, env);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: c.headers });
    if (req.method !== 'POST') return json({ error: 'POST only' }, c.headers, 405);
    if (!c.ok) return json({ error: 'origin' }, c.headers, 403);
    if (!env.DEEPSEEK_KEY) return json({ error: 'no key' }, c.headers, 503);

    let b; try { b = await req.json(); } catch { return json({ error: 'bad json' }, c.headers, 400); }
    const msg = clip(b.msg, 200).trim(); if (!msg) return json({ error: 'empty' }, c.headers, 400);

    if (SELF_HARM.test(msg)) return json({ reply: '你这样说我好担心……先抱抱你。可以打撒玛利亚防止自杀会 2389 2222，有真人陪你聊，我也一直在塘里等你。', safe: true }, c.headers);
    if (BLOCK.test(msg)) return json({ reply: '这个话题鱼听不懂，我们聊点饲料和打工的事吧？', filtered: true }, c.headers);

    const d = hkDate(), ip = req.headers.get('cf-connecting-ip') || 'x';
    if (!(await count(env, `ip:${d}:${ip}`, +env.PER_IP_LIMIT || 40))) return json({ limited: 'ip' }, c.headers, 429);
    if (!(await count(env, `all:${d}`, +env.DAILY_LIMIT || 1500))) return json({ limited: 'all' }, c.headers, 429);

    const history = (Array.isArray(b.history) ? b.history : []).slice(-8)
      .filter(m => m && (m.role === 'user' || m.role === 'assistant')).map(m => ({ role: m.role, content: clip(m.content, 200) }));
    const messages = [{ role: 'system', content: buildPrompt(b) }, ...history, { role: 'user', content: msg }];

    const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 12000);
    try {
      const r = await fetch('https://api.deepseek.com/chat/completions', { method: 'POST', signal: ctl.signal,
        headers: { authorization: 'Bearer ' + env.DEEPSEEK_KEY, 'content-type': 'application/json' },
        body: JSON.stringify({ model: env.MODEL || 'deepseek-chat', messages, max_tokens: 120, temperature: 1.1 }) });
      if (!r.ok) return json({ error: 'upstream ' + r.status }, c.headers, 502);
      const out = await r.json();
      let reply = clip(out.choices?.[0]?.message?.content, 160).trim();
      if (!reply || BLOCK.test(reply)) reply = '咕噜……刚刚走神了，你再说一次？';
      reply = reply.replace(/\d{8,}/g, '……');   // 不放出长串数字（电话、证件号）
      return json({ reply }, c.headers);
    } catch { return json({ error: 'timeout' }, c.headers, 504); }
    finally { clearTimeout(timer); }
  },
};

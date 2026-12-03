# 鱼塘聊天代理：让大肥鱼用 DeepSeek 聊天

网页是静态的（GitHub Pages），DeepSeek 的 Key 不能写进网页。所以要部署一个小的 Cloudflare Worker 当中转。不部署也能玩：鱼会用离线脑子聊天，不花钱。

## 已经做好的
- `fish-proxy.js`：Worker 代码。
  - 把鱼的名字、性格、阶段、心情、好感、你的称呼、它记得你的事、今天的日记拼成人设提示词，发给 DeepSeek。
  - 每次最多回 120 个 token，前端还会截到 1–2 句。
- **省钱**：
  - 每个 IP 每天最多 40 次（`PER_IP_LIMIT`）；全站每天最多 1500 次（`DAILY_LIMIT`）。超了网页自动换回离线脑子。
  - 网页这边每台设备每天也最多 30 句走 DeepSeek。
  - 「我叫…」「我喜欢…」这类记事的话本地直接回，不调模型。
- **安全**：
  - 只接受鱼塘网页的来源（`ALLOW_ORIGINS`）。
  - 进出都有关键词过滤（政治、色情、毒品、赌博等）。提到轻生直接回撒玛利亚热线，不调模型。
  - 回复里 8 位以上的长串数字会被遮掉。
  - 提示词要求不报价、不谈医疗理财、不认自己是 AI 或 DeepSeek 官方。

## 你要做的（约 10 分钟，需要你自己登录和付费）
1. **DeepSeek 开放平台**（platform.deepseek.com）：充一点钱（几十块够用很久），创建 API Key。
2. **Cloudflare**：登录 dash.cloudflare.com → Workers & Pages → 创建 Worker。
   - 名字比如 `wanhelp-fish`。
   - 把 `fish-proxy.js` 全文贴进编辑器，部署。
3. **在这个 Worker 的「设置 → 变量和机密」里**：
   - 加机密 `DEEPSEEK_KEY`，值填第 1 步的 Key。
   - （可选，建议）先在 Workers KV 建一个命名空间，再绑定到这个 Worker，变量名 `FISH_KV`。不绑也能用，但限次只在单个实例里算，不严。
   - （可选）改 `DAILY_LIMIT`、`PER_IP_LIMIT`。
4. **把 Worker 地址告诉我**：类似 `https://wanhelp-fish.xxx.workers.dev`。我填进 `fish/config.js` 的 `FISH_API`、推送，聊天窗口标题就会变成「DeepSeek 驱动 · AI 生成内容」。

## 本地测试
`node` 跑模拟测试，不会真的调 DeepSeek：用假的 fetch 测来源限制、过滤、限次、遮号码。测试脚本在当次对话的临时目录里，需要时让我再写一份。

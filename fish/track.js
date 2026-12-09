// GoatCounter 事件统计（无 cookie）。页面访问由 index.html / m.html 里的 count.js 自动记；这里记关键动作。
// 每个事件每次打开页面只记一次，避免反复抛竿刷数。本地调试（localhost）不发。
const sent = new Set(), queue = [];
const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
function flush() {
  const gc = window.goatcounter;
  if (!gc || !gc.count) return false;
  while (queue.length) { const name = queue.shift(); try { gc.count({ path: name, title: name, event: true }); } catch (e) {} }
  return true;
}
export function track(name) {
  if (sent.has(name)) return;
  sent.add(name); (window.__gcLog ||= []).push(name);
  if (local) return; queue.push(name);
  if (!flush()) { let n = 0; const t = setInterval(() => { if (flush() || ++n > 20) clearInterval(t); }, 500); }
}

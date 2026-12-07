// 后台线程：按顺序生成展品，每件做完立刻发回主线程
import { buildSlide, transferList } from './geo.js';
onmessage = e => { e.data.keys.forEach((key, i) => { const d = buildSlide(key); d.i = i; postMessage(d, transferList(d)); }); };

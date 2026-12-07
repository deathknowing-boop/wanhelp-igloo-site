// 书架页的引流钩子：免费小工具（即时估价、身价鉴定机）＋免费课。纯 DOM，不依赖 three。
(() => {
  const $ = id => document.getElementById(id);
  const C = window.WH_COURSES || [];
  const tools = $('shTools');
  if (tools) tools.innerHTML = `
    <a class="tl tl-q" href="./tools/quote/" data-ev="tool_quote">
      <span class="tl-tag mono">免费 · 30 秒</span><b>讲一句，<br>即刻估价</b>
      <p class="mono">装床、洗冷气、通渠……打一句你要做什么，<br>马上看到香港市场参考价。</p><i class="tl-go">去估价 →</i>
      <span class="tl-big mono">HK$</span></a>
    <a class="tl tl-w" href="./tools/worth/" data-ev="tool_worth">
      <span class="tl-tag mono">免费 · 测一测</span><b>你的技能，<br>一个钟值几钱？</b>
      <p class="mono">剪片、配音、整嘢、做 AI……<br>30 秒鉴定你喺香港嘅市场身价。</p><i class="tl-go">测身价 →</i>
      <span class="tl-big mono">$/h</span></a>`;
  const strip = $('shCourses');
  if (strip) {
    strip.innerHTML = C.map(c => `
      <a class="cs" href="./courses/${c.s}/" data-s="${c.s}" data-ev="course_${c.s}">
        <span class="cs-pic"><img src="./courses/media/${c.s}.jpg" alt="" loading="lazy"><span class="cs-play" aria-hidden="true">▶ 30 秒</span></span>
        <span class="cs-g mono">${c.g === 'side' ? '副业接单' : '生活创作'}</span>
        <b>${c.t}</b><em class="mono">${c.hook}</em></a>`).join('') +
      `<a class="cs cs-all" href="./courses/" data-ev="course_all"><b>全部 ${C.length} 门课</b><em class="mono">第 01、02 节免费看 →</em></a>`;
    // 桌面悬停 / 手机点海报角标：原地播放 30 秒宣传片（静音）
    const play = (a, on) => {
      const pic = a.querySelector('.cs-pic'); if (!pic) return;
      let v = pic.querySelector('video');
      if (on) {
        if (!v) { v = document.createElement('video'); v.src = `./courses/media/${a.dataset.s}.mp4`; v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute('playsinline', ''); pic.appendChild(v); }
        v.play().catch(() => {}); a.classList.add('on');
      } else if (v) { v.pause(); a.classList.remove('on'); }
    };
    strip.querySelectorAll('.cs[data-s]').forEach(a => {
      a.addEventListener('mouseenter', () => matchMedia('(hover:hover)').matches && play(a, true));
      a.addEventListener('mouseleave', () => play(a, false));
      a.querySelector('.cs-play').addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); play(a, !a.classList.contains('on')); });
    });
  }
  // 简单埋点：有 gtag / plausible 就上报，没有就只记在 dataLayer，等接统计
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-ev]'); if (!a) return;
    const ev = a.dataset.ev;
    (window.dataLayer = window.dataLayer || []).push({ event: 'wh_click', target: ev });
    try { window.gtag && gtag('event', 'wh_click', { target: ev }); window.plausible && plausible('wh_click', { props: { target: ev } }); } catch (_) {}
  }, true);
})();

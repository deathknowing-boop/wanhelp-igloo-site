(() => {
  const grid = document.getElementById('grid'), C = window.WH_COURSES || [];
  grid.innerHTML = C.map(c => `
    <article class="c" data-g="${c.g}">
      <div class="pic" data-s="${c.s}"><img src="./media/${c.s}.jpg" alt="${c.t} 宣传片海报" loading="lazy"><button class="play" aria-label="播放 30 秒宣传片">▶ 30 秒</button></div>
      <div class="body"><span class="g">${c.g === 'side' ? '副业接单' : '生活创作'}</span>
        <h2>${c.t}</h2><p class="sub">${c.sub}</p><p class="hook">${c.hook}</p>
        <div class="acts"><a class="btn" href="./${c.s}/">免费看第 01 节 →</a><a class="lnk" href="./${c.s}/roadmap.html">课程目录</a></div></div>
    </article>`).join('');
  grid.querySelectorAll('.pic').forEach(p => p.querySelector('.play').onclick = () => {
    let v = p.querySelector('video');
    if (!v) { v = document.createElement('video'); v.src = `./media/${p.dataset.s}.mp4`; v.controls = true; v.playsInline = true; v.setAttribute('playsinline', ''); p.appendChild(v); }
    p.classList.add('on'); v.play().catch(() => {});
  });
  document.getElementById('filters').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    document.querySelectorAll('#filters button').forEach(x => x.classList.toggle('on', x === b));
    grid.querySelectorAll('.c').forEach(c => c.hidden = b.dataset.g !== 'all' && c.dataset.g !== b.dataset.g);
  };
})();

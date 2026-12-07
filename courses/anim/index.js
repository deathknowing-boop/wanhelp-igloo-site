// 课程首页：FAQ 展开收起；静音视频若被浏览器拦下自动播放，再试一次 play()。
(function () {
  document.querySelectorAll(".faq-item").forEach(function (item) {
    var q = item.querySelector(".faq-q");
    q.addEventListener("click", function () {
      var open = item.classList.toggle("open");
      q.setAttribute("aria-expanded", String(open));
    });
  });
  document.querySelectorAll("video[autoplay]").forEach(function (v) {
    v.muted = true;
    var p = v.play();
    if (p && p.catch) p.catch(function () {});
  });
})();

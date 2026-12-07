// 极简 GIF 编码器（本课自己写的，不加载外网库）：多帧 RGBA → GIF89a，带透明色、循环播放
// 用法：var bytes = GifEnc.encode(frames, w, h, { delays: [厘秒...], loop: 0, matte: null | [r,g,b] })
//   frames：每帧一个 Uint8ClampedArray（canvas getImageData().data）
//   matte 为 null：透明底，alpha < 128 的像素当透明；半透明边缘先叠在 edge 色上再量化
//   matte 为 [r,g,b]：整张铺底色，不留透明
(function (root) {
  // ---- 调色板：5 位直方图 + 中位切分，最多 255 色（留 1 个给透明） ----
  function buildPalette(frames, opts, maxColors) {
    var hist = new Uint32Array(32768);
    frames.forEach(function (d) {
      for (var i = 0; i < d.length; i += 4) {
        var c = pixelColor(d, i, opts);
        if (c < 0) continue;
        hist[((c >> 19) & 31) << 10 | ((c >> 11) & 31) << 5 | ((c >> 3) & 31)]++;
      }
    });
    var bins = [];
    for (var k = 0; k < 32768; k++) if (hist[k]) bins.push(k);
    if (!bins.length) return [[0, 0, 0]];
    var boxes = [bins];
    function range(box, sh) {
      var lo = 31, hi = 0;
      for (var i = 0; i < box.length; i++) { var v = (box[i] >> sh) & 31; if (v < lo) lo = v; if (v > hi) hi = v; }
      return hi - lo;
    }
    function weight(box) { var s = 0; for (var i = 0; i < box.length; i++) s += hist[box[i]]; return s; }
    while (boxes.length < maxColors) {
      var best = -1, bestScore = 0, bestSh = 0;
      for (var b = 0; b < boxes.length; b++) {
        if (boxes[b].length < 2) continue;
        var rr = range(boxes[b], 10), rg = range(boxes[b], 5), rb = range(boxes[b], 0);
        var r = Math.max(rr, rg, rb);
        var score = r * Math.sqrt(weight(boxes[b]));
        if (score > bestScore) { bestScore = score; best = b; bestSh = r === rr ? 10 : (r === rg ? 5 : 0); }
      }
      if (best < 0) break;
      var box = boxes[best].slice().sort(function (x, y) { return ((x >> bestSh) & 31) - ((y >> bestSh) & 31); });
      // 按权重找中点；最重的一格在末尾时（比如大片白底），把它单独切出来，不然会一格一格地切掉暗色
      var half = weight(box) / 2, acc = 0, cut = box.length - 1;
      for (var j = 0; j < box.length - 1; j++) { acc += hist[box[j]]; if (acc >= half) { cut = j + 1; break; } }
      boxes.splice(best, 1, box.slice(0, cut), box.slice(cut));
    }
    return boxes.map(function (box) {
      var r = 0, g = 0, bl = 0, n = 0;
      box.forEach(function (k) { var w = hist[k]; r += ((k >> 10) & 31) * w; g += ((k >> 5) & 31) * w; bl += (k & 31) * w; n += w; });
      return [Math.round(r / n * 8.226), Math.round(g / n * 8.226), Math.round(bl / n * 8.226)];
    });
  }
  // 返回 0xRRGGBB，透明返回 -1
  function pixelColor(d, i, opts) {
    var a = d[i + 3], r = d[i], g = d[i + 1], b = d[i + 2];
    var m = opts.matte || opts.edge;
    if (!opts.matte && a < 128) return -1;
    if (a < 255 && m) { var t = a / 255; r = r * t + m[0] * (1 - t); g = g * t + m[1] * (1 - t); b = b * t + m[2] * (1 - t); }
    if (opts.matte && a === 0) { r = m[0]; g = m[1]; b = m[2]; }
    return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b);
  }
  function nearest(pal, c, cache) {
    var hit = cache.get(c); if (hit !== undefined) return hit;
    var r = c >> 16 & 255, g = c >> 8 & 255, b = c & 255, best = 0, bd = 1e9;
    for (var i = 0; i < pal.length; i++) {
      var dr = r - pal[i][0], dg = g - pal[i][1], db = b - pal[i][2], dd = dr * dr * 2 + dg * dg * 4 + db * db * 3;
      if (dd < bd) { bd = dd; best = i; }
    }
    cache.set(c, best); return best;
  }
  // ---- LZW ----
  function lzw(indices, minCode, out) {
    var clear = 1 << minCode, eoi = clear + 1, size = minCode + 1, next = eoi + 1;
    var dict = new Map(), buf = 0, bits = 0, block = [];
    function emit(code) {
      buf |= code << bits; bits += size;
      while (bits >= 8) { block.push(buf & 255); buf >>>= 8; bits -= 8; if (block.length === 255) { out.push(255); out.push.apply(out, block); block = []; } }
    }
    emit(clear);
    var prefix = indices[0];
    for (var i = 1; i < indices.length; i++) {
      var k = indices[i], key = prefix * 4096 + k, v = dict.get(key);
      if (v !== undefined) { prefix = v; continue; }
      emit(prefix);
      if (next < 4096) { dict.set(key, next++); if (next > (1 << size) && size < 12) size++; }
      else { emit(clear); dict.clear(); size = minCode + 1; next = eoi + 1; }
      prefix = k;
    }
    emit(prefix); emit(eoi);
    if (bits > 0) block.push(buf & 255);
    if (block.length) { out.push(block.length); out.push.apply(out, block); }
    out.push(0);
  }
  function u16(out, v) { out.push(v & 255, (v >> 8) & 255); }

  function encode(frames, w, h, opts) {
    opts = opts || {};
    var transparent = !opts.matte;
    var pal = buildPalette(frames, opts, transparent ? 255 : 256);
    var tIndex = transparent ? 255 : -1;
    var out = [];
    "GIF89a".split("").forEach(function (ch) { out.push(ch.charCodeAt(0)); });
    u16(out, w); u16(out, h);
    out.push(0xF7, transparent ? 255 : 0, 0); // 全局色表 256 色
    for (var i = 0; i < 256; i++) { var p = pal[i] || [0, 0, 0]; out.push(p[0], p[1], p[2]); }
    // 循环播放
    out.push(0x21, 0xFF, 11); "NETSCAPE2.0".split("").forEach(function (ch) { out.push(ch.charCodeAt(0)); });
    out.push(3, 1); u16(out, opts.loop || 0); out.push(0);
    var cache = new Map();
    frames.forEach(function (d, f) {
      var delay = (opts.delays && opts.delays[f]) || 10;
      out.push(0x21, 0xF9, 4, (2 << 2) | (transparent ? 1 : 0)); // 处置方式 2：下一帧前清空
      u16(out, delay); out.push(transparent ? tIndex : 0, 0);
      out.push(0x2C); u16(out, 0); u16(out, 0); u16(out, w); u16(out, h); out.push(0);
      var idx = new Uint8Array(w * h);
      for (var p = 0, q = 0; p < d.length; p += 4, q++) {
        var c = pixelColor(d, p, opts);
        idx[q] = c < 0 ? tIndex : nearest(pal, c, cache);
      }
      out.push(8);
      lzw(idx, 8, out);
    });
    out.push(0x3B);
    return new Uint8Array(out);
  }
  root.GifEnc = { encode: encode };
})(window);

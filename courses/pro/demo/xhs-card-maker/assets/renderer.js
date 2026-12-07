/* 小红书 3:4 (1080x1440) 高清 Canvas 渲染与智能分页引擎 */
(function (global) {
  'use strict';

  var W = 1080;
  var H = 1440;
  var FONT_STACK = '-apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';

  function roundRect(ctx, x, y, w, h, r) {
    var rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function padTwo(n) {
    return n < 10 ? '0' + n : String(n);
  }

  /* 将 **重点** 解析为带 bold 标记的字符数组 */
  function parseBoldChars(text) {
    var chars = [];
    var parts = String(text || '').split('**');
    for (var i = 0; i < parts.length; i++) {
      var isBold = i % 2 === 1;
      var chunk = parts[i];
      for (var j = 0; j < chunk.length; j++) {
        chars.push({ ch: chunk[j], bold: isBold });
      }
    }
    return chars;
  }

  /* 按最大宽度逐字精确折行（适配中英文混排） */
  function layoutRichLines(ctx, rawText, maxWidth, fontSize, forceBold) {
    var charObjs = parseBoldChars(rawText);
    var lines = [];
    var curChars = [];
    var curWidth = 0;

    for (var i = 0; i < charObjs.length; i++) {
      var item = charObjs[i];
      if (item.ch === '\n') {
        lines.push(mergeRuns(curChars));
        curChars = [];
        curWidth = 0;
        continue;
      }
      var weight = (forceBold || item.bold) ? '800' : '500';
      ctx.font = weight + ' ' + fontSize + 'px ' + FONT_STACK;
      var chW = ctx.measureText(item.ch).width;
      if (curChars.length > 0 && curWidth + chW > maxWidth) {
        lines.push(mergeRuns(curChars));
        curChars = [item];
        curWidth = chW;
      } else {
        curChars.push(item);
        curWidth += chW;
      }
    }
    if (curChars.length > 0 || lines.length === 0) {
      lines.push(mergeRuns(curChars));
    }
    return lines;
  }

  function mergeRuns(chars) {
    var runs = [];
    for (var i = 0; i < chars.length; i++) {
      var c = chars[i];
      if (runs.length > 0 && runs[runs.length - 1].bold === c.bold) {
        runs[runs.length - 1].text += c.ch;
      } else {
        runs.push({ text: c.ch, bold: c.bold });
      }
    }
    return runs;
  }

  function drawRichLine(ctx, runs, x, y, fontSize, theme, enableHighlight, baseWeight, baseColor) {
    var cursorX = x;
    for (var i = 0; i < runs.length; i++) {
      var run = runs[i];
      var isHi = enableHighlight && run.bold;
      var weight = (run.bold || baseWeight === '800' || baseWeight === '900') ? (baseWeight || '800') : (baseWeight || '500');
      ctx.font = weight + ' ' + fontSize + 'px ' + FONT_STACK;
      var w = ctx.measureText(run.text).width;

      if (isHi) {
        ctx.save();
        roundRect(ctx, cursorX - 4, y - fontSize * 0.42, w + 8, fontSize * 0.62, 8);
        ctx.fillStyle = theme.highlightBg;
        ctx.fill();
        ctx.restore();
      }

      ctx.fillStyle = isHi ? (theme.id === 'noir' ? theme.accent : theme.ink) : (baseColor || theme.ink);
      ctx.font = weight + ' ' + fontSize + 'px ' + FONT_STACK;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(run.text, cursorX, y);
      cursorX += w;
    }
  }

  function drawPlainWrapped(ctx, text, x, y, maxWidth, fontSize, lineHeight, weight, color, maxLines) {
    ctx.font = weight + ' ' + fontSize + 'px ' + FONT_STACK;
    ctx.fillStyle = color;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    var rawLines = String(text || '').split('\n');
    var outLines = [];
    for (var r = 0; r < rawLines.length; r++) {
      var str = rawLines[r];
      var line = '';
      for (var i = 0; i < str.length; i++) {
        var test = line + str[i];
        if (line && ctx.measureText(test).width > maxWidth) {
          outLines.push(line);
          line = str[i];
        } else {
          line = test;
        }
      }
      if (line) outLines.push(line);
    }

    if (maxLines && outLines.length > maxLines) {
      outLines = outLines.slice(0, maxLines);
      var last = outLines[maxLines - 1];
      outLines[maxLines - 1] = last.slice(0, Math.max(1, last.length - 1)) + '…';
    }

    for (var k = 0; k < outLines.length; k++) {
      ctx.fillText(outLines[k], x, y + k * lineHeight);
    }
    return y + outLines.length * lineHeight;
  }

  /* Cover 模式裁切绘制配图 */
  function drawCoverImage(ctx, img, x, y, w, h, radius) {
    ctx.save();
    roundRect(ctx, x, y, w, h, radius);
    ctx.clip();

    var imgRatio = img.width / img.height;
    var boxRatio = w / h;
    var sx = 0, sy = 0, sw = img.width, sh = img.height;
    if (imgRatio > boxRatio) {
      sw = img.height * boxRatio;
      sx = (img.width - sw) / 2;
    } else {
      sh = img.width / boxRatio;
      sy = (img.height - sh) / 2;
    }
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
    ctx.restore();
  }

  /* 绘制 6 套主题专属画布背景与装饰结构，返回安全内容区域 */
  function drawThemeBackdrop(ctx, theme, pageIndex, totalPages) {
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, W, H);

    var padX = 88;
    var topY = 110;
    var bottomY = 1280;

    if (theme.pattern === 'dots') {
      ctx.fillStyle = 'rgba(23, 59, 43, 0.045)';
      for (var dx = 36; dx < W; dx += 44) {
        for (var dy = 36; dy < H; dy += 44) {
          ctx.beginPath();
          ctx.arc(dx, dy, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.strokeStyle = theme.border;
      ctx.lineWidth = 3;
      roundRect(ctx, 44, 44, W - 88, H - 88, 28);
      ctx.stroke();
      topY = 126;
    } else if (theme.pattern === 'notes') {
      /* 顶部仿备忘录栏 */
      ctx.fillStyle = '#F7F1E3';
      ctx.fillRect(0, 0, W, 112);
      ctx.strokeStyle = theme.border;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 112);
      ctx.lineTo(W, 112);
      ctx.stroke();

      /* 备忘录返回与提示 */
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(78, 44);
      ctx.lineTo(60, 60);
      ctx.lineTo(78, 76);
      ctx.stroke();

      ctx.fillStyle = theme.accent;
      ctx.font = '700 30px ' + FONT_STACK;
      ctx.textAlign = 'left';
      ctx.fillText('备忘录', 98, 70);

      /* 右侧三点装饰 */
      for (var c = 0; c < 3; c++) {
        ctx.beginPath();
        ctx.arc(W - 118 + c * 22, 60, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
      topY = 172;
    } else if (theme.pattern === 'grid') {
      ctx.strokeStyle = 'rgba(217, 107, 82, 0.08)';
      ctx.lineWidth = 2;
      for (var gx = 0; gx <= W; gx += 48) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, H);
        ctx.stroke();
      }
      for (var gy = 0; gy <= H; gy += 48) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(W, gy);
        ctx.stroke();
      }
      /* 悬浮手账纸张 */
      ctx.save();
      ctx.shadowColor = 'rgba(60, 46, 40, 0.08)';
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 10;
      roundRect(ctx, 56, 76, W - 112, H - 152, 26);
      ctx.fillStyle = theme.surface;
      ctx.fill();
      ctx.restore();
      roundRect(ctx, 56, 76, W - 112, H - 152, 26);
      ctx.strokeStyle = theme.border;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      /* 顶部装饰和纸胶带 */
      ctx.save();
      ctx.translate(W / 2, 76);
      ctx.rotate(-0.025);
      roundRect(ctx, -135, -24, 270, 48, 8);
      ctx.fillStyle = 'rgba(217, 107, 82, 0.25)';
      ctx.fill();
      ctx.restore();
      padX = 110;
      topY = 154;
      bottomY = 1254;
    } else if (theme.pattern === 'frame') {
      /* 极简黑金双层金线框 */
      ctx.strokeStyle = 'rgba(242, 193, 102, 0.36)';
      ctx.lineWidth = 3;
      roundRect(ctx, 48, 48, W - 96, H - 96, 22);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(242, 193, 102, 0.14)';
      ctx.lineWidth = 2;
      roundRect(ctx, 64, 64, W - 128, H - 128, 16);
      ctx.stroke();
      padX = 112;
      topY = 136;
      bottomY = 1264;
    } else if (theme.pattern === 'card') {
      /* 薄荷绿底 + 悬浮白卡片 */
      ctx.save();
      ctx.shadowColor = 'rgba(22, 56, 41, 0.1)';
      ctx.shadowBlur = 32;
      ctx.shadowOffsetY = 12;
      roundRect(ctx, 52, 68, W - 104, H - 136, 36);
      ctx.fillStyle = theme.surface;
      ctx.fill();
      ctx.restore();
      padX = 108;
      topY = 144;
      bottomY = 1260;
    } else if (theme.pattern === 'newspaper') {
      /* 复古报刊双线报头 */
      ctx.fillStyle = theme.ink;
      ctx.fillRect(68, 74, W - 136, 5);
      ctx.fillRect(68, 84, W - 136, 2);

      ctx.font = '800 24px ' + FONT_STACK;
      ctx.fillStyle = theme.muted;
      ctx.textAlign = 'left';
      ctx.fillText('DAILY EDITORIAL · 第 ' + padTwo(pageIndex + 1) + ' 版', 68, 126);

      ctx.textAlign = 'right';
      ctx.fillStyle = theme.accent;
      ctx.fillText('精选刊号 NO.' + padTwo(totalPages), W - 68, 126);

      ctx.fillStyle = theme.ink;
      ctx.fillRect(68, 142, W - 136, 3);
      topY = 188;
      bottomY = 1268;
    }

    return {
      padX: padX,
      maxWidth: W - padX * 2,
      topY: topY,
      bottomY: bottomY
    };
  }

  function drawFooter(ctx, theme, state, pageIndex, totalPages, padX) {
    var footerY = theme.pattern === 'grid' || theme.pattern === 'card' ? 1318 : 1344;
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padX, footerY - 42);
    ctx.lineTo(W - padX, footerY - 42);
    ctx.stroke();

    if (state.showAuthor && state.author) {
      ctx.fillStyle = theme.muted;
      ctx.font = '700 26px ' + FONT_STACK;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(state.author, padX, footerY);
    }

    if (state.showPageNum) {
      ctx.fillStyle = theme.accent;
      ctx.font = '800 28px ' + FONT_STACK;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(padTwo(pageIndex + 1) + ' / ' + padTwo(totalPages), W - padX, footerY);
    }
  }

  function drawTagPill(ctx, text, x, y, theme) {
    if (!text) return y;
    ctx.font = '800 26px ' + FONT_STACK;
    var tw = ctx.measureText(text).width;
    var pw = tw + 44;
    var ph = 52;
    roundRect(ctx, x, y, pw, ph, 26);
    ctx.fillStyle = theme.id === 'noir' ? 'rgba(242, 193, 102, 0.18)' : theme.accent;
    ctx.fill();

    if (theme.id === 'noir') {
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.fillStyle = theme.id === 'noir' ? theme.accent : '#FFFFFF';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + 22, y + ph / 2 + 1);
    ctx.textBaseline = 'alphabetic';
    return y + ph + 34;
  }

  function drawCoverPage(ctx, state, theme, totalPages, coverImage) {
    var box = drawThemeBackdrop(ctx, theme, 0, totalPages);
    var curY = box.topY;

    curY = drawTagPill(ctx, state.tag || '笔记封面', box.padX, curY, theme);

    if (coverImage) {
      var imgH = 470;
      drawCoverImage(ctx, coverImage, box.padX, curY, box.maxWidth, imgH, 24);
      curY += imgH + 44;

      var titleSize = 60;
      curY = drawPlainWrapped(
        ctx,
        state.title || '输入标题',
        box.padX,
        curY + titleSize,
        box.maxWidth,
        titleSize,
        titleSize * 1.32,
        '900',
        theme.ink,
        3
      );

      curY += 20;
      ctx.fillStyle = theme.accent;
      roundRect(ctx, box.padX, curY, 96, 8, 4);
      ctx.fill();
      curY += 36;

      if (state.subtitle) {
        drawPlainWrapped(
          ctx,
          state.subtitle,
          box.padX,
          curY + 32,
          box.maxWidth,
          32,
          48,
          '600',
          theme.muted,
          3
        );
      }
    } else {
      curY += 22;
      var bigSize = state.title && state.title.length <= 16 ? 82 : 70;
      curY = drawPlainWrapped(
        ctx,
        state.title || '输入标题',
        box.padX,
        curY + bigSize,
        box.maxWidth,
        bigSize,
        bigSize * 1.34,
        '900',
        theme.ink,
        4
      );

      curY += 26;
      ctx.fillStyle = theme.accent;
      roundRect(ctx, box.padX, curY, 128, 10, 5);
      ctx.fill();
      curY += 56;

      if (state.subtitle) {
        curY = drawPlainWrapped(
          ctx,
          state.subtitle,
          box.padX,
          curY + 38,
          box.maxWidth,
          38,
          56,
          '600',
          theme.muted,
          3
        );
      }

      /* 封面底部目录导读卡（自动提取内页小标题，最多 3 条） */
      var pages = parseTextToPages(state);
      var highlights = extractPageHighlights(pages, 3);
      if (highlights.length > 0 && curY < box.bottomY - 260) {
        var cardH = 84 + highlights.length * 52;
        var cardY = Math.max(curY + 46, box.bottomY - cardH - 18);
        roundRect(ctx, box.padX, cardY, box.maxWidth, cardH, 22);
        ctx.fillStyle = theme.id === 'noir' ? '#242A27' : theme.highlightBg;
        ctx.fill();
        ctx.fillStyle = theme.accent;
        roundRect(ctx, box.padX, cardY, 12, cardH, 6);
        ctx.fill();

        ctx.fillStyle = theme.accent;
        ctx.font = '800 24px ' + FONT_STACK;
        ctx.textAlign = 'left';
        ctx.fillText('本篇亮点目录 · 共 ' + totalPages + ' 张卡片', box.padX + 36, cardY + 48);

        for (var h = 0; h < highlights.length; h++) {
          drawPlainWrapped(
            ctx,
            highlights[h],
            box.padX + 36,
            cardY + 98 + h * 50,
            box.maxWidth - 64,
            30,
            40,
            '700',
            theme.ink,
            1
          );
        }
      }
    }

    drawFooter(ctx, theme, state, 0, totalPages, box.padX);
  }

  function extractPageHighlights(pages, maxCount) {
    var items = [];
    for (var p = 1; p < pages.length && items.length < maxCount; p++) {
      var lines = String(pages[p] || '').split('\n');
      for (var i = 0; i < lines.length; i++) {
        var clean = lines[i].replace(/^[#>\-\s]+/, '').replace(/\*\*/g, '').trim();
        if (clean) {
          items.push('▸ ' + clean);
          break;
        }
      }
    }
    return items;
  }

  function drawContentPage(ctx, state, theme, pageIndex, totalPages, pageText) {
    var box = drawThemeBackdrop(ctx, theme, pageIndex, totalPages);
    var curY = box.topY;

    /* 内页顶部小眉标 */
    if (state.title) {
      ctx.fillStyle = theme.muted;
      ctx.font = '700 24px ' + FONT_STACK;
      ctx.textAlign = 'left';
      var shortTitle = state.title.replace(/\n/g, ' ');
      if (shortTitle.length > 22) shortTitle = shortTitle.slice(0, 21) + '…';
      ctx.fillText(shortTitle, box.padX, curY + 12);

      ctx.strokeStyle = theme.border;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(box.padX, curY + 34);
      ctx.lineTo(W - box.padX, curY + 34);
      ctx.stroke();
      curY += 76;
    }

    var baseSize = Number(state.fontSize) || 36;
    var lines = String(pageText || '').split('\n');

    for (var i = 0; i < lines.length; i++) {
      if (curY > box.bottomY - 48) break;
      var line = lines[i].trim();
      if (!line) {
        curY += baseSize * 0.65;
        continue;
      }

      if (line.indexOf('# ') === 0) {
        var hText = line.slice(2).trim();
        var hSize = Math.round(baseSize * 1.32);
        var hLead = Math.round(hSize * 1.42);
        var hLines = layoutRichLines(ctx, hText, box.maxWidth - 28, hSize, true);

        ctx.fillStyle = theme.accent;
        roundRect(ctx, box.padX, curY + 4, 10, hLines.length * hLead - 10, 5);
        ctx.fill();

        for (var hi = 0; hi < hLines.length; hi++) {
          if (curY > box.bottomY - 36) break;
          drawRichLine(ctx, hLines[hi], box.padX + 28, curY + hSize, hSize, theme, false, '900', theme.ink);
          curY += hLead;
        }
        curY += 26;
      } else if (line.indexOf('> ') === 0) {
        var qText = line.slice(2).trim();
        var qSize = Math.round(baseSize * 0.96);
        var qLead = Math.round(qSize * 1.54);
        var qLines = layoutRichLines(ctx, qText, box.maxWidth - 74, qSize, false);
        var boxH = qLines.length * qLead + 42;
        if (curY + boxH > box.bottomY) break;

        roundRect(ctx, box.padX, curY, box.maxWidth, boxH, 18);
        ctx.fillStyle = theme.id === 'noir' ? '#242A27' : theme.highlightBg;
        ctx.fill();
        ctx.fillStyle = theme.accent;
        roundRect(ctx, box.padX, curY, 10, boxH, 5);
        ctx.fill();

        var qy = curY + 26 + qSize;
        for (var qi = 0; qi < qLines.length; qi++) {
          drawRichLine(ctx, qLines[qi], box.padX + 36, qy, qSize, theme, state.enableHighlight, '700', theme.ink);
          qy += qLead;
        }
        curY += boxH + 28;
      } else if (line.indexOf('- ') === 0 || line.indexOf('• ') === 0) {
        var liText = line.slice(2).trim();
        var liLead = Math.round(baseSize * 1.62);
        var liLines = layoutRichLines(ctx, liText, box.maxWidth - 46, baseSize, false);

        /* 圆点或勾选框 */
        if (theme.pattern === 'notes') {
          ctx.strokeStyle = theme.accent;
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(box.padX + 14, curY + baseSize * 0.62, 11, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.fillStyle = theme.accent;
          ctx.beginPath();
          ctx.arc(box.padX + 12, curY + baseSize * 0.62, 7.5, 0, Math.PI * 2);
          ctx.fill();
        }

        for (var li = 0; li < liLines.length; li++) {
          if (curY > box.bottomY - 32) break;
          drawRichLine(ctx, liLines[li], box.padX + 44, curY + baseSize, baseSize, theme, state.enableHighlight, '500', theme.ink);
          curY += liLead;
        }
        curY += 16;
      } else {
        var pLead = Math.round(baseSize * 1.65);
        var pLines = layoutRichLines(ctx, line, box.maxWidth, baseSize, false);
        for (var pi = 0; pi < pLines.length; pi++) {
          if (curY > box.bottomY - 32) break;
          drawRichLine(ctx, pLines[pi], box.padX, curY + baseSize, baseSize, theme, state.enableHighlight, '500', theme.ink);
          curY += pLead;
        }
        curY += 20;
      }
    }

    drawFooter(ctx, theme, state, pageIndex, totalPages, box.padX);
  }

  function parseTextToPages(state) {
    var pages = ['__COVER__'];
    var raw = String(state.body || '').trim();
    if (!raw) {
      pages.push('# 在下方编辑区输入正文\n用 `---` 分隔不同页，支持 **重点高亮**、# 小标题 与 > 金句引用。');
      return pages;
    }

    var chunks = raw.split(/\n\s*---+\s*\n/);
    for (var i = 0; i < chunks.length; i++) {
      var trimmed = chunks[i].trim();
      if (trimmed) pages.push(trimmed);
    }
    if (pages.length === 1) {
      pages.push(raw);
    }
    return pages;
  }

  /* 智能拆页：按段落/小标题重排为 3~5 页均衡内页 */
  function autoPaginateText(rawText) {
    var clean = String(rawText || '').replace(/\n\s*---+\s*\n/g, '\n\n').trim();
    if (!clean) return '';

    var lines = clean.split('\n');
    var blocks = [];
    var current = [];

    for (var i = 0; i < lines.length; i++) {
      var l = lines[i].trim();
      if (l.indexOf('# ') === 0 && current.length > 0) {
        blocks.push(current.join('\n'));
        current = [l];
      } else {
        current.push(lines[i]);
      }
    }
    if (current.length > 0) blocks.push(current.join('\n'));

    /* 如果没有用 # 小标题分块，按字数约 110 字一页拆 */
    if (blocks.length <= 1) {
      var allLines = clean.split('\n').filter(function (s) { return s.trim() !== ''; });
      var grouped = [];
      var buf = [];
      var charCount = 0;
      for (var k = 0; k < allLines.length; k++) {
        buf.push(allLines[k]);
        charCount += allLines[k].length;
        if (charCount >= 95 && k < allLines.length - 1) {
          grouped.push(buf.join('\n'));
          buf = [];
          charCount = 0;
        }
      }
      if (buf.length > 0) grouped.push(buf.join('\n'));
      return grouped.join('\n---\n');
    }

    return blocks.map(function (b) { return b.trim(); }).join('\n---\n');
  }

  function renderPageToCanvas(canvas, state, pageIndex, coverImage) {
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');
    var theme = global.CardTemplates.getTheme(state.themeId);
    var pages = parseTextToPages(state);
    var safeIdx = Math.max(0, Math.min(pageIndex, pages.length - 1));

    if (safeIdx === 0) {
      drawCoverPage(ctx, state, theme, pages.length, coverImage);
    } else {
      drawContentPage(ctx, state, theme, safeIdx, pages.length, pages[safeIdx]);
    }
    return pages.length;
  }

  function renderAllPagesToDataUrls(state, coverImage) {
    var pages = parseTextToPages(state);
    var offscreen = document.createElement('canvas');
    offscreen.width = W;
    offscreen.height = H;
    var urls = [];
    for (var i = 0; i < pages.length; i++) {
      renderPageToCanvas(offscreen, state, i, coverImage);
      urls.push(offscreen.toDataURL('image/png'));
    }
    return urls;
  }

  global.CardRenderer = {
    WIDTH: W,
    HEIGHT: H,
    parseTextToPages: parseTextToPages,
    autoPaginateText: autoPaginateText,
    renderPageToCanvas: renderPageToCanvas,
    renderAllPagesToDataUrls: renderAllPagesToDataUrls
  };
})(window);

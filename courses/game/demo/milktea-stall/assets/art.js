/* 原创 SVG 美术模块：夜市灯串、Q版小动物客人、实时奶茶杯、徽章图鉴 */
(function (global) {
  'use strict';

  var TEA_COLORS = {
    sijichun: { liquid: '#DCE8AE', top: '#ECF3CB', label: '四季春' },
    kaowulong: { liquid: '#C98A52', top: '#DC9F68', label: '烤乌龙' },
    baitaonai: { liquid: '#F6CBC4', top: '#FCE0DC', label: '白桃奶' },
    houmolv: { liquid: '#85AC6A', top: '#A2C48A', label: '厚抹绿' }
  };

  function renderLanternStrip() {
    var bulbs = [
      { x: 34, y: 15, c: '#F9D36B' },
      { x: 86, y: 18, c: '#FFAE6D' },
      { x: 142, y: 16, c: '#F9D36B' },
      { x: 198, y: 19, c: '#FFE08A' },
      { x: 254, y: 16, c: '#FFAE6D' },
      { x: 310, y: 18, c: '#F9D36B' },
      { x: 366, y: 15, c: '#FFE08A' },
      { x: 404, y: 13, c: '#F9D36B' }
    ];
    var bulbSvg = bulbs.map(function (b) {
      return (
        '<g class="lantern-bulb">' +
          '<circle cx="' + b.x + '" cy="' + b.y + '" r="8.5" fill="' + b.c + '" opacity="0.24"/>' +
          '<rect x="' + (b.x - 2.5) + '" y="' + (b.y - 8) + '" width="5" height="3.5" rx="1" fill="#0F261B"/>' +
          '<circle cx="' + b.x + '" cy="' + b.y + '" r="4.6" fill="' + b.c + '"/>' +
          '<circle cx="' + (b.x - 1.3) + '" cy="' + (b.y - 1.3) + '" r="1.4" fill="#FFFDF5" opacity="0.9"/>' +
        '</g>'
      );
    }).join('');

    return (
      '<svg viewBox="0 0 430 26" preserveAspectRatio="none">' +
        '<path d="M0 5 Q55 21 114 13 T228 15 T342 13 T430 7" fill="none" stroke="#0C2117" stroke-width="2"/>' +
        bulbSvg +
      '</svg>'
    );
  }

  function renderHeroIllustration() {
    return (
      '<svg viewBox="0 0 300 164">' +
        '<defs>' +
          '<linearGradient id="nightSky" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0%" stop-color="#173B2B"/>' +
            '<stop offset="100%" stop-color="#285943"/>' +
          '</linearGradient>' +
        '</defs>' +
        '<rect x="8" y="8" width="284" height="148" rx="22" fill="url(#nightSky)"/>' +
        '<circle cx="252" cy="34" r="14" fill="#F9D776"/>' +
        '<circle cx="258" cy="30" r="12" fill="#1A4230"/>' +
        '<circle cx="52" cy="34" r="2.2" fill="#FFF5D6" opacity="0.8"/>' +
        '<circle cx="94" cy="24" r="1.8" fill="#FFF5D6" opacity="0.7"/>' +
        '<circle cx="210" cy="28" r="2" fill="#FFF5D6" opacity="0.8"/>' +
        /* 灯串 */
        '<path d="M20 46 Q95 62 150 48 T280 48" fill="none" stroke="#0E251A" stroke-width="1.8"/>' +
        '<circle cx="55" cy="53" r="4.5" fill="#F9D36B"/>' +
        '<circle cx="108" cy="54" r="4.5" fill="#FFAE6D"/>' +
        '<circle cx="164" cy="49" r="4.5" fill="#F9D36B"/>' +
        '<circle cx="222" cy="52" r="4.5" fill="#FFE08A"/>' +
        '<circle cx="264" cy="49" r="4.5" fill="#FFAE6D"/>' +
        /* 摊位车身与木台 */
        '<rect x="44" y="102" width="212" height="44" rx="10" fill="#C98A52"/>' +
        '<rect x="38" y="96" width="224" height="12" rx="6" fill="#E3AA74"/>' +
        '<rect x="108" y="114" width="84" height="22" rx="6" fill="#173B2B"/>' +
        '<text x="150" y="129" text-anchor="middle" fill="#F8DE9A" font-size="11" font-weight="800">夜市手摇茶摊</text>' +
        /* 摊位雨棚 */
        '<path d="M36 62 L264 62 L272 78 L28 78 Z" fill="#EA5B38"/>' +
        '<rect x="64" y="62" width="24" height="16" fill="#FFFBF4"/>' +
        '<rect x="114" y="62" width="24" height="16" fill="#FFFBF4"/>' +
        '<rect x="164" y="62" width="24" height="16" fill="#FFFBF4"/>' +
        '<rect x="214" y="62" width="24" height="16" fill="#FFFBF4"/>' +
        /* 小橘猫摊主 */
        '<g transform="translate(86,58)">' +
          '<polygon points="10,16 16,4 24,14" fill="#F09A48"/>' +
          '<polygon points="44,14 52,4 58,16" fill="#F09A48"/>' +
          '<ellipse cx="34" cy="27" rx="22" ry="18" fill="#F5AD63"/>' +
          '<ellipse cx="34" cy="31" rx="15" ry="11" fill="#FFF4E4"/>' +
          '<circle cx="26" cy="25" r="2.6" fill="#173B2B"/>' +
          '<circle cx="42" cy="25" r="2.6" fill="#173B2B"/>' +
          '<path d="M30 31 Q34 35 38 31" fill="none" stroke="#173B2B" stroke-width="2" stroke-linecap="round"/>' +
          '<circle cx="20" cy="29" r="3" fill="#F38873" opacity="0.55"/>' +
          '<circle cx="48" cy="29" r="3" fill="#F38873" opacity="0.55"/>' +
        '</g>' +
        /* 柜台招牌奶茶杯 */
        '<g transform="translate(174,56)">' +
          '<rect x="17" y="0" width="5" height="22" rx="2" fill="#EA5B38" transform="rotate(8 19 10)"/>' +
          '<path d="M6 16 L34 16 L30 46 Q29 50 25 50 L15 50 Q11 50 10 46 Z" fill="#FFFBF4" stroke="#173B2B" stroke-width="2"/>' +
          '<path d="M8 22 L32 22 L29 45 Q28 48 25 48 L15 48 Q12 48 11 45 Z" fill="#D59A62"/>' +
          '<circle cx="15" cy="43" r="2.6" fill="#4A2B1D"/>' +
          '<circle cx="21" cy="44" r="2.6" fill="#4A2B1D"/>' +
          '<circle cx="26" cy="42" r="2.6" fill="#4A2B1D"/>' +
          '<rect x="3" y="13" width="34" height="5" rx="2.5" fill="#173B2B"/>' +
        '</g>' +
      '</svg>'
    );
  }

  function renderCustomer(species, mood) {
    var palettes = {
      cat: { body: '#F4A95D', ear: '#E88F3C', inner: '#FCD5B4', belly: '#FFF5E8', shirt: '#EA5B38' },
      shiba: { body: '#E5A358', ear: '#C98338', inner: '#FCE6C6', belly: '#FFF7EA', shirt: '#2A6B4F' },
      bunny: { body: '#FFF7F0', ear: '#F7E7DA', inner: '#F7B7B2', belly: '#FFFFFF', shirt: '#F07F5B' },
      panda: { body: '#D97B48', ear: '#8E4323', inner: '#F7D2B8', belly: '#FFF2E6', shirt: '#1E523B' },
      capy: { body: '#B88962', ear: '#8F6442', inner: '#DFBE9F', belly: '#D8B18E', shirt: '#D96B43' },
      fox: { body: '#EE7B46', ear: '#CC5B2B', inner: '#FFF0DD', belly: '#FFF7ED', shirt: '#20523D' }
    };
    var p = palettes[species] || palettes.cat;

    var earsSvg = '';
    if (species === 'bunny') {
      earsSvg =
        '<ellipse cx="38" cy="22" rx="9" ry="20" transform="rotate(-10 38 22)" fill="' + p.ear + '" stroke="#173B2B" stroke-width="2.2"/>' +
        '<ellipse cx="38" cy="23" rx="4.5" ry="13" transform="rotate(-10 38 23)" fill="' + p.inner + '"/>' +
        '<ellipse cx="74" cy="22" rx="9" ry="20" transform="rotate(10 74 22)" fill="' + p.ear + '" stroke="#173B2B" stroke-width="2.2"/>' +
        '<ellipse cx="74" cy="23" rx="4.5" ry="13" transform="rotate(10 74 23)" fill="' + p.inner + '"/>';
    } else if (species === 'capy' || species === 'panda') {
      earsSvg =
        '<circle cx="31" cy="35" r="11" fill="' + p.ear + '" stroke="#173B2B" stroke-width="2.2"/>' +
        '<circle cx="31" cy="35" r="5.5" fill="' + p.inner + '"/>' +
        '<circle cx="81" cy="35" r="11" fill="' + p.ear + '" stroke="#173B2B" stroke-width="2.2"/>' +
        '<circle cx="81" cy="35" r="5.5" fill="' + p.inner + '"/>';
    } else {
      earsSvg =
        '<polygon points="24,44 30,18 48,34" fill="' + p.ear + '" stroke="#173B2B" stroke-width="2.2" stroke-linejoin="round"/>' +
        '<polygon points="29,40 33,24 44,34" fill="' + p.inner + '"/>' +
        '<polygon points="88,44 82,18 64,34" fill="' + p.ear + '" stroke="#173B2B" stroke-width="2.2" stroke-linejoin="round"/>' +
        '<polygon points="83,40 79,24 68,34" fill="' + p.inner + '"/>';
    }

    var faceSvg = '';
    if (mood === 'happy') {
      faceSvg =
        '<path d="M39 58 Q44 52 49 58" fill="none" stroke="#173B2B" stroke-width="2.8" stroke-linecap="round"/>' +
        '<path d="M63 58 Q68 52 73 58" fill="none" stroke="#173B2B" stroke-width="2.8" stroke-linecap="round"/>' +
        '<path d="M49 67 Q56 75 63 67" fill="none" stroke="#173B2B" stroke-width="2.6" stroke-linecap="round"/>' +
        '<circle cx="36" cy="64" r="4.5" fill="#F27D68" opacity="0.65"/>' +
        '<circle cx="76" cy="64" r="4.5" fill="#F27D68" opacity="0.65"/>' +
        '<path d="M90 26 L93 20 L96 26 L102 29 L96 32 L93 38 L90 32 L84 29 Z" fill="#F4B942"/>';
    } else if (mood === 'angry') {
      faceSvg =
        '<path d="M37 51 L49 56" stroke="#173B2B" stroke-width="2.8" stroke-linecap="round"/>' +
        '<path d="M75 51 L63 56" stroke="#173B2B" stroke-width="2.8" stroke-linecap="round"/>' +
        '<circle cx="44" cy="59" r="3" fill="#173B2B"/>' +
        '<circle cx="68" cy="59" r="3" fill="#173B2B"/>' +
        '<path d="M49 71 Q56 64 63 71" fill="none" stroke="#173B2B" stroke-width="2.6" stroke-linecap="round"/>' +
        '<path d="M84 24 L90 29 M90 24 L84 29 M92 27 L98 27" stroke="#E04444" stroke-width="2.4" stroke-linecap="round"/>';
    } else if (mood === 'hurry') {
      faceSvg =
        '<circle cx="44" cy="57" r="3.4" fill="#173B2B"/>' +
        '<circle cx="68" cy="57" r="3.4" fill="#173B2B"/>' +
        '<ellipse cx="56" cy="69" rx="4.5" ry="3.2" fill="#173B2B"/>' +
        '<path d="M84 40 Q89 48 84 52 Q79 48 84 40 Z" fill="#7AC7E8"/>';
    } else {
      faceSvg =
        '<circle cx="44" cy="57" r="3.4" fill="#173B2B"/>' +
        '<circle cx="42.8" cy="55.6" r="1.1" fill="#FFFFFF"/>' +
        '<circle cx="68" cy="57" r="3.4" fill="#173B2B"/>' +
        '<circle cx="66.8" cy="55.6" r="1.1" fill="#FFFFFF"/>' +
        '<path d="M51 66 Q56 70 61 66" fill="none" stroke="#173B2B" stroke-width="2.4" stroke-linecap="round"/>' +
        '<circle cx="36" cy="63" r="3.8" fill="#F27D68" opacity="0.45"/>' +
        '<circle cx="76" cy="63" r="3.8" fill="#F27D68" opacity="0.45"/>';
    }

    return (
      '<svg viewBox="0 0 112 112">' +
        /* 身体/衣服 */
        '<path d="M26 112 C26 88 38 80 56 80 C74 80 86 88 86 112 Z" fill="' + p.shirt + '" stroke="#173B2B" stroke-width="2.4"/>' +
        '<path d="M46 82 L56 92 L66 82" fill="#FFFBF4" stroke="#173B2B" stroke-width="2"/>' +
        earsSvg +
        /* 头部 */
        '<ellipse cx="56" cy="58" rx="31" ry="26" fill="' + p.body + '" stroke="#173B2B" stroke-width="2.4"/>' +
        '<ellipse cx="56" cy="64" rx="20" ry="15" fill="' + p.belly + '"/>' +
        '<ellipse cx="56" cy="61" rx="3.4" ry="2.2" fill="#173B2B"/>' +
        faceSvg +
      '</svg>'
    );
  }

  function renderCup(cupState) {
    var tea = cupState.tea ? TEA_COLORS[cupState.tea] : null;
    var toppings = cupState.toppings || [];
    var ice = cupState.ice || null;

    var liquidSvg = '';
    if (tea) {
      liquidSvg =
        '<path d="M20 34 L72 34 L65 86 Q64 91 58 91 L34 91 Q28 91 27 86 Z" fill="' + tea.liquid + '"/>' +
        '<ellipse cx="46" cy="34" rx="26" ry="4.5" fill="' + tea.top + '"/>';
    }

    var toppingSvg = '';
    if (toppings.indexOf('yuni') !== -1) {
      toppingSvg +=
        '<path d="M26 76 Q36 70 46 76 T66 76 L64 87 Q63 91 58 91 L34 91 Q29 91 28 87 Z" fill="#B492C9" opacity="0.92"/>';
    }
    if (toppings.indexOf('bobo') !== -1) {
      var dots = [
        [33, 85], [41, 86], [49, 85], [57, 86], [37, 79], [46, 80], [55, 79]
      ];
      toppingSvg += dots.map(function (d) {
        return '<circle cx="' + d[0] + '" cy="' + d[1] + '" r="3.4" fill="#4E2D1E"/>' +
               '<circle cx="' + (d[0] - 1) + '" cy="' + (d[1] - 1) + '" r="1" fill="#A67A62"/>';
      }).join('');
    }
    if (toppings.indexOf('cuidong') !== -1) {
      toppingSvg +=
        '<rect x="30" y="64" width="9" height="8" rx="2" fill="#E8F8ED" stroke="#9FD1AE" stroke-width="1" transform="rotate(-10 34 68)"/>' +
        '<rect x="44" y="66" width="9" height="8" rx="2" fill="#E8F8ED" stroke="#9FD1AE" stroke-width="1" transform="rotate(8 48 70)"/>' +
        '<rect x="55" y="62" width="8" height="8" rx="2" fill="#E8F8ED" stroke="#9FD1AE" stroke-width="1" transform="rotate(-6 59 66)"/>';
    }
    if (toppings.indexOf('buding') !== -1) {
      toppingSvg +=
        '<path d="M31 73 Q46 66 61 73 L59 81 Q46 84 33 81 Z" fill="#F5CE62" stroke="#D9A82E" stroke-width="1.2"/>';
    }
    if (toppings.indexOf('naigai') !== -1) {
      toppingSvg +=
        '<path d="M18 33 Q24 25 32 30 Q40 23 48 29 Q56 24 64 30 Q70 26 74 33 L72 41 Q64 45 56 40 Q46 46 36 40 Q26 44 20 40 Z" fill="#FFFDF8" stroke="#E8DEC8" stroke-width="1.2"/>';
    }

    var iceSvg = '';
    if (ice === 'less') {
      iceSvg =
        '<rect x="29" y="42" width="11" height="10" rx="2.5" fill="#FFFFFF" fill-opacity="0.62" stroke="#FFFFFF" stroke-width="1.2" transform="rotate(-12 34 47)"/>' +
        '<rect x="50" y="44" width="11" height="10" rx="2.5" fill="#FFFFFF" fill-opacity="0.62" stroke="#FFFFFF" stroke-width="1.2" transform="rotate(14 55 49)"/>';
    } else if (ice === 'normal') {
      iceSvg =
        '<rect x="25" y="40" width="11" height="10" rx="2.5" fill="#FFFFFF" fill-opacity="0.68" stroke="#FFFFFF" stroke-width="1.2" transform="rotate(-14 30 45)"/>' +
        '<rect x="40" y="45" width="11" height="10" rx="2.5" fill="#FFFFFF" fill-opacity="0.68" stroke="#FFFFFF" stroke-width="1.2" transform="rotate(8 45 50)"/>' +
        '<rect x="54" y="40" width="11" height="10" rx="2.5" fill="#FFFFFF" fill-opacity="0.68" stroke="#FFFFFF" stroke-width="1.2" transform="rotate(16 59 45)"/>' +
        '<rect x="36" y="36" width="10" height="9" rx="2.5" fill="#FFFFFF" fill-opacity="0.58" stroke="#FFFFFF" stroke-width="1.2" transform="rotate(-6 41 40)"/>';
    } else if (ice === 'warm') {
      iceSvg =
        '<path d="M35 16 Q32 10 36 5" fill="none" stroke="#EA5B38" stroke-width="2" stroke-linecap="round" opacity="0.75"/>' +
        '<path d="M56 16 Q59 10 55 5" fill="none" stroke="#EA5B38" stroke-width="2" stroke-linecap="round" opacity="0.75"/>';
    }

    return (
      '<svg viewBox="0 0 92 104">' +
        /* 粗吸管 */
        '<rect x="44" y="4" width="8" height="32" rx="3" fill="#EA5B38" stroke="#173B2B" stroke-width="2" transform="rotate(10 48 18)"/>' +
        /* 透明杯身底 */
        '<path d="M18 26 L74 26 L67 88 Q66 94 58 94 L34 94 Q26 94 25 88 Z" fill="rgba(255,252,245,0.78)"/>' +
        liquidSvg +
        toppingSvg +
        iceSvg +
        /* 杯身轮廓与高光 */
        '<path d="M18 26 L74 26 L67 88 Q66 94 58 94 L34 94 Q26 94 25 88 Z" fill="none" stroke="#173B2B" stroke-width="2.6" stroke-linejoin="round"/>' +
        '<path d="M25 38 L29 82" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round" opacity="0.65"/>' +
        /* 封口盖 */
        '<rect x="14" y="21" width="64" height="8" rx="4" fill="#173B2B"/>' +
        '<rect x="34" y="54" width="24" height="14" rx="4" fill="#FFFBF4" fill-opacity="0.82"/>' +
        '<circle cx="46" cy="61" r="3" fill="#EA5B38"/>' +
      '</svg>'
    );
  }

  function renderBadgeIcon(badgeId) {
    var configs = {
      night_ssr: { bg: '#173B2B', ring: '#F4B942', inner: '#EA5B38', star: true },
      first_cup: { bg: '#FCE5DC', ring: '#EA5B38', inner: '#173B2B', star: false },
      combo_5: { bg: '#FDF2D4', ring: '#E59A1B', inner: '#EA5B38', star: false },
      yuni_fan: { bg: '#EFE6F7', ring: '#9872B8', inner: '#5B3A75', star: false },
      star_10: { bg: '#E1F2E8', ring: '#2F8F5B', inner: '#173B2B', star: false },
      perfect_run: { bg: '#E6F1FA', ring: '#3B82B6', inner: '#173B2B', star: false }
    };
    var c = configs[badgeId] || configs.first_cup;

    var symbol = '';
    if (badgeId === 'night_ssr') {
      symbol =
        '<path d="M24 22 L40 22 L38 43 Q37 46 34 46 L30 46 Q27 46 26 43 Z" fill="#F9D776" stroke="#FFFBF4" stroke-width="1.8"/>' +
        '<rect x="30" y="13" width="4" height="10" rx="1.5" fill="#EA5B38"/>' +
        '<path d="M46 15 L48 19 L52 21 L48 23 L46 27 L44 23 L40 21 L44 19 Z" fill="#FFF2B2"/>';
    } else if (badgeId === 'combo_5') {
      symbol =
        '<path d="M33 16 C27 25 22 29 22 36 A10 10 0 0 0 42 36 C42 29 37 24 33 16 Z" fill="#EA5B38"/>' +
        '<path d="M32 27 C29 31 28 34 28 37 A4 4 0 0 0 36 37 C36 34 34 31 32 27 Z" fill="#F9D776"/>';
    } else if (badgeId === 'yuni_fan') {
      symbol =
        '<circle cx="26" cy="36" r="5" fill="#6B468A"/>' +
        '<circle cx="38" cy="36" r="5" fill="#6B468A"/>' +
        '<circle cx="32" cy="26" r="6" fill="#B492C9"/>';
    } else if (badgeId === 'star_10') {
      symbol =
        '<polygon points="32,16 36,26 47,27 39,34 41,45 32,39 23,45 25,34 17,27 28,26" fill="#2F8F5B"/>';
    } else if (badgeId === 'perfect_run') {
      symbol =
        '<path d="M22 33 L29 40 L44 23" fill="none" stroke="#173B2B" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>';
    } else {
      symbol =
        '<path d="M23 23 L41 23 L38 43 L26 43 Z" fill="#EA5B38"/>' +
        '<rect x="20" y="20" width="24" height="4" rx="2" fill="#173B2B"/>';
    }

    return (
      '<svg viewBox="0 0 64 64">' +
        '<circle cx="32" cy="32" r="28" fill="' + c.bg + '" stroke="' + c.ring + '" stroke-width="3.5"/>' +
        '<circle cx="32" cy="32" r="22" fill="none" stroke="' + c.ring + '" stroke-width="1.2" stroke-dasharray="3 3" opacity="0.7"/>' +
        symbol +
      '</svg>'
    );
  }

  function renderSoundIcon(enabled) {
    if (enabled) {
      return (
        '<svg viewBox="0 0 24 24" fill="none">' +
          '<path d="M4 9.5H8L13 5V19L8 14.5H4V9.5Z" fill="#173B2B"/>' +
          '<path d="M16.5 8.5C17.8 9.8 17.8 14.2 16.5 15.5" stroke="#EA5B38" stroke-width="2" stroke-linecap="round"/>' +
          '<path d="M19.2 6C21.6 8.6 21.6 15.4 19.2 18" stroke="#EA5B38" stroke-width="2" stroke-linecap="round"/>' +
        '</svg>'
      );
    }
    return (
      '<svg viewBox="0 0 24 24" fill="none">' +
        '<path d="M4 9.5H8L13 5V19L8 14.5H4V9.5Z" fill="#8A9890"/>' +
        '<path d="M16 9L21 15M21 9L16 15" stroke="#8A9890" stroke-width="2" stroke-linecap="round"/>' +
      '</svg>'
    );
  }

  global.MilkTeaArt = {
    TEA_COLORS: TEA_COLORS,
    renderLanternStrip: renderLanternStrip,
    renderHeroIllustration: renderHeroIllustration,
    renderCustomer: renderCustomer,
    renderCup: renderCup,
    renderBadgeIcon: renderBadgeIcon,
    renderSoundIcon: renderSoundIcon
  };
})(window);

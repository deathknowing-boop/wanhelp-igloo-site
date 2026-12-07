/* 6 套高颜值小红书美学主题 + 3 套示例文案预设 */
(function (global) {
  'use strict';

  var THEMES = [
    {
      id: 'magazine',
      name: '暖杏杂志',
      desc: '质感编辑风',
      bg: '#FAF5EB',
      surface: '#FFFDF8',
      ink: '#173B2B',
      muted: '#5D6E64',
      accent: '#EA5B38',
      highlightBg: '#FDE4C8',
      border: '#E5DAC5',
      pattern: 'dots',
      swatchBg: '#FAF5EB',
      swatchFg: '#173B2B',
      swatchTag: 'Aa'
    },
    {
      id: 'notes',
      name: '备忘录风',
      desc: '清单感',
      bg: '#FFFDF6',
      surface: '#FFFFFF',
      ink: '#222222',
      muted: '#7A756B',
      accent: '#E09F1F',
      highlightBg: '#FFF1A8',
      border: '#EAE4D5',
      pattern: 'notes',
      swatchBg: '#FFFDF6',
      swatchFg: '#D18F0B',
      swatchTag: '清单'
    },
    {
      id: 'journal',
      name: '奶油手账',
      desc: '方格纸笔记',
      bg: '#FDF7ED',
      surface: '#FFFDF9',
      ink: '#3C2E28',
      muted: '#7B6B63',
      accent: '#D96B52',
      highlightBg: '#FCE0D8',
      border: '#EBDCCB',
      pattern: 'grid',
      swatchBg: '#FDF7ED',
      swatchFg: '#D96B52',
      swatchTag: '手账'
    },
    {
      id: 'noir',
      name: '极简黑金',
      desc: '高级大字报',
      bg: '#141716',
      surface: '#1C211F',
      ink: '#F7F3EA',
      muted: '#A3ABA6',
      accent: '#F2C166',
      highlightBg: '#3D321B',
      border: '#2E3632',
      pattern: 'frame',
      swatchBg: '#141716',
      swatchFg: '#F2C166',
      swatchTag: '大字'
    },
    {
      id: 'mint',
      name: '薄荷清新',
      desc: '通透卡片流',
      bg: '#E8F3EC',
      surface: '#FFFFFF',
      ink: '#163829',
      muted: '#537365',
      accent: '#2B8A5C',
      highlightBg: '#D4F2DF',
      border: '#CFE3D6',
      pattern: 'card',
      swatchBg: '#E8F3EC',
      swatchFg: '#2B8A5C',
      swatchTag: '清新'
    },
    {
      id: 'paper',
      name: '复古报刊',
      desc: '干货深度感',
      bg: '#F3ECE0',
      surface: '#FAF5EA',
      ink: '#211F1D',
      muted: '#696259',
      accent: '#B83A2D',
      highlightBg: '#F4D8CF',
      border: '#C9BFA9',
      pattern: 'newspaper',
      swatchBg: '#F3ECE0',
      swatchFg: '#B83A2D',
      swatchTag: '特刊'
    }
  ];

  var PRESETS = [
    {
      id: 'checklist',
      label: '干货清单',
      title: '整理桌面的 4 个小习惯',
      subtitle: '每天两分钟，桌面不再越堆越乱',
      tag: '生活整理',
      author: '@你的账号',
      body: [
        '# 01 每样东西有个家',
        '笔、充电线、便签，各自固定放一个地方。**用完放回原处**，下次就不用找。',
        '- 抽屉里用小盒子分格',
        '- 常用的放右手边',
        '---',
        '# 02 桌上只留今天要用的',
        '明天才用的资料先收进文件夹。桌面空出来，心里也没那么乱。',
        '> 桌面是给今天用的。',
        '---',
        '# 03 下班前收一次',
        '关电脑之前，杯子拿去洗、纸张归位、垃圾扔掉。**第二天坐下就能开始。**',
        '- 每周五再清一次抽屉'
      ].join('\n')
    },
    {
      id: 'pitfall',
      label: '避坑复盘',
      title: '第一次自己做手账，我踩过的 3 个坑',
      subtitle: '写给刚开始做手账的人',
      tag: '手账复盘',
      author: '@你的账号',
      body: [
        '# 坑一：一开始就买齐所有工具',
        '贴纸、胶带、印章买了一大堆，真正常用的只有**一支笔和一卷胶带**。',
        '> 先用手边有的，缺什么再补。',
        '---',
        '# 坑二：每页都想做得很满',
        '页面塞满以后反而不想翻。**留白多一点**，过几个月回看更舒服。',
        '---',
        '# 坑三：断了几天就放弃',
        '漏写几天很正常。**从今天接着写**就行，不用补齐前面的空白。'
      ].join('\n')
    },
    {
      id: 'quotes',
      label: '认知金句',
      title: '先做完，再做好',
      subtitle: '写给想动手做点小东西的人',
      tag: '随手笔记',
      author: '@你的账号',
      body: [
        '# 01 先做出第一版',
        '> 第一版不用好看，先让它能用。',
        '能用以后，你才知道下一步该改哪里。',
        '---',
        '# 02 一次只改一处',
        '改得太多，就说不清是哪一处起了作用。**每次只动一个地方。**',
        '- 今天改标题',
        '- 明天改配色',
        '---',
        '# 03 留下记录',
        '> 每改一次，写一行：改了什么，为什么改。'
      ].join('\n')
    }
  ];

  global.CardTemplates = {
    THEMES: THEMES,
    PRESETS: PRESETS,
    getTheme: function (id) {
      for (var i = 0; i < THEMES.length; i++) {
        if (THEMES[i].id === id) return THEMES[i];
      }
      return THEMES[0];
    }
  };
})(window);

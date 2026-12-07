// 由 beats.mjs 从 beats30.csv 生成，不要手改；改节奏请改 CSV 再跑一遍
window.BEATS = {
 "bpm": 120,
 "fps": 30,
 "beat": 0.5,
 "duration": 30,
 "source": "beats30.csv",
 "sections": [
  {
   "name": "钩子",
   "t": 0,
   "end": 4
  },
  {
   "name": "铺垫",
   "t": 4,
   "end": 12
  },
  {
   "name": "招牌动作",
   "t": 12,
   "end": 22
  },
  {
   "name": "收尾",
   "t": 22,
   "end": 30
  }
 ],
 "events": [
  {
   "beat": 0,
   "t": 0,
   "frame": 0,
   "sec": "钩子",
   "ev": "look",
   "h": 0,
   "line": "那颗星，我要了",
   "sfx": "pop",
   "mark": ""
  },
  {
   "beat": 2,
   "t": 1,
   "frame": 30,
   "sec": "钩子",
   "ev": "twinkle",
   "h": 0,
   "line": "",
   "sfx": "sparkle",
   "mark": ""
  },
  {
   "beat": 7,
   "t": 3.5,
   "frame": 105,
   "sec": "钩子",
   "ev": "",
   "h": 0,
   "line": "-",
   "sfx": "",
   "mark": ""
  },
  {
   "beat": 8,
   "t": 4,
   "frame": 120,
   "sec": "铺垫",
   "ev": "crouch",
   "h": 0,
   "line": "",
   "sfx": "",
   "mark": ""
  },
  {
   "beat": 9,
   "t": 4.5,
   "frame": 135,
   "sec": "铺垫",
   "ev": "jump",
   "h": 420,
   "line": "",
   "sfx": "jump",
   "mark": ""
  },
  {
   "beat": 11,
   "t": 5.5,
   "frame": 165,
   "sec": "铺垫",
   "ev": "land",
   "h": 0,
   "line": "",
   "sfx": "land",
   "mark": ""
  },
  {
   "beat": 12,
   "t": 6,
   "frame": 180,
   "sec": "铺垫",
   "ev": "",
   "h": 0,
   "line": "差一点",
   "sfx": "pop",
   "mark": ""
  },
  {
   "beat": 15,
   "t": 7.5,
   "frame": 225,
   "sec": "铺垫",
   "ev": "",
   "h": 0,
   "line": "-",
   "sfx": "",
   "mark": ""
  },
  {
   "beat": 16,
   "t": 8,
   "frame": 240,
   "sec": "铺垫",
   "ev": "crouch",
   "h": 0,
   "line": "",
   "sfx": "",
   "mark": ""
  },
  {
   "beat": 17,
   "t": 8.5,
   "frame": 255,
   "sec": "铺垫",
   "ev": "jump",
   "h": 560,
   "line": "",
   "sfx": "jump",
   "mark": ""
  },
  {
   "beat": 19,
   "t": 9.5,
   "frame": 285,
   "sec": "铺垫",
   "ev": "land",
   "h": 0,
   "line": "",
   "sfx": "land",
   "mark": ""
  },
  {
   "beat": 20,
   "t": 10,
   "frame": 300,
   "sec": "铺垫",
   "ev": "",
   "h": 0,
   "line": "再高一点点",
   "sfx": "pop",
   "mark": ""
  },
  {
   "beat": 24,
   "t": 12,
   "frame": 360,
   "sec": "招牌动作",
   "ev": "crouch",
   "h": 0,
   "line": "-",
   "sfx": "",
   "mark": ""
  },
  {
   "beat": 26,
   "t": 13,
   "frame": 390,
   "sec": "招牌动作",
   "ev": "jump",
   "h": 700,
   "line": "",
   "sfx": "jump",
   "mark": ""
  },
  {
   "beat": 28,
   "t": 14,
   "frame": 420,
   "sec": "招牌动作",
   "ev": "grab",
   "h": 0,
   "line": "",
   "sfx": "ding",
   "mark": "高潮"
  },
  {
   "beat": 30,
   "t": 15,
   "frame": 450,
   "sec": "招牌动作",
   "ev": "land",
   "h": 0,
   "line": "",
   "sfx": "land",
   "mark": ""
  },
  {
   "beat": 31,
   "t": 15.5,
   "frame": 465,
   "sec": "招牌动作",
   "ev": "",
   "h": 0,
   "line": "摘到了！",
   "sfx": "pop",
   "mark": ""
  },
  {
   "beat": 36,
   "t": 18,
   "frame": 540,
   "sec": "招牌动作",
   "ev": "glow",
   "h": 0,
   "line": "",
   "sfx": "sparkle",
   "mark": ""
  },
  {
   "beat": 44,
   "t": 22,
   "frame": 660,
   "sec": "收尾",
   "ev": "bye",
   "h": 0,
   "line": "明天见",
   "sfx": "pop",
   "mark": ""
  },
  {
   "beat": 60,
   "t": 30,
   "frame": 900,
   "sec": "收尾",
   "ev": "end",
   "h": 0,
   "line": "",
   "sfx": "",
   "mark": ""
  }
 ]
};

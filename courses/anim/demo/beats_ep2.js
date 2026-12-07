// 由 beats.mjs 从 beats_ep2.csv 生成，不要手改；改节奏请改 CSV 再跑一遍
window.BEATS = {
 "bpm": 100,
 "fps": 30,
 "beat": 0.6,
 "duration": 30,
 "source": "beats_ep2.csv",
 "sections": [
  {
   "name": "钩子",
   "t": 0,
   "end": 3.6
  },
  {
   "name": "铺垫",
   "t": 3.6,
   "end": 8.4
  },
  {
   "name": "招牌动作",
   "t": 8.4,
   "end": 21.6
  },
  {
   "name": "收尾",
   "t": 21.6,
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
   "line": "今天的星星挂得更高",
   "sfx": "pop",
   "mark": ""
  },
  {
   "beat": 2,
   "t": 1.2,
   "frame": 36,
   "sec": "钩子",
   "ev": "twinkle",
   "h": 0,
   "line": "",
   "sfx": "sparkle",
   "mark": ""
  },
  {
   "beat": 5,
   "t": 3,
   "frame": 90,
   "sec": "钩子",
   "ev": "",
   "h": 0,
   "line": "-",
   "sfx": "",
   "mark": ""
  },
  {
   "beat": 6,
   "t": 3.6,
   "frame": 108,
   "sec": "铺垫",
   "ev": "crouch",
   "h": 0,
   "line": "",
   "sfx": "",
   "mark": ""
  },
  {
   "beat": 7,
   "t": 4.2,
   "frame": 126,
   "sec": "铺垫",
   "ev": "jump",
   "h": 480,
   "line": "",
   "sfx": "jump",
   "mark": ""
  },
  {
   "beat": 9,
   "t": 5.4,
   "frame": 162,
   "sec": "铺垫",
   "ev": "land",
   "h": 0,
   "line": "",
   "sfx": "land",
   "mark": ""
  },
  {
   "beat": 10,
   "t": 6,
   "frame": 180,
   "sec": "铺垫",
   "ev": "",
   "h": 0,
   "line": "先热个身",
   "sfx": "pop",
   "mark": ""
  },
  {
   "beat": 14,
   "t": 8.4,
   "frame": 252,
   "sec": "招牌动作",
   "ev": "crouch",
   "h": 0,
   "line": "-",
   "sfx": "",
   "mark": ""
  },
  {
   "beat": 16,
   "t": 9.6,
   "frame": 288,
   "sec": "招牌动作",
   "ev": "jump",
   "h": 720,
   "line": "",
   "sfx": "jump",
   "mark": ""
  },
  {
   "beat": 18,
   "t": 10.8,
   "frame": 324,
   "sec": "招牌动作",
   "ev": "grab",
   "h": 0,
   "line": "",
   "sfx": "ding",
   "mark": "高潮"
  },
  {
   "beat": 20,
   "t": 12,
   "frame": 360,
   "sec": "招牌动作",
   "ev": "land",
   "h": 0,
   "line": "",
   "sfx": "land",
   "mark": ""
  },
  {
   "beat": 21,
   "t": 12.6,
   "frame": 378,
   "sec": "招牌动作",
   "ev": "",
   "h": 0,
   "line": "一次就够",
   "sfx": "pop",
   "mark": ""
  },
  {
   "beat": 26,
   "t": 15.6,
   "frame": 468,
   "sec": "招牌动作",
   "ev": "glow",
   "h": 0,
   "line": "",
   "sfx": "sparkle",
   "mark": ""
  },
  {
   "beat": 36,
   "t": 21.6,
   "frame": 648,
   "sec": "收尾",
   "ev": "bye",
   "h": 0,
   "line": "明天见",
   "sfx": "pop",
   "mark": ""
  },
  {
   "beat": 50,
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

// 买菜清单的合并规则（纯计算，不碰页面）：同名相加、单位统一、按菜场区域分组、份数换算
// mergeShopping(ids, servings, recipes) → { groups: [{ name, items: [...] }], problems: [...] }
(function () {
  // 1. 同一样东西的不同叫法
  var ALIAS = { "西红柿": "番茄", "大蒜": "蒜", "小葱": "葱", "油": "食用油", "上海青": "小青菜" };
  // 2. 通用单位先换成克、毫升
  var STD = { "千克": ["克", 1000], "斤": ["克", 500], "汤匙": ["毫升", 15], "茶匙": ["毫升", 5] };
  // 3. 每样东西买菜时用什么单位；别的单位怎么折（约数，写在页面上）
  var ITEMS = {
    "番茄": { g: "蔬菜", u: "个", conv: { "克": 1 / 150 } },
    "土豆": { g: "蔬菜", u: "克", conv: { "个": 200 } },
    "青椒": { g: "蔬菜", u: "个" },
    "洋葱": { g: "蔬菜", u: "个" },
    "葱": { g: "蔬菜", u: "根" },
    "姜": { g: "蔬菜", u: "克", conv: { "片": 5 } },
    "蒜": { g: "蔬菜", u: "瓣" },
    "西兰花": { g: "蔬菜", u: "克", conv: { "颗": 400 } },
    "小青菜": { g: "蔬菜", u: "克" },
    "香菇": { g: "蔬菜", u: "朵" },
    "鸡蛋": { g: "肉蛋", u: "个" },
    "五花肉": { g: "肉蛋", u: "克" },
    "猪肉末": { g: "肉蛋", u: "克" },
    "牛腩": { g: "肉蛋", u: "克" },
    "鲈鱼": { g: "肉蛋", u: "条" },
    "嫩豆腐": { g: "豆制品", u: "克", conv: { "块": 400 } },
    "盐": { g: "调料", u: "克" }, "糖": { g: "调料", u: "克" }, "冰糖": { g: "调料", u: "克" },
    "食用油": { g: "调料", u: "毫升" }, "生抽": { g: "调料", u: "毫升" }, "老抽": { g: "调料", u: "毫升" },
    "料酒": { g: "调料", u: "毫升" }, "醋": { g: "调料", u: "毫升" },
    "豆瓣酱": { g: "调料", u: "克" }, "淀粉": { g: "调料", u: "克" }, "花椒粉": { g: "调料", u: "克" }
  };
  var GROUPS = ["蔬菜", "肉蛋", "豆制品", "调料"];
  var COUNT = { "个": 1, "根": 1, "瓣": 1, "条": 1, "朵": 1, "颗": 1, "块": 1 };

  function r2(x) { return Math.round(x * 100 + 1e-9) / 100; }
  function fmt(x) { return String(r2(x)); }
  // 买的数量：论个的向上取整；论克、毫升的四舍五入到整数
  function buyOf(q, u) { return COUNT[u] ? Math.ceil(r2(q) - 1e-9) : Math.round(r2(q) + 1e-9); }

  function toCanon(name, qty, unit) {
    var it = ITEMS[name];
    if (!it) return { err: "清单里没有「" + name + "」这一样，先在 ITEMS 里加上它的分组和单位" };
    var q = qty, u = unit;
    if (STD[u]) { q = q * STD[u][1]; u = STD[u][0]; }
    if (u === it.u) return { q: q };
    if (it.conv && it.conv[u] != null) return { q: q * it.conv[u], via: u };
    if (it.conv && STD[unit] && it.conv[unit] != null) return { q: qty * it.conv[unit], via: unit };
    return { err: "「" + name + "」写的是「" + unit + "」，换不成「" + it.u + "」：补一条折算" };
  }

  window.SHOP_RULES = { ALIAS: ALIAS, STD: STD, ITEMS: ITEMS, GROUPS: GROUPS };

  window.mergeShopping = function (ids, servings, recipes) {
    var byId = {}; recipes.forEach(function (r) { byId[r.id] = r; });
    var map = {}, order = [], problems = [];
    ids.forEach(function (id, day) {
      var r = byId[id]; if (!r) return;
      var k = servings / r.serves;
      r.ingredients.forEach(function (ing) {
        var name = ALIAS[ing.name] || ing.name;
        var raw = ing.qty * k;
        var c = toCanon(name, raw, ing.unit);
        if (c.err) { problems.push(r.name + "：" + c.err); return; }
        if (!map[name]) { map[name] = { name: name, group: ITEMS[name].g, unit: ITEMS[name].u, qty: 0, from: [] }; order.push(name); }
        var m = map[name];
        m.qty += c.q;
        var txt = fmt(raw) + " " + ing.unit + (ing.name !== name ? "（写作「" + ing.name + "」）" : "");
        if (c.via || STD[ing.unit]) txt += " → " + fmt(c.q) + " " + m.unit;
        m.from.push({ dish: r.name, text: txt });
      });
    });
    var groups = GROUPS.map(function (g) {
      return {
        name: g,
        items: order.filter(function (n) { return map[n].group === g; }).map(function (n) {
          var m = map[n]; m.qty = r2(m.qty); m.buy = buyOf(m.qty, m.unit); m.exact = COUNT[m.unit] ? m.buy === m.qty : true; return m;
        })
      };
    });
    return { groups: groups, problems: problems };
  };
})();

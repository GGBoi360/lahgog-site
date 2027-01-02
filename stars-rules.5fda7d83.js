/* eslint-disable */ // Written by tools/pages.mjs from content/app/stars-rules.js: change it there.
// The stars game's rules, with nothing of the screen in them (docs/design/daily-games.md): garden parties at night with stars that each
// hide in their own way. There is a minute and a half to begin with. Whoever finds a garden's stars gets more time and goes on to the next, harder
// one. The day's number decides where everything is, time moves in fixed steps (60 a second), and a game is its day and its
// presses, so the server gets the same score from them.
//
// The garden is 1000 steps wide and 1300 high. Everything in it has a foot (x, y), and whatever stands lower hides what is
// behind it. stars-map.js has each thing's outline, so that how much of a star shows is known, not guessed.
(function (root) {
  'use strict';
  var MAP = root.LahgogGarden;
  var RATE = 60, W = 1000, H = 1300, CELL = 8;
  var START = 90 * RATE;
  var MISS = 3 * RATE; // what a wrong press costs
  var FAKE = 5 * RATE; // and a false star
  var HINT = 10 * RATE;
  var REST = 160, TURN = 100; // between two gardens the clock stands still: the last star flies, and then it is dark until the lights go on
  /**
   * `many` stars in a garden, `back` of them behind things; `r`: how big those are, and how much of them shows; `gift`: seconds for
   * finding them all. Past the last one, the last again: there is always another garden, for whoever has the time. (Twice as many seconds were "too generous": the owner, 2027-01-02.)
   */
  var LEVELS = [
    { many: 10, back: 3, r: 28, least: 0.42, most: 0.62, gift: 30 },
    { many: 10, back: 3, r: 26, least: 0.36, most: 0.54, gift: 25 },
    { many: 10, back: 3, r: 26, least: 0.35, most: 0.53, gift: 22, dark: true },
    { many: 10, back: 3, r: 25, least: 0.34, most: 0.5, gift: 20, fakes: 2 },
    { many: 10, back: 4, r: 24, least: 0.32, most: 0.47, gift: 18, dark: true, fakes: 3 },
  ];
  var levelOf = function (n) { return LEVELS[Math.min(n, LEVELS.length - 1)]; };
  var giftOf = function (n) { return n < LEVELS.length ? LEVELS[n].gift : Math.max(10, 18 - 2 * (n - LEVELS.length + 1)); };
  var TOUCH = 58; // a press this near a star's middle finds it: about a finger on a phone
  var EACH = 300; // points for a star
  var QUICK = 200; // and up to this many more, the sooner after the one before it; nothing after eight seconds
  var WHOLE = 500; // for a whole garden, times its level

  // How much ground each thing takes: half its width, and half its depth.
  var ROOM = {
    tent: [178, 100], table: [150, 92], pond: [212, 112], tree: [62, 40], post: [26, 16], bush: [112, 52], bushPink: [112, 52],
    giftRed: [84, 54], giftBlue: [84, 54], giftMint: [54, 36], giftViolet: [60, 40], giftPeach: [46, 30], balloonsA: [34, 22], balloonsB: [34, 22], balloonsDots: [36, 24], balloonsStar: [36, 24],
    mushrooms: [72, 36], mushroomsStar: [72, 36], cat: [80, 44], teddy: [62, 42], gnome: [44, 28], jar: [58, 40], plate: [98, 64], lantern: [40, 28], lanternRose: [38, 26],
    pouf: [72, 48], poufBlue: [72, 48], beachBall: [50, 36], macarons: [38, 28], cup: [42, 30], hat: [42, 28], stones: [72, 40], flowers: [78, 46],
  };
  // Behind what a star may stand, so that only some of it shows.
  var TALL = ['bush', 'bushPink', 'giftRed', 'giftBlue', 'giftMint', 'giftViolet', 'giftPeach', 'teddy', 'cat', 'gnome', 'pouf', 'poufBlue', 'beachBall', 'table', 'tent', 'tree', 'balloonsA', 'balloonsB', 'mushrooms', 'cup'];
  /**
   * Places on things where a star may be, from the thing's foot: x, y, how big, its color (none: a gold one), and how flat it lies. Measured
   * on the pictures. `on`: the things that have them. Found, it is gone, and the thing is as it always was.
   */
  var MILK = '#f0e5d2', PINK = '#e27a8b', RUST = '#e58460';
  var SPOTS = {
    mushroom: { on: ['mushrooms'], at: [[-12, -73, 16, '#f6efe0'], [-42, -55, 16, '#f6efe0'], [-5, -41, 17, '#f6efe0'], [-35, -21, 16, '#f6efe0'], [23, -69, 15, '#f6efe0'], [27, -33, 15, '#f6efe0'], [58, -6, 13, '#f6efe0'], [43, 7, 13, '#f6efe0']] },
    balloon: { on: ['balloonsDots'], at: [[56, -156, 14, '#eadfcb'], [79, -158, 14, '#eadfcb'], [67, -141, 14, '#eadfcb'], [67, -173, 14, '#eadfcb'], [41, -144, 13, '#eadfcb'], [-54, -163, 17, '#ff94a6'], [1, -205, 17, '#ffcf70']] },
    shiny: { on: ['balloonsA'], at: [[-47, -143, 17, '#ff94a6'], [1, -181, 17, '#ffcf70'], [58, -148, 15, '#86d0f0']] },
    glossy: { on: ['balloonsB'], at: [[-47, -143, 17, '#c9b6f8'], [1, -181, 17, '#ffc3d4'], [58, -148, 15, '#a5e4b6']] },
    hat: { on: ['hat'], at: [[1, -65, 18], [-1, 3, 13, '#f3f4ee'], [-18, -2, 13, '#f3f4ee'], [18, -2, 13, '#f3f4ee'], [-12, -18, 13, '#f3f4ee'], [8, -18, 13, '#f3f4ee']] },
    cup: { on: ['cup'], at: [[0, -67, 18], [-16, -28, 15, '#ffb9c9'], [18, -32, 15, '#ffb9c9']] },
    gnome: { on: ['gnome'], at: [[-5, -102, 14, '#ff97a0'], [6, -82, 15, '#ff97a0'], [0, 9, 14], [-5, -136, 17]] },
    teddy: { on: ['teddy'], at: [[0, -5, 18, '#b67f4b'], [0, -33, 15]] },
    cat: { on: ['cat'], at: [[0, -37, 16], [9, -162, 16], [0, -4, 17, '#ffc27d']] },
    cake: { on: ['table'], at: [[-44, -117, 15], [10, -119, 15], [40, -98, 15], [-60, -140, 14], [62, -146, 14], [-18, -72, 15, '#fff4ea', 0.8], [-100, -102, 16, '#f3cdd0', 0.67], [102, -98, 16, '#f3cdd0', 0.67]] },
    cloth: { on: ['table'], at: [[-78, 46, 17, PINK], [-18, 57, 17, PINK], [46, 50, 17, PINK], [98, 26, 16, PINK], [-106, 33, 16, MILK], [-46, 46, 17, MILK], [17, 57, 17, MILK], [76, 42, 17, MILK]] },
    tent: { on: ['tent'], at: [[-113, -42, 19, MILK], [-76, -122, 17, MILK], [-22, -74, 18, MILK], [80, -62, 18, MILK], [135, 11, 18, MILK], [-64, -82, 18, RUST], [15, -120, 18, RUST], [78, -110, 17, RUST], [1, -252, 21], [0, 24, 21, '#eda83c']] },
    pouf: { on: ['pouf'], at: [[0, -43, 17], [-39, -7, 17, RUST], [35, -7, 17, RUST], [0, 5, 17, MILK]] },
    pillow: { on: ['poufBlue'], at: [[0, -43, 17], [-39, -7, 17, '#6a95e2'], [35, -7, 17, '#6a95e2'], [0, 5, 17, '#dbe8f6']] },
    beach: { on: ['beachBall'], at: [[14, -33, 16, '#e77a8c'], [14, -74, 15, '#fff0bd'], [0, -6, 15, '#a6e0f3'], [-41, -40, 13, '#ffc2cc']] },
    post: { on: ['post'], at: [[0, -235, 19]] },
    lamp: { on: ['lantern', 'lanternRose'], at: [[0, -33, 15, '#ef9a2c']] },
    macaron: { on: ['macarons'], at: [[-3, -70, 18, '#f1e8ff', 0.72], [-3, -14, 14, '#ffd0d6', 0.8]] },
    duck: { on: ['duck'], at: [[11, -13, 14, '#ffe68a']] },
    stone: { on: ['stones'], at: [[-39, -7, 18, '#cfc6dc', 0.67], [37, 9, 17, '#cfc6dc', 0.67]] },
    leaves: { on: ['bush', 'bushPink'], at: [[-58, -34, 17], [0, -72, 17], [48, -52, 17], [-26, -48, 17], [20, -28, 17], [70, -24, 16]] },
    blossom: { on: ['bushPink'], at: [[-50, -40, 15, '#ffabc0'], [-8, -66, 15, '#ffabc0'], [40, -58, 15, '#ffabc0'], [10, -30, 15, '#ffabc0'], [62, -30, 14, '#ffabc0']] },
  };
  /** The ways to hide that aren't behind something. A day goes through all of them before one comes back. */
  var WAYS = ['flowers', 'plate', 'jar', 'string', 'pond', 'light', 'fly', 'print', 'lemon'].concat(Object.keys(SPOTS));
  var BACK_ROW = ['bush', 'bushPink', 'bush', 'bush', 'bushPink'];

  /** Numbers from 0 to 1 that the day alone decides (mulberry32). */
  function dice(day) {
    var a = (day * 1597334677 + 0x3c6ef372) >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      var t = Math.imul(a ^ (a >>> 15), a | 1);
      t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function mix(roll, list) {
    var left = list.slice(), out = [];
    while (left.length) out.push(left.splice(Math.floor(roll() * left.length), 1)[0]);
    return out;
  }

  // ---- outlines ----
  var outlines = {};
  function outline(kind) {
    if (outlines[kind]) return outlines[kind];
    var one = MAP[kind];
    return (outlines[kind] = {
      w: one[2] / 1.5, h: one[3] / 1.5, fx: one[4], fy: one[5],
      rows: one[6].split(' ').map(function (row) { return row.replace(/./g, function (hex) { return ('000' + parseInt(hex, 16).toString(2)).slice(-4); }); }),
    });
  }
  /** Is there something of this thing at this place? */
  function solid(it, x, y) {
    var o = outline(it.kind), s = it.size || 1, dx = (x - it.x) / s;
    var row = o.rows[Math.floor(((y - it.y) / s + o.fy) / CELL)];
    return Boolean(row) && row[Math.floor(((it.flip ? -dx : dx) + o.fx) / CELL)] === '1';
  }
  var DOTS = []; // a star's points and middle, for how much of it shows
  for (var i = 0; i < 5; i++) for (var far = 1; far < 5; far++) DOTS.push([(i / 5) * Math.PI * 2, far * 0.22]);
  for (i = 0; i < 5; i++) DOTS.push([((i + 0.5) / 5) * Math.PI * 2, 0.35]);
  DOTS.push([0, 0]);
  /** The part of a star that nothing stands before, from 0 to 1. */
  function seen(star, items) {
    var near = items.filter(function (it) { return it.deep > star.deep && Math.abs(it.x - star.x) < 260 && it.y - star.y > -60 && it.y - star.y < 340; });
    var open = DOTS.filter(function (d) {
      var x = star.x + Math.sin(d[0] + star.spin) * d[1] * star.r, y = star.y - Math.cos(d[0] + star.spin) * d[1] * star.r;
      return !near.some(function (it) { return solid(it, x, y); });
    });
    return open.length / DOTS.length;
  }

  // ---- the garden ----
  function garden(roll) {
    var items = [], taken = [];
    var some = function (a, b) { return a + (b - a) * roll(); };
    function put(kind, x, y, more) {
      var it = { kind: kind, x: Math.round(x), y: Math.round(y), deep: Math.round(y), flip: roll() < 0.5 };
      for (var name in more) it[name] = more[name];
      items.push(it);
      return it;
    }
    function free(kind, x, y, close) {
      var a = ROOM[kind];
      return taken.every(function (b) { return Math.hypot((x - b[0]) / (a[0] + b[2]), (y - b[1]) / (a[1] + b[3])) > close; });
    }
    var take = function (kind, x, y) { taken.push([x, y, ROOM[kind][0], ROOM[kind][1]]); };
    function place(kind, x, y, more) { take(kind, x, y); return put(kind, x, y, more); }
    /** Somewhere free between these, or null. */
    function somewhere(kind, left, right, top, bottom) {
      for (var tries = 0; tries < 90; tries++) {
        var x = some(left, right), y = some(top, bottom);
        if (free(kind, x, y, tries < 50 ? 1 : 0.86)) return [x, y];
      }
      return null;
    }
    // A hedge at the back.
    mix(roll, BACK_ROW).forEach(function (kind, n) { place(kind, 70 + n * 215 + some(-16, 16), 128 + some(-14, 14)); });
    // The big things, on one side or the other.
    var side = roll() < 0.5 ? 0 : 1, at = function (x) { return side ? W - x : x; };
    var posts = [place('post', some(70, 130), some(352, 392)), place('post', some(860, 930), some(352, 392))];
    place('tent', at(some(215, 260)), some(520, 560));
    place('table', at(some(745, 800)), some(600, 650));
    var pond = place('pond', at(some(660, 745)), some(905, 960));
    var tree = place('tree', at(some(85, 120)), some(800, 860));
    var kinds = ['giftRed', 'giftBlue', 'plate', 'cat', 'balloonsDots', 'jar', 'teddy', 'mushrooms', 'flowers', 'flowers', 'flowers', 'pouf', 'poufBlue', 'lantern', 'lanternRose', 'lantern', 'bush', 'bushPink', 'balloonsA', 'balloonsB', 'gnome',
      'giftMint', 'giftViolet', 'giftPeach', 'beachBall', 'cup', 'hat', 'mushrooms', 'macarons', 'stones', 'giftMint', 'cup', 'hat', 'giftViolet', 'flowers', 'stones'];
    var has = { posts: posts, pond: pond, tree: tree, flowers: [], lanterns: [], all: items };
    for (var n = 0; n < kinds.length; n++) {
      var kind = kinds[n], where = somewhere(kind, 62, W - 62, 235, H - 42);
      if (!where) { if (n < 21) return null; continue; }
      take(kind, where[0], where[1]);
      if (kind === 'flowers') { has.flowers.push(where); continue; }
      var it = put(kind, where[0], where[1]);
      if (kind === 'stones') it.deep = -1;
      if (/^lantern/.test(kind)) has.lanterns.push(it);
      if (!has[kind]) has[kind] = it;
    }
    put('duck', pond.x + some(-70, 20), pond.y + some(-20, 30), { deep: pond.deep + 1 });
    pond.deep = 0; // it lies in the ground

    // What lies and hangs in groups: one of each group may be a star. All of it is there on every day, or its being there would tell.
    has.heads = has.flowers.map(function (spot, n) {
      var kind = ['flowerGold', 'flowerGold', 'flowerWhite', 'flowerPink'][n], heads = [];
      for (var i = 0; i < 9; i++) {
        var a = (i / 8) * 6.283 + some(-0.25, 0.25), far = i === 8 ? 0 : some(0.72, 1);
        heads.push(put(kind, spot[0] + Math.sin(a) * far * 62, spot[1] + Math.cos(a) * far * 34, { spin: some(-0.5, 0.5) }));
      }
      return heads;
    });
    has.cookies = [[-46, -6], [2, -22], [48, -8], [-24, 16], [24, 17]].map(function (c) { return put('cookie', has.plate.x + c[0] + some(-3, 3), has.plate.y + c[1] + some(-2, 2), { deep: has.plate.deep + 1 + c[1] / 100, size: 1 }); });
    return has;
  }
  /** The lights on their string, between the posts and out to the sides. */
  function bulbs(posts) {
    var a = { x: posts[0].x, y: posts[0].y - 236 }, b = { x: posts[1].x, y: posts[1].y - 236 }, out = [];
    for (var n = 1; n < 12; n++) { var t = n / 12; out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t + Math.sin(t * Math.PI) * 92 + 13 }); }
    return out;
  }

  // ---- the stars ----
  var EACH_WAY = {
    behind: function (has, roll, plan) {
      var list = has.all.filter(function (it) { return TALL.indexOf(it.kind) >= 0 && it.y > 200; });
      var it = list[Math.floor(roll() * list.length)], o = outline(it.kind);
      // From its middle out to its edge, and a little on.
      var x = it.x + (it.flip ? o.fx - o.w / 2 : o.w / 2 - o.fx), y = it.y - o.fy + o.h * 0.45, a = (roll() * 1.3 - 0.65) * Math.PI, far = 20;
      while (far < 320 && [0, 12, 24].some(function (on) { return solid(it, x + Math.sin(a) * (far + on), y - Math.cos(a) * (far + on)); })) far += 4;
      far += roll() * 9 - 3;
      return { x: x + Math.sin(a) * far, y: y - Math.cos(a) * far, r: plan.r, deep: it.deep - 0.5, spin: roll() * 6.283, least: plan.least, most: plan.most, by: it.kind };
    },
    flowers: function (has, roll) {
      var heads = has.heads[Math.floor(roll() * 2)], it = heads[Math.floor(roll() * 9)];
      return { x: it.x, y: it.y, r: 23, deep: it.deep + 0.2, spin: roll() * 6.283, least: 0.8, instead: it };
    },
    plate: function (has, roll) {
      var it = has.cookies[Math.floor(roll() * 5)];
      return { x: it.x, y: it.y - 4, r: 25, deep: it.deep, spin: 0, least: 0.85, instead: it, turn: 'cookieStar' };
    },
    jar: function (has, roll) { return { x: has.jar.x + (roll() - 0.5) * 46, y: has.jar.y - 22 - roll() * 50, r: 19, deep: has.jar.deep + 0.2, spin: roll() * 6.283, least: 0.9 }; },
    string: function (has, roll) {
      var n = Math.floor(roll() * 11), one = bulbs(has.posts)[n];
      return { x: one.x, y: one.y, r: 17, deep: 5000, spin: Math.PI, least: 1, bulb: n };
    },
    pond: function (has, roll) { return { x: has.pond.x + (roll() - 0.5) * 210, y: has.pond.y + (roll() - 0.5) * 92, r: 25, deep: 0.5, spin: roll() * 6.283, least: 0.95, clear: 26 }; },
    light: function (has, roll) {
      var it = has.lanterns[Math.floor(roll() * has.lanterns.length)], n = Math.floor(roll() * 7), a = (n / 7) * 6.283 + 0.35;
      return { x: it.x + Math.sin(a) * 88, y: it.y - 4 + Math.cos(a) * 60, r: 19, deep: 0.6, spin: roll() * 6.283, least: 0.9, lamp: it, spot: n };
    },
    fly: function (has, roll) { return { x: 120 + roll() * 760, y: 300 + roll() * 880, r: 15, deep: 6000, spin: roll() * 6.283, least: 1 }; },
    on: function (has, roll, plan, way) {
      var list = has.all.filter(function (it) { return SPOTS[way].on.indexOf(it.kind) >= 0; }), places = SPOTS[way].at;
      if (!list.length) return null;
      var it = list[Math.floor(roll() * list.length)], at = places[Math.floor(roll() * places.length)];
      return { x: it.x + (it.flip ? -1 : 1) * at[0], y: it.y + at[1], r: at[2], ink: at[3], flat: at[4], deep: it.deep + 0.2, spin: at[3] ? roll() * 0.9 - 0.45 : roll() * 6.283, least: 0.85, drawn: true };
    },
    print: function (has, roll) {
      var it = roll() < 0.5 ? has.giftRed : has.giftBlue, n = Math.floor(roll() * 11), at = PRINT(n);
      return { x: it.x + at[0], y: it.y + at[1], r: 15, deep: it.deep + 0.2, spin: roll() * 0.8 - 0.4, least: 0.85, gift: it, dot: n };
    },
    lemon: function (has, roll) {
      var it = has.tree;
      return { x: it.x + (it.flip ? -1 : 1) * (roll() * 130 - 60), y: it.y - 115 - roll() * 110, r: 20, deep: it.deep + 0.2, spin: roll() * 6.283, least: 0.9 };
    },
  };
  /** Where the dots of a big present's print are, from its foot: two rows, one between the other. */
  function PRINT(n) { return n < 6 ? [-65 + n * 26, 2] : [-52 + (n - 6) * 26, 30]; }

  /** The ways of each garden of a turn. The first garden begins with all that weren't in the first garden the last time. */
  function waysOf(turn, level) {
    var was = [], list = [];
    for (var t = 1; t <= turn; t++) {
      var roll = dice(t * 7919 + 3);
      list = mix(roll, WAYS.filter(function (w) { return was.indexOf(w) < 0; })).concat(mix(roll, was));
      was = list.slice(0, LEVELS[0].many - LEVELS[0].back);
    }
    for (var n = 0; n <= level; n++) {
      var plan = levelOf(n), out = [], need = plan.many - plan.back;
      // Those that are left of this round, and then another round without what is here already.
      while (out.length < need) {
        if (!list.length) list = mix(dice(turn * 7919 + n * 31 + 11), WAYS);
        var next = list.filter(function (w) { return out.indexOf(w) < 0; })[0];
        if (!next) { list = []; continue; }
        list.splice(list.indexOf(next), 1);
        out.push(next);
      }
    }
    return out;
  }
  /** One try at a day's garden. Null when something had no room or a star no place. */
  function setOut(roll, ways, plan) {
    var has = garden(roll), stars = [], fakes = [], used = {};
    if (!has) return null;
    var lamps = bulbs(has.posts);
    for (var w = 0; w < ways.length; w++) {
      var star = null;
      for (var tries = 0; tries < 60 && !star; tries++) {
        var one = EACH_WAY[ways[w] === 'fake' ? 'behind' : SPOTS[ways[w]] ? 'on' : ways[w]](has, roll, plan, ways[w]);
        if (!one) return null;
        one.way = ways[w];
        one.x = Math.round(one.x);
        one.y = Math.round(one.y);
        if (one.x < 30 || one.x > W - 30 || one.y < 34 || one.y > H - 30 || (one.by && used[one.by])) continue;
        if (stars.concat(fakes).some(function (s) { return Math.hypot(s.x - one.x, s.y - one.y) < 2.1 * TOUCH; })) continue;
        var shows = seen(one, has.all.filter(function (it) { return it !== one.instead; }));
        if (shows < one.least || (one.most && shows > one.most)) continue;
        // Nor under a bulb of the string, which hangs before everything.
        if (one.bulb === undefined && lamps.some(function (l) { return Math.hypot(l.x - one.x, l.y - one.y) < one.r + 12; })) continue;
        // On the water: not on the duck or a leaf.
        if (one.clear && has.all.some(function (it) { return it.kind === 'duck' && Math.hypot(it.x - one.x, it.y - 20 - one.y) < 62; })) continue;
        if (one.clear && [[-108, 30], [105, -35], [63, 50]].some(function (leaf) { return Math.hypot(has.pond.x + (has.pond.flip ? -1 : 1) * leaf[0] - one.x, has.pond.y + leaf[1] - one.y) < 44; })) continue;
        star = one;
      }
      if (!star) return null;
      if (star.by) used[star.by] = true;
      if (star.instead) star.instead.star = star; // it is drawn as a star until that is found, and then as itself again
      (ways[w] === 'fake' ? fakes : stars).push(star);
    }
    has.all.sort(function (a, b) { return a.deep - b.deep || a.x - b.x; });
    return { items: has.all, stars: stars, fakes: fakes, plan: plan, bulbs: bulbs(has.posts), posts: has.posts, lanterns: has.lanterns, pond: has.pond, gifts: [has.giftRed, has.giftBlue] };
  }

  var made = []; // the same garden is asked for more than once
  /** The garden of a level, from 0. `gentle`: the warm-up's. */
  function sceneOf(day, level, gentle) {
    var key = gentle ? -1 : day * 64 + level, old = made.filter(function (s) { return s.key === key; })[0];
    if (old) return old;
    var plan = gentle ? { many: 2, back: 2, r: 30, least: 0.5, most: 0.75 } : levelOf(level), scene = null;
    var ways = gentle ? [] : waysOf(root.LahgogDays.turn(day), level);
    for (var n = 0; n < plan.back; n++) ways.push('behind');
    for (n = 0; n < (plan.fakes || 0); n++) ways.push('fake');
    for (var again = 0; !scene; again++) scene = setOut(dice((gentle ? 0 : key) * 64 + again), ways, plan);
    scene.key = key;
    made = made.slice(-3).concat(scene);
    return scene;
  }
  /** In some gardens the lights go out now and then: how dark it is, from 0 to 1, so many steps after they went on. */
  function darkness(level, steps) {
    if (!levelOf(level).dark || steps < 0) return 0;
    var at = steps % 420;
    return at < 250 ? 0 : at < 265 ? (at - 250) / 15 : at < 345 ? 1 : at < 360 ? (360 - at) / 15 : 0;
  }

  /** `gentle`: the warm-up, with two stars that hide behind things, and no clock. */
  function create(day, gentle) {
    var game = { day: day, tick: 0, left: START, rest: 0, level: 0, over: false, points: 0, scene: sceneOf(day, 0, gentle), stars: null, found: [], popped: [], all: 0, log: [], misses: 0, hints: 0, since: 0, began: 0, shown: null };
    game.stars = game.scene.stars;
    var pay = function (cost) {
      if (gentle) return;
      game.left = Math.max(0, game.left - cost);
      if (!game.left) game.over = true;
    };
    game.advance = function (tick) {
      while (!game.over && game.tick < tick) {
        game.tick++;
        if (game.rest) {
          game.rest--;
          if (game.rest === TURN && !gentle) {
            game.level++;
            game.scene = sceneOf(day, game.level);
            game.stars = game.scene.stars;
            game.found = [];
            game.popped = [];
          }
          if (!game.rest) {
            game.began = game.since = game.tick;
            if (gentle) game.over = true;
          }
        } else pay(1);
      }
    };
    /** What a place is as one number, for the log. 0 is a hint. */
    game.press = function (value) {
      if (game.over || game.rest) return null;
      if (value === 0 && game.shown) return null;
      game.log.push([game.tick, value]);
      if (value === 0) {
        game.hints++;
        game.shown = game.stars.filter(function (s) { return game.found.indexOf(s) < 0; })[0];
        pay(HINT);
        return { what: 'hint', star: game.shown };
      }
      var x = Math.floor(value / 2000), y = value % 2000, best = null, far = TOUCH;
      game.stars.concat(game.scene.fakes).forEach(function (s) {
        var d = Math.hypot(s.x - x, s.y - y);
        if (d < far) { far = d; best = s; }
      });
      if (best && game.found.concat(game.popped).indexOf(best) >= 0) return { what: 'again' };
      if (!best || game.scene.fakes.indexOf(best) >= 0) {
        game.misses++;
        if (best) game.popped.push(best);
        pay(best ? FAKE : MISS);
        return { what: best ? 'fake' : 'miss', star: best };
      }
      var took = game.tick - game.since, whole = game.found.length + 1 === game.stars.length;
      var worth = EACH + Math.round((QUICK * Math.max(0, 1 - took / (8 * RATE))) / 10) * 10;
      game.since = game.tick;
      game.found.push(best);
      game.all++;
      game.points += worth;
      if (game.shown === best) game.shown = null;
      var gift = whole && !gentle ? giftOf(game.level) : 0;
      if (whole) {
        game.rest = gentle ? 70 : REST;
        game.left += gift * RATE;
        if (!gentle) game.points += WHOLE * (game.level + 1);
      }
      return { what: 'star', star: best, took: took, worth: worth, whole: whole, gift: gift };
    };
    return game;
  }
  var place = function (x, y) { return Math.max(1, Math.min(W - 1, Math.round(x))) * 2000 + Math.max(1, Math.min(H - 1, Math.round(y))); };
  /** The same game again, from its presses: what the server does with them. */
  function replay(day, log) {
    var game = create(day);
    log.forEach(function (press) {
      game.advance(press[0]);
      game.press(press[1]);
    });
    while (!game.over) game.advance(game.tick + START);
    return game;
  }

  root.LahgogStars = { RATE: RATE, W: W, H: H, START: START, MISS: MISS, FAKE: FAKE, HINT: HINT, REST: REST, TURN: TURN, TOUCH: TOUCH, WAYS: WAYS, SPOTS: SPOTS, MOST: place(W, H), LEVELS: LEVELS, PRINT: PRINT, create: create, replay: replay, place: place, seen: seen, waysOf: waysOf, sceneOf: sceneOf, giftOf: giftOf, darkness: darkness };
})(typeof window === 'undefined' ? globalThis : window);

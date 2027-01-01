/* eslint-disable */ // Written by tools/pages.mjs from content/app/stars-rules.js: change it there.
// The stars game's rules, with nothing of the screen in them (docs/design/daily-games.md): a garden party at night, set out
// anew every day, with ten stars that each hide in their own way. The clock runs until all are found; a wrong press and a hint
// cost seconds. The day's number decides where everything is, time moves in fixed steps (60 a second), and a game is its
// day and its presses, so the server gets the same score from them.
//
// The garden is 1000 steps wide and 1300 high. Everything in it has a foot (x, y), and whatever stands lower hides what is
// behind it. stars-map.js has each thing's outline, so that how much of a star shows is known, not guessed.
(function (root) {
  'use strict';
  var MAP = root.LahgogGarden;
  var RATE = 60, W = 1000, H = 1300, CELL = 8;
  var MANY = 10;
  var LIMIT = 300 * RATE; // five minutes, and it ends with what was found
  var MISS = 3 * RATE; // a wrong press
  var HINT = 10 * RATE;
  var TOUCH = 58; // a press this near a star's middle finds it: about a finger on a phone
  var EACH = 300; // points for a star
  var ALL = 9000; // for all of them, less 30 for every second

  // How much ground each thing takes: half its width, and half its depth.
  var ROOM = {
    tent: [178, 100], table: [150, 92], pond: [212, 112], tree: [62, 40], post: [26, 16], bush: [112, 52], bushPink: [112, 52],
    giftRed: [84, 54], giftBlue: [84, 54], giftMint: [54, 36], giftViolet: [60, 40], giftPeach: [46, 30], balloonsA: [34, 22], balloonsB: [34, 22], balloonsDots: [36, 24], balloonsStar: [36, 24],
    mushrooms: [72, 36], mushroomsStar: [72, 36], cat: [80, 44], teddy: [62, 42], gnome: [44, 28], jar: [58, 40], plate: [98, 64], lantern: [40, 28], lanternRose: [38, 26],
    pouf: [72, 48], poufBlue: [72, 48], beachBall: [50, 36], macarons: [38, 28], cup: [42, 30], hat: [42, 28], stones: [72, 40], flowers: [78, 46],
  };
  // Behind what a star may stand, so that only some of it shows.
  var TALL = ['bush', 'bushPink', 'giftRed', 'giftBlue', 'giftMint', 'giftViolet', 'giftPeach', 'teddy', 'cat', 'gnome', 'pouf', 'poufBlue', 'beachBall', 'table', 'tent', 'tree', 'balloonsA', 'balloonsB', 'mushrooms', 'cup'];
  /** Each star's way to hide. Seven of these in a turn, all that weren't there the last time among them, and three behind things. */
  var WAYS = ['flowers', 'plate', 'jar', 'string', 'pond', 'light', 'fly', 'balloon', 'mushroom', 'print', 'lemon'];
  var BEHIND = 3;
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
    behind: function (has, roll, gentle) {
      var list = has.all.filter(function (it) { return TALL.indexOf(it.kind) >= 0 && it.y > 200; });
      var it = list[Math.floor(roll() * list.length)], o = outline(it.kind);
      // From its middle out to its edge, and a little on.
      var x = it.x + (it.flip ? o.fx - o.w / 2 : o.w / 2 - o.fx), y = it.y - o.fy + o.h * 0.45, a = (roll() * 1.3 - 0.65) * Math.PI, far = 20;
      while (far < 320 && [0, 12, 24].some(function (on) { return solid(it, x + Math.sin(a) * (far + on), y - Math.cos(a) * (far + on)); })) far += 4;
      far += roll() * 9 - 3;
      return { x: x + Math.sin(a) * far, y: y - Math.cos(a) * far, r: gentle ? 30 : 26, deep: it.deep - 0.5, spin: roll() * 6.283, least: gentle ? 0.5 : 0.34, most: gentle ? 0.75 : 0.54, by: it.kind };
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
    balloon: function (has) { var it = has.balloonsDots, f = it.flip ? -1 : 1; return { x: it.x + 53 * f, y: it.y - 158, r: 16, deep: it.deep + 0.2, spin: 0, least: 0.85, turnTo: [it, 'balloonsStar'] }; },
    mushroom: function (has) { var it = has.mushrooms, f = it.flip ? -1 : 1; return { x: it.x - 35 * f, y: it.y - 22, r: 15, deep: it.deep + 0.2, spin: 0, least: 0.85, turnTo: [it, 'mushroomsStar'] }; },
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

  /** The ways of a turn: the ones that rested come back, and the rest are drawn from the last time's. */
  function waysOf(turn) {
    var last = [];
    for (var t = 1; t <= turn; t++) {
      var roll = dice(t * 7919 + 3), rested = WAYS.filter(function (w) { return last.indexOf(w) < 0; });
      last = mix(roll, rested).concat(mix(roll, last)).slice(0, MANY - BEHIND);
    }
    return last;
  }
  /** One try at a day's garden. Null when something had no room or a star no place. */
  function setOut(roll, ways, gentle) {
    var has = garden(roll), stars = [], used = {};
    if (!has) return null;
    for (var w = 0; w < ways.length; w++) {
      var star = null;
      for (var tries = 0; tries < 60 && !star; tries++) {
        var one = EACH_WAY[ways[w]](has, roll, gentle);
        one.way = ways[w];
        one.x = Math.round(one.x);
        one.y = Math.round(one.y);
        if (one.x < 30 || one.x > W - 30 || one.y < 34 || one.y > H - 30 || (one.by && used[one.by])) continue;
        if (stars.some(function (s) { return Math.hypot(s.x - one.x, s.y - one.y) < 2.1 * TOUCH; })) continue;
        var shows = seen(one, has.all.filter(function (it) { return it !== one.instead; }));
        if (shows < one.least || (one.most && shows > one.most)) continue;
        // On the water: not on the duck or a leaf.
        if (one.clear && has.all.some(function (it) { return it.kind === 'duck' && Math.hypot(it.x - one.x, it.y - 20 - one.y) < 62; })) continue;
        if (one.clear && [[-108, 30], [105, -35], [63, 50]].some(function (leaf) { return Math.hypot(has.pond.x + (has.pond.flip ? -1 : 1) * leaf[0] - one.x, has.pond.y + leaf[1] - one.y) < 44; })) continue;
        star = one;
      }
      if (!star) return null;
      if (star.by) used[star.by] = true;
      if (star.instead) { if (star.turn) star.instead.kind = star.turn; else has.all.splice(has.all.indexOf(star.instead), 1); }
      if (star.turnTo) star.turnTo[0].kind = star.turnTo[1];
      stars.push(star);
    }
    has.all.sort(function (a, b) { return a.deep - b.deep || a.x - b.x; });
    return { items: has.all, stars: stars, bulbs: bulbs(has.posts), posts: has.posts, lanterns: has.lanterns, pond: has.pond, gifts: [has.giftRed, has.giftBlue] };
  }

  var last = null; // the same garden is asked for more than once
  function sceneOf(day, gentle) {
    var key = day + (gentle ? 'g' : '');
    if (last && last.key === key) return last.scene;
    var ways = gentle ? [] : waysOf(root.LahgogDays.turn(day)), scene = null;
    for (var n = gentle ? 2 : BEHIND; n > 0; n--) ways.push('behind');
    for (var again = 0; !scene; again++) scene = setOut(dice(day * 64 + again), ways, gentle);
    last = { key: key, scene: scene };
    return scene;
  }

  /** `gentle`: the warm-up, with two stars that hide behind things. */
  function create(day, gentle) {
    var scene = sceneOf(day, gentle);
    var game = { day: day, tick: 0, lost: 0, over: false, won: false, points: 0, scene: scene, stars: scene.stars, found: [], log: [], misses: 0, hints: 0, since: 0, shown: null };
    /** The time that counts, in steps. */
    game.time = function () { return Math.min(LIMIT, game.tick + game.lost); };
    function end() {
      game.over = true;
      game.won = game.found.length === scene.stars.length;
      if (game.won) game.points += Math.max(0, ALL - Math.floor(game.time() / 2));
    }
    game.advance = function (tick) {
      while (!game.over && game.tick < tick) {
        game.tick++;
        // The warm-up stays a moment after its last star, to see it fly.
        if (gentle ? game.found.length === scene.stars.length && game.tick - game.since > 70 : game.tick + game.lost >= LIMIT) end();
      }
    };
    /** What a place is as one number, for the log. 0 is a hint. */
    game.press = function (value) {
      if (game.over) return null;
      game.log.push([game.tick, value]);
      if (value === 0) {
        game.hints++;
        game.lost += HINT;
        game.shown = scene.stars.filter(function (s) { return game.found.indexOf(s) < 0; })[0];
        return { what: 'hint', star: game.shown };
      }
      var x = Math.floor(value / 2000), y = value % 2000, best = null, far = TOUCH;
      scene.stars.forEach(function (s) {
        var d = Math.hypot(s.x - x, s.y - y);
        if (d < far) { far = d; best = s; }
      });
      if (best && game.found.indexOf(best) >= 0) return { what: 'again' };
      if (!best) {
        game.misses++;
        game.lost += MISS;
        return { what: 'miss' };
      }
      var took = game.tick - game.since;
      game.since = game.tick;
      game.found.push(best);
      game.points += EACH;
      if (game.shown === best) game.shown = null;
      if (game.found.length === scene.stars.length && !gentle) end();
      return { what: 'star', star: best, took: took };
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
    if (!game.over) game.advance(LIMIT);
    return game;
  }

  root.LahgogStars = { RATE: RATE, W: W, H: H, MANY: MANY, LIMIT: LIMIT, MISS: MISS, HINT: HINT, TOUCH: TOUCH, WAYS: WAYS, PRINT: PRINT, MOST: place(W, H), create: create, replay: replay, place: place, seen: seen, waysOf: waysOf };
})(typeof window === 'undefined' ? globalThis : window);

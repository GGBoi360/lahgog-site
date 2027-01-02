/* eslint-disable */ // Written by tools/pages.mjs from content/app/forest-rules.js: change it there.
// The forest game's rules, with nothing of the screen in them (docs/design/daily-games.md): a hedgehog takes a cake of three layers through
// the forest, a hop at a time. Guests run across its way, rivers have to be crossed on what floats, and the night comes after it. Each
// bump costs a layer. The day's number decides the whole way, time moves in fixed steps (60 a second), and a game is its
// day and its presses, so the server gets the same score from them.
//
// Places are in tiles: a column from 0 to 8 (between them too, on a log), and a row that only grows. Whatever moves in a row is where
// the clock says, so nothing has to be kept about it.
(function (root) {
  'use strict';
  var RATE = 60, COLS = 9;
  var HOP = 8; // steps from one tile to the next
  var LAYERS = 3;
  var HURT = 70; // steps after a bump, until it stands on the last grass again
  var ROWS = 26; // in a stage
  var ROW = 10, BERRY = 50, STAGE = 250; // points
  var REACH = 0.3; // half of the hedgehog, a little less than it looks
  var SIDE = 4; // how far beyond the edge things come from
  /**
   * `road`: tiles a second; `lanes`: the most beside each other; `night`: rows a second that it comes after you. Past the last stage, the last one
   * again, and faster; night and snow come around with the stage's look.
   */
  var STAGES = [
    { road: [1.5, 2.3], lanes: 2, river: 0, herd: 0, night: 0.55 },
    { road: [1.6, 2.6], lanes: 2, river: 0.5, herd: 0, night: 0.65 },
    { road: [1.8, 2.9], lanes: 3, river: 0.3, herd: 0.3, night: 0.75 },
    { road: [1.9, 3.1], lanes: 3, river: 0.36, herd: 0.2, night: 0.85 },
    { road: [2.1, 3.5], lanes: 4, river: 0.36, herd: 0.24, night: 0.95 },
  ];
  // Half its length, how fast it is beside others, and how many run together.
  var GUESTS = {
    rabbit: { half: 0.36, pace: 1.12, pack: 3, apart: 1.15 },
    fox: { half: 0.58, pace: 1.3, pack: 1 },
    boar: { half: 0.68, pace: 0.95, pack: 2, apart: 1.9 },
    bear: { half: 0.86, pace: 0.66, pack: 1 },
  };
  var WARN = 75, RUN = 55, HERD = 9; // a herd: steps of warning, steps that it runs, and how long it is in tiles

  /** Numbers from 0 to 1 that the day alone decides (mulberry32). */
  function dice(a) {
    a = (a * 1597334677 + 0x2545f491) >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      var t = Math.imul(a ^ (a >>> 15), a | 1);
      t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  var stageOf = function (row) { return Math.max(0, Math.floor(row / ROWS)); };
  function planOf(n) {
    var plan = STAGES[Math.min(n, STAGES.length - 1)], more = 1 + 0.07 * Math.max(0, n - STAGES.length + 1);
    return { road: [plan.road[0] * more, Math.min(4.6, plan.road[1] * more)], lanes: plan.lanes, river: plan.river, herd: plan.herd, night: Math.min(1.5, plan.night * more), dark: n % STAGES.length === 3, snow: n % STAGES.length === 4 };
  }

  // ---- the way ----
  function way(day) {
    var rows = [], roll = null, made = 0, open = 4; // `open`: a column one can always go on from
    var some = function (a, b) { return a + (b - a) * roll(); };
    var pick = function (list) { return list[Math.floor(roll() * list.length)]; };
    function grass(trees) {
      var row = { kind: 'grass', trees: [], berry: null };
      // The way through moves a little from one row to the next, and both ends of its move are free.
      var was = open;
      open = Math.max(1, Math.min(COLS - 2, open + Math.floor(roll() * 3) - 1));
      for (var col = 0; col < COLS; col++) if (col !== open && col !== was && roll() < trees && row.trees.length < 5) row.trees.push({ col: col, look: Math.floor(roll() * 6) });
      var free = [];
      for (col = 0; col < COLS; col++) if (!row.trees.some(function (t) { return t.col === col; })) free.push(col);
      if (roll() < 0.3) row.berry = pick(free);
      rows.push(row);
    }
    function road(plan, dir) {
      var who = pick(['rabbit', 'fox', 'boar', 'bear', 'fox', 'boar']), guest = GUESTS[who], speed = some(plan.road[0], plan.road[1]) * guest.pace;
      var at = [], x = 0, gap = 2.3 + speed * 0.42;
      while (x < COLS + 2 * SIDE - 1) {
        for (var n = 0; n < guest.pack; n++) at.push(x + n * (guest.apart || 0));
        x += (guest.pack - 1) * (guest.apart || 0) + 2 * guest.half + gap + roll() * 3.4;
      }
      rows.push({ kind: 'road', who: who, half: guest.half, speed: speed, dir: dir, at: at, span: x, berry: roll() < 0.16 ? Math.floor(roll() * COLS) : null });
    }
    function river(dir, still) {
      if (still) {
        // Leaves that stay where they are: three or four, one of them near the way.
        var cols = [open];
        while (cols.length < 4) { var c = Math.floor(roll() * COLS); if (cols.indexOf(c) < 0) cols.push(c); }
        return rows.push({ kind: 'river', still: true, half: 0.46, speed: 0, dir: 1, at: cols, span: 0, berry: roll() < 0.25 ? pick(cols) : null });
      }
      var half = pick([1, 1.5, 1.5, 2]), speed = some(0.8, 1.5), at = [], x = 0;
      while (x < COLS + 2 * SIDE) { at.push(x + half); x += 2 * half + some(1.1, 2.2); }
      rows.push({ kind: 'river', half: half, speed: speed, dir: dir, at: at, span: x, berry: null });
    }
    function stage(n) {
      roll = dice(day * 128 + n);
      var plan = planOf(n), end = (n + 1) * ROWS, last = '';
      // A clearing to begin with.
      for (var i = 0; i < 3; i++) { open = 4; rows.push({ kind: 'grass', trees: [], berry: null, clearing: i, stage: n }); }
      while (rows.length < end) {
        var left = end - rows.length, r = roll();
        var what = r < plan.river ? 'river' : r < plan.river + plan.herd ? 'herd' : 'road';
        // What is new in a stage comes first.
        if (!last && n === 1) what = 'river';
        if (!last && n === 2) what = 'herd';
        if (what === last && what !== 'road') what = 'road';
        last = what;
        var many = what === 'herd' ? 1 : what === 'river' ? 1 + Math.floor(roll() * 2.4) : 1 + Math.floor(roll() * plan.lanes);
        var dir = roll() < 0.5 ? 1 : -1;
        for (i = 0; i < Math.min(many, left - 1); i++) {
          if (what === 'road') road(plan, roll() < 0.7 ? (dir = -dir) : dir);
          else if (what === 'river') river((dir = -dir), i === 1 && roll() < 0.5);
          else rows.push({ kind: 'herd', dir: dir, every: Math.round(some(290, 400)), from: Math.floor(roll() * 400), berry: null });
        }
        var rest = roll() < 0.4 ? 2 : 1;
        for (i = 0; i < rest && rows.length < end; i++) grass(i ? 0.24 : 0.3);
      }
    }
    return function (n) {
      while (rows.length <= n) stage(made++);
      return n < 0 ? { kind: 'grass', trees: [], berry: null, before: true } : rows[n];
    };
  }
  /** Where one of the things of a row is at this step: its middle, in tiles. */
  function place(row, i, tick) {
    if (row.still) return row.at[i];
    var at = (row.at[i] + (row.dir * row.speed * tick) / RATE) % row.span;
    return (at < 0 ? at + row.span : at) - SIDE;
  }
  function places(row, tick) { return row.at.map(function (_x, i) { return place(row, i, tick); }); }
  /** A herd: how long until it comes, or how far its head is when it runs. Null when it is quiet. */
  function herdAt(row, tick) {
    var t = (tick + row.from) % row.every;
    if (t < row.every - WARN - RUN) return null;
    t -= row.every - WARN - RUN;
    if (t < WARN) return { soon: t / WARN, head: null };
    return { soon: 1, head: -2 + ((t - WARN) / RUN) * (COLS + 4 + HERD) };
  }
  /** Does something run into whoever stands here at this step? */
  function hit(row, x, tick) {
    if (row.kind === 'road') {
      for (var i = 0; i < row.at.length; i++) if (Math.abs(place(row, i, tick) - x) < row.half + REACH) return true;
      return false;
    }
    if (row.kind !== 'herd') return false;
    var herd = herdAt(row, tick);
    if (!herd || herd.head === null) return false;
    var along = row.dir > 0 ? x : COLS - 1 - x;
    return along < herd.head + REACH && along > herd.head - HERD - REACH;
  }
  /** What floats under this place: its number, or -1. */
  function under(row, x, tick) {
    var best = -1, far = row.half + 0.26;
    for (var i = 0; i < row.at.length; i++) { var d = Math.abs(place(row, i, tick) - x); if (d < far) { far = d; best = i; } }
    return best;
  }
  var blocked = function (row, col) { return col < 0 || col >= COLS || Boolean(row.trees) && row.trees.some(function (t) { return t.col === col; }); };

  // ---- the game ----
  /** `gentle`: for a look behind the title, with nobody playing. */
  function create(day, gentle) {
    var row = way(gentle ? 7777 : day);
    var game = {
      day: day, tick: 0, over: false, points: 0, layers: LAYERS, level: 0, log: [], row: row,
      at: { row: 1, x: 4 }, from: null, hop: 0, face: 0, // 0 up, 1 right, 2 down, 3 left
      on: null, // what it floats on: { i, off }
      next: null, top: 1, berries: 0, eaten: {}, night: -7, hurt: 0, lost: null, events: [],
    };
    var tell = function (what, more) { game.events.push(Object.assign({ what: what, tick: game.tick }, more)); };
    /** Where it is, between two tiles too. */
    game.where = function (part) {
      if (!game.from) return { row: game.at.row, x: game.at.x, up: 0 };
      var t = Math.min(1, (game.hop + (part || 0)) / HOP);
      return { row: game.from.row + (game.at.row - game.from.row) * t, x: game.from.x + (game.at.x - game.from.x) * t, up: 4 * t * (1 - t) };
    };
    function lose(how) {
      game.layers--;
      game.lost = { how: how, row: game.from && game.hop < HOP / 2 ? game.from.row : game.at.row, x: game.where().x };
      game.from = game.next = game.on = null;
      game.hurt = HURT;
      tell('lost', { how: how });
    }
    function back() {
      // On the last grass it passed, where there is no tree.
      var n = Math.min(game.lost.row, game.top), col = Math.round(Math.max(0, Math.min(COLS - 1, game.lost.x)));
      while (row(n).kind !== 'grass') n--;
      for (var far = 0; far < COLS; far++) {
        if (!blocked(row(n), col - far)) { col -= far; break; }
        if (!blocked(row(n), col + far)) { col += far; break; }
      }
      game.at = { row: n, x: col };
      game.face = 0;
      game.lost = null;
      game.night = Math.min(game.night, n - 8);
      tell('back');
    }
    function start(dir) {
      var here = game.at, n = here.row + (dir === 0 ? 1 : dir === 2 ? -1 : 0), x = here.x + (dir === 1 ? 1 : dir === 3 ? -1 : 0), to = row(n);
      game.face = dir;
      var wet = to.kind === 'river';
      if (!wet) x = Math.round(x);
      if (n < 0 || n <= Math.floor(game.night) || x < -0.45 || x > COLS - 0.55 || (!wet && blocked(to, x))) { tell('no'); return; }
      game.from = { row: here.row, x: here.x };
      game.at = { row: n, x: x };
      game.hop = 0;
      // Along the thing it floats on: it lands where that will be.
      game.along = wet && n === here.row && game.on ? { i: game.on.i, off: game.on.off + (dir === 1 ? 1 : -1) } : null;
      game.on = null;
      tell('hop', { dir: dir });
    }
    function land() {
      var here = row(game.at.row);
      game.from = null;
      if (here.kind === 'river') {
        var i = under(here, game.at.x, game.tick);
        if (i < 0) return lose('wet');
        var edge = Math.max(0, here.half - 0.5);
        game.on = { i: i, off: Math.max(-edge, Math.min(edge, game.at.x - place(here, i, game.tick))) };
      }
      if (here.berry !== null && !game.eaten[game.at.row] && Math.abs(game.at.x - here.berry) < 0.6) {
        game.eaten[game.at.row] = true;
        game.berries++;
        game.points += BERRY;
        tell('berry');
      }
      if (game.at.row > game.top) {
        game.points += ROW * (game.at.row - game.top);
        game.top = game.at.row;
        var now = stageOf(game.top);
        if (now > game.level) {
          game.points += STAGE * now;
          game.level = now;
          tell('stage');
          // Whoever gets to another clearing gets a layer back.
          if (game.layers < LAYERS) { game.layers++; tell('layer'); }
        }
      }
    }
    function step() {
      game.tick++;
      if (game.hurt) {
        if (--game.hurt) return;
        if (!game.layers) { game.over = true; return; }
        return back();
      }
      // The night waits a little at first, and is never far behind whoever runs.
      if (game.tick > 2 * RATE) game.night = Math.max(game.night + planOf(game.level).night / RATE, game.top - 13);
      if (game.from) {
        if (game.along) { game.at.x = place(row(game.at.row), game.along.i, game.tick) + game.along.off; }
        if (++game.hop >= HOP) land();
        if (game.hurt) return;
      } else if (game.on) {
        game.at.x = place(row(game.at.row), game.on.i, game.tick) + game.on.off;
        if (game.at.x < -0.9 || game.at.x > COLS - 0.1) return lose('away');
      }
      var on = game.from && game.hop < HOP / 2 ? game.from.row : game.at.row;
      if (hit(row(on), game.where().x, game.tick)) return lose('bump');
      if (game.at.row < game.night) return lose('night');
      if (!game.from && game.next !== null) { var dir = game.next; game.next = null; start(dir); }
    }
    game.advance = function (tick) { while (!game.over && game.tick < tick) step(); };
    /** 0 up, 1 right, 2 down, 3 left. In the middle of a hop it is kept for its end. */
    game.press = function (dir) {
      if (game.over || game.hurt || !(dir >= 0 && dir <= 3)) return null;
      game.log.push([game.tick, dir]);
      if (game.from) game.next = dir;
      else start(dir);
      return true;
    };
    return game;
  }
  /** The same game again, from its presses: what the server does with them. */
  function replay(day, log) {
    var game = create(day);
    log.forEach(function (press) {
      game.advance(press[0]);
      game.press(press[1]);
    });
    while (!game.over) game.advance(game.tick + 600);
    return game;
  }

  root.LahgogForest = { RATE: RATE, COLS: COLS, HOP: HOP, HURT: HURT, LAYERS: LAYERS, ROWS: ROWS, HERD: HERD, GUESTS: GUESTS, create: create, replay: replay, place: place, places: places, herdAt: herdAt, hit: hit, under: under, blocked: blocked, stageOf: stageOf, planOf: planOf, way: way };
})(typeof window === 'undefined' ? globalThis : window);

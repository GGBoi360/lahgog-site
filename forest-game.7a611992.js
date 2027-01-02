/* eslint-disable */ // Written by tools/pages.mjs from content/app/forest-game.js: change it there.
// The daily forest game (R120): a hedgehog hops through the forest with a cake. Who runs where and what a hop comes to is in
// forest-rules.js; everyone in it is one picture (tools/cakes.mjs forest), and where each is in it is in forest-map.js.
// Everything in it is drawn by game-sprites.js: one sheet of pictures, and a strip of ground for each row, painted once.
window.LahgogGames.forest = function (K) {
  'use strict';
  var R = window.LahgogForest, MAP = window.LahgogWood;
  var $ = K.$, calm = K.calm, nice = K.nice, put = K.put, again = K.again, note = K.note;
  var things = K.picture('play/forest.webp');
  var S = window.LahgogSprites(K.bare(), K);
  // The grass of each stage: two greens in turn, blades, and the trees that stand there.
  var LOOKS = [
    { grass: ['#8fca6a', '#84c062'], blade: '#a9dc83', dark: '#6dab50', road: ['#c99b6b', '#b98a5b'], petals: ['#fff6ea', '#ffc93f', '#ff9db8'] },
    { grass: ['#7cc47c', '#71ba73'], blade: '#98d994', dark: '#58a05f', road: ['#bf9a72', '#ae8961'], petals: ['#fff6ea', '#a98bf2', '#ffc93f'] },
    { grass: ['#d9b257', '#cfa64c'], blade: '#ecc971', dark: '#b58a37', road: ['#b27c52', '#a06d45'], petals: ['#e8743b', '#c9452f', '#f3c04f'] },
    { grass: ['#4f8f86', '#47867e'], blade: '#68a89b', dark: '#376f6b', road: ['#84786f', '#766a63'], petals: ['#bfe9ff', '#d9c6ff', '#fff6c9'] },
    { grass: ['#eef4fa', '#e3ecf5'], blade: '#ffffff', dark: '#cddbe8', road: ['#c9bdb4', '#bbaea6'], petals: ['#ffffff', '#dfeaf5', '#ffffff'], snow: true },
  ];
  var lookOf = function (row) { return LOOKS[Math.min(R.stageOf(Math.max(0, row)), 99) % LOOKS.length]; };
  var T = 44, D = 35, base = 0, cam = 0, W = 0, H = 0; // a tile, a row, the line of the camera's row
  var game = null, squash = 0, tilt = 0, heard = 0, falls = [], ripples = [], glow = 0;
  var strips = {}, spare = [], sheet = null, signs = {}, flew = true;

  // ---- where everything is ----
  function layout() {
    W = K.W;
    H = K.H;
    T = Math.min(W / 9.1, H / 11);
    D = T * 0.8;
    K.U = T * 2.2;
    K.cx = W / 2;
    K.cy = H * 0.5;
    base = H - Math.max(W < 861 ? 150 : 120, D * 3.2);
    S.size(W, H, K.dots);
    forget();
  }
  var X = function (col) { return W / 2 + (col - 4) * T; }, Y = function (row) { return base - (row - cam) * D; };
  /**
   * The sheet: the picture of all the things, and under it a few soft shapes, so that everything is drawn in one go. Places in it are told in the
   * picture's full size.
   */
  var MORE = {};
  function sheetOf() {
    var part = things.shrunk || 1, high = things.naturalHeight / part, c = document.createElement('canvas');
    c.width = things.naturalWidth;
    c.height = Math.ceil((high + 300) * part);
    c.shrunk = part === 1 ? undefined : part;
    var p = c.getContext('2d'), x = 2, y = high + 4;
    p.drawImage(things, 0, 0);
    p.scale(part, part);
    var add = function (name, w, h, draw) { p.save(); p.translate(x, y); p.beginPath(); p.rect(0, 0, w, h); p.clip(); draw(w, h); p.restore(); MORE[name] = [x, y, w, h]; x += w + 4; };
    var soft = function (stops) { return function (w, h) { p.scale(w / 2, h / 2); var g = p.createRadialGradient(1, 1, 0, 1, 1, 1); stops.forEach(function (s) { g.addColorStop(s[0], s[1]); }); p.fillStyle = g; p.fillRect(0, 0, 2, 2); }; };
    var down = function (stops, side) { return function (w, h) { var g = p.createLinearGradient(0, 0, side ? w : 0, side ? 0 : h); stops.forEach(function (s) { g.addColorStop(s[0], s[1]); }); p.fillStyle = g; p.fillRect(0, 0, w, h); }; };
    add('shade', 160, 90, soft([[0, 'rgba(10,30,20,.55)'], [0.6, 'rgba(10,30,20,.28)'], [1, 'rgba(10,30,20,0)']]));
    add('warm', 160, 160, soft([[0, 'rgba(255,226,140,.6)'], [0.5, 'rgba(255,190,90,.2)'], [1, 'rgba(255,170,70,0)']]));
    add('wet', 220, 90, soft([[0, 'rgba(18,70,120,.34)'], [0.72, 'rgba(18,70,120,.28)'], [1, 'rgba(18,70,120,0)']]));
    add('red', 16, 16, function (w, h) { p.fillStyle = '#ff5f4a'; p.fillRect(0, 0, w, h); });
    add('flake', 24, 24, soft([[0, '#ffffff'], [0.55, 'rgba(255,255,255,.95)'], [1, 'rgba(255,255,255,0)']]));
    add('ripple', 240, 130, function (w, h) { p.strokeStyle = 'rgba(240,252,255,.95)'; [1, 0.66, 0.36].forEach(function (k) { p.lineWidth = 8 * k + 2; p.beginPath(); p.ellipse(w / 2, h / 2, (w / 2 - 7) * k, (h / 2 - 7) * k, 0, 0, 7); p.stroke(); }); });
    add('dark', 290, 290, soft([[0, 'rgba(12,14,52,0)'], [0.34, 'rgba(12,14,52,0)'], [0.68, 'rgba(11,12,46,.46)'], [1, 'rgba(9,10,40,.74)']]));
    add('full', 12, 12, function (w, h) { p.fillStyle = 'rgba(9,10,40,.74)'; p.fillRect(0, 0, w, h); });
    add('top', 16, 200, down([[0, 'rgba(10,30,26,.74)'], [1, 'rgba(10,30,26,0)']]));
    add('side', 200, 16, down([[0, 'rgba(8,26,24,.88)'], [1, 'rgba(8,26,24,0)']], true));
    add('dusk', 16, 200, down([[0, 'rgba(30,14,62,0)'], [0.45, 'rgba(30,14,62,.62)'], [1, 'rgba(22,9,48,.97)']]));
    add('night', 12, 12, function (w, h) { p.fillStyle = 'rgba(22,9,48,.97)'; p.fillRect(0, 0, w, h); });
    add('bang', 110, 150, function (w, h) { p.font = '600 132px Fredoka, Rubik, sans-serif'; p.textAlign = 'center'; p.lineJoin = 'round'; p.lineWidth = 26; p.strokeStyle = '#c92d2d'; p.strokeText('!', w / 2, h - 28); p.fillStyle = '#ffffff'; p.fillText('!', w / 2, h - 28); });
    return S.sheet(c, true);
  }
  /** One of the things, its foot at this place. */
  function thing(kind, x, y, how, big) {
    var m = MAP[kind], k = (T / 100) * (big || 1);
    S.draw(sheet, m[0], m[1], m[2], m[3], x, y, (m[2] / 1.5) * k, (m[3] / 1.5) * k, m[4] * k, m[5] * k, how);
  }
  /** One of the soft shapes, its middle at this place. */
  function shape(name, x, y, w, h, how) { var m = MORE[name]; S.draw(sheet, m[0], m[1], m[2], m[3], x, y, w, h, w / 2, h / 2, how, true); }
  /** The same, as a cloth of that size from this corner: without the edge of its picture. */
  function cloth(name, x, y, w, h, how) { var m = MORE[name]; S.draw(sheet, m[0] + 2, m[1] + (m[3] > 20 ? 0.5 : 2), m[2] - 4, m[3] - (m[3] > 20 ? 1 : 4), x, y, w, h, 0, 0, how, true); }
  function shade(x, y, wide, alpha) { shape('shade', x, y, wide * 2, wide * 1.1, { seen: alpha }); }

  // ---- the ground: a strip for each row ----
  function dice(seed) { seed = (seed * 48271 + 11) % 2147483647 || 1; return function () { return (seed = (seed * 16807) % 2147483647) / 2147483647; }; }
  function strip(n) {
    if (strips[n]) return strips[n];
    var one = spare.pop();
    if (!one) { var c = document.createElement('canvas'); c.width = Math.ceil(W * S.dots); c.height = Math.ceil((D + 1) * S.dots); one = S.sheet(c); }
    var p = one.source.getContext('2d'), row = game.row(n), look = lookOf(n), r = dice(n + 500 + game.day * 97);
    p.setTransform(S.dots, 0, 0, S.dots, 0, 0);
    p.globalAlpha = 1;
    if (row.kind === 'river') water(p, n, r);
    else if (row.kind === 'road') road(p, look, n, r);
    else meadow(p, look, n, r, row.kind === 'herd');
    S.changed(one);
    return (strips[n] = one);
  }
  function forget() { strips = {}; spare = []; signs = {}; sheet = null; falls = []; ripples = []; }
  /** A new play: the same strips, painted again. */
  function again_() { Object.keys(strips).forEach(function (n) { spare.push(strips[n]); }); strips = {}; falls = []; ripples = []; }
  function meadow(p, look, n, r, herd) {
    p.fillStyle = look.grass[((n % 2) + 2) % 2];
    p.fillRect(0, 0, W, D + 1);
    p.lineCap = 'round';
    [look.dark, look.blade].forEach(function (color, side) {
      p.strokeStyle = color;
      p.globalAlpha = 0.55;
      p.lineWidth = Math.max(1, T * 0.035);
      p.beginPath();
      for (var i = 0; i < (W / T) * 2.2; i++) {
        var x = r() * W, y = D * (0.25 + r() * 0.7), tall = T * (0.1 + r() * 0.1) * (side ? 1 : 0.8);
        for (var k = -1; k < 2; k++) { p.moveTo(x + k * T * 0.03, y); p.lineTo(x + k * T * 0.08, y - tall * (k ? 0.75 : 1)); }
      }
      p.stroke();
    });
    p.globalAlpha = 1;
    if (herd) {
      // Trodden, with hoofprints.
      p.fillStyle = 'rgba(120,80,40,.24)';
      p.fillRect(0, D * 0.16, W, D * 0.7);
      p.fillStyle = 'rgba(80,45,20,.34)';
      for (var i = 0; i < (W / T) * 2; i++) { var x = r() * W, y = D * (0.26 + r() * 0.5); p.beginPath(); p.ellipse(x, y, T * 0.055, T * 0.03, 0.3, 0, 7); p.ellipse(x + T * 0.02, y + T * 0.06, T * 0.055, T * 0.03, -0.3, 0, 7); p.fill(); }
      return;
    }
    for (i = 0; i < (W / T) * 0.55; i++) {
      x = r() * W;
      y = D * (0.2 + r() * 0.65);
      p.fillStyle = look.petals[Math.floor(r() * 3)];
      for (var a = 0; a < 5; a++) { p.beginPath(); p.arc(x + Math.cos(a * 1.257) * T * 0.045, y + Math.sin(a * 1.257) * T * 0.032, T * 0.032, 0, 7); p.fill(); }
      p.fillStyle = look.snow ? '#ffffff' : '#fff3c0';
      p.beginPath();
      p.arc(x, y, T * 0.025, 0, 7);
      p.fill();
    }
  }
  function road(p, look, n, r) {
    p.fillStyle = look.road[((n % 2) + 2) % 2];
    p.fillRect(0, 0, W, D + 1);
    p.fillStyle = 'rgba(70,40,20,.13)';
    p.fillRect(0, D * 0.3, W, D * 0.1);
    p.fillRect(0, D * 0.66, W, D * 0.1);
    for (var i = 0; i < (W / T) * 2; i++) {
      p.fillStyle = r() < 0.5 ? 'rgba(255,240,215,.28)' : 'rgba(70,40,20,.2)';
      p.beginPath();
      p.ellipse(r() * W, r() * D, T * (0.02 + r() * 0.04), T * (0.015 + r() * 0.025), 0, 0, 7);
      p.fill();
    }
    // Grass hangs over its edge where the next row is a meadow.
    edge(p, look, r, game.row(n + 1).kind === 'grass', 0);
    edge(p, look, r, game.row(n - 1).kind === 'grass', D + 1);
  }
  function edge(p, look, r, is, y) {
    if (!is) return;
    p.fillStyle = look.grass[0];
    p.beginPath();
    for (var x = 0; x < W; x += T * 0.16) p.ellipse(x, y, T * 0.1, T * (0.05 + r() * 0.06), 0, 0, 7);
    p.fill();
  }
  function water(p, n, r) {
    p.fillStyle = ((n % 2) + 2) % 2 ? '#4aa8d8' : '#429fd0';
    p.fillRect(0, 0, W, D + 1);
    p.strokeStyle = 'rgba(214,242,255,.55)';
    p.lineWidth = Math.max(1, T * 0.035);
    p.lineCap = 'round';
    p.beginPath();
    for (var i = 0; i < (W / T) * 1.1; i++) { var x = r() * W, y = D * (0.15 + r() * 0.75), w = T * (0.1 + r() * 0.16); p.moveTo(x, y); p.quadraticCurveTo(x + w / 2, y - T * 0.05, x + w, y); }
    p.stroke();
    if (game.row(n + 1).kind !== 'river') {
      // The far bank, with its shadow on the water.
      p.fillStyle = '#9b7347';
      p.fillRect(0, 0, W, D * 0.13);
      p.fillStyle = 'rgba(20,60,100,.3)';
      p.fillRect(0, D * 0.13, W, D * 0.13);
      edge(p, lookOf(n + 1), r, true, 0);
    }
    if (game.row(n - 1).kind !== 'river') {
      p.fillStyle = 'rgba(230,248,255,.75)';
      p.fillRect(0, D * 0.93, W, D * 0.09);
    }
  }

  // ---- what stands and runs ----
  var LOW = ['oak', 'tuft', 'rock', 'stump', 'toadstools', 'pine'], BIG = { oak: 0.86, pine: 0.66 };
  function kindOf(name, look) { return look.snow && MAP[name + 'Snow'] ? name + 'Snow' : name; }
  function standing(n, row) {
    var look = lookOf(n), y = Y(n) + D * 0.16, r, x;
    row.trees.forEach(function (t) {
      var name = LOW[t.look];
      x = X(t.col);
      shade(x + T * 0.05, y, T * 0.5, 0.9);
      thing(kindOf(name, look), x, y, t.col % 2 ? { flip: true } : null, BIG[name]);
    });
    // Beyond the way the forest is thick.
    r = dice(n * 7 + 31);
    for (var col = 1; col * T < W / 2 - 4.5 * T + T; col++) for (var side = 0; side < 2; side++) {
      var c = side ? 8.1 + col : -col - 0.1, what = r() < 0.45 ? 'tall' : r() < 0.5 ? 'pine' : 'oak', move = (r() - 0.5) * 0.3;
      shade(X(c + move), y, T * 0.6, 0.9);
      thing(kindOf(what, look), X(c + move), y, r() < 0.5 ? { flip: true } : null, 0.95);
    }
    if (row.clearing !== 1 || row.before) return;
    x = X(7.1);
    shade(x, y, T * 0.7, 0.8);
    thing('sign', x, y, null, 0.98);
    var text = signOf(row.stage);
    S.draw(text, 0, 0, text.source.width, text.source.height, x, y - T * 0.69, T * 1.3, T * 0.5, T * 0.65, T * 0.25);
    shade(X(0.4), y, T * 0.35, 0.8);
    thing('toadstools', X(0.4), y, null, 0.9);
    shade(X(1.3), y, T * 0.35, 0.8);
    thing('toadstools', X(1.3), y, { flip: true }, 0.9);
  }
  function signOf(stage) {
    if (signs[stage]) return signs[stage];
    var c = document.createElement('canvas'), k = T * S.dots;
    c.width = Math.ceil(k * 1.3);
    c.height = Math.ceil(k * 0.5);
    var p = c.getContext('2d');
    p.font = '600 ' + Math.round(k * 0.3) + 'px Fredoka, Rubik, sans-serif';
    p.textAlign = 'center';
    p.direction = 'rtl';
    p.lineJoin = 'round';
    p.lineWidth = k * 0.07;
    p.strokeStyle = 'rgba(70,38,18,.9)';
    p.strokeText('שלב ' + (stage + 1), c.width / 2, c.height * 0.68);
    p.fillStyle = '#fff6e4';
    p.fillText('שלב ' + (stage + 1), c.width / 2, c.height * 0.68);
    return (signs[stage] = S.sheet(c));
  }
  function berry(n, row, now) {
    if (row.berry === null || row.berry === undefined || game.eaten[n]) return;
    var x = X(row.berry), y = Y(n) + D * 0.12, up = calm.matches ? 0 : Math.abs(Math.sin(now / 260 + n)) * T * 0.12;
    shape('warm', x, y - T * 0.2, T * 1.1, T * 1.1, { seen: 0.8 });
    shade(x, y, T * 0.24, 0.9);
    thing('berry', x, y - up);
  }
  function running(n, row, tick) {
    var y = Y(n) + D * 0.26, fast = row.speed * (row.who === 'bear' ? 2.1 : 3.1);
    for (var i = 0; i < row.at.length; i++) {
      var x = X(R.place(row, i, tick));
      if (x < -T * 2 || x > W + T * 2) continue;
      var t = (tick / 60) * fast + i * 0.37, up = Math.abs(Math.sin(t * Math.PI)) * T * (row.who === 'rabbit' ? 0.2 : 0.07);
      shade(x, y, T * row.half * 1.08, 0.95);
      thing(row.who + (Math.floor(t) % 2 ? 1 : 0), x, y - up, { flip: row.dir < 0, spin: calm.matches ? 0 : Math.sin(t * Math.PI * 2) * 0.03 * row.dir });
    }
  }
  function floating(n, row, tick, now) {
    var y = Y(n) + D * 0.2, name = row.still ? 'pad' : 'log' + Math.round(row.half * 2);
    for (var i = 0; i < row.at.length; i++) {
      var x = X(R.place(row, i, tick)), down = calm.matches ? 0 : Math.sin(now / 420 + i * 2 + n) * T * 0.02;
      if (x < -T * 3 || x > W + T * 3) continue;
      if (game.on && !game.from && game.at.row === n && game.on.i === i) down += T * 0.05;
      shape('wet', x, y + T * 0.13, T * (row.half * 2 + 0.3), T * 0.5);
      thing(name, x, y + down, i % 2 === 1 && !row.still ? { flip: true } : null);
    }
  }
  function herd(n, row, tick, now) {
    var h = R.herdAt(row, tick), y = Y(n) + D * 0.26;
    if (!h) return;
    if (h.head === null) {
      // They are heard before they are seen.
      var beat = calm.matches ? 1 : 0.5 + 0.5 * Math.sin(now / 55), k = T * (0.9 + 0.16 * beat);
      cloth('red', 0, Y(n) - D / 2, W, D, { seen: 0.25 + 0.3 * beat });
      shape('bang', row.dir > 0 ? X(0) - T * 0.1 : X(8) + T * 0.1, y - T * 0.25, k * 0.74, k);
      return;
    }
    for (var i = 0; i < 6; i++) {
      var along = h.head - 0.4 - i * ((R.HERD - 0.6) / 5), at = X(row.dir > 0 ? along : 8 - along), t = tick / 7 + i * 0.6;
      if (at < -T * 2 || at > W + T * 2) continue;
      shade(at, y, T * 0.6, 0.9);
      thing('deer' + (Math.floor(t) % 2), at, y - Math.abs(Math.sin(t * Math.PI)) * T * 0.16 + (i % 2) * T * 0.08, { flip: row.dir < 0 });
    }
  }

  // ---- the hedgehog and its cake ----
  function hero(part, now) {
    if (game.hurt) return hurtHero(now);
    var w = game.where(part), x = X(w.x), y = Y(w.row) + D * 0.2, face = game.face;
    if (game.on && !game.from) { x = X(R.place(game.row(game.at.row), game.on.i, game.tick + part) + game.on.off); y -= T * 0.14; }
    // Its feet stay where they are when it is pressed down.
    var high = w.up * T * 0.42, tall = game.from ? 1 + 0.1 * Math.sin(w.up * 1.5) : 1 - squash * 0.16;
    var seen = glow > 0 && Math.floor(now / 70) % 2 ? 0.45 : 1, hog = ['hogUp', 'hogSide', 'hogDown', 'hogSide'][face];
    shade(x, y, T * 0.42 * (1 - w.up * 0.25), 0.95 * seen);
    // The cake, a little behind in everything it does; seen from the front it is behind the head.
    var pie = function () { if (game.layers) thing('cake' + game.layers, x - (face === 1 ? 1 : face === 3 ? -1 : 0) * T * 0.1, y - high - T * 0.5 * (1 - squash * 0.12), { spin: tilt, seen: seen }, 0.72); };
    if (face === 2) pie();
    thing(hog, x, y - high, { flip: face === 3, wide: 2 - tall, tall: tall, seen: seen });
    if (face !== 2) pie();
  }
  function hurtHero(now) {
    var t = 1 - game.hurt / R.HURT, l = game.lost, x = X(l.x), y = Y(l.row) + D * 0.2;
    if (l.how === 'wet' || l.how === 'away') return thing('hogDown', x, y + t * T * 0.9, { wide: 1 - t, tall: 1 - t, seen: Math.max(0, 1 - t / 0.3) });
    shade(x, y, T * 0.42, 0.9);
    thing('hogDown', x, y - Math.max(0, Math.sin(Math.min(1, t * 2.4) * Math.PI)) * T * 0.7, { spin: calm.matches ? 0 : Math.min(1, t * 2.4) * 6.283 });
    // Seeing stars.
    if (t > 0.4 && !calm.matches) for (var i = 0; i < 3; i++) { var a = now / 190 + i * 2.1; thing('star', x + Math.cos(a) * T * 0.42, y - T * 0.78 + Math.sin(a) * T * 0.1, { spin: a }, 0.34); }
  }
  /** A layer that fell: it flies off and lands on its head. */
  function fallen(dt) {
    falls = falls.filter(function (f) {
      f.age += dt;
      f.vy += 9 * dt;
      f.x += f.vx * dt;
      f.up -= f.vy * dt;
      if (f.up < 0 && !f.flat) { f.flat = true; f.vx = 0; K.throwBits('cream', X(f.x), Y(f.row), 12); note(150, 0, 0.16, 'sine', 0.12, 70); }
      if (f.flat) f.up = 0;
      thing('cake1', X(f.x), Y(f.row) + D * 0.2 - f.up * T, { spin: f.flat ? Math.PI * 0.94 : f.age * 7, seen: Math.max(0, Math.min(1, (1.9 - f.age) * 2)) }, 0.72);
      return f.age < 1.9;
    });
  }

  // ---- one picture ----
  function paint(dt, part, now) {
    if (!K.there(things)) return;
    if (!sheet) sheet = sheetOf();
    var tick = game.tick + part, low = Math.floor(cam - (H - base) / D) - 1, top = Math.ceil(cam + base / D) + 1, n, row, m;
    Object.keys(strips).forEach(function (i) { if (+i < low - 1) { spare.push(strips[i]); delete strips[i]; } });
    // One more row is made ready in each picture, before it comes.
    for (n = top + 1; n < top + 6; n++) if (!strips[n]) { strip(n); break; }
    S.begin();
    for (n = top; n >= low; n--) { m = strip(n); S.draw(m, 0, 0, m.source.width, m.source.height, 0, Math.round((Y(n) - D / 2) * S.dots) / S.dots, m.source.width / S.dots, m.source.height / S.dots, 0, 0); }
    var on = game.hurt ? Math.round(game.lost.row) : Math.round(game.where(part).row);
    for (n = top + 2; n >= low - 2; n--) {
      row = game.row(n);
      if (row.kind === 'river') floating(n, row, tick, now);
      for (var i = 0; i < ripples.length; i++) if (ripples[i].row === n) ripple(ripples[i], dt);
      if (row.kind === 'grass') standing(n, row);
      berry(n, row, now);
      if (row.kind === 'road') running(n, row, tick);
      if (row.kind === 'herd') herd(n, row, tick, now);
      if (n === on) hero(part, now);
    }
    ripples = ripples.filter(function (r) { return r.age < 0.8; });
    fallen(dt);
    weather(dt, now, game.where(part));
    S.end();
  }
  function ripple(r, dt) { r.age += dt; var k = 0.3 + r.age * 1.2; shape('ripple', X(r.x), Y(r.row) + D * 0.1, T * 2 * k, T * 1.1 * k, { seen: Math.max(0, 1 - r.age / 0.8) }); }
  var darkness = 0, snow = 0;
  /** Over everything: the dark sides of the forest, the night that comes, and what the stage has of its own. */
  function weather(dt, now, w) {
    var plan = R.planOf(R.stageOf(Math.max(0, game.top))), on = K.mode === 'play' || K.mode === 'over', i;
    darkness += ((plan.dark && on ? 1 : 0) - darkness) * Math.min(1, dt * 2);
    snow += ((plan.snow && on ? 1 : 0) - snow) * Math.min(1, dt * 2);
    if (snow > 0.05 && !calm.matches) for (i = 0; i < 46; i++) {
      var speed = 0.11 + (i % 5) * 0.03, y = (i * 0.754878 + (now / 1000) * speed) % 1, x = (i * 0.618034 + Math.sin(now / 1700 + i) * 0.02) % 1, size = 4 + (i % 4) * 1.7;
      shape('flake', x * W, y * H, size, size, { seen: snow * 0.9 });
    }
    if (darkness > 0.01) {
      // A round of light around it, and the dark to the edges of the screen.
      var half = T * 7.6, cx = X(w.x), cy = Y(w.row) - T * 1.2, seen = { seen: darkness };
      shape('dark', cx, cy, half * 2, half * 2, seen);
      var l = cx - half, r = cx + half, t = cy - half, b = cy + half;
      if (t > 0) cloth('full', 0, 0, W, t, seen);
      if (b < H) cloth('full', 0, b, W, H - b, seen);
      if (l > 0) cloth('full', 0, Math.max(0, t), l, Math.min(H, b) - Math.max(0, t), seen);
      if (r < W) cloth('full', r, Math.max(0, t), W - r, Math.min(H, b) - Math.max(0, t), seen);
    }
    var wide = W / 2 - T * 4.5;
    if (wide > 8) { cloth('side', 0, 0, wide, H); cloth('side', W, 0, wide, H, { flip: true }); }
    cloth('top', 0, 0, W, H * 0.24);
    var edge = Y(game.night) - D * 0.4 - T * 1.2;
    if (on && edge < H) { cloth('dusk', 0, edge, W, T * 3); if (edge + T * 3 < H) cloth('night', 0, edge + T * 3, W, H - edge - T * 3); }
  }

  // ---- what happened since the last picture ----
  function listen() {
    for (; heard < game.events.length; heard++) {
      var e = game.events[heard], w = game.where();
      if (K.mode !== 'play' && K.mode !== 'over') continue;
      if (e.what === 'hop') { note(430 + (game.top % 5) * 26, 0, 0.07, 'triangle', 0.09, 620 + (game.top % 5) * 26); squash = 0; tilt = (e.dir === 1 ? -1 : e.dir === 3 ? 1 : 0) * 0.16; }
      if (e.what === 'no') { note(170, 0, 0.07, 'sine', 0.09); squash = 1; }
      if (e.what === 'berry') { note(784, 0, 0.1, 'triangle', 0.13); note(1175, 0.07, 0.16, 'triangle', 0.13); again($('points'), 'up'); K.throwBits('spark', X(w.x), Y(w.row) - T * 0.4, 14); }
      if (e.what === 'stage') { [523, 659, 784, 1047].forEach(function (f, i) { note(f, i * 0.08, 0.26, 'triangle', 0.13); }); for (var i = 0; i < 3; i++) K.throwBits('party', W * (0.25 + 0.25 * i), H * 0.35, 20); again($('stageName'), 'up'); }
      if (e.what === 'layer') { note(660, 0.34, 0.14, 'sine', 0.14); note(880, 0.44, 0.24, 'sine', 0.14); K.throwBits('cream', X(w.x), Y(w.row) - T, 14); }
      if (e.what === 'back') glow = 0.9;
      if (e.what === 'lost') {
        var l = game.lost || { x: w.x, row: w.row };
        K.shake = 12;
        if (navigator.vibrate) navigator.vibrate(60);
        if (e.how === 'wet' || e.how === 'away') { ripples.push({ x: l.x, row: l.row, age: 0 }); [620, 420, 300].forEach(function (f, i) { note(f, i * 0.05, 0.16, 'sine', 0.13, f * 0.5); }); } else { note(210, 0, 0.22, 'square', 0.12, 70); K.throwBits('smoke', X(l.x), Y(l.row) - T * 0.3, 8); }
        falls.push({ x: l.x, row: l.row, up: 0.8, vx: (e.tick % 2 ? 1 : -1) * 1.5, vy: -3.6, age: 0 });
      }
    }
  }
  function rumble(now) {
    if (K.mode !== 'play' || now < rumble.next) return;
    for (var n = game.at.row - 1; n < game.at.row + 7; n++) {
      var row = game.row(n), h = row.kind === 'herd' && R.herdAt(row, game.tick);
      if (h) { note(h.head === null ? 62 : 84, 0, 0.1, 'square', h.head === null ? 0.05 : 0.09, 40); rumble.next = now + (h.head === null ? 150 : 95); return; }
    }
  }
  rumble.next = 0;

  function step(dt, exact, now) {
    game = K.play || game;
    if (!game || !W) return;
    if (K.play && exact !== undefined && K.mode === 'play') game.advance(Math.floor(exact));
    // Behind the title everyone runs, and it waits in the clearing.
    if (K.play && K.mode === 'show') game.tick = Math.floor(exact || 0);
    var part = K.mode === 'play' && exact !== undefined && !game.over ? Math.max(0, Math.min(1, exact - game.tick)) : 0;
    listen();
    rumble(now);
    var w = game.where(part), want = game.hurt ? cam : Math.max(w.row, game.night + 2.6);
    if (K.mode !== 'play' && K.mode !== 'over' && K.mode !== 'paused') want = K.mode === 'show' ? 1 - (base - H * 0.56) / D : 1;
    cam += (want - cam) * (K.mode === 'count' || K.mode === 'show' ? 1 : Math.min(1, dt * 7));
    squash = Math.max(0, squash - dt * 6);
    tilt *= Math.max(0, 1 - dt * 7);
    glow = Math.max(0, glow - dt);
    paint(dt, part, now);
    // The scene's own canvas is only for what flies: when nothing does, it is left alone.
    if (K.busy() || flew || K.shake > 0) { K.canvas(dt); if (!K.idle) { flew = K.busy(); K.drawBits(dt); } }
    K.drawWords(dt);
  }

  // ---- the hand: a tap goes on, a swipe goes its way ----
  function go(dir) {
    if (!game || K.mode !== 'play') return;
    game.advance(Math.floor(K.steps(performance.now())));
    game.press(dir);
    hud();
  }
  var touch = null;
  window.addEventListener('pointermove', function (event) {
    if (!touch || event.pointerId !== touch.id || touch.used) return;
    var dx = event.clientX - touch.x, dy = event.clientY - touch.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
    touch.used = true;
    go(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy < 0 ? 0 : 2);
  });
  ['pointerup', 'pointercancel'].forEach(function (name) {
    window.addEventListener(name, function (event) {
      if (!touch || event.pointerId !== touch.id) return;
      if (!touch.used && name === 'pointerup') go(0);
      touch = null;
    });
  });
  function hud() {
    var on = game && K.mode !== 'count' && K.mode !== 'show';
    put('points', nice(on ? game.points : 0));
    put('stageName', 'שלב ' + (on ? game.level + 1 : 1));
    put('left', (on ? game.top - 1 : 0) + ' צעדים');
  }
  // The pictures of its steps come from the same one.
  Array.from(document.querySelectorAll('[data-wood]')).forEach(function (el) {
    var m = MAP[el.dataset.wood], k = (+getComputedStyle(el).getPropertyValue('--wide') || 110) / m[2];
    el.style.cssText += ';width:' + m[2] * k + 'px;height:' + m[3] * k + 'px;background:url("' + things.src + '") ' + -m[0] * k + 'px ' + -m[1] * k + 'px / ' + 2000 * k + 'px auto no-repeat';
  });
  var KEYS = { ArrowUp: 0, KeyW: 0, Space: 0, ArrowRight: 1, KeyD: 1, ArrowDown: 2, KeyS: 2, ArrowLeft: 3, KeyA: 3 };
  return {
    title: 'הקיפוד והעוגה', once: 'משחק אחד ביום, אותו יער לכולם.', emoji: '🦔', go: '', over: 'נגמרה העוגה!',
    cold: true,
    create: function (day, gentle) { return R.create(day, gentle); },
    warmDone: function () { return true; },
    layout: layout,
    reset: function () {
      again_();
      game = K.play || R.create(K.day);
      heard = 0;
      flew = true;
      darkness = snow = glow = 0;
    },
    step: step,
    hud: hud,
    down: function (_x, _y, event) {
      squash = 1;
      touch = { id: event.pointerId, x: event.clientX, y: event.clientY, used: false };
    },
    key: function (event) {
      var dir = KEYS[event.code];
      if (dir === undefined || (event.code === 'Space' && event.target.closest && event.target.closest('button'))) return;
      event.preventDefault();
      go(dir);
    },
    result: function (g) { return { level: g.level + 1, candles: g.top - 1, berries: g.berries }; },
    stats: function (r) { return [['שלב', r.level], ['צעדים', r.candles], ['תותים', r.berries]]; },
    boast: function (r) { return 'הקיפוד והעוגה: ' + nice(r.points) + ' נקודות, שלב ' + r.level; },
    small: function (row) { return 'שלב ' + row.level; },
  };
};

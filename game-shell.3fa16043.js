/* eslint-disable */ // Written by tools/pages.mjs from content/app/game-shell.js: change it there.
// What every daily game shares (/game): the day, the room, sparks and words that fly, sounds, the screens around a game,
// the result, sharing and the day's table. A game (flame-game.js, choco-game.js) brings its rules and its scene, and only
// the day's one is loaded. One finished game a day; the result and the presses it was made of stay in this browser
// (localStorage) and go to the server for the day's table.
//
// A game is window.LahgogGames.<id> = function (K) returning:
//   title, once, steps (which how-to list), emoji, warm: [line, line], create(day, gentle), warmDone(play),
//   layout(): sets K.U, K.cx, K.cy from K.W and K.H;  reset(): a new play begins, or the three-two-one before it;
//   step(dt, exact, now): time and one drawing (K.play is null during three-two-one);
//   down(x, y), key(event): a press, for the scene to understand;  hud();
//   result(play): what to keep;  stats(kept): [[name, value]];  boast(kept): lines for sharing;  small(row): beside a name.
(function () {
  'use strict';
  var DAYS = window.LahgogDays;
  var SIGNS = window.LAHGOG_SIGNS;
  var $ = function (id) { return document.getElementById(id); };
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var arena = $('game');
  var view = $('view');
  var pen = view.getContext('2d');
  var API = 'https://utoqxsnszlltpngnrtrk.supabase.co/';
  var KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InV0b3F4c25zemxsdHBuZ25ydHJrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE0NTcyMzQsImV4cCI6MjEwNzAzMzIzNH0.WUmGt7daEfSfYJrofqFVbpGQH0glI2hovFoyPB2qpic';
  var A = (42 * Math.PI) / 180; // how far from above everything is seen (tools/cakes/scene.js)
  var K = { calm: calm, pen: pen, $: $, SIN: Math.sin(A), COS: Math.cos(A), W: 0, H: 0, U: 100, cx: 0, cy: 0, dots: 1, room: $('room'), mode: 'show', play: null };
  var G = null;

  K.today = DAYS.now().day;
  // ?try=choco: any game on any day, for a look. It is not kept and not sent.
  var trial = /[?&]try=(\w+)/.exec(location.search);
  trial = trial && DAYS.GAMES.concat(DAYS.SOON).indexOf(trial[1]) >= 0 ? trial[1] : null;
  var id = trial || DAYS.of(K.today);
  // In a trial, a turn from far ahead, another one each time: never the one that counts today.
  var playDay = trial ? DAYS.after(id, K.today + 120 + Math.floor(Math.random() * 900)) : K.today;
  K.all = Boolean(trial) && /[?&]all\b/.test(location.search); // ?try=choco&all: every level there is
  function read(name) { try { return JSON.parse(localStorage.getItem('lahgog.' + name) || 'null'); } catch (_e) { return null; } }
  function write(name, value) { try { localStorage.setItem('lahgog.' + name, JSON.stringify(value)); } catch (_e) { /* private mode: it lasts until the page closes */ } }
  /** The last finished game. (Before the second game there was only the flame's, under its own name.) */
  function kept() {
    var r = read('game');
    if (r) return r;
    r = read('flame');
    if (!r || typeof r.points !== 'number') return null;
    r.game = 'flame';
    return r;
  }
  function tops() {
    var t = read('tops');
    if (t) return t;
    var r = kept();
    return r && r.top ? { flame: r.top } : {};
  }
  var nice = (K.nice = function (n) { return String(n).replace(/\B(?=(\d{3})+$)/g, ','); });

  // ---- pictures ----
  // A phone gets them at 0.6 of their size (tools/cakes.mjs): as sharp there, half to load, and a third to unpack.
  var SMALL = Math.min(window.innerWidth, window.innerHeight) < 700 ? 0.6 : 1;
  function picture(src) {
    var image = new Image();
    if (SMALL < 1 && /^play\//.test(src)) {
      image.shrunk = SMALL; // (not `part`: every element has one of its own)
      src = src.replace('.webp', '-s.webp');
    }
    image.decoding = 'async';
    image.onload = function () { stale(); if (!running && G) G.step(0, undefined, performance.now()); };
    image.src = src;
    return image;
  }
  K.picture = picture;
  K.there = function (image) { return image.complete && image.naturalWidth > 0; };
  function face(hide, recolor) {
    var inner = SIGNS.spark.replace(/^<svg[^>]*>|<\/svg>$/g, '');
    var defs = SIGNS.defs.replace(/^<svg[^>]*>|<\/svg>$/g, '');
    var text = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -52 48 56" width="288" height="336"><style>.hat,.stain,.zzz,' + hide + '{display:none}</style>' + defs + inner + '</svg>';
    (recolor || []).forEach(function (pair) { text = text.split(pair[0]).join(pair[1]); });
    text = text.replace(/var\(--[^)]*\)/g, '#fff');
    return picture('data:image/svg+xml,' + encodeURIComponent(text));
  }
  var VIOLET = [['#FFD34D', '#D8B8FF'], ['#FFB52E', '#A46BF0'], ['#FF8A3C', '#6A35C9'], ['#FFF3D0', '#F1E6FF'], ['#FFDD85', '#CDB0FF'], ['#FF8250', '#8B4FE0']];
  K.FACES = { happy: face('.oh,.shut'), joy: face('.oh,.open'), oh: face('.smile,.shut'), sly: face('.oh,.shut', VIOLET) };
  document.documentElement.style.setProperty('--ember', 'url("' + K.FACES.happy.src + '")');
  document.documentElement.style.setProperty('--ember-sly', 'url("' + K.FACES.sly.src + '")');
  function soft(size, stops) {
    var c = document.createElement('canvas');
    c.width = c.height = size;
    var p = c.getContext('2d');
    var g = p.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    stops.forEach(function (s) { g.addColorStop(s[0], s[1]); });
    p.fillStyle = g;
    p.fillRect(0, 0, size, size);
    return c;
  }
  K.soft = soft;
  K.GLOW = soft(128, [[0, 'rgba(255,214,130,.85)'], [0.35, 'rgba(255,170,70,.36)'], [1, 'rgba(255,140,40,0)']]);
  var LIGHT = (function () {
    var c = document.createElement('canvas');
    c.width = 64;
    c.height = 96;
    var p = c.getContext('2d');
    [[1, '#FF9A2E', '#FFC23C'], [0.62, '#FFE08A', '#FFF7D8']].forEach(function (one) {
      var s = one[0];
      var g = p.createLinearGradient(0, 94 - 88 * s, 0, 94);
      g.addColorStop(0, one[1]);
      g.addColorStop(1, one[2]);
      p.fillStyle = g;
      p.beginPath();
      p.moveTo(32, 94 - 90 * s);
      p.bezierCurveTo(32 + 14 * s, 94 - 62 * s, 32 + 28 * s, 94 - 50 * s, 32 + 25 * s, 94 - 24 * s);
      p.bezierCurveTo(32 + 23 * s, 94 - 4 * s, 32 - 23 * s, 94 - 4 * s, 32 - 25 * s, 94 - 24 * s);
      p.bezierCurveTo(32 - 28 * s, 94 - 50 * s, 32 - 14 * s, 94 - 62 * s, 32, 94 - 90 * s);
      p.fill();
    });
    return c;
  })();

  K.LIGHT = LIGHT;

  // ---- layers: a thing is painted on one of its own once, and then only moved, turned or faded ----
  var stage = $('stage');
  var layers = [];
  var to = pen, toDots = 1; // what is being painted on, and how sharp it is
  /**
   * From the back to the front, in the order they are made. The scene's own canvas, where small flames, sparks and smoke are painted again all
   * the time, is before them; `over`: before that one too.
   */
  /** A bare canvas behind everything else, for a game that draws itself (game-sprites.js). */
  K.bare = function () {
    var el = document.createElement('canvas');
    el.className = 'g-bare';
    stage.insertBefore(el, view);
    return el;
  };
  K.layer = function (over) {
    var el = document.createElement('canvas');
    el.className = 'g-layer';
    el.style.display = 'none';
    if (over) stage.appendChild(el);
    else stage.insertBefore(el, view);
    var L = { pen: el.getContext('2d'), w: 0, h: 0, dots: 1, key: null, css: '', seen: 0, shown: false };
    /** Its size, and how sharp (as the screen, unless said). */
    L.size = function (w, h, dots) {
      dots = dots || K.dots;
      if (L.w === w && L.h === h && L.dots === dots) return;
      L.w = w;
      L.h = h;
      L.dots = dots;
      L.key = null;
      el.width = Math.max(1, Math.ceil(w * dots));
      el.height = Math.max(1, Math.ceil(h * dots));
      el.style.width = el.width / dots + 'px';
      el.style.height = el.height / dots + 'px';
    };
    /** Paints it, if `key` says that something is different. The scene's place (x, y) is its middle. */
    L.paint = function (key, x, y, draw) {
      if (L.key === key) return;
      L.key = key;
      L.clean(x, y);
      L.on(draw);
    };
    /** An empty one, to be painted a part at a time (`on`). */
    L.clean = function (x, y) {
      var p = L.pen;
      p.setTransform(1, 0, 0, 1, 0, 0);
      p.globalAlpha = 1;
      p.clearRect(0, 0, el.width, el.height);
      p.setTransform(L.dots, 0, 0, L.dots, (L.w / 2 - x) * L.dots, (L.h / 2 - y) * L.dots);
    };
    L.on = function (draw) {
      var p = L.pen;
      to = p;
      toDots = sheet = L.dots;
      draw(p);
      to = pen;
      toDots = K.thin;
    };
    /** Where its middle is, how turned, how big and how seen. Null: not at all. */
    L.move = function (x, y, spin, big, seen) {
      if (x === null || seen <= 0.004) {
        if (L.shown) { L.shown = false; el.style.display = 'none'; }
        return;
      }
      if (!L.shown) { L.shown = true; el.style.display = ''; }
      var css = 'translate(' + Math.round((x - L.w / 2) * K.dots) / K.dots + 'px,' + Math.round((y - L.h / 2) * K.dots) / K.dots + 'px)' + (spin ? ' rotate(' + spin.toFixed(4) + 'rad)' : '') + (big && big !== 1 ? ' scale(' + big.toFixed(4) + ')' : '');
      if (css !== L.css) { L.css = css; el.style.transform = css; }
      seen = seen === undefined || seen > 0.996 ? 1 : Math.round(seen * 100) / 100;
      if (seen !== L.seen) { L.seen = seen; el.style.opacity = seen; }
    };
    layers.push(L);
    return L;
  };
  var sheet = 1;
  /** What is painted from here on is painted this much smaller, so its pictures are made ready at that size. */
  K.zoom = function (by) { toDots = sheet * by; };
  // `own`: a layer whose game knows by itself when to paint it again.
  function stale() { layers.forEach(function (L) { if (!L.own) L.key = null; }); }

  // ---- everything ready at the size it is shown: shrinking a big picture again in every frame took a weak phone 80 ms of each ----
  var ready = new window.Map(); // picture -> its parts at the sizes they are shown in
  /** A part of a picture at this size (in dots of the screen), made once. */
  function fitted(image, sx, sy, sw, sh, w, h) {
    var sizes = ready.get(image);
    if (!sizes || sizes.size > 90) ready.set(image, (sizes = new window.Map()));
    var key = sx + ',' + sy + ',' + sw + ',' + w + ',' + h;
    var c = sizes.get(key);
    if (c) return c;
    c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    var p = c.getContext('2d');
    p.imageSmoothingQuality = 'high';
    var part = image.shrunk || 1; // places in a picture are told in its full size
    p.drawImage(image, sx * part, sy * part, sw * part, sh * part, 0, 0, w, h);
    sizes.set(key, c);
    return c;
  }
  K.fit = fitted;
  /** Draws a part of a picture. What changes its size all the time uses the nearest size there is. */
  K.draw = function (image, sx, sy, sw, sh, x, y, w, h) {
    if (w < 0.5 || h < 0.5 || (K.idle && to === pen)) return;
    var dots = toDots, W_ = Math.max(1, Math.round(w * dots)), step = W_ > 60 ? Math.max(1, Math.round(W_ / 48)) : 2;
    W_ = Math.max(1, Math.round(W_ / step) * step);
    var one = fitted(image, sx, sy, sw, sh, W_, Math.max(1, Math.round((W_ * h) / w)));
    if (x === null) return;
    to.drawImage(one, Math.round(x * dots) / dots, Math.round(y * dots) / dots, w, h);
  };
  /** Makes a part ready before it is needed. */
  K.make = function (image, sx, sy, sw, sh, w) { K.draw(image, sx, sy, sw, sh, null, 0, w, (w * sh) / sw); };
  K.whole = function (image, x, y, w, h) { K.draw(image, 0, 0, (image.naturalWidth || image.width) / (image.shrunk || 1), (image.naturalHeight || image.height) / (image.shrunk || 1), x, y, w, h); };
  K.pool = function (image, x, y, size, flat, alpha) {
    to.globalAlpha = alpha;
    K.draw(image, 0, 0, image.width, image.height, x - size, y - size * flat, size * 2, size * 2 * flat);
  };
  /** Words with an edge, drawn once too. The middle of the line is at x, its foot at y. */
  var written = new window.Map();
  K.text = function (text, x, y, size, color, edge, wide, rtl) {
    var dots = toDots, big = Math.max(8, Math.round(size)), key = dots + text + '|' + big + '|' + color + '|' + edge;
    var c = written.get(key);
    if (!c) {
      if (written.size > 160) written.clear();
      c = document.createElement('canvas');
      var p = c.getContext('2d'), font = '600 ' + big + 'px Fredoka, Rubik, sans-serif';
      p.font = font;
      c.wide = Math.ceil(p.measureText(text).width + wide * 2 + 4);
      c.high = Math.ceil(big * 1.5 + wide * 2);
      c.width = Math.ceil(c.wide * dots);
      c.height = Math.ceil(c.high * dots);
      p.scale(dots, dots);
      p.font = font;
      p.textAlign = 'center';
      p.direction = rtl ? 'rtl' : 'ltr';
      p.lineJoin = 'round';
      if (edge) {
        p.lineWidth = wide;
        p.strokeStyle = edge;
        p.strokeText(text, c.wide / 2, big * 1.1 + wide);
      }
      p.fillStyle = color;
      p.fillText(text, c.wide / 2, big * 1.1 + wide);
      written.set(key, c);
    }
    var k = size / big;
    to.drawImage(c, x - (c.wide / 2) * k, y - (big * 1.1 + wide) * k, c.wide * k, c.high * k);
  };

  // ---- the room ----
  function measure() {
    K.W = arena.clientWidth;
    K.H = arena.clientHeight;
    if (!K.W || !K.H || !G) return;
    // As sharp as the screen, but never more dots than a weak phone can paint.
    K.dots = Math.max(0.8, Math.min(2, window.devicePixelRatio || 1, Math.max(1, Math.sqrt(1.5e6 / (K.W * K.H)))) * sharp);
    ready.clear();
    written.clear();
    stale();
    // What is painted again in every picture is soft (small flames, sparks, smoke), so it needs fewer dots. All else is on layers.
    K.thin = toDots = Math.min(K.dots, Math.max(0.8, K.dots * 0.6));
    view.width = Math.round(K.W * K.thin);
    view.height = Math.round(K.H * K.thin);
    G.layout();
    K.decorate();
    if (!running) G.step(0, undefined, performance.now());
  }
  /**
   * A phone that can't keep up gets a picture a little less sharp, never a game that stutters. It is judged on the start screen and
   * while playing, by the middle of the last pictures' times; the change itself waits for a pause (`K.settle`), since it takes a moment.
   */
  var sharp = 1, wanted = 1, times = [];
  function judge(ms) {
    if (ms > 200) return; // the page was away
    times.push(ms);
    if (times.length < 40) return;
    var middle = times.sort(function (a, b) { return a - b; })[20];
    times = [];
    if (middle > 24 && sharp > 0.6) wanted = sharp * 0.78;
  }
  K.settle = function () {
    if (wanted === sharp) return;
    sharp = wanted;
    times = [];
    measure();
  };
  /** The room, drawn once: dim, with lights out of focus and a table. */
  K.decorate = function () {
    var W = K.W, H = K.H, U = K.U, cx = K.cx, cy = K.cy, dots = K.dots, room = K.room;
    if (!W || !H) return;
    var css = getComputedStyle(document.documentElement);
    var color = function (name) { return css.getPropertyValue(name).trim(); };
    // Its lights are out of focus: fewer dots do.
    dots = Math.min(1, dots);
    room.width = Math.round(W * dots);
    room.height = Math.round(H * dots);
    var p = room.getContext('2d');
    p.scale(dots, dots);
    p.fillStyle = color('--g5');
    p.fillRect(0, 0, W, H);
    var g = p.createRadialGradient(cx, cy - U * 0.7, U * 0.2, cx, cy - U * 0.4, Math.max(W, H) * 0.75);
    g.addColorStop(0, color('--accent'));
    g.addColorStop(1, 'transparent');
    p.globalAlpha = 0.62;
    p.fillStyle = g;
    p.fillRect(0, 0, W, H);
    p.globalAlpha = 0.4;
    p.fillStyle = 'rgba(16,2,12,.6)';
    p.fillRect(0, 0, W, H);
    // Lights out of focus.
    var seed = 7;
    var r = function () { return (seed = (seed * 16807) % 2147483647) / 2147483647; };
    var hues = [color('--s1'), color('--s2'), '#FFE9B8', color('--accent')];
    p.globalCompositeOperation = 'lighter';
    for (var i = 0; i < 46; i++) {
      var x = r() * W, y = r() * (cy - U * 0.2), size = 6 + r() * 30;
      var b = p.createRadialGradient(x, y, size * 0.2, x, y, size);
      b.addColorStop(0, hues[i % 4]);
      b.addColorStop(0.82, hues[i % 4]);
      b.addColorStop(1, 'transparent');
      p.globalAlpha = 0.05 + r() * 0.13;
      p.fillStyle = b;
      p.beginPath();
      p.arc(x, y, size, 0, 7);
      p.fill();
    }
    p.globalCompositeOperation = 'source-over';
    // The table, with a cloth.
    p.globalAlpha = 1;
    var edge = cy - U * 0.34;
    var t = p.createLinearGradient(0, edge, 0, H);
    t.addColorStop(0, 'rgba(255,255,255,.10)');
    t.addColorStop(0.35, 'rgba(255,255,255,.17)');
    t.addColorStop(1, 'rgba(0,0,0,.22)');
    p.fillStyle = t;
    p.beginPath();
    p.ellipse(cx, cy + U * 1.5, Math.max(W * 0.9, U * 3.4), U * 1.84, 0, 0, 7);
    p.fill();
    p.save();
    p.translate(cx, cy + U * 0.36);
    p.scale(1, K.SIN);
    var s = p.createRadialGradient(0, 0, U * 0.9, 0, 0, U * 1.75);
    s.addColorStop(0, 'rgba(12,0,8,.62)');
    s.addColorStop(1, 'rgba(12,0,8,0)');
    p.fillStyle = s;
    p.fillRect(-W, -U * 2, W * 2, U * 4);
    p.restore();
    p.setTransform(1, 0, 0, 1, 0, 0);
  };

  /** Every drawing begins with it: an empty canvas over the layers, and the shake after a mistake. */
  K.shake = 0;
  var shaken = false;
  K.idle = false;
  K.canvas = function (dt) {
    // Small flames and steam alone need no more than thirty pictures a second: in every other one this canvas stays as it is.
    K.idle = !K.idle && !bits.length && K.play !== null && K.mode !== 'show';
    if (K.idle) return shake(dt);
    pen.setTransform(K.thin, 0, 0, K.thin, 0, 0);
    pen.globalAlpha = 1;
    pen.globalCompositeOperation = 'source-over';
    pen.clearRect(0, 0, K.W, K.H);
    shake(dt);
  };
  function shake(dt) {
    if (K.shake > 0 || shaken) {
      shaken = K.shake > 0 && !calm.matches;
      stage.style.transform = shaken ? 'translate(' + ((Math.random() - 0.5) * K.shake).toFixed(1) + 'px,' + ((Math.random() - 0.5) * K.shake).toFixed(1) + 'px)' : '';
    }
    K.shake = Math.max(0, K.shake - dt * 40);
  }

  // ---- what flies about: sparks, cream, smoke, confetti ----
  var bits = [];
  K.throwBits = function (kind, x, y, many) {
    var U = K.U;
    if (calm.matches) return;
    var colors = { spark: ['#FFE9A8', '#FFC24A', '#FF9A3D'], cream: ['#FFFFFF', '#FFF1E0', '#FFE3D0'], smoke: ['#D9CCD6'], crumb: ['#6F3A1F', '#8A5232', '#4F2612'], party: ['#FF6F8C', '#FFC93F', '#52BFE3', '#A98BF2', '#6FCB8A', '#FFFFFF'] }[kind];
    for (var i = 0; i < many && bits.length < 420; i++) {
      var a = Math.random() * Math.PI * 2, far = Math.random();
      var b = { kind: kind, x: x, y: y, age: 0, life: 0.4 + Math.random() * 0.4, size: U * 0.02 * (0.6 + Math.random()), color: colors[Math.floor(Math.random() * colors.length)], turn: Math.random() * 6, spin: (Math.random() - 0.5) * 12 };
      if (kind === 'spark') { b.vx = Math.cos(a) * U * (0.5 + far * 1.4); b.vy = Math.sin(a) * U * (0.5 + far) - U * 0.6; b.g = U * 2.2; }
      if (kind === 'cream') { b.vx = Math.cos(a) * U * (0.3 + far * 0.7); b.vy = -U * (0.5 + far * 1.2); b.g = U * 5; b.size *= 1.7; b.life = 0.55; }
      if (kind === 'crumb') { b.vx = Math.cos(a) * U * (0.2 + far * 0.8); b.vy = -U * (0.3 + far * 0.9); b.g = U * 5; b.size *= 1.5; b.life = 0.6; }
      if (kind === 'smoke') { b.vx = (Math.random() - 0.5) * U * 0.25; b.vy = -U * (0.3 + far * 0.35); b.g = 0; b.size *= 4; b.life = 0.7; }
      if (kind === 'party') { b.vx = Math.cos(a) * U * (0.6 + far * 2.2); b.vy = -U * (1 + far * 2.4); b.g = U * 3.2; b.size *= 1.8; b.life = 1.5 + Math.random() * 0.8; }
      bits.push(b);
    }
  };
  /** Is there anything in the air? */
  K.busy = function () { return bits.length > 0; };
  K.drawBits = function (dt) {
    bits = bits.filter(function (b) { return (b.age += dt) < b.life; });
    bits.forEach(function (b) {
      b.vy += b.g * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.turn += b.spin * dt;
      var left = 1 - b.age / b.life;
      pen.globalAlpha = b.kind === 'smoke' ? left * 0.35 : Math.min(1, left * 2);
      pen.fillStyle = b.color;
      if (b.kind === 'party') {
        pen.save();
        pen.translate(b.x, b.y);
        pen.rotate(b.turn);
        pen.fillRect(-b.size, -b.size * 0.5 * Math.abs(Math.cos(b.turn * 1.7)), b.size * 2, b.size * Math.abs(Math.cos(b.turn * 1.7)) + 0.5);
        pen.restore();
      } else {
        pen.beginPath();
        pen.arc(b.x, b.y, b.kind === 'smoke' ? b.size * (1.6 - left) : b.size * (b.kind === 'spark' ? left : 1), 0, 7);
        pen.fill();
      }
    });
    pen.globalAlpha = 1;
  };
  /** Words that fly: each on a layer, painted once. The layers are used again. */
  var labels = [];
  K.label = function () {
    var one = labels.filter(function (l) { return l.free; })[0];
    if (!one) labels.push((one = { layer: K.layer(true) }));
    one.free = false;
    one.set = function (text, size, color, edge, wide, rtl) {
      one.size = size;
      one.layer.size(Math.ceil(text.length * size * 0.72 + wide * 2 + 12), Math.ceil(size * 1.6 + wide * 2));
      one.layer.paint(text + size + color, 0, -size * 0.35, function () { K.text(text, 0, 0, size, color, edge, wide, rtl); });
    };
    /** Its foot is at y. */
    one.move = function (x, y, big, seen) { one.layer.move(x, y - one.size * 0.35 * big, 0, big, seen); };
    one.gone = function () { one.layer.move(null); one.free = true; };
    return one;
  };
  var words = [];
  K.float = function (text, x, y, color, size) {
    var label = K.label();
    label.set(text, size, color, 'rgba(48,6,30,.85)', size * 0.24, true);
    words.push({ label: label, x: x, y: y, age: 0 });
  };
  K.drawWords = function (dt) {
    var W = K.W, U = K.U;
    words = words.filter(function (w) {
      if ((w.age += dt) >= 0.95) { w.label.gone(); return false; }
      var t = w.age / 0.95;
      var grow = calm.matches ? 1 : t < 0.16 ? 0.5 + (t / 0.16) * 0.7 : 1.2 - Math.min(0.2, (t - 0.16) * 2);
      w.label.move(Math.max(76, Math.min(W - 76, w.x)), Math.max(W < 700 ? 160 : 178, w.y - (calm.matches ? 0 : t * U * 0.24)), grow, Math.min(1, (1 - t) * 3));
      return true;
    });
  };

  // ---- sound: a few notes made on the spot ----
  var sounds = read('sound') !== false;
  var air = null;
  function note(freq, at, long, kind, loud, slide) {
    if (!sounds || !air) return;
    var t = air.currentTime + at;
    var o = air.createOscillator(), g = air.createGain();
    o.type = kind;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + long);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(loud, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + long);
    o.connect(g);
    g.connect(air.destination);
    o.start(t);
    o.stop(t + long + 0.02);
  }
  K.note = note;
  var play = {
    count: function (final) { note(final ? 988 : 494, 0, final ? 0.35 : 0.14, 'triangle', 0.14); },
    end: function () { [784, 659, 523, 392].forEach(function (f, i) { note(f, i * 0.12, 0.3, 'triangle', 0.12); }); },
  };
  function wake() {
    if (!sounds) return;
    try {
      air = air || new (window.AudioContext || window.webkitAudioContext)();
      if (air.state === 'suspended') air.resume();
    } catch (_e) { air = null; }
  }

  // ---- the loop ----
  var began = 0, stopped = 0, last = 0, asked = 0, running = false;
  K.steps = function (now) { return Math.max(0, ((now - began) * 60) / 1000); };
  function frame(now) {
    asked = 0;
    // Behind the title and the result half the pictures are enough.
    if (K.mode === 'show' && last && now - last < 30) { asked = requestAnimationFrame(frame); return; }
    if (last) judge(K.mode === 'show' ? (now - last) / 2 : now - last);
    var dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    if (K.mode === 'paused') { running = false; return; }
    G.step(dt, K.play ? K.steps(now) : undefined, now);
    if (K.play && K.play.over) {
      if (K.mode === 'play') finish();
      else if (K.mode === 'warm' && G.warmDone(K.play)) countDown();
      else if (K.mode !== 'over') begin(K.mode, 0);
    }
    if (K.mode === 'play') G.hud();
    asked = requestAnimationFrame(frame);
  }
  function go() {
    if (asked) return;
    running = true;
    last = 0;
    asked = requestAnimationFrame(frame);
  }
  function begin(next, day) {
    K.mode = next;
    K.play = G.create(day, next !== 'play');
    began = performance.now();
    shown = {};
    G.reset();
    go();
  }

  // ---- the words and numbers over it ----
  var shown = {};
  K.put = function (where, text) {
    if (shown[where] === text) return false;
    shown[where] = text;
    $(where).textContent = text;
    return true;
  };
  K.again = function (el, name) {
    el.classList.remove(name);
    void el.offsetWidth;
    el.classList.add(name);
  };
  var hush;
  /** Called out over the scene. `stay`: until the next one; `low`: under it, out of the way. */
  K.shout = function (text, more, stay, long, low) {
    var el = $('shout');
    el.classList.toggle('low', Boolean(low));
    el.textContent = '';
    clearTimeout(hush);
    if (!text) return;
    var b = document.createElement('b');
    b.textContent = text;
    el.appendChild(b);
    if (more) {
      var s = document.createElement('span');
      s.textContent = more;
      el.appendChild(s);
    }
    K.again(el, 'in');
    if (!stay) hush = setTimeout(function () { el.textContent = ''; }, long || 1300);
  };
  var SCREENS = ['home', 'how', 'pause', 'end', 'board'];
  function screen(name) {
    SCREENS.forEach(function (one) { $(one).hidden = one !== name; });
    arena.classList.toggle('playing', !name);
    if (!name) window.scrollTo({ top: 0, behavior: 'instant' }); // the whole board in view
    arena.classList.toggle('veiled', Boolean(name) && name !== 'home');
    $('hud').hidden = Boolean(name) && name !== 'pause';
    $('stop').hidden = Boolean(name);
    $('sound').hidden = name === 'end' || name === 'board';
    if (name === 'end') $('endTable').appendChild($('ranks'));
    if (name === 'board') $('tableHome').appendChild($('ranks'));
  }

  // ---- from the first press to the end ----
  // A game whose steps changed shows them once more.
  var guide = 'knows-' + id + ({ choco: '-4', stars: '-2' }[id] || '');
  function knows() { return read(guide) || (id === 'flame' && read('knows')); }
  function played() { return G.cold || read('tried-' + id) === true || tops()[id] !== undefined; }
  function start() {
    wake();
    if (!knows()) return steps_(0, true);
    if (played()) countDown();
    else warm();
  }
  var step = 0, thenPlay = false, lastStep = 2;
  function steps_(n, play_) {
    step = n;
    thenPlay = play_;
    screen('how');
    var list = Array.from(document.querySelectorAll('[data-steps="' + id + '"] > li'));
    list.forEach(function (li, i) { li.hidden = i !== n; });
    lastStep = list.length - 1;
    $('pages').textContent = '';
    list.forEach(function (_li, i) { $('pages').appendChild(document.createElement('i')).className = i === n ? 'now' : ''; });
    $('nextStep').textContent = n < lastStep ? 'הלאה' : play_ ? 'הבנתי, לשחק' : 'הבנתי';
    $('nextStep').focus({ preventScroll: true });
  }
  function warm() {
    screen(null);
    begin('warm', 0);
    G.hud();
    K.shout(G.warm[0], G.warm[1], true, 0, G.warmLow);
  }
  function countDown() {
    screen(null);
    K.settle();
    K.mode = 'count';
    K.day = playDay;
    K.play = null;
    shown = {};
    G.reset();
    G.hud();
    go();
    var n = 3;
    (function tick() {
      if (K.mode !== 'count') return;
      if (n) {
        K.shout(String(n--), '', true);
        play.count(false);
        setTimeout(tick, 620);
        return;
      }
      play.count(true);
      K.shout('');
      begin('play', playDay);
      if (G.go) K.shout(G.go, '', false, 700);
    })();
  }
  K.countDown = countDown;
  var latest = null;
  function finish() {
    K.mode = 'over';
    play.end();
    var before = kept();
    var top = tops();
    var result = G.result(K.play);
    result.game = id;
    result.day = K.today;
    result.points = K.play.points;
    result.log = K.play.log;
    result.days = before && before.day === K.today - 1 ? before.days + 1 : before && before.day === K.today ? before.days : 1;
    result.record = top[id] !== undefined && K.play.points > top[id];
    result.post = 'wait';
    G.hud();
    if (!trial) {
      top[id] = Math.max(K.play.points, top[id] || 0);
      write('tops', top);
      write('game', result);
    }
    if (trial) write('tried-' + id, true);
    K.shout(G.over, '', false, 1100, G.warmLow && id === 'stars');
    setTimeout(function () { begin('show', 0); show(result, true); }, 1200);
  }
  function show(result, fresh) {
    latest = result;
    screen('end');
    var stats = G.stats(result);
    if (result.days > 1) stats.push(['ימים ברציפות', result.days]);
    $('stats').textContent = '';
    stats.forEach(function (one) {
      var div = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = one[0];
      dd.textContent = String(one[1]);
      div.appendChild(dt);
      div.appendChild(dd);
      $('stats').appendChild(div);
    });
    $('record').hidden = !result.record;
    if (fresh && !calm.matches) {
      var from = performance.now();
      (function up(now) {
        var t = Math.min(1, Math.max(0, (now - from) / 900));
        $('total').textContent = nice(Math.round(result.points * (1 - Math.pow(1 - t, 3))));
        if (t < 1) requestAnimationFrame(up);
        else for (var i = 0; i < 3; i++) K.throwBits('party', K.W * (0.25 + 0.25 * i), K.H * 0.35, 26);
      })(from);
    } else $('total').textContent = nice(result.points);
    $('endTitle').textContent = trial ? 'ניסיון, לא נכנס לטבלה' : fresh ? G.over : 'המשחק שלכם היום';
    $('more').hidden = $('menu').hidden = !trial;
    until();
    if (trial) tryTable(result);
    else post().then(table);
  }
  var ticking = 0;
  function until() {
    clearTimeout(ticking);
    var now = DAYS.now();
    // Midnight passed while the page was open: there is a new game, and it may be another one.
    if (now.day !== K.today) return location.reload();
    var two = function (n) { return (n < 10 ? '0' : '') + n; };
    $('next').textContent = Math.floor(now.left / 3600) + ':' + two(Math.floor(now.left / 60) % 60) + ':' + two(now.left % 60);
    ticking = setTimeout(until, 1000);
  }
  function home() {
    var mine = kept();
    if (K.mode !== 'show' || !K.play) begin('show', 0);
    if (!trial && mine && mine.day === K.today) return show(mine);
    $('day').textContent = trial ? 'ניסיון' : 'יום ' + K.today;
    dared();
    screen('home');
  }
  /** A friend's link says how much they got; only on the same day is it the same game. */
  function dared() {
    var dare = /^#(\d{1,5})-(\d{1,7})$/.exec(location.hash);
    var now = Boolean(dare) && +dare[1] === K.today && !trial;
    if (now) $('dare').textContent = 'חברים שלכם עשו היום ' + nice(+dare[2]) + '. תצליחו יותר?';
    $('dare').hidden = !now;
  }

  // ---- the day's table ----
  function player() {
    var id = read('player');
    if (typeof id === 'string' && /^[0-9a-f]{32}$/.test(id)) return id;
    id = Array.from(crypto.getRandomValues(new Uint8Array(16))).map(function (b) { return (b < 16 ? '0' : '') + b.toString(16); }).join('');
    write('player', id);
    return id;
  }
  function ask(path, body) {
    return fetch(API + path, { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (data) { return { ok: r.ok, data: data }; }); });
  }
  var GUEST = /^נר \d{4}$/; // whoever chose no nickname
  var posting = Promise.resolve();
  /** A finished game goes to the day's table without a name, once (the start screen says so). A name can be added after. */
  function post() {
    var mine = kept();
    if (!mine || mine.day !== K.today || mine.post !== 'wait') return posting;
    posting = ask('functions/v1/game-score', { day: mine.day, device: player(), name: null, log: mine.log }).then(function (r) {
      // Refused is final; only a failed connection is worth another try.
      if (r.data && r.data.status && r.data.status !== 'failed') posted();
    }).catch(function () { /* the next time this page opens */ });
    return posting;
  }
  function posted() {
    var mine = kept();
    if (!mine) return;
    delete mine.post;
    write('game', mine);
  }
  function empty(text) {
    $('empty').textContent = text;
    $('empty').hidden = !text;
  }
  function row(one) {
    var li = document.createElement('li');
    li.className = (one.mine ? 'g-me ' : '') + (one.place < 4 ? 'g-top g-top' + one.place : '');
    [['span', String(one.place), 'g-place'], ['b', one.name, 'g-who'], ['span', G.small(one), 'g-lv'], ['strong', nice(one.points), 'g-pt']].forEach(function (cell) {
      var el = document.createElement(cell[0]);
      el.textContent = cell[1];
      el.className = cell[2];
      li.appendChild(el);
    });
    if (!one.mine && one.name !== '****' && !GUEST.test(one.name)) {
      var flag = document.createElement('button');
      flag.type = 'button';
      flag.setAttribute('aria-label', 'דיווח על הכינוי ' + one.name);
      flag.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 21V4M6 5H18L15 9.500 18 14H6"/></svg>';
      flag.addEventListener('click', function () {
        // The first press asks, the second reports.
        if (!flag.classList.contains('sure')) {
          flag.classList.add('sure');
          flag.textContent = 'לדווח?';
          setTimeout(function () { if (flag.isConnected && flag.classList.contains('sure')) table(); }, 4000);
          return;
        }
        flag.disabled = true;
        ask('rest/v1/rpc/report_game_score', { p_score: one.id, p_device: player() }).then(table, table);
      });
      li.appendChild(flag);
    }
    return li;
  }
  // Of today, or of all time: one line for each player, their best.
  var best = false, asked_ = 0;
  function when(all) {
    best = all;
    $('byDay').setAttribute('aria-pressed', String(!all));
    $('byBest').setAttribute('aria-pressed', String(all));
    $('boardTitle').textContent = all ? 'הטבלה של כל הזמנים' : 'הטבלה של היום';
    $('rows').textContent = '';
    return trial && !all && latest ? tryTable(latest) : table();
  }
  $('byDay').addEventListener('click', function () { when(false); });
  $('byBest').addEventListener('click', function () { when(true); });
  function table() {
    var mine = kept(), all = best, mark = ++asked_;
    var canJoin = !trial && Boolean(mine && mine.day === K.today);
    if (!$('rows').children.length) empty('טוענים את הטבלה…');
    return ask('rest/v1/rpc/' + (all ? 'game_board_best' : 'game_board'), all ? { p_game: id, p_device: read('player') } : { p_game: id, p_day: K.today, p_device: read('player') }).then(function (r) {
      if (mark !== asked_) return; // the other one was asked for since
      if (!r.ok || !r.data) throw new Error('board');
      var board = r.data;
      $('rows').textContent = '';
      board.rows.forEach(function (one) { $('rows').appendChild(row(one)); });
      if (board.mine && board.mine.place > 50) $('rows').appendChild(row(board.mine));
      empty(board.rows.length ? '' : all ? 'עוד אין תוצאות. הטבלה הזאת נפתחה ב-3 בינואר.' : canJoin ? 'עוד אין אף אחד בטבלה. תהיו הראשונים.' : 'עוד אין אף אחד בטבלה של היום.');
      $('mineNote').hidden = !board.mine;
      if (board.mine) $('mineText').textContent = 'מקום ' + board.mine.place + ' מתוך ' + board.players;
      var guest = Boolean(board.mine) && GUEST.test(board.mine.name);
      form(canJoin && (!board.mine || guest), guest);
    }).catch(function () {
      if (mark !== asked_) return;
      $('rows').textContent = '';
      empty('הטבלה לא נטענה. אפשר לנסות שוב עוד רגע.');
      form(false);
      $('mineNote').hidden = true;
    });
  }
  /** After a trial: the table of the game's last day, with this result where it would have been. Nothing is sent. */
  function tryTable(result) {
    if (best) return table();
    var mark = ++asked_;
    var day = K.today;
    while (day > 1 && DAYS.of(day) !== id) day--;
    $('boardTitle').textContent = 'הטבלה של יום ' + day + ', והניסיון שלכם בה';
    form(false);
    $('mineNote').hidden = true;
    var fill = function (rows) {
      if (mark !== asked_) return;
      rows.push({ name: 'אתם, בניסיון', points: result.points, level: result.level, candles: result.candles || 0, mine: true });
      rows.sort(function (a, b) { return b.points - a.points; });
      $('rows').textContent = '';
      rows.slice(0, 50).forEach(function (one, i) { one.place = i + 1; $('rows').appendChild(row(one)); });
      empty('');
    };
    fill([]); // one's own at once, whatever the connection
    return ask('rest/v1/rpc/game_board', { p_game: id, p_day: day, p_device: null }).then(function (r) { fill(r.ok && r.data ? r.data.rows : []); }, function () { fill([]); });
  }
  function form(open, guest) {
    $('nameForm').hidden = !open;
    $('send').textContent = guest ? 'להחליף לכינוי' : 'להיכנס לטבלה';
    if (open && !$('nick').value) $('nick').value = read('nick') || '';
  }
  $('nameForm').addEventListener('submit', function (event) {
    event.preventDefault();
    var name = $('nick').value.replace(/\s+/g, ' ').trim();
    var bad = function (text) { $('nameError').textContent = text; $('nameError').hidden = false; };
    $('nameError').hidden = true;
    if (name.length < 2) return bad('כתבו כינוי, לפחות שתי אותיות.');
    var mine = kept();
    $('send').disabled = true;
    posting.then(function () { return ask('functions/v1/game-score', { day: mine.day, device: player(), name: name, log: mine.log }); }).then(function (r) {
      var status = r.data && r.data.status;
      if (status === 'saved') {
        write('nick', name);
        posted();
        return table();
      }
      if (status === 'name') return bad('הכינוי הזה לא מתאים. אותיות, מספרים ורווחים, עד 16.');
      if (status === 'day') return bad('היום הזה כבר נגמר. מחכה לכם משחק חדש.');
      if (status === 'too_many') return bad('יותר מדי תוצאות מהרשת הזאת היום.');
      bad('השליחה לא הצליחה. נסו שוב.');
    }, function () { bad('אין חיבור לאינטרנט. נסו שוב.'); }).then(function () { $('send').disabled = false; });
  });
  $('takeOff').addEventListener('click', function () { (best ? ask('rest/v1/rpc/remove_game_scores', { p_game: id, p_device: player() }) : ask('rest/v1/rpc/remove_game_score', { p_game: id, p_day: K.today, p_device: player() })).then(table, table); });

  // ---- sharing ----
  /** A dare more than a report (owner, 2026-12-30), by the nickname the table took, if there is one. */
  function message() {
    var r = !trial && kept() || latest;
    var nick = read('nick');
    return G.emoji + ' חושבים שתנצחו ' + (nick ? 'את ' + nick : 'אותי') + '?\n' + G.boast(r) +
      '\nהמשחק של היום בלחגוג, יום ' + r.day + ':\nhttps://lahgog.app/game#' + r.day + '-' + r.points;
  }
  function copied() {
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(message()).then(function () { $('copy').textContent = 'הועתק'; });
  }
  // The phone's own share sheet, with every app in it. Without one, the text is copied.
  $('share').addEventListener('click', function () {
    if (!navigator.share) return copied();
    navigator.share({ text: message() }).catch(function (e) { if (e.name !== 'AbortError') copied(); });
  });
  $('whatsapp').addEventListener('click', function () {
    var url = 'https://wa.me/?text=' + encodeURIComponent(message());
    var desktop = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    var tab = desktop ? window.open(url, '_blank') : null;
    if (tab) tab.opener = null;
    else window.location.href = url;
  });
  $('copy').addEventListener('click', copied);

  // ---- hands ----
  view.addEventListener('pointerdown', function (event) {
    if (K.mode !== 'play' && K.mode !== 'warm') return;
    event.preventDefault();
    var box = view.getBoundingClientRect();
    G.down(event.clientX - box.left, event.clientY - box.top, event);
  });
  document.addEventListener('keydown', function (event) {
    if (event.target.matches && event.target.matches('input')) return;
    if (event.key === 'Escape') return stop();
    if ((K.mode !== 'play' && K.mode !== 'warm') || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    G.key(event);
  });
  function stop() {
    if (K.mode !== 'play') return;
    stopped = performance.now();
    K.play.advance(Math.floor(K.steps(stopped)));
    K.mode = 'paused';
    screen('pause');
    $('resume').focus({ preventScroll: true });
  }
  $('resume').addEventListener('click', function () {
    if (K.mode !== 'paused') return;
    var gone = performance.now() - stopped;
    began += gone;
    if (G.resumed) G.resumed(gone);
    K.mode = 'play';
    screen(null);
    wake();
    go();
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); });
  $('stop').addEventListener('click', stop);
  function sound() {
    $('sound').setAttribute('aria-pressed', String(sounds));
    $('sound').classList.toggle('mute', !sounds);
  }
  $('sound').addEventListener('click', function () {
    sounds = !sounds;
    write('sound', sounds);
    sound();
    wake();
    if (sounds) play.count(true);
  });
  $('start').addEventListener('click', start);
  $('openHow').addEventListener('click', function () { steps_(0, false); });
  $('nextStep').addEventListener('click', function () {
    if (step < lastStep) return steps_(step + 1, thenPlay);
    write(guide, true);
    if (!thenPlay) return home();
    if (played()) countDown();
    else warm();
  });
  $('more').addEventListener('click', function () { playDay = DAYS.after(id, playDay); wake(); countDown(); });
  $('openTable').addEventListener('click', function () { screen('board'); table(); });
  $('back').addEventListener('click', home);
  window.addEventListener('hashchange', dared);

  // ---- the page opens: the day's game is fetched, and only it ----
  function open() {
    G = window.LahgogGames[id](K);
    arena.classList.add('is-' + id);
    $('gameTitle').textContent = G.title;
    $('once').textContent = G.once;
    Array.from(document.querySelectorAll('[data-steps]')).forEach(function (list) { list.hidden = list.dataset.steps !== id; });
    sound();
    new ResizeObserver(measure).observe(arena);
    // Another look arrives after the first drawing.
    new MutationObserver(function () { K.decorate(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-look'] });
    measure();
    home();
    window.LahgogStarted = true;
    $('broken').hidden = true;
  }
  window.LahgogGames = {};
  // Full names, so that the build can give each its version (tools/live.mjs).
  var FILES = { flame: ['flame-rules.27ded99a.js', 'flame-game.8ad79a36.js'], choco: ['choco-rules.cbee8b19.js', 'choco-game.bc218c31.js'], stars: ['stars-map.eb5e69de.js', 'stars-rules.5fda7d83.js', 'stars-game.7311eb65.js'], forest: ['game-sprites.f8bc1144.js', 'forest-map.ed1ffd79.js', 'forest-rules.d20e7934.js', 'forest-game.7a611992.js'] };
  FILES[id].forEach(function (src, n) {
    var el = document.createElement('script');
    el.src = src;
    el.async = false;
    if (n === FILES[id].length - 1) el.onload = open;
    document.body.appendChild(el);
  });
})();

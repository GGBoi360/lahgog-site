/* eslint-disable */ // Written by tools/pages.mjs from content/app/flame-game.js: change it there.
// The flame game on the screen (/game): the party room, the cakes, the flame and its tricks, and the day's result and table.
// The rules are in flame-rules.js; the cakes are pictures made by tools/cakes.mjs, seen from above with no perspective, so
// a place on the cake is always the same place on the screen. One finished game a day; the result and the presses it was made
// of stay in this browser (localStorage), and go to the server only when a name is sent to the day's table.
(function () {
  'use strict';
  var F = window.LahgogFlame;
  var SIGNS = window.LAHGOG_SIGNS;
  var $ = function (id) { return document.getElementById(id); };
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var arena = $('game');
  var view = $('view');
  var pen = view.getContext('2d');
  var FIRST = Date.UTC(2026, 11, 30); // day 1
  var API = 'https://utoqxsnszlltpngnrtrk.supabase.co/';
  var KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InV0b3F4c25zemxsdHBuZ25ydHJrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE0NTcyMzQsImV4cCI6MjEwNzAzMzIzNH0.WUmGt7daEfSfYJrofqFVbpGQH0glI2hovFoyPB2qpic';
  var STAGES = [
    { name: 'עוגת תותים', trick: '' },
    { name: 'עוגת פירות', trick: 'עכשיו היא מתחרטת באוויר' },
    { name: 'עוגת שוקולד', trick: 'עכשיו היא צוללת לקרם' },
    { name: 'עוגת אוכמניות', trick: 'עכשיו יש שתיים. הסגולה מזויפת' },
    { name: 'עוגת מסיבה', trick: 'הכול ביחד, ומהר' },
    { name: 'עוד יותר מהר', trick: 'כמה תחזיקו?' },
  ];

  // ---- the day: Israel's, so that friends anywhere have the same one ----
  function clockInIsrael() {
    var parts = {};
    new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Jerusalem', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' })
      .formatToParts(new Date()).forEach(function (p) { parts[p.type] = +p.value; });
    return { day: Math.round((Date.UTC(parts.year, parts.month - 1, parts.day) - FIRST) / 86400000) + 1, left: 86400 - parts.hour * 3600 - parts.minute * 60 - parts.second };
  }
  var today = clockInIsrael().day;
  function read(name) { try { return JSON.parse(localStorage.getItem('lahgog.' + name) || 'null'); } catch (_e) { return null; } }
  function write(name, value) { try { localStorage.setItem('lahgog.' + name, JSON.stringify(value)); } catch (_e) { /* private mode: it lasts until the page closes */ } }
  /** The last finished game. (Results of the first version had no points, and don't count.) */
  function kept() { var r = read('flame'); return r && typeof r.points === 'number' ? r : null; }
  var nice = function (n) { return String(n).replace(/\B(?=(\d{3})+$)/g, ','); };

  // ---- pictures ----
  function picture(src) {
    var image = new Image();
    image.decoding = 'async';
    image.src = src;
    return image;
  }
  var cakes = [];
  function cakePicture(n) {
    if (!cakes[n]) cakes[n] = picture('play/cake-' + (n + 1) + '.webp');
    return cakes[n];
  }
  /** Past the fifth cake, the last two take turns (both hold twelve candles). */
  var cakeOf = function (level) { return level < 5 ? level : level % 2 ? 3 : 4; };
  var TOPS = [0.475, 0.45, 0.475, 0.49, 0.455]; // how high each cake's top is
  var wax = picture('play/candles.webp');
  function face(hide, recolor) {
    var inner = SIGNS.spark.replace(/^<svg[^>]*>|<\/svg>$/g, '');
    var defs = SIGNS.defs.replace(/^<svg[^>]*>|<\/svg>$/g, '');
    var text = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -52 48 56" width="288" height="336"><style>.hat,.stain,.zzz,' + hide + '{display:none}</style>' + defs + inner + '</svg>';
    (recolor || []).forEach(function (pair) { text = text.split(pair[0]).join(pair[1]); });
    text = text.replace(/var\(--[^)]*\)/g, '#fff');
    return picture('data:image/svg+xml,' + encodeURIComponent(text));
  }
  var VIOLET = [['#FFD34D', '#D8B8FF'], ['#FFB52E', '#A46BF0'], ['#FF8A3C', '#6A35C9'], ['#FFF3D0', '#F1E6FF'], ['#FFDD85', '#CDB0FF'], ['#FF8250', '#8B4FE0']];
  var FACES = { happy: face('.oh,.shut'), joy: face('.oh,.open'), oh: face('.smile,.shut'), sly: face('.oh,.shut', VIOLET) };
  document.documentElement.style.setProperty('--ember', 'url("' + FACES.happy.src + '")');
  document.documentElement.style.setProperty('--ember-sly', 'url("' + FACES.sly.src + '")');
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
  var GLOW = soft(128, [[0, 'rgba(255,214,130,.85)'], [0.35, 'rgba(255,170,70,.36)'], [1, 'rgba(255,140,40,0)']]);
  var DARK = soft(64, [[0, 'rgba(40,8,25,.55)'], [0.6, 'rgba(40,8,25,.22)'], [1, 'rgba(40,8,25,0)']]);
  var UNDER = soft(96, [[0, 'rgba(255,240,190,.95)'], [0.3, 'rgba(255,190,80,.75)'], [1, 'rgba(255,150,40,0)']]);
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

  // ---- where everything is ----
  var A = (42 * Math.PI) / 180;
  var SIN = Math.sin(A), COS = Math.cos(A);
  var W = 0, H = 0, U = 100, cx = 0, cy = 0, dots = 1;
  var room = document.createElement('canvas');
  function measure() {
    W = arena.clientWidth;
    H = arena.clientHeight;
    if (!W || !H) return;
    dots = Math.min(2, window.devicePixelRatio || 1);
    view.width = Math.round(W * dots);
    view.height = Math.round(H * dots);
    var head = W < 700 ? 176 : 150;
    U = Math.min(W / 2.62, (H - head - 26) / 2.42, 290);
    cx = W / 2;
    cy = Math.min(H - 26 - U * 1.02, head + U * 1.42 + Math.max(0, (H - head - 26 - U * 2.42) * 0.42));
    decorate();
    if (!running) draw(0);
  }
  /** A place on the cake (x right, z towards us, y up, in cake radii) on the screen. */
  function spot(x, y, z) { return [cx + x * U, cy + z * U * SIN - (y - 0.2) * U * COS]; }
  var top = function () { return TOPS[cakeOf(stage.level)]; };
  var slot = function (n) { return F.SLOTS[F.LEVELS[Math.min(stage.level, 4)].candles][n]; };
  function foot(n) { var s = slot(n); return spot(s[0], top(), s[1]); }
  function wick(n) { var s = slot(n); return spot(s[0], top() + 0.53, s[1]); }

  /** The room, drawn once: dim, with lights out of focus and a table. */
  function decorate() {
    var css = getComputedStyle(document.documentElement);
    var color = function (name) { return css.getPropertyValue(name).trim(); };
    room.width = view.width;
    room.height = view.height;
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
    p.scale(1, SIN);
    var s = p.createRadialGradient(0, 0, U * 0.9, 0, 0, U * 1.75);
    s.addColorStop(0, 'rgba(12,0,8,.62)');
    s.addColorStop(1, 'rgba(12,0,8,0)');
    p.fillStyle = s;
    p.fillRect(-W, -U * 2, W * 2, U * 4);
    p.restore();
    p.setTransform(1, 0, 0, 1, 0, 0);
  }

  // ---- what flies about: sparks, cream, smoke, confetti ----
  var bits = [];
  function throwBits(kind, x, y, many) {
    if (calm.matches) return;
    var colors = { spark: ['#FFE9A8', '#FFC24A', '#FF9A3D'], cream: ['#FFFFFF', '#FFF1E0', '#FFE3D0'], smoke: ['#D9CCD6'], party: ['#FF6F8C', '#FFC93F', '#52BFE3', '#A98BF2', '#6FCB8A', '#FFFFFF'] }[kind];
    for (var i = 0; i < many && bits.length < 420; i++) {
      var a = Math.random() * Math.PI * 2, far = Math.random();
      var b = { kind: kind, x: x, y: y, age: 0, life: 0.4 + Math.random() * 0.4, size: U * 0.02 * (0.6 + Math.random()), color: colors[Math.floor(Math.random() * colors.length)], turn: Math.random() * 6, spin: (Math.random() - 0.5) * 12 };
      if (kind === 'spark') { b.vx = Math.cos(a) * U * (0.5 + far * 1.4); b.vy = Math.sin(a) * U * (0.5 + far) - U * 0.6; b.g = U * 2.2; }
      if (kind === 'cream') { b.vx = Math.cos(a) * U * (0.3 + far * 0.7); b.vy = -U * (0.5 + far * 1.2); b.g = U * 5; b.size *= 1.7; b.life = 0.55; }
      if (kind === 'smoke') { b.vx = (Math.random() - 0.5) * U * 0.25; b.vy = -U * (0.3 + far * 0.35); b.g = 0; b.size *= 4; b.life = 0.7; }
      if (kind === 'party') { b.vx = Math.cos(a) * U * (0.6 + far * 2.2); b.vy = -U * (1 + far * 2.4); b.g = U * 3.2; b.size *= 1.8; b.life = 1.5 + Math.random() * 0.8; }
      bits.push(b);
    }
  }
  function drawBits(dt) {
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
  }
  var words = [];
  function float(text, x, y, color, size) { words.push({ text: text, x: x, y: y, color: color, size: size, age: 0 }); }
  function drawWords(dt) {
    words = words.filter(function (w) { return (w.age += dt) < 0.95; });
    pen.textAlign = 'center';
    pen.lineJoin = 'round';
    pen.direction = 'rtl';
    words.forEach(function (w) {
      var t = w.age / 0.95;
      var grow = calm.matches ? 1 : t < 0.16 ? 0.5 + (t / 0.16) * 0.7 : 1.2 - Math.min(0.2, (t - 0.16) * 2);
      pen.save();
      pen.globalAlpha = Math.min(1, (1 - t) * 3);
      pen.translate(Math.max(76, Math.min(W - 76, w.x)), Math.max(W < 700 ? 160 : 178, w.y - (calm.matches ? 0 : t * U * 0.24)));
      pen.scale(grow, grow);
      pen.font = '600 ' + w.size + 'px Fredoka, Rubik, sans-serif';
      pen.lineWidth = w.size * 0.24;
      pen.strokeStyle = 'rgba(48,6,30,.85)';
      pen.strokeText(w.text, 0, 0);
      pen.fillStyle = w.color;
      pen.fillText(w.text, 0, 0);
      pen.restore();
    });
  }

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
  var SCALE = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568];
  var play = {
    lit: function (run, perfect) { var n = SCALE[Math.min(SCALE.length - 1, Math.floor(run / 2))]; note(n, 0, 0.16, 'triangle', 0.16); if (perfect) note(n * 1.5, 0.05, 0.2, 'sine', 0.1); },
    miss: function () { note(190, 0, 0.22, 'sawtooth', 0.07, 90); },
    away: function () { note(420, 0, 0.18, 'sine', 0.05, 240); },
    dive: function () { note(300, 0, 0.16, 'sine', 0.09, 120); },
    whole: function () { [523, 659, 784, 1047, 1319].forEach(function (f, i) { note(f, i * 0.075, 0.3, 'triangle', 0.13); }); },
    count: function (last) { note(last ? 988 : 494, 0, last ? 0.35 : 0.14, 'triangle', 0.14); },
    tick: function () { note(880, 0, 0.05, 'square', 0.035); },
    end: function () { [784, 659, 523, 392].forEach(function (f, i) { note(f, i * 0.12, 0.3, 'triangle', 0.12); }); },
  };
  function wake() {
    if (!sounds) return;
    try {
      air = air || new (window.AudioContext || window.webkitAudioContext)();
      if (air.state === 'suspended') air.resume();
    } catch (_e) { air = null; }
  }

  // ---- the scene, one frame ----
  var stage = { level: 0, from: null, since: 0 }; // `from`: the cake that is leaving
  var game = null;
  var mode = 'show'; // show (nobody plays, the flame strolls), warm, count, play, paused, over
  var began = 0, stopped = 0, last = 0, asked = 0, running = false;
  var shake = 0;
  var caught = 0;
  var dim = 0.12;
  var flash = {}; // candles that were just pressed wrong
  var keyed = false;
  var steps = function (now) { return Math.max(0, ((now - began) * F.RATE) / 1000); };
  var ease = function (t) { return t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t); };
  var over = function (t) { t = Math.min(1, Math.max(0, t)); return 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2); };
  var part = function (t, from, to) { return Math.max(0, Math.min(1, (t - from) / (to - from))); };
  function arc(a, b, t, high) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(Math.PI * t) * high]; }
  function pool(image, x, y, size, flat, alpha) {
    pen.globalAlpha = alpha;
    pen.drawImage(image, x - size, y - size * flat, size * 2, size * 2 * flat);
  }

  /** Where the flame is now, and what else its trick shows. */
  function where(t) {
    var hop = game.hop;
    var out = { at: null, size: 1, tilt: 0, face: 'happy', under: null, other: null, still: 0 };
    var high = U * 0.42;
    var a = wick(hop.from), b = wick(hop.to);
    var dir = function (p, q) { return q[0] > p[0] ? 1 : -1; };
    if (t < hop.start) out.at = game.hops === 1 && game.level === stage.level ? arc([cx, -U * 0.4], a, ease(part(t, hop.start - 40, hop.start - 6)), 0) : a;
    else if (t >= hop.land) {
      out.at = b;
      out.still = t - hop.land;
      if (hop.trick === 'double') out.other = { at: wick(hop.other), sly: true, still: out.still };
    } else if (hop.trick === 'feint') {
      var there = wick(hop.other);
      var near = arc(a, there, 0.95, high);
      if (t < hop.turn) { out.at = arc(a, there, part(t, hop.start, hop.turn) * 0.95, high); out.tilt = dir(a, there); }
      else { out.at = arc(near, b, ease(part(t, hop.turn, hop.land)), high * 0.7); out.tilt = dir(near, b) * 1.6; out.face = 'joy'; }
    } else if (hop.trick === 'dive') {
      var s = slot(hop.other);
      var hole = spot(s[0] * 0.8 + 0.1, top(), s[1] * 0.8 + 0.1);
      var up = foot(hop.to);
      if (t < hop.turn) { out.at = arc(a, hole, part(t, hop.start, hop.turn), high); out.size = 1 - 0.3 * part(t, hop.start, hop.turn); out.tilt = dir(a, hole) * 2; }
      else if (t < hop.out) {
        var u = ease(part(t, hop.turn, hop.out));
        out.under = [hole[0] + (up[0] - hole[0]) * u, hole[1] + (up[1] - hole[1]) * u + Math.sin(u * Math.PI * 2) * U * 0.1];
      } else { var v = part(t, hop.out, hop.land); out.at = [up[0], up[1] + (b[1] - up[1]) * v]; out.size = 0.5 + 0.5 * v; out.face = 'oh'; }
    } else {
      out.at = arc(a, b, part(t, hop.start, hop.land), high);
      out.tilt = dir(a, b);
      if (hop.trick === 'double') {
        var c = wick(hop.other);
        out.other = { at: arc(a, c, part(t, hop.start, hop.land), high), sly: false, still: 0, tilt: dir(a, c) };
      }
    }
    if (calm.matches && out.at && t >= hop.start && t < hop.land) {
      // Without the flying: it goes out, and lights up where it lands.
      out.at = null;
      out.other = null;
    }
    return out;
  }
  function flameAt(it, faceOf, now) {
    var beat = calm.matches ? 0 : Math.sin(now / 90) * 0.02;
    var squash = it.still ? Math.max(0, 1 - it.still / 10) : 0;
    var s = U * 0.46 * (it.size || 1) * (1 + 0.32 * caught);
    pen.save();
    pen.translate(it.at[0], it.at[1] + U * 0.015);
    pen.rotate((it.tilt || 0) * 0.2);
    pen.scale(1 + squash * 0.2 - beat, 1 - squash * 0.24 + beat);
    pen.drawImage(faceOf, -s * 0.429, -s * 0.93, s * 0.857, s);
    pen.restore();
  }
  function cakeAt(level, dx, dy) {
    var image = cakePicture(cakeOf(level));
    if (image.complete && image.naturalWidth) pen.drawImage(image, cx - U * 1.4 + dx, cy - U * 1.12 + dy, U * 2.8, U * 2.24);
  }
  function candle(n, y, now, lit, order) {
    var f = foot(n);
    if (!wax.complete || !wax.naturalWidth) return;
    var wrong = flash[n] ? Math.max(0, 1 - (now - flash[n]) / 330) : 0;
    var lean = calm.matches ? 0 : Math.sin(wrong * 18) * wrong * 0.14;
    // Its shadow, away from the lamp.
    if (y > -U * 0.05) {
      pen.save();
      pen.globalAlpha = 0.24;
      pen.strokeStyle = '#35081f';
      pen.lineCap = 'round';
      pen.lineWidth = U * 0.085;
      pen.beginPath();
      pen.moveTo(f[0] + U * 0.03, f[1]);
      pen.lineTo(f[0] + U * 0.25, f[1] - U * 0.1);
      pen.stroke();
      pen.restore();
      pool(DARK, f[0], f[1] + U * 0.01, U * 0.13, 0.6, 0.9);
    }
    pen.globalAlpha = 1;
    pen.save();
    pen.translate(f[0], f[1] + y);
    pen.rotate(lean);
    pen.drawImage(wax, (n % 5) * 150, 0, 150, 300, -U * 0.15, -U * (0.3 + 0.2 * COS), U * 0.3, U * 0.6);
    if (lit) {
      var beat = calm.matches ? 0 : Math.sin(now / 70 + n * 2.1);
      pen.drawImage(LIGHT, -U * 0.062, -U * (0.53 * COS + 0.19) - beat * U * 0.004, U * 0.124, U * (0.19 + beat * 0.008));
    }
    pen.restore();
    if (keyed && order) {
      pen.font = '500 ' + Math.max(13, U * 0.1) + 'px Rubik, sans-serif';
      pen.textAlign = 'center';
      pen.lineWidth = 4;
      pen.strokeStyle = 'rgba(48,6,30,.9)';
      pen.strokeText(order, f[0], f[1] + U * 0.12);
      pen.fillStyle = '#fff';
      pen.fillText(order, f[0], f[1] + U * 0.12);
    }
  }
  var KEYS = '1234567890-=';
  function order() {
    var all = F.SLOTS[F.LEVELS[Math.min(stage.level, 4)].candles].map(function (s, n) { return { n: n, x: s[0], z: s[1] }; });
    all.sort(function (a, b) { return a.x - b.x || a.z - b.z; });
    return all.map(function (one) { return one.n; });
  }

  function draw(dt, exact, now) {
    now = now || performance.now();
    pen.setTransform(dots, 0, 0, dots, 0, 0);
    pen.globalAlpha = 1;
    pen.drawImage(room, 0, 0, W, H);
    if (shake > 0 && !calm.matches) pen.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    shake = Math.max(0, shake - dt * 40);
    caught = Math.max(0, caught - dt * 6);

    var coming = 0, drop = null;
    if (stage.from !== null) {
      // One cake goes, the next one comes, and its candles drop in one by one.
      var t = (now - stage.since) / 1000;
      if (t < 1.15) {
        cakeAt(stage.from, calm.matches ? 0 : -ease(part(t, 0.65, 1.15)) * (W * 0.5 + U * 1.6), 0);
        coming = W * 0.5 + U * 1.6;
        if (calm.matches) return drawBits(dt);
      } else coming = calm.matches ? 0 : (1 - over(part(t, 1.05, 1.6))) * (W * 0.5 + U * 1.6);
      drop = t;
      if (t > 2.5) { stage.from = null; drop = null; }
    }
    if (!(stage.from !== null && drop < 1.15)) cakeAt(stage.level, coming, 0);

    var lit = game ? game.lit : [];
    var many = F.LEVELS[Math.min(stage.level, 4)].candles;
    var burning = lit.filter(Boolean).length;
    // The more candles burn, the lighter the room.
    var want = mode === 'show' || mode === 'over' ? 0.12 : 0.36 * (1 - burning / many);
    dim += (want - dim) * Math.min(1, dt * 5);
    pen.globalAlpha = dim;
    pen.fillStyle = '#1c0414';
    pen.fillRect(-20, -20, W + 40, H + 40);
    pen.globalAlpha = 1;
    if (stage.from !== null && drop < 1.15) return drawBits(dt);

    var it = game && exact !== undefined && !(game.rest > 12) ? where(exact) : null;
    pen.globalCompositeOperation = 'lighter';
    var flick = calm.matches ? 1 : 0.92 + Math.sin(now / 60) * 0.05 + Math.sin(now / 37) * 0.03;
    lit.forEach(function (on, n) { if (on) { var f = foot(n); pool(GLOW, f[0], f[1], U * 0.46, 0.7, 0.42 * flick); } });
    if (it && it.at) pool(GLOW, it.at[0], it.at[1] + U * 0.34, U * 0.72, 0.66, 0.6 * flick);
    pen.globalCompositeOperation = 'source-over';
    if (it && it.under) {
      pool(UNDER, it.under[0], it.under[1], U * 0.24, 0.62, 0.95 * flick);
      pool(UNDER, it.under[0], it.under[1], U * 0.1, 0.62, 1);
    }
    pen.globalAlpha = 1;
    var names = keyed ? order() : null;
    var line = [];
    for (var n = 0; n < many; n++) line.push(n);
    line.sort(function (a, b) { return slot(a)[1] - slot(b)[1]; });
    line.forEach(function (n, i) {
      var y = 0;
      if (drop !== null) {
        var d = part(drop, 1.5 + i * 0.05, 1.78 + i * 0.05);
        if (!d) return;
        y = calm.matches ? 0 : -(1 - d * d) * U * 1.6;
      }
      candle(n, y, now, lit[n], names ? KEYS[names.indexOf(n)] : '');
    });
    if (it) {
      if (it.other) flameAt(it.other, it.other.sly ? FACES.sly : FACES.happy, now);
      if (it.at) flameAt(it, caught > 0.3 ? FACES.oh : FACES[it.face], now);
    }
    drawBits(dt);
    drawWords(dt);
  }

  // ---- the loop ----
  function frame(now) {
    asked = 0;
    var dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    if (mode === 'paused') { running = false; return; }
    var exact;
    if (game) {
      exact = steps(now);
      var hop = game.hop;
      var what = game.advance(Math.floor(exact));
      if (what) tell(what, hop);
      if (mode === 'show') stroll();
      watch(exact);
      if (game.over) {
        if (mode === 'play') finish();
        else if (mode !== 'over') begin(mode, 0);
      }
    }
    draw(dt, exact, now);
    if (mode === 'play') hud();
    asked = requestAnimationFrame(frame);
  }
  function go() {
    if (asked) return;
    running = true;
    last = 0;
    asked = requestAnimationFrame(frame);
  }
  function begin(next, day) {
    mode = next;
    game = F.create(day, next !== 'play');
    stage = { level: 0, from: null, since: 0 };
    began = performance.now();
    shownHop = null;
    flash = {};
    go();
  }
  /** Nobody plays: the flame lights the candles by itself, behind the title. */
  function stroll() {
    var hop = game.hop;
    if (!game.rest && game.tick > hop.land + 26) {
      var r = game.press(hop.to);
      if (r && r.whole) game.lit = game.lit.map(function () { return false; });
      caught = 0.3;
    }
    game.left = F.LENGTH;
  }
  var shownHop = null, splashed = 0;
  /** What the flame does on its way that makes a sound or a splash. */
  function watch(exact) {
    var hop = game.hop;
    if (hop !== shownHop) { shownHop = hop; splashed = 0; }
    if (hop.trick !== 'dive' || mode === 'show') return;
    if (splashed === 0 && exact >= hop.turn) {
      splashed = 1;
      var s = slot(hop.other), p = spot(s[0] * 0.8 + 0.1, top(), s[1] * 0.8 + 0.1);
      throwBits('cream', p[0], p[1], 16);
      play.dive();
    } else if (splashed === 1 && exact >= hop.out) {
      splashed = 2;
      var f = foot(hop.to);
      throwBits('cream', f[0], f[1], 12);
    }
  }
  function tell(what, hop) {
    if (mode !== 'play') return;
    if (what === 'away') {
      var p = wick(hop.to);
      float('ברחה!', p[0], p[1] - U * 0.2, '#E9DCE6', Math.max(20, U * 0.17));
      play.away();
    }
  }
  function press(n) {
    if (mode !== 'play' && mode !== 'warm') return;
    var now = performance.now();
    var hop = game.hop;
    var what = game.advance(Math.floor(steps(now)));
    if (what) tell(what, hop);
    var where_ = wick(n);
    var got = game.press(n);
    if (!got) return;
    var big = Math.max(21, Math.min(34, U * 0.17));
    if (got.what === 'early') return float('מוקדם!', where_[0], where_[1] - U * 0.12, '#CFE6FF', big);
    if (got.what === 'miss') {
      flash[n] = now;
      shake = 9;
      throwBits('smoke', where_[0], where_[1], 6);
      play.miss();
      if (navigator.vibrate) navigator.vibrate(40);
      float(mode === 'warm' ? 'לא כאן' : got.fooled ? 'זאת המזויפת! 2-' : '1- שנייה', where_[0], where_[1] - U * 0.12, '#FF9DB0', big);
      if (mode === 'play') again($('time'), 'hurt');
      return;
    }
    caught = 1;
    var how = { perfect: ['מושלם!', '#FFE27A'], great: ['יפה!', '#FFFFFF'], good: ['טוב', '#F1DDE8'] }[got.how];
    throwBits('spark', where_[0], where_[1], got.how === 'perfect' ? 22 : 12);
    play.lit(game.run, got.how === 'perfect');
    if (navigator.vibrate) navigator.vibrate(12);
    if (mode === 'warm') {
      float(how[0], where_[0], where_[1] - U * 0.34, how[1], big);
      if (game.candles >= 3) return countDown();
      return shout(game.candles === 1 ? 'ככה בדיוק. עוד שניים' : 'ועוד אחד', '', true);
    }
    float(how[0] + ' ' + nice(got.worth), where_[0], where_[1] - U * 0.34, how[1], got.how === 'perfect' ? big * 1.16 : big);
    if (game.run === 4 || game.run === 9 || game.run === 16) shout('רצף! כפול ' + got.times, '', false, 900, true);
    if (got.whole) whole(got);
    hud();
  }
  function whole(got) {
    play.whole();
    shake = 7;
    F.SLOTS[F.LEVELS[Math.min(stage.level, 4)].candles].forEach(function (s, n) { var p = wick(n); throwBits('party', p[0], p[1], 9); });
    var from = stage.level;
    stage = { level: game.level, from: from, since: performance.now() };
    if (stage.level < 4) cakePicture(stage.level + 1);
    var next = STAGES[Math.min(stage.level, STAGES.length - 1)];
    shout('עוגה שלמה!', got.gift === 1 ? 'עוד שנייה לשעון' : 'עוד ' + got.gift + ' שניות לשעון', false, 1000);
    var mine = game;
    setTimeout(function () { if (game === mine && mode === 'play') shout('שלב ' + (stage.level + 1) + ': ' + next.name, next.trick, false, 1700); }, 1050);
  }

  // ---- the words and numbers over it ----
  var shown = {};
  function put(id, text) {
    if (shown[id] === text) return false;
    shown[id] = text;
    $(id).textContent = text;
    return true;
  }
  function again(el, name) {
    el.classList.remove(name);
    void el.offsetWidth;
    el.classList.add(name);
  }
  function hud() {
    if (put('points', nice(game.points))) again($('points'), 'up');
    var seconds = Math.ceil(game.left / F.RATE);
    if (put('clock', String(seconds)) && mode === 'play' && seconds <= 5 && seconds > 0 && !game.rest) play.tick();
    $('ring').style.strokeDashoffset = String(100 - Math.min(100, (game.left / F.LENGTH) * 100));
    arena.classList.toggle('late', mode === 'play' && game.left < 6 * F.RATE);
    put('stageName', 'שלב ' + (stage.level + 1));
    var burning = game.lit.filter(Boolean).length;
    put('left', burning + ' מתוך ' + game.lit.length);
    var t = F.times(game.run);
    if (put('times', 'x' + t)) again($('times'), 'up');
    $('times').hidden = t < 2;
  }
  var hush;
  function shout(text, more, stay, long, low) {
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
    again(el, 'in');
    if (!stay) hush = setTimeout(function () { el.textContent = ''; }, long || 1300);
  }
  var SCREENS = ['home', 'how', 'pause', 'end', 'board'];
  function screen(id) {
    SCREENS.forEach(function (name) { $(name).hidden = name !== id; });
    arena.classList.toggle('playing', !id);
    arena.classList.toggle('veiled', id === 'end' || id === 'board' || id === 'how' || id === 'pause');
    $('hud').hidden = Boolean(id) && id !== 'pause';
    $('stop').hidden = Boolean(id);
    $('sound').hidden = id === 'end' || id === 'board';
    if (id === 'end') $('endTable').appendChild($('ranks'));
    if (id === 'board') $('tableHome').appendChild($('ranks'));
  }

  // ---- from the first press to the end ----
  function start() {
    wake();
    if (!read('knows')) return steps_(0, true);
    if (kept()) countDown();
    else warm();
  }
  var step = 0, thenPlay = false;
  function steps_(n, play_) {
    step = n;
    thenPlay = play_;
    screen('how');
    Array.from($('steps').children).forEach(function (li, i) { li.hidden = i !== n; });
    Array.from($('pages').children).forEach(function (dot, i) { dot.classList.toggle('now', i === n); });
    $('nextStep').textContent = n < 2 ? 'הלאה' : play_ ? 'הבנתי, לשחק' : 'הבנתי';
    $('nextStep').focus({ preventScroll: true });
  }
  function warm() {
    screen(null);
    begin('warm', 0);
    hud();
    shout('חימום, בלי שעון', 'לוחצים על הנר שהלהבה עומדת עליו', true);
  }
  function countDown() {
    screen(null);
    mode = 'count';
    game = null;
    stage = { level: 0, from: null, since: 0 };
    shown = {};
    put('points', '0');
    put('clock', '30');
    put('stageName', 'שלב 1');
    put('left', '0 מתוך 7');
    $('times').hidden = true;
    $('ring').style.strokeDashoffset = '0';
    cakePicture(1);
    go();
    var n = 3;
    (function tick() {
      if (mode !== 'count') return;
      if (n) {
        shout(String(n--), '', true);
        play.count(false);
        setTimeout(tick, 620);
        return;
      }
      play.count(true);
      today = clockInIsrael().day;
      begin('play', today);
      shout('קדימה!', '', false, 700);
    })();
  }
  function finish() {
    mode = 'over';
    play.end();
    var before = kept();
    var result = {
      day: today, points: game.points, candles: game.candles, level: game.level + 1, best: game.best, perfect: game.perfect, log: game.log,
      days: before && before.day === today - 1 ? before.days + 1 : 1,
      top: Math.max(game.points, before ? before.top : 0),
      record: Boolean(before && game.points > before.top), post: 'wait',
    };
    write('flame', result);
    hud();
    arena.classList.remove('late');
    shout('הזמן נגמר!', '', false, 1100);
    setTimeout(function () { begin('show', 0); show(result, true); }, 1200);
  }
  var last_ = null;
  function show(result, fresh) {
    last_ = result;
    screen('end');
    var stats = [['נרות', result.candles], ['שלב', result.level], ['רצף', result.best], ['מושלם', result.perfect]];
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
        else for (var i = 0; i < 3; i++) throwBits('party', W * (0.25 + 0.25 * i), H * 0.35, 26);
      })(from);
    } else $('total').textContent = nice(result.points);
    $('endTitle').textContent = fresh ? 'הזמן נגמר!' : 'המשחק שלכם היום';
    until();
    post().then(table);
  }
  var ticking = 0;
  function until() {
    clearTimeout(ticking);
    var now = clockInIsrael();
    if (now.day !== today) {
      // Midnight passed while the page was open: there is a new game.
      today = now.day;
      return home();
    }
    var two = function (n) { return (n < 10 ? '0' : '') + n; };
    $('next').textContent = Math.floor(now.left / 3600) + ':' + two(Math.floor(now.left / 60) % 60) + ':' + two(now.left % 60);
    ticking = setTimeout(until, 1000);
  }
  function home() {
    var mine = kept();
    if (mode !== 'show' || !game) begin('show', 0);
    if (mine && mine.day === today) return show(mine);
    $('day').textContent = 'יום ' + today;
    dared();
    screen('home');
  }
  /** A friend's link says how much they got; only on the same day is it the same game. */
  function dared() {
    var dare = /^#(\d{1,5})-(\d{1,7})$/.exec(location.hash);
    var now = Boolean(dare) && +dare[1] === today;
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
    if (!mine || mine.day !== today || mine.post !== 'wait') return posting;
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
    write('flame', mine);
  }
  function empty(text) {
    $('empty').textContent = text;
    $('empty').hidden = !text;
  }
  function row(one) {
    var li = document.createElement('li');
    li.className = (one.mine ? 'g-me ' : '') + (one.place < 4 ? 'g-top g-top' + one.place : '');
    [['span', String(one.place), 'g-place'], ['b', one.name, 'g-who'], ['span', 'שלב ' + one.level, 'g-lv'], ['strong', nice(one.points), 'g-pt']].forEach(function (cell) {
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
  function table() {
    var mine = kept();
    var canJoin = Boolean(mine && mine.day === today);
    if (!$('rows').children.length) empty('טוענים את הטבלה…');
    return ask('rest/v1/rpc/game_board', { p_game: 'flame', p_day: today, p_device: read('player') }).then(function (r) {
      if (!r.ok || !r.data) throw new Error('board');
      var board = r.data;
      $('rows').textContent = '';
      board.rows.forEach(function (one) { $('rows').appendChild(row(one)); });
      if (board.mine && board.mine.place > 50) $('rows').appendChild(row(board.mine));
      empty(board.rows.length ? '' : canJoin ? 'עוד אין אף אחד בטבלה. תהיו הראשונים.' : 'עוד אין אף אחד בטבלה של היום.');
      $('mineNote').hidden = !board.mine;
      if (board.mine) $('mineText').textContent = 'מקום ' + board.mine.place + ' מתוך ' + board.players;
      var guest = Boolean(board.mine) && GUEST.test(board.mine.name);
      form(canJoin && (!board.mine || guest), guest);
    }).catch(function () {
      $('rows').textContent = '';
      empty('הטבלה לא נטענה. אפשר לנסות שוב עוד רגע.');
      form(false);
      $('mineNote').hidden = true;
    });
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
  $('takeOff').addEventListener('click', function () { ask('rest/v1/rpc/remove_game_score', { p_game: 'flame', p_day: today, p_device: player() }).then(table, table); });

  // ---- sharing ----
  /** A dare more than a report (owner, 2026-12-30), by the nickname the table took, if there is one. */
  function message() {
    var r = kept() || last_;
    var nick = read('nick');
    return '🔥 חושבים שתנצחו ' + (nick ? 'את "' + nick + '"' : 'אותי') + '?\n' +
      nice(r.points) + ' נקודות, שלב ' + r.level + ' ב"תופסים את הלהבה"\n' +
      'המשחק של היום בלחגוג (יום ' + r.day + '):\nhttps://lahgog.app/game#' + r.day + '-' + r.points;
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
  /** The candle a press means: the nearest one, from its foot to the flame on it. */
  function nearest(x, y) {
    var many = F.LEVELS[Math.min(stage.level, 4)].candles;
    var best = null, far = Math.max(30, U * 0.27);
    for (var n = 0; n < many; n++) {
      var a = foot(n), b = wick(n);
      var up = Math.max(b[1] - U * 0.3, Math.min(a[1] + U * 0.05, y));
      // Nearer to its head is nearer: that is where one looks.
      var d = Math.hypot(x - a[0], y - up) + Math.abs(y - (b[1] - U * 0.1)) * 0.22;
      if (d < far) { far = d; best = n; }
    }
    return best;
  }
  /** Pressing the flame, or the candle under it, means that candle, whatever stands behind it or before it. The false one too. */
  function onFlame(x, y) {
    if (game.rest) return null;
    var t = steps(performance.now());
    if (t < game.hop.land - 6) return null;
    var it = where(t);
    var far = function (one) {
      if (!one || !one.at) return Infinity;
      // From the middle of the flame down to the candle's foot.
      return Math.hypot(x - one.at[0], y - Math.max(one.at[1] - U * 0.17, Math.min(one.at[1] + U * 0.36, y)));
    };
    var a = far(it), b = far(it.other);
    if (Math.min(a, b) > U * 0.19) return null;
    return a <= b ? game.hop.to : game.hop.other;
  }
  view.addEventListener('pointerdown', function (event) {
    if (mode !== 'play' && mode !== 'warm') return;
    event.preventDefault();
    var box = view.getBoundingClientRect();
    var x = event.clientX - box.left, y = event.clientY - box.top;
    var n = onFlame(x, y);
    if (n === null) n = nearest(x, y);
    if (n !== null) press(n);
  });
  document.addEventListener('keydown', function (event) {
    if (event.target.matches && event.target.matches('input')) return;
    if (event.key === 'Escape') return stop();
    if ((mode !== 'play' && mode !== 'warm') || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    var n = KEYS.indexOf(event.key);
    if (n < 0) return;
    keyed = true;
    var names = order();
    if (n < names.length) press(names[n]);
  });
  function stop() {
    if (mode !== 'play') return;
    stopped = performance.now();
    game.advance(Math.floor(steps(stopped)));
    mode = 'paused';
    screen('pause');
    $('resume').focus({ preventScroll: true });
  }
  $('resume').addEventListener('click', function () {
    if (mode !== 'paused') return;
    var gone = performance.now() - stopped;
    began += gone;
    stage.since += gone;
    mode = 'play';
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
    if (sounds) play.lit(4, true);
  });
  $('start').addEventListener('click', start);
  $('openHow').addEventListener('click', function () { steps_(0, false); });
  $('nextStep').addEventListener('click', function () {
    if (step < 2) return steps_(step + 1, thenPlay);
    write('knows', true);
    if (!thenPlay) return home();
    if (kept()) countDown();
    else warm();
  });
  $('openTable').addEventListener('click', function () { screen('board'); table(); });
  $('back').addEventListener('click', home);
  window.addEventListener('hashchange', dared);

  // ---- the page opens ----
  sound();
  new ResizeObserver(measure).observe(arena);
  // Another look, or the font, arrives after the first drawing.
  new MutationObserver(function () { decorate(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-look'] });
  cakePicture(0).onload = wax.onload = function () { if (!running) draw(0); };
  measure();
  home();
})();

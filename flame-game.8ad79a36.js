/* eslint-disable */ // Written by tools/pages.mjs from content/app/flame-game.js: change it there.
// The daily flame game (R120): the cakes, the flame and its tricks. The rules are in flame-rules.js, everything around the
// game in game-shell.js; the cakes are pictures made by tools/cakes.mjs, seen from above with no perspective, so a place
// on the cake is always the same place on the screen.
window.LahgogGames.flame = function (K) {
  'use strict';
  var F = window.LahgogFlame;
  var $ = K.$, pen = K.pen, calm = K.calm, nice = K.nice, FACES = K.FACES, GLOW = K.GLOW, LIGHT = K.LIGHT, pool = K.pool, soft = K.soft;
  var throwBits = K.throwBits, drawBits = K.drawBits, drawWords = K.drawWords, float = K.float, note = K.note, put = K.put, again = K.again, shout = K.shout;
  var W = 0, H = 0, U = 100, cx = 0, cy = 0;
  var SIN = K.SIN, COS = K.COS;
  var STAGES = [
    { name: 'עוגת תותים', trick: '' },
    { name: 'עוגת פירות', trick: 'עכשיו היא מתחרטת באוויר' },
    { name: 'עוגת שוקולד', trick: 'עכשיו היא צוללת לקרם' },
    { name: 'עוגת אוכמניות', trick: 'עכשיו יש שתיים. הסגולה מזויפת' },
    { name: 'עוגת מסיבה', trick: 'הכול ביחד, ומהר' },
    { name: 'עוד יותר מהר', trick: 'כמה תחזיקו?' },
  ];

  // From the back to the front. The flame, the small lights and all that flies are on the scene's own canvas, over them.
  var L = {};
  ['cake', 'next', 'dim', 'glow', 'candles'].forEach(function (name) { L[name] = K.layer(); });
  L.other = K.layer(true);
  L.flame = K.layer(true);
  function paint(layer, key, x, y, draw) {
    layer.paint(key, x, y, function (p) {
      pen = p;
      draw();
      pen = K.pen;
    });
  }

  var cakes = [];
  function cakePicture(n) {
    if (!cakes[n]) cakes[n] = K.picture('play/cake-' + (n + 1) + '.webp');
    return cakes[n];
  }
  /** Past the fifth cake, the last two take turns (both hold twelve candles). */
  var cakeOf = function (level) { return level < 5 ? level : level % 2 ? 3 : 4; };
  var TOPS = [0.475, 0.45, 0.475, 0.49, 0.455]; // how high each cake's top is
  var wax = K.picture('play/candles.webp');
  var DARK = soft(64, [[0, 'rgba(40,8,25,.55)'], [0.6, 'rgba(40,8,25,.22)'], [1, 'rgba(40,8,25,0)']]);
  var UNDER = soft(96, [[0, 'rgba(255,240,190,.95)'], [0.3, 'rgba(255,190,80,.75)'], [1, 'rgba(255,150,40,0)']]);
  var SCALE = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568];
  var play = {
    lit: function (run, perfect) { var n = SCALE[Math.min(SCALE.length - 1, Math.floor(run / 2))]; note(n, 0, 0.16, 'triangle', 0.16); if (perfect) note(n * 1.5, 0.05, 0.2, 'sine', 0.1); },
    miss: function () { note(190, 0, 0.22, 'sawtooth', 0.07, 90); },
    away: function () { note(420, 0, 0.18, 'sine', 0.05, 240); },
    dive: function () { note(300, 0, 0.16, 'sine', 0.09, 120); },
    whole: function () { [523, 659, 784, 1047, 1319].forEach(function (f, i) { note(f, i * 0.075, 0.3, 'triangle', 0.13); }); },
    tick: function () { note(880, 0, 0.05, 'square', 0.035); },
  };

  // ---- where everything is ----
  function layout() {
    W = K.W;
    H = K.H;
    var head = W < 700 ? 176 : 150;
    U = K.U = Math.min(W / 2.62, (H - head - 26) / 2.42, 290);
    cx = K.cx = W / 2;
    cy = K.cy = Math.min(H - 26 - U * 1.02, head + U * 1.42 + Math.max(0, (H - head - 26 - U * 2.42) * 0.42));
  }
  /** A place on the cake (x right, z towards us, y up, in cake radii) on the screen. */
  function spot(x, y, z) { return [cx + x * U, cy + z * U * SIN - (y - 0.2) * U * COS]; }
  var top = function () { return TOPS[cakeOf(stage.level)]; };
  var slot = function (n) { return F.SLOTS[F.LEVELS[Math.min(stage.level, 4)].candles][n]; };
  function foot(n) { var s = slot(n); return spot(s[0], top(), s[1]); }
  function wick(n) { var s = slot(n); return spot(s[0], top() + 0.53, s[1]); }


  // ---- the scene, one frame ----
  var stage = { level: 0, from: null, since: 0 }; // `from`: the cake that is leaving
  var game = null;
  var caught = 0;
  var dim = 0.12;
  var flash = {}; // candles that were just pressed wrong
  var keyed = false;
  var ease = function (t) { return t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t); };
  var over = function (t) { t = Math.min(1, Math.max(0, t)); return 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2); };
  var part = function (t, from, to) { return Math.max(0, Math.min(1, (t - from) / (to - from))); };
  function arc(a, b, t, high) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(Math.PI * t) * high]; }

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
  function flameAt(layer, it, faceOf, now) {
    var beat = calm.matches ? 0 : Math.sin(now / 90) * 0.02;
    var squash = it.still ? Math.max(0, 1 - it.still / 10) : 0;
    var size = U * 0.46, big = (it.size || 1) * (1 + 0.32 * caught) * (1 - squash * 0.12 + beat);
    layer.size(size * 0.9, size * 1.04);
    paint(layer, faceOf.src.length + '|' + K.there(faceOf), 0, -size * 0.43, function () { if (K.there(faceOf)) K.whole(faceOf, -size * 0.429, -size * 0.93, size * 0.857, size); });
    var tilt = (it.tilt || 0) * 0.2, up = size * 0.43 * big;
    // It turns about its foot.
    layer.move(it.at[0] + Math.sin(tilt) * up, it.at[1] + U * 0.015 - Math.cos(tilt) * up, tilt, big);
    flameAt.used.push(layer);
  }
  flameAt.used = [];
  /** A cake, on one of the two layers that hold them: while one goes, the next one waits. */
  function cakeAt(level, dx) {
    var n = cakeOf(level), image = cakePicture(n), layer = level % 2 ? L.next : L.cake, y = cy;
    layer.size(U * 2.8, U * 2.24);
    paint(layer, 'cake ' + n + K.there(image), cx, y, function () { if (K.there(image)) K.whole(image, cx - U * 1.4, y - U * 1.12, U * 2.8, U * 2.24); });
    layer.move(cx + dx, y);
    cakeAt.used[level % 2] = true;
  }
  cakeAt.used = [];
  /** The light of a candle that burns, on the scene: it is never still. */
  function light(n, now) {
    var f = foot(n), beat = calm.matches ? 0 : Math.sin(now / 70 + n * 2.1);
    K.whole(LIGHT, f[0] - U * 0.062, f[1] - U * (0.53 * COS + 0.19) - beat * U * 0.004, U * 0.124, U * (0.19 + beat * 0.008));
  }
  function candle(n, y, now, order) {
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
    K.draw(wax, (n % 5) * 150, 0, 150, 300, -U * 0.15, -U * (0.3 + 0.2 * COS), U * 0.3, U * 0.6);
    pen.restore();
    if (keyed && order) {
      K.text(order, f[0], f[1] + U * 0.12, Math.max(13, U * 0.1), '#fff', 'rgba(48,6,30,.9)', 4);
    }
  }
  var KEYS = '1234567890-=';
  function order() {
    var all = F.SLOTS[F.LEVELS[Math.min(stage.level, 4)].candles].map(function (s, n) { return { n: n, x: s[0], z: s[1] }; });
    all.sort(function (a, b) { return a.x - b.x || a.z - b.z; });
    return all.map(function (one) { return one.n; });
  }

  function draw(dt, exact, now) {
    K.canvas(dt);
    cakeAt.used = [];
    var empty = function () { L.glow.move(null); L.candles.move(null); L.flame.move(null); L.other.move(null); drawWords(dt); };
    flameAt.used = [];
    caught = Math.max(0, caught - dt * 6);

    var coming = 0, drop = null;
    if (stage.from !== null) {
      // One cake goes, the next one comes, and its candles drop in one by one.
      var t = (now - stage.since) / 1000;
      if (t < 1.15) {
        cakeAt(stage.from, calm.matches ? 0 : -ease(part(t, 0.65, 1.15)) * (W * 0.5 + U * 1.6));
        coming = W * 0.5 + U * 1.6;
        if (calm.matches) { empty(); return drawBits(dt); }
      } else coming = calm.matches ? 0 : (1 - over(part(t, 1.05, 1.6))) * (W * 0.5 + U * 1.6);
      drop = t;
      if (t > 2.5) { stage.from = null; drop = null; }
    }
    if (!(stage.from !== null && drop < 1.15)) cakeAt(stage.level, coming);
    if (!cakeAt.used[0]) L.cake.move(null);
    if (!cakeAt.used[1]) L.next.move(null);

    var lit = game ? game.lit : [];
    var many = F.LEVELS[Math.min(stage.level, 4)].candles;
    var burning = lit.filter(Boolean).length;
    // The more candles burn, the lighter the room.
    var want = K.mode === 'show' || K.mode === 'over' ? 0.12 : 0.36 * (1 - burning / many);
    dim += (want - dim) * Math.min(1, dt * 5);
    L.dim.size(W + 40, H + 40, 0.02);
    paint(L.dim, 'dim', W / 2, H / 2, function () { pen.fillStyle = '#1c0414'; pen.fillRect(-60, -60, W + 120, H + 120); });
    L.dim.move(W / 2, H / 2, 0, 1, dim);
    if (stage.from !== null && drop < 1.15) { empty(); return drawBits(dt); }

    var it = game && exact !== undefined && !(game.rest > 12) ? where(exact) : null;
    var flick = calm.matches ? 1 : 0.92 + Math.sin(now / 60) * 0.05 + Math.sin(now / 37) * 0.03;
    // What the burning candles light up; it flickers as a whole.
    L.glow.size(U * 3.2, U * 2.6, K.dots / 2);
    paint(L.glow, stage.level + lit.join(), cx, cy, function () { lit.forEach(function (on, n) { if (on) { var f = foot(n); pool(GLOW, f[0], f[1], U * 0.46, 0.7, 0.55); } }); });
    if (burning) L.glow.move(cx, cy, 0, 1, flick);
    else L.glow.move(null);
    pen.globalCompositeOperation = 'lighter';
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
    // The candles are painted again only when something happens to one of them.
    var busy = drop !== null || line.some(function (n) { return flash[n] && now - flash[n] < 340; });
    L.candles.size(U * 3, U * 4);
    paint(L.candles, busy ? now : [stage.level, keyed, K.there(wax)].join(), cx, cy - U * 0.6, function () { line.forEach(function (n, i) {
      var y = 0;
      if (drop !== null) {
        var d = part(drop, 1.5 + i * 0.05, 1.78 + i * 0.05);
        if (!d) return;
        y = calm.matches ? 0 : -(1 - d * d) * U * 1.6;
      }
      candle(n, y, now, names ? KEYS[names.indexOf(n)] : '');
    }); });
    L.candles.move(cx, cy - U * 0.6);
    line.forEach(function (n) { if (lit[n]) light(n, now); });
    if (it) {
      if (it.other) flameAt(L.other, it.other, it.other.sly ? FACES.sly : FACES.happy, now);
      if (it.at) flameAt(L.flame, it, caught > 0.3 ? FACES.oh : FACES[it.face], now);
    }
    if (flameAt.used.indexOf(L.flame) < 0) L.flame.move(null);
    if (flameAt.used.indexOf(L.other) < 0) L.other.move(null);
    drawBits(dt);
    drawWords(dt);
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
    if (hop.trick !== 'dive' || K.mode === 'show') return;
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
    if (K.mode !== 'play') return;
    if (what === 'away') {
      var p = wick(hop.to);
      float('ברחה!', p[0], p[1] - U * 0.2, '#E9DCE6', Math.max(20, U * 0.17));
      play.away();
    }
  }
  function press(n) {
    if (K.mode !== 'play' && K.mode !== 'warm') return;
    var now = performance.now();
    var hop = game.hop;
    var what = game.advance(Math.floor(K.steps(now)));
    if (what) tell(what, hop);
    var where_ = wick(n);
    var got = game.press(n);
    if (!got) return;
    var big = Math.max(21, Math.min(34, U * 0.17));
    if (got.what === 'early') return float('מוקדם!', where_[0], where_[1] - U * 0.12, '#CFE6FF', big);
    if (got.what === 'miss') {
      flash[n] = now;
      K.shake = 9;
      throwBits('smoke', where_[0], where_[1], 6);
      play.miss();
      if (navigator.vibrate) navigator.vibrate(40);
      float(K.mode === 'warm' ? 'לא כאן' : got.fooled ? 'זאת המזויפת! 2-' : '1- שנייה', where_[0], where_[1] - U * 0.12, '#FF9DB0', big);
      if (K.mode === 'play') again($('time'), 'hurt');
      return;
    }
    caught = 1;
    var how = { perfect: ['מושלם!', '#FFE27A'], great: ['יפה!', '#FFFFFF'], good: ['טוב', '#F1DDE8'] }[got.how];
    throwBits('spark', where_[0], where_[1], got.how === 'perfect' ? 22 : 12);
    play.lit(game.run, got.how === 'perfect');
    if (navigator.vibrate) navigator.vibrate(12);
    if (K.mode === 'warm') {
      float(how[0], where_[0], where_[1] - U * 0.34, how[1], big);
      if (game.candles >= 3) return K.countDown();
      return shout(game.candles === 1 ? 'ככה בדיוק. עוד שניים' : 'ועוד אחד', '', true);
    }
    float(how[0] + ' ' + nice(got.worth), where_[0], where_[1] - U * 0.34, how[1], got.how === 'perfect' ? big * 1.16 : big);
    if (game.run === 4 || game.run === 9 || game.run === 16) shout('רצף! כפול ' + got.times, '', false, 900, true);
    if (got.whole) whole(got);
    hud();
  }
  function whole(got) {
    play.whole();
    K.shake = 7;
    F.SLOTS[F.LEVELS[Math.min(stage.level, 4)].candles].forEach(function (s, n) { var p = wick(n); throwBits('party', p[0], p[1], 9); });
    var from = stage.level;
    stage = { level: game.level, from: from, since: performance.now() };
    if (stage.level < 4) cakePicture(stage.level + 1);
    setTimeout(K.settle, 700); // one cake has gone, the next isn't here yet
    var next = STAGES[Math.min(stage.level, STAGES.length - 1)];
    shout('עוגה שלמה!', got.gift === 1 ? 'עוד שנייה לשעון' : 'עוד ' + got.gift + ' שניות לשעון', false, 1000);
    var mine = game;
    setTimeout(function () { if (game === mine && K.mode === 'play') shout('שלב ' + (stage.level + 1) + ': ' + next.name, next.trick, false, 1700); }, 1050);
  }


  // ---- what the shell asks for ----
  function hud() {
    if (!game) {
      put('points', '0');
      put('clock', '30');
      put('stageName', 'שלב 1');
      put('left', '0 מתוך 7');
      $('times').hidden = true;
      $('ring').style.strokeDashoffset = '0';
      return;
    }
    if (put('points', nice(game.points))) again($('points'), 'up');
    var seconds = Math.ceil(game.left / F.RATE);
    if (put('clock', String(seconds)) && K.mode === 'play' && seconds <= 5 && seconds > 0 && !game.rest) play.tick();
    $('ring').style.strokeDashoffset = String(100 - Math.min(100, (game.left / F.LENGTH) * 100));
    $('game').classList.toggle('late', K.mode === 'play' && game.left < 6 * F.RATE);
    put('stageName', 'שלב ' + (stage.level + 1));
    var burning = game.lit.filter(Boolean).length;
    put('left', burning + ' מתוך ' + game.lit.length);
    var t = F.times(game.run);
    if (put('times', 'x' + t)) again($('times'), 'up');
    $('times').hidden = t < 2;
  }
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
    var t = K.steps(performance.now());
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

  function step(dt, exact, now) {
    game = K.play;
    if (game && exact !== undefined) {
      var hop = game.hop;
      var what = game.advance(Math.floor(exact));
      if (what) tell(what, hop);
      if (K.mode === 'show') stroll();
      watch(exact);
    }
    draw(dt, exact, now);
  }
  return {
    title: 'תופסים את הלהבה', once: '30 שניות, משחק אחד ביום, אותו משחק לכולם.', emoji: '🔥', go: 'קדימה!', over: 'הזמן נגמר!',
    warm: ['חימום, בלי שעון', 'לוחצים על הנר שהלהבה עומדת עליו'],
    create: function (day, gentle) { return F.create(day, gentle); },
    warmDone: function () { return false; },
    layout: layout,
    reset: function () {
      game = K.play;
      stage = { level: 0, from: null, since: 0 };
      shownHop = null;
      flash = {};
      if (K.mode === 'count') cakePicture(1);
    },
    resumed: function (gone) { stage.since += gone; },
    step: step,
    hud: hud,
    down: function (x, y) {
      var n = onFlame(x, y);
      if (n === null) n = nearest(x, y);
      if (n !== null) press(n);
    },
    key: function (event) {
      var n = KEYS.indexOf(event.key);
      if (n < 0) return;
      keyed = true;
      var names = order();
      if (n < names.length) press(names[n]);
    },
    result: function (g) { return { candles: g.candles, level: g.level + 1, best: g.best, perfect: g.perfect }; },
    stats: function (r) { return [['נרות', r.candles], ['שלב', r.level], ['רצף', r.best], ['מושלם', r.perfect]]; },
    boast: function (r) { return 'תופסים את הלהבה: ' + nice(r.points) + ' נקודות, שלב ' + r.level; },
    small: function (row) { return 'שלב ' + row.level; },
  };
};

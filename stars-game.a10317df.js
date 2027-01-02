/* eslint-disable */ // Written by tools/pages.mjs from content/app/stars-game.js: change it there.
// The daily stars game (R120): garden parties at night with stars hiding in them, one after another until the time is up. Where everything is and what a press finds is in
// stars-rules.js; the things themselves are one picture (tools/cakes.mjs garden), and where each is in it is in
// stars-map.js. The garden is painted once, on a layer of its own; only fireflies, sparks and what was found move.
window.LahgogGames.stars = function (K) {
  'use strict';
  var R = window.LahgogStars, MAP = window.LahgogGarden;
  var $ = K.$, pen = K.pen, calm = K.calm, nice = K.nice, put = K.put, again = K.again, shout = K.shout, note = K.note;
  var things = K.picture('play/garden.webp');
  var SHADE = K.soft(96, [[0, 'rgba(4,12,24,.62)'], [0.55, 'rgba(4,12,24,.34)'], [1, 'rgba(4,12,24,0)']]);
  var WARM = K.soft(160, [[0, 'rgba(255,206,110,.62)'], [0.4, 'rgba(255,170,70,.24)'], [1, 'rgba(255,150,50,0)']]);
  var SHINE = K.soft(64, [[0, 'rgba(255,250,214,1)'], [0.25, 'rgba(255,226,120,.8)'], [1, 'rgba(255,190,60,0)']]);
  var L = { garden: K.layer(), dark: K.layer(), ring: K.layer(true), hint: K.layer(true), aim: K.layer(true), flying: [] };
  L.garden.own = true;
  var S = 0.5, left = 0, top = 0; // a step's size, and where the garden begins
  var game = null, scene = null, lit = 0, level = 0;
  var aim = null; // the keyboard's place
  var rings = [], flying = [], alarm = 0;

  // What is new in each garden, and its night: in the middle, further out, at the edges.
  var NEWS = ['', 'עכשיו הם קטנים יותר', 'עכשיו האורות כבים לפעמים', 'עכשיו יש גם סגולים. הם מזויפים', 'הכול ביחד', 'כמה תחזיקו?'];
  var NIGHTS = [['#e6ddf4', '#b9b4e4', '#7d80c4'], ['#d9d2f2', '#a9a8de', '#6f74bb'], ['#c9cdf0', '#8f9ad6', '#5660ab'], ['#eccfe6', '#bf9ed6', '#7c62ad'], ['#cfe0ee', '#8fb4d4', '#4d72a6']];

  // ---- where everything is ----
  function layout() {
    var W = K.W, H = K.H, head = W < 861 ? 124 : 146, foot = W < 861 ? 76 : 24;
    S = Math.min((W - (W < 861 ? 14 : 60)) / R.W, (H - head - foot) / R.H);
    left = (W - R.W * S) / 2;
    top = head + Math.max(0, (H - head - foot - R.H * S) * 0.5);
    K.U = R.W * S * 0.4;
    K.cx = W / 2;
    K.cy = top + R.H * S * 0.5;
    L.garden.size(R.W * S + 16, R.H * S + 16);
    L.dark.size(R.W * S + 4, R.H * S + 4, 0.5);
  }
  var X = function (x) { return left + x * S; }, Y = function (y) { return top + y * S; };

  // ---- the garden, painted once ----
  var dice = function (seed) { return function () { return (seed = (seed * 16807) % 2147483647) / 2147483647; }; };
  function starPath(p, x, y, r, spin, flat) {
    p.beginPath();
    for (var i = 0; i < 10; i++) {
      var a = (i / 10) * Math.PI * 2 + spin, q = i % 2 ? r * 0.5 : r;
      p.lineTo(x + Math.sin(a) * q, y - Math.cos(a) * q * (flat || 1));
    }
    p.closePath();
  }
  function round(p, x, y, w, h, r) {
    p.beginPath();
    p.moveTo(x + r, y);
    p.arcTo(x + w, y, x + w, y + h, r);
    p.arcTo(x + w, y + h, x, y + h, r);
    p.arcTo(x, y + h, x, y, r);
    p.arcTo(x, y, x + w, y, r);
    p.closePath();
  }
  function soft(image, x, y, wide, flat, alpha) { K.pool(image, x, y, wide, flat, alpha); }
  // Each garden's ground, from the middle out.
  var LAWNS = [['#5aa868', '#3b8660', '#1d5350'], ['#4fa9a8', '#2f7f8c', '#1b4c62'], ['#a3a552', '#6f8446', '#37553f'], ['#9583cb', '#675ba6', '#38356f'], ['#dd92ad', '#ab638f', '#663a66']];
  var look = function () { return Math.max(0, scene.key % 64) % LAWNS.length; };
  function lawn(p) {
    var W = R.W, H = R.H;
    var g = p.createRadialGradient(W * 0.5, H * 0.46, 60, W * 0.5, H * 0.5, 860);
    LAWNS[look()].forEach(function (color, i) { g.addColorStop(i * 0.5, color); });
    p.fillStyle = g;
    p.fillRect(0, 0, W, H);
  }
  var BLADES = ['#2c6d52', '#6fbb72', '#25614d', '#84c97c', '#347a58'];
  function blades(p, r, color, n) {
    p.lineCap = 'round';
    p.strokeStyle = look() ? (n % 2 ? '#ffffff' : '#0d1f3c') : color;
    p.globalAlpha = look() ? (n % 2 ? 0.16 : 0.2) : n % 2 ? 0.34 : 0.42;
    p.lineWidth = 2.6;
    p.beginPath();
    for (var i = 0; i < 330; i++) {
      var x = r() * R.W, y = r() * R.H, tall = 9 + r() * 12;
      for (var k = -1; k < 2; k++) { p.moveTo(x + k * 3, y); p.quadraticCurveTo(x + k * 4, y - tall * 0.6, x + k * 8 + (r() - 0.5) * 5, y - tall * (k ? 0.8 : 1)); }
    }
    p.stroke();
    p.globalAlpha = 1;
  }
  function thing(p, kind, x, y, flip, spin, size) {
    var m = MAP[kind], s = size || 1, w = (m[2] / 1.5) * s, h = (m[3] / 1.5) * s, fx = m[4] * s, fy = m[5] * s;
    if (!flip && !spin) return K.draw(things, m[0], m[1], m[2], m[3], x - fx, y - fy, w, h);
    p.save();
    p.translate(x, y);
    if (spin) p.rotate(spin);
    if (flip) p.scale(-1, 1);
    K.draw(things, m[0], m[1], m[2], m[3], -fx, -fy, w, h);
    p.restore();
  }
  /** The same star in violet, like the flame's false one. */
  var violet = null;
  function falseStar(p, s) {
    var m = MAP.star;
    if (!violet) {
      var q = (violet = document.createElement('canvas')).getContext('2d'), part = things.shrunk || 1;
      violet.width = m[2];
      violet.height = m[3];
      var put_ = function () { q.drawImage(things, m[0] * part, m[1] * part, m[2] * part, m[3] * part, 0, 0, m[2], m[3]); };
      put_();
      q.globalCompositeOperation = 'color';
      q.fillStyle = '#9a5cf0';
      q.fillRect(0, 0, m[2], m[3]);
      q.globalCompositeOperation = 'destination-in';
      put_();
    }
    var k = s.r / 30;
    p.save();
    p.translate(s.x, s.y);
    p.rotate(s.spin);
    p.drawImage(violet, -m[4] * k, -m[5] * k, (m[2] / 1.5) * k, (m[3] / 1.5) * k);
    p.restore();
  }
  /** One that is painted on something, a little lower in the light than its thing. */
  function inkStar(p, s) {
    p.fillStyle = 'rgba(60,20,40,.28)';
    starPath(p, s.x + 0.8, s.y + 2, s.r, s.spin, s.flat);
    p.fill();
    p.fillStyle = s.ink;
    starPath(p, s.x, s.y, s.r, s.spin, s.flat);
    p.fill();
  }
  var FLAT = { stones: 1, pond: 1, cookie: 1, cookieStar: 1, duck: 1 };
  function shadow(it) {
    if (FLAT[it.kind] || /^flower/.test(it.kind)) return;
    var wide = /^balloons/.test(it.kind) ? 34 : it.kind === 'post' ? 40 : (MAP[it.kind][2] / 1.5) * 0.62;
    soft(SHADE, it.x + wide * 0.14, it.y + 4, wide, 0.6, 0.95);
  }
  /** The dots on a big present, and the one that isn't a dot. */
  function print(p, it, star) {
    p.fillStyle = it.kind === 'giftRed' ? '#ffd95e' : '#fff3df';
    p.globalAlpha = 0.88;
    for (var n = 0; n < 11; n++) {
      var at = R.PRINT(n);
      if (star && star.dot === n) { starPath(p, it.x + at[0], it.y + at[1], 14, star.spin, 0.86); p.fill(); continue; }
      p.beginPath();
      p.ellipse(it.x + at[0], it.y + at[1], 7.5, 6.4, 0, 0, 7);
      p.fill();
    }
    p.globalAlpha = 1;
  }
  /** What a lantern throws on the grass. */
  function spots(p, it, star) {
    for (var n = 0; n < 7; n++) {
      var a = (n / 7) * 6.283 + 0.35, x = it.x + Math.sin(a) * 88, y = it.y - 4 + Math.cos(a) * 60;
      p.fillStyle = 'rgba(255,236,160,.78)';
      if (star && star.spot === n) starPath(p, x, y, 20, star.spin, 0.72);
      else { p.beginPath(); p.ellipse(x, y, 12, 8.4, 0, 0, 7); }
      p.fill();
    }
  }
  function water(p, star) {
    var at = scene.pond;
    p.fillStyle = 'rgba(238,246,255,.5)';
    p.beginPath();
    p.ellipse(at.x - 20, at.y - 44, 24, 15, 0, 0, 7);
    p.fill();
    p.fillStyle = 'rgba(226,240,255,.55)';
    for (var i = 0; i < 9; i++) { p.beginPath(); p.arc(at.x + Math.cos(i * 2.4) * (40 + i * 11), at.y + Math.sin(i * 2.4) * (20 + i * 4.4), 2.6 + (i % 3), 0, 7); p.fill(); }
    if (star) {
      p.fillStyle = 'rgba(255,236,150,.72)';
      starPath(p, star.x, star.y, 25, star.spin, 0.74);
      p.fill();
    }
    p.strokeStyle = 'rgba(190,226,246,.45)';
    p.lineWidth = 2.4;
    p.beginPath();
    for (i = 0; i < 12; i++) { var x = at.x - 130 + ((i * 67) % 240), y = at.y - 58 + i * 10.4; p.moveTo(x, y); p.quadraticCurveTo(x + 15, y - 5, x + 30, y); }
    p.stroke();
  }
  function wire(p, star) {
    var b = scene.bulbs, a = scene.posts;
    p.strokeStyle = 'rgba(20,18,34,.9)';
    p.lineWidth = 3;
    p.beginPath();
    p.moveTo(-10, a[0].y - 190);
    p.quadraticCurveTo(a[0].x * 0.5, a[0].y - 190, a[0].x, a[0].y - 236);
    b.forEach(function (one) { p.lineTo(one.x, one.y - 13); });
    p.lineTo(a[1].x, a[1].y - 236);
    p.quadraticCurveTo((a[1].x + R.W) / 2, a[1].y - 190, R.W + 10, a[1].y - 190);
    p.stroke();
    b.forEach(function (one, n) {
      soft(WARM, one.x, one.y, 54, 1, 0.9);
      p.globalAlpha = 1;
      p.fillStyle = ['#fff0b8', '#ffd9a0', '#ffe9c2'][n % 3];
      if (star && star.bulb === n) starPath(p, one.x, one.y, 16, Math.PI, 1);
      else { p.beginPath(); p.ellipse(one.x, one.y, 9.5, 11.5, 0, 0, 7); }
      p.fill();
    });
  }
  function hidden(way) { return scene.stars.filter(function (s) { return s.way === way && game_found().indexOf(s) < 0; }); }
  function game_found() { return game && game.scene === scene ? game.found : []; }
  function late() { return K.mode === 'over' && game && game.scene === scene; }
  /**
   * The garden is a list of small jobs. `slowly`: only as many as fit between two pictures, so that nothing stands still meanwhile (in one
   * go it took a weak phone two seconds). True once it is all there.
   */
  var jobs = [], doing = '';
  function paintGarden(slowly) {
    var key = scene.key + '|' + S + '|' + game_found().length + '|' + (game ? game.popped.length : 0) + '|' + late() + '|' + L.garden.dots;
    if (L.garden.key === key) return true;
    if (doing !== key) {
      doing = key;
      jobs = list();
      L.garden.key = null;
      L.garden.clean(R.W * S * 0.5, R.H * S * 0.5);
    }
    var until = performance.now() + (slowly ? 7 : 1e6);
    L.garden.on(function (p) {
      K.zoom(S); // K.draw counts in the screen's dots: everything here is painted at S of them
      while (jobs.length && performance.now() < until) jobs.shift()(p);
      K.zoom(1);
    });
    if (jobs.length) return false;
    L.garden.key = key;
    doing = '';
    return true;
  }
  function list() {
    var found = game_found(), W = R.W, H = R.H, r = dice(77 + scene.key), out = [];
    // One that was found is gone, and whatever it was a part of is as it always was.
    var loose = scene.stars.filter(function (s) { return (s.drawn || ['behind', 'flowers', 'jar', 'lemon'].indexOf(s.way) >= 0) && found.indexOf(s) < 0; }).concat(scene.fakes.filter(function (s) { return !game || game.popped.indexOf(s) < 0; })).sort(function (a, b) { return a.deep - b.deep; });
    var night_ = NIGHTS[look()];
    var inked = hidden('print')[0], wet = hidden('pond')[0], lights = hidden('light'), bulb = hidden('string')[0];
    out.push(function (p) {
      p.save();
      round(p, 0, 0, W * S, H * S, 22);
      p.clip();
      p.scale(S, S);
      lawn(p);
    });
    BLADES.forEach(function (color, n) { out.push(function (p) { blades(p, r, color, n); }); });
    scene.lanterns.forEach(function (it) { out.push(function (p) { soft(WARM, it.x, it.y, 190, 0.7, 1); p.globalAlpha = 1; spots(p, it, lights.filter(function (s) { return s.lamp === it; })[0]); }); });
    var next = 0, ponded = false;
    var starsTo = function (deep) {
      for (; next < loose.length && loose[next].deep < deep; next++) star(loose[next]);
    };
    var star = function (s) { out.push(function (p) { p.globalAlpha = s.way === 'jar' ? 0.94 : 1; if (s.way === 'fake') falseStar(p, s); else if (s.ink) inkStar(p, s); else thing(p, 'star', s.x, s.y, false, s.spin, s.r / 30); p.globalAlpha = 1; }); };
    scene.items.forEach(function (it) {
      if (!ponded && it.deep > 0) { ponded = true; out.push(function (p) { water(p, wet); }); }
      starsTo(it.deep);
      out.push(function (p) {
        shadow(it);
        p.globalAlpha = 1;
        // Instead of a cookie or a flower: another cookie, or nothing (that star is drawn by itself).
        var gone = it.star && found.indexOf(it.star) < 0;
        if (!gone || it.star.turn) thing(p, gone ? it.star.turn : it.kind, it.x, it.y, it.flip, it.spin, it.size);
        if (scene.gifts.indexOf(it) >= 0) print(p, it, inked && inked.gift === it ? inked : null);
      });
    });
    starsTo(99999);
    // Night: cool and a little darker at the edges, warm where there is light.
    out.push(function (p) {
      p.globalCompositeOperation = 'multiply';
      var night = p.createRadialGradient(W * 0.5, H * 0.5, 120, W * 0.5, H * 0.5, 880);
      night.addColorStop(0, night_[0]);
      night.addColorStop(0.6, night_[1]);
      night.addColorStop(1, night_[2]);
      p.fillStyle = night;
      p.fillRect(0, 0, W, H);
    });
    out.push(function (p) {
      p.globalCompositeOperation = 'soft-light';
      scene.lanterns.forEach(function (it) { soft(WARM, it.x, it.y - 36, 230, 0.85, 1); });
      scene.items.forEach(function (it) { if (it.kind === 'tent') soft(WARM, it.x, it.y + 40, 260, 0.7, 1); if (it.kind === 'table') soft(WARM, it.x, it.y - 110, 220, 0.7, 0.9); });
    });
    out.push(function (p) {
      p.globalCompositeOperation = 'lighter';
      scene.lanterns.forEach(function (it) { soft(WARM, it.x, it.y - 36, 90, 1, 0.5); });
      p.globalCompositeOperation = 'source-over';
      p.globalAlpha = 1;
      wire(p, bulb);
      // The time is up: these were the others.
      if (late()) scene.stars.forEach(function (s) {
        if (found.indexOf(s) >= 0) return;
        p.strokeStyle = '#ffe27a';
        p.lineWidth = 7;
        p.beginPath();
        p.arc(s.x, s.y, 46, 0, 7);
        p.stroke();
      });
      p.globalAlpha = 1;
      p.restore();
      round(p, 0, 0, W * S, H * S, 22);
      p.strokeStyle = 'rgba(255,226,150,.5)';
      p.lineWidth = 3;
      p.stroke();
    });
    return out;
  }

  // ---- what moves ----
  var flies = Array.from({ length: 13 }, function (_, i) { return { a: i * 2.1, x: 90 + ((i * 0.618034) % 1) * 820, y: 260 + ((i * 0.7548777) % 1) * 940, v: 0.3 + (i % 4) * 0.12 }; });
  function firefly(x, y, glow, star) {
    if (glow <= 0.02) return;
    pen.globalAlpha = glow;
    var r = (star ? 30 : 22) * S;
    pen.drawImage(SHINE, x - r, y - r, r * 2, r * 2);
    pen.fillStyle = '#fffbe0';
    if (star) starPath(pen, x, y, star.r * S, star.spin, 1);
    else { pen.beginPath(); pen.arc(x, y, 4.2 * S, 0, 7); }
    pen.fill();
    pen.globalAlpha = 1;
  }
  function drawFlies(now) {
    var t = now / 1000;
    flies.forEach(function (f) {
      var still = calm.matches ? 0 : 1;
      firefly(X(f.x + Math.sin(t * f.v + f.a) * 46 * still), Y(f.y + Math.cos(t * f.v * 1.3 + f.a) * 30 * still), still ? Math.max(0, 0.25 + Math.sin(t * 1.5 + f.a * 3) * 0.75) : 0.7, null);
    });
    // One of them is a star. It hangs nearly still, and like the others it goes out now and then.
    var s = scene && hidden('fly')[0];
    if (s && lit > 0.5) firefly(X(s.x), Y(s.y), calm.matches ? 0.8 : Math.max(0, 0.3 + Math.sin(t * 1.5 + 1) * 0.7), s);
  }
  function ringOn(layer, size, color, wide) {
    layer.size(size * 2 + 12, size * 2 + 12);
    layer.paint(size + color, 0, 0, function (p) {
      p.strokeStyle = color;
      p.lineWidth = wide;
      p.beginPath();
      p.arc(0, 0, size, 0, 7);
      p.stroke();
    });
  }
  function wrong() { L.wrong = L.wrong || K.layer(true); ringOn(L.wrong, 26, '#ff7d95', 5); return L.wrong; }
  /** A star that was found flies up to the count. */
  function fly(star) {
    var layer = L.flying.filter(function (l) { return !l.busy; })[0];
    if (!layer) L.flying.push((layer = K.layer(true)));
    layer.busy = true;
    var size = Math.max(54, 120 * S);
    layer.size(size, size);
    layer.paint('star' + size, 0, 0, function (p) {
      var m = MAP.star, r = size * 0.44;
      soft(SHINE, 0, 0, size * 0.5, 1, 0.8);
      p.globalAlpha = 1;
      K.draw(things, m[0], m[1], m[2], m[3], -r, -r, r * 2, r * 2);
      if (K.there(K.FACES.joy)) return;
    });
    flying.push({ layer: layer, x: X(star.x), y: Y(star.y), age: 0 });
  }
  function drawFlying(dt) {
    if (!flying.length) return;
    var goal = $('left').getBoundingClientRect(), box = $('game').getBoundingClientRect();
    var gx = goal.left - box.left + goal.width / 2, gy = goal.top - box.top + goal.height / 2;
    flying = flying.filter(function (f) {
      f.age += dt;
      var t = f.age, up = Math.min(1, t / 0.22), go = Math.max(0, Math.min(1, (t - 0.42) / 0.5)), e = go * go * (3 - 2 * go);
      if (go >= 1 || calm.matches) { f.layer.move(null); f.layer.busy = false; if (!calm.matches) again($('left'), 'up'); return false; }
      f.layer.move(f.x + (gx - f.x) * e, f.y + (gy - f.y) * e - Math.sin(e * Math.PI) * 40, (1 - up) * -0.6 + e * 3.1, (0.5 + up * 0.75) * (1 - e * 0.55), 1);
      return true;
    });
  }
  function step(dt, exact, now) {
    game = K.play;
    if (game && exact !== undefined) game.advance(Math.floor(exact));
    if (game && game.scene !== scene && K.mode !== 'count') scene = game.scene;
    // The garden is painted a little at a time, behind the title and in the dark while three-two-one is called. In a game: at once.
    var there = Boolean(scene) && K.there(things) && paintGarden(K.mode === 'show' || K.mode === 'count' || Boolean(game && game.rest));
    // The party's lights go on when the game begins: nobody gets to look around before.
    var on = K.mode === 'count' || !there || (game && game.rest && game.rest <= R.TURN && K.mode === 'play') ? 0 : 1;
    lit += (on - lit) * (calm.matches ? 1 : Math.min(1, dt * (on ? 9 : 30)));
    L.garden.move(left + R.W * S * 0.5, top + R.H * S * 0.5, 0, 1, lit);
    var dark = game && K.mode === 'play' && !game.rest ? R.darkness(game.level, game.tick - game.began) : 0;
    if (dark) L.dark.paint(S, 0, 0, function (p) { round(p, -R.W * S * 0.5, -R.H * S * 0.5, R.W * S, R.H * S, 22); p.fillStyle = '#050b1a'; p.fill(); });
    L.dark.move(dark ? left + R.W * S * 0.5 : null, top + R.H * S * 0.5, 0, 1, dark * 0.93);
    if (K.mode === 'play' && game && game.level !== level) next();
    K.canvas(dt);
    if (!K.idle) { drawFlies(now); K.drawBits(dt); }
    drawFlying(dt);
    rings = rings.filter(function (r) {
      var t = (now - r.at) / 500;
      r.layer.move(t < 1 ? r.x : null, r.y, 0, 0.5 + t * 0.9, 1 - t);
      return t < 1;
    });
    // A hint: a ring that closes on the place, not on the star.
    if (game && game.shown && K.mode !== 'show') {
      ringOn(L.hint, 118 * S, '#ffe27a', 5);
      var beat = calm.matches ? 1 : 1 + 0.07 * Math.sin(now / 130), s = game.shown;
      L.hint.move(X(s.x + (s.x % 50) - 25), Y(s.y + (s.y % 44) - 22), 0, beat, 0.9);
    } else L.hint.move(null);
    if (aim && (K.mode === 'play' || K.mode === 'warm')) { ringOn(L.aim, 24, '#ffffff', 4); L.aim.move(X(aim[0]), Y(aim[1]), 0, 1, 1); } else L.aim.move(null);
    $('lift').hidden = !(K.mode === 'play' && game);
    if (K.mode === 'play' && game && game.tick - game.since > 12 * R.RATE && now > alarm && !game.shown) { alarm = now + 9000; again($('lift1'), 'ask'); }
  }
  /** The next garden: its name while it is dark. */
  function next() {
    level = game.level;
    shout('שלב ' + (level + 1), NEWS[Math.min(level, NEWS.length - 1)], false, 1500);
    K.settle();
    hud();
  }

  // ---- a press ----
  /** Nothing is written on the garden: what a mistake costs, and what a whole garden gives, is told by the clock. */
  function plus(seconds) {
    if (K.mode !== 'play' || !seconds) return;
    $('time').dataset.plus = (seconds > 0 ? '+' : '-') + Math.abs(seconds);
    $('time').classList.toggle('gift', seconds > 0);
    again($('time'), 'more');
  }
  function press(value, x, y) {
    if (!game || (K.mode !== 'play' && K.mode !== 'warm')) return;
    game.advance(Math.floor(K.steps(performance.now())));
    var got = game.press(value);
    if (!got || got.what === 'again') return;
    if (got.what === 'miss' || got.what === 'fake') {
      K.shake = 6;
      note(190, 0, 0.2, 'sawtooth', 0.06, 100);
      if (navigator.vibrate) navigator.vibrate(35);
      var ring_ = { layer: wrong(), x: x, y: y, at: performance.now() };
      rings = rings.filter(function (r) { return r.layer !== ring_.layer; }).concat(ring_);
      if (got.what === 'fake') K.throwBits('smoke', x, y, 10);
      plus(got.what === 'fake' ? -5 : -3);
      return hud();
    }
    if (got.what === 'hint') {
      note(660, 0, 0.12, 'triangle', 0.1);
      note(990, 0.1, 0.25, 'triangle', 0.1);
      plus(-10);
      return hud();
    }
    var n = Math.min(10, game.found.length), s = got.star;
    [0, 4, 7].forEach(function (up, i) { note(440 * Math.pow(2, ([0, 2, 4, 5, 7, 9, 11, 12, 14, 16][n - 1] + up) / 12), i * 0.055, 0.28, 'triangle', 0.13); });
    if (navigator.vibrate) navigator.vibrate(14);
    K.throwBits('spark', X(s.x), Y(s.y), 20);
    fly(s);
    var ring = { layer: (L.rings = L.rings || [K.layer(true), K.layer(true)])[n % 2], x: X(s.x), y: Y(s.y), at: performance.now() };
    ringOn(ring.layer, Math.round(70 * S + 12), '#fff3b0', 5);
    rings = rings.filter(function (r) { return r.layer !== ring.layer; }).concat(ring);
    if (got.whole && K.mode === 'play') {
      for (var i = 0; i < 4; i++) K.throwBits('party', K.W * (0.2 + 0.2 * i), K.cy - K.U * 0.4, 20);
      [523, 659, 784, 1047, 1319].forEach(function (f, j) { note(f, 0.25 + j * 0.075, 0.3, 'triangle', 0.12); });
      plus(got.gift);
    }
    hud();
  }
  var clock = function (seconds) { return Math.floor(seconds / 60) + ':' + ('0' + (Math.floor(seconds) % 60)).slice(-2); };
  function hud() {
    var on = game && K.mode !== 'count';
    if (put('points', nice(on ? game.points : 0))) again($('points'), 'up');
    var seconds = on ? Math.ceil(game.left / R.RATE) : R.START / R.RATE;
    if (put('clock', clock(seconds)) && K.mode === 'play' && seconds <= 5 && seconds > 0 && !game.rest) note(880, 0, 0.05, 'square', 0.035);
    $('game').classList.toggle('late', K.mode === 'play' && Boolean(game) && game.left < 10 * R.RATE && !game.rest);
    put('stageName', 'שלב ' + (on ? game.level + 1 : 1));
    put('left', (on ? game.found.length : 0) + ' מתוך ' + (on ? game.stars.length : R.LEVELS[0].many));
  }
  $('lift1').addEventListener('click', function () { if (K.mode === 'play' && game && !game.shown && !game.rest) press(0); });
  put('lift1', 'רמז ב-10 שניות');

  // The pictures of its steps come from the same one.
  Array.from(document.querySelectorAll('[data-thing]')).forEach(function (el) {
    var m = MAP[el.dataset.thing], k = (el.dataset.thing === 'star' ? 52 : +getComputedStyle(el).getPropertyValue('--wide') || 130) / m[2];
    el.style.cssText += ';width:' + m[2] * k + 'px;height:' + m[3] * k + 'px;background:url("' + things.src + '") ' + -m[0] * k + 'px ' + -m[1] * k + 'px / ' + 2000 * k + 'px auto no-repeat';
  });

  var STEPS = { ArrowLeft: [-22, 0], ArrowRight: [22, 0], ArrowUp: [0, -22], ArrowDown: [0, 22] };
  // Held keys go on: the shell passes only the first.
  document.addEventListener('keydown', function (event) { if (event.repeat && STEPS[event.key] && aim && (K.mode === 'play' || K.mode === 'warm')) { event.preventDefault(); aimBy(STEPS[event.key]); } });
  function aimBy(by) { aim = [Math.max(10, Math.min(R.W - 10, aim[0] + by[0])), Math.max(10, Math.min(R.H - 10, aim[1] + by[1]))]; }
  return {
    title: 'כוכבים נסתרים', once: 'משחק אחד ביום, אותן מסיבות לכולם.', emoji: '⭐', go: '',
    over: 'הזמן נגמר!',
    cold: true, // no warm-up: two stars in a whole garden only annoyed (the owner, 2027-01-02)
    warmLow: true,
    create: function (day, gentle) { return R.create(day, gentle); },
    warmDone: function () { return true; },
    layout: layout,
    reset: function () {
      game = K.play;
      aim = null;
      alarm = 0;
      level = 0;
      $('game').classList.remove('late');
      flying.forEach(function (f) { f.layer.move(null); f.layer.busy = false; });
      flying = [];
      // The day's garden is made and painted in the dark, while three-two-one is called.
      if (K.mode === 'count') { lit = 0; setTimeout(function () { if (K.mode === 'count') scene = R.create(K.day).scene; }, 60); }
    },
    step: step,
    hud: hud,
    down: function (x, y) {
      var gx = (x - left) / S, gy = (y - top) / S;
      if (gx < 0 || gy < 0 || gx > R.W || gy > R.H) return; // beside the garden
      aim = null;
      press(R.place(gx, gy), x, y);
    },
    key: function (event) {
      var onButton = event.target.closest && event.target.closest('button');
      if (STEPS[event.key]) {
        event.preventDefault();
        aim = aim || [R.W / 2, R.H / 2];
        aimBy(STEPS[event.key]);
      } else if ((event.key === ' ' || event.key === 'Enter') && aim && !onButton) {
        event.preventDefault();
        press(R.place(aim[0], aim[1]), X(aim[0]), Y(aim[1]));
      }
    },
    result: function (g) { return { level: g.level + 1, candles: g.all, misses: g.misses, hints: g.hints }; },
    stats: function (r) { return [['שלב', r.level], ['כוכבים', r.candles], ['טעויות', r.misses]].concat(r.hints ? [['רמזים', r.hints]] : []); },
    boast: function (r) { return 'כוכבים נסתרים: ' + nice(r.points) + ' נקודות, שלב ' + r.level; },
    small: function (row) { return 'שלב ' + row.level; },
  };
};

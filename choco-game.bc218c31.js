/* eslint-disable */ // Written by tools/pages.mjs from content/app/choco-game.js: change it there.
// The daily chocolate game (R120): a pot goes on the fire with a target in seconds, the clock's lid snaps shut after a few of
// them, and one counts on in one's head. What is missed is eaten off a bar of chocolate. The rules are in choco-rules.js,
// everything around the game in game-shell.js; the pot, the clock and the rest are pictures made by tools/cakes.mjs.
// The chocolate melts while the clock is open and then stays the same, so that it never gives the time away.
window.LahgogGames.choco = function (K) {
  'use strict';
  var R = window.LahgogChoco;
  var $ = K.$, pen = K.pen, calm = K.calm, nice = K.nice, FACES = K.FACES, pool = K.pool, note = K.note, put = K.put, again = K.again, shout = K.shout;
  var SIN = K.SIN, COS = K.COS;
  var W = 0, H = 0;
  var pot = K.picture('play/pot.webp'), stove = K.picture('play/stove.webp'), choc = K.picture('play/chocolate.webp'), clock = K.picture('play/clock.webp'), lid = K.picture('play/lid.webp'), bar = K.picture('play/bar.webp'), wrap = K.picture('play/wrap.webp'), sweets = K.picture('play/pralines.webp');
  var STEAM = K.soft(96, [[0, 'rgba(255,250,246,.95)'], [0.45, 'rgba(255,246,240,.6)'], [1, 'rgba(255,244,238,0)']]);
  var WARM = K.soft(128, [[0, 'rgba(255,190,90,.9)'], [0.4, 'rgba(255,120,40,.4)'], [1, 'rgba(255,90,20,0)']]);
  // From the back to the front. What changes all the time (flames, bubbles, sparks, words) is on the scene's own canvas, over them.
  var L = {};
  ['stove', 'warm', 'pot', 'clock', 'hand', 'ball', 'digits', 'dark', 'cold', 'lid', 'plate', 'bar'].forEach(function (name) { L[name] = K.layer(); });
  L.ember = K.layer(true);
  /** Paints a layer when `key` changed. (x, y) is the place in the scene that is its middle. */
  function paint(layer, key, x, y, draw) {
    layer.paint(key, x, y, function (p) {
      pen = p;
      draw();
      pen = K.pen;
    });
  }
  var GRADES = ['gold', 'good', 'fair', 'poor', 'burnt'];
  var SAY = {
    gold: ['בול!', '#FFE27A'], good: ['כמעט בול', '#FFFFFF'], fair: ['לא רע', '#F1DDE8'], poor: ['רחוק', '#FFC2CE'], burnt: ['נשרף!', '#FF9DB0'],
  };
  var DOTS = { gold: '🟡', good: '🟤', fair: '🟠', poor: '⚪', burnt: '⚫' };
  // At which heat the chocolate looks like each of its pictures.
  var LOOKS = [20, 31, 40, 48, 57];
  var PEEK = 1.1; // seconds that the lid is off for a look
  var OPENS = 16; // steps until the lid is open again
  var hob = { x: 0, y: 0, u: 100 }; // the pot
  var watch = { x: 0, y: 0, r: 90 };
  var block = { x: 0, y: 0, q: 27 }; // the bar
  var game = null;
  var boiling = { bubbles: [], next: 0.4 }, lift = 0;
  var steam = [];
  var fire = 1, dark = 0, cold = 0, left = R.STORE, points = 0;
  var beat = -1; // the last second that ticked
  var pulse = 0, shut = false, stood = false, held = false, told_ = 0, was = '', called = 0, gasp = 0, landing = 0;
  var won = false;

  // ---- where everything is ----
  function layout() {
    W = K.W;
    H = K.H;
    place();
  }
  function place() {
    var small = W < 700;
    block.q = Math.min(W - 24, 470) / 13.1;
    block.x = W / 2;
    block.y = H - (small ? 84 : 92) - block.q * 0.95;
    var head = small ? 118 : 104, foot = H - block.y + block.q * 0.95 + 28;
    var room = H - head - foot;
    var u = Math.min(W / 2.95, room / 4.5, 190);
    var r = Math.min((room - u * 2.12) / 2.56, W * 0.31, 170);
    var y = H - foot - u * 1.12 - Math.max(0, room - u * 2.12 - r * 2.56) * 0.4;
    hob = { x: W / 2, y: y, u: u };
    watch = { x: W / 2, y: y - u * 1.02 - r * 1.1, r: r };
    K.U = u * 1.1;
    K.cx = W / 2;
    K.cy = y - u * 0.1;
    L.dark.size(W + 40, H + 40, 0.12);
    L.cold.size(W + 40, H + 40, 0.02);
    L.lid.size(r * (680 / 290), r * (680 / 290));
    L.bar.size(Math.min(W, block.q * 14.4), block.q * 3.9);
    $('shout').style.setProperty('--big', Math.round(Math.max(21, Math.min(38, u * 0.33))) + 'px');
    $('shout').style.setProperty('--low', Math.round(y + u * 0.52) + 'px'); // over the burner, above the flame
  }

  // ---- the pictures of one pot ----
  function sprite(image, sx, sw, sh, x, y, w, alpha) {
    if (!K.there(image) || alpha <= 0) return;
    pen.globalAlpha = alpha;
    K.draw(image, sx, 0, sw, sh, x - w / 2, y - (w * sh) / sw / 2, w, (w * sh) / sw);
    pen.globalAlpha = 1;
  }
  function flames(s, now, power, front) {
    if (!power) return;
    for (var i = 0; i < 13; i++) {
      var a = (i / 13) * Math.PI * 2 + 0.24;
      var z = Math.sin(a);
      if (front ? z < 0.1 : z >= 0.1) continue;
      var beat = calm.matches ? 0 : Math.sin(now / (60 + i * 3) + i * 2) * 0.12;
      var tall = s.u * (0.3 + beat * 0.5) * (0.55 + 0.55 * power);
      var x = s.x + Math.cos(a) * s.u * 0.76, y = s.y + (z * 0.76 * SIN + 0.36 * COS) * s.u;
      pen.globalAlpha = 0.93;
      K.whole(K.LIGHT, x - tall * 0.34, y - tall, tall * 0.68, tall);
    }
    pen.globalAlpha = 1;
  }
  /** How the chocolate looks: which two of its pictures, and how much of the second (in eighths, so that it is seldom painted). */
  function look(degrees, burnt) {
    if (burnt) return [5, 0];
    var n = 0;
    while (n < 3 && degrees > LOOKS[n + 1]) n++;
    return [n, Math.round(Math.max(0, Math.min(1, (degrees - LOOKS[n]) / (LOOKS[n + 1] - LOOKS[n]))) * 8) / 8];
  }
  function chocolate(s, how) {
    var w = s.u * (580 / 300), y = s.y - 0.44 * COS * s.u;
    sprite(choc, how[0] * 580, 580, 420, s.x, y, w, 1);
    if (how[1]) sprite(choc, (how[0] + 1) * 580, 580, 420, s.x, y, w, how[1]);
  }
  function bubbles(s, j) {
    var x = s.x, y = s.y - 0.44 * COS * s.u;
    // Bubbles come up and burst: none under 30 degrees, more and bigger as it gets hotter.
    j.bubbles.forEach(function (b) {
      var t = b.age / b.life;
      var r = b.size * s.u * Math.min(1, t * 2.2);
      var bx = x + b.x * s.u, by = y + b.z * s.u * SIN;
      if (t < 0.82) {
        pen.fillStyle = '#6b3519';
        pen.beginPath();
        pen.ellipse(bx, by, r, r * 0.8, 0, 0, 7);
        pen.fill();
        pen.fillStyle = 'rgba(255,226,200,.75)';
        pen.beginPath();
        pen.ellipse(bx - r * 0.32, by - r * 0.34, r * 0.24, r * 0.17, -0.5, 0, 7);
        pen.fill();
      } else {
        pen.strokeStyle = 'rgba(150,88,54,' + (1 - t) * 5 + ')';
        pen.lineWidth = Math.max(1, s.u * 0.014);
        pen.beginPath();
        pen.ellipse(bx, by, r * (1 + (t - 0.82) * 3), r * 0.7 * (1 + (t - 0.82) * 3), 0, 0, 7);
        pen.stroke();
      }
    });
  }
  function boil(j, degrees, dt, heard) {
    j.bubbles = j.bubbles.filter(function (b) { return (b.age += dt) < b.life; });
    var hot = Math.max(0, (degrees - 29) / 28);
    j.next -= dt * hot * 15;
    while (j.next < 0) {
      j.next += 0.6 + Math.random() * 0.8;
      var a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 0.74;
      j.bubbles.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, age: 0, life: 0.55 - hot * 0.14, size: 0.026 + Math.random() * 0.075 * (0.35 + hot) });
      if (heard && Math.random() < 0.55) note(130 + hot * 190 + Math.random() * 70, 0, 0.07, 'sine', 0.05 + hot * 0.04, 260 + hot * 300);
    }
  }
  // ---- the clock ----
  var ease = function (t) { return t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t); };
  /** Twelve seconds go once around it. */
  var turn = function (seconds) { return (seconds / 12) * Math.PI * 2 - Math.PI / 2; };
  var RING = 0.761, WIDE = 0.162; // the groove in its face
  function ball(x, y, r, light, deep) {
    pen.fillStyle = 'rgba(70,20,10,.35)';
    pen.beginPath();
    pen.arc(x + r * 0.12, y + r * 0.26, r * 1.02, 0, 7);
    pen.fill();
    var g = pen.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.25, light);
    g.addColorStop(1, deep);
    pen.fillStyle = g;
    pen.beginPath();
    pen.arc(x, y, r, 0, 7);
    pen.fill();
  }
  /** The hollows where it should stop, and the seconds that passed. The ball and the number are layers of their own. */
  function clockHand(x, y, r, targets, seconds, from) {
    pen.save();
    pen.translate(x, y);
    // The seconds that passed, poured into the groove.
    pen.lineCap = 'round';
    if (Math.abs(seconds - from) > 0.02) {
      var g = pen.createLinearGradient(0, -r, 0, r);
      g.addColorStop(0, '#ffd25e');
      g.addColorStop(1, '#ff9d2e');
      pen.strokeStyle = g;
      pen.lineWidth = r * WIDE * 0.62;
      pen.beginPath();
      pen.arc(0, 0, r * RING, turn(from), turn(Math.min(from + 11.99, seconds)), seconds < from);
      pen.stroke();
    }
    // Where it should stop: a hollow for the ball.
    targets.forEach(function (t) {
      var tx = Math.cos(turn(t)) * r * RING, ty = Math.sin(turn(t)) * r * RING;
      pen.fillStyle = 'rgba(226,42,82,.26)';
      pen.beginPath();
      pen.arc(tx, ty, r * 0.14, 0, 7);
      pen.fill();
      pen.fillStyle = '#fff';
      pen.strokeStyle = '#d81e4a';
      pen.lineWidth = r * 0.034;
      pen.beginPath();
      pen.arc(tx, ty, r * 0.092, 0, 7);
      pen.fill();
      pen.stroke();
    });
    pen.restore();
  }
  /** The pot's lid: it falls on the clock, lies there, jumps off for a look, and is thrown off. */
  function moveLid(x, y, r, how) {
    if (!how) return L.lid.move(null);
    var t = how.t, big = 1, dx = 0, dy = 0, spin = 0, seen = 1;
    if (how.is === 'falls') { var far = 1 - t * t; big = 1 + far * 0.95; dy = -far * r * 1.1; spin = far * 0.35; seen = Math.min(1, t * 3); }
    if (how.is === 'lies' && !calm.matches && t < 0.8) big = 1 + 0.055 * Math.exp(-t * 7) * Math.cos(t * 34);
    if (how.is === 'peeks') { var gone = ease(t / 0.2) * (1 - ease((t - 0.8) / 0.2)); dx = gone * r * 1.95; dy = -Math.sin(gone * Math.PI) * r * 0.3; spin = gone * 1.1; }
    if (how.is === 'flies') { dx = t * r * 2.3; dy = (-2.1 * t + 2.5 * t * t) * r; spin = t * 3.1; big = 1 + t * 0.2; seen = 1 - Math.max(0, t - 0.6) / 0.4; }
    L.lid.move(x + dx, y + dy, spin, big, seen);
  }
  /** A target on a brass plate, which nothing hides. */
  function plate(x, y, r, text) {
    var h = r * 0.42;
    pen.font = '600 ' + h * 0.72 + 'px Fredoka, Rubik, sans-serif';
    var w = Math.max(r * 0.8, pen.measureText(text).width + h * 0.9);
    var g = pen.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, '#ffe69a');
    g.addColorStop(1, '#eda93a');
    pen.fillStyle = 'rgba(30,2,18,.4)';
    round(x - w / 2, y + r * 0.05, w, h, h * 0.3);
    pen.fillStyle = g;
    round(x - w / 2, y, w, h, h * 0.3);
    pen.fillStyle = '#43102a';
    pen.textAlign = 'center';
    pen.direction = 'rtl';
    pen.fillText(text, x, y + h * 0.76);
  }
  function round(x, y, w, h, r) {
    pen.beginPath();
    pen.moveTo(x + r, y);
    pen.arcTo(x + w, y, x + w, y + h, r);
    pen.arcTo(x + w, y + h, x, y + h, r);
    pen.arcTo(x, y + h, x, y, r);
    pen.arcTo(x, y, x + w, y, r);
    pen.fill();
  }
  /** After the last pot is off: where the hand is, and which pots were already told. */
  function reveal(on) {
    var order = game.taken.filter(Boolean);
    var it = game.pots[game.pot];
    var at = Math.min(it.open, order[0].at / 100), told = null, last = order[0];
    order.forEach(function (got, i) {
      var t = (on - OPENS - i * game.turn() * 2) / game.turn();
      if (t <= 0) return;
      last = got;
      at += (got.at / 100 - at) * (calm.matches ? 1 : ease(t));
      if (t >= 1) { told = got; at = got.at / 100; tell(got); } else told = null;
    });
    return { at: at, got: told, last: last };
  }

  // ---- the bar of chocolate: the seconds one may still miss ----
  function moveBar(dt) {
    if (block.now === undefined || calm.matches) block.now = left;
    block.now += (left - block.now) * Math.min(1, dt * 9);
    if (Math.abs(left - block.now) < 0.4) block.now = left;
    block.bump = Math.max(0, (block.bump || 0) - dt * 4);
    paint(L.bar, block.now.toFixed(1) + '|' + block.bump.toFixed(2) + '|' + (left < 60), block.x, block.y - block.q * 0.6, chocolateBar);
    L.bar.move(block.x, block.y - block.q * 0.6);
  }
  function chocolateBar() {
    if (!K.there(bar) || !K.there(wrap)) return;
    var q = block.q, x = block.x - q * 6.52, y = block.y, h = q * 1.442;
    pen.globalAlpha = 0.5;
    K.draw(bar, 1040, 0, 1040, 150, x, y - h / 2, q * 10, h);
    pen.globalAlpha = 1;
    var edge = x + q * 10 * (1 - block.now / R.STORE), whole = block.now > R.STORE - 1;
    if (block.now > 1) {
      pen.save();
      pen.beginPath();
      if (whole) pen.rect(x, y - h, q * 10.2, h * 2);
      else bites(edge, y + h * 0.035, h * 0.77, q, true); // the chocolate's own height in its picture
      pen.clip();
      K.draw(bar, 0, 0, 1040, 150, x, y - h / 2, q * 10, h);
      pen.restore();
      if (!whole) {
        pen.beginPath();
        bites(edge, y + h * 0.035, h * 0.77, q, false);
        pen.strokeStyle = '#a9673c';
        pen.lineWidth = Math.max(2, q * 0.1);
        pen.stroke();
      }
    }
    var grow = 1 + block.bump * 0.13;
    pen.save();
    pen.translate(x + q * 11.15, y - q * 0.03);
    pen.scale(grow, grow);
    K.whole(wrap, -q * 1.923, -q * 0.913, q * 3.846, q * 1.827);
    K.text((block.now < 1 ? 0 : block.now / 100).toFixed(2), q * 0.26, q * 0.25, q * 0.98, '#fff', 'rgba(110,8,44,.75)', q * 0.17);
    pen.restore();
    K.text('השניות שנשארו לפספוסים', block.x, y - q * 1.12, 17, left < 60 ? '#ffb3c1' : '#fff', 'rgba(48,6,30,.85)', 4, true);
  }
  /** The side it was bitten from, and with `all` also the rest of what is left. */
  function bites(edge, y, h, q, all) {
    var top = y - h / 2, part = h / 3;
    if (all) { pen.moveTo(block.x + q * 4, top - h * 0.3); pen.lineTo(edge, top - h * 0.3); }
    if (all) pen.lineTo(edge, top);
    for (var i = 0; i < 3; i++) pen.arc(edge - part * 0.2, top + part * (i + 0.5), part * 0.54, -1.18, 1.18);
    if (all) { pen.lineTo(edge, y + h / 2); pen.lineTo(edge, y + h); pen.lineTo(block.x + q * 4, y + h); pen.closePath(); }
  }
  /** What was missed flies from the clock into the bar; only there is it taken off. */
  function coins(dt) {
    coins.all = (coins.all || []).filter(function (c) {
      c.age += dt / 0.62;
      var t = Math.max(0, c.age), p = ease((t - 0.3) / 0.7);
      var x = c.x + (block.x + block.q * 4.9 - c.x) * p, y = c.y + (block.y - c.y) * p - Math.sin(Math.PI * p) * 34;
      if (c.age < 0) return true; // first one reads where the clock stopped
      if (t < 1) {
        var size = Math.max(30, watch.r * 0.4) * (t < 0.2 ? 0.6 + t * 2.6 : 1.12 - p * 0.42);
        if (!c.label) { c.label = K.label(); c.label.set(c.text, Math.max(30, watch.r * 0.4), c.good ? '#ffe27a' : '#ff9db0', 'rgba(48,6,30,.9)', 10); }
        c.label.move(x, y, size / Math.max(30, watch.r * 0.4), 1);
        return true;
      }
      if (c.label) c.label.gone();
      left = c.left;
      block.bump = 1;
      if (c.good) note(1319, 0, 0.2, 'triangle', 0.12, 1760);
      else {
        note(190, 0, 0.07, 'square', 0.06, 90);
        note(150, 0.09, 0.06, 'square', 0.05, 80);
        K.throwBits('crumb', block.x - block.q * 6.52 + block.q * 10 * (1 - c.left / R.STORE), block.y, c.many);
      }
      if (K.mode === 'warm') shout(c.good ? 'בול! לא נאכל כלום' : 'הפספוס נאכל מהשוקולד', '', true, 0, true);
      return false;
    });
  }

  // ---- steam ----
  function puffs(s, dt, thick) {
    s.wait = (s.wait || 0) - dt * (calm.matches ? 0 : 1);
    while (s.wait < 0) {
      s.wait += 0.34;
      steam.push({ x: (Math.random() - 0.5) * s.u * 1.1, y: 0, age: 0, life: 1.2, size: s.u * (0.24 + Math.random() * 0.22), drift: (Math.random() - 0.5) * s.u * 0.5, thick: thick });
    }
  }
  function drawSteam(dt) {
    steam = steam.filter(function (p) { return (p.age += dt) < p.life; });
    steam.forEach(function (p) {
      var t = p.age / p.life;
      var size = p.size * (0.7 + t * 1.1);
      pen.globalAlpha = Math.sin(Math.PI * Math.min(1, t * 1.05)) * p.thick;
      K.whole(STEAM, hob.x + p.x * (1 - t * 0.4) + p.drift * t - size, hob.y - hob.u * (0.4 + t * 2.15) - size, size * 2, size * 2);
    });
    pen.globalAlpha = 1;
  }

  // ---- one drawing ----
  function step(dt, exact, now) {
    if (game !== K.play) { game = K.play; begin(); }
    var playing = K.mode === 'play' || K.mode === 'warm';
    var show = K.mode === 'show' || K.mode === 'over';
    if (game && exact !== undefined) {
      var before = game.pot;
      var said = game.advance(Math.floor(exact));
      if (game.pot !== before) { K.settle(); fresh(); }
      if (said) keys();
      if (K.mode === 'show' && game.phase === 'heat' && game.clock() >= game.pots[0].targets[0]) game.press(0);
    }
    K.canvas(dt);
    var it = game ? game.pots[game.pot] : null;
    var on = game && exact !== undefined ? game.on(exact) : 0;
    var heating = Boolean(game) && game.phase === 'heat';
    var showing = Boolean(game) && game.phase === 'show';
    var seconds = game ? game.clock(exact) : 0;
    var listening = Boolean(game) && game.phase === 'listen';
    if (playing && game && game.phase !== was) turned();
    var still = playing && heating && game.still(exact);
    if (playing && heating) listen(it, seconds, on, still);
    pulse = Math.max(0, pulse - dt * 5);
    gasp = Math.max(0, gasp - dt);
    if (landing > 0 && (landing -= dt) <= 0) {
      K.shake = 15;
      for (var i = 0; i < 6; i++) K.throwBits('smoke', watch.x + Math.cos(i * 1.047) * watch.r, watch.y + Math.sin(i * 1.047) * watch.r, 3);
    }
    var how = playing && game ? lidIs(it, seconds, on) : null;
    var night_ = (heating || listening) && how && how.is === 'lies';
    dark += ((night_ ? 1 : 0) - dark) * Math.min(1, dt * (night_ ? 11 : 5));
    cold += ((still ? 1 : 0) - cold) * Math.min(1, dt * 12);
    // The pot slides in while it rests, and out when it is done.
    var more = showing && game.left > 0 && game.pot < game.pots.length - 1;
    var enter = game && game.phase === 'rest' && !show && !calm.matches ? ease(1 - on / 34) : 0;
    var leave = more && !show && !calm.matches ? ease((on - game.long() + 26) / 26) : 0;
    var slide = (enter - leave) * (W / 2 + K.U * 2);
    // A pot that is held stands on a cold stove until one presses.
    var waits = Boolean(game) && (game.phase === 'ready' || (it.echo && game.phase === 'rest'));
    var roars = heating && it.shift && seconds >= it.shift.at;
    fire += ((still || waits ? 0 : roars ? 1.7 : heating || listening || show ? 1 : 0.45) - fire) * Math.min(1, dt * (it && it.echo ? 30 : 9));
    var told = playing && showing ? reveal(on) : null;
    var off = showing && !show;
    var burnt = off && game.taken.some(function (got) { return got && got.grade === 'burnt'; });
    var degrees = !game ? 20 : !it.open ? 44 : heating || off ? 22 + 22 * Math.min(1, ((off ? it.open : seconds) - it.start) / (it.open - it.start)) : 22;
    lift += ((off && !burnt ? 1 : 0) - lift) * Math.min(1, dt * 9);
    var u = hob.u, at = { x: hob.x + slide, y: hob.y, u: u };
    L.stove.size(u * 2.5, u * 2.15);
    paint(L.stove, 'stove', hob.x, hob.y + 0.2 * COS * u, function () { sprite(stove, 0, 1000, 860, hob.x, hob.y + 0.2 * COS * u, u * 2.5, 1); });
    L.stove.move(at.x, at.y + 0.2 * COS * u);
    // The glow, with the flames behind the pot: they are hardly seen, so they stand still.
    var burning = off ? 0.35 : fire < 0.06 ? 0 : fire;
    L.warm.size(u * 3, u * 2.2);
    paint(L.warm, 'warm', hob.x, hob.y + u * 0.4, function () { pool(WARM, hob.x, hob.y + u * 0.5, u * 1.5, 0.6, 0.6); flames(hob, 0, 1, false); });
    L.warm.move(at.x, at.y + u * 0.4, 0, 1, Math.min(1, burning));
    L.pot.size(u * 2.7, u * 2.25);
    var how_ = look(degrees, burnt), up = lift * u * 0.34, middle = 0.33 * COS * u;
    paint(L.pot, how_.join(), hob.x, hob.y - middle, function () { sprite(pot, 0, 1080, 900, hob.x, hob.y - middle, u * 2.7, 1); chocolate(hob, how_); });
    L.pot.move(at.x, at.y - middle - up);
    boil(boiling, off || still || dark > 0.5 ? 0 : degrees, dt, heating && playing && !shut);
    if (!burnt && !off && !K.idle) bubbles(at, boiling);
    flames(at, now, burning, true);
    ember(at, now, burning, told && told.got);
    if (dark < 0.5) puffs(hob, dt, heating && !still ? 0.3 : 0.12);
    drawSteam(dt);
    if (playing && game) {
      var r = watch.r, y = watch.y - hang(on), x = watch.x + slide;
      var shown = told ? told.at : seconds, back = it.back;
      var text = told ? (back ? it.targets[0] - shown : shown).toFixed(2) : String(back ? Math.ceil(it.targets[0] - shown) : shown < Math.ceil(it.start) ? it.start : Math.floor(shown));
      // It rocks at every tick, jumps when the lid hits it, and rings when it was exact.
      var bell = told && told.got && told.got.grade === 'gold' ? Math.max(0, 1 - (exact - told.got.told) / 40) : 0;
      var swing = calm.matches ? 0 : pulse * 0.05 * (beat % 2 ? 1 : -1) + Math.sin(now / 13) * bell * 0.07 + (gasp > 0.3 && how ? Math.sin(now / 17) * 0.05 : 0);
      L.clock.size(r * (700 / 290), r * (800 / 290));
      paint(L.clock, 'clock', watch.x, watch.y - 0.14 * r, function () { sprite(clock, 0, 700, 800, watch.x, watch.y - 0.14 * r, r * (700 / 290), 1); });
      L.clock.move(x, y - 0.14 * r, swing);
      L.hand.size(r * 1.84, r * 1.84);
      // Under the lid nobody sees it.
      if (how && how.is === 'lies') { L.hand.move(null); L.ball.move(null); L.digits.move(null); }
      else {
        var marks = back ? [0] : it.swap && !told ? [game.target(exact)] : it.echo && !told ? [] : it.targets;
        var gold = Boolean(told && told.got && told.got.grade === 'gold'), from = back ? it.targets[0] : it.start, now_ = back ? it.targets[0] - shown : shown;
        // The trail is painted twelve times a second; its end is under the ball.
        paint(L.hand, [game.pot, Math.round(now_ * 12), marks].join('|'), watch.x, watch.y, function () { clockHand(watch.x, watch.y, r, marks, now_, from); });
        L.hand.move(x, y, swing);
        L.ball.size(r * 0.2, r * 0.22);
        paint(L.ball, gold, 0, 0, function () { ball(0, 0, r * 0.078, gold ? '#ffd84f' : '#ff5f80', gold ? '#d98a00' : '#b3103a'); });
        var a = turn(now_) + swing;
        L.ball.move(x + Math.cos(a) * r * RING, y + Math.sin(a) * r * RING);
        var size = r * (text.length > 4 ? 0.34 : text.length > 3 ? 0.38 : 0.62);
        L.digits.size(r * 1.1, r * 0.8);
        paint(L.digits, text + gold, 0, 0, function () { K.text(text, 0, size * 0.35, size, gold ? '#b86a00' : '#43102a', '', 0); });
        L.digits.move(x, y, swing, 1 + pulse * 0.24);
      }
      // Painted before it is needed, so that nothing waits when it falls.
      paint(L.lid, 'lid', watch.x, watch.y, function () { sprite(lid, 0, 680, 680, watch.x, watch.y, r * (680 / 290), 1); });
      moveLid(x, y, r, how);
      // Of three, the one that is next; when they are told, the one that is told.
      var which = told ? Math.max(0, game.taken.lastIndexOf(told.got || told.last)) : Math.max(0, game.taken.indexOf(null));
      var says = it.echo ? (told ? 'היה ' + it.targets[0].toFixed(2) : 'אותו זמן') : it.hold ? 'להחזיק ' + it.targets[0] : 'יעד ' + (back ? 0 : told ? it.targets[which] : game.target(exact));
      L.plate.size(r * 2.1, r * 0.56);
      paint(L.plate, says, watch.x, watch.y, function () { plate(watch.x, watch.y - r * 0.22, r * 0.96, says); });
      L.plate.move(x, y + r * 1.08);
      moveBar(dt);
    } else ['clock', 'hand', 'ball', 'digits', 'lid', 'plate', 'bar'].forEach(function (name) { L[name].move(null); });
    night();
    if (K.mode === 'play' && game) flying(exact);
    K.drawBits(dt);
    K.drawWords(dt);
    if (playing && game) coins(dt);
  }
  /** Where the lid is: null when it isn't there. */
  function lidIs(it, seconds, on) {
    if (game.phase !== 'heat' && game.phase !== 'show') return it.open ? null : { is: 'lies', t: 1 };
    if (game.phase === 'show') return shut && !calm.matches && on < OPENS + 8 ? { is: 'flies', t: on / (OPENS + 8) } : null;
    if (!shut) return null;
    var t = it.open ? (seconds - it.open) / it.pace / 0.15 : 9;
    if (t < 1 && !calm.matches) return { is: 'falls', t: t };
    var look = it.peek ? (seconds - it.peek) / PEEK : -1;
    if (look >= 0 && look < 1) return calm.matches ? null : { is: 'peeks', t: look };
    return { is: 'lies', t: look >= 1 ? look - 1 : t - 1 };
  }
  /** The clock ticks while it is open; then the lid falls, everything goes quiet, and what else may happen on the way. */
  function listen(it, seconds, on, still) {
    var whole = Math.floor(seconds);
    if (!shut && whole !== beat && whole < it.open) {
      beat = whole;
      pulse = 1;
      note(whole ? 1250 : 1650, 0, 0.05, 'square', 0.05);
      note(whole ? 620 : 820, 0, 0.09, 'triangle', 0.12);
    }
    if (!shut && seconds >= it.open) {
      shut = true;
      if (it.open) {
        clang(0.14);
        landing = 0.15;
        gasp = 0.62;
        if (navigator.vibrate) navigator.vibrate(26);
        if (K.mode === 'warm' || game.pot === 0) shout('ממשיכים לספור!', '', false, 1300, true);
      }
    }
    if (still !== stood) {
      stood = still;
      if (still) {
        shout('לא לספור עכשיו!', '', true, 0, true);
        note(520, 0, 0.5, 'sine', 0.13, 70);
        K.throwBits('smoke', hob.x, hob.y + hob.u * 0.7, 22);
      } else {
        shout('ממשיכים לספור!', '', false, 900, true);
        note(140, 0, 0.35, 'sawtooth', 0.07, 620);
        K.throwBits('spark', hob.x, hob.y + hob.u * 0.8, 26);
        gasp = 0.3;
      }
      if (navigator.vibrate) navigator.vibrate(still ? [30, 40, 30] : 40);
    }
    // What happens once on the way; told_ counts it.
    if (it.swap && !told_ && seconds >= it.swap.at) {
      told_ = 1;
      shout('היעד השתנה: ' + it.targets[0], '', false, 1500, true);
      gasp = 0.4;
      [880, 660, 988].forEach(function (f, i) { note(f, i * 0.11, 0.16, 'square', 0.06); });
    }
    if (it.shift && !told_ && seconds >= it.shift.at) {
      told_ = 1;
      shout('מהר פי שניים!', '', false, 1200, true);
      gasp = 0.5;
      K.shake = 7;
      note(180, 0, 0.7, 'sawtooth', 0.09, 900);
      K.throwBits('spark', hob.x, hob.y + hob.u * 0.8, 34);
    }
    if (it.peek && !told_ && seconds >= it.peek) {
      told_ = 1;
      shout('הצצה!', '', false, 900, true);
      note(520, 0, 0.18, 'triangle', 0.12, 1100);
    }
    if (it.peek && told_ === 1 && seconds >= it.peek + PEEK) {
      told_ = 2;
      clang(0);
      K.shake = 11;
    }
    while (called < it.calls.length && on >= it.calls[called].at) {
      var call = it.calls[called];
      var side = called++ % 2 ? 1 : -1;
      gasp = 0.3;
      note(300 + call.say * 45, 0, 0.13, 'square', 0.045, 240 + call.say * 30);
      // Beside the clock, never over the target.
      K.float(String(call.say), W / 2 + side * Math.min(W * 0.33, watch.r * 1.75), watch.y + watch.r * ((called % 3) * 0.4 - 0.2), '#FFE27A', Math.max(46, watch.r * 0.6));
    }
  }
  /** A pot's lid: a thud, and a clang that dies away. */
  function clang(at) {
    note(150, at, 0.2, 'square', 0.14, 45);
    [523, 811, 1370, 2210].forEach(function (f, i) { note(f, at, 0.75 - i * 0.13, 'triangle', 0.09 - i * 0.015); });
  }
  /** Another part of a level began. Where the fire itself shows how long, it is said when to look and when to hold. */
  function turned() {
    was = game.phase;
    if (!game.pots[game.pot].echo) return;
    if (was === 'listen') {
      shout('כמה זמן האש דולקת?', '', true, 0, true);
      note(140, 0, 0.35, 'sawtooth', 0.07, 620);
      K.throwBits('spark', hob.x, hob.y + hob.u * 0.8, 26);
    }
    if (was === 'ready') {
      shout('עכשיו אתם: אותו זמן', '', true, 0, true);
      note(520, 0, 0.4, 'sine', 0.13, 70);
      K.throwBits('smoke', hob.x, hob.y + hob.u * 0.7, 22);
    }
    if (was === 'heat') shout('');
  }
  /** The room goes dark around the flame, and cold when it is out. */
  function night() {
    // A gradient needs no sharpness: one dot for twelve of the screen's.
    if (dark > 0.004) {
      paint(L.dark, 'dark', W / 2, H / 2, function () {
        var y = hob.y + hob.u * 0.7;
        var g = pen.createRadialGradient(W / 2, y, hob.u * 0.5, W / 2, y, Math.max(W, H) * 0.62);
        g.addColorStop(0, 'rgba(12,0,9,0)');
        g.addColorStop(0.45, 'rgba(12,0,9,.5)');
        g.addColorStop(1, 'rgba(8,0,6,.88)');
        pen.fillStyle = g;
        pen.fillRect(-40, -40, W + 80, H + 80);
      });
      paint(L.cold, 'cold', W / 2, H / 2, function () { pen.fillStyle = '#1c3f7a'; pen.fillRect(-40, -40, W + 80, H + 80); });
    }
    L.dark.move(W / 2, H / 2, 0, 1, dark);
    L.cold.move(W / 2, H / 2, 0, 1, cold * 0.5);
  }
  /** The clock comes down after the target was read. */
  function hang(on) {
    if (game.phase !== 'rest' || K.mode !== 'play') return 0;
    return (1 - ease((on - 88) / 28)) * H * (calm.matches ? 2 : 0.8);
  }
  /** The flame with this face, its foot at (x, y). */
  function face(layer, look, size, x, y, spin, big) {
    layer.size(size * 0.9, size * 1.04);
    paint(layer, look.src.length + '|' + K.there(look), 0, -size * 0.43, function () { if (K.there(look)) K.whole(look, -size * 0.429, -size * 0.93, size * 0.857, size); });
    layer.move(x, y - size * 0.43 * big, spin, big);
  }
  /** The flame itself, tending the fire; when the fire is out only a small one is left. */
  function ember(s, now, power, got) {
    var big = s.u * 0.74 * (power ? 0.86 + 0.14 * power : 0.52) * (1 + gasp * 0.4);
    var swing = calm.matches ? 0 : Math.sin(now / 95) * 0.025;
    var x = s.x + s.u * 0.02, y = s.y + s.u * 1.1;
    var look = gasp > 0 || stood ? FACES.oh : got ? (got.grade === 'gold' || got.grade === 'good' ? FACES.joy : FACES.oh) : FACES.happy;
    pool(K.GLOW, x, y - big * 0.35, big * 0.95, 0.8, 0.5 * Math.max(0.2, power));
    pen.globalAlpha = 1;
    face(L.ember, look, s.u * 0.74, x, y, 0, big / (s.u * 0.74) * (1 + swing));
  }
  /** What came out of the pot goes to the points. */
  function flying(exact) {
    if (!K.there(sweets)) return;
    game.taken.forEach(function (got) {
      if (!got || !got.told) return;
      var t = (exact - got.told - 26) / 40;
      if (t >= 1) return;
      var p = calm.matches ? 0 : ease(t);
      var x = hob.x + (W - (W < 700 ? 54 : Math.max(60, (W - 1040) / 2 + 70)) - hob.x) * p, y = hob.y - hob.u * 0.55 + (96 - hob.y + hob.u * 0.55) * p - Math.sin(Math.PI * p) * 40;
      sprite(sweets, GRADES.indexOf(got.grade) * 200, 200, 180, x, y, Math.min(110, hob.u * 1.05) * Math.min(1, (exact - got.told) / 9) * (1 - p * 0.6), 1);
    });
  }

  // ---- what happens ----
  function begin() {
    left = R.STORE;
    (coins.all || []).forEach(function (c) { if (c.label) c.label.gone(); });
    coins.all = [];
    points = 0;
    block.now = undefined;
    fresh();
  }
  /** While three, two, one is counted: all that will be seen for the first time in the middle of a level is made now. */
  function prepare() {
    var u = hob.u, list = [];
    for (var n = 0; n < 6; n++) list.push([choc, n * 580, 580, 420, u * (580 / 300)], [sweets, n * 200, 200, 180, Math.min(110, u * 1.05)]);
    list.push([pot, 0, 1080, 900, u * 2.7], [clock, 0, 700, 800, watch.r * (700 / 290)], [lid, 0, 680, 680, watch.r * (680 / 290)]);
    [FACES.happy, FACES.joy, FACES.oh].forEach(function (face) { list.push([face, 0, face.naturalWidth, face.naturalHeight, u * 0.74 * 0.857]); });
    (function next() {
      var one = list.shift();
      if (!one || K.mode !== 'count') return;
      if (K.there(one[0])) K.make(one[0], one[1], 0, one[2], one[3], one[4]);
      setTimeout(next, 30);
    })();
  }
  function fresh() {
    boiling = { bubbles: [], next: 0.4 };
    lift = 0;
    steam = [];
    beat = -1;
    called = 0;
    told_ = 0;
    was = '';
    shut = false;
    stood = false;
    held = false;
    place();
    if (game && K.mode === 'play') {
      var it = game.pots[game.pot], t = it.targets[0];
      var what = {
        plain: [t + ' שניות', 'השעון ייסגר אחרי ' + it.open],
        noise: [t + ' שניות', 'הלהבה סופרת איתכם, לא בקצב הנכון'],
        fast: [t + ' שניות', 'השעון ממהר. סופרים בקצב שלו'],
        beat: [it.targets.join(' ואז '), 'שלוש לחיצות ברצף'],
        back: ['מ-' + t + ' עד 0', 'הפעם סופרים אחורה'],
        blind: [t + ' שניות', 'בלי שעון בכלל'],
        peek: [t + ' שניות', 'באמצע תהיה הצצה'],
        swap: [it.swap && it.swap.was + ' שניות', 'אבל היעד ישתנה באמצע'],
        late: ['מ-' + it.start + ' עד ' + t, 'השעון מתחיל בחצי'],
        freeze: [t + ' שניות', 'האש תיכבה לרגע, והזמן ייעצר'],
        twice: [t + ' שניות', 'הזמן ייעצר פעמיים'],
        hold: ['להחזיק ' + t + ' שניות', 'לוחצים, מחזיקים ועוזבים'],
        slow: [t + ' שניות', 'השעון מתעצל. סופרים בקצב שלו'],
        shift: [t + ' שניות', 'באמצע השעון ירוץ פי שניים'],
        echo: ['כמה זמן זה היה?', 'מסתכלים, ואז מחזיקים אותו זמן'],
        lastSwap: [it.swap && it.swap.was + ' שניות', 'הסיר האחרון: היעד ישתנה, והלהבה צועקת'],
        lastShift: [t + ' שניות', 'הסיר האחרון: פי שניים באמצע, והלהבה צועקת'],
        lastFast: [t + ' שניות', 'הסיר האחרון: מהר, והלהבה צועקת'],
        lastBack: ['מ-' + t + ' עד 0', 'הסיר האחרון: אחורה, והלהבה צועקת'],
        lastHold: ['להחזיק ' + t + ' שניות', 'הסיר האחרון: מחזיקים, והלהבה צועקת'],
      }[it.trick];
      shout(what[0], what[1], false, 1450);
    }
    keys();
  }
  function keys() {
    var key = $('lift').firstElementChild;
    $('lift').hidden = !(K.mode === 'play' || K.mode === 'warm') || !game;
    if (!game) return;
    var hold = game.pots[game.pot].hold;
    key.disabled = game.phase !== 'heat' && game.phase !== 'ready';
    key.classList.toggle('held', held);
    put('lift1', hold ? (held ? 'לעזוב בזמן' : 'ללחוץ ולהחזיק') : 'להוריד מהאש');
  }
  /** The ball has stopped: how it came out, and what it cost. */
  function tell(got) {
    if (got.told) return;
    got.told = game.tick;
    points += got.worth;
    var cost = got.before - got.after;
    if (cost) coins.all.push({ x: watch.x, y: watch.y + watch.r * 0.1, age: game.taken.length > 1 ? -0.2 : -0.55, text: (cost > 0 ? '-' : '+') + Math.abs(cost / 100).toFixed(2), good: cost < 0, left: got.after, many: Math.min(28, 8 + Math.round(cost / 5)) });
    else if (K.mode === 'warm') shout('בול! לא נאכל כלום', '', true, 0, true);
    var say = SAY[got.grade];
    K.float(say[0] + (K.mode === 'play' && got.worth ? ' ' + nice(got.worth) : ''), hob.x, hob.y + hob.u * 0.52 - Math.max(30, hob.u * 0.3), say[1], Math.max(24, Math.min(40, hob.u * 0.34)));
    if (got.grade === 'gold') {
      K.throwBits('party', hob.x, hob.y - hob.u * 0.6, 60);
      [659, 880, 1109, 1319].forEach(function (f, i) { note(f, i * 0.07, 0.3, 'triangle', 0.13); });
    } else if (got.grade === 'burnt') {
      K.shake = 10;
      K.throwBits('smoke', hob.x, hob.y - hob.u * 0.5, 26);
      note(170, 0, 0.5, 'sawtooth', 0.07, 60);
    } else {
      note(got.grade === 'good' ? 784 : got.grade === 'fair' ? 523 : 330, 0, 0.22, 'triangle', 0.14);
    }
    if (navigator.vibrate) navigator.vibrate(got.grade === 'gold' ? [20, 40, 20] : 14);
    var miss = (got.off / 100).toFixed(2);
    if (cost || K.mode !== 'warm') shout(got.grade === 'burnt' ? 'יותר מדי זמן על האש' : got.off === 0 ? 'בדיוק!' : (got.late ? 'מאוחר ב-' : 'מוקדם ב-') + miss, '', false, 1200, true);
    hud();
  }
  // ---- the hand: a press takes the pot off; one that is held goes on with the press, and off when it is let go ----
  function press(what) {
    if (!game || (K.mode !== 'play' && K.mode !== 'warm')) return null;
    game.advance(Math.floor(K.steps(performance.now())));
    var done = game.press(what);
    if (done) {
      note(what ? 420 : 560, 0, 0.09, 'triangle', 0.13, what ? 560 : 840);
      if (navigator.vibrate) navigator.vibrate(12);
      if (!what && game.phase === 'heat') pulse = 0.6; // one of three
    }
    keys();
    return done;
  }
  var isHeld = function () { return Boolean(game) && game.pots[game.pot].hold; };
  function down() {
    if (!isHeld()) return press(0);
    held = true;
    press(1);
  }
  function up() {
    if (!held) return;
    held = false;
    press(0);
  }
  function hud() {
    if (put('points', nice(points))) again($('points'), 'up');
    put('stageName', 'שלב ' + (game ? game.pot + 1 : 1));
    put('left', 'מתוך ' + (game && K.mode === 'play' ? game.pots.length : R.LEVELS));
  }
  var key = $('lift').firstElementChild;
  key.addEventListener('pointerdown', function (event) { event.preventDefault(); down(); });
  // A click without a pointer: a screen reader's. It can't hold, so there the second click lets go.
  key.addEventListener('click', function (event) { if (event.detail === 0) { if (held) up(); else down(); } });
  ['pointerup', 'pointercancel'].forEach(function (name) { window.addEventListener(name, up); });
  $('game').addEventListener('contextmenu', function (event) { if (held) event.preventDefault(); });
  var SPACE = { ' ': 1, Enter: 1 };
  document.addEventListener('keyup', function (event) {
    if (!SPACE[event.key] || (K.mode !== 'play' && K.mode !== 'warm')) return;
    if (event.target === key) event.preventDefault(); // else it is a click as well
    up();
  });

  var exactly = function (n) { return (n / 100).toFixed(2); };
  return {
    title: 'שוקולד בול', once: 'משחק אחד ביום, אותו משחק לכולם.', emoji: '🍫', go: '',
    get over() { return won ? 'כל השלבים!' : 'נגמר השוקולד!'; },
    warmLow: true, warm: ['חימום: להוריד ב-6', ''],
    create: function (day, gentle) { return R.create(day, gentle, K.all); },
    warmDone: function () { return true; },
    layout: layout,
    reset: function () {
      game = K.play;
      begin();
      if (K.mode === 'count') prepare();
    },
    step: step,
    hud: hud,
    down: down,
    key: function (event) {
      if (!SPACE[event.key] || (event.target.closest && event.target.closest('button') && event.target !== key)) return;
      event.preventDefault();
      down();
    },
    result: function (g) {
      won = g.won;
      return { level: g.pot + 1, best: R.best(g), won: g.won, grades: g.results.map(function (r) { return r.grade; }) };
    },
    stats: function (r) { won = Boolean(r.won); return [['שלב', r.level], ['הכי קרוב, בשניות', exactly(r.best)]]; },
    boast: function (r) { return 'שוקולד בול: ' + nice(r.points) + ' נקודות, שלב ' + r.level + '\nהכי קרוב ליעד: ' + exactly(r.best) + ' שניות\n' + r.grades.map(function (g) { return DOTS[g]; }).join(''); },
    small: function (row) { return 'שלב ' + row.level; },
  };
};

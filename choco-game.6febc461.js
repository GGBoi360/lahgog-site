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
  var pot = K.picture('play/pot.webp'), stove = K.picture('play/stove.webp'), choc = K.picture('play/chocolate.webp'), dial = K.picture('play/dial.webp'), lid = K.picture('play/lid.webp'), bar = K.picture('play/bar.webp'), sweets = K.picture('play/pralines.webp');
  var STEAM = K.soft(96, [[0, 'rgba(255,250,246,.95)'], [0.45, 'rgba(255,246,240,.6)'], [1, 'rgba(255,244,238,0)']]);
  var WARM = K.soft(128, [[0, 'rgba(255,190,90,.9)'], [0.4, 'rgba(255,120,40,.4)'], [1, 'rgba(255,90,20,0)']]);
  var GRADES = ['gold', 'good', 'fair', 'poor', 'burnt'];
  var SAY = {
    gold: ['בול!', '#FFE27A'], good: ['כמעט בול', '#FFFFFF'], fair: ['לא רע', '#F1DDE8'], poor: ['רחוק', '#FFC2CE'], burnt: ['נשרף!', '#FF9DB0'],
  };
  var DOTS = { gold: '🟡', good: '🟤', fair: '🟠', poor: '⚪', burnt: '⚫' };
  // At which heat the chocolate looks like each of its pictures.
  var LOOKS = [20, 31, 40, 48, 57];
  var OPENS = 12; // steps until the lid is open again
  var spots = []; // the pots on the screen: {x, y, u}
  var watch = { x: 0, y: 0, r: 90 };
  var block = { x: 0, y: 0, w: 300, h: 35 }; // the bar
  var game = null;
  var jars = []; // what is drawn of each: bubbles, how far it is lifted
  var steam = [];
  var fire = 1, dark = 0, left = R.STORE, points = 0;
  var beat = -1; // the last second that ticked
  var pulse = 0, shut = false, called = 0, gasp = 0;
  var won = false;

  // ---- where everything is ----
  function layout() {
    W = K.W;
    H = K.H;
    place();
  }
  function place() {
    var many = game ? game.taken.length : 1;
    var small = W < 700;
    block.w = Math.min(W - 36, 440);
    block.h = (block.w * 124) / 1060;
    block.x = W / 2;
    block.y = H - (small ? 86 : 92) - block.h / 2;
    var head = small ? 118 : 104, foot = H - block.y + block.h / 2 + 34;
    var room = H - head - foot;
    var u = Math.min(W / 2.95, room / 4.5, 190);
    if (many === 2) u = Math.min(W / 5.75, u);
    var r = Math.min((room - u * 2.12) / 2.38, W * 0.32, 170);
    var y = H - foot - u * 1.12 - Math.max(0, room - u * 2.12 - r * 2.38) * 0.4;
    var apart = Math.min(W * 0.25, u * 1.75);
    spots = many === 2 ? [{ x: W / 2 - apart, y: y, u: u }, { x: W / 2 + apart, y: y, u: u }] : [{ x: W / 2, y: y, u: u }];
    watch = { x: W / 2, y: y - u * 1.02 - r * 1.08, r: r };
    K.U = u * (many === 2 ? 1.6 : 1.1);
    K.cx = W / 2;
    K.cy = y - u * 0.1;
    $('lift').children[1].hidden = many < 2;
    $('shout').style.setProperty('--low', Math.round(y + u * 0.82) + 'px'); // over the burner, above the flame
    $('lift').style.setProperty('--apart', many === 2 ? Math.round(spots[1].x - spots[0].x) + 'px' : '0px');
  }

  // ---- the pictures of one pot ----
  function sprite(image, sx, sw, sh, x, y, w, alpha) {
    if (!K.there(image) || alpha <= 0) return;
    pen.globalAlpha = alpha;
    pen.drawImage(image, sx, 0, sw, sh, x - w / 2, y - (w * sh) / sw / 2, w, (w * sh) / sw);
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
      pen.drawImage(K.LIGHT, x - tall * 0.34, y - tall, tall * 0.68, tall);
    }
    pen.globalAlpha = 1;
  }
  function chocolate(s, j, degrees, lift, burnt) {
    var w = s.u * (580 / 300), x = s.x, y = s.y - 0.44 * COS * s.u - lift;
    if (burnt) return sprite(choc, 5 * 580, 580, 420, x, y, w, 1);
    var n = 0;
    while (n < 3 && degrees > LOOKS[n + 1]) n++;
    var part = Math.max(0, Math.min(1, (degrees - LOOKS[n]) / (LOOKS[n + 1] - LOOKS[n])));
    sprite(choc, n * 580, 580, 420, x, y, w, 1);
    sprite(choc, (n + 1) * 580, 580, 420, x, y, w, part);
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
  function clockFace(x, y, r, it, seconds, text, got) {
    sprite(dial, 0, 640, 720, x, y - 0.12 * r, r * (640 / 280), 1);
    var face = pen.createRadialGradient(x - r * 0.2, y - r * 0.3, r * 0.1, x, y, r * 0.92);
    face.addColorStop(0, '#fffdf7');
    face.addColorStop(1, '#f6e3c6');
    pen.fillStyle = face;
    pen.beginPath();
    pen.arc(x, y, r * 0.885, 0, 7);
    pen.fill();
    // How much of the round has passed.
    pen.lineCap = 'butt';
    if (seconds > 0.02) {
      pen.strokeStyle = 'rgba(255,181,46,.5)';
      pen.lineWidth = r * 0.17;
      pen.beginPath();
      pen.arc(x, y, r * 0.795, -Math.PI / 2, turn(Math.min(11.99, seconds)));
      pen.stroke();
    }
    // The targets.
    it.targets.forEach(function (t) {
      pen.strokeStyle = '#e0304e';
      pen.lineWidth = r * 0.17;
      pen.beginPath();
      pen.arc(x, y, r * 0.795, turn(t) - 0.05, turn(t) + 0.05);
      pen.stroke();
    });
    pen.textAlign = 'center';
    pen.direction = 'ltr';
    for (var d = 0; d < 12; d++) {
      var a = turn(d);
      pen.strokeStyle = '#5a2c1a';
      pen.lineWidth = r * 0.024;
      pen.beginPath();
      pen.moveTo(x + Math.cos(a) * r * 0.87, y + Math.sin(a) * r * 0.87);
      pen.lineTo(x + Math.cos(a) * r * 0.76, y + Math.sin(a) * r * 0.76);
      pen.stroke();
      pen.fillStyle = it.targets.indexOf(d) >= 0 ? '#c81e4f' : '#5a2c1a';
      pen.font = '600 ' + r * 0.15 + 'px Fredoka, Rubik, sans-serif';
      pen.fillText(d, x + Math.cos(a) * r * 0.63, y + Math.sin(a) * r * 0.63 + r * 0.055);
    }
    // The hand, and the number it is at, large.
    var n = turn(seconds);
    pen.lineCap = 'round';
    pen.strokeStyle = '#c81e4f';
    pen.lineWidth = r * 0.045;
    pen.beginPath();
    pen.moveTo(x + Math.cos(n) * r * 0.5, y + Math.sin(n) * r * 0.5);
    pen.lineTo(x + Math.cos(n) * r * 0.86, y + Math.sin(n) * r * 0.86);
    pen.stroke();
    var size = r * (text.length > 3 ? 0.4 : 0.66) * (1 + pulse * 0.22);
    pen.fillStyle = got && got.grade === 'gold' ? '#b86a00' : '#43102a';
    pen.font = '600 ' + size + 'px Fredoka, Rubik, sans-serif';
    pen.fillText(text, x, y + size * 0.35);
  }
  /** The lid on its hinge at the left: 0 is open and out of the way, 1 is shut. */
  function cover(x, y, r, part) {
    if (part <= 0 || !K.there(lid)) return;
    var w = r * (600 / 280);
    pen.save();
    pen.translate(x - r * 1.04, y);
    pen.scale(Math.max(0.02, part), 1 + (1 - part) * 0.12);
    pen.translate(r * 1.04, 0);
    pen.drawImage(lid, -w / 2, -w / 2, w, w);
    pen.textAlign = 'center';
    pen.direction = 'ltr';
    pen.font = '600 ' + r * 0.7 + 'px Fredoka, Rubik, sans-serif';
    pen.fillStyle = 'rgba(255,236,170,.85)';
    pen.fillText('?', r * 0.012, r * 0.262);
    pen.fillStyle = '#5a3206';
    pen.fillText('?', 0, r * 0.247);
    pen.restore();
  }
  /** A target on a brass plate, which nothing hides. */
  function plate(x, y, r, target) {
    var w = r * 1.02, h = r * 0.42;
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
    pen.font = '600 ' + h * 0.72 + 'px Fredoka, Rubik, sans-serif';
    pen.fillText('יעד ' + target, x, y + h * 0.76);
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
    var order = game.taken.filter(Boolean).sort(function (a, b) { return a.at - b.at; });
    var it = game.pots[game.pot];
    var at = Math.min(it.open, order[0].at / 100), told = null;
    order.forEach(function (got, i) {
      var t = (on - OPENS - i * R.TURN * 2) / R.TURN;
      if (t <= 0) return;
      at += (got.at / 100 - at) * (calm.matches ? 1 : ease(t));
      if (t >= 1) { told = got; at = got.at / 100; tell(got); } else told = null;
    });
    return { at: at, got: told };
  }

  // ---- what is left of the bar ----
  function chocolateBar(dt) {
    var goal = left;
    if (block.now === undefined || calm.matches) block.now = goal;
    block.now += (goal - block.now) * Math.min(1, dt * 7);
    if (!K.there(bar)) return;
    var x = block.x - block.w / 2, y = block.y - block.h / 2;
    pen.globalAlpha = 0.42;
    pen.drawImage(bar, 1060, 0, 1060, 124, x, y, block.w, block.h);
    pen.globalAlpha = 1;
    // It is eaten from the left; its picture has 20 empty dots at each side.
    var gone = 20 + 1020 * (1 - block.now / R.STORE);
    if (block.now > 0.5) pen.drawImage(bar, gone, 0, 1060 - gone, 124, x + (gone / 1060) * block.w, y, block.w * (1 - gone / 1060), block.h);
    pen.textAlign = 'center';
    pen.direction = 'rtl';
    pen.font = '600 17px Fredoka, Rubik, sans-serif';
    pen.lineWidth = 4;
    pen.lineJoin = 'round';
    pen.strokeStyle = 'rgba(48,6,30,.85)';
    pen.fillStyle = left < 60 ? '#ffb3c1' : '#fff';
    var text = left ? 'נשארו ' + (block.now / 100).toFixed(2) + ' שניות של טעויות' : 'לא נשארו טעויות';
    pen.strokeText(text, block.x, y - 9);
    pen.fillText(text, block.x, y - 9);
  }

  // ---- steam ----
  function puffs(s, dt, thick) {
    s.wait = (s.wait || 0) - dt * (calm.matches ? 0 : 1);
    while (s.wait < 0) {
      s.wait += 0.22;
      steam.push({ of: s, x: (Math.random() - 0.5) * s.u * 1.1, y: 0, age: 0, life: 1.2, size: s.u * (0.3 + Math.random() * 0.3), drift: (Math.random() - 0.5) * s.u * 0.5, thick: thick });
    }
  }
  function drawSteam(dt) {
    steam = steam.filter(function (p) { return (p.age += dt) < p.life && spots.indexOf(p.of) >= 0; });
    steam.forEach(function (p) {
      var t = p.age / p.life;
      var size = p.size * (0.7 + t * 1.1);
      pen.globalAlpha = Math.sin(Math.PI * Math.min(1, t * 1.05)) * p.thick;
      pen.drawImage(STEAM, p.of.x + p.x * (1 - t * 0.4) + p.drift * t - size, p.of.y - p.of.u * (0.4 + t * 2.15) - size, size * 2, size * 2);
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
      if (game.pot !== before) fresh();
      if (said) news(said);
      if (K.mode === 'show' && game.phase === 'heat' && game.clock() >= game.pots[0].targets[0]) game.press(0);
    }
    K.canvas(dt);
    var it = game ? game.pots[game.pot] : null;
    var on = game && exact !== undefined ? game.on(exact) : 0;
    var heating = Boolean(game) && game.phase === 'heat';
    var showing = Boolean(game) && game.phase === 'show';
    var seconds = heating ? game.clock(exact) : 0;
    if (playing && heating) listen(it, seconds, on);
    pulse = Math.max(0, pulse - dt * 5);
    gasp = Math.max(0, gasp - dt);
    var still = playing && heating && shut && closed(it, seconds, on) >= 1; // the lid has landed
    dark += ((still ? 1 : 0) - dark) * Math.min(1, dt * (still ? 11 : 5));
    // The pot slides in while it rests, and out when it is done.
    var more = showing && game.left > 0 && game.pot < game.pots.length - 1;
    var long = game ? R.SHOW + (game.taken.length - 1) * R.TURN * 2 : 0;
    var enter = game && game.phase === 'rest' && !show && !calm.matches ? ease(1 - on / 34) : 0;
    var leave = more && !show && !calm.matches ? ease((on - long + 26) / 26) : 0;
    var slide = (enter - leave) * (W / 2 + K.U * 2);
    fire += ((heating || show ? 1 : 0.45) - fire) * Math.min(1, dt * 9);
    var told = playing && showing ? reveal(on) : null;
    spots.forEach(function (s, n) {
      var j = jars[n];
      if (!j) return;
      var got = game && game.taken[n];
      var burnt = Boolean(got) && got.grade === 'burnt' && showing;
      var degrees = !game ? 20 : !it.open ? 44 : heating || got ? 22 + 22 * Math.min(1, (got ? it.open : seconds) / it.open) : 22;
      j.lift += ((got && !burnt ? 1 : 0) - j.lift) * Math.min(1, dt * 9);
      var at = { x: s.x + slide, y: s.y, u: s.u };
      var up = j.lift * s.u * 0.34;
      sprite(stove, 0, 1000, 860, at.x, at.y + 0.2 * COS * s.u, s.u * 2.5, 1);
      pen.globalCompositeOperation = 'lighter';
      pool(WARM, at.x, at.y + s.u * 0.5, s.u * 1.5, 0.6, 0.42 * fire);
      pen.globalCompositeOperation = 'source-over';
      var burning = got ? 0.35 : fire;
      flames(at, now, burning, false);
      sprite(pot, 0, 1080, 900, at.x, at.y - 0.33 * COS * s.u - up, s.u * 2.7, 1);
      chocolate(at, j, degrees, up, burnt);
      flames(at, now, burning, true);
      boil(j, got ? 0 : degrees, dt, heating && playing && !shut);
      ember(at, now, burning, got);
      puffs(s, dt, heating && !got ? 0.3 : 0.12);
    });
    drawSteam(dt);
    if (playing && game) {
      var y = watch.y - hang(on), x = watch.x + slide;
      var text = told ? told.at.toFixed(2) : String(Math.floor(heating ? seconds : 0));
      clockFace(x, y, watch.r, it, told ? told.at : seconds, text, told && told.got);
      cover(x, y, watch.r, closed(it, seconds, on));
      if (it.targets.length === 1) plate(x, y + watch.r * 0.8, watch.r * 0.92, it.targets[0]);
      else spots.forEach(function (s, n) { plate(s.x + slide, s.y - s.u * 1.2 - hang(on), Math.max(56, s.u * 1.02), it.targets[n]); });
    }
    night();
    if (playing && game) chocolateBar(dt);
    if (K.mode === 'play' && game) flying(exact);
    K.drawBits(dt);
    K.drawWords(dt);
  }
  /** How far the lid is shut. */
  function closed(it, seconds, on) {
    if (game.phase === 'rest') return it.open ? 0 : 1;
    if (game.phase === 'show') return shut ? 1 - ease(on / OPENS) : 0;
    if (!shut) return 0;
    if (!it.open || calm.matches) return 1;
    var t = Math.min(1, ((seconds - it.open) / it.pace) * 8);
    return t * t;
  }
  /** The clock ticks while it is open; then the lid falls, everything goes quiet, and sometimes the flame talks. */
  function listen(it, seconds, on) {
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
        note(210, 0.09, 0.22, 'square', 0.13, 60);
        note(1900, 0.09, 0.07, 'triangle', 0.12, 700);
        K.shake = 11;
        gasp = 0.5;
        if (navigator.vibrate) navigator.vibrate(26);
        K.throwBits('spark', watch.x + watch.r * 0.8, watch.y, 16);
        if (K.mode === 'warm' || game.pot === 0) shout('ממשיכים לספור!', '', false, 1300, true);
      }
    }
    while (called < it.calls.length && on >= it.calls[called].at) {
      var call = it.calls[called];
      var side = called++ % 2 ? 1 : -1;
      gasp = 0.3;
      note(300 + call.say * 45, 0, 0.13, 'square', 0.045, 240 + call.say * 30);
      // Beside the clock, never over a target.
      K.float(String(call.say), W / 2 + side * Math.min(W * 0.33, watch.r * 1.75), watch.y + watch.r * ((called % 3) * 0.4 - 0.2), '#FFE27A', Math.max(46, watch.r * 0.6));
    }
  }
  /** The room goes dark around the flame. */
  function night() {
    if (dark < 0.01) return;
    var s = spots[0], y = s.y + s.u * 0.7;
    var g = pen.createRadialGradient(W / 2, y, s.u * 0.5, W / 2, y, Math.max(W, H) * 0.62);
    g.addColorStop(0, 'rgba(12,0,9,0)');
    g.addColorStop(0.45, 'rgba(12,0,9,.5)');
    g.addColorStop(1, 'rgba(8,0,6,.88)');
    pen.globalAlpha = dark;
    pen.fillStyle = g;
    pen.fillRect(-20, -20, W + 40, H + 40);
    pen.globalAlpha = 1;
  }
  /** The clock comes down on its hook after the target was read. */
  function hang(on) {
    if (game.phase !== 'rest' || K.mode !== 'play') return 0;
    return (1 - ease((on - 88) / 28)) * H * (calm.matches ? 2 : 0.8);
  }
  /** The flame itself, tending the fire. */
  function ember(s, now, power, got) {
    var big = s.u * 0.74 * (0.86 + 0.14 * power) * (1 + gasp * 0.4);
    var swing = calm.matches ? 0 : Math.sin(now / 95) * 0.025;
    var x = s.x + s.u * 0.02, y = s.y + s.u * 1.1;
    var look = gasp > 0 ? FACES.oh : got && got.told ? (got.grade === 'gold' || got.grade === 'good' ? FACES.joy : FACES.oh) : FACES.happy;
    pool(K.GLOW, x, y - big * 0.35, big * 0.95, 0.8, 0.5 * power);
    pen.globalAlpha = 1;
    pen.save();
    pen.translate(x, y);
    pen.scale(1 - swing, 1 + swing);
    if (K.there(look)) pen.drawImage(look, -big * 0.429, -big * 0.93, big * 0.857, big);
    pen.restore();
  }
  /** What came out of the pot goes to the points. */
  function flying(exact) {
    if (!K.there(sweets)) return;
    game.taken.forEach(function (got) {
      if (!got || !got.told) return;
      var t = (exact - got.told - 26) / 40, s = spots[got.jar];
      if (t >= 1) return;
      var p = calm.matches ? 0 : ease(t);
      var x = s.x + (W - (W < 700 ? 54 : Math.max(60, (W - 1040) / 2 + 70)) - s.x) * p, y = s.y - s.u * 0.55 + (96 - s.y + s.u * 0.55) * p - Math.sin(Math.PI * p) * 40;
      sprite(sweets, GRADES.indexOf(got.grade) * 200, 200, 180, x, y, Math.min(110, s.u * 1.05) * Math.min(1, (exact - got.told) / 9) * (1 - p * 0.6), 1);
    });
  }

  // ---- what happens ----
  function begin() {
    left = R.STORE;
    points = 0;
    block.now = undefined;
    fresh();
  }
  function fresh() {
    jars = (game ? game.taken : [null]).map(function () { return { bubbles: [], next: 0.4, lift: 0 }; });
    steam = [];
    beat = -1;
    called = 0;
    shut = false;
    place();
    if (game && K.mode === 'play') {
      var it = game.pots[game.pot];
      var tricks = {
        plain: game.pot === 1 ? '' : 'השעון ייסגר אחרי ' + it.open,
        noise: 'הלהבה תנסה לבלבל אתכם',
        tempo: it.pace > 1 ? 'השעון ממהר. סופרים בקצב שלו' : 'השעון מתעצל. סופרים בקצב שלו',
        two: 'שני סירים, שעון אחד',
        blind: 'בלי שעון בכלל',
      };
      shout(it.targets.join(' ו-') + ' שניות', tricks[it.trick], false, 1450);
    }
    keys();
  }
  function keys() {
    var row = $('lift');
    row.hidden = !(K.mode === 'play' || K.mode === 'warm') || !game;
    if (!game) return;
    Array.from(row.children).forEach(function (key, n) { key.disabled = game.phase !== 'heat' || Boolean(game.taken[n]); });
  }
  function news() { keys(); }
  /** The hand has stopped: how it came out, and what it cost. */
  function tell(got) {
    if (got.told) return;
    got.told = game.tick;
    left = got.after;
    points += got.worth;
    var s = spots[got.jar];
    var say = SAY[got.grade];
    K.float(say[0] + (K.mode === 'play' && got.worth ? ' ' + nice(got.worth) : ''), s.x, s.y - s.u * 1.0, say[1], Math.max(24, Math.min(40, s.u * 0.34)));
    var edge = block.x - block.w / 2 + block.w * (1 - got.after / R.STORE);
    if (got.grade === 'gold') {
      K.throwBits('party', s.x, s.y - s.u * 0.6, 60);
      [659, 880, 1109, 1319].forEach(function (f, i) { note(f, i * 0.07, 0.3, 'triangle', 0.13); });
    } else if (got.grade === 'burnt') {
      K.shake = 10;
      K.throwBits('smoke', s.x, s.y - s.u * 0.5, 26);
      note(170, 0, 0.5, 'sawtooth', 0.07, 60);
    } else {
      note(got.grade === 'good' ? 784 : got.grade === 'fair' ? 523 : 330, 0, 0.22, 'triangle', 0.14);
      // A bite is taken.
      note(190, 0.12, 0.07, 'square', 0.05, 90);
      K.throwBits('crumb', edge, block.y, Math.min(26, 6 + Math.round(got.off / 5)));
    }
    if (navigator.vibrate) navigator.vibrate(got.grade === 'gold' ? [20, 40, 20] : 14);
    var miss = (got.off / 100).toFixed(2);
    shout(got.grade === 'burnt' ? 'יותר מדי זמן על האש' : got.off === 0 ? 'בדיוק!' : (got.late ? 'מאוחר ב-' : 'מוקדם ב-') + miss, '', false, 1200, true);
    hud();
  }
  function press(n) {
    if (!game || (K.mode !== 'play' && K.mode !== 'warm')) return;
    game.advance(Math.floor(K.steps(performance.now())));
    if (!game.press(n)) return keys();
    note(560, 0, 0.09, 'triangle', 0.13, 840);
    if (navigator.vibrate) navigator.vibrate(12);
    keys();
  }
  function hud() {
    if (put('points', nice(points))) again($('points'), 'up');
    put('stageName', 'שלב ' + (game ? game.pot + 1 : 1));
    put('left', 'מתוך ' + R.LEVELS);
  }
  Array.from($('lift').children).forEach(function (key, n) {
    key.addEventListener('pointerdown', function (event) { event.preventDefault(); press(n); });
    key.addEventListener('click', function (event) { if (event.detail === 0) press(n); });
  });

  var exactly = function (n) { return (n / 100).toFixed(2); };
  return {
    title: 'שוקולד בול', once: 'משחק אחד ביום, אותו משחק לכולם.', emoji: '🍫', go: '',
    get over() { return won ? 'כל השלבים!' : 'נגמר השוקולד!'; },
    warmLow: true, warm: ['חימום: להוריד ב-6', ''],
    create: function (day, gentle) { return R.create(day, gentle); },
    warmDone: function () { return true; },
    layout: layout,
    reset: function () { game = K.play; begin(); },
    step: step,
    hud: hud,
    down: function (x) {
      if (spots.length === 1) return press(0);
      press(Math.abs(x - spots[0].x) < Math.abs(x - spots[1].x) ? 0 : 1);
    },
    key: function (event) {
      if (event.target.closest && event.target.closest('button')) return;
      if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); if (spots.length === 1) press(0); }
      if (event.key === '1' || event.key === 'ArrowLeft') press(0);
      if (event.key === '2' || event.key === 'ArrowRight') press(spots.length === 1 ? 0 : 1);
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

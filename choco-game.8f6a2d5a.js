/* eslint-disable */ // Written by tools/pages.mjs from content/app/choco-game.js: change it there.
// The daily chocolate game (R120): pots heat up, steam covers the thermometer, and each is lifted as near to its target as one
// can. The rules are in choco-rules.js, everything around the game in game-shell.js; the pot, the chocolate and the rest are
// pictures made by tools/cakes.mjs. What can be seen and heard of the chocolate (solid, melted, bubbles) always follows
// its heat in the same way, so whoever learns it can do without the thermometer.
window.LahgogGames.choco = function (K) {
  'use strict';
  var R = window.LahgogChoco;
  var $ = K.$, pen = K.pen, calm = K.calm, nice = K.nice, FACES = K.FACES, pool = K.pool, note = K.note, put = K.put, again = K.again, shout = K.shout;
  var SIN = K.SIN, COS = K.COS;
  var W = 0, H = 0;
  var pot = K.picture('play/pot.webp'), stove = K.picture('play/stove.webp'), choc = K.picture('play/chocolate.webp'), dial = K.picture('play/dial.webp'), sweets = K.picture('play/pralines.webp');
  var STEAM = K.soft(96, [[0, 'rgba(255,250,246,.95)'], [0.45, 'rgba(255,246,240,.6)'], [1, 'rgba(255,244,238,0)']]);
  var WARM = K.soft(128, [[0, 'rgba(255,190,90,.9)'], [0.4, 'rgba(255,120,40,.4)'], [1, 'rgba(255,90,20,0)']]);
  var POTS = {
    steady: '',
    faster: 'הפעם הוא מתחמם יותר ויותר מהר',
    knob: 'מישהו משחק עם האש',
    two: 'שני סירים, שני יעדים',
    blind: 'בלי מדחום בכלל',
  };
  var GRADES = ['gold', 'good', 'fair', 'poor', 'burnt'];
  var SAY = {
    gold: ['בול!', '#FFE27A'], good: ['כמעט בול', '#FFFFFF'], fair: ['לא רע', '#F1DDE8'], poor: ['רחוק', '#FFC2CE'], burnt: ['נשרף!', '#FF9DB0'],
  };
  var DOTS = { gold: '🟡', good: '🟤', fair: '🟠', poor: '⚪', burnt: '⚫' };
  // At which heat the chocolate looks like each of its pictures.
  var LOOKS = [20, 31, 40, 48, 57];
  var spots = []; // the pots on the screen: {x, y, u}
  var game = null;
  var jars = []; // what is drawn of each: bubbles, how far it is lifted, the needle
  var steam = [];
  var fire = 1;
  var turned = false;

  // ---- where everything is ----
  function layout() {
    W = K.W;
    H = K.H;
    place();
  }
  var trayAt = function (n) {
    var size = Math.min(W / 7.4, H * 0.082, 62);
    return [W / 2 + (n - 2.5) * size * 1.08, H - (W < 700 ? 122 : 116), size];
  };
  function place() {
    var many = game ? game.taken.length : 1;
    var head = W < 700 ? 142 : 128, foot = W < 700 ? 156 : 152;
    var u = Math.min(W / 2.95, (H - head - foot) / 3.3, 215);
    if (many === 2) u = Math.min(W / 5.75, u);
    var y = H - foot - u * 1.12 - (many === 2 ? Math.max(0, (H - head - foot - u * 3.3) * 0.3) : Math.max(0, (H - head - foot - u * 3.3) * 0.2));
    spots = many === 2 ? [{ x: W / 2 - Math.min(W * 0.25, u * 1.75), y: y, u: u }, { x: W / 2 + Math.min(W * 0.25, u * 1.75), y: y, u: u }] : [{ x: W / 2, y: y, u: u }];
    K.U = u * (many === 2 ? 1.6 : 1);
    K.cx = W / 2;
    K.cy = y - u * 0.1;
    var keys = $('lift').children;
    keys[1].hidden = many < 2;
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
  /** Degrees on the dial, 15 to 75, over 280 degrees of it. */
  var turn = function (degrees) { return ((Math.max(15, Math.min(75, degrees)) - 45) / 30) * 2.44; };
  function gauge(x, y, r, it, degrees, cover, got, small) {
    sprite(dial, 0, 640, 720, x, y - 0.12 * r, r * (640 / 280), 1);
    var face = pen.createRadialGradient(x - r * 0.2, y - r * 0.3, r * 0.1, x, y, r * 0.92);
    face.addColorStop(0, '#fffdf7');
    face.addColorStop(1, '#f6e3c6');
    pen.fillStyle = face;
    pen.beginPath();
    pen.arc(x, y, r * 0.885, 0, 7);
    pen.fill();
    pen.textAlign = 'center';
    pen.direction = 'ltr';
    pen.lineCap = 'round';
    // The target, as a wedge.
    var mark = turn(it.target) - Math.PI / 2;
    pen.strokeStyle = '#e0304e';
    pen.lineWidth = r * 0.13;
    pen.lineCap = 'butt';
    pen.beginPath();
    pen.arc(x, y, r * 0.8, mark - 0.055, mark + 0.055);
    pen.stroke();
    if (got) {
      // How far it was.
      var from = turn(got.at) - Math.PI / 2;
      pen.strokeStyle = got.grade === 'gold' ? '#ffc93f' : 'rgba(224,48,78,.35)';
      pen.lineWidth = r * 0.3;
      pen.beginPath();
      pen.arc(x, y, r * 0.55, Math.min(from, mark), Math.max(from, mark));
      pen.stroke();
    }
    for (var d = 15; d <= 75; d += small ? 5 : 2.5) {
      var a = turn(d) - Math.PI / 2, big = d % 10 === 0;
      pen.strokeStyle = '#5a2c1a';
      pen.lineWidth = r * (big ? 0.03 : 0.014);
      pen.beginPath();
      pen.moveTo(x + Math.cos(a) * r * 0.86, y + Math.sin(a) * r * 0.86);
      pen.lineTo(x + Math.cos(a) * r * (big ? 0.74 : 0.8), y + Math.sin(a) * r * (big ? 0.74 : 0.8));
      pen.stroke();
      if (big) {
        pen.fillStyle = '#5a2c1a';
        pen.font = '600 ' + r * 0.17 + 'px Fredoka, Rubik, sans-serif';
        pen.fillText(d, x + Math.cos(a) * r * 0.58, y + Math.sin(a) * r * 0.58 + r * 0.06);
      }
    }
    if (degrees !== null && cover < 1) {
      var n = turn(degrees) - Math.PI / 2;
      pen.globalAlpha = 1 - cover;
      pen.lineCap = 'round';
      pen.strokeStyle = 'rgba(60,20,20,.25)';
      pen.lineWidth = r * 0.06;
      pen.beginPath();
      pen.moveTo(x + r * 0.02, y + r * 0.04);
      pen.lineTo(x + Math.cos(n) * r * 0.72 + r * 0.02, y + Math.sin(n) * r * 0.72 + r * 0.04);
      pen.stroke();
      pen.strokeStyle = '#43102a';
      pen.lineWidth = r * 0.05;
      pen.beginPath();
      pen.moveTo(x - Math.cos(n) * r * 0.16, y - Math.sin(n) * r * 0.16);
      pen.lineTo(x + Math.cos(n) * r * 0.74, y + Math.sin(n) * r * 0.74);
      pen.stroke();
      pen.fillStyle = '#c81e4f';
      pen.beginPath();
      pen.arc(x, y, r * 0.09, 0, 7);
      pen.fill();
      pen.fillStyle = '#43102a';
      pen.font = '600 ' + r * 0.27 + 'px Fredoka, Rubik, sans-serif';
      pen.fillText((got ? got.at.toFixed(1) : Math.floor(degrees)) + '°', x, y + r * 0.56);
      pen.globalAlpha = 1;
    }
  }
  /** The target on a brass plate: the steam never hides it. */
  function plate(x, y, r, it) {
    var w = r * 1.24, h = r * 0.42;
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
    pen.font = '600 ' + h * 0.68 + 'px Fredoka, Rubik, sans-serif';
    pen.fillText('יעד ' + it.target + '°', x, y + h * 0.75);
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

  // ---- steam: enough of it hides the thermometer ----
  function puffs(s, dt, cover, thin) {
    s.wait = (s.wait || 0) - dt * (calm.matches ? 0 : 1);
    while (s.wait < 0) {
      s.wait += cover > 0 ? 0.045 : 0.22;
      steam.push({ of: s, x: (Math.random() - 0.5) * s.u * 1.1, y: 0, age: 0, life: cover > 0 ? 1.5 : 1.2, size: s.u * (0.3 + Math.random() * 0.3), drift: (Math.random() - 0.5) * s.u * 0.5, thick: cover > 0 ? 0.62 : thin });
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
    if (game !== K.play) { game = K.play; fresh(); }
    if (game && exact !== undefined) {
      var before = game.pot;
      var had = game.results.length;
      var said = game.advance(Math.floor(exact));
      if (game.results.length > had) game.results.slice(had).forEach(tell);
      if (game.pot !== before) fresh();
      if (said) news(said);
      if (K.mode === 'show' && game.phase === 'heat' && game.on() >= game.pots[0].jars[0].due) game.press(0);
      knob();
    }
    K.canvas(dt);
    var show = K.mode === 'show' || K.mode === 'over';
    var plan = game ? game.pots[game.pot] : null;
    var on = game && exact !== undefined ? game.on(exact) : 0;
    // The pot slides in while it rests, and out when it is done.
    var enter = game && game.phase === 'rest' && !show && !calm.matches ? ease(1 - on / 34) : 0;
    var leave = game && game.phase === 'show' && !show && !calm.matches && game.pot < game.pots.length - 1 ? ease((on - R.SHOW + 26) / 26) : 0;
    var slide = enter * (W / 2 + K.U * 2) - leave * (W / 2 + K.U * 2);
    var heating = game && game.phase === 'heat';
    fire += ((heating || show ? power() : 0.45) - fire) * Math.min(1, dt * 9);
    spots.forEach(function (s, n) {
      var it = plan ? plan.jars[n] : null;
      var j = jars[n];
      if (!j) return;
      var got = game && game.taken[n];
      var degrees = !game ? 20 : got ? got.at : heating ? game.heat(n, exact) : it.from;
      j.lift += ((got && !(got.grade === 'burnt') ? 1 : 0) - j.lift) * Math.min(1, dt * 9);
      var at = { x: s.x + slide, y: s.y, u: s.u };
      var up = j.lift * s.u * 0.34;
      sprite(stove, 0, 1000, 860, at.x, at.y + 0.2 * COS * s.u, s.u * 2.5, 1);
      pen.globalCompositeOperation = 'lighter';
      pool(WARM, at.x, at.y + s.u * 0.5, s.u * 1.5, 0.6, 0.42 * fire);
      pen.globalCompositeOperation = 'source-over';
      var burning = got ? 0.35 : fire;
      flames(at, now, burning, false);
      chocolateIn(at, j, degrees, up, got && got.grade === 'burnt');
      flames(at, now, burning, true);
      boil(j, got ? 0 : degrees, dt, heating && !show);
      ember(at, now, burning, got);
    });
    // The thermometers and what hides them.
    if (!show && game) {
      spots.forEach(function (s, n) {
        var it = plan.jars[n], got = game.taken[n];
        var r = s.u * (spots.length === 2 ? 0.66 : 0.56);
        // It comes down on its hook after the pot's title was read.
        var x = s.x + slide, y = s.y - s.u * 1.2 - r * 0.98 - hang(on);
        var cover = got || game.phase !== 'heat' ? (plan.trick === 'blind' && !got ? 1 : 0) : Math.max(0, Math.min(1, (on - it.hide) / 22));
        gauge(x, y, r, it, got ? got.at : game.phase === 'heat' ? game.heat(n, exact) : it.from, cover, got, spots.length === 2 && W < 700);
        s.cover = cover;
        puffs(s, dt, got ? 0 : cover, heating && !got ? 0.3 : 0.12);
        if (calm.matches && cover > 0) { for (var i = 0; i < 9; i++) { pen.globalAlpha = cover * 0.9; pen.drawImage(STEAM, x + Math.cos(i * 0.7) * r * 0.55 - r * 0.8, y + Math.sin(i * 0.7) * r * 0.55 - r * 0.8, r * 1.6, r * 1.6); } pen.globalAlpha = 1; }
      });
    } else spots.forEach(function (s) { puffs(s, dt, 0, 0.26); });
    drawSteam(dt);
    if (!show && game) spots.forEach(function (s, n) { var r = s.u * (spots.length === 2 ? 0.66 : 0.56); plate(s.x + slide, s.y - s.u * 1.2 - r * 0.32 - hang(on), r, plan.jars[n]); });
    if (K.mode === 'play' && game) tray(exact);
    K.drawBits(dt);
    K.drawWords(dt);
  }
  function hang(on) {
    if (game.phase !== 'rest' || K.mode !== 'play') return 0;
    var t = ease((on - 76) / 28);
    return (1 - t) * H * (calm.matches ? 2 : 0.75);
  }
  var ease = function (t) { return t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t); };
  function chocolateIn(s, j, degrees, up, burnt) {
    sprite(pot, 0, 1080, 900, s.x, s.y - 0.33 * COS * s.u - up, s.u * 2.7, 1);
    chocolate(s, j, degrees, up, burnt);
  }
  /** The flame itself, tending the fire: startled when somebody turns the knob. */
  function ember(s, now, power_, got) {
    var startled = turned && game && game.phase === 'heat' && game.on() - game.pots[game.pot].jars[0].turn < 55;
    var big = s.u * 0.74 * (0.86 + 0.14 * power_) * (startled ? 1.25 : 1);
    var beat = calm.matches ? 0 : Math.sin(now / 95) * 0.025;
    var x = s.x + s.u * 0.02, y = s.y + s.u * 1.1;
    var look = got ? (got.grade === 'gold' || got.grade === 'good' ? FACES.joy : FACES.oh) : startled ? FACES.oh : FACES.happy;
    pool(K.GLOW, x, y - big * 0.35, big * 0.95, 0.8, 0.5 * power_);
    pen.globalAlpha = 1;
    pen.save();
    pen.translate(x, y);
    pen.scale(1 - beat, 1 + beat);
    if (K.there(look)) pen.drawImage(look, -big * 0.429, -big * 0.93, big * 0.857, big);
    pen.restore();
  }
  function power() {
    if (!game || game.phase !== 'heat') return 1;
    var p = game.pots[game.pot], j = p.jars[0];
    if (p.trick === 'faster') return 0.7 + 0.7 * Math.min(1, game.on() / j.due);
    return j.turn && game.on() > j.turn ? (j.knob > 1 ? 1.75 : 0.35) : 1;
  }
  function tray(exact) {
    if (!K.there(sweets)) return;
    for (var n = 0; n < 6; n++) {
      var at = trayAt(n), got = game.results[n];
      sprite(sweets, 5 * 200, 200, 180, at[0], at[1], at[2] * 1.12, got ? 0 : 0.9);
      if (!got) continue;
      var since = (exact - got.when) / 26;
      var t = calm.matches ? 1 : ease(since);
      var s = spots[Math.min(got.jar, spots.length - 1)];
      var fly = game.pot === got.pot && t < 1;
      var x = fly ? s.x + (at[0] - s.x) * t : at[0], y = fly ? s.y - s.u * 0.6 + (at[1] - s.y + s.u * 0.6) * t - Math.sin(Math.PI * t) * s.u * 0.7 : at[1];
      sprite(sweets, GRADES.indexOf(got.grade) * 200, 200, 180, x, y, at[2] * 1.12 * (fly ? 1.7 - 0.7 * t : 1), 1);
    }
  }

  // ---- what happens ----
  function fresh() {
    jars = (game ? game.taken : [null]).map(function () { return { bubbles: [], next: 0.4, lift: 0 }; });
    turned = false;
    steam = [];
    place();
    if (game && K.mode === 'play') {
      var p = game.pots[game.pot];
      shout('סיר ' + (game.pot + 1), p.trick === 'steady' ? 'מורידים מהאש ב-' + p.jars[0].target + ' מעלות' : POTS[p.trick], false, 1300);
    }
    keys();
  }
  function keys() {
    var row = $('lift');
    row.hidden = !(K.mode === 'play' || K.mode === 'warm') || !game;
    if (!game) return;
    Array.from(row.children).forEach(function (key, n) { key.disabled = game.phase !== 'heat' || Boolean(game.taken[n]); });
  }
  function knob() {
    var j = game.pots[game.pot].jars[0];
    if (turned || !j.turn || game.phase !== 'heat' || game.on() < j.turn) return;
    turned = true;
    K.shake = 5;
    if (j.knob > 1) { note(140, 0, 0.45, 'sawtooth', 0.06, 520); K.throwBits('spark', spots[0].x, spots[0].y + spots[0].u * 0.7, 26); }
    else { note(420, 0, 0.5, 'sine', 0.07, 90); K.throwBits('smoke', spots[0].x, spots[0].y + spots[0].u * 0.7, 8); }
    shout(j.knob > 1 ? 'האש התחזקה!' : 'האש נחלשה!', '', false, 900, true);
  }
  function news(what) {
    keys();
    if (what === 'heat') note(330, 0, 0.16, 'triangle', 0.1, 660);
  }
  /** One came off the fire, or burnt on it. */
  function tell(got) {
    got.when = game.tick;
    // The steam goes at once: now one may look.
    steam.forEach(function (p) { if (p.of === spots[got.jar]) p.life = Math.min(p.life, p.age + 0.22); });
    keys();
    if (K.mode === 'show') return;
    var s = spots[got.jar] || spots[0];
    var say = SAY[got.grade];
    var size = Math.max(24, Math.min(40, s.u * 0.3));
    K.float(say[0] + (K.mode === 'play' && got.worth ? ' ' + nice(got.worth) : ''), s.x, s.y - s.u * 0.75, say[1], size);
    if (got.grade === 'gold') {
      K.throwBits('party', s.x, s.y - s.u * 0.6, 60);
      [659, 880, 1109, 1319].forEach(function (f, i) { note(f, i * 0.07, 0.3, 'triangle', 0.13); });
    } else if (got.grade === 'burnt') {
      K.shake = 10;
      K.throwBits('smoke', s.x, s.y - s.u * 0.5, 26);
      note(170, 0, 0.5, 'sawtooth', 0.07, 60);
    } else note(got.grade === 'good' ? 784 : 523, 0, 0.22, 'triangle', 0.14);
    if (navigator.vibrate) navigator.vibrate(got.grade === 'gold' ? [20, 40, 20] : 14);
    if (game.taken.indexOf(null) < 0 && game.taken.length === 1 && got.grade !== 'burnt') {
      shout(got.off === 0 ? 'בדיוק!' : got.off.toFixed(1) + '°' + (got.over ? ' יותר מדי' : ' פחות מדי'), '', false, 1500, true); // the dial shows how hot
    }
    hud();
  }
  function press(n) {
    if (!game || (K.mode !== 'play' && K.mode !== 'warm')) return;
    var had = game.results.length;
    game.advance(Math.floor(K.steps(performance.now())));
    game.results.slice(had).forEach(tell);
    var got = game.press(n);
    if (got) tell(got);
  }
  function hud() {
    if (put('points', nice(game ? game.points : 0))) again($('points'), 'up');
    put('stageName', 'סיר ' + (game ? game.pot + 1 : 1));
    put('left', 'מתוך 5');
  }
  Array.from($('lift').children).forEach(function (key, n) {
    key.addEventListener('pointerdown', function (event) { event.preventDefault(); press(n); });
    key.addEventListener('click', function (event) { if (event.detail === 0) press(n); });
  });

  var mean = function (n) { return n.toFixed(1) + '°'; };
  return {
    title: 'שוקולד בול', once: 'חמישה סירים, משחק אחד ביום, אותו משחק לכולם.', emoji: '🍫', go: '', over: 'השוקולד מוכן!',
    warmLow: true, warm: ['חימום, בלי נקודות', 'מורידים מהאש כשהמחט מגיעה ליעד'],
    create: function (day, gentle) { return R.create(day, gentle); },
    warmDone: function () { return true; },
    layout: layout,
    reset: function () { game = K.play; fresh(); },
    step: step,
    hud: hud,
    down: function (x, y) {
      if (spots.length === 1) return press(0);
      press(Math.abs(x - spots[0].x) < Math.abs(x - spots[1].x) ? 0 : 1);
    },
    key: function (event) {
      if (event.target.closest && event.target.closest('button')) return;
      if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); if (spots.length === 1) press(0); }
      if (event.key === '1' || event.key === 'ArrowLeft') press(0);
      if (event.key === '2' || event.key === 'ArrowRight') press(spots.length === 1 ? 0 : 1);
    },
    result: function (g) { return { off: R.off(g), gold: g.results.filter(function (r) { return r.grade === 'gold'; }).length, grades: g.results.map(function (r) { return r.grade; }) }; },
    stats: function (r) { return [['סטייה ממוצעת', mean(r.off)], ['בול', r.gold + ' מתוך 6']]; },
    boast: function (r) { return 'שוקולד בול: ' + nice(r.points) + ' נקודות, סטייה של ' + mean(r.off) + ' בממוצע\n' + r.grades.map(function (g) { return DOTS[g]; }).join(''); },
    small: function (row) { return mean(row.candles / 10); },
  };
};

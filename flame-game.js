/* eslint-disable */ // Written by tools/pages.mjs from content/app/flame-game.js: change it there.
// The flame game on the screen (/game): the cake, the candles, the flame's jumps and the day's result. The rules are in
// flame-rules.js. One finished game a day; the result, and the presses it was made of, stay in this browser (localStorage).
(function () {
  'use strict';
  var F = window.LahgogFlame;
  var SIGNS = window.LAHGOG_SIGNS;
  var $ = function (id) { return document.getElementById(id); };
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var scene = $('scene');
  var flame = $('flame');
  var fake = $('fake');
  var PLACE = 'lahgog.flame';
  var FIRST = Date.UTC(2026, 11, 30); // day 1

  // ---- the day: Israel's, so that friends anywhere have the same one ----
  function clockInIsrael() {
    var parts = {};
    new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Jerusalem', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' })
      .formatToParts(new Date()).forEach(function (p) { parts[p.type] = +p.value; });
    return { day: Math.round((Date.UTC(parts.year, parts.month - 1, parts.day) - FIRST) / 86400000) + 1, left: 86400 - parts.hour * 3600 - parts.minute * 60 - parts.second };
  }
  var today = clockInIsrael().day;
  function kept() { try { return JSON.parse(localStorage.getItem(PLACE) || 'null'); } catch (_e) { return null; } }
  function keep(result) { try { localStorage.setItem(PLACE, JSON.stringify(result)); } catch (_e) { /* private mode: the result shows until the page closes */ } }
  var word = function (n) { return n === 1 ? 'נר' : 'נרות'; };

  // ---- the drawings ----
  var TALL = [92, 116, 100, 128, 104, 120, 90];
  var puff = function (inner) { return '<g filter="url(#puff)">' + inner + '</g>'; };
  var thin = function (inner) { return '<g filter="url(#puffThin)">' + inner + '</g>'; };
  var pearls = '';
  for (var i = 0; i < 17; i++) pearls += '<circle cx="' + (26 + i * 33) + '" cy="142" r="11"/>';
  $('cake').innerHTML = '<svg viewBox="0 0 580 176">' +
    puff('<ellipse cx="290" cy="156" rx="288" ry="18" fill="var(--s3)"/>') +
    puff('<path d="M18 30H562V132Q562 152 542 152H38Q18 152 18 132Z" fill="var(--s2)"/>') +
    '<path d="M18 92H562" stroke="var(--s3)" stroke-width="13"/><path d="M18 100H562" stroke="var(--s4)" stroke-opacity=".35" stroke-width="3"/>' +
    puff('<path d="M8 34Q8 8 40 8H540Q572 8 572 34V58Q572 76 556 76 541 76 540 60 538 48 528 50 518 52 518 66 517 90 500 90 484 90 482 68 480 54 468 56 456 58 455 70 452 84 438 82 424 80 423 64 420 50 408 52 396 54 396 78 394 100 376 100 358 100 357 74 354 54 342 56 331 58 330 68 326 82 312 80 299 78 298 64 296 50 284 52 272 54 272 82 270 104 252 104 234 104 233 76 230 56 218 57 206 58 205 68 202 80 189 79 176 78 175 62 172 50 160 52 149 54 148 74 146 94 129 94 112 94 111 70 108 54 97 55 86 56 85 66 82 78 69 77 56 76 55 62 52 50 42 53 34 56 33 66 30 78 20 76 8 74 8 58Z" fill="var(--s1)"/>') +
    '<path d="M40 22H300" stroke="#fff" stroke-opacity=".55" stroke-width="7" stroke-linecap="round"/>' + thin('<g fill="var(--s3)">' + pearls + '</g>') + '</svg>';
  var BERRY = '<svg viewBox="0 0 64 64">' + puff('<path d="M32 62C14 54 5 38 7 25 9 13 23 12 32 17 41 12 55 13 57 25 59 38 50 54 32 62Z" fill="#E8374F"/>') +
    '<path d="M19 29V32M32 27V30M45 29V32M25 40V43M39 40V43M32 50V53" stroke="#FFD9A8" stroke-width="3" stroke-linecap="round"/>' + thin('<path d="M32 19 18 17 26 11 25 2 32 8 39 2 38 11 46 17Z" fill="#6FA04A"/>') + '</svg>';
  $('berries').innerHTML = F.HIDES.map(function () { return '<div>' + BERRY + '</div>'; }).join('');
  flame.innerHTML = SIGNS.spark;
  fake.innerHTML = '<svg viewBox="-22 -48 44 50"><path d="M0-44C9-32 20-28 20-14 20-4 11 0 0 0-11 0-20-4-20-14-20-28-9-32 0-44Z" fill="var(--s3)" stroke="var(--s4)" stroke-width="2.4" stroke-dasharray="5 4"/></svg>';
  var LIGHT = '<svg class="light" viewBox="-14 -34 28 36"><path d="M0-32C6-23 12-20 12-10 12-3 7 0 0 0-7 0-12-3-12-10-12-20-6-23 0-32Z" fill="url(#fire)"/><path d="M0-19C3-15 6-13 6-8 6-4 3-2 0-2-3-2-6-4-6-8-6-13-3-15 0-19Z" fill="#FFF3D0"/></svg>';
  var candles = TALL.map(function (_tall, n) {
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'gc';
    button.setAttribute('aria-label', 'נר ' + (n + 1));
    button.innerHTML = '<span class="stick"></span>' + LIGHT;
    button.addEventListener('pointerdown', function (event) { event.preventDefault(); press(n); });
    // Without a pointer (a keyboard's Enter, a screen reader's tap) there is only a click.
    button.addEventListener('click', function (event) { if (event.detail === 0) press(n); });
    $('candles').appendChild(button);
    return button;
  });

  // ---- where everything stands ----
  var wide = 0, scale = 1, top = 0;
  function measure() {
    wide = scene.clientWidth;
    scale = Math.min(1, wide / 560);
    var cake = $('cake').getBoundingClientRect();
    top = cake.top - scene.getBoundingClientRect().top + cake.height * 0.1;
    candles.forEach(function (el, n) {
      el.style.left = at(n)[0] + 'px';
      el.style.width = wide * 0.13 + 'px';
      el.style.bottom = scene.clientHeight - top - 5 + 'px';
      el.style.setProperty('--tall', TALL[n] * (0.55 + 0.45 * scale) + 'px');
    });
    Array.from($('berries').children).forEach(function (el, n) {
      el.style.left = at(F.HIDES[n])[0] + 'px';
      el.style.top = top + 'px';
    });
    draw();
  }
  /** Where the flame's foot is on a candle, or behind a strawberry. */
  function at(place) {
    var x = wide * (0.5 + (place - 3) * 0.133);
    return [x, place % 1 ? top - 5 : top - TALL[place] * (0.55 + 0.45 * scale) - 2];
  }
  function between(a, b, t, high) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(Math.PI * t) * high];
  }

  // ---- the game ----
  var game = null;
  var mode = 'still'; // still, warm (three candles, no clock), count, play, paused, done
  var began = 0; // when step 0 was
  var stopped = 0;
  var asked = 0;
  var steps = function (now) { return Math.max(0, (now - began) * F.RATE / 1000); };

  function draw(exact) {
    if (!wide) return;
    var hop = game ? game.hop : null;
    var spot = at(3), size = 1, squash = 0, lean = 0, other = null;
    if (hop && exact !== undefined) {
      var high = 34 + 40 * scale;
      var t = exact;
      var a = at(hop.from), b = at(hop.to);
      var part = function (from, to) { return Math.max(0, Math.min(1, (t - from) / (to - from))); };
      if (t < hop.start) spot = a;
      else if (t >= hop.land) {
        spot = b;
        squash = Math.max(0, 1 - (t - hop.land) / 9);
        other = hop.trick === 'double' ? at(hop.other) : null;
      } else if (hop.trick === 'feint') {
        var near = between(a, at(hop.other), 0.72, high);
        spot = t < hop.turn ? between(a, at(hop.other), part(hop.start, hop.turn) * 0.72, high) : between(near, b, part(hop.turn, hop.land), high * 0.6);
        lean = (t < hop.turn ? at(hop.other)[0] - a[0] : b[0] - near[0]) > 0 ? 1 : -1;
      } else if (hop.trick === 'hide') {
        var berry = at(hop.other);
        spot = t < hop.turn ? between(a, berry, part(hop.start, hop.turn), high) : t < hop.out ? berry : between(berry, b, part(hop.out, hop.land), high);
        size = t < hop.turn ? 1 - 0.45 * part(hop.start, hop.turn) : t < hop.out ? 0.55 : 0.55 + 0.45 * part(hop.out, hop.land);
      } else {
        spot = between(a, b, part(hop.start, hop.land), high);
        lean = b[0] > a[0] ? 1 : -1;
        if (hop.trick === 'double') other = between(a, at(hop.other), part(hop.start, hop.land), high);
      }
      if (calm.matches) {
        // Without the flying: it goes out and lights up where it lands (or behind its strawberry).
        var there = t < hop.start ? a : hop.trick === 'hide' && t < hop.out && t >= hop.turn ? at(hop.other) : t >= hop.land ? b : null;
        flame.style.opacity = there ? 1 : 0;
        spot = there || spot;
        if (t < hop.land) other = null;
        lean = squash = 0;
      }
      flame.classList.toggle('behind', hop.trick === 'hide' && t >= hop.turn - 3 && t < hop.out + 4);
    } else flame.style.opacity = '';
    var s = size * (0.72 + 0.28 * scale);
    flame.style.transform = 'translate(' + spot[0].toFixed(1) + 'px,' + spot[1].toFixed(1) + 'px) rotate(' + lean * 9 + 'deg) scale(' + (s * (1 + squash * 0.16)).toFixed(3) + ',' + (s * (1 - squash * 0.2)).toFixed(3) + ')';
    fake.style.visibility = other ? 'visible' : 'hidden';
    if (other) fake.style.transform = 'translate(' + other[0].toFixed(1) + 'px,' + other[1].toFixed(1) + 'px) scale(' + s.toFixed(3) + ')';
  }
  var shown = {};
  function put(id, text) {
    if (shown[id] === text) return;
    shown[id] = text;
    $(id).textContent = text;
  }
  function board() {
    var score = mode === 'warm' || !game ? 0 : game.score;
    var left = mode === 'warm' || !game ? F.LENGTH : game.left;
    put('score', String(score));
    put('scoreWord', word(score));
    put('clock', String(Math.ceil(left / F.RATE)));
    $('fuse').style.transform = 'scaleX(' + (left / F.LENGTH).toFixed(4) + ')';
    scene.parentNode.classList.toggle('late', left < 5 * F.RATE);
    candles.forEach(function (el, n) { el.classList.toggle('lit', Boolean(game && game.lit[n])); });
  }
  function frame(now) {
    asked = 0;
    if (mode !== 'play' && mode !== 'warm') return;
    var exact = steps(now);
    game.advance(Math.floor(exact));
    draw(exact);
    board();
    if (game.over) return mode === 'warm' ? warm() : finish();
    asked = requestAnimationFrame(frame);
  }
  function go() { if (!asked) asked = requestAnimationFrame(frame); }
  function again(el, name) {
    el.classList.remove(name);
    void el.offsetWidth;
    el.classList.add(name);
  }
  function press(n) {
    if (mode !== 'play' && mode !== 'warm') return;
    var now = performance.now();
    game.advance(Math.floor(steps(now)));
    var what = game.press(n);
    if (!what) return;
    if (what === 'miss') {
      again(candles[n], 'no');
      setTimeout(function () { candles[n].classList.remove('no'); }, 350);
      if (mode === 'play') again($('cost'), 'show');
    } else {
      again(candles[n], 'yes');
      again(flame, 'caught');
      if (navigator.vibrate) navigator.vibrate(12);
      if (what === 'cake') {
        candles.forEach(function (el) { again(el, 'whole'); });
        say('עוגה שלמה!');
      }
      if (mode === 'warm') {
        if (game.score === 3) return count();
        say(game.score === 1 ? 'ככה בדיוק. עוד שניים.' : 'ועוד אחד.');
      }
    }
    board();
  }
  var hush;
  function say(text, stay) {
    $('tell').textContent = text;
    clearTimeout(hush);
    if (!stay) hush = setTimeout(function () { $('tell').textContent = ''; }, 1200);
  }
  function panel(id) {
    $('panel').hidden = !id;
    ['intro', 'pause', 'end'].forEach(function (name) { $(name).hidden = name !== id; });
  }
  function begin(day) {
    game = F.create(day);
    began = performance.now();
    shown = {};
    board();
    go();
  }
  function warm() {
    mode = 'warm';
    begin(0);
    say('חימום: לוחצים על הנר שהלהבה עומדת עליו.', true);
  }
  /** Three, two, one: then the day's game. */
  function count() {
    mode = 'count';
    game = null;
    draw();
    board();
    var n = 3;
    (function tick() {
      if (mode !== 'count') return;
      if (n) {
        say(String(n--), true);
        setTimeout(tick, 600);
        return;
      }
      say('');
      today = clockInIsrael().day;
      mode = 'play';
      begin(today);
    })();
  }
  function finish() {
    mode = 'done';
    var before = kept();
    var result = {
      day: today, score: game.score, cakes: game.cakes, best: game.best, misses: game.misses, log: game.log,
      days: before && before.day === today - 1 ? before.days + 1 : 1,
      top: Math.max(game.score, before ? before.top : 0),
      record: Boolean(before && game.score > before.top),
    };
    keep(result);
    fake.style.visibility = 'hidden';
    say('');
    setTimeout(function () {
      show(result, true);
      game = null;
      draw();
    }, 700);
  }
  var shownResult = null;
  function show(result, fresh) {
    shownResult = result;
    scene.parentNode.classList.remove('late');
    $('endScore').textContent = String(result.score);
    $('endWord').textContent = word(result.score);
    var more = [];
    if (result.record) more.push('שיא חדש שלכם!');
    if (result.cakes) more.push(result.cakes === 1 ? 'עוגה שלמה אחת.' : result.cakes + ' עוגות שלמות.');
    if (result.best > 2) more.push(result.best + ' ברצף בלי טעות.');
    if (result.days > 1) more.push('יום ' + result.days + ' ברציפות.');
    $('endMore').textContent = more.join(' ');
    $('endMore').hidden = !more.length;
    panel('end');
    countdown();
    if (fresh) {
      $('share').focus({ preventScroll: true });
      if (window.LahgogBurst && result.score > 0) {
        var box = $('panel').getBoundingClientRect();
        window.LahgogBurst(box.left + box.width / 2, box.top + 20, 30);
      }
    }
  }
  function countdown() {
    var now = clockInIsrael();
    if (now.day !== today && mode === 'done') {
      // Midnight passed while the page was open: there is a new game.
      today = now.day;
      mode = 'still';
      game = null;
      draw();
      board();
      dared();
      return panel('intro');
    }
    var two = function (n) { return (n < 10 ? '0' : '') + n; };
    $('next').textContent = Math.floor(now.left / 3600) + ':' + two(Math.floor(now.left / 60) % 60) + ':' + two(now.left % 60);
    setTimeout(countdown, 1000);
  }

  // ---- sharing ----
  function message() {
    var result = kept() || shownResult;
    return 'לחגוג, יום ' + result.day + ' 🔥 ' + result.score + ' ' + word(result.score) + '\nתצליחו יותר?\nhttps://lahgog.app/game#' + result.day + '-' + result.score;
  }
  $('share').addEventListener('click', function () {
    var url = 'https://wa.me/?text=' + encodeURIComponent(message());
    var desktop = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    var tab = desktop ? window.open(url, '_blank') : null;
    if (tab) tab.opener = null;
    else window.location.href = url;
  });
  $('copy').addEventListener('click', function () {
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(message()).then(function () { $('copy').textContent = 'הועתק'; });
  });

  // ---- starting, stopping ----
  $('start').addEventListener('click', function () {
    panel(null);
    scene.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });
    if (kept()) count();
    else warm();
  });
  function stop() {
    if (mode !== 'play') return;
    mode = 'paused';
    stopped = performance.now();
    game.advance(Math.floor(steps(stopped)));
    panel('pause');
  }
  $('resume').addEventListener('click', function () {
    if (mode !== 'paused') return;
    began += performance.now() - stopped;
    mode = 'play';
    panel(null);
    go();
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); });
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') return stop();
    var n = +event.key;
    if (n >= 1 && n <= F.CANDLES && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey) press(n - 1);
  });

  // ---- the page opens ----
  /** A friend's link says how many they lit; only on the same day is it the same game. */
  function dared() {
    var dare = /^#(\d{1,5})-(\d{1,3})$/.exec(location.hash);
    var now = Boolean(dare) && +dare[1] === today;
    if (now) $('dare').textContent = 'חברים שלכם הדליקו היום ' + dare[2] + ' ' + word(+dare[2]) + '. תצליחו יותר?';
    $('dare').hidden = !now;
  }
  dared();
  window.addEventListener('hashchange', dared);
  new ResizeObserver(measure).observe(scene);
  var mine = kept();
  if (mine && mine.day === today) {
    mode = 'done';
    show(mine);
  } else panel('intro');
  board();
})();

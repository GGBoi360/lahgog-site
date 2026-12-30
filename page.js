// The homepage: the ribbon, the candle, the small things to try in each part, and the cupcakes that change the look.
// Colors and drawings come from themes.js and themes/<id>.js (written from the app by tools/themes.mjs). Everything here
// is an example that stays on the page: nothing is sent and nothing is saved.
(function () {
  'use strict';
  const THEMES = window.LAHGOG_THEMES;
  const ART = window.LAHGOG_ART;
  const SIGNS = window.LAHGOG_SIGNS;
  const LOOK = window.LAHGOG_LOOK;
  const root = document.documentElement;
  const rtl = root.dir === 'rtl';
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const $ = (selector) => document.querySelector(selector);
  const all = (selector) => Array.from(document.querySelectorAll(selector));
  const treat = (id, name = 'treat') => `<img class="treatart" src="${LOOK.picture(id, name)}" alt="" width="100" height="100" />`;
  const svg = (box, inner, name) => `<svg${name ? ` class="${name}"` : ''} viewBox="${box}" aria-hidden="true">${inner}</svg>`;
  /** Runs a CSS entrance again on an element that already had it. */
  const replay = (el, name) => {
    el.classList.remove(name);
    void el.offsetWidth;
    el.classList.add(name);
  };

  // ---- our own symbols ----
  if (!document.getElementById('puff')) document.body.insertAdjacentHTML('afterbegin', SIGNS.defs);
  const sign = (name) => `<i data-sign="${name}">${SIGNS.draw(name)}</i>`;
  all('[data-sign]').forEach((el) => { if (!el.firstChild) el.innerHTML = SIGNS.draw(el.dataset.sign); });

  // ---- dates: real ones, from today ----
  const ONES = ['', 'א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט'];
  const TENS = ['', 'י', 'כ', 'ל'];
  const now = new Date();
  const inDays = (n) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + n);
  const say = (date, options) => new Intl.DateTimeFormat('he-IL', options).format(date);
  function hebrewDate(date) {
    const n = +new Intl.DateTimeFormat('en-u-ca-hebrew', { day: 'numeric' }).format(date);
    const s = n === 15 ? 'טו' : n === 16 ? 'טז' : TENS[Math.floor(n / 10)] + ONES[n % 10];
    const month = new Intl.DateTimeFormat('he-u-ca-hebrew', { month: 'long' }).format(date);
    return `${s.length === 1 ? `${s}׳` : `${s[0]}״${s[1]}`} ב${month}`;
  }

  $('#pweek').innerHTML = Array.from({ length: 7 }, (_, i) => {
    const day = inDays(i);
    return `<span class="${i === 0 ? 'now' : i === 3 ? 'hit' : ''}">${say(day, { weekday: 'narrow' })}<b>${day.getDate()}</b></span>`;
  }).join('');
  $('#next').innerHTML = [['cake', 'דנה', 3], ['cake', 'אבא', 12], ['rings', 'יעל ונועם', 20]]
    .map(([icon, name, days]) => `<li>${sign(icon)}<div><b>${name}</b><span>${hebrewDate(inDays(days))}</span></div><strong>${days} ימים</strong></li>`)
    .join('');

  // ---- when to remind ----
  const NOTES = {
    7: ['בעוד שבוע: יום ההולדת של דנה', 'חוגגת 30. יש זמן למצוא מתנה.', 'gift'],
    1: ['מחר יום ההולדת של דנה', 'חוגגת 30. כבר יש מתנה?', 'cake'],
    0: ['היום יום ההולדת של דנה', 'חוגגת 30. זה הזמן לברכה.', 'party'],
  };
  $('#when').addEventListener('change', (event) => {
    const [title, text, icon] = NOTES[event.target.value];
    $('#noteTitle').textContent = title;
    $('#noteText').textContent = text;
    $('#noteSign').innerHTML = SIGNS.draw(icon);
    cheer();
    replay($('.push'), 'nudge');
  });

  // ---- when is everyone free ----
  const PARTS = ['בוקר', 'צהריים', 'ערב'];
  const thursday = ((4 - now.getDay() + 7) % 7) || 7;
  const DAYS = [0, 1, 2].map((n) => say(inDays(thursday + n), { weekday: 'long' }));
  const FREE = [[1, 2, 6], [4, 5, 2], [2, 3, 5]];
  $('#cells').innerHTML = `<span></span>${PARTS.map((p) => `<span>${p}</span>`).join('')}${DAYS.map((day, d) => `<span>${day.replace('יום ', '')}</span>${PARTS.map((_, p) => `<button type="button" aria-pressed="false" data-d="${d}" data-p="${p}"></button>`).join('')}`).join('')}`;
  const cells = all('#cells button');
  function count() {
    let best = null;
    cells.forEach((cell) => {
      const { d, p } = cell.dataset;
      const free = FREE[d][p] + (cell.getAttribute('aria-pressed') === 'true' ? 1 : 0);
      cell.textContent = free;
      cell.style.setProperty('--n', free);
      cell.setAttribute('aria-label', `${DAYS[d]} ב${PARTS[p]}: ${free === 1 ? 'אחד פנוי' : `${free} פנויים`}`);
      // A tie goes to a time you marked.
      if (!best || free > best.free || (free === best.free && free > FREE[d][p])) best = { cell, free, text: `${DAYS[d]} ב${PARTS[p]}` };
    });
    cells.forEach((cell) => cell.classList.toggle('top', cell === best.cell));
    $('#best').textContent = `הכי מתאים: ${best.text}, ${best.free} פנויים`;
  }
  $('#cells').addEventListener('click', (event) => {
    const cell = event.target.closest('button');
    if (!cell) return;
    cell.setAttribute('aria-pressed', String(cell.getAttribute('aria-pressed') !== 'true'));
    count();
    cheer();
  });
  count();

  // ---- from an idea to a plan ----
  const PLANS = [
    ['יום הולדת 6 לנועה', '1,500', [['להזמין הפעלה', '3 שבועות לפני'], ['לשלוח הזמנות', 'שבועיים לפני'], ['לבדוק מי מגיע', '3 ימים לפני'], ['בלונים ועוגה', 'יום לפני']]],
    ['ערב חברים על הגג', '600', [['לסגור תאריך בצ׳אט', '10 ימים לפני'], ['לחלק מי מביא מה', 'שבוע לפני'], ['רמקול ותאורה', 'יומיים לפני'], ['קרח ושתייה', 'ביום עצמו']]],
    ['הפתעה לדניאל', '3,000', [['לפתוח צ׳אט, בלי דניאל', 'חודש לפני'], ['להזמין מקום', '3 שבועות לפני'], ['להזמין עוגה', 'שבוע לפני'], ['תירוץ שיביא את דניאל', 'יום לפני']]],
  ];
  function plan(n) {
    const [name, budget, tasks] = PLANS[n];
    $('#planName').textContent = name;
    $('#budget').textContent = `₪${budget}`;
    $('#tasks').innerHTML = tasks.map(([task, when], i) => `<li style="--n:${i}"><button type="button" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 13 10.500 17 18 7.500"/></svg><b>${task}</b><span>${when}</span></button></li>`).join('');
  }
  $('#ideas').addEventListener('change', (event) => {
    plan(event.target.value);
    replay($('.list'), 'fresh');
    cheer();
  });
  plan(0);
  $('#tasks').addEventListener('click', (event) => {
    const task = event.target.closest('button');
    if (!task) return;
    const done = task.getAttribute('aria-pressed') !== 'true';
    task.setAttribute('aria-pressed', String(done));
    if (!done) return;
    cheer();
    if (!$('#tasks [aria-pressed="false"]')) burstFrom($('.list'), 36);
  });

  // ---- "the cake is on me": friends react, and it can be eaten ----
  const cake = $('#cake');
  const slice = cake.querySelector('i');
  let thumbs = 2;
  const chip = (name, who, many) => `<span class="chip">${sign(name)}${many > 1 ? many : ''}<span class="sr">${who}</span></span>`;
  let bites = -2; // two friends react before the first bite
  function react() {
    $('#reacts').innerHTML = bites === -1 ? chip('thumb', 'דנה הגיבה באגודל', 1) : chip('thumb', thumbs === 2 ? 'דנה ודניאל הגיבו באגודל' : `${thumbs} הגיבו באגודל`, thumbs) + chip('heart', 'יעל הגיבה בלב', 1);
  }
  function serve() {
    bites++;
    if (bites <= 0) {
      react();
      replay(slice, 'leap');
      return;
    }
    slice.dataset.bites = bites;
    burstFrom(slice, 7);
    replay(slice, 'hop');
    if (bites < 3) return;
    $('#cakeText').textContent = 'הייתה עוגה.';
    setTimeout(() => {
      bites = 0;
      delete slice.dataset.bites;
      $('#cakeText').textContent = 'אני על עוגה חדשה';
      // Every finished cake wins one more thumb.
      thumbs++;
      react();
      replay(slice, 'leap');
    }, 2200);
  }
  cake.addEventListener('click', () => {
    if (bites >= 3) return;
    serve();
    cheer();
  });
  // The first thumb comes by itself, when the message is read.
  new IntersectionObserver(([seen], watch) => {
    if (!seen.isIntersecting) return;
    watch.disconnect();
    setTimeout(() => { if (bites === -2) serve(); }, 500);
  }, { rootMargin: '0px 0px -18% 0px', threshold: 1 }).observe(cake);

  // ---- the invitation ----
  $('#tdate').textContent = `${say(inDays(thursday), { weekday: 'long', day: 'numeric', month: 'long' })}, 20:30`;
  $('.rsvp').addEventListener('click', (event) => {
    const pressed = event.target.closest('button');
    if (!pressed) return;
    all('.rsvp button').forEach((b) => b.setAttribute('aria-pressed', String(b === pressed)));
    const going = pressed.dataset.go === '1';
    const you = $('.faces .you');
    $('#count').textContent = going ? 10 : 9;
    if (going && !you) {
      $('#faces').insertAdjacentHTML('beforeend', '<li class="you"><span>אני</span></li>');
      dress();
      const box = pressed.getBoundingClientRect();
      burst(box.left + box.width / 2, box.top, 22);
      cheer();
    }
    if (!going) {
      if (you) you.remove();
      spark.classList.add('scared');
      setTimeout(() => spark.classList.remove('scared'), 1200);
    }
  });

  // ---- the pieces that fly ----
  let worn = THEMES[0];
  const piece = (n) => ART[worn.id].pieces[n % 6];
  function fly(n, frames, options, sweet) {
    const [w, h, shapes] = piece(n);
    const el = document.createElement('div');
    el.className = sweet ? 'fly treats' : 'fly';
    el.innerHTML = sweet ? sweet[0] : svg(`0 0 ${w} ${h}`, shapes);
    const [wide, high] = sweet ? [sweet[1], sweet[1]] : [w * 1.3, h * 1.3];
    el.firstChild.style.cssText = `width:${wide}px;height:${high}px;overflow:visible`;
    document.body.appendChild(el);
    el.animate(frames, { fill: 'both', ...options }).onfinish = () => el.remove();
  }
  /** Up and out from a point, then down. */
  function burst(x, y, many) {
    if (calm.matches || !root.animate) return;
    for (let n = 0; n < many; n++) {
      const side = (Math.random() - 0.5) * 340;
      const up = 90 + Math.random() * 190;
      const turn = Math.random() * 360;
      fly(n, [
        { transform: `translate(${x}px,${y}px) rotate(${turn}deg) scale(.4)`, easing: 'cubic-bezier(.1,.7,.4,1)' },
        { transform: `translate(${x + side * 0.7}px,${y - up}px) rotate(${turn + 200}deg) scale(1.1)`, offset: 0.35, easing: 'cubic-bezier(.5,0,.8,.5)' },
        { transform: `translate(${x + side}px,${y + 420}px) rotate(${turn + 520}deg)`, opacity: 0 },
      ], { duration: 1500 + Math.random() * 700 });
    }
  }

  function burstFrom(el, many) {
    const box = el.getBoundingClientRect();
    burst(box.left + box.width / 2, box.top + box.height * 0.3, many);
  }
  /** Every treat at once, from above. */
  function rain() {
    cheer();
    if (calm.matches || !root.animate || document.querySelector('.fly.treats')) return;
    for (let n = 0; n < 48; n++) {
      const x = Math.random() * window.innerWidth;
      const turn = Math.random() * 360;
      const sweet = n % 3 === 0;
      const size = sweet ? 44 + Math.random() * 34 : 0;
      fly(n, [
        { transform: `translate(${x}px,-90px) rotate(${turn}deg)` },
        { transform: `translate(${x + (Math.random() - 0.5) * 160}px,${window.innerHeight + 60}px) rotate(${turn + (Math.random() - 0.5) * 500}deg)` },
      ], { duration: 1900 + Math.random() * 1300, delay: Math.random() * 1300, easing: 'cubic-bezier(.4,.1,.8,.8)' }, sweet && [treat(THEMES[(n / 3) % THEMES.length].id), size]);
    }
  }

  // ---- the flame: the logo's, alive. It rides the end of the ribbon and sits down on each part ----
  const spark = document.createElement('div');
  spark.className = 'spark';
  spark.setAttribute('aria-hidden', 'true');
  spark.innerHTML = SIGNS.spark;
  spark.style.visibility = 'hidden'; // until its way is known: the page's own flame is on the candle
  $('#main').prepend(spark);
  const body = spark.firstChild;
  const eyes = spark.querySelector('.eyes');
  /** Happy for a moment: closed eyes and a hop. */
  let calmer;
  function cheer() {
    spark.classList.add('joy');
    replay(body, 'hop');
    clearTimeout(calmer);
    calmer = setTimeout(() => spark.classList.remove('joy'), 1300);
  }
  /** It looks at the pointer, or at what the keyboard is on. */
  function lookAt(x, y) {
    const box = body.getBoundingClientRect();
    const dx = x - box.left - box.width / 2;
    const dy = y - box.top - box.height * 0.7;
    const far = Math.hypot(dx, dy) || 1;
    const reach = Math.min(1, far / 120);
    eyes.setAttribute('transform', `translate(${((dx / far) * 2.6 * reach).toFixed(2)} ${((dy / far) * 1.9 * reach).toFixed(2)})`);
  }
  document.addEventListener('pointermove', (event) => lookAt(event.clientX, event.clientY), { passive: true });
  document.addEventListener('focusin', (event) => {
    const box = event.target.getBoundingClientRect();
    lookAt(box.left + box.width / 2, box.top + box.height / 2);
  });
  // Neither it nor the pieces at the top have a box to press (the parts lie over them), so the page asks what was hit.
  let caught = 0;
  const hit = (event, el) => {
    const box = el.getBoundingClientRect();
    return event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
  };
  document.addEventListener('click', (event) => {
    if (event.target.closest('button, a, input, label, summary')) return;
    if (hit(event, body)) {
      // The third time it is caught, it dresses for the party.
      const dressed = ++caught === 3;
      if (dressed) spark.classList.add('dressed');
      cheer();
      burstFrom(body, dressed ? 40 : 14);
      dodge();
      return;
    }
    if (event.target.closest('.last')) return rain();
    const toy = event.target.closest('.prow, .pcard, .faces li, .treat');
    if (toy) {
      replay(toy, 'hop');
      burstFrom(toy, 9);
      cheer();
      return;
    }
    const bit = event.target.closest('.hero') && all('.bits svg').find((el) => hit(event, el));
    if (!bit || calm.matches || bit.getAnimations().length || bit.style.visibility) return;
    burstFrom(bit, 9);
    bit.animate([{ scale: 1 }, { scale: 0, offset: 0.06 }, { scale: 0, offset: 0.9 }, { scale: 1 }], 4000);
  });

  // ---- hidden: a word typed anywhere on the page brings the treats down ----
  const WORDS = ['עוגה', 'מסיבה', 'מזלטוב', 'לחגוג', 'cake', 'party', 'lahgog'];
  let typed = '';
  document.addEventListener('keydown', (event) => {
    if (event.key.length !== 1 || event.key === ' ' || event.ctrlKey || event.metaKey || event.altKey) return;
    typed = (typed + event.key.toLowerCase()).slice(-8);
    if (!WORDS.some((word) => typed.endsWith(word))) return;
    typed = '';
    rain();
  });

  // ---- left alone for a while, it falls asleep ----
  let bedtime;
  function rouse() {
    if (spark.classList.contains('asleep')) {
      spark.classList.remove('asleep');
      cheer();
    }
    clearTimeout(bedtime);
    bedtime = setTimeout(() => spark.classList.add('asleep'), 25000);
  }
  ['pointermove', 'pointerdown', 'keydown', 'scroll'].forEach((name) => window.addEventListener(name, rouse, { passive: true }));
  rouse();

  // ---- the candle: a trick one, it lights itself again ----
  const candle = $('#candle');
  candle.addEventListener('click', () => {
    if (spark.classList.contains('out')) return;
    spark.classList.add('out');
    replay(candle, 'blown');
    const box = candle.getBoundingClientRect();
    burst(box.left + box.width / 2, box.top - 20, 40);
    setTimeout(() => {
      spark.classList.remove('out');
      cheer();
    }, 1500);
  });

  // ---- pieces resting around the top ----
  const SPOTS = [[4, 24, 1.5], [12, 62, 1.1], [6, 84, 1.7], [33, 20, 1.2], [47, 78, 1.4], [51, 26, 1.1], [94, 26, 1.6], [97, 60, 1.2], [90, 86, 1.5], [70, 90, 1.1], [73, 20, 1.3], [26, 92, 1.2]];
  function scatter() {
    $('.bits').innerHTML = SPOTS.map(([x, y, size], n) => {
      const [w, h, shapes] = piece(n);
      return `<svg viewBox="0 0 ${w} ${h}" data-x="${x}" data-y="${y}" style="width:${w * size}px;transform:rotate(${(n * 47) % 70 - 35}deg)">${shapes}</svg>`;
    }).join('');
    LOOK.settle();
  }

  // ---- a cookie's edge: a circle with soft bumps ----
  (function () {
    const bumps = 14;
    let d = '';
    for (let i = 0; i <= 280; i++) {
      const a = (i / 280) * Math.PI * 2;
      const r = 47.2 + 2.6 * Math.cos(a * bumps);
      d += `${i ? 'L' : 'M'}${(50 + r * Math.cos(a)).toFixed(2)} ${(50 + r * Math.sin(a)).toFixed(2)}`;
    }
    root.style.setProperty('--cookie', `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="${d}Z"/></svg>`)}")`);
  })();

  // ---- the glaze between the parts, and the ribbon under it ----
  const parts = all('.part');
  parts.forEach((part, n) => part.insertAdjacentHTML('afterbegin', `<svg class="ribbon" aria-hidden="true"><path/><path class="side"/><path class="shine"/></svg>${n ? '<div class="drip" aria-hidden="true"></div>' : ''}`));
  const lines = all('.ribbon').map((el) => Array.from(el.children));

  let length = 0;
  let heights = []; // how far down the page the ribbon is, every STEP along it
  const STEP = 10;
  const AROUND = 19; // rows of STEP each way
  let way = [];
  let ridden = 0;
  let stand = { x: 0, foot: 0, tall: 0 };
  let band = 36;
  let mainTop = 0;
  // ---- where the ribbon is at any length of it: our own count, since asking the browser takes a millisecond each time ----
  let px = []; // [x, y, how far along]
  const spans = [];
  function point(x, y) {
    const [lx, ly, far] = px[px.length - 1];
    px.push([x, y, far + Math.hypot(x - lx, y - ly)]);
  }
  const start = (x, y) => { px = [[x, y, 0]]; };
  function curve(x0, y0, x1, y1, x2, y2, x3, y3) {
    const n = Math.max(8, Math.min(60, Math.ceil(Math.hypot(x3 - x0, y3 - y0) / 14)));
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const u = 1 - t;
      point(u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3);
    }
  }
  const bow = (x0, y0, x1, y1, x2, y2) => curve(x0, y0, x0 + (x1 - x0) * 2 / 3, y0 + (y1 - y0) * 2 / 3, x2 + (x1 - x2) * 2 / 3, y2 + (y1 - y2) * 2 / 3, x2, y2);
  function at(far) {
    let low = 1;
    let high = px.length - 1;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (px[mid][2] < far) low = mid + 1;
      else high = mid;
    }
    const [a, b] = [px[low - 1], px[low]];
    const t = Math.max(0, Math.min(1, (far - a[2]) / (b[2] - a[2] || 1)));
    return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t };
  }
  function layRibbon() {
    const narrow = window.innerWidth <= 860;
    const top = window.scrollY;
    const foot = candle.getBoundingClientRect();
    const main = $('#main').getBoundingClientRect();
    band = narrow ? 14 : 36;
    mainTop = main.top + top;
    let x = foot.left - main.left + foot.width / 2;
    let y = foot.bottom + top - 14;
    stand = { x, foot: foot.bottom - main.top, tall: foot.height };
    let d = `M${x} ${y}`;
    start(x, y);
    const down = (nx, ny, bend = 0.5) => {
      const k = (ny - y) * bend;
      d += `C${x} ${y + k} ${nx} ${ny - k} ${nx} ${ny}`;
      curve(x, y, x, y + k, nx, ny - k, nx, ny);
      x = nx;
      y = ny;
    };
    // Over the top of each part's card and down its outer side, so the flame is always in sight.
    all('[data-perch]').forEach((el) => {
      const card = el.getBoundingClientRect();
      const show = el.closest('.show').getBoundingClientRect();
      // On a phone the words begin at the right side, so it goes down the left one and only passes the card on the right.
      const left = !narrow && show.left + show.width / 2 < main.left + main.width / 2;
      const way = left || (narrow && !rtl) ? -1 : 1;
      const outer = narrow ? (rtl ? main.width - 9 : 9) : (left ? show.left - 34 : show.right + 34) - main.left;
      const inner = narrow ? (rtl ? 9 : main.width - 9) : Math.max(show.left - main.left + 40, Math.min(show.right - main.left - 40, (left ? card.right - 34 : card.left + 34) - main.left));
      const lid = card.top + top + band * 0.12;
      if (narrow) down(inner, part(el).top + top + 40);
      down(inner, lid - 46);
      d += `Q${inner} ${lid} ${inner + way * 46} ${lid}`;
      d += `L${outer - way * 34} ${lid}Q${outer} ${lid} ${outer} ${lid + 34}`;
      bow(inner, lid - 46, inner, lid, inner + way * 46, lid);
      point(outer - way * 34, lid);
      bow(outer - way * 34, lid, outer, lid, outer, lid + 34);
      x = outer;
      y = lid + 34;
      down(x, Math.max(y + 10, show.bottom + top - 20));
    });
    // Down beside the last part, then to the treat that stands at its foot.
    const end = $('[data-end]').getBoundingClientRect();
    const last = $('.more').getBoundingClientRect();
    const side = $('.answers').getBoundingClientRect();
    down(narrow ? (rtl ? 9 : main.width - 9) : rtl ? Math.max(12, side.left - main.left - 46) : Math.min(main.width - 12, side.right - main.left + 46), last.top + top + 150);
    down(x, $('.answers').getBoundingClientRect().bottom + top + 8);
    down(end.left - main.left + end.width / 2, end.top + top + end.height * 0.24 + band * 0.4, 0.55);
    parts.forEach((el, n) => {
      const box = el.getBoundingClientRect();
      const from = box.top + top;
      // Which stretch of the ribbon this part shows: the rest of the time it has nothing to redraw.
      const near = px.reduce((all, [, at, far]) => (at > from - 80 && at < from + box.height + 80 ? [Math.min(all[0], far), Math.max(all[1], far)] : all), [Infinity, 0]);
      spans[n] = [near[0] - 60, near[1] + 60, NaN];
      lines[n].forEach((line) => {
        line.setAttribute('d', d);
        line.setAttribute('transform', `translate(0 ${-from})`);
      });
    });
    length = px[px.length - 1][2];
    heights = Array.from({ length: Math.ceil(length / STEP) }, (_, n) => at(n * STEP).y);
    planWay();
    // Its length by our count, so the dashes and the flame agree.
    lines.flat().forEach((el) => {
      el.setAttribute('pathLength', length);
      el.style.strokeDasharray = `${length} ${length + 60}`;
    });
    ridden = Math.min(ridden, length);
    wakes.forEach((it) => {
      const box = it.el.getBoundingClientRect();
      it.y = box.top + top + (it.el === cake ? -50 : box.height * 0.6);
    });
    draw(0);
    pull();
  }
  const part = (el) => el.closest('.part').getBoundingClientRect();
  /**
   * How much of the ribbon is out for a reader this far down. Where it runs sideways there is a lot of ribbon and no way
   * down, so those stretches are spread over the scrolling around them: the flame strolls across instead of dashing.
   */
  function planWay() {
    const rows = Math.ceil(heights[heights.length - 1] / STEP) + 1;
    const sum = [0];
    for (let row = 0, n = 0; row < rows + AROUND; row++) {
      while (n < heights.length && heights[n] <= row * STEP) n++;
      sum.push(sum[row] + (n === heights.length ? length : n * STEP));
    }
    way = Array.from({ length: rows }, (_, row) => {
      const from = Math.max(0, row - AROUND);
      const to = Math.min(sum.length - 1, row + AROUND + 1);
      return (sum[to] - sum[from]) / (to - from);
    });
  }
  function reach(y) {
    const row = Math.max(0, y / STEP);
    const n = Math.floor(row);
    if (n >= way.length - 1) return length;
    return way[n] + (way[n + 1] - way[n]) * (row - n);
  }

  // ---- the guide: it goes ahead of the reader, low on the screen, so that the eyes (and the page) follow it down ----
  const LOW = 0.84;
  const BURN = 190; // px of ribbon while the candle burns down
  const MELTS = 0.6; // how much of it
  let moving = 0;
  let pace = 0; // px a second
  let clock = 0;
  let arrived = false;
  let lead = 0; // how far off its place it has jumped
  let ember = 0;
  let resting;
  let waved = -1;
  const START = 12; // px of scrolling before it sets off
  const onCandle = () => window.scrollY < START;
  let eating = false;
  function goal() {
    if (eating) return ridden;
    if (onCandle()) return 0;
    const far = Math.max(0, Math.min(length, reach(window.scrollY + window.innerHeight * LOW) + lead));
    // The first scroll melts the candle, as fast as the page moves; then the flame goes on ahead to its place.
    const melted = Math.min(1, (window.scrollY - START) / 170);
    if (melted < 1) return Math.min(far, BURN * melted);
    const ahead = Math.min(1, (window.scrollY - START - 170) / 330);
    return Math.max(BURN, BURN + (far - BURN) * ahead);
  }
  /** Pressed, it jumps back along the ribbon and returns. */
  let back;
  function dodge() {
    if (calm.matches || onCandle() || ridden === length) return;
    lead = -170;
    pull();
    clearTimeout(back);
    back = setTimeout(() => {
      lead = 0;
      pull();
    }, 750);
  }
  /** When the page stands still, once: it looks down the page and hops, so there is more to see. */
  function rest() {
    clearTimeout(resting);
    resting = setTimeout(() => {
      if (calm.matches || waved === window.scrollY || goal() === length || spark.classList.contains('asleep')) return;
      waved = window.scrollY;
      eyes.setAttribute('transform', 'translate(0 2.4)');
      spark.classList.add('blink');
      replay(body, 'hop');
      setTimeout(() => spark.classList.remove('blink'), 900);
    }, 1400);
  }
  function draw(speed) {
    spans.forEach((span, n) => {
      const out = Math.max(span[0], Math.min(span[1], ridden));
      if (out === span[2]) return;
      span[2] = out;
      lines[n].forEach((line) => { line.style.strokeDashoffset = length - Math.max(0, out); });
    });
    // Without motion it stays on its candle.
    const along = calm.matches ? 0 : ridden;
    const tip = at(along);
    // First the candle burns down under it, and what melts runs out as the ribbon; then it hops over onto the ribbon.
    const t = Math.min(1, along / BURN);
    const burn = Math.min(1, t / 0.74);
    const over = Math.max(0, (t - 0.74) / 0.26);
    const near = over * over * (3 - 2 * over);
    candle.style.setProperty('--burn', burn.toFixed(3));
    spark.classList.toggle('front', t < 1);
    if (ridden === 0) spark.classList.remove('stained');
    const x = Math.max(17, Math.min(document.documentElement.clientWidth - 17, stand.x + (tip.x - stand.x) * near));
    const edge = Math.min(x, document.documentElement.clientWidth - x);
    const hop = t < 1 ? Math.sin(Math.PI * near) * 24 : Math.abs(Math.sin(ridden / 30)) * Math.min(20, speed * 2.2);
    const top = stand.foot - stand.tall * (1 - MELTS * burn) - 7;
    const y = top + (tip.y - mainTop - band * 0.4 - top) * near - hop;
    spark.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${Math.min(1, 0.72 + Math.max(0, edge - 17) / 60).toFixed(2)})`;
    return [x, y, tip];
  }
  function step(time) {
    const passed = Math.min(0.05, clock ? (time - clock) / 1000 : 1 / 60);
    clock = time;
    // Left behind out of sight, it comes back in at the edge of the screen: no sprinting after the reader.
    if (!eating && ridden > BURN) {
      const here = at(ridden).y;
      if (here < window.scrollY - 40) ridden = Math.max(ridden, Math.min(goal(), reach(window.scrollY - 30)));
      else if (here > window.scrollY + window.innerHeight + 110) ridden = Math.min(ridden, Math.max(goal(), reach(window.scrollY + window.innerHeight + 100)));
    }
    const left = goal() - ridden;
    if (Math.abs(left) < 0.6) {
      ridden += left;
      draw(0);
      body.style.rotate = '';
      moving = 0;
      pace = 0;
      clock = 0;
      if (ridden === length && !arrived) {
        arrived = true;
        const box = body.getBoundingClientRect();
        cheer();
        burst(box.left + box.width / 2, box.top, 30);
      }
      return;
    }
    // By the clock, so a fast screen doesn't make it run. It sets off gently, slows before it stops, and hurries only when the
    // reader has left it far behind.
    const slow = ridden < BURN && Math.abs(left) < 3000 ? (left > 0 ? 260 + Math.max(0, left - 120) * 2 : 420) : Infinity;
    const wanted = Math.min(slow, Math.abs(left) * 3.6, Math.max(900, Math.abs(left) * 1.6));
    if (pace > slow) pace = slow;
    pace += (wanted - pace) * Math.min(1, passed * 6);
    ridden += Math.sign(left) * Math.min(Math.abs(left), pace * passed);
    const speed = pace / 60;
    const before = at(Math.max(0, ridden - 12));
    const [x, y, tip] = draw(speed);
    passing(y + mainTop, left > 0);
    body.style.rotate = ridden < BURN ? '' : `${(Math.max(-1, Math.min(1, (tip.x - before.x) / 12)) * Math.sign(left) * Math.min(16, speed * 1.6)).toFixed(1)}deg`;
    if (speed > 4 && Math.abs(ridden - ember) > 46) {
      ember = ridden;
      drop(x, y);
    }
    moving = requestAnimationFrame(step);
  }
  // ---- what it wakes on its way down, with nobody pressing anything ----
  const onScreen = (el) => {
    const box = el.getBoundingClientRect();
    return box.top > 60 && box.bottom < window.innerHeight;
  };
  const wakes = all('.sign').map((el, n) => ({
    el,
    run() {
      // The ones in a row, one after another.
      const before = wakes.slice(0, n).filter((other) => Math.abs(other.y - this.y) < 20).length;
      setTimeout(() => { if (!el.classList.contains('act')) wake(el); }, before * 420);
    },
  }));
  wakes.push({
    el: $('.list'),
    once: true,
    run() {
      const task = $('#tasks button');
      if ($('#tasks [aria-pressed="true"]')) return;
      task.setAttribute('aria-pressed', 'true');
      cheer();
    },
  });
  // The cake: as soon as it gets there. The first thumb, if it hasn't come yet, and then the bite.
  wakes.push({
    el: cake,
    once: true,
    run() {
      if (bites === -2) serve();
      setTimeout(feast, 260);
    },
  });
  function wake(el) {
    replay(el, 'act');
    setTimeout(() => el.classList.remove('act'), 1900);
  }
  function passing(y, down) {
    if (eating) return;
    wakes.forEach((it) => {
      if (down && !it.done && y > it.y) {
        it.done = true;
        if (onScreen(it.el)) it.run();
      } else if (it.done && !it.once && y < it.y - 260) it.done = false;
    });
  }

  /** The cake is on someone else: it hops over, eats the slice and comes back. */
  function feast() {
    // Not if somebody already took a bite, or if they are no longer both in sight.
    if (calm.matches || bites !== -1 || !onScreen(cake) || !onScreen(body)) return;
    const from = body.getBoundingClientRect();
    const to = slice.getBoundingClientRect();
    const size = from.width / body.clientWidth || 1;
    const side = from.left > to.left ? 1 : -1;
    const dx = (to.left + to.width / 2 + side * 26 - from.left - from.width / 2) / size;
    const dy = (to.bottom - from.bottom + 4) / size;
    eating = true;
    spark.classList.add('eating');
    bites = 0;
    react();
    const there = `${dx.toFixed(1)}px ${dy.toFixed(1)}px`;
    const high = `${(dx * 0.5).toFixed(1)}px ${(Math.min(0, dy) - 60).toFixed(1)}px`;
    [340, 700, 1060].forEach((when) => setTimeout(() => {
      spark.classList.add('scared');
      setTimeout(() => {
        spark.classList.remove('scared');
        if (bites < 3) serve();
        // It isn't a tidy eater; back on its candle it is clean again.
        spark.classList.add('stained');
      }, 200);
    }, when));
    const trip = body.animate([{ translate: '0 0', easing: 'ease-out' }, { translate: high, offset: 0.1, easing: 'ease-in' }, { translate: there, offset: 0.2 }, { translate: there, offset: 0.78, easing: 'ease-out' }, { translate: high, offset: 0.89, easing: 'ease-in' }, { translate: '0 0' }], { duration: 2000 });
    const done = () => {
      if (!eating) return;
      eating = false;
      spark.classList.remove('eating');
      cheer();
      pull();
    };
    trip.onfinish = done;
    // The reader went on: it leaves the table and goes along.
    const gone = () => {
      if (eating && cake.getBoundingClientRect().top > 70) return;
      window.removeEventListener('scroll', gone);
      if (!eating) return;
      trip.cancel();
      done();
    };
    window.addEventListener('scroll', gone, { passive: true });
  }

  /** A spark left behind it. */
  function drop(x, y) {
    const el = document.createElement('div');
    el.className = 'ember';
    $('#main').prepend(el);
    const size = 0.5 + Math.random() * 0.7;
    const side = (Math.random() - 0.5) * 30;
    el.animate([{ transform: `translate(${x}px,${y - 16}px) rotate(135deg) scale(${size})`, opacity: 1 }, { transform: `translate(${x + side}px,${y - 34 - Math.random() * 20}px) rotate(135deg) scale(0)`, opacity: 0.6 }], { duration: 620, easing: 'ease-out' }).onfinish = () => el.remove();
  }
  function pull() {
    if (!laid) return;
    if (calm.matches) {
      ridden = length;
      draw(0);
      return;
    }
    if (!moving) moving = requestAnimationFrame(step);
  }
  window.addEventListener('scroll', () => {
    pull();
    rest();
  }, { passive: true });
  let laid = '';
  const follow = () => new ResizeObserver(([{ contentRect }]) => {
    const size = `${contentRect.width} ${contentRect.height}`;
    if (size === laid) return;
    laid = size;
    layRibbon();
    if (!$('.first')) return;
    $('.first').remove();
    spark.style.visibility = '';
  }).observe($('#main'));

  // ---- the look ----
  /** Every guest wears something of the look, behind the circle. */
  function dress() {
    all('.faces li').forEach((li, n) => {
      const old = li.querySelector('svg');
      if (old) old.remove();
      li.insertAdjacentHTML('afterbegin', svg('-22 -22 44 44', ART[worn.id].faces[n]));
    });
  }
  function wear(theme) {
    worn = theme;
    const art = ART[theme.id];
    // The page comes dressed in its own look.
    if (root.dataset.look !== theme.id) LOOK.paint(theme);
    all('.puck').forEach((el) => { el.innerHTML = LOOK.puck(art); });
    dress();
    // Each card gets a corner of its own: the list the upper one, where it has no words.
    const upper = art.cards.find(([corner]) => corner === 'tl');
    const others = art.cards.filter((card) => card !== upper);
    [['.list', upper], ['.grid', others[0]], ['.ticket', others[1]]].forEach(([name, [corner, drawing]]) => {
      const el = $(name);
      const old = el.querySelector('.fabric');
      if (old) old.remove();
      el.insertAdjacentHTML('afterbegin', `<div class="fabric" aria-hidden="true"><svg class="${corner}">${drawing}</svg></div>`);
    });
    $('#dockButton').innerHTML = treat(theme.id);
    $('#treat').innerHTML = treat(theme.id, 'end');
    scatter();
  }

  let turn = 0;
  const tasted = new Set([worn.id]);
  async function choose(theme) {
    const mine = ++turn;
    try {
      await LOOK.load(theme.id);
      await LOOK.fetched(theme);
    } catch {
      // No drawings, no change: put the mark back on the look that is worn.
      if (mine === turn) $(`#cups input[value="${worn.id}"]`).checked = true;
      return;
    }
    if (mine !== turn) return;
    LOOK.keep(theme.id);
    // Whoever tastes every treat gets them all.
    if (!tasted.has(theme.id) && tasted.add(theme.id).size === THEMES.length) setTimeout(rain, 900);
    all('.pour').forEach((el) => el.remove());
    if (calm.matches || !root.animate) return wear(theme);
    const pour = document.createElement('div');
    pour.className = 'pour';
    pour.setAttribute('aria-hidden', 'true');
    pour.style.setProperty('--over', theme.cup[1]);
    pour.innerHTML = `<img src="${LOOK.picture(theme.id, 'pour')}" alt="" />`;
    document.body.appendChild(pour);
    await pour.animate([{ transform: 'translateY(calc(-100% - 140px))' }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.5,0,.5,1)', fill: 'both' }).finished;
    if (mine !== turn) return;
    wear(theme);
    burst(window.innerWidth / 2, window.innerHeight * 0.72, 26);
    await pour.animate([{ transform: 'none' }, { transform: 'translateY(105%)' }], { duration: 480, easing: 'cubic-bezier(.5,0,.8,.6)', fill: 'both' }).finished;
    pour.remove();
  }

  // ---- the small things: press one and it shows what it does ----
  const midnight = inDays(3);
  function countdown() {
    const minutes = Math.floor((midnight - new Date()) / 60000);
    return `עוד ${Math.floor(minutes / 1440)} ימים, ${Math.floor(minutes / 60) % 24} שעות ו-${minutes % 60} דקות ליום ההולדת של דנה.`;
  }
  const SAY = {
    greeting: ['״דנה, מזל טוב! שתהיה שנה טובה.״', '״דנה, איזה כיף שיש אותך. מזל טוב, אהובה.״', '״30? עוגה אחת, שלושים נרות, ומטף ליד.״'],
    gift: ['דנה אוהבת לאפות? סדנת שוקולד.', 'דניאל רץ בבקרים? חגורת ריצה.', 'אבא גנן? עץ לימון באדנית.'],
    scan: [`״חתונה, יעל ונועם״, ${say(inDays(20), { day: 'numeric', month: 'long' })}, 19:30.`, `״יום הולדת לנועה״, ${say(inDays(9), { day: 'numeric', month: 'long' })}, 16:00.`],
    hourglass: [countdown],
    receipt: ['דניאל מחזיר לדנה ₪40, וכולם סגורים.', 'יעל מחזירה לנועם ₪65, וכולם סגורים.'],
  };
  const pressed = {};
  $('.things').addEventListener('click', (event) => {
    const button = event.target.closest('.sign');
    if (!button) return;
    const name = button.dataset.sign;
    replay(button, 'act');
    cheer();
    if (name === 'cupcake') {
      const next = THEMES[(THEMES.findIndex((theme) => theme.id === $('#cups input:checked').value) + 1) % THEMES.length];
      $(`#cups input[value="${next.id}"]`).checked = true;
      choose(next);
      button.nextElementSibling.lastChild.textContent = `עכשיו: ${next.name}.`;
      return;
    }
    const line = SAY[name][(pressed[name] = (pressed[name] ?? -1) + 1) % SAY[name].length];
    button.nextElementSibling.lastChild.textContent = typeof line === 'function' ? line() : line;
  });

  const cups = $('#cups');
  THEMES.forEach((theme, n) => {
    const label = document.createElement('label');
    label.innerHTML = `<input type="radio" name="look" value="${theme.id}"${n ? '' : ' checked'} />${treat(theme.id)}<span></span>`;
    label.lastChild.textContent = theme.name;
    label.firstChild.addEventListener('change', () => choose(theme));
    cups.appendChild(label);
  });
  const dock = $('#dock');
  const open = (yes) => {
    dock.classList.toggle('open', yes);
    $('#dockButton').setAttribute('aria-expanded', String(yes));
  };
  $('#dockButton').addEventListener('click', () => open(!dock.classList.contains('open')));
  document.addEventListener('click', (event) => {
    if (!dock.contains(event.target)) open(false);
    const menu = $('.menu');
    if (!menu.contains(event.target)) menu.open = false;
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (dock.classList.contains('open')) { open(false); $('#dockButton').focus(); }
    if ($('.menu').open) { $('.menu').open = false; $('.menu summary').focus(); }
  });

  wear(worn);
  // The look picked earlier in this tab, on this page or another.
  const earlier = THEMES.find((theme) => theme.id === LOOK.kept());
  if (earlier)
    LOOK.load(earlier.id).then(() => {
      if (turn) return;
      wear(earlier);
      tasted.add(earlier.id);
      $(`#cups input[value="${earlier.id}"]`).checked = true;
    }, () => {}).then(() => root.classList.remove('dressing'));
  else root.classList.remove('dressing');
  LOOK.keepSettled();

  // ---- the rest of the page, in the browser's spare moments: a part at a time, then the ribbon through all of them ----
  const spare = window.requestIdleCallback ? (job) => window.requestIdleCallback(job, { timeout: 400 }) : (job) => setTimeout(job, 30);
  function prepare(list) {
    if (!list.length) {
      root.classList.add('ready');
      follow();
      return;
    }
    spare(() => {
      list[0].style.contentVisibility = 'visible';
      void list[0].offsetHeight;
      prepare(list.slice(1));
    });
  }
  prepare(parts.slice(1));
})();

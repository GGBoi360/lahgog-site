// The look a page wears: its colors, and remembering it from page to page. Loaded in the head, before anything is drawn.
// Only the look's name is kept, in this tab (sessionStorage): it is never sent, and closing the tab forgets it.
(function () {
  'use strict';
  const root = document.documentElement;
  const KEY = 'lahgog.look';
  const here = document.currentScript.src.replace(/look\.js.*$/, '');
  window.LAHGOG_ART = window.LAHGOG_ART || {};
  window.LAHGOG_LOOKS = {};

  function kept() {
    try {
      const id = sessionStorage.getItem(KEY);
      return id && /^\w+$/.test(id) && id !== 'lahgog' ? id : null;
    } catch {
      return null;
    }
  }
  function keep(id) {
    try { sessionStorage.setItem(KEY, id); } catch { /* the look stays on this page only */ }
  }
  /** A look's drawings and colors come in one file, only when it is worn. */
  const load = (id) => (window.LAHGOG_ART[id] ? Promise.resolve() : new Promise((done, failed) => {
    const script = document.createElement('script');
    script.src = `${here}themes/${id}.js`;
    script.onload = done;
    script.onerror = failed;
    document.head.appendChild(script);
  }));
  function paint(theme) {
    const set = (name, value) => root.style.setProperty(name, value);
    const own = theme.id === 'lahgog';
    root.dataset.look = theme.id;
    root.style.colorScheme = theme.look;
    theme.layers.forEach(([ground, ink], n) => { set(`--g${n}`, ground); set(`--i${n}`, ink); });
    theme.b.forEach((color, n) => set(`--b${n + 1}`, color));
    theme.k.forEach((color, n) => set(`--k${n + 1}`, color));
    theme.s.forEach((color, n) => set(`--s${n + 1}`, color));
    [['--card', '--card-ink', '--card-soft'], ['--accent', '--on-accent'], ['--rib0', '--rib']].forEach((names, i) => names.forEach((name, n) => set(name, [theme.surface, theme.accent, theme.ribbon][i][n])));
    set('--cap', theme.cap);
    set('--cap-ink', theme.capInk);
    set('--bar', theme.bar[0]);
    set('--bar-ink', theme.bar[1]);
    set('--groove', theme.shade);
    set('--deep', theme.look === 'dark' ? '#000000' : theme.surface[1]);
    set('--lit', theme.look === 'dark' ? 0.2 : 0.6);
    set('--on-b2', theme.onB2);
    // The drawn phone's bar: the app's, or the page's own coral.
    set('--ptop', own ? theme.cup[1] : theme.bar[0]);
    set('--ptop-ink', own ? theme.layers[0][1] : theme.bar[1]);
    set('--stripe', own ? '#C81E4F' : '#FFFFFF');
  }
  const svg = (box, inner) => `<svg viewBox="${box}" aria-hidden="true">${inner}</svg>`;
  const puck = (art) => svg('-28 -28 56 56', `<circle r="28" fill="var(--accent)"/>${art.button}<path d="M0-7V7M-6 1.500 0 7.500 6 1.500M-7 12.500H7" fill="none" stroke="var(--on-accent)" stroke-width="3.200" stroke-linecap="round" stroke-linejoin="round"/>`);
  const head = (art) => (art.head ? svg('0 0 1920 34', art.head) : '');

  /**
   * The loose pieces at the top keep off everything there is to read or press. Each goes to the free place nearest to its
   * own spot (data-x, data-y: percent), and is left out when there is none.
   */
  const AIR = 12;
  let asked = 0;
  /** With the next frame, once, however many times it was asked for: measuring in the middle of drawing is slow. */
  function settle() {
    if (!asked) asked = requestAnimationFrame(place);
  }
  function place() {
    asked = 0;
    const hero = document.querySelector('.hero');
    const bits = hero && hero.querySelector('.bits');
    if (!bits) return;
    const area = hero.getBoundingClientRect();
    const taken = [];
    const take = (box) => {
      if (box.width && box.height) taken.push([box.left - area.left - AIR, box.top - area.top - AIR, box.right - area.left + AIR, box.bottom - area.top + AIR]);
    };
    hero.querySelectorAll('.words > *, .words .get, .words .qr, .phone, .candle, .calc-card, .card, .crest').forEach((el) => {
      if (!/^(H1|P)$/.test(el.tagName)) {
        if (!el.matches('.store')) take(el.getBoundingClientRect());
        return;
      }
      // The lines themselves, not the empty end of the paragraph's box.
      const range = document.createRange();
      range.selectNodeContents(el);
      Array.from(range.getClientRects()).forEach(take);
    });
    // The candle's flame, the drips above and what the page stands on.
    const candle = hero.querySelector('.candle');
    if (candle) {
      const { left, right, top } = candle.getBoundingClientRect();
      take({ left: left - 20, right: right + 20, top: top - 84, bottom: top, width: 1, height: 1 });
    }
    const [low, high] = [96, area.height - 74];
    bits.querySelectorAll('svg').forEach((el) => {
      const [w, h] = [parseFloat(el.style.width), (parseFloat(el.style.width) * el.viewBox.baseVal.height) / el.viewBox.baseVal.width];
      const size = Math.hypot(w, h);
      const [x, y] = [(el.dataset.x / 100) * area.width, (el.dataset.y / 100) * area.height];
      let best = null;
      for (let cy = low + size / 2; cy < high - size / 2; cy += 14)
        for (let cx = 6 + size / 2; cx < area.width - 6 - size / 2; cx += 14) {
          const far = Math.hypot(cx - x, cy - y);
          if (far > 260 || (best && far >= best[0])) continue;
          if (taken.every(([l, t, r, b]) => cx + size / 2 < l || cx - size / 2 > r || cy + size / 2 < t || cy - size / 2 > b)) best = [far, cx, cy];
        }
      el.style.visibility = best ? '' : 'hidden';
      if (!best) return;
      el.style.left = `${best[1] - w / 2}px`;
      el.style.top = `${best[2] - h / 2}px`;
      // Neither do they crowd each other.
      taken.push([best[1] - size / 2 - 34, best[2] - size / 2 - 34, best[1] + size / 2 + 34, best[2] + size / 2 + 34]);
    });
  }
  /** Again whenever the top changes: another width, a result that opened, the page's own type arriving. */
  function keepSettled() {
    settle();
    const hero = document.querySelector('.hero');
    if (hero) new ResizeObserver(settle).observe(hero);
    // (Not fonts.ready: asking for it makes the browser lay the page out at once.)
    if (document.fonts) document.fonts.addEventListener('loadingdone', settle);
  }
  window.LAHGOG_LOOK = { kept, keep, load, paint, puck, head, settle, keepSettled };

  // A page that opens in another look waits for it a moment, so the first one doesn't flash by.
  if (kept()) {
    root.classList.add('dressing');
    setTimeout(() => root.classList.remove('dressing'), 2500);
  }
})();

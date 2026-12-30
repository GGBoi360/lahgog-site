// The other pages: a small flame on the card that looks around, is glad when something worked, and hops when pressed.
(function () {
  'use strict';
  let { puck, pieces } = window.LAHGOG_SUB;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const all = (selector) => Array.from(document.querySelectorAll(selector));
  const pucks = () => all('.puck').forEach((el) => { el.innerHTML = puck; });
  pucks();

  // ---- the look picked on the homepage ----
  const LOOK = window.LAHGOG_LOOK;
  const id = LOOK && LOOK.kept();
  if (LOOK) LOOK.keepSettled();
  if (id)
    LOOK.load(id).then(() => {
      const art = window.LAHGOG_ART[id];
      LOOK.paint(window.LAHGOG_LOOKS[id]);
      document.getElementById('edge').innerHTML = art.edge;
      all('.ground svg').forEach((el) => { el.innerHTML = art.base; });
      all('.fabric svg').forEach((el, n) => {
        // Low in the card, where no words begin.
        const low = art.cards.filter(([corner]) => corner !== 'tl');
        const [corner, drawing] = low[n % low.length];
        el.setAttribute('class', corner);
        el.innerHTML = drawing;
      });
      pieces = art.pieces;
      all('.bits svg').forEach((el, n) => {
        const [w, h, shapes] = pieces[n % pieces.length];
        el.style.width = `${(parseFloat(el.style.width) / el.viewBox.baseVal.width) * w}px`;
        el.setAttribute('viewBox', `0 0 ${w} ${h}`);
        el.innerHTML = shapes;
      });
      LOOK.settle();
      document.querySelector('.bar').insertAdjacentHTML('beforeend', `<div class="head" aria-hidden="true">${LOOK.head(art)}</div>`);
      puck = LOOK.puck(art);
      pucks();
    }, () => {}).then(() => document.documentElement.classList.remove('dressing'));

  const sparks = all('.spark');
  const bodies = sparks.map((el) => el.firstElementChild);
  document.addEventListener('pointermove', (event) => {
    bodies.forEach((body) => {
      const box = body.getBoundingClientRect();
      if (!box.width) return;
      const dx = event.clientX - box.left - box.width / 2;
      const dy = event.clientY - box.top - box.height * 0.7;
      const far = Math.hypot(dx, dy) || 1;
      const reach = Math.min(1, far / 120);
      body.querySelector('.eyes').setAttribute('transform', `translate(${((dx / far) * 2.6 * reach).toFixed(2)} ${((dy / far) * 1.9 * reach).toFixed(2)})`);
    });
  }, { passive: true });

  function burst(x, y, many) {
    if (calm.matches || !document.body.animate) return;
    for (let n = 0; n < many; n++) {
      const [w, h, shapes] = pieces[n % pieces.length];
      const el = document.createElement('div');
      el.className = 'fly';
      el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" style="width:${w * 1.3}px;height:${h * 1.3}px;overflow:visible" aria-hidden="true">${shapes}</svg>`;
      document.body.appendChild(el);
      const side = (Math.random() - 0.5) * 340;
      const up = 90 + Math.random() * 190;
      const turn = Math.random() * 360;
      el.animate([
        { transform: `translate(${x}px,${y}px) rotate(${turn}deg) scale(.4)`, easing: 'cubic-bezier(.1,.7,.4,1)' },
        { transform: `translate(${x + side * 0.7}px,${y - up}px) rotate(${turn + 200}deg) scale(1.1)`, offset: 0.35, easing: 'cubic-bezier(.5,0,.8,.5)' },
        { transform: `translate(${x + side}px,${y + 420}px) rotate(${turn + 520}deg)`, opacity: 0 },
      ], { duration: 1500 + Math.random() * 700, fill: 'both' }).onfinish = () => el.remove();
    }
  }
  function cheer(spark, many) {
    const body = spark.firstElementChild;
    const box = body.getBoundingClientRect();
    if (!box.width) return;
    spark.classList.add('joy');
    body.classList.remove('hop');
    void body.getBoundingClientRect();
    body.classList.add('hop');
    burst(box.left + box.width / 2, box.top, many);
    setTimeout(() => spark.classList.remove('joy'), 1300);
  }
  sparks.forEach((spark) => {
    spark.addEventListener('click', () => cheer(spark, 12));
    // A result, a sent answer, a made link: whatever was hidden in this card and now shows.
    const card = spark.parentElement;
    const good = card.querySelectorAll('#result, #askDone, #answerDone');
    good.forEach((el) => new MutationObserver(() => { if (!el.hidden) cheer(spark, 26); }).observe(el, { attributes: true, attributeFilter: ['hidden'] }));
    // The guest's answer shows its line at once when they answered before, so here only the sending counts.
    const sent = card.querySelector('#gDone');
    if (sent) new MutationObserver(() => { if (/נשמרה/.test(sent.textContent)) cheer(spark, 30); }).observe(sent, { childList: true, characterData: true, subtree: true });
  });
  // lahgog.com: the application was sent.
  all('#done').forEach((done) => new MutationObserver(() => { if (!done.hidden) cheer(done.querySelector('.spark'), 34); }).observe(done, { attributes: true, attributeFilter: ['hidden'] }));
  document.addEventListener('click', (event) => {
    const menu = document.querySelector('.menu');
    if (menu && !menu.contains(event.target)) menu.open = false;
  });
  document.addEventListener('keydown', (event) => {
    const menu = document.querySelector('.menu');
    if (event.key === 'Escape' && menu && menu.open) { menu.open = false; menu.querySelector('summary').focus(); }
  });
})();

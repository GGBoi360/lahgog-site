/* eslint-disable */ // Written by tools/pages.mjs from content/app/choco-rules.js: change it there.
// The chocolate game's rules, with nothing of the screen in them (docs/design/daily-games.md): a pot goes on the fire with a
// target in seconds, a lid falls on the clock after a few of them, and one counts on in one's head. Every miss is taken off
// one store of seconds; when it is gone, so is the game. The day's number decides everything about the levels, time moves in
// fixed steps (60 a second), and a game is its day and its presses, so the server gets the same score from them.
(function (root) {
  'use strict';
  var RATE = 60;
  var REST = 138; // before the clock starts: time to read the target
  var SHOW = 156; // the lid is off, the ball runs to where it really was, and the miss is taken off
  var READY = 9 * RATE; // how long a pot that is held waits for the hand, before it goes on the fire by itself
  // In hundredths of a second, as everything that is counted here.
  var STORE = 300;
  var GOLD = 10; // this near is exact...
  var SEED = 22; // of the turns: chosen so that the first day of these rules, 2027-01-02, opens with 6.5
  var BACK = 20; // ...and gives this much of the store back, once for a level however many presses it has
  /**
   * Each level is another thing to do (the owner, 2026-12-31: the same thing with another number "feels repetitive").
   * `open`: seconds until the lid falls. `pace`: the clock's own. `at`: the targets it may have.
   */
  var KINDS = {
    plain: { open: 3, at: [6.5, 7, 7.5] }, // never the warm-up's 6
    noise: { open: 2, at: [7.5, 8, 8.5, 9, 9.5], noise: true }, // the flame counts along, a little too fast or too slow
    fast: { open: 3, at: [9, 9.5, 10, 10.5, 11], pace: 1.4 },
    beat: { open: 1, at: [[3, 5, 9], [2, 6, 9], [3, 7, 9], [2, 5, 9], [4, 6, 10], [3, 6, 10]] }, // three presses, never evenly apart
    back: { open: 2, at: [7, 8, 9, 10], back: true }, // the clock counts down to nothing
    blind: { open: 0, at: [6, 6.5, 7, 7.5, 8, 8.5] },
    peek: { open: 2, at: [9.5, 10, 10.5, 11, 11.5], peek: true }, // the lid jumps off for a moment on the way
    swap: { open: 2, at: [6, 7, 8, 9, 10], swap: true }, // the target becomes another one on the way
    late: { open: 1.5, at: [10, 10.5, 11], start: 3.5 }, // the clock begins at a half, so one counts in halves
    freeze: { open: 2, at: [7, 7.5, 8, 8.5], stops: 1 }, // the fire goes out, and time stands still
    twice: { open: 2, at: [7, 7.5, 8], stops: 2 },
    hold: { open: 1, at: [5, 5.5, 6, 6.5, 7, 7.5], hold: true }, // it is on the fire for as long as one holds
    slow: { open: 2, at: [5, 5.5, 6, 6.5], pace: 0.7 },
    shift: { open: 2, at: [9, 9.5, 10, 10.5, 11], shift: true }, // the fire grows, and the clock goes twice as fast
    echo: { open: 0, at: [3.4, 3.9, 4.3, 4.8, 5.4, 6.2], hold: true, echo: true }, // the fire burns for a while, and one holds as long
    // The last one, with the flame shouting.
    lastFast: { open: 2, at: [9.5, 10, 10.5], pace: 1.4, noise: true },
    lastBack: { open: 2, at: [8, 9, 10], back: true, noise: true },
    lastHold: { open: 1, at: [6, 6.5, 7.5], hold: true, noise: true },
    lastSwap: { open: 2, at: [7, 8, 9], swap: true, noise: true },
    lastShift: { open: 2, at: [9.5, 10, 11], shift: true, noise: true },
  };
  /**
   * What a turn is made of (the owner's idea, 2026-12-31): the plain one, five of the easier ones, three of the hard ones, one of
   * the last ones. `rested`: how many of those that weren't there the last time have to be there now.
   */
  var PARTS = [
    { from: ['plain'], many: 1, rested: 0 },
    { from: ['noise', 'fast', 'beat', 'back', 'blind', 'peek', 'swap', 'late'], many: 5, rested: 3 },
    { from: ['freeze', 'twice', 'hold', 'slow', 'shift', 'echo'], many: 3, rested: 2 },
    { from: ['lastFast', 'lastBack', 'lastHold', 'lastSwap', 'lastShift'], many: 1, rested: 1 },
  ];
  // Too much alike for one turn (the owner, 2027-01-01, on all twenty in a row: repetitive).
  var APART = [['freeze', 'twice'], ['hold', 'echo'], ['fast', 'lastFast'], ['back', 'lastBack'], ['swap', 'lastSwap'], ['hold', 'lastHold'], ['echo', 'lastHold'], ['shift', 'lastShift']];

  /** Numbers from 0 to 1 that the day alone decides (mulberry32). */
  function dice(day) {
    var a = (day * 1597334677 + 0x51ed270b) >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      var t = Math.imul(a ^ (a >>> 15), a | 1);
      t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  var between = function (roll, from, to) { return from + Math.min(to - from, Math.floor(roll * (to - from + 1))); };
  var one = function (roll, list) { return list[between(roll, 0, list.length - 1)]; };

  /**
   * The levels of a turn, in order, each with its target. Nothing is as it was the last time: other levels, none in the same place
   * (but the first), and none with the same target as when it was last there. Each turn is made from the one before it, so
   * the way there is gone again from the first: a few thousand turns take a moment.
   */
  var turns = [{ order: [], at: {} }]; // those made so far, by their number
  function turnOf(turn) {
    for (var t = turns.length; t <= turn; t++) {
      var roll = dice(t * 7919 + SEED), was = turns[t - 1], order = null;
      while (!order) order = orderOf(roll, was.order);
      turns.push({ order: order, at: numbersOf(roll, order, was.at) });
    }
    return turns[turn];
  }
  /** A number for each level: not the one it had when it was last there, nor that of the level before it. */
  function numbersOf(roll, order, last) {
    var at = Object.assign({}, last), number = null;
    order.forEach(function (kind) {
      number = at[kind] = one(roll(), KINDS[kind].at.filter(function (x) { return x !== at[kind] && x !== number; }));
    });
    return at;
  }
  /** A turn's order. Null when it came to a dead end: nothing may be where it was the last time, nor two levels too much alike. */
  function orderOf(roll, was) {
    var order = [];
    return PARTS.every(function (part) {
      for (var tries = 0; tries < 40; tries++) {
        var left = part.from.slice(), out = [];
        while (out.length < part.many) out.push(left.splice(between(roll(), 0, left.length - 1), 1)[0]);
        var all = order.concat(out);
        var fresh = out.filter(function (kind) { return was.indexOf(kind) < 0; }).length;
        var stays = part.from.length > 1 && out.some(function (kind, i) { return was[order.length + i] === kind; });
        if (fresh < part.rested || stays || APART.some(function (pair) { return all.indexOf(pair[0]) >= 0 && all.indexOf(pair[1]) >= 0; })) continue;
        order = all;
        return true;
      }
      return false;
    }) ? order : null;
  }
  function level(kind, target, r, seed) {
    var plan = KINDS[kind], pace = plan.pace || 1;
    var start = plan.start || 0;
    var it = { trick: kind, pace: pace, start: start, open: start + plan.open, targets: [].concat(target), back: Boolean(plan.back), hold: Boolean(plan.hold), echo: Boolean(plan.echo), calls: [], stops: [], peek: null, swap: null, shift: null };
    var tenth = function (x) { return Math.round(x * 10) / 10; };
    // Whatever happens on the way comes after the lid fell and well before the end. All in the clock's own seconds.
    if (plan.stops === 1) it.stops = [{ at: tenth(3.7 + r[0] * 0.8), steps: Math.round((1.6 + r[1] * 0.8) * RATE) }];
    if (plan.stops === 2) it.stops = [{ at: tenth(2.7 + r[0] * 0.7), steps: Math.round((1.2 + r[1] * 0.4) * RATE) }, { at: tenth(4.7 + r[1] * 0.7), steps: Math.round((1.2 + r[0] * 0.4) * RATE) }];
    if (plan.peek) it.peek = tenth(4.2 + r[0] * 1.4);
    if (plan.shift) it.shift = { at: tenth(4 + r[0] * 1.2), by: 2 };
    if (plan.swap) {
      // It was another number, two or three away, and there is time to go on from either.
      var other = target >= 9 ? target - between(r[0], 2, 3) : target + between(r[0], 2, 3);
      it.swap = { at: tenth(3 + r[1] * 0.8), was: other };
    }
    if (plan.noise) {
      // It counts along from the lid on, right at first and then a little too fast or too slow: random numbers were easy not to
      // hear (the owner, 2027-01-01), a count that is almost one's own is not.
      var roll = dice(seed), drift = roll() < 0.5 ? 0.74 + roll() * 0.06 : 1.26 + roll() * 0.1;
      var first = plan.open, every = 1 / (pace * drift);
      for (var n = 1; n * every < (target - first) / pace + 1.2 && n < 12; n++) {
        var say = plan.back ? target - first - n : first + n;
        if (say < 1 || say > 12) break;
        it.calls.push({ at: Math.round((first / pace + n * every) * RATE), say: say });
      }
    }
    return it;
  }
  /** What a press at this moment is worth, both in hundredths of a second. */
  function judge(at, target) {
    var off = Math.abs(at - target);
    var part = Math.max(0, 1 - off / 120);
    var grade = off <= GOLD ? 'gold' : off <= 30 ? 'good' : off <= 60 ? 'fair' : 'poor';
    return { at: at, target: target, off: off, late: at > target, grade: grade, worth: Math.round(100 * part * Math.sqrt(part)) * 10 + (grade === 'gold' ? 250 : 0) };
  }

  /** `gentle`: the warm-up. One pot, and it counts for nothing. `all`: every level there is, one after the other, for a look (a trial). */
  function create(day, gentle, all) {
    var roll = dice(day);
    var plan = gentle ? { order: ['plain'], at: { plain: 6 } } : turnOf(root.LahgogDays.turn(day));
    if (all && !gentle) plan = { order: Object.keys(KINDS), at: Object.keys(KINDS).reduce(function (at, kind) { at[kind] = plan.at[kind] || KINDS[kind].at[1]; return at; }, {}) };
    var pots = plan.order.map(function (kind, n) { return level(kind, plan.at[kind], [roll(), roll()], day * 97 + n + 13); });
    var game = {
      day: day, tick: 0, over: false, won: false, points: 0, pots: pots, pot: 0,
      phase: 'rest', since: 0, // since when this phase: rest, listen (the fire shows how long), ready (a pot that is held), heat, show
      left: STORE,
      taken: [], // of this level: what each press came to, or null
      results: [], log: [],
    };
    var it = function () { return pots[game.pot]; };
    var empty = function () { return it().targets.map(function () { return null; }); };
    game.taken = empty();
    /** Steps since this phase began. */
    game.on = function (tick) { return (tick === undefined ? game.tick : tick) - game.since; };
    /** How long it takes to tell how a level came out: three presses are told one by one, and in the warm-up there is time to read. */
    game.turn = function () { return game.taken.length > 1 ? 24 : 34; }; // the ball's run, for each press
    game.long = function () { return gentle ? 290 : SHOW + (game.taken.length - 1) * game.turn() * 2; };
    /** The clock at so many steps on the fire: in its own seconds, and whether it stands still. */
    var read = function (steps) {
      var level_ = it(), gone = Math.max(0, steps), still = false;
      level_.stops.forEach(function (stop) {
        var from = (stop.at * RATE) / level_.pace;
        if (still || gone <= from) return;
        still = gone < from + stop.steps;
        gone = Math.max(from, gone - stop.steps);
      });
      var said = level_.start + (gone * level_.pace) / RATE;
      if (level_.shift && said > level_.shift.at) said = level_.shift.at + (said - level_.shift.at) * level_.shift.by;
      return { at: said, still: still };
    };
    game.still = function (tick) { return game.phase === 'heat' && read(game.on(tick)).still; };
    /** What the clock says. */
    game.clock = function (tick) { return game.phase === 'heat' ? read(game.on(tick)).at : it().start; };
    /** The target one is told now: with a swap it is another one at first. */
    game.target = function (tick) {
      var swap = it().swap;
      return swap && (game.phase === 'rest' || (game.phase === 'heat' && game.clock(tick) < swap.at)) ? swap.was : it().targets[Math.max(0, next())];
    };

    var next = function () { return game.taken.indexOf(null); };
    function phase(name) {
      game.phase = name;
      game.since = game.tick;
    }
    function take(burnt) {
      var n = next(), target = Math.round(it().targets[n] * 100);
      var got = judge(burnt ? Math.round(Math.max(game.clock() * 100, target + game.left)) : Math.round(game.clock() * 100), target);
      if (burnt) { got.grade = 'burnt'; got.worth = 0; }
      got.pot = game.pot;
      // Three presses are worth one level, so that every day has as many points to win.
      if (game.taken.length > 1) got.worth = Math.round(got.worth / game.taken.length / 10) * 10;
      game.taken[n] = got;
      if (!burnt && next() >= 0) return got;
      // The level is done: only now is anything told, or the first press would give the time away.
      phase('show');
      game.taken.filter(Boolean).forEach(function (one) {
        one.before = game.left;
        game.left = Math.max(0, Math.min(STORE, game.left - (one.grade === 'gold' ? -Math.round(BACK / game.taken.length) : one.off)));
        one.after = game.left;
        game.points += one.worth;
        game.results.push(one);
      });
      return got;
    }
    /** Time goes on to this step. True when something changed on the way. */
    game.advance = function (tick) {
      var said = false;
      while (!game.over && game.tick < tick) {
        game.tick++;
        if (game.phase === 'rest' && game.on() >= REST) {
          phase(it().echo ? 'listen' : it().hold ? 'ready' : 'heat');
          said = true;
        } else if (game.phase === 'listen' && game.on() >= it().targets[0] * RATE) {
          phase('ready');
          said = true;
        } else if (game.phase === 'ready' && game.on() >= READY) {
          phase('heat');
          said = true;
        } else if (game.phase === 'heat' && game.clock() * 100 >= Math.max(it().targets[next()], it().swap ? it().swap.was : 0) * 100 + game.left) {
          take(true); // so late that the store is gone
          said = true;
        } else if (game.phase === 'show' && game.on() >= game.long()) {
          if (all && !game.left) game.left = STORE;
          if (!game.left || game.pot === pots.length - 1) {
            game.over = true;
            game.won = game.left > 0;
          } else {
            game.pot++;
            phase('rest');
            game.taken = empty();
          }
          said = true;
        }
      }
      return said;
    };
    /** 0: off the fire now. 1: a pot that is held goes on it. Null when there is nothing to do. */
    game.press = function (what) {
      if (game.over || (what === 1 ? game.phase !== 'ready' : what !== 0 || game.phase !== 'heat')) return null;
      game.log.push([game.tick, what]);
      if (what === 0) return take(false);
      phase('heat');
      return true;
    };
    return game;
  }

  /** The same game again, from its presses: what the server does with them. */
  function replay(day, log) {
    var game = create(day);
    log.forEach(function (press) {
      game.advance(press[0]);
      game.press(press[1]);
    });
    game.advance(game.tick + 400 * RATE);
    return game;
  }
  /** How far off on average, and at best, in hundredths of a second. */
  function off(game) {
    var sum = game.results.reduce(function (all, r) { return all + r.off; }, 0);
    return game.results.length ? Math.round(sum / game.results.length) : STORE;
  }
  function best(game) { return game.results.reduce(function (all, r) { return Math.min(all, r.off); }, STORE); }

  root.LahgogChoco = { RATE: RATE, REST: REST, SHOW: SHOW, STORE: STORE, LEVELS: 10, create: create, replay: replay, off: off, best: best };
})(typeof window === 'undefined' ? globalThis : window);

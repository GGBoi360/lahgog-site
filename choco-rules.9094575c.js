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
  var BACK = 20; // ...and gives some of the store back
  /**
   * Each level is another thing to do (the owner, 2026-12-31: the same thing with another number "feels repetitive").
   * `open`: seconds until the lid falls. `pace`: the clock's own. `at`: the targets it may have.
   */
  var KINDS = {
    plain: { open: 3, at: [6.5, 7, 7.5] }, // never the warm-up's 6
    noise: { open: 3, at: [6.5, 7, 7.5, 8, 8.5], noise: true }, // the flame calls out wrong numbers
    fast: { open: 4, at: [9, 9.5, 10, 10.5, 11], pace: 1.4 },
    beat: { open: 2, at: [[2, 5, 8], [3, 6, 9], [4, 7, 10], [2, 4, 6], [3, 5, 7], [4, 6, 8]] }, // three presses
    back: { open: 3, at: [6, 7, 8, 9], back: true }, // the clock counts down to nothing
    blind: { open: 0, at: [4.5, 5, 5.5, 6, 6.5, 7] },
    freeze: { open: 3, at: [6, 6.5, 7, 7.5], freeze: true }, // the fire goes out, and time stands still
    hold: { open: 2, at: [4, 4.5, 5, 5.5, 6, 6.5], hold: true }, // it is on the fire for as long as one holds
    slow: { open: 3, at: [5, 5.5, 6, 6.5], pace: 0.7 },
    // The last one, with the flame shouting: three kinds.
    lastFast: { open: 3, at: [9.5, 10.5], pace: 1.4, noise: true },
    lastBack: { open: 3, at: [7, 8, 9], back: true, noise: true },
    lastHold: { open: 2, at: [5.5, 6.5], hold: true, noise: true },
  };
  // The plain one, then the easier ones in any order, then the hard ones, then the last (the owner's idea, 2026-12-31).
  var PLAIN = ['plain'], EASY = ['noise', 'fast', 'beat', 'back', 'blind'], HARD = ['freeze', 'hold', 'slow'], LAST = ['lastFast', 'lastBack', 'lastHold'];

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
   * The levels of a turn, in order, each with its target. Nothing is as it was the last time: no level is in the same place
   * (but the first), none has the same target, and the last pot is of another kind. Each turn is made from the one before
   * it, so the way there is gone again from the first: a few thousand turns take a few milliseconds.
   */
  function turnOf(turn) {
    var now = null;
    for (var t = 1; t <= turn; t++) {
      var roll = dice(t * 7919), before = now;
      now = { order: [], at: before ? Object.assign({}, before.at) : {} };
      var mixed = function (list, was) {
        for (;;) {
          var left = list.slice(), out = [];
          while (left.length) out.push(left.splice(between(roll(), 0, left.length - 1), 1)[0]);
          if (!was || out.every(function (kind, i) { return kind !== was[i]; })) return out;
        }
      };
      var was = before && before.order;
      now.order = PLAIN.concat(mixed(EASY, was && was.slice(1, 6)), mixed(HARD, was && was.slice(6, 9)), one(roll(), LAST.filter(function (kind) { return !was || kind !== was[9]; })));
      now.order.forEach(function (kind) {
        now.at[kind] = one(roll(), KINDS[kind].at.filter(function (at) { return at !== now.at[kind]; }));
      });
    }
    return now;
  }

  function level(kind, target, r, seed) {
    var plan = KINDS[kind], pace = plan.pace || 1;
    var it = { trick: kind, pace: pace, open: plan.open, targets: [].concat(target), back: Boolean(plan.back), hold: Boolean(plan.hold), calls: [], freeze: null };
    // One stop, soon after the lid fell and well before the end.
    if (plan.freeze) it.freeze = { at: 3.7 + Math.round(r[0] * 8) / 10, steps: Math.round((1.6 + r[1] * 0.8) * RATE) };
    if (plan.noise) {
      // Never the right number, and never at the pace of the clock.
      var roll = dice(seed);
      for (var at = plan.open / pace + 0.5; at < target / pace + 1.5; at += 0.5 + roll() * 0.45) {
        var step = Math.round(at * RATE), now = Math.round(plan.back ? target - (step * pace) / RATE : (step * pace) / RATE), say = between(roll(), 1, 11);
        it.calls.push({ at: step, say: say === now ? (say % 11) + 1 : say });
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

  /** `gentle`: the warm-up. One pot, and it counts for nothing. */
  function create(day, gentle) {
    var roll = dice(day);
    var plan = gentle ? { order: PLAIN, at: { plain: 6 } } : turnOf(root.LahgogDays.turn(day));
    var pots = plan.order.map(function (kind, n) { return level(kind, plan.at[kind], [roll(), roll()], day * 97 + n + 13); });
    var game = {
      day: day, tick: 0, over: false, won: false, points: 0, pots: pots, pot: 0,
      phase: 'rest', since: 0, // since when this phase: rest, ready (a pot that is held), heat, show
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
    /** Whether time stands still now. */
    game.still = function (tick) {
      var f = it().freeze, from = f && (f.at * RATE) / it().pace;
      return Boolean(f) && game.phase === 'heat' && game.on(tick) >= from && game.on(tick) < from + f.steps;
    };
    /** What the clock says, in its own seconds. */
    game.clock = function (tick) {
      if (game.phase !== 'heat') return 0;
      var steps = Math.max(0, game.on(tick)), f = it().freeze, from = f && (f.at * RATE) / it().pace;
      if (f && steps > from) steps = Math.max(from, steps - f.steps);
      return (steps * it().pace) / RATE;
    };

    var next = function () { return game.taken.indexOf(null); };
    function phase(name) {
      game.phase = name;
      game.since = game.tick;
    }
    function take(burnt) {
      var n = next(), target = Math.round(it().targets[n] * 100);
      var got = judge(burnt ? target + game.left : Math.round(game.clock() * 100), target);
      if (burnt) { got.grade = 'burnt'; got.worth = 0; }
      got.pot = game.pot;
      game.taken[n] = got;
      if (!burnt && next() >= 0) return got;
      // The level is done: only now is anything told, or the first press would give the time away.
      phase('show');
      game.taken.filter(Boolean).forEach(function (one) {
        one.before = game.left;
        game.left = Math.max(0, Math.min(STORE, game.left - (one.grade === 'gold' ? -BACK : one.off)));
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
          phase(it().hold ? 'ready' : 'heat');
          said = true;
        } else if (game.phase === 'ready' && game.on() >= READY) {
          phase('heat');
          said = true;
        } else if (game.phase === 'heat' && game.clock() * 100 >= it().targets[next()] * 100 + game.left) {
          take(true); // so late that the store is gone
          said = true;
        } else if (game.phase === 'show' && game.on() >= game.long()) {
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

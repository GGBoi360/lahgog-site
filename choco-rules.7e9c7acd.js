/* eslint-disable */ // Written by tools/pages.mjs from content/app/choco-rules.js: change it there.
// The chocolate game's rules, with nothing of the screen in them (docs/design/daily-games.md): a pot goes on the fire with a
// target in seconds, the clock shuts after a few of them, and one counts on in one's head. Every miss is taken off one
// store of seconds; when it is gone, so is the game. The day's number decides everything about the levels, time moves in fixed
// steps (60 a second), and a game is its day and its presses, so the server gets the same score from them.
(function (root) {
  'use strict';
  var RATE = 60;
  var REST = 138; // before the clock starts: time to read the target
  var SHOW = 156; // the clock opens, runs to where it really was, and the miss is taken off
  var TURN = 34; // of these, how long it runs for each pot
  // In hundredths of a second, as everything that is counted here.
  var STORE = 200;
  var GOLD = 10; // this near is exact...
  var BACK = 20; // ...and gives some of the store back
  /** `open`: seconds until the clock shuts. `half`: the target isn't a whole number. `tempo`: the clock has its own pace. */
  var PLANS = [
    { trick: 'plain', from: 6, to: 7, open: 3 },
    { trick: 'plain', from: 8, to: 9, open: 3 },
    { trick: 'noise', from: 7, to: 8, open: 3 },
    { trick: 'tempo', first: true, open: 4 },
    { trick: 'two', from: 5, to: 6, open: 3 },
    { trick: 'blind', from: 5, to: 6, open: 0 },
    { trick: 'plain', from: 7, to: 9, open: 2, half: true },
    { trick: 'noise', from: 6, to: 8, open: 2, half: true },
    { trick: 'tempo', first: false, open: 3 },
    { trick: 'two', from: 4, to: 6, open: 2, half: true, noise: true },
    { trick: 'blind', from: 7, to: 9, open: 0 },
    { trick: 'tempo', first: true, open: 3, half: true, noise: true },
  ];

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

  function level(plan, r, day, n, swap) {
    var quick = swap === Boolean(plan.first); // a day has both paces, in either order
    var pace = plan.trick !== 'tempo' ? 1 : quick ? 1.4 : 0.7;
    var from = plan.trick !== 'tempo' ? plan.from : quick ? 9 : 6;
    var to = plan.trick !== 'tempo' ? plan.to : quick ? 11 : 7;
    var target = between(r[0], from, to) + (plan.half ? 0.5 : 0);
    var it = { trick: plan.trick, pace: pace, open: plan.open, targets: [target], calls: [] };
    if (plan.trick === 'two') {
      it.targets.push(target + between(r[1], 2, 3));
      if (r[2] < 0.5) it.targets.reverse(); // which pot is first
    }
    if (plan.trick === 'noise' || plan.noise) {
      // The flame calls out numbers, never the right one and never at the pace of the clock.
      var roll = dice(day * 97 + n + 13);
      var last = Math.max.apply(null, it.targets) / pace + 1.5;
      for (var at = plan.open / pace + 0.5; at < last; at += 0.5 + roll() * 0.45) {
        var step = Math.round(at * RATE), now = Math.round((step * pace) / RATE), say = between(roll(), 1, 11);
        it.calls.push({ at: step, say: say === now ? (say % 11) + 1 : say });
      }
    }
    return it;
  }
  /** What a pot taken at this moment is worth, both in hundredths of a second. */
  function judge(at, target) {
    var off = Math.abs(at - target);
    var part = Math.max(0, 1 - off / 120);
    var grade = off <= GOLD ? 'gold' : off <= 30 ? 'good' : off <= 60 ? 'fair' : 'poor';
    return { at: at, target: target, off: off, late: at > target, grade: grade, worth: Math.round(100 * part * Math.sqrt(part)) * 10 + (grade === 'gold' ? 250 : 0) };
  }

  /** `gentle`: the warm-up. One pot, and it counts for nothing. */
  function create(day, gentle) {
    var roll = dice(day);
    var swap = roll() < 0.5;
    var pots = (gentle ? [{ trick: 'plain', from: 6, to: 6, open: 3 }] : PLANS).map(function (plan, n) {
      return level(plan, [roll(), roll(), roll()], day, n, swap);
    });
    var game = {
      day: day, tick: 0, over: false, won: false, points: 0, pots: pots, pot: 0,
      phase: 'rest', since: 0, // since when this phase
      left: STORE,
      taken: [], // of this level: what each pot came out as, or null while it is on the fire
      results: [], log: [],
    };
    var empty = function () { return pots[game.pot].targets.map(function () { return null; }); };
    game.taken = empty();
    /** Steps since this phase began. */
    game.on = function (tick) { return (tick === undefined ? game.tick : tick) - game.since; };
    /** How long it takes to tell how this level came out; in the warm-up there is time to read. */
    game.long = function () { return gentle ? 290 : SHOW + (game.taken.length - 1) * TURN * 2; };
    /** What the clock says, in its own seconds. */
    game.clock = function (tick) { return game.phase === 'heat' ? (Math.max(0, game.on(tick)) * pots[game.pot].pace) / RATE : 0; };

    function take(n, burnt) {
      var target = Math.round(pots[game.pot].targets[n] * 100);
      var got = judge(burnt ? target + game.left : Math.round(game.clock() * 100), target);
      if (burnt) { got.grade = 'burnt'; got.worth = 0; }
      got.pot = game.pot;
      got.jar = n;
      got.took = game.tick;
      game.taken[n] = got;
      if (!burnt && game.taken.indexOf(null) >= 0) return got;
      // The level is done: only now is anything told, or the first of two pots would give the time away.
      game.phase = 'show';
      game.since = game.tick;
      game.taken.filter(Boolean).forEach(function (one) {
        one.before = game.left;
        game.left = Math.max(0, Math.min(STORE, game.left - (one.grade === 'gold' ? -BACK : one.off)));
        one.after = game.left;
        game.points += one.worth;
        game.results.push(one);
      });
      return got;
    }
    /** Time goes on to this step. Says what happened on the way: 'heat', 'burnt' or 'next'. */
    game.advance = function (tick) {
      var said = null;
      while (!game.over && game.tick < tick) {
        game.tick++;
        if (game.phase === 'rest' && game.on() >= REST) {
          game.phase = 'heat';
          game.since = game.tick;
          said = 'heat';
        } else if (game.phase === 'heat') {
          for (var n = 0; n < game.taken.length && game.phase === 'heat'; n++) {
            // So late that the store is gone.
            if (!game.taken[n] && game.clock() * 100 >= pots[game.pot].targets[n] * 100 + game.left) {
              take(n, true);
              said = 'burnt';
            }
          }
        } else if (game.phase === 'show' && game.on() >= game.long()) {
          if (!game.left || game.pot === pots.length - 1) {
            game.over = true;
            game.won = game.left > 0;
          } else {
            game.pot++;
            game.phase = 'rest';
            game.since = game.tick;
            game.taken = empty();
            said = 'next';
          }
        }
      }
      return said;
    };
    /** A pot is taken off the fire now. Null when there is nothing to take. */
    game.press = function (n) {
      if (game.over || game.phase !== 'heat' || !(n >= 0 && n < game.taken.length) || game.taken[n]) return null;
      game.log.push([game.tick, n]);
      return take(n, false);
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

  root.LahgogChoco = { RATE: RATE, REST: REST, SHOW: SHOW, TURN: TURN, STORE: STORE, LEVELS: PLANS.length, create: create, replay: replay, off: off, best: best };
})(typeof window === 'undefined' ? globalThis : window);

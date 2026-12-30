/* eslint-disable */ // Written by tools/pages.mjs from content/app/choco-rules.js: change it there.
// The chocolate game's rules, with nothing of the screen in them (docs/design/daily-games.md): five pots heat up, each has a
// target, and each is taken off the fire once. The day's number decides everything about the pots, time moves in fixed
// steps (60 a second), and a game is its day and its presses, so the server gets the same score from them.
(function (root) {
  'use strict';
  var RATE = 60;
  var REST = 125; // before a pot begins to heat
  var SHOW = 135; // how it came out
  var BURNT = 14; // degrees over the target
  var PLANS = [
    { trick: 'steady', jars: 1, hide: 0.5 },
    { trick: 'faster', jars: 1, hide: 0.42 },
    { trick: 'knob', jars: 1, hide: 0.36 },
    { trick: 'two', jars: 2, hide: 0.45 },
    { trick: 'blind', jars: 1, hide: 0 },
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

  /**
   * One jar of a pot: from `from` degrees it is at its target after `due` steps. `a` makes it heat faster and faster; at `turn`
   * somebody touches the knob, and from there it heats `knob` times as fast. The thermometer is covered from `hide`.
   */
  function jar(plan, r) {
    var from = 20 + Math.round(r[0] * 4);
    var target = 38 + Math.round(r[1] * 20);
    var due = Math.round((5.4 + r[2] * 1.8) * RATE);
    var it = { from: from, target: target, due: due, v: 0, a: 0, turn: 0, knob: 1, hide: Math.round(due * plan.hide) };
    var way = target - from;
    if (plan.trick === 'faster') {
      it.v = (0.4 * way) / due;
      it.a = (0.6 * way) / (due * due);
    } else if (plan.trick === 'knob') {
      it.turn = Math.round(due * (0.5 + r[3] * 0.16));
      it.knob = r[4] < 0.62 ? 1.8 : 0.5;
      it.v = way / (it.turn + (due - it.turn) * it.knob);
    } else it.v = way / due;
    return it;
  }
  function heat(it, t) {
    if (t <= 0) return it.from;
    if (it.turn && t > it.turn) return it.from + it.v * it.turn + it.v * it.knob * (t - it.turn);
    return it.from + it.v * t + it.a * t * t;
  }
  /** What a jar taken at this heat is worth. Heat is read to a tenth of a degree. */
  function judge(it, degrees) {
    var off = Math.round(Math.abs(degrees - it.target) * 10) / 10;
    var part = Math.max(0, 1 - off / 9);
    var grade = off <= 0.3 ? 'gold' : off <= 1.5 ? 'good' : off <= 4 ? 'fair' : 'poor';
    return { at: Math.round(degrees * 10) / 10, off: off, over: degrees > it.target, grade: grade, worth: Math.round(100 * part * part) * 10 + (grade === 'gold' ? 250 : 0) };
  }

  /** `gentle`: the warm-up. One pot, its thermometer open all the way, and it counts for nothing. */
  function create(day, gentle) {
    var roll = dice(day);
    var pots = (gentle ? [{ trick: 'steady', jars: 1, hide: 9 }] : PLANS).map(function (plan) {
      var jars = [];
      for (var n = 0; n < 2; n++) {
        // The same number of rolls for every pot, whatever is in it.
        var r = [roll(), roll(), roll(), roll(), roll()];
        if (n < plan.jars) jars.push(jar(plan, r));
      }
      if (jars.length === 2) {
        // Not at the same moment, and not the same number.
        if (Math.abs(jars[0].due - jars[1].due) < 66) jars[1] = jar(plan, [0.5, (jars[0].target - 38) / 20 > 0.5 ? 0.15 : 0.85, jars[0].due > 6.3 * RATE ? 0 : 1, 0, 0]);
        if (Math.abs(jars[0].due - jars[1].due) < 40) { jars[1].v = (jars[1].target - jars[1].from) / (jars[0].due - 60); jars[1].due = jars[0].due - 60; }
      }
      return { trick: plan.trick, jars: jars };
    });
    var game = {
      day: day, tick: 0, over: false, points: 0, pots: pots, pot: 0,
      phase: 'rest', since: 0, // since when this phase
      taken: [], // of this pot: what each jar came out as, or null while it is on the fire
      results: [], log: [],
    };
    var empty = function () { return pots[game.pot].jars.map(function () { return null; }); };
    game.taken = empty();
    /** How long this pot has been on the fire. */
    game.on = function (tick) { return (tick === undefined ? game.tick : tick) - game.since; };
    game.heat = function (n, tick) { return heat(pots[game.pot].jars[n], game.on(tick)); };

    function take(n, burnt) {
      var it = pots[game.pot].jars[n];
      var got = burnt ? { at: it.target + BURNT, off: BURNT, over: true, grade: 'burnt', worth: 0 } : judge(it, heat(it, game.on()));
      got.pot = game.pot;
      got.jar = n;
      game.taken[n] = got;
      game.results.push(got);
      game.points += got.worth;
      if (game.taken.indexOf(null) < 0) {
        game.phase = 'show';
        game.since = game.tick;
      }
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
          for (var n = 0; n < game.taken.length; n++) {
            if (!game.taken[n] && game.heat(n) >= pots[game.pot].jars[n].target + BURNT) {
              take(n, true);
              said = 'burnt';
            }
          }
        } else if (game.phase === 'show' && game.on() >= SHOW) {
          if (game.pot === pots.length - 1) game.over = true;
          else {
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
    /** A jar is taken off the fire now. Null when there is nothing to take. */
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
    game.advance(game.tick + 200 * RATE);
    return game;
  }
  /** How far off on average, in degrees. */
  function off(game) {
    var sum = game.results.reduce(function (all, r) { return all + r.off; }, 0);
    return game.results.length ? Math.round((sum / game.results.length) * 10) / 10 : BURNT;
  }

  root.LahgogChoco = { RATE: RATE, REST: REST, SHOW: SHOW, BURNT: BURNT, heat: heat, create: create, replay: replay, off: off };
})(typeof window === 'undefined' ? globalThis : window);

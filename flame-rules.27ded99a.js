/* eslint-disable */ // Written by tools/pages.mjs from content/app/flame-rules.js: change it there.
// The flame game's rules, with nothing of the screen in them (docs/design/daily-games.md): the day's number decides the
// route, time moves in fixed steps (60 a second), and a game is its day and its presses. So the same presses always give the
// same score, here and on the server that checks the leaderboard (supabase/functions/game-score has a copy of this file).
// Every whole cake is a level: a new cake, more candles, a faster flame and one more trick.
(function (root) {
  'use strict';
  var RATE = 60;
  var LENGTH = 30 * RATE;
  var LONGEST = 180 * RATE;
  var EARLY = 6; // a press just before it lands counts
  var LATE = 6; // and one just after it left costs nothing
  var REST = 150; // between two cakes the clock stands still
  var bonus = function (level) { return Math.max(1, 5 - level) * RATE; }; // what a whole cake gives back: less each time
  var LEVELS = [
    { candles: 7, fly: 25, stay: 40, tricks: [] },
    { candles: 9, fly: 24, stay: 29, tricks: ['feint'] },
    { candles: 10, fly: 22, stay: 25, tricks: ['feint', 'dive'] },
    { candles: 12, fly: 21, stay: 22, tricks: ['feint', 'dive', 'double'] },
    { candles: 12, fly: 19, stay: 19, tricks: ['feint', 'dive', 'double', 'double'] },
  ];
  // Where the candles stand on the cake's top, as parts of its radius: right, and towards the player.
  var ring = function (many, far, turn) {
    var out = [];
    for (var i = 0; i < many; i++) {
      var a = ((i + turn) / many) * 2 * Math.PI;
      out.push([Math.round(Math.sin(a) * far * 1000) / 1000, Math.round(-Math.cos(a) * far * 1000) / 1000]);
    }
    return out;
  };
  var SLOTS = {
    7: ring(6, 0.62, 0.5).concat([[0, 0]]),
    9: ring(7, 0.68, 0).concat([[-0.24, 0.02], [0.24, 0.02]]),
    10: ring(7, 0.69, 0.5).concat(ring(3, 0.27, 0)),
    12: ring(8, 0.7, 0.5).concat(ring(4, 0.3, 0)),
  };

  /** Numbers from 0 to 1 that the day alone decides (mulberry32). */
  function dice(day) {
    var a = (day * 2654435761 + 0x9e3779b9) >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      var t = Math.imul(a ^ (a >>> 15), a | 1);
      t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  var times = function (run) { return run >= 16 ? 4 : run >= 9 ? 3 : run >= 4 ? 2 : 1; };

  /** `gentle`: the warm-up. One cake, no tricks, and nothing to lose. */
  function create(day, gentle) {
    var roll = dice(day);
    var game = {
      day: day, tick: 0, left: LENGTH, over: false, level: 0, rest: 0,
      lit: [], points: 0, candles: 0, cakes: 0, run: 0, best: 0, misses: 0, away: 0, perfect: 0, hops: 0,
      // Where the flame is going. It flies from start to land and stays on `to` until leave; `other` is what the trick uses.
      hop: null, log: [],
    };
    var rules = function () {
      var last = LEVELS.length - 1;
      if (game.level <= last) return LEVELS[game.level];
      // Past the last cake it only gets faster.
      var more = game.level - last;
      return { candles: LEVELS[last].candles, fly: Math.max(14, LEVELS[last].fly - more), stay: Math.max(10, LEVELS[last].stay - 2 * more), tricks: LEVELS[last].tricks };
    };
    function cake() {
      game.lit = [];
      for (var n = 0; n < rules().candles; n++) game.lit.push(false);
      game.hops = 0;
    }

    function next(from, wait) {
      // Always the same number of rolls, so every hop has its own, whatever happened before it.
      var r = [roll(), roll(), roll(), roll()];
      var now = rules();
      var open = [];
      for (var c = 0; c < game.lit.length; c++) if (!game.lit[c] && c !== from) open.push(c);
      if (!open.length) open.push(game.lit.indexOf(false)); // the last candle is the one it stands on
      var to = open.splice(Math.floor(r[0] * open.length), 1)[0];
      // For a trick any other candle will do, a lit one too.
      var others = [];
      for (var o = 0; o < game.lit.length; o++) if (o !== to && o !== from) others.push(o);
      var other = others[Math.floor(r[2] * others.length)];
      var start = game.tick + wait;
      var fly = now.fly;
      var hop = { from: from, to: to, start: start, land: start + fly, trick: null, other: null, turn: null, out: null, leave: 0, early: false };
      var tricks = now.tricks;
      // Whoever is still on the first cake after a while meets the first trick there.
      if (!game.level && game.hops > 11 && !gentle) tricks = LEVELS[1].tricks;
      // Only the candle it stands on is left: it sets off to another and comes back, so it never hops in its place.
      var home = to === from;
      if (home || (tricks.length && game.hops > 0 && r[1] < 0.58)) {
        // A new trick is seen first when its cake begins.
        hop.trick = home ? 'feint' : game.hops === 1 ? now.tricks[now.tricks.length - 1] || 'feint' : tricks[Math.floor(r[3] * tricks.length)];
        if (hop.trick === 'feint') {
          // It is almost there, and turns to another.
          hop.other = other;
          hop.turn = start + Math.round(fly * 0.92);
          hop.land = hop.turn + Math.round(fly * 0.62);
        } else if (hop.trick === 'dive') {
          // Into the cream by `other`, along under it, and out under a candle.
          hop.other = other;
          hop.turn = start + Math.round(fly * 0.8);
          hop.out = hop.turn + Math.round(fly * 1.25);
          hop.land = hop.out + 7;
        } else {
          // Two of them land together. Only one is the flame.
          hop.other = other;
        }
      }
      hop.leave = hop.land + now.stay;
      game.hops++;
      game.hop = hop;
    }

    /** Time goes on to this step. Says what happened on the way: 'away' (it got away), 'level' (a new cake begins). */
    game.advance = function (tick) {
      var said = null;
      while (!game.over && game.tick < tick) {
        game.tick++;
        if (game.rest > 0) {
          if (--game.rest === 0) said = 'level';
          continue;
        }
        game.left--;
        if (game.left <= 0 || game.tick >= LONGEST) game.over = true;
        else if (game.tick >= game.hop.leave) {
          game.away++;
          game.run = 0;
          said = 'away';
          next(game.hop.to, 0);
        }
      }
      return said;
    };
    /** A candle was pressed now. What it was worth, or null when it doesn't matter. */
    game.press = function (candle) {
      if (game.over || game.rest > 0 || !(candle >= 0 && candle < game.lit.length)) return null;
      game.log.push([game.tick, candle]);
      var hop = game.hop;
      if (candle === hop.to && game.tick >= hop.land - EARLY) {
        var after = game.tick - hop.land;
        var how = after <= 7 && !hop.early ? 'perfect' : after <= 17 ? 'great' : 'good';
        game.lit[candle] = true;
        game.candles++;
        game.run++;
        game.best = Math.max(game.best, game.run);
        if (how === 'perfect') game.perfect++;
        var worth = (how === 'perfect' ? 200 : how === 'great' ? 150 : 100) * times(game.run);
        var whole = game.lit.indexOf(false) < 0;
        if (whole) {
          worth += 500 * (game.level + 1);
          game.cakes++;
          var gift = bonus(game.level);
          if (!gentle) game.level++;
          game.left += gift;
          game.rest = REST;
          cake();
          next(game.lit.length - 1, REST + 10);
        } else next(candle, 0);
        game.points += worth;
        return { what: 'lit', how: how, worth: worth, times: times(game.run), whole: whole, gift: whole ? gift / RATE : 0 };
      }
      if (game.lit[candle] || (candle === hop.from && game.tick <= hop.start + LATE)) return null;
      if (candle === hop.to) {
        // The right one, too soon: nothing is lost, but this catch can't be perfect any more.
        hop.early = true;
        return { what: 'early' };
      }
      var fooled = hop.trick === 'double' && candle === hop.other && game.tick >= hop.land - EARLY;
      var cost = (fooled ? 2 : 1) * RATE;
      game.misses++;
      game.run = 0;
      game.left -= cost;
      if (game.left <= 0) {
        game.left = 0;
        game.over = true;
      }
      return { what: 'miss', fooled: fooled, cost: cost / RATE };
    };
    cake();
    next(game.lit.length - 1, 40);
    return game;
  }

  /** The same game again, from its presses: what the server does with them. */
  function replay(day, log) {
    var game = create(day);
    log.forEach(function (press) {
      game.advance(press[0]);
      game.press(press[1]);
    });
    game.advance(LONGEST + 1);
    return game;
  }

  root.LahgogFlame = { RATE: RATE, LENGTH: LENGTH, REST: REST, LEVELS: LEVELS, SLOTS: SLOTS, times: times, create: create, replay: replay };
})(typeof window === 'undefined' ? globalThis : window);

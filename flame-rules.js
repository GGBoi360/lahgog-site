/* eslint-disable */ // Written by tools/pages.mjs from content/app/flame-rules.js: change it there.
// The flame game's rules, with nothing of the screen in them (docs/design/daily-games.md): the day's number decides the
// route, time moves in fixed steps (60 a second), and a game is its day and its presses. So the same presses always give the
// same score, here and, later, on the server that checks the leaderboard.
(function (root) {
  'use strict';
  var RATE = 60;
  var CANDLES = 7;
  var LENGTH = 30 * RATE;
  var COST = RATE; // what a wrong press takes off the clock
  var HIDES = [1.5, 4.5]; // the strawberries, between candles
  var EARLY = 7; // a press just before it lands still counts
  var LATE = 6; // and one just after it left costs nothing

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

  function create(day) {
    var roll = dice(day);
    var game = {
      day: day, tick: 0, left: LENGTH, over: false,
      lit: [], score: 0, cakes: 0, run: 0, best: 0, misses: 0, hops: 0,
      // Where the flame is going: from and to are candles, or x.5 for a strawberry. It flies from start to land and stays until leave.
      hop: null, log: [],
    };
    for (var n = 0; n < CANDLES; n++) game.lit.push(false);

    function next(from, wait) {
      // Always the same number of rolls, so every hop has its own, whatever happened before it.
      var r = [roll(), roll(), roll(), roll()];
      var hard = Math.min(1, game.tick / (LENGTH * 0.85));
      var fly = Math.round(19 - 6 * hard);
      var stay = Math.round(52 - 27 * hard);
      var open = [];
      for (var c = 0; c < CANDLES; c++) if (!game.lit[c] && c !== from) open.push(c);
      if (!open.length) open.push(from); // the last candle is the one it stands on
      var to = open.splice(Math.floor(r[0] * open.length), 1)[0];
      var other = open.length ? open[Math.floor(r[2] * open.length)] : null;
      var start = game.tick + wait;
      var hop = { from: from, to: to, start: start, land: start + fly, trick: null, other: null, turn: null, out: null };
      if (game.hops >= 6 && other !== null && r[1] < 0.2) {
        // It sets off to one candle and turns in the air to another.
        hop.trick = 'feint';
        hop.other = other;
        hop.turn = start + Math.round(fly * 0.75);
        hop.land = start + Math.round(fly * 1.7);
      } else if (game.hops >= 10 && r[1] < 0.36) {
        // Behind a strawberry, and out again.
        hop.trick = 'hide';
        hop.other = HIDES[Math.floor(r[2] * HIDES.length)];
        hop.turn = start + fly;
        hop.out = hop.turn + 22 + Math.floor(r[3] * 22);
        hop.land = hop.out + fly;
      } else if (game.hops >= 15 && other !== null && r[1] < 0.54) {
        // Another flame lands with it: that one has no face.
        hop.trick = 'double';
        hop.other = other;
      }
      hop.leave = hop.land + stay;
      game.hops++;
      game.hop = hop;
    }

    /** Time goes on to this step. */
    game.advance = function (tick) {
      while (!game.over && game.tick < tick) {
        game.tick++;
        game.left--;
        if (game.left <= 0) game.over = true;
        else if (game.tick >= game.hop.leave) next(game.hop.to, 0);
      }
    };
    /** A candle was pressed now: 'lit', 'cake' (and it was the last one), 'miss', or null when it doesn't matter. */
    game.press = function (candle) {
      if (game.over || !(candle >= 0 && candle < CANDLES)) return null;
      game.log.push([game.tick, candle]);
      var hop = game.hop;
      if (candle === hop.to && game.tick >= hop.land - EARLY) {
        game.lit[candle] = true;
        game.score++;
        game.run++;
        game.best = Math.max(game.best, game.run);
        var whole = game.lit.indexOf(false) < 0;
        if (whole) {
          game.cakes++;
          game.lit = game.lit.map(function () { return false; });
        }
        next(candle, whole ? 30 : 0);
        return whole ? 'cake' : 'lit';
      }
      if (game.lit[candle] || (candle === hop.from && game.tick <= hop.start + LATE)) return null;
      game.misses++;
      game.run = 0;
      game.left -= COST;
      if (game.left <= 0) {
        game.left = 0;
        game.over = true;
      }
      return 'miss';
    };
    next(3, 24);
    return game;
  }

  /** The same game again, from its presses: what a server would do with them. */
  function replay(day, log) {
    var game = create(day);
    log.forEach(function (press) {
      game.advance(press[0]);
      game.press(press[1]);
    });
    game.advance(LENGTH + 1);
    return game;
  }

  root.LahgogFlame = { RATE: RATE, CANDLES: CANDLES, LENGTH: LENGTH, HIDES: HIDES, create: create, replay: replay };
})(typeof window === 'undefined' ? globalThis : window);

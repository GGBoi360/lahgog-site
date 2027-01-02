/* eslint-disable */ // Written by tools/pages.mjs from content/app/game-days.js: change it there.
// Which game a day has (/game). Day 1 is 2026-12-30 in Israel. The server has a copy (tools/live.mjs): deploy game-score too
// when this changes. To add a game, add a line to PLAN from a day that hasn't come yet, and leave the lines before it: every
// earlier day keeps its game, and a game goes on from its own turn.
(function (root) {
  'use strict';
  var FIRST = Date.UTC(2026, 11, 30);
  // `mixed`: every round has each game once, in an order of its own (the owner, 2027-01-02: nine games one day, and not always in a row).
  var PLAN = [{ from: 1, games: ['flame', 'choco'] }, { from: 5, games: ['stars', 'flame', 'choco'], mixed: true }];
  var SEED = 13; // chosen so that the stars' first day is the first of their plan
  /** The part of the plan a day is in. */
  function part(day) { return PLAN.filter(function (p) { return p.from <= day; }).pop() || PLAN[0]; }
  /** Numbers from 0 to 1 that only the seed decides (mulberry32). */
  function dice(a) {
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      var t = Math.imul(a ^ (a >>> 15), a | 1);
      t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  /** The rounds of a mixed part. A game that was among the last ones of a round isn't among the first of the next: never two days in a row. */
  function round(p, n) {
    var near = Math.max(1, Math.floor(p.games.length / 3)), rounds = p.rounds || (p.rounds = []);
    for (var r = rounds.length; r <= n; r++) {
      var roll = dice((p.from * 7919 + r) * 31 + SEED), before = r ? rounds[r - 1].slice(-near) : [of(p.from - 1)], order;
      do {
        var left = p.games.slice();
        order = [];
        while (left.length) order.push(left.splice(Math.floor(roll() * left.length), 1)[0]);
      } while (order.slice(0, near).some(function (id) { return before.indexOf(id) >= 0; }));
      rounds.push(order);
    }
    return rounds[n];
  }
  function of(day) {
    var p = part(day), many = p.games.length, at = day - p.from;
    return p.mixed ? round(p, Math.floor(at / many))[at % many] : p.games[((at % many) + many) % many];
  }
  /** The next day of this game after that one. */
  function after(id, day) {
    for (var d = day + 1; d < day + 60; d++) if (of(d) === id) return d;
    return day + 1;
  }
  /** How many times this day's game was a day's game, this one included. What a turn holds can then differ from the last one's. */
  function turn(day) {
    var id = of(day), count = 0;
    for (var d = 1; d <= day; d++) if (of(d) === id) count++;
    return Math.max(1, count);
  }
  /** Israel's day, so that friends anywhere have the same one, and how many seconds are left of it. */
  function now() {
    var parts = {};
    new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Jerusalem', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' })
      .formatToParts(new Date()).forEach(function (p) { parts[p.type] = +p.value; });
    return { day: Math.round((Date.UTC(parts.year, parts.month - 1, parts.day) - FIRST) / 86400000) + 1, left: 86400 - parts.hour * 3600 - parts.minute * 60 - parts.second };
  }
  // Not anybody's day yet: only with ?try=.
  var SOON = ['forest'];
  root.LahgogDays = { SOON: SOON, FIRST: FIRST, GAMES: PLAN[PLAN.length - 1].games, of: of, after: after, turn: turn, now: now };
})(typeof window === 'undefined' ? globalThis : window);

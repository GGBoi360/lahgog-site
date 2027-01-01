/* eslint-disable */ // Written by tools/pages.mjs from content/app/game-days.js: change it there.
// Which game a day has (/game). Day 1 is 2026-12-30 in Israel. The server has a copy (tools/live.mjs): deploy game-score too
// when this changes. To add a game, add a line to PLAN from a day that hasn't come yet, and leave the lines before it: every
// earlier day keeps its game, and a game goes on from its own turn.
(function (root) {
  'use strict';
  var FIRST = Date.UTC(2026, 11, 30);
  var PLAN = [{ from: 1, games: ['flame', 'choco'] }];
  /** The part of the plan a day is in. */
  function part(day) { return PLAN.filter(function (p) { return p.from <= day; }).pop() || PLAN[0]; }
  function of(day) {
    var p = part(day), n = p.games.length;
    return p.games[(((day - p.from) % n) + n) % n];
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
  var SOON = ['stars'];
  root.LahgogDays = { SOON: SOON, FIRST: FIRST, GAMES: PLAN[PLAN.length - 1].games, of: of, turn: turn, now: now };
})(typeof window === 'undefined' ? globalThis : window);

/* eslint-disable */ // Written by tools/pages.mjs from content/app/game-days.js: change it there.
// Which game a day has (/game). Day 1 is 2026-12-30 in Israel. The server has a copy (tools/live.mjs): deploy game-score too
// when this changes. To add a game, add a line to PLAN from a day that hasn't come yet, and leave the lines before it: every
// earlier day keeps its game, and a game goes on from its own turn.
(function (root) {
  'use strict';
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
  root.LahgogDays = { FIRST: Date.UTC(2026, 11, 30), GAMES: PLAN[PLAN.length - 1].games, of: of, turn: turn };
})(typeof window === 'undefined' ? globalThis : window);

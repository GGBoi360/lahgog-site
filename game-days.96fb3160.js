/* eslint-disable */ // Written by tools/pages.mjs from content/app/game-days.js: change it there.
// Which game a day has, the same for everyone, here and on the server (supabase/functions/_shared/gameDays.js is a copy).
// Day 1 is 2026-12-30 in Israel. The flame's on odd days, the chocolate's on even ones, from day 2.
(function (root) {
  'use strict';
  var GAMES = ['flame', 'choco'];
  root.LahgogDays = { FIRST: Date.UTC(2026, 11, 30), GAMES: GAMES, of: function (day) { return GAMES[(((day - 1) % GAMES.length) + GAMES.length) % GAMES.length]; } };
})(typeof window === 'undefined' ? globalThis : window);

/* eslint-disable */ // Written by tools/pages.mjs from content/app/collect.js: change it there.
// "Collect birthdays" (/collect, decision D21 step 2). Two sides, nothing stored anywhere:
//  - asking: I type my name, and a name for the list if I want one, and get a link (lahgog.app/collect#from=<name>
//    &list=<name>) to send to friends or a group;
//  - answering: a friend opens it, types their name and date, and WhatsApp opens with a message back to me that holds
//    the date in words and the app's own "add to Lahgog" link (/a?d=…, the payload of src/features/sharing/
//    sharePayload.ts: {v:1, name, eventType:'birthday', birth:{calendar:'gregorian', day, month, year?, afterSunset?}, list?}).
//    Several people (a family) go in one list link instead (/l?d=…, src/features/sharing/shareList.ts).
// Names travel after "#", which browsers never send to a server.
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var SITE = 'https://lahgog.app';
  var MONTHS = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
  var MAX_NAME = 40;
  var MAX_LIST = 30; // a tag's name in the app
  var MAX_PEOPLE = 12;

  // The app's payload encoding: JSON, UTF-8, base64url without padding.
  function pack(value) {
    var utf8 = unescape(encodeURIComponent(JSON.stringify(value)));
    return btoa(utf8).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function clean(text) { return String(text || '').replace(/\s+/g, ' ').trim().slice(0, MAX_NAME); }
  function hashParam(name) {
    var m = new RegExp('[#&]' + name + '=([^&]*)').exec(location.hash);
    if (!m) return '';
    try { return clean(decodeURIComponent(m[1])); } catch (_e) { return ''; }
  }
  function daysIn(month, year) { return new Date(year || 2024, month, 0).getDate(); }
  // A phone hands wa.me to the WhatsApp app; a computer opens it in a new tab, so this page (and its copy box) stays.
  function openWhatsApp(text) {
    var url = 'https://wa.me/?text=' + encodeURIComponent(text);
    var desktop = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    // (Not the 'noopener' feature: with it window.open always returns null, so a blocked popup couldn't be told apart.)
    var tab = desktop ? window.open(url, '_blank') : null;
    if (tab) tab.opener = null;
    else window.location.href = url;
  }
  function copy(text, button, done) {
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(text).then(function () { button.textContent = done; });
  }

  // ---- selects for day and month ----
  var daySel = $('day'), monthSel = $('month');
  for (var d = 1; d <= 31; d++) { var o = document.createElement('option'); o.value = String(d); o.textContent = String(d); daySel.appendChild(o); }
  MONTHS.forEach(function (name, i) { var o = document.createElement('option'); o.value = String(i + 1); o.textContent = name; monthSel.appendChild(o); });

  var from = hashParam('from');
  var list = hashParam('list').slice(0, MAX_LIST).trim();
  if (from) {
    // ---- answering ----
    $('answer').hidden = false;
    $('headline').textContent = from + ' רוצה לזכור את יום ההולדת שלך';
    $('lead').textContent = (list ? 'לרשימה "' + list + '". ' : '') + 'ממלאים שם ותאריך, ונפתח וואטסאפ עם הודעה מוכנה אל ' + from + '. משם זה נכנס ללחגוג בלחיצה.';
    document.title = from + ' רוצה לזכור את יום ההולדת שלך | לחגוג';
    var people = []; // whoever is already in the message: {name, birth}
    var words = function (birth) { return birth.day + ' ב' + MONTHS[birth.month - 1] + (birth.year !== undefined ? ' ' + birth.year : ''); };
    var empty = function () { return !clean($('myName').value) && !daySel.value && !monthSel.value && !$('year').value; };
    /** Who is in the form now, or null when something in it isn't right (and the form says what). */
    var read = function () {
      var name = clean($('myName').value);
      var day = +daySel.value, month = +monthSel.value;
      var yearText = $('year').value.trim();
      var year = yearText ? parseInt(yearText, 10) : undefined;
      var thisYear = new Date().getFullYear();
      $('answerError').hidden = true;
      if (!name) return fail(people.length ? 'כתבו שם.' : 'כתבו את השם שלכם.');
      if (!day || !month) return fail('בחרו יום וחודש.');
      if (year !== undefined && (isNaN(year) || year < 1900 || year > thisYear)) return fail('השנה לא נראית נכונה. אפשר גם להשאיר אותה ריקה.');
      if (day > daysIn(month, year)) return fail('אין יום כזה בחודש הזה.');
      var birth = { calendar: 'gregorian', day: day, month: month };
      if (year !== undefined) birth.year = year;
      if ($('mySunset').checked) birth.afterSunset = true;
      return { name: name, birth: birth };
    };
    var showPeople = function () {
      var ul = $('added');
      ul.textContent = '';
      people.forEach(function (person, i) {
        var li = document.createElement('li');
        var text = document.createElement('span');
        text.textContent = person.name + ', ' + words(person.birth);
        var off = document.createElement('button');
        off.type = 'button';
        off.textContent = 'הסרה';
        off.setAttribute('aria-label', 'הסרה של ' + person.name);
        off.addEventListener('click', function () { people.splice(i, 1); showPeople(); $('myName').focus(); });
        li.appendChild(text);
        li.appendChild(off);
        ul.appendChild(li);
      });
      ul.hidden = !people.length;
      // The first one is about the reader; the ones after it are about someone else.
      $('myNameLabel').textContent = people.length ? 'שם' : 'השם שלך';
      $('sunsetLabel').textContent = people.length ? 'אחרי השקיעה' : 'נולדתי אחרי השקיעה';
      $('another').hidden = people.length >= MAX_PEOPLE - 1;
    };
    $('another').addEventListener('click', function () {
      var person = read();
      if (!person) return;
      people.push(person);
      $('answerForm').reset();
      showPeople();
      $('myName').focus();
    });
    // The app's list link: each person as [name, type, calendar, day, month, year (0 = none), flags (1 = after sunset)].
    var listLink = function (all) {
      return SITE + '/l?d=' + pack({ v: 1, t: list, e: all.map(function (p) { return [p.name, 'b', 'g', p.birth.day, p.birth.month, p.birth.year || 0, p.birth.afterSunset ? 1 : 0]; }) });
    };
    $('answerForm').addEventListener('submit', function (e) {
      e.preventDefault();
      // An empty form after others were added: they are the message.
      var person = people.length && empty() ? null : read();
      if (!person && !(people.length && empty())) return;
      var all = person ? people.concat([person]) : people;
      var text;
      if (all.length === 1) {
        var payload = { v: 1, name: all[0].name, eventType: 'birthday', birth: all[0].birth };
        if (list) payload.list = list;
        text = 'היי ' + from + ', ' + 'יום ההולדת שלי: ' + words(all[0].birth) + ' 🎂\nלהוספה ללחגוג: ' + SITE + '/a?d=' + pack(payload);
      } else {
        text = 'היי ' + from + ', ימי ההולדת שלנו 🎂\n' + all.map(function (p) { return p.name + ': ' + words(p.birth); }).join('\n') + '\nלהוספה ללחגוג: ' + listLink(all);
      }
      $('answerLink').value = text;
      $('answerDone').hidden = false;
      openWhatsApp(text);
    });
    $('answerCopy').addEventListener('click', function () { copy($('answerLink').value, $('answerCopy'), 'הועתק ✓'); });
  } else {
    // ---- asking ----
    $('ask').hidden = false;
    $('askForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var name = clean($('askName').value);
      var listName = clean($('askList').value).slice(0, MAX_LIST).trim();
      $('askError').hidden = true;
      if (!name) { $('askError').hidden = false; return; }
      var link = SITE + '/collect#from=' + encodeURIComponent(name) + (listName ? '&list=' + encodeURIComponent(listName) : '');
      var text = 'רוצה לזכור את יום ההולדת של כולם, בלי לפספס אף אחד 🎂 שלחו לי את שלכם כאן: ' + link;
      $('askLink').value = text;
      $('askDone').hidden = false;
      openWhatsApp(text);
    });
    $('askCopy').addEventListener('click', function () { copy($('askLink').value, $('askCopy'), 'הועתק ✓'); });
  }

  function fail(message) {
    $('answerError').textContent = message;
    $('answerError').hidden = false;
    return null;
  }
})();

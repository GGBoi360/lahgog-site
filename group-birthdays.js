/* eslint-disable */ // Written by tools/pages.mjs from content/app/group-birthdays.js: change it there.
// A group's link with a birthday form (R119): /j/?c=<code>&t=<token>. Someone without the app adds a name and a date (their
// own, or their children's) and the group's members see it in the app. The server functions are public by design
// (group_form_view / _save / _remove, migration 119): the page learns the group's name, never who is in it. The key that
// lets a person change or remove what they added stays in this browser (localStorage).
// The anon key is the app's public key (role "anon"): access is decided by those functions, not by the key.
(function () {
  'use strict';
  var URL_ = 'https://utoqxsnszlltpngnrtrk.supabase.co/rest/v1/rpc/';
  var KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InV0b3F4c25zemxsdHBuZ25ydHJrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE0NTcyMzQsImV4cCI6MjEwNzAzMzIzNH0.WUmGt7daEfSfYJrofqFVbpGQH0glI2hovFoyPB2qpic';
  var MONTHS = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
  var FORM =
    '<form id="gbForm" novalidate>' +
    '<h2>אין לכם את האפליקציה?</h2><p>מוסיפים יום הולדת כאן, וחברי הקבוצה יקבלו תזכורת.</p>' +
    '<ul class="added" id="gbAdded" aria-label="מה שהוספתם" hidden></ul>' +
    '<label for="gbName">שם</label><input class="text-in" id="gbName" type="text" maxlength="80" autocomplete="off" />' +
    '<span class="field-label">תאריך הלידה</span><div class="date-row">' +
    '<select class="text-in" id="gbDay" aria-label="יום"><option value="">יום</option></select>' +
    '<select class="text-in" id="gbMonth" aria-label="חודש"><option value="">חודש</option></select>' +
    '<input class="text-in" id="gbYear" type="number" inputmode="numeric" min="1900" placeholder="שנה (לא חובה)" aria-label="שנה, לא חובה" /></div>' +
    // Closed until it is pressed: a year that was typed stays here (owner, 2026-12-30; the app's form does the same).
    '<button class="year-eye" id="gbEye" type="button" aria-pressed="false" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path class="lid" d="M3 11Q12 19 21 11M6 14.500 4.500 17M12 16V19M18 14.500 19.500 17"/><path class="open" d="M2.500 12Q12 3 21.500 12 12 21 2.500 12Z"/><circle class="open" cx="12" cy="12" r="3"/></svg><span></span></button>' +
    '<label class="check"><input id="gbSunset" type="checkbox" /> אחרי השקיעה</label>' +
    '<p class="g-error" id="gbError" role="alert" hidden></p>' +
    '<button class="go-btn" id="gbSend" type="submit">להוסיף</button>' +
    '<p class="g-saved" id="gbSaved" role="status"></p>' +
    '<p class="calc-note">חברי הקבוצה יראו את השם ואת התאריך. מוסיפים רק את עצמכם או את הילדים שלכם. <a href="/privacy#group-birthdays">פרטיות</a></p>' +
    '</form>';
  var $ = function (id) { return document.getElementById(id); };

  function call(fn, body) {
    return fetch(URL_ + fn, {
      method: 'POST',
      headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }).then(function (r) {
      return r.json().then(function (data) {
        if (!r.ok) { var e = new Error((data && data.message) || 'error'); e.server = true; throw e; }
        return data;
      });
    });
  }
  function option(select, value, text) {
    var o = document.createElement('option');
    o.value = String(value);
    o.textContent = text;
    select.appendChild(o);
  }
  function daysIn(month, year) { return new Date(year || 2024, month, 0).getDate(); }
  function words(birth) { return birth.day + ' ב' + MONTHS[birth.month - 1] + (birth.year ? ' ' + birth.year : ''); }

  window.LahgogGroupBirthdays = {
    /** Asks whose link it is: onGroup(name) and the form in `slot`, or onClosed() when it takes no birthdays (any more). */
    show: function (token, slot, onGroup, onClosed) {
      var place = 'lahgog.group.' + token;
      var mine = [];
      try { mine = JSON.parse(localStorage.getItem(place) || '[]') || []; } catch (_e) { /* private mode */ }
      var keep = function () { try { localStorage.setItem(place, JSON.stringify(mine)); } catch (_e) { /* it is added; only changing it later needs the key */ } };
      var changing = null;

      function draw() {
        var ul = $('gbAdded');
        ul.textContent = '';
        mine.forEach(function (it) {
          var li = document.createElement('li');
          var text = document.createElement('span');
          text.textContent = it.name + ', ' + words(it.birth) + (it.status === 'pending' ? ' (ממתין לאישור)' : '');
          li.appendChild(text);
          [['שינוי', function () { edit(it); }], ['הסרה', function (button) { remove(it, button); }]].forEach(function (pair) {
            var button = document.createElement('button');
            button.type = 'button';
            button.textContent = pair[0];
            button.setAttribute('aria-label', pair[0] + ': ' + it.name);
            button.addEventListener('click', function () { pair[1](button); });
            li.appendChild(button);
          });
          ul.appendChild(li);
        });
        ul.hidden = !mine.length;
        $('gbSend').textContent = changing ? 'לשמור' : mine.length ? 'להוסיף עוד אחד' : 'להוסיף';
      }
      var shown = false;
      function eye() {
        $('gbEye').hidden = !$('gbYear').value;
        $('gbEye').setAttribute('aria-pressed', String(shown));
        $('gbEye').lastChild.textContent = shown ? 'הקבוצה תראה את השנה' : 'השנה לא תוצג לקבוצה';
      }
      function clear() {
        changing = null;
        $('gbForm').reset();
        shown = false;
        eye();
      }
      function edit(it) {
        changing = it;
        $('gbName').value = it.name;
        $('gbDay').value = String(it.birth.day);
        $('gbMonth').value = String(it.birth.month);
        $('gbYear').value = it.birth.year || '';
        shown = Boolean(it.birth.year);
        eye();
        $('gbSunset').checked = Boolean(it.birth.afterSunset);
        $('gbSaved').textContent = '';
        $('gbError').hidden = true;
        draw();
        $('gbName').focus();
      }
      function fail(message) {
        $('gbError').textContent = message;
        $('gbError').hidden = false;
      }
      function failed(e) {
        var why = e && e.message;
        if (why === 'closed') fail('הקישור כבר לא מקבל ימי הולדת. אפשר לבקש קישור חדש ממי ששלח.');
        else if (why === 'full') fail('הקבוצה מלאה.');
        else if (why === 'too_fast') fail('הרבה אנשים מוסיפים עכשיו. נסו שוב בעוד דקה.');
        else if (why === 'not_found') {
          // An admin removed it meanwhile: it is no longer ours to change.
          mine = mine.filter(function (it) { return it !== changing; });
          keep();
          clear();
          draw();
          fail('מנהל הקבוצה הסיר את הרשומה הזאת.');
        } else fail(e && e.server ? 'משהו השתבש. נסו שוב.' : 'אין חיבור לאינטרנט. נסו שוב.');
      }
      function remove(it, button) {
        button.disabled = true;
        $('gbError').hidden = true;
        call('group_form_remove', { p_entry: it.id, p_key: it.key }).then(function () {
          mine = mine.filter(function (other) { return other !== it; });
          if (changing === it) clear();
          keep();
          draw();
          $('gbSaved').textContent = it.name + ': הוסר.';
          $('gbName').focus();
        }).catch(function (e) { button.disabled = false; failed(e); });
      }

      call('group_form_view', { p_token: token }).then(function (group) {
        if (!group) return onClosed();
        slot.innerHTML = FORM;
        onGroup(group.name); // puts the slot on the page: from here its parts can be found
        for (var d = 1; d <= 31; d++) option($('gbDay'), d, String(d));
        MONTHS.forEach(function (name, i) { option($('gbMonth'), i + 1, name); });
        draw();
        $('gbYear').addEventListener('input', eye);
        $('gbEye').addEventListener('click', function () {
          shown = !shown;
          eye();
        });
        $('gbForm').addEventListener('submit', function (event) {
          event.preventDefault();
          var name = $('gbName').value.replace(/\s+/g, ' ').trim();
          var day = +$('gbDay').value, month = +$('gbMonth').value;
          var year = $('gbYear').value.trim() ? parseInt($('gbYear').value, 10) : undefined;
          $('gbError').hidden = true;
          $('gbSaved').textContent = '';
          if (!name) return fail('כתבו שם.');
          if (!day || !month) return fail('בחרו יום וחודש.');
          if (year !== undefined && (isNaN(year) || year < 1900 || year > new Date().getFullYear())) return fail('השנה לא נראית נכונה. אפשר גם להשאיר אותה ריקה.');
          if (day > daysIn(month, year)) return fail('אין יום כזה בחודש הזה.');
          var birth = { calendar: 'gregorian', day: day, month: month };
          if (year !== undefined && shown) birth.year = year;
          if ($('gbSunset').checked) birth.afterSunset = true;
          var it = changing;
          $('gbSend').disabled = true;
          call('group_form_save', { p_token: token, p_name: name, p_birth: birth, p_entry: it ? it.id : null, p_key: it ? it.key : null }).then(function (saved) {
            if (!saved) throw new Error('closed');
            if (!it) { it = { id: saved.entryId, key: saved.key }; mine.push(it); }
            it.name = name;
            it.birth = birth;
            it.status = saved.status;
            keep();
            clear();
            draw();
            $('gbSaved').textContent = saved.status === 'pending' ? name + ': נשלח. מנהל הקבוצה יאשר.' : name + ': נשמר.';
          }).catch(failed).then(function () { $('gbSend').disabled = false; });
        });
      }, onClosed);
    },
  };
})();

/* eslint-disable */ // Written by tools/pages.mjs from content/app/get.js: change it there.
// /get: the one link the app shares. It opens the store of whoever opens it: Android goes to Google Play, an iPhone to the App
// Store once there is a page there, and a computer sees both, with a code to scan. In the visitor's language.
(function () {
  'use strict';
  // The app's page in the App Store, when there is one. Until then an iPhone is told it is coming.
  var APP_STORE = '';
  var $ = function (id) { return document.getElementById(id); };
  var open = document.documentElement.dataset.store === 'open'; // Google Play's page is public (STORE in tools/live.mjs)
  var agent = navigator.userAgent;
  var android = /Android/i.test(agent);
  // An iPad says it is a Mac, but a Mac has no touch screen.
  var iphone = /iPhone|iPad|iPod/.test(agent) || (/Macintosh/.test(agent) && navigator.maxTouchPoints > 0);

  // What the app is: the app's own words when it is shared (src/features/sharing/shareMenu.ts and src/i18n/locales).
  // [name, what it is, Google Play, soon there, App Store, soon on iPhone, scan, testers]
  var WORDS = {
    en: ['Lahgog', 'Birthdays and events, with timely reminders and help planning the party.', 'Get it on Google Play', 'Coming soon to Google Play', 'Get it on the App Store', 'Coming soon to iPhone', 'Scan with your phone to open the right store', 'Already a tester? Open Google Play'],
    es: ['Lahgog', 'Cumpleaños y eventos, con recordatorios a tiempo y ayuda para organizar la fiesta.', 'Descargar en Google Play', 'Próximamente en Google Play', 'Descargar en el App Store', 'Próximamente en iPhone', 'Escanea con el teléfono y se abre la tienda correcta', '¿Ya eres tester? Abrir Google Play'],
    pt: ['Lahgog', 'Aniversários e eventos, com lembretes na hora certa e uma ajuda para organizar a festa.', 'Baixar no Google Play', 'Em breve no Google Play', 'Baixar na App Store', 'Em breve para iPhone', 'Escaneie com o celular e a loja certa se abre', 'Já participa dos testes? Abrir o Google Play'],
    fr: ['Lahgog', 'Anniversaires et événements, avec des rappels au bon moment et un coup de main pour organiser la fête.', 'Télécharger sur Google Play', 'Bientôt sur Google Play', 'Télécharger dans l’App Store', 'Bientôt sur iPhone', 'Scannez avec votre téléphone pour ouvrir le bon store', 'Déjà testeur ? Ouvrir Google Play'],
    de: ['Lahgog', 'Geburtstage und Events, mit Erinnerungen zur richtigen Zeit und Hilfe beim Planen der Feier.', 'Bei Google Play laden', 'Bald bei Google Play', 'Im App Store laden', 'Bald für iPhone', 'Mit dem Handy scannen, dann öffnet sich der richtige Store', 'Schon in der Testgruppe? Google Play öffnen'],
    it: ['Lahgog', 'Compleanni ed eventi, con i promemoria al momento giusto e un aiuto per organizzare la festa.', 'Scarica da Google Play', 'Presto su Google Play', 'Scarica dall’App Store', 'Presto su iPhone', 'Scansiona con il telefono e si apre lo store giusto', 'Partecipi già ai test? Apri Google Play'],
    nl: ['Lahgog', 'Verjaardagen en evenementen, met herinneringen op tijd en hulp bij het plannen van het feest.', 'Download via Google Play', 'Binnenkort in Google Play', 'Download in de App Store', 'Binnenkort voor iPhone', 'Scan met je telefoon en de juiste store gaat open', 'Al tester? Open Google Play'],
    ru: ['Lahgog', 'Дни рождения и события, с напоминаниями вовремя и помощью в подготовке праздника.', 'Скачать в Google Play', 'Скоро в Google Play', 'Скачать в App Store', 'Скоро для iPhone', 'Отсканируйте телефоном, и откроется нужный магазин', 'Уже тестируете? Открыть Google Play'],
  };
  /** The first language of the visitor's that the app speaks; `?lang=es` asks for one. Hebrew is the page itself. */
  function language() {
    var asked = /[?&]lang=(\w\w)/.exec(location.search);
    var list = (asked ? [asked[1]] : []).concat(navigator.languages || [navigator.language || 'he']);
    for (var i = 0; i < list.length; i++) {
      var code = String(list[i]).slice(0, 2).toLowerCase();
      if (code === 'iw') code = 'he'; // Android's old name for it
      if (code === 'he' || WORDS[code]) return code;
    }
    return 'en';
  }
  var speaks = language();
  if (WORDS[speaks]) {
    var root = document.documentElement;
    root.lang = speaks;
    root.dir = 'ltr';
    root.classList.add('abroad'); // the bar's name and the footer are Hebrew
    ['name', 'what', 'playText', 'playSoonText', 'appleText', 'appleSoonText', 'scanText', 'testersText'].forEach(function (id, n) { $(id).textContent = WORDS[speaks][n]; });
    document.title = 'Lahgog';
  }

  // Each sees its own store; a computer sees both.
  $('play').hidden = iphone || !open;
  $('playSoon').hidden = iphone || open;
  $('testers').hidden = iphone || open;
  $('apple').hidden = android || !APP_STORE;
  if (APP_STORE) $('apple').href = APP_STORE;
  $('appleSoon').hidden = android || Boolean(APP_STORE);
  $('scan').hidden = android || iphone;
  // The buttons stay for whoever comes back from the store.
  if (android && open) location.replace($('play').href);
  if (iphone && APP_STORE) location.replace(APP_STORE);
})();

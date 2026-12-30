// Lahgog's own symbols, instead of the phone's emoji. Every one is made the same way: a puffy icing body (the light and
// shade come from one filter, not from the drawing), the stripes of the logo's candle, and one flame somewhere.
// Colors are variables (--s1 main, --s2 second, --s3 paper, --s4 dark), so the symbols wear whatever look the page wears.
// Each is drawn in a 100 x 100 box. Parts with a class (lid, slip, flap...) are the ones that move when it is pressed.
(function () {
  'use strict';
  const puff = (inner, name) => `<g filter="url(#puff)"${name ? ` class="${name}"` : ''}>${inner}</g>`;
  const thin = (inner, name) => `<g filter="url(#puffThin)"${name ? ` class="${name}"` : ''}>${inner}</g>`;
  const box = (x, y, w, h, r, fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
  const dot = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
  const [ONE, TWO, PAPER, DARK, STRIPES] = ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s4)', 'url(#stripes)'];

  // The logo's flame, its foot at 0,0 and 46 tall.
  const DROP = 'M1-46C7-31 20-24 20-13 20-4 11 0 0 0-11 0-20-4-20-13-20-24-5-31 1-46Z';
  const HEART = 'M0-30C4-23 9-20 9-14 9-8 5-5 0-5-5-5-9-8-9-14-9-20-4-23 0-30Z';
  const flame = (x, y, size, name) => `<g transform="translate(${x} ${y}) scale(${size})"><g class="lit ${name || ''}"><g filter="url(#puffThin)"><path d="${DROP}" fill="url(#fire)"/></g><path d="${HEART}" fill="#FFF6DC"/></g></g>`;
  const heart = (x, y, size, fill) => `<path transform="translate(${x} ${y}) scale(${size})" d="M0 9C-12 1-10-9-4-9-1-9 0-6 0-5 0-6 1-9 4-9 10-9 12 1 0 9Z" fill="${fill}"/>`;

  const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <filter id="puff" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB">
      <feGaussianBlur in="SourceAlpha" stdDeviation="3.2" result="round"/>
      <feDiffuseLighting in="round" surfaceScale="5" diffuseConstant="1.2" lighting-color="#fff" result="light"><feDistantLight azimuth="240" elevation="56"/></feDiffuseLighting>
      <feColorMatrix in="light" values=".32 0 0 0 .7 0 .52 0 0 .5 0 0 .48 0 .54 0 0 0 1 0" result="warm"/>
      <feComposite in="warm" in2="SourceGraphic" operator="arithmetic" k1="1" result="shaded"/>
      <feComposite in="shaded" in2="SourceAlpha" operator="in" result="body"/>
      <feSpecularLighting in="round" surfaceScale="5" specularConstant="0.75" specularExponent="26" lighting-color="#fff" result="gloss"><feDistantLight azimuth="240" elevation="48"/></feSpecularLighting>
      <feComposite in="gloss" in2="SourceAlpha" operator="in" result="shine"/>
      <feMerge><feMergeNode in="body"/><feMergeNode in="shine"/></feMerge>
    </filter>
    <filter id="puffThin" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">
      <feGaussianBlur in="SourceAlpha" stdDeviation="1.7" result="round"/>
      <feDiffuseLighting in="round" surfaceScale="2.6" diffuseConstant="1.2" lighting-color="#fff" result="light"><feDistantLight azimuth="240" elevation="56"/></feDiffuseLighting>
      <feColorMatrix in="light" values=".32 0 0 0 .7 0 .52 0 0 .5 0 0 .48 0 .54 0 0 0 1 0" result="warm"/>
      <feComposite in="warm" in2="SourceGraphic" operator="arithmetic" k1="1" result="shaded"/>
      <feComposite in="shaded" in2="SourceAlpha" operator="in" result="body"/>
      <feSpecularLighting in="round" surfaceScale="2.6" specularConstant="0.7" specularExponent="24" lighting-color="#fff" result="gloss"><feDistantLight azimuth="240" elevation="48"/></feSpecularLighting>
      <feComposite in="gloss" in2="SourceAlpha" operator="in" result="shine"/>
      <feMerge><feMergeNode in="body"/><feMergeNode in="shine"/></feMerge>
    </filter>
    <pattern id="stripes" width="13" height="13" patternUnits="userSpaceOnUse" patternTransform="rotate(-24)"><rect width="13" height="13" fill="var(--s3)"/><rect width="13" height="6.5" fill="var(--s1)"/></pattern>
    <radialGradient id="glow" cx=".5" cy=".62" r=".62"><stop offset=".45" stop-color="#FFF3D0"/><stop offset="1" stop-color="#FFDD85"/></radialGradient>
    <linearGradient id="fire" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFD34D"/><stop offset=".55" stop-color="#FFB52E"/><stop offset="1" stop-color="#FF8A3C"/></linearGradient>
  </defs></svg>`;

  const zigzag = 'M24 18Q24 10 32 10H68Q76 10 76 18V84L69.500 78 63 84 56.500 78 50 84 43.500 78 37 84 30.500 78 24 84Z';
  const SIGNS = {
    // A greeting: the letter comes up out of the envelope.
    greeting:
      puff(box(11, 34, 78, 54, 11, STRIPES)) +
      thin(box(22, 36, 56, 42, 6, '#FFFFFF') + '<path d="M31 47H60M31 55H52" stroke="var(--s1)" stroke-width="3.500" stroke-linecap="round"/>', 'slip') +
      puff(`<path d="M17 46 44 66Q50 70 56 66L83 46V74Q83 82 75 82H25Q17 82 17 74Z" fill="${PAPER}"/>`) +
      puff(`<path d="M15 40Q15 36 20 36H80Q85 36 85 40L55 64Q50 68 45 64Z" fill="${PAPER}"/>`, 'flap') +
      thin(heart(50, 62, 1.15, DARK), 'seal'),
    // A gift: the lid jumps and the flame looks out.
    gift:
      `<g class="slip">${flame(50, 58, 0.78)}</g>` +
      puff(box(18, 50, 64, 41, 9, TWO)) + thin(box(43, 50, 14, 41, 2, STRIPES)) +
      `<g class="lid">${puff(box(12, 37, 76, 18, 8, ONE))}${thin(box(43, 37, 14, 18, 3, PAPER))}${thin(`<path d="M50 37C38 38 24 32 27 22 30 13 45 19 50 37ZM50 37C62 38 76 32 73 22 70 13 55 19 50 37Z" fill="${PAPER}"/>`)}${thin(dot(50, 35, 6.5, DARK))}</g>`,
    // An invitation in the camera's frame: the beam reads it.
    scan:
      thin(`<path d="M8 30V18Q8 8 18 8H30M70 8H82Q92 8 92 18V30M92 70V82Q92 92 82 92H70M30 92H18Q8 92 8 82V70" fill="none" stroke="${ONE}" stroke-width="7.500" stroke-linecap="round"/>`) +
      `<g class="turn">${puff(`<rect x="22" y="20" width="56" height="62" rx="8" fill="${PAPER}" transform="rotate(-4 50 50)"/>`)}<g transform="rotate(-4 50 50)">${thin(box(22, 20, 56, 9, 4, STRIPES))}${flame(50, 55, 0.44)}<path d="M35 63H65M41 72H59" stroke="${DARK}" stroke-width="4" stroke-linecap="round"/></g></g>` +
      '<path class="beam" d="M12 14H88" stroke="var(--s2)" stroke-width="5" stroke-linecap="round"/>',
    // A countdown: it turns over.
    hourglass:
      `<g class="turn">${puff(`<path d="M27 18H73C73 36 57 42 57 50 57 58 73 64 73 82H27C27 64 43 58 43 50 43 42 27 36 27 18Z" fill="${PAPER}"/>`)}` +
      thin(`<path d="M34 30H66C63 39 54 43 50 49 46 43 37 39 34 30Z" fill="${TWO}"/><path d="M32 78C33 68 42 64 50 60 58 64 67 68 68 78Z" fill="${TWO}"/><path d="M50 46V64" stroke="${TWO}" stroke-width="3"/>`) +
      `${puff(box(18, 8, 64, 16, 8, STRIPES))}${puff(box(18, 76, 64, 16, 8, STRIPES))}</g>`,
    // Who paid for what: the coin flips.
    receipt:
      puff(`<path d="${zigzag}" fill="${PAPER}"/>`) + `<path d="M34 26H54M34 38H60M34 50H48" stroke="${DARK}" stroke-width="4" stroke-linecap="round"/>` + thin(box(24, 10, 52, 9, 4, STRIPES)) +
      `<g class="coin">${puff(dot(70, 68, 21, TWO))}<circle cx="70" cy="68" r="14.500" fill="none" stroke="${DARK}" stroke-opacity=".35" stroke-width="2"/><path d="M63 75V62H69Q72.500 62 72.500 65.500V70M77 61V74H71Q67.500 74 67.500 70.500V66" fill="none" stroke="${DARK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g>`,
    // The page's looks: it hops.
    cupcake:
      `<g class="turn">${puff(`<path d="M23 58H77L71 86Q70 92 64 92H36Q30 92 29 86Z" fill="${STRIPES}"/>`)}` +
      puff(`<path d="M27 64C13 64 12 48 24 46 21 35 31 30 37 32 39 23 46 21 50 21 54 21 61 23 63 32 69 30 79 35 76 46 88 48 87 64 73 64Z" fill="${ONE}"/>`) +
      `<path d="M35 53 40 50M57 38 62 41M62 55 67 53M47 57 51 59" stroke="${PAPER}" stroke-width="4" stroke-linecap="round"/>${flame(50, 25, 0.5)}</g>`,
    cake:
      puff(box(12, 48, 76, 42, 12, TWO)) + thin(box(12, 70, 76, 9, 0, PAPER)) +
      puff(`<path d="M10 52Q10 40 24 40H76Q90 40 90 52V58Q90 65 84 65 78 65 78 59 78 55 74 55 69 55 69 61V65Q69 72 62 72 55 72 55 64 55 58 50 58 45 58 45 62 45 68 38 68 31 68 31 60 31 55 26 55 22 55 22 60 22 65 16 65 10 65 10 58Z" fill="${ONE}"/>`) +
      thin(box(45, 22, 10, 21, 3, STRIPES)) + flame(50, 23, 0.5),
    rings:
      puff(`<circle cx="36" cy="60" r="23" fill="none" stroke="${TWO}" stroke-width="10"/>`) + puff(`<circle cx="64" cy="60" r="23" fill="none" stroke="${ONE}" stroke-width="10"/>`) +
      thin(`<path d="M45.500 39.500A23 23 0 0 1 58.500 56" fill="none" stroke="${TWO}" stroke-width="10"/>`) + flame(64, 36, 0.62),
    party:
      puff(`<path d="M12 84 34 34Q36 30 40 33L67 60Q70 64 66 66L16 88Q11 89 12 84Z" fill="${STRIPES}"/>`) + puff(`<ellipse cx="52" cy="47" rx="8" ry="23" transform="rotate(-45 52 47)" fill="${DARK}"/>`) +
      thin(`<path d="M58 40C58 28 70 32 68 20 67 14 72 10 78 12M64 48C72 42 78 52 88 46" fill="none" stroke="${ONE}" stroke-width="6" stroke-linecap="round"/>`) +
      thin(dot(48, 16, 5, TWO) + dot(90, 30, 5, DARK) + dot(88, 66, 5.5, TWO)) + flame(56, 42, 0.4),
    thumb:
      puff(`<path d="M34 50C45 44 48 33 48 21 48 8 65 8 67 23 68 32 65 39 64 42H82C93 42 94 54 87 57 93 61 91 70 85 72 89 77 86 85 79 86 79 91 75 94 69 94H46C40 94 37 91 34 89Z" fill="${TWO}"/>`) +
      '<path d="M70 57H85M69 72H83" stroke="#43102A" stroke-opacity=".3" stroke-width="3" stroke-linecap="round"/>' + puff(box(9, 45, 25, 48, 8, STRIPES)),
    heart: puff(heart(50, 47, 4.3, ONE)),
    slice:
      puff(`<path d="M10 56 74 30Q90 34 90 56V78Q90 84 84 84H16Q10 84 10 78Z" fill="${TWO}"/>`) + thin(box(10, 66, 80, 7, 0, PAPER)) +
      puff(`<path d="M8 57 72 27Q92 31 92 53 92 60 86 60 82 60 82 64 82 70 76 70 70 70 70 64 70 60 64 60 58 60 58 66 58 72 52 72 46 72 46 64 46 60 40 60H12Q6 60 8 57Z" fill="${ONE}"/>`) + flame(66, 38, 0.6),
  };

  // One treat per look, each made of what its look is made of. Their colors are their own: they stand side by side.
  const berry = (x, y, r) => thin(dot(x, y, r, '#E0304E')) + dot(x - r * 0.35, y - r * 0.4, r * 0.22, '#FFFFFF');
  const petal = (x, y, r, fill, heartFill) => thin([0, 72, 144, 216, 288].map((a) => '<ellipse cx="0" cy="' + -r * 0.62 + '" rx="' + r * 0.42 + '" ry="' + r * 0.56 + '" fill="' + fill + '" transform="translate(' + x + ' ' + y + ') rotate(' + a + ')"/>').join('')) + dot(x, y, r * 0.26, heartFill);
  const TREATS = {
    // The logo's cupcake.
    lahgog:
      puff('<path d="M23 58H77L71 86Q70 92 64 92H36Q30 92 29 86Z" fill="#FFC73D"/>') + '<path d="M36 64 39 87M50 64V88M64 64 61 87" stroke="#C07A00" stroke-opacity=".45" stroke-width="3" stroke-linecap="round"/>' +
      puff('<path d="M27 64C13 64 12 48 24 46 21 35 31 30 37 32 39 23 46 21 50 21 54 21 61 23 63 32 69 30 79 35 76 46 88 48 87 64 73 64Z" fill="#FF6478"/>') +
      '<path d="M26 47Q50 57 73 45M36 33Q50 40 62 32" fill="none" stroke="#C81E4F" stroke-opacity=".35" stroke-width="3" stroke-linecap="round"/>' + thin('<path d="M35 53 40 50M57 40 62 42M62 56 67 53" stroke="#FFF7F2" stroke-width="4.500" stroke-linecap="round"/>') + flame(50, 24, 0.5),
    // A white cream cake: piped pearls and a cherry.
    simpleIcing:
      puff('<ellipse cx="50" cy="88" rx="42" ry="6" fill="#F3C9D6"/>') + puff(box(16, 42, 68, 45, 10, '#FFFDF8')) + thin(box(16, 62, 68, 7, 0, '#F7A8BD')) +
      puff('<path d="M14 46Q14 34 28 34H72Q86 34 86 46V52Q86 58 80 58 75 58 74 53 72 49 69 53L67 61Q64 66 60 61L58 54Q55 50 52 54L49 65Q45 70 42 64L40 54Q37 50 34 54 32 60 27 59 24 58 23 54 14 60 14 50Z" fill="#F9BFCF"/>') +
      thin([19, 30, 41, 52, 63, 74, 82].map((x) => dot(x, 85, 5, '#FFFFFF')).join('')) + thin([26, 38, 62, 74].map((x) => dot(x, 33, 6.5, '#FFFFFF')).join('')) + '<path d="M50 24Q51 12 60 8" fill="none" stroke="#6B8E4E" stroke-width="3" stroke-linecap="round"/>' + berry(50, 27, 9),
    // An open honey jar, running over, with its dipper.
    simpleHoney:
      thin('<path d="M62 34 84 6" stroke="#B9783A" stroke-width="6" stroke-linecap="round"/>') + puff('<path d="M20 40Q20 32 28 32H72Q80 32 80 40 90 48 90 62 90 92 68 92H32Q10 92 10 62 10 48 20 40Z" fill="#FFB52A"/>') +
      '<path d="M22 54Q18 62 21 74" fill="none" stroke="#FFF3CF" stroke-width="5" stroke-linecap="round" opacity=".9"/>' + puff(box(18, 24, 64, 14, 7, '#FFE3A1')) +
      puff('<path d="M28 27H78Q84 30 80 38 76 40 76 48V60Q76 66 71 66 66 66 66 60V48Q66 42 61 42 56 42 56 48 56 53 51 53 46 53 46 47 45 41 38 41 26 40 28 27Z" fill="#F08A12"/>') +
      thin('<path d="M36 62 47 56 58 62V75L47 81 36 75Z" fill="#FFF0C4"/>') + '<path d="M41 65 47 61.500 53 65V72L47 75.500 41 72Z" fill="#F5A623"/>',
    // A tablet of chocolate, dipped once more and half eaten, with a strawberry.
    simpleChocolate:
      puff('<path d="M20 26Q20 18 28 18H60Q62 25 68 24 70 31 77 30 79 33 80 38V84Q80 92 72 92H28Q20 92 20 84Z" fill="#7A4A2E"/>') +
      thin([[25, 25], [44, 25], [25, 44], [44, 44], [63, 44], [25, 63], [44, 63], [63, 63]].map(([x, y]) => box(x, y, 14.5, 14.5, 3.5, '#8E5A39')).join('')) +
      puff('<path d="M18 62Q26 56 34 62T50 62 66 62 82 62V84Q82 94 72 94H28Q18 94 18 84Z" fill="#4A281A"/>') + '<path d="M26 72V82" stroke="#C99470" stroke-width="3.500" stroke-linecap="round" opacity=".8"/>' +
      thin('<path d="M66 60C52 62 54 80 68 90 82 80 84 62 70 60Z" fill="#E0304E"/>') + '<path d="M63 69V71M70 67V69M66 77V79M73 75V77" stroke="#FFD9A8" stroke-width="2" stroke-linecap="round"/>' + thin('<path d="M68 62 58 57 66 55 68 49 71 55 79 57Z" fill="#6FA04A"/>'),
    // A lollipop with a bow.
    simpleParty:
      thin('<path d="M50 60V95" stroke="#F3E6FF" stroke-width="6" stroke-linecap="round"/>') + puff(dot(50, 36, 31, '#B79CF5')) +
      thin('<path d="M50 36C54 30 62 34 60 42 57 52 40 51 37 40 34 26 50 17 62 23 76 30 76 48 67 57" fill="none" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round"/><path d="M33 53C23 42 26 22 42 14" fill="none" stroke="#FF9CC2" stroke-width="6" stroke-linecap="round"/>') +
      thin('<path d="M50 72C40 60 28 64 30 73 32 82 43 80 50 72ZM50 72C60 60 72 64 70 73 68 82 57 80 50 72Z" fill="#FFC94D"/>') + thin(dot(50, 72, 5.5, '#FF7DA8')),
    // A moon biscuit asleep on a cloud of cream.
    simpleNight:
      puff('<path d="M60 10A36 36 0 1 0 82 64 30 30 0 1 1 60 10Z" fill="#FFD98A"/>') + '<path d="M31 48Q35 53 39 48" fill="none" stroke="#6B4A1E" stroke-width="3" stroke-linecap="round"/><path d="M36 60Q40 63 44 60" fill="none" stroke="#6B4A1E" stroke-width="2.600" stroke-linecap="round"/>' + dot(29, 57, 3.4, '#FF9C8A') +
      puff('<path d="M18 92C6 92 6 77 18 77 19 67 34 65 38 74 43 64 60 65 62 75 70 68 82 72 81 80 92 80 92 92 82 92Z" fill="#DDE3FF"/>') +
      thin('<path d="M74 14 78 24 88 25 80 32 83 42 74 36 65 42 68 32 60 25 70 24Z" fill="#FFF0BF"/>') + thin(dot(90, 50, 3, '#AAB6FF')),
    // An ice pop the color of the sea, a wave through it and a shell on it.
    simpleSea:
      thin(box(44, 72, 12, 25, 5, '#E8C08E')) + puff(box(22, 6, 56, 72, 27, '#BFEBF5')) + puff('<path d="M22 40Q31 32 40 40T59 40 78 38V60Q78 78 58 78H42Q22 78 22 60Z" fill="#4DBBD6"/>') +
      puff('<path d="M22 58Q31 51 40 58T59 58 78 56V60Q78 78 58 78H42Q22 78 22 60Z" fill="#1F86AC"/>') + '<path d="M32 20Q34 14 40 13" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round"/>' +
      thin('<path d="M56 36C44 34 42 18 54 15 57 12 62 12 65 15 77 18 75 34 63 36Z" fill="#FFB79E"/>') + '<path d="M59.500 34V18M55 33 51 21M64 33 68 21" stroke="#D9785C" stroke-width="1.800" stroke-linecap="round"/>',
    // A mushroom biscuit in the moss.
    simpleForest:
      puff('<path d="M38 50H62Q60 66 66 82 66 90 50 90 34 90 34 82 40 66 38 50Z" fill="#FFF0DC"/>') + puff('<path d="M8 50C8 24 28 12 50 12 72 12 92 24 92 50 92 60 78 60 50 60 22 60 8 60 8 50Z" fill="#D9573F"/>') +
      thin(dot(34, 32, 7, '#FFF4E4') + dot(60, 24, 5.5, '#FFF4E4') + dot(70, 43, 7, '#FFF4E4') + dot(47, 46, 4.5, '#FFF4E4') + dot(20, 47, 4, '#FFF4E4')) +
      puff('<path d="M10 92C8 82 20 78 26 84 30 76 42 78 44 85 50 79 60 80 62 86 70 78 82 80 84 86 92 84 94 92 90 94H14Q10 94 10 92Z" fill="#7FAE5A"/>') + thin('<path d="M80 82C78 70 88 64 96 64 96 74 90 82 80 82Z" fill="#5C8C42"/>'),
    // Three dango on a stick, with a blossom.
    simpleSakura:
      thin('<path d="M22 96 84 6" stroke="#A9745C" stroke-width="5" stroke-linecap="round"/>') + puff(dot(36, 74, 18, '#B98472')) + puff(dot(52, 50, 18, '#FFF8F2')) + puff(dot(68, 27, 18, '#F6A9BC')) +
      petal(26, 28, 14, '#FBC9D5', '#C9445F') + petal(78, 78, 13, '#F29BB0', '#C9445F') + thin('<path d="M10 58C16 54 22 58 20 64 14 66 9 63 10 58Z" fill="#FBD0D9"/>'),
  };

  // The little flame from the logo. Eyes and mouth are groups, so it can look around and change its mind.
  const INK = '#43102A';
  const FACE = `<g class="cheeks" fill="#FF8250" opacity=".34"><ellipse cx="-10.300" cy="-9.300" rx="2.300" ry="1.400"/><ellipse cx="10.300" cy="-9.300" rx="2.300" ry="1.400"/></g>
    <g class="eyes"><g class="open"><g fill="${INK}"><ellipse cx="-5.300" cy="-13.400" rx="2.550" ry="3.500"/><ellipse cx="5.300" cy="-13.400" rx="2.550" ry="3.500"/></g><g fill="#fff"><circle cx="-4.400" cy="-14.900" r="1.050"/><circle cx="6.200" cy="-14.900" r="1.050"/><circle cx="-6.300" cy="-11.900" r=".5"/><circle cx="4.300" cy="-11.900" r=".5"/></g></g>
    <path class="shut" d="M-8-12.300Q-5.300-16.300-2.600-12.300M2.600-12.300Q5.300-16.300 8-12.300" fill="none" stroke="${INK}" stroke-width="1.700" stroke-linecap="round"/></g>
    <g class="smile"><path d="M-3-9.300Q0-8.300 3-9.300 2.700-4.900 0-4.900-2.700-4.900-3-9.300Z" fill="${INK}"/><path d="M-1.700-6Q0-7.400 1.700-6 1-5.100 0-5.100-1-5.100-1.700-6Z" fill="#FF7A6B"/></g><ellipse class="oh" cx="0" cy="-7.300" rx="1.600" ry="2" fill="${INK}"/>`;
  const BODY = `<g filter="url(#puffThin)"><path d="${DROP}" fill="url(#fire)"/></g><path d="M0-29C6-22 14.500-20 14.500-12.500 14.500-6 8-3 0-3-8-3-14.500-6-14.500-12.500-14.500-20-6-22 0-29Z" fill="url(#glow)"/>`;
  // What it wears once it has been caught three times, and how it sleeps.
  const HAT = `<g class="hat" transform="translate(1 -33) rotate(9)">${thin('<path d="M-10.500 1 -1-23Q0-25 1-23L10.500 1Q0 5-10.500 1Z" fill="url(#stripes)"/>')}${thin(dot(0, -24, 4, TWO))}</g>`;
  const ZZZ = '<g class="zzz" fill="#FFFFFF" stroke="#43102A" stroke-width="1.600" stroke-linejoin="round" paint-order="stroke"><path d="M16-31H23V-29L19.500-25H23V-23H16V-25L19.500-29H16Z"/><path d="M24-44H33V-41.500L28.500-36.500H33V-34H24V-36.500L28.500-41.500H24Z"/></g>';
  // Icing around its mouth, in the look's own color, after it ate the cake.
  const STAIN = `<g class="stain">${thin('<path d="M4-7.600C6.200-9.200 9.600-8.600 9.400-6.200 9.300-4.300 7.400-4.700 6.600-3.600 5.500-2.200 3.200-3.200 3.600-5.200Z" fill="var(--s1)"/><circle cx="-5.400" cy="-5.400" r="1.500" fill="var(--s1)"/>')}<path d="M5.800-7.300Q7.300-7.900 8.300-7" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width=".7" stroke-linecap="round"/></g>`;
  const SPARK = `<svg viewBox="-22 -48 44 50" aria-hidden="true">${BODY}${FACE}${STAIN}${HAT}${ZZZ}</svg>`;
  const HUSH = `<svg viewBox="-22 -48 44 50" aria-hidden="true">${BODY}${FACE}<g filter="url(#puffThin)"><path d="M1.500-1V-8" stroke="#FF9A3D" stroke-width="4.400" stroke-linecap="round"/></g></svg>`;

  window.LAHGOG_SIGNS = {
    defs: DEFS,
    spark: SPARK,
    hush: HUSH,
    names: Object.keys(SIGNS),
    treat: (id) => `<svg class="treatart" viewBox="0 0 100 100" aria-hidden="true">${TREATS[id]}</svg>`,
    // What the symbols wear in each look: main, second, paper, dark.
    palette: {
      lahgog: ['#FF6478', '#FFC73D', '#FFF7F2', '#C81E4F'],
      simpleIcing: ['#F78FAB', '#FFD27A', '#FFFDF8', '#B83A62'],
      simpleHoney: ['#FFB52A', '#F08A12', '#FFF6DC', '#8A4B12'],
      simpleChocolate: ['#94603E', '#E9C9A0', '#FFF3E4', '#C2334D'],
      simpleParty: ['#A585F2', '#FFC94D', '#FFFFFF', '#E0508A'],
      simpleNight: ['#8C9BFF', '#FFD98A', '#EEF0FF', '#4A57B8'],
      simpleSea: ['#4DBBD6', '#FFB79E', '#FFFFFF', '#15708F'],
      simpleForest: ['#7FAE5A', '#E9B44C', '#FFF8EA', '#B5432E'],
      simpleSakura: ['#F29BB0', '#D9A58C', '#FFF8F2', '#B83A58'],
    },
    treats: Object.keys(TREATS),
    draw: (name) => (name === 'spark' ? SPARK : name === 'hush' ? HUSH : `<svg viewBox="0 0 100 100" aria-hidden="true">${SIGNS[name]}</svg>`),
  };
})();

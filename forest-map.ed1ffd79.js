/* eslint-disable */ // Written by tools/pages.mjs from content/app/forest-map.js: change it there.
// Where each thing is in play/forest.webp: x, y, width and height in its dots (1.5 to a step), its foot in steps, and its outline in
// squares of 8 steps, a row after a row. Written by tools/cakes.mjs forest.
(function (root) {
  'use strict';
  root.LahgogWood = {
    hogUp: [1382, 376, 156, 147, 52, 73, '0200 1fc0 3fe0 3ff0 7ff8 fff8 7ff8 fff0 7ff0 7ff0 3fc0 0000 0000'],
    hogSide: [1673, 376, 194, 143, 62, 79, '02000 0fc00 3fe00 7ff80 7ffc0 7ffc0 7fff0 7ffe0 7ffe0 7ff80 1ff80 0f100'],
    hogDown: [992, 376, 157, 162, 52, 84, '0300 1fc0 3fe0 7fe0 7ff0 7ff0 7ff8 7ff8 7ff0 3fe0 1fc0 0f80 1fc0 0000'],
    cake1: [517, 594, 127, 107, 42, 43, '1d0 7f8 7f8 ffc ffc ffe ffc 7f8 1e0'],
    cake2: [0, 594, 127, 125, 42, 55, '040 1f0 3f8 7f8 7fc ffc ffe ffc 7fc 3f8 000'],
    cake3: [1542, 376, 127, 146, 42, 69, '040 040 1e0 1f0 3f0 7f8 ffc ffc ffe ffc 7fc 3f0 000'],
    fox0: [1130, 594, 201, 104, 68, 61, '03c80 c3cc0 f3de0 7fff8 7fff0 0ff80 0ff80 03600 00000'],
    fox1: [1335, 594, 201, 104, 68, 61, '03880 c38c0 f39e0 7fff8 7fff0 07f80 07f00 08180 00080'],
    boar0: [1219, 0, 252, 215, 89, 130, '0e0000 1f0000 7f0000 ff0000 fe0000 f80000 720000 020000 000100 11ffc0 13ffe0 0ffff0 07fff8 07fff0 07ffd0 01fe00 01cc00 00c000'],
    boar1: [1475, 0, 252, 215, 89, 130, '0e0000 1f0000 7f0000 ff0000 fe0000 f80000 720000 020000 000100 11ffc0 13ffe0 0ffff0 07fff8 07fff0 03ffd0 03ff00 060380 000180'],
    bear0: [0, 376, 282, 214, 77, 122, '000020 000020 0000e0 0000e0 03f1f0 0ffff8 3ffff8 fffffe fffffe 7ffffe 7ffff8 7fffe0 7fffc0 3fffc0 1fff00 0fbe00 0f9e00 070000'],
    bear1: [286, 376, 282, 214, 77, 122, '000020 000020 0000e0 0000e0 03f1f0 0ffff8 3ffff8 fffffe fffffe 7ffffe 7ffff8 3fffe0 3fff00 1fff00 7df780 7803c0 7803c0 000180'],
    rabbit0: [398, 594, 115, 112, 33, 69, '040 060 060 038 3fc ff8 7e0 3e0 3e0 000'],
    rabbit1: [276, 594, 118, 113, 35, 76, '040 060 070 038 7f8 ff8 ff0 7e0 e10 000'],
    deer0: [572, 376, 206, 202, 52, 125, '00000 00100 00000 00180 001f0 001f8 001f0 1fb80 fff80 fff00 7ff00 7fe00 6ff00 d0500 10d00 18800 18000'],
    deer1: [782, 376, 206, 202, 52, 125, '00000 00100 00000 00180 001f0 001f8 001f0 0fb80 fff80 fff00 7ff00 3fe00 3fe00 78a00 58300 c0100 00100'],
    pine: [576, 0, 187, 299, 62, 185, '0100 0080 0380 07c0 03c0 07e0 0fe0 0fe0 0fe0 0fe0 1ff0 1ff0 1ff8 0ff8 3ff8 7ff8 1ff8 3ff8 3ffe 3ffc 7ffe 3ffc 1ff8 1fe8 0000'],
    tall: [199, 0, 191, 370, 66, 227, '0080 0180 0380 03c0 03e0 07e0 07e0 07f0 07e0 07e0 0ff0 0ff0 07f0 1ff0 0ff8 1ff8 0ff8 1ff8 1ffc 1ffe 3ffe 3ffc 1ff8 3ffe 3ffc 7ffe 7ffc 1ffc 0ff0 01c0 0000'],
    oak: [767, 0, 223, 234, 72, 146, '00400 03e00 07f80 0ffc0 0ffc0 1fff0 3fff0 7fffc 7fffc 7fffc 7fffc 7fff8 7fff0 fffc8 17fa0 02c00 00c00 00c00 00c00 00000'],
    tuft: [648, 594, 160, 105, 53, 50, '0700 0fc0 3fc0 7ff0 7ff8 7ff8 7ff0 3980 2000'],
    rock: [0, 723, 147, 102, 46, 45, '1e00 3f80 7f80 ffc0 fff0 fff0 fff0 7ff0 0000'],
    stump: [131, 594, 141, 123, 42, 53, '1f0 3f8 7f8 ffc 7fc ffc ffe fff 7fe 7f0 000'],
    toadstools: [1195, 723, 119, 86, 42, 41, '3c0 7e0 7e0 7f8 7fc fbc 410 000'],
    pineSnow: [394, 0, 178, 304, 57, 183, '0200 0300 0300 0700 07c0 0fc0 0fc0 0fc0 1fc0 0fe0 3ff0 3fe0 1ff0 3ff0 7ff8 7ff8 3ff0 7ff8 fffc 7ffc 7ffc 7ff8 1ff4 0fe0 0400 0000'],
    tallSnow: [0, 0, 195, 372, 66, 225, '01000 01c00 03800 03c00 03e00 07e00 0fe00 0ff00 07f00 07f00 0ff00 0ff00 07f00 0ff00 1ff80 1ffc0 1ff80 1ff80 0ffc0 3ff80 1ffc0 1ffc0 3ffe0 7ffe0 fffe0 7ffe0 3ffe0 1ffc0 0ff00 01000 00000'],
    oakSnow: [994, 0, 221, 229, 72, 142, '03500 07f80 07fa0 1ffe0 1ffe0 1fff0 3fff8 ffffc ffffc ffffc ffffc 7fff8 7fff8 6bf60 03e00 00c00 00c00 00c00 00c00 00000'],
    tuftSnow: [812, 594, 163, 105, 53, 50, '0600 0f80 1fe0 7ff8 fff8 7ff8 7ff8 7390 0000'],
    rockSnow: [979, 594, 147, 105, 46, 47, '1e00 7f80 7f80 ffc0 fff0 fff0 fff0 7ff0 0e00'],
    log2: [752, 723, 297, 99, 99, 44, '7fffff0 ffffff0 ffffff8 ffffff8 ffffff8 ffffff8 ffffff8 ffffff0 0000000'],
    log3: [1540, 594, 447, 103, 149, 46, '0003e00000 fffffffff8 fffffffff8 fffffffff8 fffffffff8 fffffffff8 fffffffff8 fffffffff8 0000000000'],
    log4: [151, 723, 597, 102, 199, 46, '000001e000700 ffffffffffff8 ffffffffffffc ffffffffffffc ffffffffffffc ffffffffffffc ffffffffffffc ffffffffffff8 0000000000000'],
    pad: [1053, 723, 138, 96, 46, 36, '1f8 7fc ffe ffe fbe fbe 79c 118'],
    berry: [1409, 723, 51, 74, 17, 45, '60 70 f0 f0 f0 60 00'],
    star: [1318, 723, 87, 84, 29, 30, '10 38 fe fe 7c 7c 6c'],
    sign: [1153, 376, 225, 151, 75, 95, 'ffffe ffffe ffffe ffffe ffffe ffffe ffffc 18020 18020 18020 18020 18020 00020'],
  };
})(typeof window === 'undefined' ? globalThis : window);

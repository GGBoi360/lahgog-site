/* eslint-disable */ // Written by tools/pages.mjs from content/app/game-sprites.js: change it there.
// Pictures on one canvas, for a daily game in which everything moves (/game, docs/design/daily-games.md, "Speed"). With a graphics chip they are
// drawn by it: a hundred of them cost a weak phone a few milliseconds, where a hundred layers, or painting the screen again, cost
// it sixty and more. Without one (an old computer, a browser whose chip is switched off) the same calls draw them the plain way.
//
//   var S = window.LahgogSprites(canvas, K);
//   S.size(w, h, dots);  var sheet = S.sheet(image or canvas);  S.changed(sheet) after its picture changed;
//   S.begin(); S.draw(sheet, sx, sy, sw, sh, x, y, w, h, px, py, { flip, spin, wide, tall, seen }); S.end();
//   (x, y) is where the picture's own point (px, py) goes; it turns and grows around it.
window.LahgogSprites = function (canvas, K) {
  'use strict';
  var NONE = {}, MANY = 800; // pictures in one go
  var W = 1, H = 1, dots = 1, gl = null, flat = null, sheets = [];
  var S = { chip: false };

  // ---- with the chip ----
  var points = new window.Float32Array(MANY * 4 * 5), count = 0, using = null, program, where;
  function open() {
    var how = { alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: true, failIfMajorPerformanceCaveat: true };
    try { gl = canvas.getContext('webgl2', how) || canvas.getContext('webgl', how); } catch (_e) { gl = null; }
    if (!gl) return false;
    var part = function (kind, text) { var s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(program, s); };
    program = gl.createProgram();
    part(gl.VERTEX_SHADER, 'attribute vec2 a;attribute vec3 b;uniform vec2 u;varying vec3 v;void main(){v=b;gl_Position=vec4(a.x*u.x-1.,1.-a.y*u.y,0.,1.);}');
    part(gl.FRAGMENT_SHADER, 'precision mediump float;varying vec3 v;uniform sampler2D s;void main(){gl_FragColor=texture2D(s,v.xy)*v.z;}');
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    where = gl.getUniformLocation(program, 'u');
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, points.byteLength, gl.DYNAMIC_DRAW);
    // Two triangles for each picture, always the same way.
    var corners = new window.Uint16Array(MANY * 6);
    for (var i = 0; i < MANY; i++) corners.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3], i * 6);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, corners, gl.STATIC_DRAW);
    var a = gl.getAttribLocation(program, 'a'), b = gl.getAttribLocation(program, 'b');
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(b);
    gl.vertexAttribPointer(b, 3, gl.FLOAT, false, 20, 8);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    return true;
  }
  function bind(sheet) {
    if (!sheet.texture) { sheet.texture = gl.createTexture(); sheet.stale = true; }
    gl.bindTexture(gl.TEXTURE_2D, sheet.texture);
    if (!sheet.stale) return;
    sheet.stale = false;
    var new_ = typeof window.WebGL2RenderingContext !== 'undefined' && gl instanceof window.WebGL2RenderingContext;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet.source);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    // Smaller copies of it, for where it is shown small (an old phone's can't make them of every size).
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, new_ && sheet.small ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    if (new_ && sheet.small) gl.generateMipmap(gl.TEXTURE_2D);
  }
  function flush() {
    if (count) {
      bind(using);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, points.subarray(0, count * 20));
      gl.drawElements(gl.TRIANGLES, count * 6, gl.UNSIGNED_SHORT, 0);
    }
    count = 0;
  }
  canvas.addEventListener('webglcontextlost', function (event) { event.preventDefault(); });
  canvas.addEventListener('webglcontextrestored', function () {
    sheets.forEach(function (sheet) { sheet.texture = null; });
    open();
    if (gl) gl.viewport(0, 0, canvas.width, canvas.height);
  });

  S.chip = !/[?&]plain\b/.test(location.search) && open();
  if (!S.chip) { gl = null; flat = canvas.getContext('2d'); }

  S.size = function (w, h, sharp) {
    W = w;
    H = h;
    dots = S.chip ? sharp : Math.min(1.5, sharp);
    canvas.width = Math.round(W * dots);
    canvas.height = Math.round(H * dots);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    if (gl) gl.viewport(0, 0, canvas.width, canvas.height);
    S.dots = dots;
  };
  /** `small`: it is a sheet of things that may be shown smaller than they are. Places in it are told in its full size. */
  S.sheet = function (source, small) {
    var sheet = { source: source, small: Boolean(small), part: source.shrunk || 1, texture: null, stale: true };
    sheets.push(sheet);
    return sheet;
  };
  S.changed = function (sheet) { sheet.stale = true; };
  S.begin = function () {
    if (gl) {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(where, 2 / W, 2 / H);
      using = null;
    } else {
      flat.setTransform(1, 0, 0, 1, 0, 0);
      flat.clearRect(0, 0, canvas.width, canvas.height);
    }
  };
  /** `rough`: a soft shape of any size, for which the plain way needn't keep a copy of that size. */
  S.draw = function (sheet, sx, sy, sw, sh, x, y, w, h, px, py, how, rough) {
    how = how || NONE;
    var seen = how.seen === undefined ? 1 : how.seen;
    if (seen <= 0.004 || x + w * 2 < 0 || x - w * 2 > W || y + h * 2 < 0 || y - h * 2 > H) return;
    var ax = (how.wide === undefined ? 1 : how.wide) * (how.flip ? -1 : 1), ay = how.tall === undefined ? 1 : how.tall, spin = how.spin || 0;
    if (!gl) {
      var one = sheet.small && !rough ? K.fit(sheet.source, sx, sy, sw, sh, Math.max(1, Math.round(w * dots)), Math.max(1, Math.round(h * dots))) : null, c = Math.cos(spin) * dots, s = Math.sin(spin) * dots;
      flat.setTransform(c * ax, s * ax, -s * ay, c * ay, Math.round(x * dots), Math.round(y * dots));
      flat.globalAlpha = seen;
      if (one) flat.drawImage(one, -px, -py, w, h);
      else flat.drawImage(sheet.source, sx * sheet.part, sy * sheet.part, sw * sheet.part, sh * sheet.part, -px, -py, w, h);
      return;
    }
    if (using !== sheet || count >= MANY) { flush(); using = sheet; }
    var full = sheet.part, wide = sheet.source.naturalWidth || sheet.source.width, high = sheet.source.naturalHeight || sheet.source.height;
    var u0 = (sx * full) / wide, u1 = ((sx + sw) * full) / wide, v0 = (sy * full) / high, v1 = ((sy + sh) * full) / high;
    var l = -px * ax, r = (w - px) * ax, t = -py * ay, b = (h - py) * ay, cos = 1, sin = 0, i = count * 20;
    if (spin) { cos = Math.cos(spin); sin = Math.sin(spin); }
    points[i] = x + l * cos - t * sin; points[i + 1] = y + l * sin + t * cos; points[i + 2] = u0; points[i + 3] = v0; points[i + 4] = seen;
    points[i + 5] = x + r * cos - t * sin; points[i + 6] = y + r * sin + t * cos; points[i + 7] = u1; points[i + 8] = v0; points[i + 9] = seen;
    points[i + 10] = x + l * cos - b * sin; points[i + 11] = y + l * sin + b * cos; points[i + 12] = u0; points[i + 13] = v1; points[i + 14] = seen;
    points[i + 15] = x + r * cos - b * sin; points[i + 16] = y + r * sin + b * cos; points[i + 17] = u1; points[i + 18] = v1; points[i + 19] = seen;
    count++;
  };
  S.end = function () { if (gl) flush(); };
  return S;
};

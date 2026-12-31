/* What a blow looks like in the page fight. The painted strokes, claws, stones, sword and shield are the game's own pictures (m/hit.webp); this file only moves them. Everything is drawn on the canvas of the fight and is gone again by itself. */
window.FWHits = function (o) {      /* o: canvas owner's wake(), calm (media query), src, y (height of the bar), bodies (what moves when the wolf is struck), box (what shakes) */
  "use strict";
  var AT = { weak: [0, 1586, 559, 62], good: [0, 1129, 711, 141], strong: [0, 646, 772, 157], perfect: [0, 807, 833, 157], claw0: [364, 0, 188, 252], claw1: [556, 0, 192, 252], claw2: [0, 390, 186, 252], shield: [132, 0, 228, 320], sword: [0, 0, 128, 386], tongues: [230, 1274, 512, 128], rocks: [0, 1518, 768, 64], dust: [0, 1418, 576, 96], star: [0, 1274, 226, 140], steel: [578, 390, 250, 186], curl: [190, 390, 384, 192], plume: [306, 968, 302, 152], plume2: [0, 968, 302, 157] };
  var FIRE = "255,140,52", HOT = "255,214,150", STEEL = "222,206,178", BLUE = "96,176,255";
  var art = null, shows = [], bits = [], shield = null, spare = document.createElement("canvas"), sx = spare.getContext("2d");
  function load() { if (load.done) return; load.done = true; var i = new Image(); i.onload = function () { art = i; }; i.src = o.src; }
  function calm() { return o.calm.matches; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function lim(v, a, b) { return v < a ? a : v > b ? b : v; }
  function out3(t) { t = 1 - lim(t, 0, 1); return 1 - t * t * t; }
  function in2(t) { t = lim(t, 0, 1); return t * t; }
  function add(wait, ms, draw) { shows.push({ t: performance.now() + wait, ms: ms, draw: draw }); o.wake(); }
  function cell(g, n, x, y, w, h) { var c = AT[n]; if (art) g.drawImage(art, c[0], c[1], c[2], c[3], x - w / 2, y - h / 2, w, h); }
  function part(g, n, i, size, x, y, w, h, turn) { var c = AT[n]; if (!art) return; g.save(); g.translate(x, y); if (turn) g.rotate(turn); g.drawImage(art, c[0] + (i * size) % c[2], c[1] + Math.floor(i * size / c[2]) * c[3], size, c[3], -w / 2, -h / 2, w, h); g.restore(); }
  function light(g, x, y, r, rgb, a) { if (a <= 0) return; var G = g.createRadialGradient(x, y, 0, x, y, r); G.addColorStop(0, "rgba(" + rgb + "," + a + ")"); G.addColorStop(0.4, "rgba(" + rgb + "," + a * 0.42 + ")"); G.addColorStop(1, "rgba(" + rgb + ",0)"); g.globalCompositeOperation = "lighter"; g.fillStyle = G; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  function edge(g, W, H, rgb, a) { if (a <= 0) return; var G = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.max(W, H) * 0.68); G.addColorStop(0, "rgba(" + rgb + ",0)"); G.addColorStop(1, "rgba(" + rgb + "," + a + ")"); g.globalCompositeOperation = "lighter"; g.fillStyle = G; g.fillRect(0, 0, W, H); }

  /* a painted stroke that is drawn from one end to the other and burns away behind itself. from, to: 0..1 along its length */
  function stroke(g, n, x, y, w, h, turn, flip, from, to, alpha, glow) {
    var c = AT[n]; if (!art || to <= from) return; if (spare.width !== c[2] || spare.height !== c[3]) { spare.width = c[2]; spare.height = c[3]; } sx.globalCompositeOperation = "source-over"; sx.clearRect(0, 0, c[2], c[3]); sx.drawImage(art, c[0], c[1], c[2], c[3], 0, 0, c[2], c[3]);
    var m = sx.createLinearGradient(0, 0, c[2], 0), a = lim(from, 0, 1), b = lim(to, 0, 1), soft = 0.16, p1 = lim(a + 0.3, 0, 1), p2 = lim(b - soft, 0, 1); if (p1 > p2) p1 = p2 = (a + b) / 2;
    m.addColorStop(0, "rgba(0,0,0," + (from <= -0.3 ? 1 : 0) + ")"); m.addColorStop(a, "rgba(0,0,0," + (from <= -0.3 ? 1 : 0) + ")"); m.addColorStop(p1, "#000"); m.addColorStop(p2, "#000"); m.addColorStop(b, "rgba(0,0,0," + (to >= 1 + soft ? 1 : 0) + ")"); m.addColorStop(1, "rgba(0,0,0," + (to >= 1 + soft ? 1 : 0) + ")");
    sx.globalCompositeOperation = "destination-in"; sx.fillStyle = m; sx.fillRect(0, 0, c[2], c[3]);
    g.save(); g.translate(x, y); g.scale(flip, 1); g.rotate(turn); g.globalAlpha = alpha; g.globalCompositeOperation = "source-over"; g.drawImage(spare, -w / 2, -h / 2, w, h); if (glow) { g.globalAlpha = alpha * glow; g.globalCompositeOperation = "lighter"; g.drawImage(spare, -w / 2, -h / 2, w, h); } g.restore();
  }
  /* loose pieces: sparks with a tail, stones, dust */
  function spray(n, q) { if (calm()) return; if (o.small()) n = Math.ceil(n * 0.6); for (var i = 0; i < n; i++) { var b = q(i, n); b.t = -(b.wait || 0); b.life = b.life || 600; bits.push(b); } o.wake(); }
  function sparks(n, x, y, rgb, slow, fast, dir, wide, wait, rise) { spray(n, function () { var a = dir === null ? rnd(0, 6.283) : dir + rnd(-wide, wide), v = rnd(slow, fast); return { k: "spark", x: x + rnd(-0.03, 0.03), y: y + rnd(-0.03, 0.03), vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: rise ? -0.25 : 1.1, drag: rise ? 0.8 : 1.9, r: rnd(0.0016, 0.0046), c: Math.random() < 0.35 ? HOT : rgb, life: rnd(320, rise ? 1300 : 820), wait: wait || 0 }; }); }
  function stones(n, x, y, wideX, up, wait, big) { spray(n, function (i) { var s = rnd(-1, 1), v = rnd(0.35, 1) * up; return { k: "stone", i: Math.floor(rnd(0, 12)), x: x + s * wideX * 0.5, y: y + rnd(-0.02, 0.03), vx: s * rnd(0.35, 0.95) * (up + 0.25), vy: -v, g: 2.5, drag: 0.35, s: rnd(0.03, 0.068) * (big || 1), turn: rnd(0, 6), spin: rnd(-7, 7), life: rnd(620, 1050), wait: wait || 0 }; }); }
  function dust(n, x, y, wideX, up, wait, a) { spray(n, function () { var s = rnd(-1, 1); return { k: "dust", i: Math.floor(rnd(0, 6)), x: x + s * wideX * 0.5, y: y + rnd(-0.02, 0.04), vx: s * rnd(0.1, 0.42), vy: -rnd(0.12, 0.6) * up, g: 0, drag: 2.2, s: rnd(0.15, 0.3), turn: rnd(0, 6), spin: rnd(-0.8, 0.8), a: a || 0.5, life: rnd(700, 1250), wait: wait || 0 }; }); }
  function piece(g, b, W, H, dt) {
    b.t += dt; if (b.t < 0) return true; if (b.t >= b.life) return false; var s = Math.min(dt, 40) / 1000, k = b.t / b.life, B = Math.min(H, W); b.vx -= b.vx * b.drag * s; b.vy += (b.g - b.vy * b.drag) * s; b.x += b.vx * s; b.y += b.vy * s; var x = W / 2 + b.x * B, y = b.y * H;
    if (b.k === "spark") { g.globalCompositeOperation = "lighter"; g.globalAlpha = 1 - k * k; g.strokeStyle = "rgb(" + b.c + ")"; g.lineCap = "round"; g.lineWidth = Math.max(1, 2 * b.r * B * (1 - 0.6 * k)); g.beginPath(); g.moveTo(x, y); g.lineTo(x - b.vx * B * 0.032, y - b.vy * H * 0.032); g.stroke(); }
    else if (b.k === "stone") { g.globalCompositeOperation = "source-over"; g.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1; part(g, "rocks", b.i, 64, x, y, b.s * B, b.s * B, b.turn + b.spin * b.t / 1000); }
    else { g.globalCompositeOperation = "source-over"; g.globalAlpha = b.a * Math.min(1, b.t / 90) * (1 - k); var z = b.s * B * (0.7 + 0.9 * out3(k)); part(g, "dust", b.i, 96, x, y, z, z, b.turn + b.spin * b.t / 1000); }
    return true;
  }
  /* the wolf is thrown back, the stone frame jumps */
  function shove(px, wait) { if (calm()) return; setTimeout(function () { o.bodies.forEach(function (e) { if (e.animate) e.animate([{ transform: "none", filter: "brightness(1) saturate(1)" }, { transform: "translateY(" + -px + "px) scale(" + (1 - px / 420) + ")", filter: "brightness(1.12) saturate(.55)", offset: 0.16 }, { transform: "none", filter: "brightness(1) saturate(1)" }], { duration: 260 + px * 22, easing: "cubic-bezier(.2,.8,.3,1)" }); }); }, wait || 0); }
  function shake(px, up) { if (calm() || !o.box.animate) return; if (o.small()) px *= 0.6; var k = [{ transform: "translate(0,0)" }], n = 5; for (var i = 1; i <= n; i++) { var f = px * Math.pow(0.56, i - 1) * (i % 2 ? 1 : -1); k.push({ transform: "translate(" + (up ? f * 0.25 : f) + "px," + (up ? -f : f * 0.5) + "px)" }); } k.push({ transform: "translate(0,0)" }); o.box.animate(k, { duration: 190 + px * 17, easing: "ease-out" }); }

  /* ATTACK. The better the moment, the bigger: a thin dull stroke, a stroke of fire, a heavy one, and at Perfect the sword itself comes first and the whole bar burns */
  var SET = { weak: { n: "weak", w: 0.62, h: 0.1, a: 0.75, draw: 100, burn: 300, light: 0, land: 80 }, good: { n: "good", w: 0.98, h: 0.27, a: 1, draw: 100, burn: 480, light: 0.16, land: 90 }, strong: { n: "strong", w: 1.2, h: 0.36, a: 1, draw: 120, burn: 680, light: 0.26, land: 100 }, perfect: { n: "perfect", w: 1.4, h: 0.42, a: 1, draw: 140, burn: 900, light: 0.38, land: 230 } };
  function strike(kind, side, boosted) {
    var q = SET[kind], wait = q.land - q.draw * 0.6, turn = -0.46, x = 0.5, y = kind === "weak" ? 0.5 : 0.43, life = q.draw + q.burn; load();
    if (calm()) { add(0, 700, function (g, k, age, W, H) { var B = Math.min(W, H); stroke(g, q.n, W * x, H * y, q.w * B, q.h * B, turn, side, -1, 2, q.a * (age < 120 ? age / 120 : 1 - (age - 120) / 580), 0); }); return q.land; }
    add(wait, life, function (g, k, age, W, H) { var B = Math.min(W, H), to = age / q.draw * 1.16, from = (age - q.draw - 60) / (q.burn - 60) * 1.5 - 0.3, up = 0.03 * B * in2(k); stroke(g, q.n, W * x, H * y - up, q.w * B * (boosted ? 1.1 : 1), q.h * B * (1 + 0.18 * k), turn, side, from, to, q.a * (k > 0.75 ? (1 - k) / 0.25 : 1), kind === "weak" ? 0 : 0.55); });
    if (q.light) add(q.land - 10, 420, function (g, k, age, W, H) { light(g, W * x, H * y, H * (0.42 + q.light), FIRE, q.light * Math.min(1, age / 24) * (1 - out3(k))); if (kind === "perfect") edge(g, W, H, FIRE, 0.42 * (1 - k)); });
    var dir = side > 0 ? 2.62 : 0.52;
    if (kind === "weak") sparks(3, 0, y, "190,150,110", 0.15, 0.4, dir, 0.6, q.land);
    if (kind === "good") { sparks(14, 0, y, FIRE, 0.3, 1.0, dir, 0.7, q.land); shove(4, q.land); }
    if (kind === "strong") { sparks(34, 0, y, FIRE, 0.4, 1.6, dir, 0.7, q.land); dust(3, 0, 0.5, 0.3, 0.8, q.land, 0.3); shove(10, q.land); }
    if (kind === "perfect") { sword(side); sparks(46, 0, y, FIRE, 0.5, 2.1, null, 0, q.land); sparks(26, 0, y, FIRE, 0.1, 0.45, -1.57, 0.8, q.land + 60, true); dust(5, 0, 0.5, 0.4, 1, q.land, 0.34); lane(1); shove(16, q.land); }
    if (kind === "strong") lane(0.42);
    if (boosted === "guard" && kind !== "weak") sparks(16, 0, y, FIRE, 0.4, 1.4, null, 0, q.land); else if (boosted && kind !== "weak") { add(q.land - 20, 460, function (g, k, age, W, H) { g.globalCompositeOperation = "lighter"; g.globalAlpha = (1 - k) * 0.9; for (var i = 0; i < 3; i++) curl(g, i % 2, W * x, H * y, H * (0.12 + 0.34 * out3(k)), i * 2.09 + k * 1.6, H * 0.3); }); sparks(16, 0, y, BLUE, 0.4, 1.4, null, 0, q.land); }
    return q.land;
  }
  function sword(side) {      /* it comes from below, point first, away from the viewer, stands in the blow for a breath and is gone */
    add(0, 560, function (g, k, age, W, H) { if (!art) return; var p = in2(age / 215), hold = age > 215, z = 1.75 - 0.95 * p, x = W * (0.5 + 0.2 * side * (1 - p)), y = H * (1.42 - 0.78 * p) + (hold ? H * 0.05 * out3((age - 300) / 260) : 0), a = age < 330 ? 1 : 1 - (age - 330) / 230, h = H * 0.62 * z;
      g.save(); g.translate(x, y); g.rotate(-0.2 * side * (1 - p) - 0.1 * side); g.globalAlpha = Math.max(0, a); g.shadowColor = "rgba(255,150,60,.9)"; g.shadowBlur = H * 0.03 * (hold ? 1.5 : 0.7); cell(g, "sword", 0, 0, h * 128 / 386, h); g.restore(); });
  }
  function lane(share) {      /* flames run from the middle of the bar to its ends */
    var n = Math.round(26 * share) + 2, L = []; for (var i = -n; i <= n; i++) L.push({ f: i / n * share, wait: Math.abs(i / n) * 250 * share, ms: rnd(300, 520), h: rnd(0.12, 0.27) * (1 - 0.45 * Math.abs(i / n)), i: Math.floor(rnd(0, 8)), lean: rnd(-0.18, 0.18) });
    add(0, 860, function (g, k, age, W, H) { g.globalCompositeOperation = "lighter"; L.forEach(function (q) { var t = (age - q.wait) / q.ms; if (t <= 0 || t >= 1) return; var h = q.h * H * (0.5 + 0.7 * Math.sin(Math.PI * Math.pow(t, 0.7))), x = W / 2 + q.f * W * 0.43; g.globalAlpha = 0.85 * Math.sin(Math.PI * Math.pow(t, 0.6)); part(g, "tongues", q.i, 64, x, H * o.y - h * 0.42, h * 0.52, h, q.lean); }); });
  }
  function curl(g, i, x, y, r, turn, z) { g.save(); g.translate(x, y); g.rotate(turn); part(g, "curl", i, 192, 0, -r, z, z, 0); g.restore(); }

  /* GUARD. The shield stands in front until the bite lands on it; at a weak guard it comes too low, at a missed one there is none */
  function raise(tier) { load(); if (tier === "miss") { shield = null; return; } shield = { t: performance.now(), tier: tier, y: tier === "normal" ? 1.12 : 0.93, turn: tier === "normal" ? 0.2 : 0, hit: 0, end: 0 }; if (!calm()) { if (tier !== "normal") { stones(tier === "perfect" ? 12 : 7, 0, o.y, 0.2, 0.75, 0, 0.8); dust(tier === "perfect" ? 5 : 3, 0, o.y, 0.3, 0.8, 0, 0.4); shake(tier === "perfect" ? 5 : 3); } } o.wake(); }
  function lower(ms) { if (shield && !shield.end) { shield.end = performance.now() + (ms || 0); o.wake(); } }
  function drawShield(g, W, H, now) {
    if (!shield) return; var s = shield, a = Math.min(1, (now - s.t) / 130), y = s.y + (calm() ? 0 : 0.4 * (1 - out3((now - s.t) / 190))), z = 1, off = 0; if (s.end) { a *= 1 - (now - s.end) / 260; if (now >= s.end + 260) { shield = null; return; } if (now > s.end) y += 0.1 * in2((now - s.end) / 260); else a = Math.min(1, (now - s.t) / 130); }
    if (s.hit && !calm()) { var q = (now - s.hit) / 420; if (q < 1) { var e = Math.sin(Math.PI * Math.pow(q, 0.45)); z = 1 + 0.1 * e; y += 0.055 * e; off = Math.sin((now - s.hit) / 17) * 5 * (1 - q); } }
    var h = H * 0.86 * z; g.save(); g.globalCompositeOperation = "source-over"; g.globalAlpha = lim(a, 0, 1); g.translate(W / 2 + off, H * y); g.rotate(s.turn); g.shadowColor = "rgba(0,0,0,.8)"; g.shadowBlur = H * 0.04; cell(g, "shield", 0, 0, h * 228 / 320, h); g.restore();
  }
  function block(tier) {      /* the bite lands on the shield: light on the steel, stones and dust burst from below */
    if (shield) shield.hit = performance.now(); var p = tier === "perfect", s = tier === "strong";
    if (tier === "miss") return; add(0, 300, function (g, k, age, W, H) { var B = Math.min(W, H) * (p ? 0.95 : s ? 0.7 : 0.4); g.globalCompositeOperation = "lighter"; g.globalAlpha = (calm() ? 0.5 : 1) * (1 - k); cell(g, "steel", W / 2, H * 0.58, B * (0.6 + 0.5 * out3(k)), B * 0.744 * (0.6 + 0.5 * out3(k))); });
    add(0, 460, function (g, k, age, W, H) { light(g, W / 2, H * 0.62, H * (p ? 0.62 : 0.45), "255,222,164", (p ? 0.4 : s ? 0.26 : 0.1) * (calm() ? 0.5 : 1) * Math.min(1, age / 24) * (1 - k)); });
    stones(p ? 30 : s ? 17 : 6, 0, p || s ? 0.7 : 0.85, 0.75, p ? 1.75 : s ? 1.35 : 0.8, 0, p ? 1.15 : 0.95); dust(p ? 13 : s ? 8 : 3, 0, 0.82, 1.1, p ? 1.1 : 0.8, 0, p ? 0.62 : 0.5); sparks(p ? 30 : s ? 16 : 5, 0, 0.6, STEEL, 0.4, 1.5, -1.57, 1.3, 0); shake(p ? 11 : s ? 7 : 4, true);
  }
  function counter(tier) {      /* the answer: the shield itself is swung across the wolf and drags stones and dust with it. Returns the moment it lands */
    var land = 170, side = Math.random() < 0.5 ? 1 : -1, last = null; shield = null; if (calm()) { add(0, 520, function (g, k, age, W, H) { light(g, W / 2, H * 0.42, H * 0.5, "255,222,164", 0.2 * (1 - k)); }); return 60; }
    function where(p) { return [0.5 - side * (0.34 - 0.74 * p), 0.98 - 1.55 * p + 1.02 * p * p, side * (-0.7 + 1.5 * p)]; }
    add(0, 400, function (g, k, age, W, H) { var p = age < land ? in2(age / land) * 0.62 : 0.62 + 0.38 * out3((age - land) / 230), a = age < land + 90 ? 1 : 1 - (age - land - 90) / 140, h = H * 0.62, i; for (i = 3; i >= 0; i--) { var w = where(Math.max(0, p - i * 0.055)); g.save(); g.globalCompositeOperation = "source-over"; g.globalAlpha = lim(a, 0, 1) * (i ? 0.16 : 1); g.translate(W * w[0], H * w[1]); g.rotate(w[2]); if (!i) { g.shadowColor = "rgba(255,206,130,.75)"; g.shadowBlur = H * 0.03; } cell(g, "shield", 0, 0, h * 228 / 320, h); g.restore(); }
      if (last === null || age - last > 26) { last = age; if (p < 0.95) { var c = where(p); dust(1, (c[0] - 0.5) * W / Math.min(W, H), c[1], 0.1, 0.3, 0, 0.45); stones(1, (c[0] - 0.5) * W / Math.min(W, H), c[1], 0.1, 0.4, 0, 0.7); } } });
    add(land - 10, 280, function (g, k, age, W, H) { var B = Math.min(W, H) * 0.9 * (0.55 + 0.5 * out3(k)); g.globalCompositeOperation = "lighter"; g.globalAlpha = 1 - k; cell(g, "steel", W / 2, H * 0.42, B, B * 0.744); });
    add(land - 10, 480, function (g, k, age, W, H) { light(g, W / 2, H * 0.42, H * 0.6, "255,216,150", 0.34 * Math.min(1, age / 24) * (1 - k)); });
    stones(tier === "perfect" ? 22 : 12, 0, 0.44, 0.3, 1.1, land, 1.1); dust(tier === "perfect" ? 7 : 4, 0, 0.45, 0.4, 0.8, land, 0.5); sparks(26, 0, 0.42, STEEL, 0.4, 1.7, null, 0, land); shove(tier === "perfect" ? 16 : 11, land); setTimeout(function () { shake(tier === "perfect" ? 9 : 6); }, land); return land;
  }

  /* YOU ARE BITTEN: three tears across the picture; behind a poor guard they are short */
  function claws(share) {
    var L = [["claw0", -0.27, 0.0], ["claw1", 0.0, 34], ["claw2", 0.27, 68]], side = Math.random() < 0.5 ? 1 : -1; load();
    add(0, 640, function (g, k, age, W, H) { if (!art) return; var B = Math.min(W, H), h = B * (0.5 + 0.42 * share), w = h * 0.75; L.forEach(function (q) { var t = calm() ? 1 : lim((age - q[2]) / 95, 0, 1); if (t <= 0) return; var c = AT[q[0]], a = k < 0.3 ? 1 : 1 - (k - 0.3) / 0.7; g.save(); g.translate(W / 2 + side * q[1] * B * (0.7 + 0.45 * share), H * 0.46); g.scale(side, 1); g.globalAlpha = a; g.globalCompositeOperation = "source-over"; g.drawImage(art, c[0], c[1], c[2], c[3] * t, -w / 2, -h / 2, w, h * t); g.globalAlpha = a * 0.5; g.globalCompositeOperation = "lighter"; g.drawImage(art, c[0], c[1], c[2], c[3] * t, -w / 2, -h / 2, w, h * t); g.restore(); }); });
    sparks(Math.round(18 * share), 0, 0.46, FIRE, 0.4, 1.4, 1.9, 0.6, 60); shake(4 + 7 * share);
  }

  /* FOCUS: blue arms wind into the middle; when it slips they only flicker apart */
  function focus(tier) {
    load(); var p = tier === "perfect", s = tier === "strong", n = p ? 6 : s ? 4 : 2, got = p || s, ms = got ? 720 : 380;
    add(0, ms, function (g, k, age, W, H) { var e = got ? 1 - out3(k) : 0.5 + 0.5 * k, r = H * (got ? 0.05 + (p ? 0.52 : 0.38) * e : 0.2 * e + 0.08), a = got ? Math.sin(Math.PI * Math.pow(k, 0.6)) : 0.34 * (1 - k), i; g.globalCompositeOperation = "lighter"; g.globalAlpha = a * (calm() ? 0.6 : 1); for (i = 0; i < n; i++) curl(g, i % 2, W / 2, H * o.y, r, i * 6.283 / n + (calm() ? 0 : k * (got ? 3.4 : -0.7)), H * (got ? 0.2 + 0.26 * e : 0.16)); g.globalAlpha = 1; if (got) { light(g, W / 2, H * o.y, H * (p ? 0.5 : 0.34), BLUE, (p ? 0.42 : 0.26) * (calm() ? 0.5 : 1) * in2(k * 1.6) * (k > 0.62 ? (1 - k) / 0.38 : 1)); if (p) edge(g, W, H, BLUE, 0.3 * a); } });
    if (got) { var N = p ? 40 : 22, y = o.y; spray(N, function () { var a = rnd(0, 6.283), r = rnd(0.3, 0.6), v = r / 0.42; return { k: "spark", x: Math.cos(a) * r, y: y + Math.sin(a) * r * 0.8, vx: -Math.cos(a) * v, vy: -Math.sin(a) * v * 0.8, g: 0, drag: 0.5, r: rnd(0.0015, 0.0036), c: BLUE, life: rnd(260, 420), wait: rnd(0, 260) }; }); }
  }

  /* THE WOLF FALLS: it goes back to ash */
  function fall() {
    if (calm()) return; add(500, 2100, function (g, k, age, W, H) { g.globalCompositeOperation = "source-over"; [["plume", -0.16, 0], ["plume2", 0.17, 180]].forEach(function (q) { var t = lim((age - q[2]) / 1800, 0, 1); g.globalAlpha = 0.5 * Math.sin(Math.PI * Math.pow(t, 0.55)); var w = Math.min(W, H) * (0.6 + 0.5 * out3(t)); cell(g, q[0], W * (0.5 + q[1]), H * (0.76 - 0.12 * out3(t)), w, w * 0.51); }); });
    sparks(46, 0, 0.66, FIRE, 0.05, 0.5, -1.57, 0.9, 420, true); sparks(34, 0, 0.6, FIRE, 0.05, 0.4, -1.57, 1.0, 1000, true); setTimeout(function () { shake(5, true); }, 620);
  }

  function paint(g, W, H, now, dt) {
    g.save(); drawShield(g, W, H, now); g.restore();
    for (var i = 0; i < shows.length; i++) { var s = shows[i], age = now - s.t; if (age < 0) continue; if (age >= s.ms) { shows.splice(i--, 1); continue; } g.save(); s.draw(g, age / s.ms, age, W, H); g.restore(); }
    for (i = bits.length; i--;) { g.save(); if (!piece(g, bits[i], W, H, dt)) bits.splice(i, 1); g.restore(); }
  }
  return { load: load, strike: strike, raise: raise, lower: lower, block: block, counter: counter, claws: claws, focus: focus, fall: fall, paint: paint, busy: function () { return !!(shows.length || bits.length || shield); }, clear: function () { shows = []; bits = []; shield = null; } };
};

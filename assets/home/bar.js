/* The playable fight on flickerwake.com: one Ash Wolf, three moves, the timing of the game. Written for this page; no library, nothing from outside, nothing is stored or sent. */
(function () {
  "use strict";

  /* The rules. Times and widths are the game's (Standard, against the Ash Wolf): both flames start outside, meet at p = 1 and part again until p = 2.
     off = how far from the meeting point, in percent of the way. Health and damage are set so that the fight lasts about a minute and can be lost. */
  var RULES = {
    ms: { attack: 1700, guard: 1700, focus: 2040 },
    attack: [[2, "perfect", 2], [5, "strong", 1.2], [10, "good", 0.9], [20, "decent", 0.8], [30, "weak", 0.7], [999, "poor", 0.6]],
    guard: [[3, "perfect", 0.8], [7, "strong", 0.6], [18, "normal", 0.3], [999, "miss", 0]],
    focus: [[3.5, "perfect", 2.6], [7, "strong", 2], [18, "normal", 1], [999, "miss", 1]],
    wolf: 28, you: 36, strike: 3.5, bite: 4, opening: 2, counter: { perfect: 4, strong: 3 }
  };
  function grade(move, p) {
    var off = Math.abs(p - 1) * 100, L = RULES[move], i = 0;
    while (off > L[i][0] + 1e-9 && i < L.length - 1) i++;
    return { tier: L[i][1], value: L[i][2], off: off, early: p < 1, miss: move === "attack" ? off > 20 : off > 18 };
  }
  /* one turn, only numbers: g = grade(); s = { wolf, you, boost, from } is changed and what happened is returned. boost = the bonus kept for the next Attack, from = who earned it.
     Bonuses never add up, the larger one stays; ready = a new bonus was earned, kept = an earlier one is still there. */
  function settle(move, g, s) {
    var r = { hit: 0, bite: RULES.bite, counter: 0, ready: false, kept: false };
    function earn(x, from) { if (x > s.boost) { s.boost = x; s.from = from; r.ready = true; } else r.kept = s.boost > 1; }
    if (move === "attack") { r.hit = Math.max(1, Math.round(RULES.strike * g.value * s.boost)); s.boost = 1; s.from = ""; s.wolf = Math.max(0, s.wolf - r.hit); if (!s.wolf) r.bite = 0; }
    else if (move === "guard") {
      r.bite = Math.round(RULES.bite * (1 - g.value));
      r.counter = RULES.counter[g.tier] || 0;
      if (r.counter) { s.wolf = Math.max(0, s.wolf - r.counter); earn(RULES.opening, "guard"); }
    } else earn(g.value, "focus");
    s.you = Math.max(0, s.you - r.bite);
    return r;
  }
  if (typeof module !== "undefined" && module.exports) { module.exports = { RULES: RULES, grade: grade, settle: settle }; return; }

  var FILMS = { stand: ["wolf-stand.mp4", true], hit: ["wolf-hit.mp4"], bite: ["wolf-bite.mp4"], fall: ["wolf-fall.mp4"] };
  var CONTACT = 1.533, ANSWER_FROM = 0.75, GUARD_FROM = 0.3, BAR_Y = 0.66, HALF = 0.43;      /* second of the bite in its film; where the bite starts after your move, and after a guard; place and half length of the bar in the scene */
  var LOOK = { attack: ["255,122,34", "255,214,150"], guard: ["232,196,128", "255,244,214"], focus: ["70,160,255", "205,236,255"] }, NAME = { attack: "ATTACK", guard: "GUARD", focus: "FOCUS" }, ART = null;
  var CALL = {
    attack: { perfect: "Perfect strike", strong: "Strong strike", good: "Good strike", decent: "Strike", weak: "Weak strike", poor: "Weak strike" },
    guard: { perfect: "Perfect guard", strong: "Strong guard", normal: "Guard", miss: "Guard missed" },
    focus: { perfect: "Perfect focus", strong: "Strong focus", normal: "Focus slips", miss: "Focus slips" }
  };
  var START = "";      /* what to do stands in the two steps beside the buttons (.duel-how); this line only tells what happens */
  var AGAIN = "Press again when the two markers meet in the center.", HELP = "Wait until the two markers meet in the center, then press.";      /* "markers", because every move has its own on the bar */

  function setup(box) {
    var $ = function (q) { return box.querySelector(q); }, say = box.parentNode.querySelector(".duel-say"), guide = box.parentNode.querySelector(".duel-guide"), scene = $(".duel-scene"), still = $(".duel-still"), call = $(".duel-call"), hurt = $(".duel-hurt"), end = $(".duel-end"), moves = $(".duel-moves"), cv = $(".duel-bar"), g2 = cv.getContext("2d");
    var B = {}, V = {}, media = box.getAttribute("data-media") || "", calm = window.matchMedia("(prefers-reduced-motion: reduce)"), stills = true, films = "none";      /* films: none, loading, there, broken */
    var S = null, bar = null, run = 0, misses = 0, sparks = [], side = 1, last = 0, raf = 0;
    Array.prototype.forEach.call(moves.querySelectorAll("button"), function (b) { B[b.getAttribute("data-move")] = b; });
    var M = window.FWMotion, go, tries = 0, shown = 0, want = "stand", seen = true;      /* M starts the films (motion.js), go = its button, tries = how often a missing file was asked for, shown = number of the newest film, want = its name, seen = the wolf is in sight */

    function wait(ms) { var my = run; return new Promise(function (ok, no) { setTimeout(function () { my === run ? ok() : no(GONE); }, ms); }); }
    var GONE = {};      /* thrown into a turn that is over because the fight started anew */
    function state(s) { box.setAttribute("data-state", s); var free = s === "ready"; Object.keys(B).forEach(function (k) { if (free) B[k].removeAttribute("aria-disabled"); else B[k].setAttribute("aria-disabled", "true"); B[k].classList.toggle("live", !!bar && bar.move === k); }); }
    function tell(t, hush) { say.classList.toggle("hush", !!hush); say.textContent = t; }      /* hush: only for screen readers, because the lit second step already says it */
    /* the bonus kept for the next Attack stands beside its button until the blow lands; blue = earned with Focus, gold = with Guard */
    var next = document.createElement("i"); next.className = "duel-next"; next.innerHTML = "<b>Next Attack <em></em></b> <small></small>"; next.hidden = true; B.attack.appendChild(next);
    function by(f) { return f === "guard" ? "Guard" : "Focus"; }
    function bonus() { var on = S.boost > 1, t = "\u00d7" + S.boost; if (on) { next.querySelector("em").textContent = t; next.querySelector("small").textContent = "from " + by(S.from); next.className = "duel-next " + S.from; } next.hidden = !on; box.classList.toggle("boost", on); }
    function shout(t, small, kind) { call.textContent = t; if (small) { var m = document.createElement("small"); m.textContent = small; call.appendChild(m); } call.className = "duel-call on " + (kind || ""); }
    function health() { [[".duel-hp-wolf", S.wolf, RULES.wolf, "Ash Wolf"], [".duel-hp-you", S.you, RULES.you, "You"]].forEach(function (x) { var e = $(x[0]); e.querySelector(".duel-fill").style.transform = "scaleX(" + x[1] / x[2] + ")"; e.querySelector(".duel-lost").style.transform = "scaleX(" + x[1] / x[2] + ")"; e.querySelector(".duel-num").textContent = (x[3] === "You" ? "Your HP " : "") + x[1] + "/" + x[2]; }); }

    /* the wolf: four short films on top of each other. They load quietly when the box comes near; until then, or when films cannot play or less motion is wanted, the fight runs on still pictures. */
    function load() {
      if (films === "loading" || films === "there" || !M.on() || tries > 2) return; films = "loading"; tries++; hits.load();      /* a file that failed is asked for again with a later press, three times at most */
      Promise.all(Object.keys(FILMS).map(function (n) { return new Promise(function (ok) {
        var v = V[n]; if (!v) { v = V[n] = document.createElement("video"); v.muted = true; v.playsInline = true; v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.preload = "auto"; v.loop = !!FILMS[n][1]; v.disablePictureInPicture = true; v.src = media + FILMS[n][0]; $(".duel-films").appendChild(v); }
        if (v.readyState >= 3 && !v.error) return ok(true); v.addEventListener("canplaythrough", function () { ok(true); }, { once: true }); v.addEventListener("error", function () { ok(false); }, { once: true }); v.load(); }); })).then(function (L) { return L.every(Boolean); })
        .then(function (all) { films = all ? "there" : "broken"; go.fail(!all); if (all && box.getAttribute("data-state") === "ready") alive(); });
    }
    function stir() { if (films === "loading") Object.keys(V).forEach(function (n) { var v = V[n]; if (v.readyState < 3 && v.paused) M.play(v).then(function () { if (stills) { v.pause(); v.currentTime = 0; } }); }); }      /* some phones load a film only once it is started inside a press */
    function freeze(n) { stills = true; Object.keys(V).forEach(function (k) { V[k].pause(); }); $(".duel-films").hidden = true; picture(n); }
    function alive() { if (!M.on()) { if (!stills) freeze("stand"); return; } if (!stills || films !== "there") return; stills = false; $(".duel-films").hidden = false; show("stand"); park("bite", 0); park("hit", 0); park("fall", 0); }      /* only between two turns, so that no turn changes from stills to films in the middle */
    function again() { var v = V[want]; if (stills || !v || v.ended || !M.on() || want === "stand" && !seen) return; if (v.classList.contains("on") && v.style.zIndex === "2") { if (v.paused) M.play(v); } else show(want, v.currentTime, v.playbackRate); }      /* back in this tab, at whatever moment it was left: the film that belongs here goes on, and one whose start was cut off is started */
    function picture(n) { still.src = media + "wolf-" + (n === "hit" ? "stand" : n) + ".webp"; }
    function park(n, at) { var v = V[n]; if (stills || !v) return; v.pause(); if (Math.abs(v.currentTime - at) > 0.01) v.currentTime = at; }
    function show(n, at, rate) {
      if (stills) { picture(n); return Promise.resolve(); }
      var v = V[n]; at = at || 0; if (Math.abs(v.currentTime - at) > 0.02 && !(n === "stand" && !at)) v.currentTime = at; v.playbackRate = rate || 1;
      var mine = ++shown; want = n; return new Promise(function (ok) {
        var done = false, on = function () { if (done) return; done = true; if (mine !== shown || stills) return ok(); Object.keys(V).forEach(function (k) { V[k].style.zIndex = k === n ? 2 : V[k].classList.contains("on") ? 1 : 0; }); v.classList.add("on"); setTimeout(function () { if (v.style.zIndex === "2") Object.keys(V).forEach(function (k) { if (k !== n) { V[k].classList.remove("on"); V[k].pause(); } }); }, 180); ok(); };
        M.play(v).then(function (how) { if (how === "played") return on(); if (how !== "cut" && mine === shown) { if (how === "failed") { films = "broken"; go.fail(true); } freeze(n); } done = true; ok(); }); setTimeout(on, 400); });      /* "cut": the next film or a hidden tab interrupted this one; the film itself is fine */
    }

    /* the bar */
    function flames(move) {
      var ms = RULES.ms[move], my = run;
      return new Promise(function (ok, no) {
        bar = { move: move, ms: ms, t0: performance.now() + 60, p: 0, stop: null, end: 2, done: function (p) { if (bar.stop !== null) return; bar.stop = p; bar.at = performance.now(); if (my !== run) return no(GONE); ok(p); } };
        box.setAttribute("data-t0", bar.t0); state("bar"); if (window.FWFunnel) window.FWFunnel.start(); wake(); });
    }
    function press(e) {
      if (!bar || bar.stop !== null) return; var t = e && e.timeStamp, n = performance.now(); if (!t || Math.abs(n - t) > 400) t = n;      /* the time of the finger, not of the next picture */
      var p = (t - bar.t0) / bar.ms * 2; if (p > 0.02) bar.done(Math.min(2, p));
    }
    function wake() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(draw); } }
    function draw(now) {
      raf = 0; var dt = Math.min(50, now - last); last = now; var r = scene.getBoundingClientRect(), k = box.offsetWidth ? 1 : 0, d = Math.min(2, window.devicePixelRatio || 1), W = scene.clientWidth, H = scene.clientHeight; if (!k || !r.width) return;
      if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); } g2.setTransform(d, 0, 0, d, 0, 0); g2.clearRect(0, 0, W, H);
      if (bar) { if (bar.stop === null) { bar.p = Math.max(0, (performance.now() - bar.t0) / bar.ms * 2); if (bar.p >= bar.end) bar.done(2); } paintBar(W, H, now, dt); }
      paintSparks(W, H, dt); hits.paint(g2, W, H, now, dt); if (bar || sparks.length || hits.busy()) raf = requestAnimationFrame(draw);
    }
    function glow(x, y, r, rgb, a) { var G = g2.createRadialGradient(x, y, 0, x, y, r); G.addColorStop(0, "rgba(" + rgb + "," + a + ")"); G.addColorStop(0.35, "rgba(" + rgb + "," + a * 0.45 + ")"); G.addColorStop(1, "rgba(" + rgb + ",0)"); g2.fillStyle = G; g2.fillRect(x - r, y - r, 2 * r, 2 * r); }
    function paintBar(W, H, now, dt) {
      var c = LOOK[bar.move], u = Math.min(W, H) / 560, x0 = W / 2, y = H * BAR_Y, L = W * HALF, p = bar.stop === null ? bar.p : bar.stop, a = bar.stop === null ? Math.min(1, (now - (bar.born = bar.born || now)) / 160) : Math.max(0, 1 - Math.max(0, now - bar.at - 420) / 380), x = Math.min(1, Math.abs(p - 1)) * L, k = calm.matches ? 0 : now, i;
      if (a <= 0 && bar.stop !== null) { bar = null; return; } g2.save(); g2.globalAlpha = a;
      g2.save(); g2.translate(x0, y); g2.scale(1, 0.12); var sh = g2.createRadialGradient(0, 0, 0, 0, 0, L * 1.25); sh.addColorStop(0, "rgba(6,4,6,.72)"); sh.addColorStop(0.6, "rgba(6,4,6,.5)"); sh.addColorStop(1, "rgba(6,4,6,0)"); g2.fillStyle = sh; g2.fillRect(-L * 1.25, -L * 1.25, L * 2.5, L * 2.5); g2.restore();      /* so that the bar reads on every picture */
      LANE[bar.move](x0, y, L, W, u, x, p, k, a);
      star(x0, y, u, bar.move === "focus");
      g2.globalCompositeOperation = "lighter";
      for (i = -1; i <= 1; i += 2) { var fx = x0 + i * x, back = p < 1 ? i : -i; HEAD[bar.move](fx, y, u, back, k, i, a);
        if (bar.stop === null && !calm.matches && bar.p > 0) for (var q = 0; q < 2; q++) if (Math.random() < dt / 22) sparks.push({ x: fx, y: y, vx: back * (30 + Math.random() * 90) * u, vy: (Math.random() - 0.72) * 70 * u, t: 0, life: 260 + Math.random() * 420, r: (1 + Math.random() * 2.1) * u, c: c[Math.random() < 0.4 ? 1 : 0] }); }
      g2.globalCompositeOperation = "source-over"; if (bar.stop === null) title(NAME[bar.move], x0, y + 48 * u, u, bar.move === "focus" ? "190,214,235" : "236,214,176"); g2.restore();
    }
    function line(x1, x2, y, w, col) { g2.strokeStyle = col; g2.lineWidth = w; g2.beginPath(); g2.moveTo(x1, y); g2.lineTo(x2, y); g2.stroke(); }
    var LANE = {
      attack: function (x0, y, L, W, u) {      /* a red-orange line of fire from edge to edge */
        g2.globalCompositeOperation = "lighter"; line(0, W, y, 15 * u, "rgba(255,70,10,.16)"); g2.globalCompositeOperation = "source-over"; line(0, W, y, 6.4 * u, "#e8450f"); line(0, W, y, 2.8 * u, "#ffa046");
      },
      guard: function (x0, y, L, W, u) {      /* two gold rails that run together in the middle, rubble at both ends */
        var h = 15 * u, n = 0.34 * L, e = L + 20 * u, s;
        for (s = -1; s <= 1; s += 2) { var f = g2.createLinearGradient(x0 + s * n, 0, x0 + s * e, 0); f.addColorStop(0, "rgba(10,8,8,.72)"); f.addColorStop(1, "rgba(10,8,8,.2)"); g2.fillStyle = f; g2.fillRect(s < 0 ? x0 - e : x0 + n, y - h, e - n, 2 * h); }
        for (s = -1; s <= 1; s += 2) [[7, "rgba(60,38,14,.9)"], [4.6, "#b98a45"], [1.7, "#ffe9b8"]].forEach(function (q) { g2.strokeStyle = q[1]; g2.lineWidth = q[0] * u; g2.beginPath(); g2.moveTo(x0 - e, y + s * h); g2.lineTo(x0 - n, y + s * h); g2.bezierCurveTo(x0 - n * 0.5, y + s * h, x0 - n * 0.5, y + s * 3 * u, x0, y + s * 3 * u); g2.bezierCurveTo(x0 + n * 0.5, y + s * 3 * u, x0 + n * 0.5, y + s * h, x0 + n, y + s * h); g2.lineTo(x0 + e, y + s * h); g2.stroke(); });
        if (ART) for (s = -1; s <= 1; s += 2) { g2.save(); g2.translate(x0 + s * L * 0.99, y + 22 * u); g2.scale(s, 1); g2.drawImage(ART, 410, 74, 240, 64, -72 * u, -50 * u, 188 * u, 50 * u); g2.restore(); }
      },
      focus: function (x0, y, L, W, u, x, p, k, a) {      /* a dark blue ribbon with fine lightning in it, a gold coil at each end */
        var h = 13 * u, i, s, t; function edge(f) { return h * Math.pow(Math.max(0, 1 - f * f), 0.35) * (0.62 + 0.38 * Math.abs(f)); }
        g2.beginPath(); for (i = -40; i <= 40; i++) g2.lineTo(x0 + i / 40 * L, y - edge(i / 40)); for (i = 40; i >= -40; i--) g2.lineTo(x0 + i / 40 * L, y + edge(i / 40)); g2.closePath(); var f = g2.createLinearGradient(0, y - h, 0, y + h); f.addColorStop(0, "#1a4a80"); f.addColorStop(0.28, "#0a1c3a"); f.addColorStop(0.75, "#071329"); f.addColorStop(1, "#143e70"); g2.fillStyle = f; g2.fill(); g2.strokeStyle = "rgba(96,170,255,.75)"; g2.lineWidth = 1.5 * u; g2.stroke();
        g2.globalCompositeOperation = "lighter"; for (s = 0; s < 3; s++) { g2.strokeStyle = ["rgba(90,170,255,.8)", "rgba(170,220,255,.65)", "rgba(60,130,255,.7)"][s]; g2.lineWidth = (s === 1 ? 1 : 1.6) * u; g2.beginPath(); for (i = -60; i <= 60; i++) { t = i / 60; g2.lineTo(x0 + t * L, y + edge(t) * 0.62 * Math.sin(t * (9 + 4 * s) + k / (520 + 130 * s) + s * 2) * Math.cos(t * 5 - k / 900 + s)); } g2.stroke(); } g2.globalCompositeOperation = "source-over";
        for (s = -1; s <= 1; s += 2) [[5.4, "#4a3012"], [3.2, "#d9a552"], [1.1, "#ffeab8"]].forEach(function (q) { g2.strokeStyle = q[1]; g2.lineWidth = q[0] * u; g2.beginPath(); for (i = 0; i <= 40; i++) { t = i / 40 * 9.6; var r = (3 + 1.75 * t) * u; g2.lineTo(x0 + s * (L + 2 * u + Math.cos(t + 0.3) * r), y + Math.sin(t + 0.3) * r); } g2.stroke(); });
      }
    };
    var HEAD = {
      attack: function (x, y, u, back, k, i, a) {      /* a ball of fire with flames running behind it */
        var f = k ? 0.92 + 0.08 * Math.sin(k / 47 + i) : 1, n = 14, w = 10 * u, j; if (ART) { g2.globalCompositeOperation = "source-over"; for (j = 0; j < n; j++) { g2.globalAlpha = a * Math.pow(1 - j / n, 0.8); var sx = (j * 22 + Math.floor(k / 60) * 37 + (i > 0 ? 311 : 0)) % 744; g2.drawImage(ART, sx, 0, 23, 72, back > 0 ? x + j * w : x - (j + 1) * w, y - 31 * u, w + 0.6, 36 * u); } g2.globalAlpha = a; g2.globalCompositeOperation = "lighter"; }
        glow(x, y, 50 * u * f, "255,104,22", 0.9); glow(x, y, 21 * u, "255,206,112", 1); glow(x, y, 11 * u, "255,250,232", 1);
      },
      guard: function (x, y, u, back, k, i, a) {      /* a stone, light and splinters behind it */
        var g = g2.createLinearGradient(x, 0, x + back * 120 * u, 0); g.addColorStop(0, "rgba(255,246,214,1)"); g.addColorStop(0.18, "rgba(255,222,150,.75)"); g.addColorStop(1, "rgba(255,200,110,0)"); g2.fillStyle = g; g2.fillRect(back > 0 ? x : x - 120 * u, y - 12 * u, 120 * u, 24 * u); glow(x + back * 12 * u, y, 26 * u, "255,226,160", 0.8);
        g2.globalCompositeOperation = "source-over"; if (ART) { for (var j = 0; j < 4; j++) { var q = 26 + 24 * j; g2.save(); g2.translate(x + back * q * u, y + Math.sin(j * 2.3 + k / 260) * 9 * u); g2.rotate(j + k / 420 * (j % 2 ? 1 : -1)); g2.drawImage(ART, (2 + j) * 66, 74, 64, 64, -7 * u, -7 * u, 14 * u, 14 * u); g2.restore(); } g2.save(); g2.translate(x, y); g2.scale(i, 1); g2.rotate(0.25); g2.drawImage(ART, 66, 74, 64, 64, -21 * u, -21 * u, 42 * u, 42 * u); g2.restore(); } g2.globalCompositeOperation = "lighter";
      },
      focus: function (x, y, u, back, k, i) {      /* a blue spark that jumps along the ribbon */
        glow(x, y, 40 * u, "40,130,255", 0.9); glow(x, y, 17 * u, "150,214,255", 1); glow(x, y, 8 * u, "245,252,255", 1); g2.strokeStyle = "rgba(180,226,255,.85)"; g2.lineWidth = 1.4 * u; for (var s = 0; s < 2; s++) { g2.beginPath(); g2.moveTo(x, y); for (var j = 1; j <= 6; j++) g2.lineTo(x + back * j * 11 * u, y + Math.sin(j * 2.4 + Math.floor(k / 70) * 1.7 + s * 2 + i) * 8 * u); g2.stroke(); }
      }
    };
    function star(x, y, u, ringed) {      /* where they meet: a star between two brackets, or on the needle of the Focus */
      var s, q; g2.globalCompositeOperation = "lighter"; glow(x, y, 34 * u, "255,214,150", 0.55); g2.globalCompositeOperation = "source-over"; g2.lineCap = "butt"; g2.strokeStyle = ringed ? "rgba(222,176,98,.95)" : "rgba(255,226,170,.7)"; g2.lineWidth = 1.6 * u; g2.beginPath(); g2.arc(x, y, 21 * u, 0, 7); g2.stroke();
      if (ringed) { g2.fillStyle = "#d9a552"; [-1, 1].forEach(function (s) { g2.beginPath(); g2.moveTo(x - 2.4 * u, y + s * 14 * u); g2.lineTo(x, y + s * 33 * u); g2.lineTo(x + 2.4 * u, y + s * 14 * u); g2.fill(); }); }
      else for (q = 0; q < 2; q++) for (s = -1; s <= 1; s += 2) { g2.strokeStyle = q ? "#fff6e2" : "rgba(20,10,6,.85)"; g2.lineWidth = (q ? 2.2 : 4.6) * u; g2.beginPath(); g2.moveTo(x + s * 3.5 * u, y - 27 * u); g2.lineTo(x + s * 10 * u, y - 27 * u); g2.lineTo(x + s * 10 * u, y + 27 * u); g2.lineTo(x + s * 3.5 * u, y + 27 * u); g2.stroke(); }
      g2.fillStyle = "#fffaf0"; g2.beginPath(); for (s = 0; s < 8; s++) { q = s * Math.PI / 4; var r = (s % 2 ? 2.6 : s % 4 ? 8.5 : 0) * u; if (s % 4 === 2) r = 21 * u; if (s % 4 === 0) r = 8 * u; g2.lineTo(x + Math.cos(q) * r, y + Math.sin(q) * r); } g2.closePath(); g2.fill();
    }
    function title(t, x, y, u, rgb) {      /* the name under the bar, spaced letter by letter */
      var z = Math.max(12, 17 * u), gap = z * 0.2, w = -gap, i, at; g2.font = "600 " + z + "px " + (getComputedStyle(box).fontFamily || "Georgia, serif"); g2.textBaseline = "middle"; g2.textAlign = "left"; for (i = 0; i < t.length; i++) w += g2.measureText(t[i]).width + gap; at = x - w / 2; g2.shadowColor = "#000"; g2.shadowBlur = 6; g2.fillStyle = "rgb(" + rgb + ")"; for (i = 0; i < t.length; i++) { g2.fillText(t[i], at, y); at += g2.measureText(t[i]).width + gap; } line(x - w / 2 - 34 * u, x - w / 2 - 9 * u, y, 1.2 * u, "rgba(" + rgb + ",.6)"); line(x + w / 2 + 9 * u, x + w / 2 + 34 * u, y, 1.2 * u, "rgba(" + rgb + ",.6)"); g2.shadowBlur = 0;
    }
    var hits = window.FWHits({ src: media + "hit.webp", calm: calm, y: BAR_Y, box: box, bodies: [$(".duel-films"), still], wake: wake, small: function () { return scene.clientWidth < 480; } }), snd = window.FWSound;
    function paintSparks(W, H, dt) {      /* what the two flames of the bar lose on their way */
      var u = Math.min(W, H) / 560, i; g2.save(); g2.globalCompositeOperation = "lighter";
      for (i = sparks.length; i--;) { var s = sparks[i]; s.t += dt; if (s.t >= s.life) { sparks.splice(i, 1); continue; } s.x += s.vx * dt / 1000; s.y += s.vy * dt / 1000; s.vy += 60 * u * dt / 1000; g2.globalAlpha = 1 - s.t / s.life; g2.fillStyle = "rgb(" + s.c + ")"; g2.beginPath(); g2.arc(s.x, s.y, s.r, 0, 7); g2.fill(); }
      g2.restore();
    }
    /* the damage flies up from the blow; the size tells how good it was */
    function number(n, kind, why) { var e = document.createElement("span"); e.className = "duel-dmg " + kind; e.setAttribute("aria-hidden", "true"); e.textContent = n; if (why) { var m = document.createElement("small"); m.textContent = why; e.appendChild(m); } scene.appendChild(e); setTimeout(function () { if (e.parentNode) e.parentNode.removeChild(e); }, 1300); }

    function how(g) { return g.tier === "perfect" ? "" : g.off > 20 ? (g.early ? "Too early" : "Too late") : g.early ? "A little early" : "A little late"; }
    /* the bite reaches you: how deep the tears and the red edge go, follows from how much got through */
    function bitten(r, g) {
      health(); if (!r.bite) return; var held = g && g.value >= 0.6, share = r.bite / RULES.bite; if (held) return;
      hits.claws(share); number(r.bite, "you" + (share < 1 ? " less" : "")); snd.play("hurt", { gain: 0.35 + 0.45 * share }); hurt.style.setProperty("--deep", share); hurt.classList.add("on"); setTimeout(function () { hurt.classList.remove("on"); }, 220);
    }
    function biteSounds(from, g) { var at = (CONTACT - from) * 1000; snd.play("growl", { at: at * 0.45, gain: 0.5 }); snd.play("bite", { at: at, gain: g && g.value ? 0.5 : 0.85 }); snd.play("snarl", { at: at, gain: 0.55 }); if (g && g.value) { snd.play("claw", { at: at, gain: 0.7 }); snd.play(g.value >= 0.6 ? "guard" : "block", { at: at, gain: g.tier === "perfect" ? 1 : 0.7, rate: g.tier === "perfect" ? 0.94 : 1.04 }); } }

    function turn(move) {
      var my = run; snd.quiet(); snd.wake(); hits.load(); if (misses >= 2) tell(HELP); else tell(AGAIN, true); call.className = "duel-call";
      park("bite", move === "guard" ? GUARD_FROM : ANSWER_FROM);
      return flames(move).then(function (p) {
        if (p === null) return state("ready");      /* the page was hidden: the move does not count */
        var g = grade(move, p), late = p >= 2, boosted = move === "attack" && S.boost > 1 ? S.from : "", times = "\u00d7" + S.boost, r = settle(move, g, S); misses = g.miss ? misses + 1 : 0; state("busy"); if (late) g.early = false; var h = how(g);
        function help(t) { return misses >= 2 ? HELP : t; }
        if (move === "guard") {
          /* as in the game: the guard stands first, then the bite lands on it, then the answer */
          shout(CALL.guard[g.tier], h, "guard"); tell(help("Here it comes.")); hits.raise(g.tier); if (g.value >= 0.6) snd.play("block", { gain: 0.45, rate: 1.25 });
          return wait(620).then(function () { show("bite", GUARD_FROM); biteSounds(GUARD_FROM, g); return wait((CONTACT - GUARD_FROM) * 1000); }).then(function () {
            hits.block(g.tier); shout(CALL.guard[g.tier], r.bite >= RULES.bite ? "" : RULES.bite - r.bite + " of " + RULES.bite + " blocked", "guard"); var c = r.counter; if (c) S.wolf += c; bitten(r, g); if (c) S.wolf -= c; if (!stills) V.bite.playbackRate = 1.5;
            tell(help(c ? "The shield holds." : r.bite >= RULES.bite ? "The bite goes through." : "Closer to the center blocks more.")); if (!c) { hits.lower(260); return wait(1100); }
            return wait(560).then(function () { var land = hits.counter(g.tier); snd.play("counter", { at: land, gain: 0.9 }); return wait(land); }).then(function () { shout("Counter", !S.wolf ? "" : r.ready ? "Next Attack \u00d7" + S.boost : "You still have \u00d7" + S.boost, "guard"); number(c, g.tier === "perfect" ? "strong" : "good"); snd.play("yelp", { at: 50, gain: 0.55 }); health(); show("hit", 0); if (S.wolf) bonus(); tell(help("Counter, " + c + " damage." + (S.wolf ? r.ready ? " Next Attack \u00d7" + S.boost + ", from Guard." : " You still have \u00d7" + S.boost + " from " + by(S.from) + "." : ""))); return wait(S.wolf ? 950 : 500); });
          });
        }
        if (move === "focus") {
          /* three things that must not sound alike: a new bonus, an earlier one that is still there, none at all */
          var good = g.value > 1, x = "\u00d7" + S.boost; if (h) h = ", " + h.toLowerCase();
          shout(CALL.focus[g.tier], r.ready ? "Next Attack " + x : r.kept ? (good ? "You still have " + x : "No new bonus, you still have " + x) : "No bonus earned" + h, "focus"); if (r.ready) bonus(); hits.focus(g.tier); if (good) snd.play("focus", { gain: g.tier === "perfect" ? 0.6 : 0.36, rate: g.tier === "perfect" ? 1.15 : 1.3 });
          tell(help(r.ready ? "Focus earned: your next Attack deals " + x + " damage." : r.kept ? (good ? "" : "No new bonus. ") + "Your next Attack stays at " + x + ", from " + by(S.from) + "." : "No bonus earned. Press closer to the center.")); return wait(good ? 1100 : 700).then(function () { return answer(r, 100); });
        }
        /* attack: four sizes of a hit that can be told apart without reading */
        var kind = { perfect: "perfect", strong: "strong", good: "good", decent: "good" }[g.tier] || "weak", land = hits.strike(kind, side = -side, boosted); shout(CALL.attack[g.tier], h, "attack");
        snd.play(kind === "perfect" ? "perfect" : "cut", { at: land, gain: { perfect: 1, strong: 0.85, good: 0.6, weak: 0.26 }[kind], rate: { perfect: 1, strong: 0.9, good: 1, weak: 1.2 }[kind] }); if (kind !== "weak") snd.play("yelp", { at: land + 60, gain: { perfect: 0.7, strong: 0.55, good: 0.38 }[kind] });
        return wait(land).then(function () {
          S.you += r.bite; health(); S.you -= r.bite;      /* the bite is already reckoned with, but it has not landed yet */
          bonus(); number(r.hit, kind + (boosted ? " boosted " + boosted : ""), boosted && by(boosted) + " " + times); if (kind === "perfect") shakeBar(); tell(help(CALL.attack[g.tier] + ", " + r.hit + " damage" + (boosted ? " with " + by(boosted) + " " + times : "") + "." + (S.wolf ? " The wolf bites back." : ""))); if (!S.wolf) return wait(kind === "perfect" ? 260 : 160);
          if (kind !== "weak") { show("hit", 0, kind === "good" ? 1 : 0.35); if (kind !== "good") setTimeout(function () { if (!stills && V.hit) V.hit.playbackRate = 1; }, kind === "perfect" ? 120 : 70); }      /* a breath of standing still in a heavy blow, as in the game */
          return answer(r, kind === "weak" ? 620 : kind === "perfect" ? 1150 : 900);
        });
      }).then(function () {
        if (my !== run || !S) return; if (!S.wolf) return over(true); if (!S.you) return over(false);
        call.className = "duel-call"; show("stand"); alive(); setTimeout(function () { if (my === run && box.getAttribute("data-state") === "ready") park("bite", 0); }, 260);      /* not when the next move has already begun */ state("ready"); if (misses < 2) tell(S.boost > 1 ? "Your move. Next Attack \u00d7" + S.boost + ", from " + by(S.from) + "." : "Your move.");
      }).catch(function (e) { if (e !== GONE) { console.warn("[duel]", e); state("ready"); } });
    }
    function answer(r, pause) { return wait(pause).then(function () { show("bite", ANSWER_FROM); biteSounds(ANSWER_FROM); return wait((CONTACT - ANSWER_FROM) * 1000); }).then(function () { call.className = "duel-call"; bitten(r); if (!stills) V.bite.playbackRate = 1.5; return wait(900); }); }
    function shakeBar() { var e = $(".duel-hp-wolf"); if (!calm.matches && e.animate) e.animate([{ transform: "none" }, { transform: "translateX(-6px)" }, { transform: "translateX(5px)" }, { transform: "translateX(-2px)" }, { transform: "none" }], { duration: 320 }); }

    function over(won) {
      if (window.FWFunnel) window.FWFunnel.finish(won);
      var my = run; bar = null; state("over"); call.className = "duel-call"; if (won) { show("fall", 0, 1.25); hits.fall(); snd.play("fall", { gain: 0.75 }); } tell(won ? "The Ash Wolf falls." : "You fall.", true);
      return wait(won ? 2600 : 500).then(function () { if (my !== run) return; $(".duel-end-h").textContent = won ? "The Ash Wolf falls" : "You fall"; $(".duel-end-p").textContent = won ? "Every fight in Flickerwake runs on this timing." : "Try Guard. The closer the two markers are when you press, the less the bite costs."; $(".duel-again").textContent = won ? "Fight again" : "Try again"; var go = $(".duel-end a"); go.href = go.href.replace(/utm_content=[a-z-]+/, "utm_content=" + (won ? "fight-won" : "fight-lost")); end.hidden = false; $(".duel-end-h").focus({ preventScroll: true }); });
    }
    function begin(again) {
      if (again && window.FWFunnel) window.FWFunnel.retry();
      run++; bar = null; sparks = []; hits.clear(); misses = 0; S = { wolf: RULES.wolf, you: RULES.you, boost: 1, from: "" }; bonus(); end.hidden = true; $(".duel-top").hidden = $(".duel-hp-you").hidden = moves.hidden = guide.hidden = false; hurt.classList.remove("on"); call.className = "duel-call"; health(); if (again) { show("stand"); park("bite", 0); park("hit", 0); park("fall", 0); } state("ready"); alive(); tell(START); if (again) B.attack.focus({ preventScroll: true });
    }

    var art = new Image(); art.onload = function () { ART = art; }; art.src = media + "bar.webp";
    [".duel-hp-wolf", ".duel-hp-you"].forEach(function (q) { var e = document.createElement("span"); e.className = "duel-lost"; $(q).insertBefore(e, $(q).firstChild); }); scene.appendChild(snd.button());
    /* a phone held upright: the steps stand between picture and buttons, so the buttons have to know how tall the steps are (large letters) */
    var steps = guide.querySelector(".duel-how"), tall = function () { box.style.setProperty("--how", steps.offsetHeight + "px"); }; begin(false); tall(); if (window.ResizeObserver) new ResizeObserver(tall).observe(steps); else window.addEventListener("resize", tall);
    ["bite", "fall"].forEach(function (n) { new Image().src = media + "wolf-" + n + ".webp"; });
    $(".duel-again").addEventListener("click", function () { begin(true); });
    var thrift = navigator.connection && navigator.connection.saveData, came = false, asleep = function () { return !!thrift && films === "none"; };      /* a visitor who saves data gets the films only with a press on the button */
    scene.appendChild(go = M.button(asleep)); moves.addEventListener("click", function () { if (films === "broken") load(); else stir(); }, true);
    M.onChange(function () { if (came || M.asked()) load(); if (box.getAttribute("data-state") === "ready") alive(); again(); });
    if (!window.IntersectionObserver) { came = true; load(); } else {
      if (!thrift) { var near = new IntersectionObserver(function (L) { if (L.some(function (x) { return x.isIntersecting; })) { near.disconnect(); came = true; load(); } }, { rootMargin: "700px 0px" }); near.observe(box); }
      new IntersectionObserver(function (L) { seen = L[L.length - 1].isIntersecting; if (seen) again(); else if (!stills && V.stand && V.stand.classList.contains("on")) V.stand.pause(); }).observe(box);      /* out of sight the wolf rests */
    }
    Object.keys(B).forEach(function (k) { B[k].addEventListener("click", function (e) { if (box.getAttribute("data-state") === "ready") turn(k); else if (e.detail === 0) press(e); }); });      /* a move begins with a click; detail 0 = a screen reader's press */
    [box, guide].forEach(function (x) { x.addEventListener("pointerdown", function (e) { if (bar && bar.stop === null && (e.button || 0) === 0 && !e.target.closest(".sound")) press(e); }); });      /* it stops anywhere on the box and on the two steps, at the moment of the touch */
    document.addEventListener("keydown", function (e) { if (!bar || bar.stop !== null || (e.key !== " " && e.key !== "Enter")) return; if (e.target !== document.body && !box.contains(e.target) || e.target.closest && e.target.closest(".sound")) return; e.preventDefault(); if (!e.repeat) press(e); });
    document.addEventListener("keyup", function (e) { if (e.key === " " && box.getAttribute("data-state") !== "ready" && moves.contains(e.target)) e.preventDefault(); });
    document.addEventListener("visibilitychange", function () { if (document.hidden) { snd.hush(); snd.quiet(); } if (document.hidden && bar && bar.stop === null) { var b = bar; bar = null; b.stop = 0; run++; S.hidden = true; show("stand"); park("bite", 0); state("ready"); tell("Your move."); } });
  }
  Array.prototype.forEach.call(document.querySelectorAll("[data-duel]"), setup);
})();

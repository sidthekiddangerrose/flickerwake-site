/* The light on the start page: it follows the mouse over the people and stays with the one it reached last. Without this script everybody is simply lit. */
(function () {
  "use strict";
  /* the small Wishlist in the corner steps back while a large one is on the screen */
  var stay = document.querySelector(".stay"), big = document.querySelectorAll(".b-fire"), seen = 0;
  if (window.IntersectionObserver) { var eye = new IntersectionObserver(function (L) { L.forEach(function (e) { e.target.seen = e.isIntersecting; }); seen = Array.prototype.some.call(big, function (b) { return b.seen; }); stay.classList.toggle("off", seen); }, { threshold: 0.6 }); Array.prototype.forEach.call(big, function (b) { eye.observe(b); }); }

  /* films open over the page; Close, Escape or a click beside the film brings the visitor back to the same place. Without this script they play where they stand. */
  if (window.HTMLDialogElement) (function () {
    var show = document.createElement("dialog"), v = document.createElement("video"), bar = document.createElement("div"), name = document.createElement("p"), shut = document.createElement("button");
    show.className = "show"; bar.className = "show-bar"; shut.type = "button"; shut.textContent = "Close"; v.controls = true; v.playsInline = true; bar.appendChild(name); bar.appendChild(shut); show.appendChild(bar); show.appendChild(v); document.body.appendChild(show);
    Array.prototype.forEach.call(document.querySelectorAll("video[data-film]"), function (f) {
      var fig = f.parentNode, b = document.createElement("button"); b.type = "button"; b.className = "film-play"; b.setAttribute("aria-label", "Play " + f.getAttribute("data-film")); f.controls = false; f.tabIndex = -1; f.setAttribute("aria-hidden", "true"); fig.classList.add("can"); fig.insertBefore(b, f.nextSibling);
      b.addEventListener("click", function () { name.textContent = fig.querySelector("figcaption").textContent; show.setAttribute("aria-label", name.textContent); v.poster = f.poster; v.src = f.currentSrc || f.src; show.showModal(); v.focus(); var p = v.play(); if (p) p.catch(function () {}); }); });
    shut.addEventListener("click", function () { show.close(); });
    show.addEventListener("click", function (e) { if (e.target === show) show.close(); });
    show.addEventListener("close", function () { v.pause(); v.removeAttribute("src"); v.load(); });
  })();

  var row = document.querySelector("[data-light]"); if (!row) return;
  var people = Array.prototype.slice.call(row.querySelectorAll(".person")), calm = window.matchMedia("(prefers-reduced-motion: reduce)"), tall = window.matchMedia("(max-width: 760px)");
  var glow = document.createElement("li"), lit = null, now = null, aim = null, raf = 0, spots = [], free = false, held = 0;
  glow.className = "glow"; glow.setAttribute("aria-hidden", "true"); row.insertBefore(glow, row.firstChild); row.classList.add("has-light"); document.querySelector(".people-hint").hidden = false;

  function measure() { var R = row.getBoundingClientRect(); spots = people.map(function (p) { var w = p.querySelector(".warm"), r = w.getBoundingClientRect(), c = p.getBoundingClientRect(); return { el: w, x: r.left - R.left, y: r.top - R.top, left: c.left - R.left, right: c.right - R.left, faceX: c.left + c.width / 2 - R.left, faceY: r.top - R.top + r.height * 0.4 }; }); }
  function light(p) { if (p === lit) return; people.forEach(function (q) { var on = q === p; q.classList.toggle("lit", on); q.querySelector("button").setAttribute("aria-pressed", on ? "true" : "false"); }); lit = p; }
  function rest() { var s = spots[people.indexOf(lit)]; if (s) go(s.faceX, s.faceY); }
  function go(x, y) { aim = { x: x, y: y }; if (!now || calm.matches) now = { x: x, y: y }; if (!raf) raf = requestAnimationFrame(step); }
  function step() {
    raf = 0; var dx = aim.x - now.x, dy = aim.y - now.y; now.x += dx * 0.16; now.y += dy * 0.16; if (Math.abs(dx) + Math.abs(dy) < 0.6) { now.x = aim.x; now.y = aim.y; } else raf = requestAnimationFrame(step);
    spots.forEach(function (s) { s.el.style.setProperty("--x", (now.x - s.x).toFixed(1) + "px"); s.el.style.setProperty("--y", (now.y - s.y).toFixed(1) + "px"); }); glow.style.transform = "translate(" + now.x.toFixed(1) + "px," + now.y.toFixed(1) + "px)";
  }
  function pick(p) { light(p); if (!free) rest(); }

  row.addEventListener("pointermove", function (e) { if (e.pointerType === "touch" || tall.matches) return; free = true; var R = row.getBoundingClientRect(), x = e.clientX - R.left; go(x, e.clientY - R.top); spots.forEach(function (s, i) { if (x >= s.left && x < s.right) light(people[i]); }); });
  row.addEventListener("pointerleave", function () { free = false; rest(); });
  people.forEach(function (p) { var b = p.querySelector("button"); b.addEventListener("focus", function () { if (b.matches(":focus-visible")) { free = false; pick(p); } }); b.addEventListener("click", function () { held = performance.now(); pick(p); }); });
  /* on a phone the people stand one below the other: the one in the middle of the screen is lit, a tap lights any other */
  var due = 0; window.addEventListener("scroll", function () { if (!tall.matches || due || performance.now() - held < 900) return; due = requestAnimationFrame(function () { due = 0; var best = null, d = 1e9; people.forEach(function (p) { var r = p.getBoundingClientRect(), k = Math.abs(r.top + r.height * 0.42 - innerHeight / 2); if (k < d) { d = k; best = p; } }); if (best) pick(best); }); }, { passive: true });
  function again() { measure(); if (lit) rest(); }
  light(people[0]); again(); window.addEventListener("resize", again); window.addEventListener("load", again); if (window.ResizeObserver) new ResizeObserver(again).observe(row);
})();

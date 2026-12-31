/* The light on the start page: a torch that follows the mouse over the people. Its light stays with the one it reached last; a click lets this person speak and opens the longer story. Without this script everybody is simply lit. */
(function () {
  "use strict";
  /* the small Wishlist in the corner steps back while a large one is on the screen */
  var stay = document.querySelector(".stay"), big = document.querySelectorAll(".b-fire"), seen = 0;
  if (window.IntersectionObserver) { var eye = new IntersectionObserver(function (L) { L.forEach(function (e) { e.target.seen = e.isIntersecting; }); seen = Array.prototype.some.call(big, function (b) { return b.seen; }); stay.classList.toggle("off", seen); }, { threshold: 0.6 }); Array.prototype.forEach.call(big, function (b) { eye.observe(b); }); }

  /* films open over the page; Close, Escape, a click beside the film or the browser's Back brings the visitor back to the same place. Without this script they play where they stand. */
  if (window.HTMLDialogElement) (function () {
    var show = document.createElement("dialog"), at = null, v = document.createElement("video"), bar = document.createElement("div"), name = document.createElement("p"), shut = document.createElement("button");
    show.className = "show"; bar.className = "show-bar"; shut.type = "button"; shut.textContent = "Close"; v.controls = true; v.playsInline = true; bar.appendChild(name); bar.appendChild(shut); show.appendChild(bar); show.appendChild(v); document.body.appendChild(show);
    Array.prototype.forEach.call(document.querySelectorAll("video[data-film]"), function (f) {
      var fig = f.parentNode, b = document.createElement("button"); b.type = "button"; b.className = "film-play"; b.setAttribute("aria-label", "Play " + f.getAttribute("data-film")); f.controls = false; f.tabIndex = -1; f.setAttribute("aria-hidden", "true"); fig.classList.add("can"); fig.insertBefore(b, f.nextSibling);
      b.addEventListener("click", function () { if (window.FWSound) window.FWSound.quiet(); name.textContent = fig.querySelector("figcaption").textContent; show.setAttribute("aria-label", name.textContent); v.poster = f.poster; v.muted = !!(window.FWSound && !window.FWSound.isOn()); v.src = f.currentSrc || f.src; at = window.scrollY; history.scrollRestoration = "manual"; show.showModal(); history.pushState({ film: true }, ""); v.focus(); var p = v.play(); if (p) p.catch(function () {}); }); });
    shut.addEventListener("click", function () { show.close(); });
    show.addEventListener("click", function (e) { if (e.target === show) show.close(); });
    show.addEventListener("close", function () { v.pause(); v.removeAttribute("src"); v.load(); if (history.state && history.state.film) history.back(); });
    window.addEventListener("popstate", function () { if (show.open) show.close(); if (at !== null) { window.scrollTo({ top: at, behavior: "instant" }); at = null; history.scrollRestoration = "auto"; } });      /* the page stands where it stood, also where the scroll bar takes room */
  })();

  var row = document.querySelector("[data-light]"); if (!row) return;
  var people = Array.prototype.slice.call(row.querySelectorAll(".person")), calm = window.matchMedia("(prefers-reduced-motion: reduce)"), tall = window.matchMedia("(max-width: 760px)");
  var glow = document.createElement("li"), lit = null, now = null, aim = null, raf = 0, spots = [], free = false, held = 0;
  glow.className = "glow"; glow.setAttribute("aria-hidden", "true"); row.insertBefore(glow, row.firstChild); row.classList.add("has-light"); document.querySelector(".people-hint").hidden = false;

  function measure() { var R = row.getBoundingClientRect(); spots = people.map(function (p) { var w = p.querySelector(".warm"), r = w.getBoundingClientRect(), c = p.getBoundingClientRect(); return { el: w, x: r.left - R.left, y: r.top - R.top, left: c.left - R.left, right: c.right - R.left, faceX: c.left + c.width / 2 - R.left, faceY: r.top - R.top + r.height * 0.4 }; }); }
  function light(p) { if (p === lit) return; people.forEach(function (q) { q.classList.toggle("lit", q === p); }); lit = p; }
  function rest() { var s = spots[people.indexOf(lit)]; if (s) go(s.faceX, s.faceY); }
  function go(x, y) { aim = { x: x, y: y }; if (!now || calm.matches) now = { x: x, y: y }; if (!raf) raf = requestAnimationFrame(step); }
  function step() {
    raf = 0; var dx = aim.x - now.x, dy = aim.y - now.y; now.x += dx * 0.16; now.y += dy * 0.16; if (Math.abs(dx) + Math.abs(dy) < 0.6) { now.x = aim.x; now.y = aim.y; } else raf = requestAnimationFrame(step);
    spots.forEach(function (s) { s.el.style.setProperty("--x", (now.x - s.x).toFixed(1) + "px"); s.el.style.setProperty("--y", (now.y - s.y).toFixed(1) + "px"); }); glow.style.transform = "translate(" + now.x.toFixed(1) + "px," + now.y.toFixed(1) + "px)";
  }
  function pick(p) { light(p); if (!free) rest(); }

  /* the torch in the visitor's hand, only where there is a mouse */
  var hall = row.closest(".people"), torch = document.createElement("li"), mouse = window.matchMedia("(hover:hover) and (pointer:fine)"), names = row.querySelector(".person-name"); torch.className = "torch"; torch.setAttribute("aria-hidden", "true"); row.insertBefore(torch, glow.nextSibling);
  hall.addEventListener("pointermove", function (e) {
    if (e.pointerType === "touch" || tall.matches || !mouse.matches) return; var R = row.getBoundingClientRect(), x = e.clientX - R.left, y = e.clientY - R.top, busy = !!e.target.closest(".hear,.sound,.shut") || e.clientY > names.getBoundingClientRect().top - 8;
    hall.classList.toggle("holds", !busy); torch.style.transform = "translate(" + (x + 62).toFixed(1) + "px," + (y + 104).toFixed(1) + "px) rotate(15deg)"; if (told) return;      /* held below and beside the pointer, so that it does not stand in front of the face; over names and words there is the normal pointer; while somebody tells, the light stays with them */
    free = true; go(x, y); spots.forEach(function (s, i) { if (x >= s.left && x < s.right) light(people[i]); });
  });
  hall.addEventListener("pointerleave", function () { free = false; hall.classList.remove("holds"); rest(); });

  /* a person tells: the words of the line stand under the name, the longer story beside it */
  var told = null, sound = window.FWSound;
  people.forEach(function (p) {
    var face = p.querySelector(".face"), hear = p.querySelector(".hear"), said = p.querySelector(".said"), long = p.querySelector(".long"), short = p.querySelector(".short"), lines = hear.getAttribute("data-lines").split("|"), first = hear.textContent, n = 0;
    hear.parentNode.hidden = false; if (sound) hear.parentNode.appendChild(sound.button()); face.setAttribute("aria-expanded", "false"); face.setAttribute("aria-controls", long.id);
    function speak() { var i = n % lines.length; n++; said.textContent = "\u201c" + lines[i] + "\u201d"; said.classList.remove("in"); void said.offsetWidth; said.classList.add("in"); hear.textContent = n % lines.length ? "Hear more" : "Hear again"; if (sound) sound.say(hear.getAttribute("data-voice") + (i + 1) + ".m4a"); }
    function open() { if (told && told !== p) told.shut(); told = p; free = false; pick(p); short.hidden = true; said.hidden = false; long.hidden = false; row.classList.add("telling"); p.classList.add("tells"); face.setAttribute("aria-expanded", "true"); }
    p.shut = function () { told = null; n = 0; hear.textContent = first; short.hidden = false; said.hidden = true; long.hidden = true; row.classList.remove("telling"); p.classList.remove("tells"); face.setAttribute("aria-expanded", "false"); if (sound) sound.quiet(); };
    face.addEventListener("focus", function () { if (face.matches(":focus-visible") && !told) { free = false; pick(p); } });
    face.addEventListener("click", function () { held = performance.now(); open(); speak(); });
    hear.addEventListener("click", function () { held = performance.now(); if (told !== p) open(); speak(); });
    p.querySelector(".shut").addEventListener("click", function () { held = performance.now(); p.shut(); face.focus({ preventScroll: true }); });
  });
  document.addEventListener("keydown", function (e) { if (e.key !== "Escape" || !told || document.querySelector("dialog[open]")) return; var p = told, inside = p.contains(document.activeElement); p.shut(); if (inside) p.querySelector(".face").focus({ preventScroll: true }); });
  /* on a phone the people stand one below the other: the one in the middle of the screen is lit, a tap lights any other */
  var due = 0; window.addEventListener("scroll", function () { if (!tall.matches || told || due || performance.now() - held < 900) return; due = requestAnimationFrame(function () { due = 0; var best = null, d = 1e9; people.forEach(function (p) { var r = p.getBoundingClientRect(), k = Math.abs(r.top + r.height * 0.42 - innerHeight / 2); if (k < d) { d = k; best = p; } }); if (best) pick(best); }); }, { passive: true });
  function again() { measure(); if (lit) rest(); }
  light(people[0]); again(); window.addEventListener("resize", again); window.addEventListener("load", again); if (window.ResizeObserver) new ResizeObserver(again).observe(row);
})();

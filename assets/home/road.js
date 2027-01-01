/* The road to Varos: the torch wakes the map, a click opens the place as a growing ring of light with its film. Without this script the map and the words stand one below the other. */
(function () {
  "use strict"; var HERE = document.currentScript.src.replace(/[^\/]*$/, "");      /* pictures and films lie beside this script */
  var land = document.querySelector("[data-road]"); if (!land) return;
  var road = land.closest(".road"), ground = land.querySelector(".ground"), stops = Array.prototype.slice.call(land.querySelectorAll(".stop")), calm = window.matchMedia("(prefers-reduced-motion: reduce)"), M = window.FWMotion, move = M.button(), mouse = window.matchMedia("(hover:hover) and (pointer:fine)"), now = null, aim = null, raf = 0, at = -1, back = 0, gone = 0, since = 0, wide = 0, left = 0, held = false, touch = false, px = 0, py = 0, lit = -1;      /* at = the open place; left = when "To the map" was pressed; held = the mouse is over the map, px and py = where it stands in the window; touch = the last press was a finger; lit = the place whose name is lit */
  road.classList.add("has-road"); road.querySelector(".road-hint").hidden = false;
  function make(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  var marks = stops.map(function (s, i) { var b = make("button", "mark"); b.type = "button"; b.appendChild(make("span", "", s.querySelector("h3").textContent)); s.appendChild(b); return b; });
  var torch = make("div", "torch"); torch.setAttribute("aria-hidden", "true"); land.appendChild(torch);

  /* the place: one frame for all of them */
  var place = make("div", "place"), still = make("img"), film = make("video"), words = make("div", "place-words"), told = make("div"), name = make("h3"), text = make("p"), acts = make("div", "place-acts"), prev = make("button", "", "Back"), next = make("button", "", "Follow the road"), shut = make("button", "", "To the map");
  place.setAttribute("role", "group"); still.alt = ""; film.muted = true; film.loop = true; film.playsInline = true; film.setAttribute("aria-hidden", "true"); [prev, next, move, shut].forEach(function (b) { b.type = "button"; acts.appendChild(b); }); told.appendChild(name); told.appendChild(text); told.setAttribute("aria-live", "polite"); words.appendChild(told); words.appendChild(acts); place.appendChild(still); place.appendChild(film); place.appendChild(words); land.appendChild(place); place.inert = true;
  /* the press areas of two places may overlap at the rim on a phone: what lies closest to the finger opens (dot or name); keys and scripts mean the place itself */
  function meant(i, x, y) { var best = 1e9, k = i; marks.forEach(function (m, j) { var d = gap(j, x, y); if (d < best) { best = d; k = j; } }); return k; }
  function gap(j, x, y) { var n = marks[j].querySelector("span").getBoundingClientRect(), L = land.getBoundingClientRect(), s = spot(j), u = L.left + s.x, v = L.top + s.y; return Math.min.apply(null, [[n.left, n.top, n.right, n.bottom], [u - 7, v - 7, u + 7, v + 7]].map(function (r) { return Math.hypot(Math.max(r[0] - x, 0, x - r[2]), Math.max(r[1] - y, 0, y - r[3])); })); }
  /* the mouse: ONE target for the light and for the click, so that what lights up is what opens. First the name and its dot, then the closest dot within 90 px, otherwise nothing. Measured from the mouse itself, not from the glow that trails behind it */
  function pick(x, y) { var L = land.getBoundingClientRect(), best = 1e9, k = -1; marks.forEach(function (m, j) { var b = m.getBoundingClientRect(), d; if (x < b.left || x > b.right || y < b.top || y > b.bottom) return; d = gap(j, x, y); if (d < best) { best = d; k = j; } });
    if (k < 0) { best = 90; marks.forEach(function (m, j) { var s = spot(j), d = Math.hypot(L.left + s.x - x, L.top + s.y - y); if (d < best) { best = d; k = j; } }); } return k; }
  function show(k) { lit = k; marks.forEach(function (m, i) { m.classList.toggle("near", i === k); }); }
  function spot(i) { var m = marks[i], x = 0, y = parseFloat(getComputedStyle(m).paddingTop) + 7 - m.offsetHeight / 2, e = m; while (e && e !== land) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return { x: x, y: y }; }
  function fill(i) {
    at = i; var k = stops[i].getAttribute("data-place"); if (window.FWFunnel) window.FWFunnel.place(k); name.textContent = stops[i].querySelector("h3").textContent; text.textContent = stops[i].querySelector("p").textContent; marks[i].classList.add("been"); prev.hidden = i === 0; next.hidden = i === stops.length - 1;
    film.classList.remove("on"); film.pause(); still.src = HERE + "i/road-" + k + ".webp"; roll();
  }
  function roll() { if (at < 0) return; if (!M.on()) { film.classList.remove("on"); film.pause(); return; } var f = HERE + "m/road-" + stops[at].getAttribute("data-place") + ".mp4"; if (film.src !== f) film.src = f; M.play(film, move); }
  M.onChange(roll);
  film.addEventListener("playing", function () { film.classList.add("on"); });
  function from(i) { var s = spot(i); place.style.setProperty("--x", s.x.toFixed(0) + "px"); place.style.setProperty("--y", s.y.toFixed(0) + "px"); }
  function open(i) { if (at >= 0) return; clearTimeout(gone); since = Date.now(); road.classList.remove("holds"); from(i); fill(i); place.inert = false; void place.offsetWidth; wide = Date.now(); place.classList.add("open"); road.classList.add("inside"); next.hidden ? shut.focus({ preventScroll: true }) : next.focus({ preventScroll: true }); var L = land.getBoundingClientRect(); if (L.bottom > innerHeight || L.top < 0) window.scrollBy({ top: L.height > innerHeight ? L.bottom - innerHeight : L.top < 0 ? L.top : L.bottom - innerHeight, behavior: calm.matches ? "auto" : "smooth" }); }
  /* along the road: the frame closes to the next point and opens again there */
  function go(d) { var i = at + d; if (i < 0 || i >= stops.length) return; clearTimeout(back); from(i); place.classList.remove("open"); light(spot(i)); show(i); back = setTimeout(function () { fill(i); wide = Date.now(); place.classList.add("open"); (d > 0 && !next.hidden ? next : prev.hidden ? next : prev).focus({ preventScroll: true }); }, calm.matches ? 0 : 560); }
  function close() { if (at < 0) return; clearTimeout(back); var i = at; from(i); place.classList.remove("open"); place.inert = true; at = -1; show(i); marks[i].focus({ preventScroll: true }); gone = setTimeout(function () { road.classList.remove("inside"); if (held) track(px, py); }, calm.matches ? 0 : 560);      /* the torch comes back into the hand only when the picture has closed */ setTimeout(function () { if (at < 0) { film.pause(); film.removeAttribute("src"); film.load(); } }, 600); }
  next.addEventListener("click", function () { go(1); }); prev.addEventListener("click", function () { go(-1); }); shut.addEventListener("click", function () { left = Date.now(); close(); });
  /* Escape closes the open place, also after a press into its picture has taken the focus away; only a film on top or a focus somewhere else on the page comes first */
  document.addEventListener("keydown", function (e) { if (e.key !== "Escape" || at < 0 || document.querySelector("dialog[open]")) return; var a = document.activeElement; if (!a || a === document.body || land.contains(a)) close(); });

  /* every press on the map comes here once: keys and scripts mean the place they name, a finger the name closest to it, the mouse what is lit. Presses inside an open place are none of the map's business */
  land.addEventListener("pointerdown", function (e) { touch = e.pointerType === "touch"; if (!touch && mouse.matches) track(e.clientX, e.clientY); }, true);
  /* while the window of a place is still growing, some browsers give a press to the map behind it although the button is on the screen already: hand it on to the button that lies there */
  function early(e) {
    var t = Date.now(); if (!e.detail || !place.classList.contains("open") || t - wide < 200 || e.detail > 1 && t - since < 450) return;
    [prev, next, move, shut].some(function (b) { var q = b.getBoundingClientRect(); if (b.hidden || !q.width || e.clientX < q.left || e.clientX > q.right || e.clientY < q.top || e.clientY > q.bottom) return false; b.focus({ preventScroll: true }); b.click(); return true; });
  }
  land.addEventListener("click", function (e) {
    if (e.target.closest(".place")) return;
    if (at >= 0) { early(e); return; } var m = e.target.closest(".mark"), i = m ? marks.indexOf(m) : -1, shutting = road.classList.contains("inside");
    if (e.detail) { if (shutting && (i < 0 || e.detail > 1 || Date.now() - left < 450)) return;      /* the second of two quick presses on "To the map" falls on a name behind it */
      if (touch || !mouse.matches) { if (i >= 0) i = meant(i, e.clientX, e.clientY); } else i = held && !shutting ? lit : pick(e.clientX, e.clientY); } if (i >= 0) open(i);
  });
  place.addEventListener("click", function (e) { if (e.detail > 1 && Date.now() - since < 450) { e.stopPropagation(); e.preventDefault(); } }, true);      /* the second half of a double click on the map */

  land.addEventListener("scroll", function () { land.scrollLeft = land.scrollTop = 0; });      /* older browsers do not know overflow:clip */

  /* the light on the map */
  function light(p) { aim = p; if (!now || calm.matches) now = { x: p.x, y: p.y }; if (!raf) raf = requestAnimationFrame(step); }
  function step() { raf = 0; var dx = aim.x - now.x, dy = aim.y - now.y, G = ground.getBoundingClientRect(), L = land.getBoundingClientRect(); now.x += dx * 0.17; now.y += dy * 0.17; if (Math.abs(dx) + Math.abs(dy) > 0.6) raf = requestAnimationFrame(step); else { now.x = aim.x; now.y = aim.y; } land.style.setProperty("--lx", (now.x - (G.left - L.left)).toFixed(1) + "px"); land.style.setProperty("--ly", (now.y - (G.top - L.top)).toFixed(1) + "px"); }
  /* the torch in the hand; while a place is open or closing only the position is kept, and the normal pointer stays */
  function track(cx, cy) { px = cx; py = cy; held = true; if (at >= 0 || road.classList.contains("inside")) return; var L = land.getBoundingClientRect(), x = cx - L.left, y = cy - L.top; road.classList.add("holds"); torch.style.transform = "translate(" + (x + 50).toFixed(1) + "px," + (y + 46).toFixed(1) + "px) rotate(15deg)"; light({ x: x, y: y }); show(pick(cx, cy)); }
  function drop() { held = false; road.classList.remove("holds"); }
  land.addEventListener("pointermove", function (e) { if (e.pointerType !== "touch" && mouse.matches) track(e.clientX, e.clientY); });
  land.addEventListener("pointerleave", drop);
  window.addEventListener("scroll", function () { if (!held || at >= 0) return; var L = land.getBoundingClientRect(); if (px < L.left || px > L.right || py < L.top || py > L.bottom) drop(); else track(px, py); }, { passive: true });      /* the page moves under a resting mouse */
  marks.forEach(function (m, i) { m.addEventListener("focus", function () { if (m.matches(":focus-visible")) { light(spot(i)); show(i); } }); });
  /* before anybody touches it, the light stands at the camp where the road begins; the film rests while it is out of sight */
  function start() { if (at < 0 && !held) { light(spot(0)); show(0); } } start(); window.addEventListener("load", start); window.addEventListener("resize", function () { if (at >= 0) from(at); else start(); });
  if (window.IntersectionObserver) new IntersectionObserver(function (E) { if (E[0].isIntersecting) roll(); else film.pause(); }, { threshold: 0.05 }).observe(land);
})();

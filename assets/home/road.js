/* The road to Varos: the torch wakes the map, a click opens the place as a growing ring of light with its film. Without this script the map and the words stand one below the other. */
(function () {
  "use strict"; var HERE = document.currentScript.src.replace(/[^\/]*$/, "");      /* pictures and films lie beside this script */
  var land = document.querySelector("[data-road]"); if (!land) return;
  var road = land.closest(".road"), ground = land.querySelector(".ground"), stops = Array.prototype.slice.call(land.querySelectorAll(".stop")), calm = window.matchMedia("(prefers-reduced-motion: reduce)"), mouse = window.matchMedia("(hover:hover) and (pointer:fine)"), now = null, aim = null, raf = 0, at = -1, back = 0;
  road.classList.add("has-road"); road.querySelector(".road-hint").hidden = false;
  function make(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  var marks = stops.map(function (s, i) { var b = make("button", "mark"); b.type = "button"; b.appendChild(make("span", "", s.querySelector("h3").textContent)); b.addEventListener("click", function (e) { var k = meant(i, e); open(k, marks[k]); }); s.appendChild(b); return b; });
  var torch = make("div", "torch"); torch.setAttribute("aria-hidden", "true"); land.appendChild(torch);

  /* the place: one frame for all of them */
  var place = make("div", "place"), still = make("img"), film = make("video"), words = make("div", "place-words"), told = make("div"), name = make("h3"), text = make("p"), acts = make("div", "place-acts"), prev = make("button", "", "Back"), next = make("button", "", "Follow the road"), shut = make("button", "", "To the map");
  place.setAttribute("role", "group"); still.alt = ""; film.muted = true; film.loop = true; film.playsInline = true; film.setAttribute("aria-hidden", "true"); [prev, next, shut].forEach(function (b) { b.type = "button"; acts.appendChild(b); }); told.appendChild(name); told.appendChild(text); told.setAttribute("aria-live", "polite"); words.appendChild(told); words.appendChild(acts); place.appendChild(still); place.appendChild(film); place.appendChild(words); land.appendChild(place); place.inert = true;
  /* the press areas of two places may overlap at the rim on a phone: what lies closest to the finger opens (dot or name); keys and scripts mean the place itself */
  function meant(i, e) { if (!e.detail) return i; var L = land.getBoundingClientRect(), best = 1e9, k = i; marks.forEach(function (m, j) { var n = m.querySelector("span").getBoundingClientRect(), s = spot(j), x = L.left + s.x, y = L.top + s.y;
      [[n.left, n.top, n.right, n.bottom], [x - 7, y - 7, x + 7, y + 7]].forEach(function (r) { var d = Math.hypot(Math.max(r[0] - e.clientX, 0, e.clientX - r[2]), Math.max(r[1] - e.clientY, 0, e.clientY - r[3])); if (d < best) { best = d; k = j; } }); }); return k; }
  function spot(i) { var m = marks[i], x = 0, y = parseFloat(getComputedStyle(m).paddingTop) + 7 - m.offsetHeight / 2, e = m; while (e && e !== land) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return { x: x, y: y }; }
  function fill(i) {
    at = i; var k = stops[i].getAttribute("data-place"); name.textContent = stops[i].querySelector("h3").textContent; text.textContent = stops[i].querySelector("p").textContent; marks[i].classList.add("been"); prev.hidden = i === 0; next.hidden = i === stops.length - 1;
    film.classList.remove("on"); film.pause(); still.src = HERE + "i/road-" + k + ".webp"; if (!calm.matches) { film.src = HERE + "m/road-" + k + ".mp4"; var p = film.play(); if (p) p.catch(function () {}); }
  }
  film.addEventListener("playing", function () { film.classList.add("on"); });
  function from(i) { var s = spot(i); place.style.setProperty("--x", s.x.toFixed(0) + "px"); place.style.setProperty("--y", s.y.toFixed(0) + "px"); }
  function open(i) { from(i); fill(i); place.inert = false; void place.offsetWidth; place.classList.add("open"); road.classList.add("inside"); next.hidden ? shut.focus({ preventScroll: true }) : next.focus({ preventScroll: true }); var L = land.getBoundingClientRect(); if (L.bottom > innerHeight || L.top < 0) window.scrollBy({ top: L.height > innerHeight ? L.bottom - innerHeight : L.top < 0 ? L.top : L.bottom - innerHeight, behavior: calm.matches ? "auto" : "smooth" }); }
  /* along the road: the frame closes to the next point and opens again there */
  function go(d) { var i = at + d; if (i < 0 || i >= stops.length) return; clearTimeout(back); from(i); place.classList.remove("open"); light(spot(i)); back = setTimeout(function () { fill(i); place.classList.add("open"); (d > 0 && !next.hidden ? next : prev.hidden ? next : prev).focus({ preventScroll: true }); }, calm.matches ? 0 : 560); }
  function close() { if (at < 0) return; clearTimeout(back); var i = at; from(i); place.classList.remove("open"); road.classList.remove("inside"); place.inert = true; at = -1; marks[i].focus({ preventScroll: true }); setTimeout(function () { if (at < 0) { film.pause(); film.removeAttribute("src"); film.load(); } }, 600); }
  next.addEventListener("click", function () { go(1); }); prev.addEventListener("click", function () { go(-1); }); shut.addEventListener("click", close);
  place.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });

  land.addEventListener("scroll", function () { land.scrollLeft = land.scrollTop = 0; });      /* older browsers do not know overflow:clip */

  /* the light on the map */
  function light(p) { aim = p; if (!now || calm.matches) now = { x: p.x, y: p.y }; if (!raf) raf = requestAnimationFrame(step); }
  function step() { raf = 0; var dx = aim.x - now.x, dy = aim.y - now.y, G = ground.getBoundingClientRect(), L = land.getBoundingClientRect(); now.x += dx * 0.17; now.y += dy * 0.17; if (Math.abs(dx) + Math.abs(dy) > 0.6) raf = requestAnimationFrame(step); else { now.x = aim.x; now.y = aim.y; } land.style.setProperty("--lx", (now.x - (G.left - L.left)).toFixed(1) + "px"); land.style.setProperty("--ly", (now.y - (G.top - L.top)).toFixed(1) + "px"); near(); }
  function near() { var best = 90, k = -1; marks.forEach(function (m, i) { var s = spot(i), d = Math.hypot(s.x - now.x, s.y - now.y); if (d < best) { best = d; k = i; } }); marks.forEach(function (m, i) { m.classList.toggle("near", i === k); }); }
  land.addEventListener("pointermove", function (e) { if (e.pointerType === "touch" || !mouse.matches) return; var L = land.getBoundingClientRect(), x = e.clientX - L.left, y = e.clientY - L.top; road.classList.add("holds"); torch.style.transform = "translate(" + (x + 50).toFixed(1) + "px," + (y + 46).toFixed(1) + "px) rotate(15deg)"; if (at < 0) light({ x: x, y: y }); });
  land.addEventListener("pointerleave", function () { road.classList.remove("holds"); });
  marks.forEach(function (m, i) { m.addEventListener("focus", function () { if (m.matches(":focus-visible")) light(spot(i)); }); });
  /* before anybody touches it, the light stands at the camp where the road begins; the film rests while it is out of sight */
  function start() { if (at < 0 && !road.classList.contains("holds")) light(spot(0)); } start(); window.addEventListener("load", start); window.addEventListener("resize", function () { if (at >= 0) from(at); else start(); });
  if (window.IntersectionObserver) new IntersectionObserver(function (E) { if (at < 0 || calm.matches) return; if (E[0].isIntersecting) { var p = film.play(); if (p) p.catch(function () {}); } else film.pause(); }, { threshold: 0.05 }).observe(land);
})();

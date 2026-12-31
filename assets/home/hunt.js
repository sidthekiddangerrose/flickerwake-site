/* What hunts you: the one under the pointer (on a phone: the one in the middle of the screen) comes alive, a click lets it strike with its sound. One film at a time, loaded only when it is needed. Without this script four pictures with their words stand there. */
(function () {
  "use strict"; var HERE = document.currentScript.src.replace(/[^\/]*$/, "");      /* pictures and films lie beside this script */
  var list = document.querySelector("[data-hunters]"); if (!list) return;
  var all = Array.prototype.slice.call(list.children), calm = window.matchMedia("(prefers-reduced-motion: reduce)"), tall = window.matchMedia("(max-width:760px)"), seen = false, now = null, due = 0, snd = window.FWSound;
  list.classList.add("has-hunt");
  function film(h) { var v = h.querySelector("video"); if (v) return v; v = document.createElement("video"); v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute("aria-hidden", "true"); v.src = HERE + "m/hunt-" + (h.getAttribute("data-film") || h.getAttribute("data-hunt")) + ".mp4"; v.addEventListener("playing", function () { if (h === now) v.classList.add("on"); }); h.querySelector("img").insertAdjacentElement("afterend", v); return v; }
  function run(h) { if (!seen || calm.matches) return; var p = film(h).play(); if (p) p.catch(function () {}); }
  function rest(h) { var v = h.querySelector("video"); if (!v) return; v.classList.remove("on"); setTimeout(function () { if (h !== now || !seen) v.pause(); }, 320); }      /* the quiet picture comes back, never a blow frozen halfway */
  function turn(h, again) { if (now === h && !again) return; if (now && now !== h) { var old = now; now = h; old.classList.remove("on"); rest(old); if (snd) snd.quiet(); h.classList.add("on"); start(h); return; } now = h; h.classList.add("on"); start(h); }
  function start(h) { if (!calm.matches && seen) { var v = film(h); if (v.readyState) v.currentTime = 0; if (!v.paused) v.classList.add("on"); } run(h); }      /* each time you turn to it, it strikes first */
  all.forEach(function (h) { h.addEventListener("pointerenter", function (e) { if (e.pointerType !== "touch" && !tall.matches) turn(h); }); h.firstElementChild.addEventListener("focus", function () { if (h.firstElementChild.matches(":focus-visible")) turn(h); }); h.firstElementChild.addEventListener("click", function () { turn(h, true); if (snd) { if (calm.matches) snd.say(HERE + "v/hunt-" + h.getAttribute("data-hunt") + ".m4a"); else { var v = film(h), go = function () { if (now === h) snd.say(HERE + "v/hunt-" + h.getAttribute("data-hunt") + ".m4a"); }; if (v.readyState > 2) go(); else v.addEventListener("playing", go, { once: true }); } } }); });
  function middle() { due = 0; if (!tall.matches || !seen) return; var best = null, d = 1e9; all.forEach(function (h) { var r = h.getBoundingClientRect(), k = Math.abs(r.top + r.height / 2 - innerHeight / 2); if (k < d) { d = k; best = h; } }); turn(best); }
  window.addEventListener("scroll", function () { if (tall.matches && seen && !due) due = requestAnimationFrame(middle); }, { passive: true });
  now = all[0]; now.classList.add("on");
  /* the torch in the visitor's hand, only where there is a mouse */
  var part = list.parentNode, torch = document.createElement("li"), mouse = window.matchMedia("(hover:hover) and (pointer:fine)"); torch.className = "torch"; torch.setAttribute("aria-hidden", "true"); list.appendChild(torch);
  list.addEventListener("pointermove", function (e) { if (e.pointerType === "touch" || !mouse.matches || tall.matches) return; var L = list.getBoundingClientRect(); part.classList.add("holds"); torch.style.transform = "translate(" + (e.clientX - L.left + 50).toFixed(1) + "px," + (e.clientY - L.top + 46).toFixed(1) + "px) rotate(15deg)"; });
  list.addEventListener("pointerleave", function () { part.classList.remove("holds"); });
  if (snd) { var head = list.parentNode.querySelector(".hunts-hint"); head.appendChild(snd.button()); }
  if (window.IntersectionObserver) new IntersectionObserver(function (E) { seen = E[0].isIntersecting; if (seen) { if (tall.matches) middle(); run(now); } else rest(now); }, { threshold: 0.08 }).observe(list); else { seen = true; run(now); }
})();

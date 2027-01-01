/* The ring at the end of the page: the visitor lays the three relics, each wakes its part of the runes, then the ring catches fire. The Wishlist button is there from the beginning. Without this script the picture of the burning ring stays. */
(function () {
  "use strict"; var HERE = document.currentScript.src.replace(/[^\/]*$/, "");      /* pictures and films lie beside this script */
  var last = document.querySelector(".last"); if (!last) return;
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)"), M = window.FWMotion, lit = 0, still = last.querySelector(".last-ring"), words = last.querySelector(".last-words"), snd = window.FWSound, left = 3, came = 0;
  function make(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function film(name, loop) { var v = make("video", loop ? "rite-burn" : ""); v.muted = true; v.playsInline = true; v.loop = loop; v.preload = "none"; v.src = HERE + "m/" + name + ".mp4"; v.setAttribute("aria-hidden", "true"); return v; }
  var rite = make("div", "rite"), shine = make("div", "rite rite-shine"), cold = make("img", "rite-cold"), burn = film("ring-burn", true), blaze = film("ring-catch-0101b", false), list = make("ul", "relics"), hint = make("p", "rite-hint", "The ring is failing. Three relics are bound to it."), box = make("div", "rite-box"), ask = make("p", "rite-ask"), mouse = window.matchMedia("(hover: hover) and (pointer: fine)"), finger = false;
  rite.setAttribute("aria-hidden", "true"); cold.alt = ""; cold.loading = "lazy"; cold.srcset = HERE + "i/rite-s.webp 1280w, " + HERE + "i/rite.webp 1920w"; cold.sizes = "120vw"; cold.src = HERE + "i/rite.webp"; rite.appendChild(cold);
  var parts = [["fang", "a", "Wolf Fang"], ["sigil", "b", "Grave Sigil"], ["feather", "c", "Ember Feather"]].map(function (q) { var r = make("div", "rite-runes " + q[1]), l = make("img", "laid " + q[1]); l.alt = ""; l.loading = "lazy"; l.src = HERE + "i/laid-" + q[0] + (q[0] === "fang" ? "-0101c" : "-0101") + ".webp"; shine.appendChild(r); return { runes: r, laid: l, name: q[2], kind: q[0] }; }); parts.forEach(function (p) { shine.appendChild(p.laid); }); rite.appendChild(blaze); rite.appendChild(burn);
  parts.forEach(function (p) { var li = make("li"), b = make("button", "relic " + p.kind); b.type = "button"; b.appendChild(make("span")); b.appendChild(make("span", "", p.name)); li.appendChild(b); list.appendChild(li); b.addEventListener("click", function () { lay(p, b); }); });
  last.insertBefore(rite, still.parentNode.nextSibling); last.insertBefore(shine, rite.nextSibling); shine.setAttribute("aria-hidden", "true"); box.appendChild(ask); box.appendChild(list); last.insertBefore(box, words.nextSibling); ask.setAttribute("role", "status"); hint.setAttribute("role", "status"); words.insertBefore(hint, words.querySelector(".date")); var go = M.button(); words.insertBefore(go, words.querySelector(".date")); last.classList.add("has-rite");
  if (window.IntersectionObserver) { var near = new IntersectionObserver(function (E) { if (!E[0].isIntersecting) return; last.classList.add("near"); near.disconnect(); }, { rootMargin: "150% 0px" }); near.observe(last); } else last.classList.add("near");

  /* the instruction beside the relics: there before the first press, then the count, gone when the ring lights. "Tap" for a finger, "Click" for a mouse */
  function say() { ask.textContent = left === 3 ? (finger || !mouse.matches ? "Tap" : "Click") + " each relic to light the Ember Ring." : left ? 3 - left + " of 3 relics placed." : "3 of 3 relics placed."; }
  function clear() { ask.classList.add("off"); setTimeout(function () { ask.textContent = ""; }, 500); }
  function call() { box.classList.toggle("call", M.on()); }
  say(); call(); M.onChange(call); if (mouse.addEventListener) mouse.addEventListener("change", function () { if (left === 3) say(); });
  window.addEventListener("pointerdown", function (e) { if (left === 3 && finger !== (e.pointerType === "touch")) { finger = !finger; say(); } }, { passive: true });

  function scene(y) { last.classList.toggle("has-rite", y); rite.hidden = shine.hidden = !y; }      /* no = the picture of the burning ring stands there instead */
  function glow() { return M.play(burn).then(function (how) { if (how === "played" && rite.hidden) scene(true); }); }

  function lay(p, b) {
    if (p.done) return; p.done = true; if (window.FWFunnel) window.FWFunnel.relic(p.kind); left--; say(); blaze.preload = burn.preload = "auto"; M.wake(blaze); M.wake(burn); if (snd) snd.wake(); b.classList.add("gone"); var disc = b.firstChild, d = disc.getBoundingClientRect(), t = p.laid.getBoundingClientRect(), ms = calm.matches ? 0 : 620;
    if (ms && disc.animate) disc.animate([{ transform: "none", opacity: 1 }, { transform: "translate(" + ((t.left + t.width / 2 - d.left - d.width / 2) * 0.35) + "px," + ((t.top - d.top) * 0.2 - 18) + "px) scale(.92)", opacity: 1, offset: 0.35 }, { transform: "translate(" + (t.left + t.width / 2 - d.left - d.width / 2) + "px," + (t.top + t.height / 2 - d.top - d.height / 2) + "px) scale(" + t.width / d.width + "," + t.height / d.height + ")", opacity: 0.2 }], { duration: ms, easing: "cubic-bezier(.5,0,.8,.6)", fill: "forwards" }); else disc.style.visibility = "hidden";
    p.laid.classList.add("on"); setTimeout(function () { p.runes.classList.add("on"); b.disabled = true; b.style.visibility = "hidden"; if (snd) snd.say(HERE + "v/ring-" + p.kind + ".m4a"); if (++came === 3) setTimeout(fire, ms ? 700 : 0); else if (left) { var n = list.querySelector(".relic:not(.gone)"); if (document.activeElement === document.body || document.activeElement === b) n.focus({ preventScroll: true }); } }, ms);
  }
  function fire() {
    function done() { last.classList.add("lit-ring"); if (window.FWFunnel) window.FWFunnel.ignite(); document.body.classList.add("lit-world"); clear(); hint.textContent = "The flame consumes the relics and burns brighter."; if (!lit) go.remove(); }
    if (!M.on()) { last.classList.remove("has-rite"); rite.remove(); shine.remove(); box.remove(); done(); if (snd) setTimeout(function () { snd.say(HERE + "v/ring-fire.m4a"); }, 700); return; }
    lit = 1; blaze.classList.add("on"); blaze.addEventListener("playing", function () { parts.forEach(function (p) { p.laid.classList.add("out"); }); }, { once: true });      /* the film shows the same three relics in the same place */
    setTimeout(function () { parts.forEach(function (p) { p.runes.classList.add("out"); p.laid.classList.add("out"); }); }, 1150);      /* the runes stay until the film lights its own */
    if (snd) snd.say(HERE + "v/ring-fire.m4a"); setTimeout(done, 1100);
    blaze.addEventListener("ended", function () { lit = 2; burn.classList.add("on"); if (M.on()) glow(); }, { once: true }); M.play(blaze).then(function (how) { if (how === "refused") { lit = 2; burn.classList.add("on"); scene(false); }      /* the button stays: the next press lights the ring */
      else if (how === "failed") { lit = 3; last.classList.remove("has-rite"); rite.remove(); shine.remove(); go.remove(); } });
  }
  if (window.IntersectionObserver) new IntersectionObserver(function (E) { if (!burn.classList.contains("on")) return; if (E[0].isIntersecting && M.on()) glow(); else burn.pause(); }).observe(last);
  M.onChange(function () { if (lit === 1) { if (!M.on()) blaze.pause(); else if (blaze.paused && !blaze.ended) M.play(blaze); } else if (lit === 2) { if (M.on()) glow(); else burn.pause(); } });      /* back from a hidden tab; and the button stops and starts the burning ring */
})();

/* Films on flickerwake.com: one place that starts them, knows why one stands still, and offers the button "Play animation".
   Four reasons are kept apart: the visitor's device asks for less motion (then the films wait for a press on the button); the browser wants a press first (then the next click or key anywhere starts them); a start was only interrupted, for example in a hidden tab (that says nothing about the film, it is tried again); the file fails (then the picture stays). Nothing is stored in the browser. */
window.FWMotion = (function () {
  "use strict";
  var less = window.matchMedia("(prefers-reduced-motion: reduce)"), asked = false, refused = false, told = [];
  function on() { return asked || !less.matches; }      /* may films run by themselves? */
  function tell() { told.forEach(function (f) { f(); }); }
  /* answers "played", "refused", "cut" (interrupted) or "failed"; it never throws. b = the button of this place */
  function play(v, b) { return start(v).then(function (how) { if (b && how !== "cut") b.fail(how === "failed"); return how; }); }
  function start(v) {
    if (v.error) v.load(); var p; try { p = v.play(); } catch (e) { return Promise.resolve("failed"); }
    if (!p) return Promise.resolve("played");
    return p.then(function () { if (refused) { refused = false; tell(); } return "played"; }, function (e) {
      if (e && e.name === "AbortError") return "cut"; if (!e || e.name !== "NotAllowedError") return "failed";
      if (!refused) { refused = true; tell(); } return "refused";
    });
  }
  /* called inside a press, for a film that starts a moment later by itself: Safari in its strict setting forgets the press after a second, but not a film that was started in it */
  function wake(v) { if (!on() || !v.paused || v.error) return; try { var p = v.play(); if (p) p.catch(function () {}); v.pause(); } catch (e) {} }
  function set(v) { asked = v; refused = false; tell(); }
  /* the button; also = one more reason of the place itself to show it. It goes away where the file itself failed (b.fail): no promise that cannot be kept */
  function button(also) {
    var dead = false, b = document.createElement("button"), t = document.createElement("span"); b.type = "button"; b.className = "motion"; b.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path class="motion-go" fill="currentColor" d="M7 4.500v15l12.500-7.500L7 4.500Z"/><path class="motion-halt" fill="currentColor" d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>'; b.appendChild(t);
    function show() { var halt = asked && less.matches && !refused; b.hidden = dead || !(less.matches || refused || !asked && also && also()); b.classList.toggle("runs", halt); t.textContent = halt ? "Stop animation" : "Play animation"; }
    b.addEventListener("click", function (e) { e.stopPropagation(); set(!b.classList.contains("runs")); }); ["pointerdown", "keydown"].forEach(function (k) { b.addEventListener(k, function (e) { e.stopPropagation(); }); });      /* never a press on the timing bar */ b.fail = function (d) { if (d !== dead) { dead = d; show(); } }; told.push(show); show(); return b;
  }
  /* the browser wanted a press first: any click or key is one. Listens before everybody else, so that the press itself already finds the films awake */
  ["click", "keydown"].forEach(function (k) { document.addEventListener(k, function (e) { if (refused && e.isTrusted !== false && !(e.target.closest && e.target.closest(".motion"))) { refused = false; tell(); } }, true); });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) tell(); }); window.addEventListener("pageshow", function (e) { if (e.persisted) tell(); });
  if (less.addEventListener) less.addEventListener("change", tell); else if (less.addListener) less.addListener(tell);
  return { on: on, asked: function () { return asked; }, play: play, wake: wake, button: button, onChange: function (f) { told.push(f); } };
})();

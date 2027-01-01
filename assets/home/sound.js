/* Sound on flickerwake.com. Nothing is heard before the visitor presses something. One switch for the whole page. It holds until the page is left; nothing is stored in the browser. */
window.FWSound = (function () {
  "use strict";
  var LOUD = 0.5, on = true, ctx = null, out = null, clips = {}, asked = false, live = [], told = [];
  var here = document.currentScript ? document.currentScript.src : "";

  function fetchClips() {      /* one script file of our own with the sounds in it; it comes with the first need, never with the page */
    if (asked) return; asked = true; var s = document.createElement("script"); s.src = here.replace(/sound\.js/, "hit-sounds.js"); s.onload = unpack; document.head.appendChild(s);
  }
  function unpack() {
    var D = window.FW_HIT_SOUNDS; if (!D || !ctx) return;
    Object.keys(D).forEach(function (n) { if (clips[n] !== undefined) return; clips[n] = null; var b = atob(D[n]), a = new Uint8Array(b.length), i; for (i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
      ctx.decodeAudioData(a.buffer, function (buf) { var d = buf.getChannelData(0), top = 0, j, at = 0; for (j = 0; j < d.length; j++) if (Math.abs(d[j]) > top) top = Math.abs(d[j]); for (j = 0; j < d.length; j++) if (Math.abs(d[j]) > top * 0.7) { at = j; break; } clips[n] = { buf: buf, hit: at / buf.sampleRate }; }, function () {}); });
  }
  /* has to be called inside a click or a key press: only then a browser allows sound */
  function wake() {
    if (!on) return; if (!ctx) { var A = window.AudioContext || window.webkitAudioContext; if (!A) return; ctx = new A(); out = ctx.createGain(); out.gain.value = LOUD; out.connect(ctx.destination); }
    if (ctx.state !== "running") ctx.resume().catch(function () {}); if (window.FW_HIT_SOUNDS) unpack(); else fetchClips();
  }
  /* o.at = in how many ms the blow inside the sound shall land; the start is moved so that it does */
  function play(name, o) {
    var c = clips[name]; o = o || {}; if (!on || !ctx || !c || ctx.state !== "running") return;
    var rate = o.rate || 1, start = (o.at || 0) / 1000 - c.hit / rate, skip = 0; if (start < 0) { skip = -start * rate; start = 0; }
    var s = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime + start, v = o.gain === undefined ? 1 : o.gain; s.buffer = c.buf; s.playbackRate.value = rate; g.gain.setValueAtTime(skip ? 0.0001 : v, t); if (skip) g.gain.linearRampToValueAtTime(v, t + 0.006);
    s.connect(g); g.connect(out); s.start(t, skip); live.push(s); s.onended = function () { live.splice(live.indexOf(s), 1); };
  }
  /* a spoken line; never two at once. With the sound switched off it stays silent, its words are on the page. */
  /* Safari lets a sound start some time after the press only from a player that was touched inside a press. So there is one player for all of them, and the first click on the page touches it. */
  var voice = new Audio(), busy = false;
  document.addEventListener("click", function touch() { document.removeEventListener("click", touch, true); voice.load(); }, true);
  function quiet() { if (busy) { voice.pause(); busy = false; } }
  function say(src) { quiet(); hush(); if (!on) return; busy = true; voice.src = src; var p = voice.play(); if (p) p.catch(function () {}); }
  function hush() { live.slice().forEach(function (s) { try { s.stop(); } catch (e) {} }); }
  function set(v) { on = !!v; if (on) wake(); else { hush(); quiet(); } told.forEach(function (f) { f(on); }); }
  /* the switch: a small round button; every one of them on the page shows the same state */
  function button() {
    var b = document.createElement("button"); b.type = "button"; b.className = "sound"; b.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M3 9v6h4l5 4.500V4.500L7 9H3Z"/><path class="sound-on" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" d="M15.500 9a4 4 0 0 1 0 6M18 6.300a8 8 0 0 1 0 11.400"/><path class="sound-off" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" d="m16 9.500 5 5m0-5-5 5"/></svg>';
    function show(v) { b.setAttribute("aria-pressed", v ? "true" : "false"); b.setAttribute("aria-label", "Sound"); b.title = v ? "Sound is on" : "Sound is off"; }
    b.addEventListener("click", function (e) { e.stopPropagation(); set(!on); }); told.push(show); show(on); return b;
  }
  return { wake: wake, play: play, hush: hush, say: say, quiet: quiet, now: function () { return busy && !voice.paused && !voice.ended ? voice.src : ""; }, set: set, button: button, isOn: function () { return on; }, onChange: function (f) { told.push(f); }, load: fetchClips, clips: clips };
})();

/* Rodric's forge: four crystals on his bench. One is chosen at a time: it rises and lights the room, Rodric says what it does, a few seconds of a real fight show it.
   No voice and no fight before a press. One voice, one fight at a time: a new choice ends the old ones first. Nothing here touches the practice fight; nothing is equipped, combined or stored.
   Without this script the four crystals stand there with their words below them. */
(function () {
  "use strict"; var HERE = document.currentScript.src.replace(/[^\/]*$/, ""), part = document.querySelector(".forge"), M = window.FWMotion, snd = window.FWSound; if (!part || !M) return;
  function $(s) { return part.querySelector(s); }
  var keys = ["ember", "warden", "focus", "razor"], buttons = {}, about = {}, clips = {}, now = null, seen = false, runs = 0, counted = "";
  var stage = $(".forge-stage"), scene = $(".forge-scene"), pic = $(".forge-pic"), told = $(".forge-told"), fight = $(".forge-fight"), line = $(".forge-line"), said = $(".forge-said"), heard = $(".forge-heard"), film = null, list = $(".forge-list");
  var upright = window.matchMedia("(max-width:900px) and (max-aspect-ratio:1/1),(max-width:640px)"), goFight = M.button();
  var thrift = !!(navigator.connection && navigator.connection.saveData), goRoom = M.button(function () { return thrift; });      /* a visitor who saves data gets Rodric's film only with a press on the button; the fights are a press anyway */
  keys.forEach(function (k) { var a = list.querySelector("[data-about=" + k + "]"); buttons[k] = $("[data-crystal=" + k + "]"); about[k] = { name: a.querySelector("dt").textContent, style: a.querySelector(".style").textContent, does: a.querySelector(".does").textContent, says: a.querySelector(".says").textContent }; });
  list.hidden = true; var cue = $(".forge-cue"); cue.hidden = false; cue.insertAdjacentElement("afterend", goRoom); var acts = $(".forge-acts"); if (snd) acts.appendChild(snd.button()); acts.appendChild(goFight);

  /* the room: Rodric's quiet film, the fire, a few sparks; all of it only while the forge is on the screen */
  function room() {
    var live = seen && M.on(), go = live && (!thrift || M.asked()); part.classList.toggle("moves", live);
    if (!go) { if (film) { film.pause(); if (seen) film.classList.remove("on"); } return; }
    if (!film) { film = make("f/rodric.mp4", true); film.addEventListener("playing", function () { film.classList.add("on"); }); pic.appendChild(film); sparks(); }
    M.play(film, goRoom);
  }
  function make(src, loop) { var v = document.createElement("video"); v.muted = true; v.loop = loop; v.playsInline = true; v.preload = "auto"; v.setAttribute("aria-hidden", "true"); v.tabIndex = -1; v.src = HERE + src; return v; }
  function sparks() {
    var f = document.createElement("span"), b = document.createElement("span"), i, s, left; f.className = "forge-fire"; b.className = "forge-sparks"; pic.appendChild(f);
    for (i = 0; i < 12; i++) { s = document.createElement("i"); left = i % 2; s.style.left = (left ? 5 + 11 * Math.random() : 36 + 14 * Math.random()).toFixed(1) + "%"; s.style.top = (left ? 42 + 26 * Math.random() : 48 + 32 * Math.random()).toFixed(1) + "%"; s.style.setProperty("--t", (4 + 5 * Math.random()).toFixed(1) + "s"); s.style.setProperty("--d", (-9 * Math.random()).toFixed(1) + "s"); s.style.setProperty("--dx", (40 * Math.random() - 14).toFixed(0) + "px"); s.style.setProperty("--dy", (-60 - 90 * Math.random()).toFixed(0) + "px"); b.appendChild(s); }
    pic.appendChild(b);
  }

  /* the fight of one crystal: its still comes when the pointer is near, its film only with the choice */
  function clip(k) {
    if (clips[k]) return clips[k]; var b = document.createElement("div"), i = new Image(); b.className = "forge-clip"; i.alt = ""; i.src = HERE + "f/fight-" + k + ".webp"; b.appendChild(i); fight.appendChild(b); return clips[k] = { box: b, v: null };
  }
  function speaking() { return !!snd && snd.now().indexOf("/v/forge-") > 0; }
  function run(k) {
    var c = clip(k), v = c.v; if (!M.on()) { if (v) { v.pause(); v.classList.remove("on"); } return; }
    if (!v) {
      v = c.v = make("f/fight-" + k + ".mp4", false); c.box.appendChild(v); v.addEventListener("playing", function () { if (k !== now) { v.pause(); return; } v.classList.add("on"); if (counted !== k) { counted = k; tell("film", k); } });
      v.addEventListener("ended", function () { if (k !== now || !seen || !M.on() || runs > 0 && !speaking()) return; runs++; v.currentTime = 0; M.play(v, goFight); });      /* twice, and on while he speaks; then the last picture stays */
    } else if (!v.getAttribute("src")) v.src = HERE + "f/fight-" + k + ".mp4";
    M.play(v, goFight).then(function () { if (k !== now || !seen) v.pause(); });
  }
  function stop(k) { var c = clips[k]; if (!c) return; c.box.classList.remove("on"); if (!c.v) return; c.v.pause(); if (c.v.readyState < 3) { c.v.removeAttribute("src"); c.v.load(); c.v.classList.remove("on"); } }      /* half loaded: the rest is not fetched any more */
  function tell(what, k) { var F = window.FWFunnel; if (F && F.forge) F.forge(what, k); }

  /* taller than the screen: css moves the two buttons and the words */
  function low() { part.classList.toggle("low", !upright.matches && stage.offsetHeight > window.innerHeight + 4); }
  low(); window.addEventListener("resize", low); if (window.ResizeObserver) new ResizeObserver(low).observe(stage);      /* text made larger after loading changes the scene without a resize */
  function choose(k) {
    var a = about[k], again = now === k, c; if (now && !again) stop(now); if (snd) snd.quiet(); now = k; runs = 0; if (!again) { counted = ""; tell("pick", k); }
    keys.forEach(function (x) { buttons[x].setAttribute("aria-pressed", x === k ? "true" : "false"); }); part.setAttribute("data-chosen", k);
    $(".forge-n").textContent = a.name; $(".forge-style").textContent = a.style; said.textContent = a.says; told.hidden = false; line.textContent = a.does; heard.textContent = a.name + ". " + a.does;      /* read out by a screen reader: it has to stand there before it changes, so not inside the hidden part */
    c = clip(k); c.box.classList.add("on"); if (c.v && c.v.readyState) c.v.currentTime = 0; if (snd) snd.say(HERE + "v/forge-" + k + ".m4a"); run(k); bring();
  }
  function back() { if (!now) return; if (told.contains(document.activeElement)) buttons[now].focus({ preventScroll: true }); stop(now); if (speaking()) snd.quiet(); buttons[now].setAttribute("aria-pressed", "false"); now = null; part.removeAttribute("data-chosen"); told.hidden = true; heard.textContent = ""; counted = ""; }
  /* what was chosen has to be seen: the page moves only if a part of it lies outside the screen */
  function bring() {
    var top, end = line.getBoundingClientRect().bottom + 6; if (upright.matches) { top = scene.getBoundingClientRect().top; if (window.innerHeight < 480) top = told.getBoundingClientRect().top; else if (end - top > window.innerHeight) top += Math.max(0, Math.min(end - top - window.innerHeight, buttons[now].getBoundingClientRect().top - top - 4)); } else { var r = stage.getBoundingClientRect(); if (r.height <= window.innerHeight + 2) { top = r.top; end = r.bottom; } else { top = fight.getBoundingClientRect().top - 8; if (buttons[now].getBoundingClientRect().top > window.innerHeight - 64) end = 1e6; } }      /* sideways on a phone: a little further down, so that the other crystals stay within reach (Astra 1-1) */
    if (top < -3 || end > window.innerHeight + 3) window.scrollBy(0, Math.round(top));
  }
  keys.forEach(function (k) {
    var b = buttons[k]; function near() { clip(k); part.setAttribute("data-near", k); } function far() { if (part.getAttribute("data-near") === k) part.removeAttribute("data-near"); }
    b.addEventListener("click", function () { choose(k); }); b.addEventListener("pointerenter", function (e) { if (e.pointerType !== "touch") near(); }); b.addEventListener("pointerleave", far); b.addEventListener("focus", function () { if (b.matches(":focus-visible")) near(); }); b.addEventListener("blur", far);
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && now && seen && !document.querySelector("dialog[open]")) back(); });
  M.onChange(function () { room(); if (now && seen) { var v = clips[now] && clips[now].v; if (!v || !M.on() || v.paused && !v.ended) run(now); } });

  function view(on) {
    if (on === seen) return; seen = on; room(); var v = now && clips[now].v;
    if (!on) { if (v) v.pause(); if (speaking()) snd.quiet(); part.removeAttribute("data-near"); } else if (now && (!v || !v.ended)) run(now);
  }
  if (window.IntersectionObserver) {
    new IntersectionObserver(function (E) { view(E[E.length - 1].isIntersecting); }, { threshold: 0.02 }).observe(stage);
    var stay = document.querySelector(".stay"); if (stay) new IntersectionObserver(function (E) { if (E[E.length - 1].isIntersecting) stay.setAttribute("data-placement", "forge"); else stay.removeAttribute("data-placement"); }, { rootMargin: "-50% 0px -49% 0px" }).observe(stage);      /* a way to Steam from here counts as one from the forge */
  } else view(true);
})();

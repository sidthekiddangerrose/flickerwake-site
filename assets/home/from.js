/* Who comes from one of our own posts (?utm_source=reddit&utm_campaign=wolf27) keeps these two names on the way to Steam, on every link that carries our names. Only names from the two lists, nothing else out of the address; nothing is stored, counted or sent from here. A browser that asks not to be tracked keeps the plain links. */
(function () {
  "use strict"; if (navigator.globalPrivacyControl || navigator.doNotTrack === "1") return;
  var FROM = "youtube shorts tiktok instagram reels facebook reddit discord x bluesky indiedb itch press creator festival newsletter".split(" "), OURS = ["wolf27", "demo27", "launch27"];
  function word(name, list) { var m = new RegExp("[?&]" + name + "=([a-z0-9]+)(?:&|$)").exec(window.location.search); return m && list.indexOf(m[1]) >= 0 ? m[1] : ""; }
  var s = word("utm_source", FROM), c = word("utm_campaign", OURS); if (!s && !c) return;
  Array.prototype.forEach.call(document.querySelectorAll('a[href*="//store.steampowered.com/app/"][href*="utm_campaign="]'), function (a) {
    var h = a.href; if (s) h = h.replace(/([?&]utm_source=)[^&#]*/, "$1" + s); if (c) h = h.replace(/([?&]utm_campaign=)[^&#]*/, "$1" + c); a.href = h; });
})();

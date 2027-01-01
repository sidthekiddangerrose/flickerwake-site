/* What happens on this page, in words from fixed lists: landing, the practice fight, the map, the relics, the way to a store. Switched off: without window.FWCount nothing is sent, nothing is stored, nothing is counted.
   A browser that asks not to be tracked never gets this far. No address, no text of the visitor, no name for a person or a visit is ever handed on. */
(function () {
  "use strict"; if (navigator.globalPrivacyControl || navigator.doNotTrack === "1") return;
  var FROM = "youtube shorts tiktok instagram reels facebook reddit discord x bluesky indiedb itch press creator festival newsletter".split(" "), OURS = ["wolf27", "demo27", "launch27"],
    WHERE = "stay hero fight forge road hunters end footer press".split(" "), SHOPS = { "store.steampowered.com": "steam", "flickerwake.itch.io": "itch", "store.epicgames.com": "epic", "www.gog.com": "gog" };
  function one(w, list, or) { return list.indexOf(w) >= 0 ? w : or; }
  function word(n) { var m = new RegExp("[?&]" + n + "=([a-z0-9]+)(?:&|$)").exec(window.location.search); return m ? m[1] : ""; }
  var source = one(word("utm_source"), FROM, "none"), campaign = one(word("utm_campaign"), OURS, "none"), going = false, last = "", rounds = 0;
  function count(event, place) { try { if (typeof window.FWCount === "function") window.FWCount({ event: event, placement: place || "none", campaign: campaign, source: source }); } catch (e) {} }      /* counting never disturbs the page */
  window.FWFunnel = {
    start: function () { if (going) return; going = true; last = ""; count(rounds++ ? "fight_again" : "fight_first", "fight"); },
    finish: function (won) { if (!going) return; going = false; last = won ? "won" : "lost"; count("fight_" + last, "fight"); },
    retry: function () { if (last) count("retry_after_" + last, "fight"); last = ""; },
    place: function (k) { k = one(k, "camp cross gloam wolf hunters grave vault ring".split(" "), ""); if (k) count("map_place", k); },
    relic: function (k) { k = one(k, ["fang", "sigil", "feather"], ""); if (k) count("relic", k); },
    forge: function (what, k) { k = one(k, "ember warden focus razor".split(" "), ""); if (k) count(what === "film" ? "forge_film" : "forge_pick", k); },
    ignite: function () { count("ring_lit", "ring"); }
  };
  function out(e) {
    if (e.button !== (e.type === "auxclick" ? 1 : 0)) return; var a = e.target && e.target.closest ? e.target.closest("a[href]") : null, shop = a && SHOPS.hasOwnProperty(a.hostname) ? SHOPS[a.hostname] : ""; if (!shop) return;
    var c = /[?&]utm_content=([a-z]+)(?:-won|-lost)?(?:_play)?(?:&|$)/.exec(a.search), at = one(a.getAttribute("data-placement") || (c ? c[1] : ""), WHERE, "other");
    count("to_" + shop + "_" + one(a.getAttribute("data-offer"), ["demo", "wishlist", "buy"], shop === "steam" && /^\/app\/4447800(\/|$)/.test(a.pathname) ? "wishlist" : "page"), at === "fight" && last ? "fight_" + last : at);
  }
  document.addEventListener("click", out, true); document.addEventListener("auxclick", out, true);
  window.addEventListener("pagehide", function (e) { if (!e.persisted && going) { going = false; count("fight_unfinished", "fight"); } });
  count("landing", window.location.hash === "#fight" ? "fight" : window.location.hash === "#forge" ? "forge" : "home");
})();

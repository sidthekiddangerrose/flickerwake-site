/* Aggregate event vocabulary. No storage, identifiers or automatic network requests.
   Install FWCount before this file only after the collector and notice are ready. */
(function () {
  "use strict";
  if (navigator.globalPrivacyControl || navigator.doNotTrack === "1") return;
  const params = new URLSearchParams(location.search);
  const allowed = (s, list, fallback) => list.split(" ").includes(s) ? s : fallback;
  const source = allowed(params.get("utm_source"),
    "youtube shorts tiktok instagram reels facebook reddit discord x bluesky press creator festival newsletter", "untagged");
  const campaign = allowed(params.get("utm_campaign"), "wolf27 demo27 launch27", "other");
  const entry = location.hash === "#fight" ? "fight" : "home";
  let active = false, outcome = "", attempts = 0;
  function emit(event, detail = "") {
    try {
      if (typeof window.FWCount === "function")
        window.FWCount({event, detail, source, campaign, entry});
    } catch (_) { /* A reporting failure must never interrupt gameplay or navigation. */ }
  }
  window.FWFunnel = {
    start() {
      if (active) return;
      active = true;
      outcome = "";
      emit("fight_start", attempts++ ? "repeat" : "first");
    },
    finish(won) {
      if (!active) return;
      active = false;
      outcome = won ? "won" : "lost";
      emit("fight_end", outcome);
      document.querySelectorAll(".duel-end a[href]").forEach(tag);
    },
    retry() { emit("retry", outcome); outcome = ""; },
    place(k) { if (allowed(k, "camp cross gloam wolf hunters grave vault ring", "")) emit("map", k); },
    relic(k) { if (allowed(k, "fang sigil feather", "")) emit("relic", k); },
    ignite() { emit("ignite"); }
  };
  function tag(link) {
    const u = new URL(link.href);
    if (u.origin !== "https://store.steampowered.com" || !u.pathname.startsWith("/app/4447800/")) return;
    const q = u.searchParams;
    const placement = allowed(q.get("utm_content"), "stay hero fight fight-won fight-lost road hunters end", "");
    if (!placement) return;
    if (source !== "untagged") q.set("utm_source", source);
    if (campaign !== "other") q.set("utm_campaign", campaign);
    if (placement.startsWith("fight") && outcome) q.set("utm_content", "fight-" + outcome);
    link.href = u.href;
  }
  document.querySelectorAll('a[href^="https://store.steampowered.com/app/4447800/"]').forEach(tag);
  function outgoing(e) {
    if (e.button !== (e.type === "auxclick" ? 1 : 0)) return;
    const a = e.target.closest("a[href]");
    if (!a) return;
    const u = new URL(a.href);
    const store = new Map([["store.steampowered.com","steam"],["flickerwake.itch.io","itch"],
      ["store.epicgames.com","epic"],["www.gog.com","gog"]]).get(u.hostname);
    if (!store) return;
    const placement = allowed(a.dataset.placement || u.searchParams.get("utm_content"),
      "stay hero fight fight-won fight-lost road hunters end press", "other");
    const action = allowed(a.dataset.offer, "demo wishlist buy", store === "steam" && u.pathname.startsWith("/app/4447800/") ? "wishlist" : "store");
    emit("outbound", [store, action, placement].join("."));
  }
  document.addEventListener("click", outgoing, true);
  document.addEventListener("auxclick", outgoing, true);
  addEventListener("pagehide", e => { if (!e.persisted && active) emit("unfinished"); });
  emit("landing");
})();

(function () {
  const CHANNEL_NAME = "fmtv_dragon9_bridge";
  const PRESENCE_KEY = "fmtv_ecosystem_presence_v1";
  const bc = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(CHANNEL_NAME) : null;

  let configCache = null;

  async function loadBridgeConfig() {
    if (configCache) return configCache;
    try {
      const res = await fetch("ecosystem_bridge.json?ts=" + Date.now());
      if (res.ok) configCache = await res.json();
    } catch (_) {}
    return configCache;
  }

  function readPresenceMap() {
    try {
      return JSON.parse(localStorage.getItem(PRESENCE_KEY) || "{}");
    } catch (_) {
      return {};
    }
  }

  function announceRoom(roomId, extraMeta) {
    const page = window.location.pathname.split("/").pop() || "index.html";
    const sessionId = sessionStorage.getItem("fmtv_sid") || ("sid_" + Math.random().toString(36).slice(2, 9));
    sessionStorage.setItem("fmtv_sid", sessionId);

    const state = {
      sessionId,
      roomId: roomId || page,
      page,
      host: window.location.hostname || "localhost",
      domains: ["fluidmotiontv.site", "fluidmotiontv.tech", "dragon9.online"],
      meta: extraMeta || {},
      updatedAt: new Date().toISOString()
    };

    const map = readPresenceMap();
    map[sessionId] = state;
    localStorage.setItem(PRESENCE_KEY, JSON.stringify(map));

    if (bc) {
      bc.postMessage({ type: "PRESENCE_UPDATE", payload: state });
    }
    return state;
  }

  function showHolographicDragon(message, sourceDomain) {
    const text =
      message ||
      (configCache && configCache.holographic_dragon && configCache.holographic_dragon.default_message) ||
      "Dragon 9 holographic broadcast across fluidmotiontv.site, fluidmotiontv.tech, and dragon9.online.";
    const from = sourceDomain || "dragon9.online";

    let banner = document.getElementById("d9HoloDragonBanner");
    if (!banner) {
      banner = document.createElement("div");
      banner.id = "d9HoloDragonBanner";
      banner.style.cssText = [
        "position:fixed",
        "right:16px",
        "bottom:16px",
        "z-index:9999",
        "max-width:360px",
        "background:linear-gradient(135deg,#091326,#172554)",
        "border:1px solid #38bdf8",
        "box-shadow:0 0 24px rgba(56,189,248,0.28)",
        "color:#f8fafc",
        "padding:14px 16px",
        "border-radius:14px",
        "font-family:system-ui,-apple-system,sans-serif",
        "font-size:13px",
        "line-height:1.45"
      ].join(";");
      document.body.appendChild(banner);
    }

    banner.innerHTML =
      `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px">` +
      `<strong style="color:#fbbf24">HOLOGRAPHIC DRAGON &middot; ${from}</strong>` +
      `<button id="d9HoloCloseBtn" style="background:#1e293b;color:#f1f5f9;border:1px solid #475569;border-radius:6px;padding:2px 8px;cursor:pointer;font-size:11px">Close</button>` +
      `</div>` +
      `<div>${text}</div>`;

    const closeBtn = document.getElementById("d9HoloCloseBtn");
    if (closeBtn) closeBtn.onclick = () => banner.remove();
  }

  function pingDragonAcrossRooms(message, sourceDomain) {
    const packet = {
      type: "HOLO_DRAGON_PING",
      message: message || "Dragon 9 message routed from online core.",
      sourceDomain: sourceDomain || "dragon9.online",
      ts: Date.now()
    };
    localStorage.setItem("fmtv_last_dragon_ping", JSON.stringify(packet));
    if (bc) bc.postMessage(packet);
    showHolographicDragon(packet.message, packet.sourceDomain);
  }

  if (bc) {
    bc.onmessage = (ev) => {
      if (!ev || !ev.data) return;
      if (ev.data.type === "HOLO_DRAGON_PING") {
        showHolographicDragon(ev.data.message, ev.data.sourceDomain);
      }
    };
  }

  window.addEventListener("storage", (ev) => {
    if (ev.key === "fmtv_last_dragon_ping" && ev.newValue) {
      try {
        const pkt = JSON.parse(ev.newValue);
        if (pkt && pkt.message) showHolographicDragon(pkt.message, pkt.sourceDomain);
      } catch (_) {}
    }
  });

  window.FMTVBridge = {
    loadConfig: loadBridgeConfig,
    announceRoom,
    getActivePresence: readPresenceMap,
    showDragon: showHolographicDragon,
    pingDragon: pingDragonAcrossRooms
  };

  loadBridgeConfig().then(() => announceRoom());
})();

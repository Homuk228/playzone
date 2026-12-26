/* PlayZone — небольшие общие помощники для игр. */
(function () {
  "use strict";

  window.PlayZone = window.PlayZone || {};
  window.PlayZoneGames = window.PlayZoneGames || {};

  const PZ = window.PlayZone;

  PZ.clamp = function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  };

  PZ.randInt = function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  };

  PZ.shuffle = function shuffle(items) {
    const copy = items.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  PZ.escapeHtml = function escapeHtml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  };

  PZ.storage = {
    load(key, fallback) {
      try {
        const raw = window.localStorage.getItem(key);
        return raw === null ? fallback : JSON.parse(raw);
      } catch (_error) {
        return fallback;
      }
    },
    save(key, value) {
      try {
        window.localStorage.setItem(key, JSON.stringify(value));
        return true;
      } catch (_error) {
        return false;
      }
    },
  };

  PZ.plural = function plural(count, forms) {
    const n = Math.abs(count) % 100;
    const n1 = n % 10;
    if (n > 10 && n < 20) return forms[2];
    if (n1 > 1 && n1 < 5) return forms[1];
    if (n1 === 1) return forms[0];
    return forms[2];
  };

  PZ.icon = function icon(name, className) {
    return `<svg class="icon${className ? ` ${className}` : ""}" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
  };

  PZ.prefersReducedMotion = function prefersReducedMotion() {
    return typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  };
})();

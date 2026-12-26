/* PlayZone — «Бой с Сансом» (локальная версия Bad Time Simulator) */
(function () {
  "use strict";

  const GAMES = window.PlayZoneGames;
  const HINT = "Стрелки — движение · Z — подтвердить · X — назад · кликни по полю, чтобы управлять";

  GAMES.sans = {
    mount(root, ctx) {
      root.innerHTML = `
        <div class="sans-layout">
          <div class="sans-frame-wrap">
            <iframe
              class="sans-frame"
              src="static/sans/index.html"
              title="Bad Time Simulator — бой с Сансом"
              allow="autoplay; fullscreen"
              allowfullscreen
            ></iframe>
          </div>
        </div>`;

      const frame = root.querySelector(".sans-frame");
      ctx.setHint(HINT);

      const onLoad = () => {
        ctx.setHint(HINT);
        try {
          frame.contentWindow.focus();
          frame.contentWindow.postMessage({ type: "playzone:focus" }, window.location.origin);
        } catch (_error) {
          // Если браузер не дал сфокусировать iframe, игрок просто кликнет по полю.
        }
      };
      frame.addEventListener("load", onLoad, { signal: ctx.signal });

      return () => {
        // Останавливаем игру и звук при закрытии или перезапуске окна.
        try {
          frame.src = "about:blank";
        } catch (_error) {
          // Элемент всё равно будет удалён из DOM.
        }
      };
    },
  };
})();

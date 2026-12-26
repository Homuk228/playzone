/* PlayZone — «Мемори» */
(function () {
  "use strict";

  const PZ = window.PlayZone;
  const GAMES = window.PlayZoneGames;
  const EMOJIS = ["🚀", "🪐", "⚡", "🔮", "🎧", "🍕", "🏆", "💎"];
  const DEFAULT_HINT = "Найди все восемь пар за минимальное число ходов";

  GAMES.memory = {
    mount(root, ctx) {
      root.innerHTML = `
        <div class="memory-layout">
          <div class="game-metrics">
            <div class="game-metric game-metric--accent"><span>Найдено пар</span><strong id="memoryPairs">0 / ${EMOJIS.length}</strong></div>
            <div class="game-metric"><span>Ходы</span><strong id="memoryMoves">0</strong></div>
          </div>
          <div class="memory-board" id="memoryBoard" role="grid" aria-label="Поле «Мемори»: 16 карточек"></div>
          <div class="memory-banner" id="memoryBanner" role="status" hidden>
            <span aria-hidden="true">🎉</span>
            <p><strong>Все пары найдены!</strong><span id="memoryResult"></span></p>
            <button class="game-chip" id="memoryAgain" type="button">Ещё раз</button>
          </div>
        </div>`;

      const $id = (id) => root.querySelector(`#${id}`);
      const board = $id("memoryBoard");
      const pairsEl = $id("memoryPairs");
      const movesEl = $id("memoryMoves");
      const banner = $id("memoryBanner");
      const resultEl = $id("memoryResult");
      const againBtn = $id("memoryAgain");

      const controller = new AbortController();
      ctx.signal.addEventListener("abort", () => controller.abort(), { once: true });
      const { signal } = controller;

      let deck = [];
      let cardEls = [];
      let flipped = new Set();
      let matched = new Set();
      let foundPairs = 0;
      let moves = 0;
      let busy = false;
      let flipTimer = 0;

      function updateHud() {
        pairsEl.textContent = `${foundPairs} / ${EMOJIS.length}`;
        movesEl.textContent = String(moves);
      }

      function resetLabels() {
        for (let i = 0; i < cardEls.length; i += 1) {
          if (matched.has(i)) {
            cardEls[i].setAttribute("aria-label", `Карточка ${i + 1}: ${deck[i]}, пара найдена`);
          } else {
            cardEls[i].setAttribute("aria-label", `Карточка ${i + 1}: закрыта`);
          }
        }
      }

      function newGame() {
        window.clearTimeout(flipTimer);
        flipTimer = 0;
        deck = PZ.shuffle([...EMOJIS, ...EMOJIS]);
        flipped = new Set();
        matched = new Set();
        foundPairs = 0;
        moves = 0;
        busy = false;
        banner.hidden = true;
        resultEl.textContent = "";
        ctx.setHint(DEFAULT_HINT);

        board.innerHTML = deck.map((emoji, index) => `
          <button class="memory-card" type="button" data-index="${index}" role="gridcell" aria-label="Карточка ${index + 1}: закрыта">
            <span class="memory-card-inner">
              <span class="memory-face memory-face--front"><span>✦</span></span>
              <span class="memory-face memory-face--back" aria-hidden="true">${emoji}</span>
            </span>
          </button>`).join("");

        cardEls = Array.from(board.querySelectorAll(".memory-card"));
        updateHud();
        const first = cardEls[0];
        if (first) first.focus({ preventScroll: true });
      }

      function winGame() {
        const result = ctx.submitRecord(moves);
        const movesLabel = `${moves} ${PZ.plural(moves, ["ход", "хода", "ходов"])}`;
        resultEl.textContent = `${movesLabel}${result.isNew ? " — новый рекорд!" : ". Отличная память!"}`;
        banner.hidden = false;
        ctx.setHint("Победа! Нажми «Ещё раз», чтобы улучшить результат");
        ctx.toast(`Мемори пройден за ${movesLabel}!`);
        againBtn.focus({ preventScroll: true });
      }

      function onCardClick(index) {
        if (busy || matched.has(index) || flipped.has(index)) return;
        const card = cardEls[index];
        if (!card) return;

        flipped.add(index);
        card.classList.add("is-flipped");
        card.setAttribute("aria-label", `Карточка ${index + 1}: ${deck[index]}`);

        if (flipped.size < 2) return;

        busy = true;
        moves += 1;
        updateHud();
        const [first, second] = Array.from(flipped);

        if (deck[first] === deck[second]) {
          matched.add(first);
          matched.add(second);
          foundPairs += 1;
          flipped.clear();
          updateHud();

          for (const i of [first, second]) {
            const el = cardEls[i];
            el.classList.add("is-matched");
            el.disabled = true;
            el.classList.remove("is-flipped");
          }
          resetLabels();
          busy = false;

          if (foundPairs === EMOJIS.length) winGame();
          return;
        }

        flipTimer = window.setTimeout(() => {
          for (const i of [first, second]) {
            if (!cardEls[i]) continue;
            cardEls[i].classList.remove("is-flipped");
            cardEls[i].classList.remove("is-wrong");
            cardEls[i].setAttribute("aria-label", `Карточка ${i + 1}: закрыта`);
          }
          flipped.clear();
          busy = false;
          flipTimer = 0;
        }, 900);
      }

      board.addEventListener("click", (event) => {
        const card = event.target instanceof Element ? event.target.closest(".memory-card") : null;
        if (!card) return;
        onCardClick(Number(card.dataset.index));
      }, { signal });

      againBtn.addEventListener("click", newGame, { signal });
      newGame();

      return () => {
        window.clearTimeout(flipTimer);
        controller.abort();
      };
    },
  };
})();

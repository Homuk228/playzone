/* PlayZone — «Сапёр» */
(function () {
  "use strict";

  const PZ = window.PlayZone;
  const GAMES = window.PlayZoneGames;
  const SIZE = 10;
  const MINES = 15;
  const DEFAULT_HINT = "Открой все безопасные клетки · первая клетка всегда безопасна";

  function neighbors(index) {
    const row = Math.floor(index / SIZE);
    const col = index % SIZE;
    const result = [];
    for (let dy = -1; dy <= 1; dy += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        if (dx === 0 && dy === 0) continue;
        const nr = row + dy;
        const nc = col + dx;
        if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE) result.push(nr * SIZE + nc);
      }
    }
    return result;
  }

  function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  GAMES.minesweeper = {
    neighbors,
    formatTime,

    mount(root, ctx) {
      const cellsMarkup = Array.from({ length: SIZE * SIZE }, (_, index) =>
        `<button class="mine-cell" type="button" data-index="${index}" aria-label="Клетка ${Math.floor(index / SIZE) + 1}, ${index % SIZE + 1}: закрыто"></button>`
      ).join("");

      root.innerHTML = `
        <div class="mines-layout">
          <div class="mines-toolbar">
            <div class="mines-stat"><span>Мины</span><strong id="minesCounter">${MINES}</strong></div>
            <button class="mines-mode" id="minesMode" type="button" aria-pressed="false">
              ${PZ.icon("flag")}<span id="minesModeLabel">Режим: открыть</span>
            </button>
            <div class="mines-stat mines-stat--right"><span>Время</span><strong id="minesTimer">00:00</strong></div>
          </div>
          <div class="mines-board" id="minesBoard" role="grid" aria-label="Поле сапёра ${SIZE} на ${SIZE}">${cellsMarkup}</div>
          <p class="mines-note" id="minesNote">
            <span id="minesMsg">Первая клетка всегда безопасна.</span>
            <button class="mines-new" id="minesNew" type="button" hidden>Новая игра</button>
          </p>
        </div>`;

      const $id = (id) => root.querySelector(`#${id}`);
      const board = $id("minesBoard");
      const cells = Array.from(board.querySelectorAll(".mine-cell"));
      const modeBtn = $id("minesMode");
      const modeLabel = $id("minesModeLabel");
      const timerEl = $id("minesTimer");
      const counterEl = $id("minesCounter");
      const note = $id("minesNote");
      const msg = $id("minesMsg");
      const newBtn = $id("minesNew");
      const controller = new AbortController();
      ctx.signal.addEventListener("abort", () => controller.abort(), { once: true });
      const { signal } = controller;

      let mines = new Set();
      let counts = new Array(SIZE * SIZE).fill(0);
      let revealed = new Set();
      let flagged = new Set();
      let minesPlaced = false;
      let started = false;
      let over = false;
      let won = false;
      let flagMode = false;
      let seconds = 0;
      let timerId = 0;
      let explodedIndex = -1;

      function updateToolbar() {
        timerEl.textContent = formatTime(seconds);
        counterEl.textContent = String(Math.max(0, MINES - flagged.size));
        modeBtn.classList.toggle("is-flagged", flagMode);
        modeBtn.setAttribute("aria-pressed", String(flagMode));
        modeLabel.textContent = flagMode ? "Режим: флажок" : "Режим: открыть";
      }

      function placeMines(safeIndex) {
        const forbidden = new Set([safeIndex, ...neighbors(safeIndex)]);
        const candidates = [];
        for (let i = 0; i < SIZE * SIZE; i += 1) if (!forbidden.has(i)) candidates.push(i);
        mines = new Set(PZ.shuffle(candidates).slice(0, MINES));
        counts = new Array(SIZE * SIZE).fill(0);
        for (let i = 0; i < SIZE * SIZE; i += 1) {
          if (mines.has(i)) continue;
          let count = 0;
          for (const n of neighbors(i)) if (mines.has(n)) count += 1;
          counts[i] = count;
        }
      }

      function startTimer() {
        if (started) return;
        started = true;
        timerId = window.setInterval(() => {
          if (over) return;
          seconds += 1;
          timerEl.textContent = formatTime(seconds);
        }, 1000);
      }

      function setNote(text, tone) {
        msg.textContent = text;
        note.classList.remove("is-win", "is-loss");
        if (tone === "win") note.classList.add("is-win");
        if (tone === "loss") note.classList.add("is-loss");
      }

      function render() {
        for (let i = 0; i < cells.length; i += 1) {
          const cell = cells[i];
          const row = Math.floor(i / SIZE) + 1;
          const col = (i % SIZE) + 1;
          let className = "mine-cell";
          let text = "";
          let label = `Клетка ${row}, ${col}: закрыто`;

          if (revealed.has(i)) {
            className += " is-open";
            if (mines.has(i)) {
              className += " is-mine";
              if (i === explodedIndex) className += " is-exploded";
              text = "💣";
              label = `Клетка ${row}, ${col}: мина`;
            } else if (counts[i] > 0) {
              className += ` n${counts[i]}`;
              text = String(counts[i]);
              label = `Клетка ${row}, ${col}: открыто, рядом ${counts[i]} ${PZ.plural(counts[i], ["мина", "мины", "мин"])}`;
            } else {
              label = `Клетка ${row}, ${col}: открыто, рядом мин нет`;
            }
          } else if (flagged.has(i)) {
            className += " is-flag";
            if (over && !mines.has(i)) {
              className += " is-wrong";
              text = "✕";
              label = `Клетка ${row}, ${col}: неверный флажок`;
            } else {
              text = "🚩";
              label = `Клетка ${row}, ${col}: флажок`;
            }
          }

          cell.className = className;
          cell.textContent = text;
          cell.setAttribute("aria-label", label);
        }
        updateToolbar();
      }

      function stopTimer() {
        if (timerId) window.clearInterval(timerId);
        timerId = 0;
      }

      function winGame() {
        over = true;
        won = true;
        stopTimer();
        for (const mine of mines) flagged.add(mine);
        render();
        const result = ctx.submitRecord(seconds);
        setNote(
          `Поле очищено за ${formatTime(seconds)}${result.isNew ? " — новый рекорд!" : "!"}`,
          "win"
        );
        newBtn.hidden = false;
        ctx.setHint("Победа! Нажми «Новая игра», чтобы попробовать быстрее");
        ctx.toast(`Сапёр пройден за ${formatTime(seconds)}!`);
      }

      function loseGame(exploded) {
        over = true;
        won = false;
        explodedIndex = exploded;
        stopTimer();
        for (const mine of mines) revealed.add(mine);
        render();
        setNote("💥 Взрыв! Попробуй ещё раз — первая клетка всегда безопасна.", "loss");
        newBtn.hidden = false;
        ctx.setHint("Не повезло! Нажми «Новая игра» и попробуй снова");
      }

      function reveal(index) {
        if (over || revealed.has(index) || flagged.has(index)) return;

        if (!minesPlaced) {
          placeMines(index);
          minesPlaced = true;
        }
        startTimer();

        if (mines.has(index)) {
          revealed.add(index);
          loseGame(index);
          return;
        }

        const queue = [index];
        while (queue.length > 0) {
          const current = queue.pop();
          if (revealed.has(current) || flagged.has(current) || mines.has(current)) continue;
          revealed.add(current);
          if (counts[current] === 0) {
            for (const n of neighbors(current)) {
              if (!revealed.has(n) && !flagged.has(n) && !mines.has(n)) queue.push(n);
            }
          }
        }

        render();

        if (revealed.size === SIZE * SIZE - MINES) {
          winGame();
        }
      }

      function chord(index) {
        if (over || !revealed.has(index) || counts[index] === 0) return;
        let adjacentFlags = 0;
        for (const n of neighbors(index)) if (flagged.has(n)) adjacentFlags += 1;
        if (adjacentFlags !== counts[index]) return;

        const toOpen = neighbors(index).filter((n) => !flagged.has(n) && !revealed.has(n));
        for (const n of toOpen) {
          if (over) break;
          reveal(n);
        }
      }

      function toggleFlag(index) {
        if (over || revealed.has(index)) return;
        if (flagged.has(index)) flagged.delete(index);
        else flagged.add(index);
        startTimer();
        render();
      }

      function handleCell(index) {
        if (over) return;
        if (revealed.has(index)) {
          chord(index);
          return;
        }
        if (flagMode) toggleFlag(index);
        else reveal(index);
      }

      function newGame() {
        stopTimer();
        mines = new Set();
        counts = new Array(SIZE * SIZE).fill(0);
        revealed = new Set();
        flagged = new Set();
        minesPlaced = false;
        started = false;
        over = false;
        won = false;
        flagMode = false;
        seconds = 0;
        explodedIndex = -1;
        newBtn.hidden = true;
        setNote("Первая клетка всегда безопасна.", "");
        ctx.setHint(DEFAULT_HINT);
        render();
        const first = cells[0];
        if (first) first.focus({ preventScroll: true });
      }

      board.addEventListener("click", (event) => {
        const cell = event.target instanceof Element ? event.target.closest(".mine-cell") : null;
        if (!cell) return;
        handleCell(Number(cell.dataset.index));
      }, { signal });

      board.addEventListener("contextmenu", (event) => {
        event.preventDefault();
        if (over) return;
        const cell = event.target instanceof Element ? event.target.closest(".mine-cell") : null;
        if (!cell) return;
        const index = Number(cell.dataset.index);
        if (!revealed.has(index)) toggleFlag(index);
      }, { signal });

      modeBtn.addEventListener("click", () => {
        flagMode = !flagMode;
        updateToolbar();
        ctx.setHint(flagMode
          ? "Режим флажка: нажимай на клетки, чтобы ставить и снимать флажки"
          : DEFAULT_HINT);
      }, { signal });

      newBtn.addEventListener("click", newGame, { signal });

      newGame();
      return () => {
        stopTimer();
        controller.abort();
      };
    },
  };
})();

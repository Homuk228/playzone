/* PlayZone — «2048: Линия»: полностью заполненное поле 5×8 с числами.
   Зажми плитку и веди по соседним одинаковым числам — светящаяся полоска
   показывает цепочку. Отпусти: цепочка сольётся в большее число, затем
   короткий кулдаун — и сверху падают новые числа, снова заполняя всё поле. */
(function () {
  "use strict";

  const PZ = window.PlayZone;
  const GAMES = window.PlayZoneGames;

  const COLS = 5;
  const ROWS = 8;
  const CELL_COUNT = COLS * ROWS;
  const DEFAULT_HINT = "Соединяй одинаковые числа полоской · после слияния ждём, пока упадут новые числа";
  const DENY_HINT = "Нужно соединить линией два или больше одинаковых чисел рядом";
  const REFILL_DELAY = 520;
  const FALL_DURATION = 420;

  const TILE_STYLES = {
    2: { hi: "#c9ffa2", lo: "#5de083", ink: "#073218" },
    4: { hi: "#ffc2b1", lo: "#ff8277", ink: "#3c120d" },
    8: { hi: "#ffe8a0", lo: "#ffc34b", ink: "#3a2600" },
    16: { hi: "#ffc3e3", lo: "#ed7dc5", ink: "#3b0b30" },
    32: { hi: "#cdc5ff", lo: "#8e7cf7", ink: "#181044" },
    64: { hi: "#b8f8ef", lo: "#3bcfc4", ink: "#053732" },
    128: { hi: "#ffeba3", lo: "#f2bc37", ink: "#382700" },
    256: { hi: "#ffd3a9", lo: "#ff9a55", ink: "#3b1d00" },
    512: { hi: "#e4c8ff", lo: "#ad76ff", ink: "#2b0d46" },
    1024: { hi: "#b0e7ff", lo: "#56baff", ink: "#062a41" },
    2048: { hi: "#f3ffa1", lo: "#c7f53f", ink: "#192600" },
    4096: { hi: "#fff3c7", lo: "#ffcc5b", ink: "#332300" },
  };
  const FALLBACK_STYLE = { hi: "#fff8e7", lo: "#b9c5ff", ink: "#17162b" };

  function tileStyle(value) {
    return TILE_STYLES[value] || FALLBACK_STYLE;
  }

  function nextPowerOfTwo(value) {
    let power = 1;
    while (power < value) power *= 2;
    return power;
  }

  function randomTileValue() {
    const roll = Math.random();
    if (roll < 0.35) return 2;
    if (roll < 0.67) return 4;
    if (roll < 0.88) return 8;
    return 16;
  }

  function hasAvailableMove(grid) {
    for (let row = 0; row < ROWS; row += 1) {
      for (let col = 0; col < COLS; col += 1) {
        const value = grid[row * COLS + col];
        if (value === null) continue;
        for (const [dr, dc] of [[0, 1], [1, -1], [1, 0], [1, 1]]) {
          const nr = row + dr;
          const nc = col + dc;
          if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) continue;
          if (grid[nr * COLS + nc] === value) return true;
        }
      }
    }
    return false;
  }

  function makeInitialGrid() {
    let grid;
    let guard = 0;
    do {
      grid = Array.from({ length: CELL_COUNT }, randomTileValue);
      guard += 1;
    } while (!hasAvailableMove(grid) && guard < 40);
    return grid;
  }

  function adjacent(first, second) {
    const r1 = Math.floor(first / COLS);
    const c1 = first % COLS;
    const r2 = Math.floor(second / COLS);
    const c2 = second % COLS;
    return first !== second && Math.abs(r1 - r2) <= 1 && Math.abs(c1 - c2) <= 1;
  }

  GAMES["2048"] = {
    COLS,
    ROWS,
    nextPowerOfTwo,
    hasAvailableMove,
    adjacent,

    mount(root, ctx) {
      const cellsMarkup = Array.from({ length: CELL_COUNT }, (_, index) =>
        `<button class="num-cell" type="button" role="gridcell" data-index="${index}" aria-label="Пустая клетка"></button>`
      ).join("");

      root.innerHTML = `
        <div class="merge-layout">
          <div class="game-metrics merge-metrics">
            <div class="game-metric game-metric--accent"><span>Счёт</span><strong id="mergeScore">0</strong></div>
            <div class="game-metric"><span>Макс. плитка</span><strong id="mergeMax">4</strong></div>
            <div class="game-metric"><span>Слияний</span><strong id="mergeMerges">0</strong></div>
          </div>
          <div class="merge-board-wrap" id="mergeWrap">
            <div class="merge-board" id="mergeBoard" role="grid" tabindex="0" aria-label="Поле 2048: пять столбцов и восемь рядов. Соединяй полоской соседние одинаковые числа.">
              ${cellsMarkup}
            </div>
            <svg class="merge-lines" id="mergeLines" aria-hidden="true">
              <path class="merge-line-glow" id="mergeLineGlow" d=""></path>
              <path class="merge-line-core" id="mergeLineCore" d=""></path>
            </svg>
            <div class="merge-pop" id="mergePop" aria-hidden="true"></div>
            <div class="game-overlay" id="mergeOverlay">
              <span class="overlay-icon" id="mergeOverIcon">🧩</span>
              <p class="overlay-kicker" id="mergeOverKicker">Ходов больше нет</p>
              <h3 class="overlay-title" id="mergeOverTitle">Поле заполнено</h3>
              <p class="overlay-text" id="mergeOverText"></p>
              <div class="overlay-actions">
                <button class="btn btn-primary" id="mergeOverBtn" type="button">Попробовать снова</button>
              </div>
            </div>
          </div>
          <p class="merge-legend" aria-hidden="true"><span class="merge-legend-mark"></span> 5 × 8 · веди полоску по одинаковым соседним числам</p>
        </div>`;

      const $id = (id) => root.querySelector(`#${id}`);
      const wrap = $id("mergeWrap");
      const boardEl = $id("mergeBoard");
      const lineSvg = $id("mergeLines");
      const lineGlow = $id("mergeLineGlow");
      const lineCore = $id("mergeLineCore");
      const popEl = $id("mergePop");
      const overlay = $id("mergeOverlay");
      const overBtn = $id("mergeOverBtn");
      const overIcon = $id("mergeOverIcon");
      const overKicker = $id("mergeOverKicker");
      const overTitle = $id("mergeOverTitle");
      const overText = $id("mergeOverText");
      const scoreEl = $id("mergeScore");
      const maxEl = $id("mergeMax");
      const mergesEl = $id("mergeMerges");
      const cellEls = Array.from(boardEl.querySelectorAll(".num-cell"));
      const controller = new AbortController();
      ctx.signal.addEventListener("abort", () => controller.abort(), { once: true });
      const { signal } = controller;

      let grid = new Array(CELL_COUNT).fill(null);
      let score = 0;
      let mergeCount = 0;
      let state = "playing";
      let hasWon = false;
      let chain = [];
      let chainValue = null;
      let activePointer = null;
      let popTimer = 0;
      let hintTimer = 0;
      let busy = false;
      const cooldownTimers = new Set();

      function maxTile() {
        let best = 0;
        for (const value of grid) if (value && value > best) best = value;
        return best;
      }

      function updateHud() {
        scoreEl.textContent = score.toLocaleString("ru-RU");
        maxEl.textContent = String(maxTile());
        mergesEl.textContent = String(mergeCount);
      }

      function hideLine() {
        lineGlow.setAttribute("d", "");
        lineCore.setAttribute("d", "");
      }

      function updateLine() {
        if (chain.length < 2) {
          hideLine();
          return;
        }
        const wrapRect = wrap.getBoundingClientRect();
        const points = chain.map((index) => {
          const rect = cellEls[index].getBoundingClientRect();
          return `${(rect.left - wrapRect.left + rect.width / 2).toFixed(1)} ${(rect.top - wrapRect.top + rect.height / 2).toFixed(1)}`;
        });
        const d = `M ${points.join(" L ")}`;
        lineSvg.style.setProperty("--merge-line", tileStyle(chainValue).lo);
        lineGlow.setAttribute("d", d);
        lineCore.setAttribute("d", d);
      }

      function clearSelection() {
        for (const index of chain) cellEls[index].classList.remove("is-selected");
        chain = [];
        chainValue = null;
        activePointer = null;
        hideLine();
      }

      function renderBoard(options = {}) {
        for (let i = 0; i < CELL_COUNT; i += 1) {
          const cell = cellEls[i];
          const value = grid[i];
          let className = "num-cell";
          if (value !== null) {
            const style = tileStyle(value);
            cell.style.setProperty("--tile-hi", style.hi);
            cell.style.setProperty("--tile-lo", style.lo);
            cell.style.setProperty("--tile-ink", style.ink);
            cell.style.setProperty("--tile-glow", style.lo);
            className += " has-tile";
            const digits = String(value).length;
            if (digits >= 4) className += " len-4";
            else if (digits === 3) className += " len-3";
            if (options.spawned && options.spawned.has(i)) className += " is-spawned";
            if (options.mergedIndex === i) className += " is-merged";
            cell.textContent = String(value);
            cell.setAttribute("aria-label", `Плитка ${value}`);
          } else {
            cell.textContent = "";
            cell.style.cssText = "";
            cell.setAttribute("aria-label", "Пустая клетка");
          }
          cell.className = className;
        }
      }

      function showOverlay({ icon, kicker, title, text, button }) {
        overIcon.textContent = icon;
        overKicker.textContent = kicker;
        overTitle.textContent = title;
        overText.innerHTML = text;
        overBtn.textContent = button;
        overlay.classList.add("is-visible");
      }

      function hideOverlay() {
        overlay.classList.remove("is-visible");
      }

      function showPop(gained, count, resultValue) {
        popEl.innerHTML = `<strong>+${gained.toLocaleString("ru-RU")}</strong><span>${count} ${PZ.plural(count, ["плитка", "плитки", "плиток"])} → ${resultValue}</span>`;
        popEl.classList.remove("is-visible");
        void popEl.offsetWidth;
        popEl.classList.add("is-visible");
        window.clearTimeout(popTimer);
        popTimer = window.setTimeout(() => popEl.classList.remove("is-visible"), 1000);
      }

      function finishGame() {
        state = "over";
        clearSelection();
        window.clearTimeout(hintTimer);
        ctx.submitRecord(score);
        ctx.setHint("Игра окончена · нажми «Попробовать снова» или R");
        const best = maxTile();
        showOverlay({
          icon: "🧩",
          kicker: "Больше нет одинаковых рядом",
          title: "Ходов больше нет",
          text: `Ты набрал <strong>${score.toLocaleString("ru-RU")}</strong> очков. Максимальная плитка — <strong>${best}</strong>. Попробуй ещё раз!`,
          button: "Попробовать снова",
        });
      }

      function continueAfterMove() {
        if (state !== "playing") return;
        if (!hasAvailableMove(grid)) {
          finishGame();
          return;
        }
        if (state === "playing") ctx.setHint(DEFAULT_HINT);
      }

      function scheduleCooldown(callback, delay) {
        const id = window.setTimeout(() => {
          cooldownTimers.delete(id);
          callback();
        }, delay);
        cooldownTimers.add(id);
      }

      function clearCooldownTimers() {
        for (const id of cooldownTimers) window.clearTimeout(id);
        cooldownTimers.clear();
      }

      function gravityRefill() {
        // В каждой колонке существующие числа падают вниз, а сверху появляются новые.
        const spawned = new Set();
        for (let col = 0; col < COLS; col += 1) {
          const values = [];
          for (let row = ROWS - 1; row >= 0; row -= 1) {
            const value = grid[row * COLS + col];
            if (value !== null) values.push(value);
          }
          let index = 0;
          for (let row = ROWS - 1; row >= 0; row -= 1) {
            if (index < values.length) {
              grid[row * COLS + col] = values[index];
              index += 1;
            } else {
              grid[row * COLS + col] = randomTileValue();
              spawned.add(row * COLS + col);
            }
          }
        }
        return spawned;
      }

      function mergeChain(ids, value) {
        const destination = ids[ids.length - 1];
        const count = ids.length;
        const resultValue = nextPowerOfTwo(value * count);

        for (const index of ids.slice(0, -1)) grid[index] = null;
        grid[destination] = resultValue;

        const gained = resultValue * (count - 1);
        score += gained;
        mergeCount += 1;
        const willWin = resultValue >= 2048 && !hasWon;
        if (willWin) hasWon = true;
        busy = true;
        window.clearTimeout(hintTimer);
        updateHud();
        ctx.submitRecord(score);
        renderBoard({ mergedIndex: destination });
        showPop(gained, count, resultValue);
        boardEl.classList.add("is-cooldown");
        wrap.classList.add("is-cooldown");
        ctx.setHint("Совпадение! Ждём, пока сверху упадут новые числа…");

        scheduleCooldown(() => {
          if (state !== "playing") return;
          const spawned = gravityRefill();
          updateHud();
          renderBoard({ spawned });
          scheduleCooldown(() => {
            if (state !== "playing") return;
            busy = false;
            boardEl.classList.remove("is-cooldown");
            wrap.classList.remove("is-cooldown");
            if (willWin) {
              state = "won";
              ctx.setHint("Ты собрал 2048! Нажми «Продолжить игру», чтобы идти дальше");
              showOverlay({
                icon: "🏆",
                kicker: "Цель достигнута",
                title: "2048 собрана!",
                text: `Ты соединил числа в плитку <strong>2048</strong> и набрал <strong>${score.toLocaleString("ru-RU")}</strong> очков. Можно продолжить и попробовать собрать ещё больше.`,
                button: "Продолжить игру",
              });
              return;
            }
            continueAfterMove();
          }, FALL_DURATION);
        }, REFILL_DELAY);
      }

      function extendChainToward(target) {
        if (target === chain[chain.length - 1]) return false;
        if (chain.length > 1 && target === chain[chain.length - 2]) {
          const removed = chain.pop();
          cellEls[removed].classList.remove("is-selected");
          return true;
        }
        if (chain.includes(target)) return false;

        const targetRow = Math.floor(target / COLS);
        const targetCol = target % COLS;
        let changed = false;
        for (let step = 0; step < CELL_COUNT; step += 1) {
          const last = chain[chain.length - 1];
          if (last === target) break;
          const row = Math.floor(last / COLS);
          const col = last % COLS;
          const dr = Math.sign(targetRow - row);
          const dc = Math.sign(targetCol - col);
          if (dr === 0 && dc === 0) break;
          const next = (row + dr) * COLS + (col + dc);
          if (chain.includes(next) || grid[next] !== chainValue) break;
          chain.push(next);
          cellEls[next].classList.add("is-selected");
          changed = true;
        }
        return changed;
      }

      function cellIndexAtPoint(x, y) {
        const element = document.elementFromPoint(x, y);
        if (!(element instanceof Element)) return -1;
        const cell = element.closest(".num-cell");
        if (!cell || !boardEl.contains(cell)) return -1;
        return Number(cell.dataset.index);
      }

      function onPointerDown(event) {
        if (state !== "playing" || busy || (event.button !== undefined && event.button !== 0)) return;
        const cell = event.target instanceof Element ? event.target.closest(".num-cell.has-tile") : null;
        if (!cell) return;
        const index = Number(cell.dataset.index);
        if (grid[index] === null) return;
        event.preventDefault();
        window.clearTimeout(hintTimer);
        clearSelection();
        chain = [index];
        chainValue = grid[index];
        activePointer = event.pointerId;
        cell.classList.add("is-selected");
        ctx.setHint("Веди по соседним числам с таким же значением · отпусти, чтобы соединить");
      }

      function onPointerMove(event) {
        if (activePointer === null || event.pointerId !== activePointer) return;
        event.preventDefault();
        const target = cellIndexAtPoint(event.clientX, event.clientY);
        if (target < 0) return;
        if (extendChainToward(target)) updateLine();
      }

      function onPointerUp(event) {
        if (activePointer === null || event.pointerId !== activePointer) return;
        const ids = chain.slice();
        const value = chainValue;
        clearSelection();
        if (ids.length >= 2 && value !== null) {
          mergeChain(ids, value);
          return;
        }
        ctx.setHint(DENY_HINT);
        window.clearTimeout(hintTimer);
        hintTimer = window.setTimeout(() => {
          if (state === "playing" && activePointer === null) ctx.setHint(DEFAULT_HINT);
        }, 1700);
      }

      function onPointerCancel(event) {
        if (activePointer === null || event.pointerId !== activePointer) return;
        clearSelection();
        if (state === "playing") ctx.setHint(DEFAULT_HINT);
      }

      function newGame() {
        window.clearTimeout(popTimer);
        window.clearTimeout(hintTimer);
        clearCooldownTimers();
        popTimer = 0;
        hintTimer = 0;
        busy = false;
        boardEl.classList.remove("is-cooldown");
        wrap.classList.remove("is-cooldown");
        clearSelection();
        grid = makeInitialGrid();
        score = 0;
        mergeCount = 0;
        hasWon = false;
        state = "playing";
        popEl.classList.remove("is-visible");
        hideOverlay();
        updateHud();
        renderBoard();
        ctx.setHint(DEFAULT_HINT);
        boardEl.focus({ preventScroll: true });
      }

      boardEl.addEventListener("pointerdown", onPointerDown, { signal });
      window.addEventListener("pointermove", onPointerMove, { signal, passive: false });
      window.addEventListener("pointerup", onPointerUp, { signal });
      window.addEventListener("pointercancel", onPointerCancel, { signal });
      window.addEventListener("blur", () => {
        if (activePointer !== null) {
          clearSelection();
          if (state === "playing") ctx.setHint(DEFAULT_HINT);
        }
      }, { signal });

      window.addEventListener("keydown", (event) => {
        if (event.code === "KeyR" && state === "over") {
          event.preventDefault();
          newGame();
        }
      }, { signal });

      overBtn.addEventListener("click", () => {
        if (state === "over") {
          newGame();
        } else if (state === "won") {
          state = "playing";
          hideOverlay();
          ctx.setHint(DEFAULT_HINT);
          continueAfterMove();
        }
      }, { signal });

      newGame();

      return () => {
        window.clearTimeout(popTimer);
        window.clearTimeout(hintTimer);
        clearCooldownTimers();
        controller.abort();
      };
    },
  };
})();

/* PlayZone — «Крестики-нолики» */
(function () {
  "use strict";

  const PZ = window.PlayZone;
  const GAMES = window.PlayZoneGames;

  const LINES = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6],
  ];

  const HINTS = {
    ai: "Ты играешь за X · собери три знака в ряд раньше компьютера",
    pvp: "Игра на двоих · X ходит первым, побеждает тот, кто соберёт линию из трёх",
  };

  function winnerOf(board) {
    for (const line of LINES) {
      const [a, b, c] = line;
      if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a];
    }
    return board.every(Boolean) ? "draw" : null;
  }

  function winningLine(board, mark) {
    for (const line of LINES) {
      const [a, b, c] = line;
      if (board[a] === mark && board[b] === mark && board[c] === mark) return line;
    }
    return null;
  }

  function winningMove(board, mark) {
    for (let i = 0; i < 9; i += 1) {
      if (board[i]) continue;
      board[i] = mark;
      const wins = winnerOf(board) === mark;
      board[i] = "";
      if (wins) return i;
    }
    return -1;
  }

  function minimax(board, player, depth) {
    const outcome = winnerOf(board);
    if (outcome === "O") return 10 - depth;
    if (outcome === "X") return depth - 10;
    if (outcome === "draw") return 0;

    let best = player === "O" ? -Infinity : Infinity;
    for (let i = 0; i < 9; i += 1) {
      if (board[i]) continue;
      board[i] = player;
      const score = minimax(board, player === "O" ? "X" : "O", depth + 1);
      board[i] = "";
      best = player === "O" ? Math.max(best, score) : Math.min(best, score);
    }
    return best;
  }

  /**
   * Компьютер играет за O: всегда забирает победный ход, обычно выбирает
   * оптимальный по минимаксу, но иногда (примерно в 18% случаев) ошибается —
   * так что обыграть его вполне реально.
   */
  function chooseAiMove(board) {
    const empty = [];
    for (let i = 0; i < 9; i += 1) if (!board[i]) empty.push(i);
    if (empty.length === 0) return -1;

    const immediateWin = winningMove(board, "O");
    if (immediateWin !== -1) return immediateWin;

    if (Math.random() < 0.18) {
      return empty[Math.floor(Math.random() * empty.length)];
    }

    let bestScore = -Infinity;
    let bestMoves = [];
    for (const i of empty) {
      board[i] = "O";
      const score = minimax(board, "X", 1);
      board[i] = "";
      if (score > bestScore) {
        bestScore = score;
        bestMoves = [i];
      } else if (score === bestScore) {
        bestMoves.push(i);
      }
    }
    return bestMoves[Math.floor(Math.random() * bestMoves.length)];
  }

  GAMES.tictactoe = {
    winnerOf,
    winningMove,
    minimax,
    chooseAiMove,

    mount(root, ctx) {
      const cellsMarkup = Array.from({ length: 9 }, (_, index) =>
        `<button class="ttt-cell" type="button" data-index="${index}" role="gridcell" aria-label="Клетка ${index + 1}: пусто"></button>`
      ).join("");

      root.innerHTML = `
        <div class="ttt-layout">
          <div class="ttt-top">
            <div class="ttt-tabs" role="group" aria-label="Режим игры">
              <button class="ttt-tab is-active" type="button" data-mode="ai" aria-pressed="true">С компьютером</button>
              <button class="ttt-tab" type="button" data-mode="pvp" aria-pressed="false">На двоих</button>
            </div>
            <button class="ttt-new" id="tttNew" type="button">${PZ.icon("restart")}<span>Новый раунд</span></button>
          </div>
          <div class="ttt-status" id="tttStatus" role="status" aria-live="polite"></div>
          <div class="ttt-board" id="tttBoard" role="grid" aria-label="Поле крестиков-ноликов">${cellsMarkup}</div>
          <div class="ttt-score" aria-label="Счёт текущей сессии">
            <div class="score-x"><span id="tttLabelA">Победы</span><strong id="tttStatA">0</strong></div>
            <div><span id="tttLabelB">Ничьи</span><strong id="tttStatB">0</strong></div>
            <div class="score-o"><span id="tttLabelC">Поражения</span><strong id="tttStatC">0</strong></div>
          </div>
        </div>`;

      const $id = (id) => root.querySelector(`#${id}`);
      const boardEl = $id("tttBoard");
      const cells = Array.from(boardEl.querySelectorAll(".ttt-cell"));
      const statusEl = $id("tttStatus");
      const newBtn = $id("tttNew");
      const tabs = Array.from(root.querySelectorAll(".ttt-tab"));
      const labels = [$id("tttLabelA"), $id("tttLabelB"), $id("tttLabelC")];
      const statsEls = [$id("tttStatA"), $id("tttStatB"), $id("tttStatC")];

      const controller = new AbortController();
      ctx.signal.addEventListener("abort", () => controller.abort(), { once: true });
      const { signal } = controller;

      const stats = {
        ai: { wins: 0, draws: 0, losses: 0 },
        pvp: { wins: 0, draws: 0, losses: 0 },
      };

      let board = new Array(9).fill("");
      let mode = "ai";
      let current = "X";
      let over = false;
      let winner = null;
      let highlight = [];
      let aiThinking = false;
      let aiTimer = 0;
      let streakAI = 0;

      function updateTabs() {
        for (const tab of tabs) {
          const active = tab.dataset.mode === mode;
          tab.classList.toggle("is-active", active);
          tab.setAttribute("aria-pressed", String(active));
        }
      }

      function updateScore() {
        if (mode === "ai") {
          labels[0].textContent = "Победы";
          labels[1].textContent = "Ничьи";
          labels[2].textContent = "Поражения";
          statsEls[0].textContent = String(stats.ai.wins);
          statsEls[1].textContent = String(stats.ai.draws);
          statsEls[2].textContent = String(stats.ai.losses);
        } else {
          labels[0].textContent = "Побед X";
          labels[1].textContent = "Ничьи";
          labels[2].textContent = "Побед O";
          statsEls[0].textContent = String(stats.pvp.wins);
          statsEls[1].textContent = String(stats.pvp.draws);
          statsEls[2].textContent = String(stats.pvp.losses);
        }
      }

      function updateStatus() {
        statusEl.classList.remove("is-win", "is-loss", "is-draw");
        if (winner === "draw") {
          statusEl.classList.add("is-draw");
          statusEl.innerHTML = `<span class="ttt-turn-dot"></span>Ничья — достойный результат`;
          return;
        }
        if (winner) {
          if (mode === "ai") {
            const playerWon = winner === "X";
            statusEl.classList.add(playerWon ? "is-win" : "is-loss");
            statusEl.innerHTML = playerWon
              ? `<span class="ttt-turn-dot"></span>Твоя победа! <strong class="x">X</strong> собрал линию`
              : `<span class="ttt-turn-dot"></span>Победил компьютер · <strong class="o">O</strong> собрал линию`;
          } else {
            statusEl.classList.add("is-win");
            const cls = winner === "X" ? "x" : "o";
            statusEl.innerHTML = `<span class="ttt-turn-dot"></span>Победили <strong class="${cls}">${winner}</strong>!`;
          }
          return;
        }
        if (current === "X") {
          statusEl.innerHTML = `<span class="ttt-turn-dot x"></span>${mode === "ai" ? "Твой ход" : "Ход"} — <strong class="x">X</strong>`;
        } else if (mode === "ai") {
          statusEl.innerHTML = `<span class="ttt-turn-dot o"></span>Компьютер думает…`;
        } else {
          statusEl.innerHTML = `<span class="ttt-turn-dot o"></span>Ход — <strong class="o">O</strong>`;
        }
      }

      function renderBoard() {
        for (let i = 0; i < 9; i += 1) {
          const cell = cells[i];
          const mark = board[i];
          let className = "ttt-cell";
          if (mark) className += ` mark-${mark.toLowerCase()}`;
          if (highlight.includes(i)) className += " is-win";
          cell.className = className;
          cell.textContent = mark;
          cell.disabled = Boolean(mark) || over || (mode === "ai" && (current === "O" || aiThinking));
          const row = Math.floor(i / 3) + 1;
          const col = (i % 3) + 1;
          cell.setAttribute("aria-label", `Клетка ${row}, ${col}: ${mark || "пусто"}${highlight.includes(i) ? ", победная линия" : ""}`);
        }
      }

      function finishRound(result, line) {
        over = true;
        aiThinking = false;
        winner = result;
        highlight = line || [];
        window.clearTimeout(aiTimer);
        aiTimer = 0;

        if (mode === "ai") {
          if (result === "X") {
            stats.ai.wins += 1;
            streakAI += 1;
            const record = ctx.submitRecord(streakAI);
            ctx.toast(`Победа! Серия побед: ${streakAI}${record.isNew ? " — новый рекорд!" : ""}`);
          } else if (result === "O") {
            stats.ai.losses += 1;
            streakAI = 0;
          } else {
            stats.ai.draws += 1;
            streakAI = 0;
          }
        } else if (result === "X") {
          stats.pvp.wins += 1;
        } else if (result === "O") {
          stats.pvp.losses += 1;
        } else {
          stats.pvp.draws += 1;
        }

        renderBoard();
        updateStatus();
        updateScore();
      }

      function scheduleAI() {
        aiThinking = true;
        renderBoard();
        updateStatus();
        window.clearTimeout(aiTimer);
        aiTimer = window.setTimeout(() => {
          aiTimer = 0;
          aiThinking = false;
          if (over || mode !== "ai" || current !== "O" || !ctx.isActive()) return;
          const move = chooseAiMove(board);
          if (move === -1) {
            finishRound("draw", []);
            return;
          }
          placeMark(move, "O");
        }, 440);
      }

      function placeMark(index, mark) {
        if (over || board[index] || current !== mark) return;
        board[index] = mark;
        const outcome = winnerOf(board);
        if (outcome) {
          const line = outcome === "draw" ? [] : winningLine(board, outcome) || [];
          finishRound(outcome, line);
          return;
        }
        current = mark === "X" ? "O" : "X";
        renderBoard();
        updateStatus();
        if (mode === "ai" && current === "O") scheduleAI();
      }

      function newRound() {
        window.clearTimeout(aiTimer);
        aiTimer = 0;
        aiThinking = false;
        board = new Array(9).fill("");
        current = "X";
        over = false;
        winner = null;
        highlight = [];
        ctx.setHint(HINTS[mode]);
        renderBoard();
        updateStatus();
        updateScore();
        ctx.setControls(mode === "ai" ? ["Клик по клетке"] : ["Клик по клетке", "X ходит первым"]);
        const first = cells[0];
        if (first) first.focus({ preventScroll: true });
      }

      function switchMode(nextMode) {
        if (nextMode === mode) return;
        mode = nextMode;
        updateTabs();
        newRound();
      }

      boardEl.addEventListener("click", (event) => {
        const cell = event.target instanceof Element ? event.target.closest(".ttt-cell") : null;
        if (!cell) return;
        const index = Number(cell.dataset.index);
        if (mode === "ai") {
          if (current !== "X" || aiThinking) return;
          placeMark(index, "X");
        } else {
          placeMark(index, current);
        }
      }, { signal });

      for (const tab of tabs) {
        tab.addEventListener("click", () => switchMode(tab.dataset.mode), { signal });
      }
      newBtn.addEventListener("click", newRound, { signal });

      updateTabs();
      newRound();

      return () => {
        window.clearTimeout(aiTimer);
        controller.abort();
      };
    },
  };
})();

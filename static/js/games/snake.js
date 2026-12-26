/* PlayZone — «Змейка: Неон» */
(function () {
  "use strict";

  const PZ = window.PlayZone;
  const GAMES = window.PlayZoneGames;
  const COLS = 20;
  const ROWS = 20;

  const DIRS = {
    ArrowUp: { x: 0, y: -1 },
    ArrowDown: { x: 0, y: 1 },
    ArrowLeft: { x: -1, y: 0 },
    ArrowRight: { x: 1, y: 0 },
    KeyW: { x: 0, y: -1 },
    KeyS: { x: 0, y: 1 },
    KeyA: { x: -1, y: 0 },
    KeyD: { x: 1, y: 0 },
  };

  GAMES.snake = {
    mount(root, ctx) {
      root.innerHTML = `
        <div class="snake-layout">
          <div class="game-metrics">
            <div class="game-metric game-metric--accent"><span>Счёт</span><strong id="snakeScore">0</strong></div>
            <div class="game-metric"><span>Уровень</span><strong id="snakeLevel">1</strong></div>
            <div class="game-metric"><span>Длина</span><strong id="snakeLength">4</strong></div>
            <button class="game-chip" id="snakePause" type="button" disabled>${PZ.icon("pause")}<span>Пауза</span></button>
          </div>
          <div class="snake-board-wrap" id="snakeBoardWrap">
            <canvas id="snakeCanvas" aria-label="Игровое поле «Змейка»"></canvas>
            <div class="game-overlay is-visible" id="snakeOverlay">
              <span class="overlay-icon" id="snakeOverIcon">🐍</span>
              <p class="overlay-kicker" id="snakeOverKicker">Готов к забегу?</p>
              <h3 class="overlay-title" id="snakeOverTitle">Съешь энергию. Стань длиннее.</h3>
              <p class="overlay-text" id="snakeOverText">Управляй стрелками или WASD. Собирай светящиеся сферы и не врезайся в стены и собственный хвост.</p>
              <div class="overlay-actions">
                <button class="btn btn-primary" id="snakeOverBtn" type="button">Начать игру</button>
              </div>
            </div>
          </div>
          <div class="snake-dpad" aria-label="Сенсорное управление змейкой">
            <button class="dpad-btn" type="button" data-dir="up" aria-label="Вверх">↑</button>
            <button class="dpad-btn" type="button" data-dir="left" aria-label="Влево">←</button>
            <button class="dpad-btn" type="button" data-dir="down" aria-label="Вниз">↓</button>
            <button class="dpad-btn" type="button" data-dir="right" aria-label="Вправо">→</button>
          </div>
        </div>`;

      const $id = (id) => root.querySelector(`#${id}`);
      const canvas = $id("snakeCanvas");
      const boardWrap = $id("snakeBoardWrap");
      const overlay = $id("snakeOverlay");
      const overBtn = $id("snakeOverBtn");
      const overKicker = $id("snakeOverKicker");
      const overTitle = $id("snakeOverTitle");
      const overText = $id("snakeOverText");
      const overIcon = $id("snakeOverIcon");
      const pauseBtn = $id("snakePause");
      const g = canvas.getContext("2d");
      const controller = new AbortController();
      ctx.signal.addEventListener("abort", () => controller.abort(), { once: true });
      const { signal } = controller;

      let snake = [];
      let direction = { x: 1, y: 0 };
      let turnQueue = [];
      let food = { x: 15, y: 10 };
      let score = 0;
      let level = 1;
      let stepMs = 160;
      let state = "idle";
      let accumulator = 0;
      let lastTime = 0;
      let rafId = 0;
      let sparks = [];
      let lastClock = performance.now();
      let pulseUntil = 0;
      let flashTimeout = 0;
      let swipeStart = null;

      const HINT = "Стрелки или WASD — движение · P или пробел — пауза";
      const HINTS = {
        idle: HINT,
        running: HINT,
        paused: "Игра на паузе · нажми пробел или P, чтобы продолжить",
        over: "Нажми «Сыграть ещё» или пробел, чтобы начать новый забег",
      };

      function updateHud() {
        $id("snakeScore").textContent = String(score);
        $id("snakeLevel").textContent = String(level);
        $id("snakeLength").textContent = String(snake.length);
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

      function spawnFood() {
        const cells = [];
        for (let y = 0; y < ROWS; y += 1) {
          for (let x = 0; x < COLS; x += 1) {
            if (!snake.some((segment) => segment.x === x && segment.y === y)) cells.push({ x, y });
          }
        }
        if (cells.length === 0) return null;
        return cells[Math.floor(Math.random() * cells.length)];
      }

      function resetState() {
        snake = [
          { x: 10, y: 10 },
          { x: 9, y: 10 },
          { x: 8, y: 10 },
          { x: 7, y: 10 },
        ];
        direction = { x: 1, y: 0 };
        turnQueue = [];
        food = spawnFood();
        score = 0;
        level = 1;
        stepMs = 160;
        accumulator = 0;
        sparks = [];
        pulseUntil = 0;
        updateHud();
      }

      function inputHint(text) {
        ctx.setHint(text);
      }

      function setPauseButton(enabled, label) {
        pauseBtn.disabled = !enabled;
        pauseBtn.innerHTML = `${PZ.icon(label === "Продолжить" ? "play" : "pause")}<span>${label}</span>`;
      }

      function beginRun() {
        state = "running";
        hideOverlay();
        setPauseButton(true, "Пауза");
        inputHint(HINTS.running);
        accumulator = 0;
        lastTime = performance.now();
      }

      function startFresh() {
        resetState();
        beginRun();
      }

      function pauseRun() {
        if (state !== "running") return;
        state = "paused";
        setPauseButton(true, "Продолжить");
        inputHint(HINTS.paused);
        showOverlay({
          icon: "⏸️",
          kicker: "Перерыв",
          title: "Пауза",
          text: "Переведи дыхание. Змейка подождёт.",
          button: "Продолжить",
        });
      }

      function resumeRun() {
        if (state !== "paused") return;
        state = "running";
        hideOverlay();
        setPauseButton(true, "Пауза");
        inputHint(HINTS.running);
        accumulator = 0;
        lastTime = performance.now();
      }

      function togglePause() {
        if (state === "running") pauseRun();
        else if (state === "paused") resumeRun();
      }

      function finishRun() {
        state = "over";
        setPauseButton(false, "Пауза");
        inputHint(HINTS.over);
        const result = ctx.submitRecord(score);
        const recordLine = result.isNew
          ? score > 0 ? " · <strong>Новый рекорд!</strong>" : ""
          : "";
        showOverlay({
          icon: "💥",
          kicker: "Забег окончен",
          title: "Столкновение!",
          text: `Твой счёт: <strong>${score}</strong>${recordLine}`,
          button: "Сыграть ещё",
        });
        boardWrap.classList.remove("is-shaking");
        void boardWrap.offsetWidth;
        boardWrap.classList.add("is-shaking");
        window.clearTimeout(flashTimeout);
        flashTimeout = window.setTimeout(() => boardWrap.classList.remove("is-shaking"), 420);
      }

      function step() {
        const nextDir = turnQueue.shift();
        if (nextDir) direction = nextDir;

        const head = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };
        const hitsWall = head.x < 0 || head.y < 0 || head.x >= COLS || head.y >= ROWS;
        const bodyLimit = snake.length - 1;
        let hitsSelf = false;
        for (let i = 0; i < bodyLimit; i += 1) {
          if (snake[i].x === head.x && snake[i].y === head.y) {
            hitsSelf = true;
            break;
          }
        }
        if (hitsWall || hitsSelf) {
          finishRun();
          return;
        }

        snake.unshift(head);
        const ate = food && head.x === food.x && head.y === food.y;
        if (ate) {
          score += 10;
          const nextLevel = 1 + Math.floor(score / 50);
          if (nextLevel > level) {
            level = nextLevel;
            stepMs = Math.max(68, 160 - (level - 1) * 11);
            inputHint(`Уровень ${level}! Скорость выше — не зевай.`);
          }
          pulseUntil = performance.now() + 220;
          createSparks((food.x + 0.5) * (canvas.clientWidth / COLS), (food.y + 0.5) * (canvas.clientWidth / ROWS));
          food = spawnFood();
          updateHud();
          if (!food) {
            // Поле заполнено целиком — идеальное завершение.
            state = "over";
            ctx.submitRecord(score);
            showOverlay({
              icon: "👑",
              kicker: "Идеальный забег",
              title: "Поле покорено!",
              text: `Ты заполнил всё поле и набрал <strong>${score}</strong> очков.`,
              button: "Сыграть ещё",
            });
            setPauseButton(false, "Пауза");
          }
        } else {
          snake.pop();
        }
      }

      function turn(next) {
        if (!next) return;
        if (state === "idle") beginRun();
        if (state !== "running") return;
        const lastDirection = turnQueue.length ? turnQueue[turnQueue.length - 1] : direction;
        const isReverse = next.x === -lastDirection.x && next.y === -lastDirection.y;
        const isSame = next.x === lastDirection.x && next.y === lastDirection.y;
        if (!isReverse && !isSame && turnQueue.length < 2) {
          turnQueue.push(next);
        }
      }

      function createSparks(x, y) {
        if (x === undefined || y === undefined) return;
        const colors = ["#cbff4a", "#39d98a", "#ff6b9d", "#69dcff"];
        for (let i = 0; i < 10; i += 1) {
          const angle = (Math.PI * 2 * i) / 10 + Math.random() * 0.5;
          const speed = 0.04 + Math.random() * 0.1;
          sparks.push({
            x: Number.isFinite(x) ? x : 100,
            y: Number.isFinite(y) ? y : 100,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 1,
            color: colors[i % colors.length],
            size: 2 + Math.random() * 2.5,
          });
        }
      }

      function updateSparks(dt) {
        for (const spark of sparks) {
          spark.x += spark.vx * dt;
          spark.y += spark.vy * dt;
          spark.vy += 0.00025 * dt;
          spark.life -= dt / 420;
        }
        sparks = sparks.filter((spark) => spark.life > 0);
      }

      function roundRect(context, x, y, width, height, radius) {
        const r = Math.max(0, Math.min(radius, width / 2, height / 2));
        context.beginPath();
        context.moveTo(x + r, y);
        context.arcTo(x + width, y, x + width, y + height, r);
        context.arcTo(x + width, y + height, x, y + height, r);
        context.arcTo(x, y + height, x, y, r);
        context.arcTo(x, y, x + width, y, r);
        context.closePath();
      }

      function draw(now) {
        const size = canvas.clientWidth;
        if (!size) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const backing = Math.round(size * dpr);
        if (canvas.width !== backing || canvas.height !== backing) {
          canvas.width = backing;
          canvas.height = backing;
        }
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.clearRect(0, 0, size, size);
        const cell = size / COLS;

        // Глубокий фон с мягким светом в центре.
        const bg = g.createLinearGradient(0, 0, size, size);
        bg.addColorStop(0, "#0d1c22");
        bg.addColorStop(0.55, "#0a141c");
        bg.addColorStop(1, "#0c111a");
        g.fillStyle = bg;
        g.fillRect(0, 0, size, size);

        const glow = g.createRadialGradient(size * 0.72, size * 0.22, 0, size * 0.72, size * 0.22, size * 0.72);
        glow.addColorStop(0, "rgba(202,255,69,.09)");
        glow.addColorStop(0.55, "rgba(65,200,150,.035)");
        glow.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = glow;
        g.fillRect(0, 0, size, size);

        g.strokeStyle = "rgba(152, 210, 180, .06)";
        g.lineWidth = 1;
        g.beginPath();
        for (let i = 1; i < COLS; i += 1) {
          const pos = Math.round(i * cell) + 0.5;
          g.moveTo(pos, 0);
          g.lineTo(pos, size);
          g.moveTo(0, pos);
          g.lineTo(size, pos);
        }
        g.stroke();

        // Еда.
        if (food) {
          const fx = (food.x + 0.5) * cell;
          const fy = (food.y + 0.5) * cell;
          const pulse = 1 + 0.1 * Math.sin(now / 170);
          g.save();
          g.shadowColor = "rgba(255, 91, 151, .9)";
          g.shadowBlur = cell * 0.95;
          const foodGradient = g.createRadialGradient(fx - cell * 0.14, fy - cell * 0.15, 1, fx, fy, cell * 0.36 * pulse);
          foodGradient.addColorStop(0, "#ffd2e4");
          foodGradient.addColorStop(0.45, "#ff6b9f");
          foodGradient.addColorStop(1, "#fb3d7d");
          g.fillStyle = foodGradient;
          g.beginPath();
          g.arc(fx, fy, cell * 0.31 * pulse, 0, Math.PI * 2);
          g.fill();
          g.restore();
          g.fillStyle = "rgba(255,255,255,.9)";
          g.beginPath();
          g.arc(fx - cell * 0.1, fy - cell * 0.11, cell * 0.075, 0, Math.PI * 2);
          g.fill();
          g.strokeStyle = "rgba(255, 107, 159, .24)";
          g.lineWidth = Math.max(1, cell * 0.055);
          g.beginPath();
          g.arc(fx, fy, cell * 0.46 + Math.sin(now / 310) * cell * 0.04, 0, Math.PI * 2);
          g.stroke();
        }

        // Искры от съеденной энергии.
        for (const spark of sparks) {
          g.globalAlpha = Math.max(0, spark.life);
          g.fillStyle = spark.color;
          g.beginPath();
          g.arc(spark.x, spark.y, spark.size * Math.max(0.2, spark.life), 0, Math.PI * 2);
          g.fill();
        }
        g.globalAlpha = 1;

        // Змейка: от хвоста к голове.
        const count = snake.length;
        const pad = Math.max(1.5, cell * 0.075);
        for (let i = count - 1; i >= 0; i -= 1) {
          const segment = snake[i];
          const t = count <= 1 ? 1 : 1 - i / (count - 1);
          const x = segment.x * cell + pad;
          const y = segment.y * cell + pad;
          const w = cell - pad * 2;
          const radius = Math.max(3, cell * (i === 0 ? 0.35 : 0.29));
          const hue = 157 - t * 82;
          const light = 49 + t * 9 + (i === 0 ? 6 : 0);
          g.save();
          if (i === 0) {
            g.shadowColor = "rgba(198, 255, 71, .62)";
            g.shadowBlur = cell * 0.8;
          } else if (now < pulseUntil) {
            g.shadowColor = "rgba(202, 255, 69, .35)";
            g.shadowBlur = cell * 0.45;
          }
          roundRect(g, x, y, w, w, radius);
          g.fillStyle = `hsl(${hue} 78% ${light}%)`;
          g.fill();
          g.restore();

          roundRect(g, x + w * 0.15, y + w * 0.12, w * 0.7, w * 0.22, w * 0.11);
          g.fillStyle = "rgba(255,255,255,.16)";
          g.fill();
        }

        // Глаза и блик на голове.
        if (count > 0) {
          const head = snake[0];
          const cx = (head.x + 0.5) * cell;
          const cy = (head.y + 0.5) * cell;
          const perpendicular = { x: -direction.y, y: direction.x };
          const eyeRadius = Math.max(1.5, cell * 0.088);
          const forward = cell * 0.13;
          const side = cell * 0.16;
          for (const sign of [-1, 1]) {
            const ex = cx + direction.x * forward + perpendicular.x * side * sign;
            const ey = cy + direction.y * forward + perpendicular.y * side * sign;
            g.fillStyle = "#0a1512";
            g.beginPath();
            g.arc(ex, ey, eyeRadius, 0, Math.PI * 2);
            g.fill();
            g.fillStyle = "rgba(255,255,255,.9)";
            g.beginPath();
            g.arc(ex - eyeRadius * 0.28, ey - eyeRadius * 0.28, Math.max(0.7, eyeRadius * 0.33), 0, Math.PI * 2);
            g.fill();
          }
        }
      }

      function frame(now) {
        const elapsed = Math.min(80, Math.max(0, now - lastClock));
        lastClock = now;
        updateSparks(elapsed);

        if (state === "running") {
          if (!lastTime) lastTime = now;
          accumulator += elapsed;
          while (accumulator >= stepMs && state === "running") {
            accumulator -= stepMs;
            step();
          }
        }
        draw(now);
        rafId = window.requestAnimationFrame(frame);
      }

      function primaryAction() {
        if (state === "idle" || state === "over") {
          startFresh();
        } else if (state === "paused") {
          resumeRun();
        }
      }

      overBtn.addEventListener("click", primaryAction, { signal });
      pauseBtn.addEventListener("click", togglePause, { signal });

      root.querySelectorAll(".dpad-btn").forEach((button) => {
        button.addEventListener("click", () => {
          const map = {
            up: { x: 0, y: -1 },
            down: { x: 0, y: 1 },
            left: { x: -1, y: 0 },
            right: { x: 1, y: 0 },
          };
          if (state === "paused") resumeRun();
          turn(map[button.dataset.dir]);
        }, { signal });
      });

      window.addEventListener("keydown", (event) => {
        const next = DIRS[event.code];
        if (next) {
          event.preventDefault();
          if (state === "idle") beginRun();
          if (state === "running") turn(next);
          return;
        }
        if (event.code === "KeyP") {
          event.preventDefault();
          if (!event.repeat) togglePause();
          return;
        }
        if (event.code === "Space") {
          event.preventDefault();
          if (event.repeat) return;
          if (state === "running" || state === "paused") togglePause();
          else primaryAction();
        }
      }, { signal });

      const pauseIfActive = () => {
        if (state === "running") pauseRun();
      };
      window.addEventListener("blur", pauseIfActive, { signal });
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) pauseIfActive();
      }, { signal });

      boardWrap.addEventListener("pointerdown", (event) => {
        if (event.pointerType === "mouse") return;
        swipeStart = { x: event.clientX, y: event.clientY };
      }, { signal });
      boardWrap.addEventListener("pointerup", (event) => {
        if (!swipeStart) return;
        const dx = event.clientX - swipeStart.x;
        const dy = event.clientY - swipeStart.y;
        swipeStart = null;
        if (Math.hypot(dx, dy) < 22) return;
        const next = Math.abs(dx) > Math.abs(dy)
          ? { x: Math.sign(dx), y: 0 }
          : { x: 0, y: Math.sign(dy) };
        if (state === "paused") resumeRun();
        turn(next);
      }, { signal });
      boardWrap.addEventListener("pointercancel", () => { swipeStart = null; }, { signal });

      resetState();
      ctx.setHint(HINTS.idle);
      state = "idle";
      setPauseButton(false, "Пауза");
      lastClock = performance.now();
      rafId = window.requestAnimationFrame(frame);

      return () => {
        cancelAnimationFrame(rafId);
        window.clearTimeout(flashTimeout);
        controller.abort();
      };
    },
  };
})();

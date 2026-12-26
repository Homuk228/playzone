/* PlayZone — «Арканоид» */
(function () {
  "use strict";

  const PZ = window.PlayZone;
  const GAMES = window.PlayZoneGames;

  const W = 800;
  const H = 560;
  const BALL_R = 8;
  const BRICK_ROWS = 5;
  const BRICK_COLS = 9;
  const BRICK_TOP = 42;
  const BRICK_H = 20;
  const BRICK_GAP_X = 8;
  const BRICK_GAP_Y = 8;
  const BRICK_SIDE = 44;
  const BRICK_W = (W - BRICK_SIDE * 2 - BRICK_GAP_X * (BRICK_COLS - 1)) / BRICK_COLS;
  const BRICK_COLORS = ["#ff6b9f", "#ff9c57", "#ffd166", "#c8ff45", "#61d6ff"];
  const PADDLE_Y = H - 34;
  const PADDLE_W = 112;
  const PADDLE_H = 14;
  const PADDLE_SPEED = 620;
  const BASE_SPEED = 370;
  const MAX_SPEED = 540;
  const START_LIVES = 3;
  const PLAY_HINT = "Двигай платформу мышью или стрелками · пробел запускает мяч";

  function roundRect(g, x, y, width, height, radius) {
    const r = Math.max(0, Math.min(radius, width / 2, height / 2));
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + width, y, x + width, y + height, r);
    g.arcTo(x + width, y + height, x, y + height, r);
    g.arcTo(x, y + height, x, y, r);
    g.arcTo(x, y, x + width, y, r);
    g.closePath();
  }

  function randomBetween(min, max) {
    return min + Math.random() * (max - min);
  }

  GAMES.breakout = {
    mount(root, ctx) {
      root.innerHTML = `
        <div class="breakout-layout">
          <div class="breakout-hud">
            <div class="game-metric game-metric--accent"><span>Счёт</span><strong id="breakScore">0</strong></div>
            <div class="game-metric"><span>Блоки</span><strong id="breakBricks">45</strong></div>
            <div class="game-metric breakout-lives"><span>Жизни</span><strong id="breakLives">♥♥♥</strong></div>
            <button class="game-chip" id="breakPause" type="button" disabled>${PZ.icon("pause")}<span>Пауза</span></button>
          </div>
          <div class="breakout-wrap">
            <canvas id="breakoutCanvas" tabindex="0" aria-label="Игровое поле «Арканоид»"></canvas>
            <div class="game-overlay is-visible" id="breakoutOverlay">
              <span class="overlay-icon" id="breakoutOverIcon">🧱</span>
              <p class="overlay-kicker" id="breakoutOverKicker">Готов к игре?</p>
              <h3 class="overlay-title" id="breakoutOverTitle">Разбей все блоки</h3>
              <p class="overlay-text" id="breakoutOverText">Управляй платформой мышью или стрелками. Не дай мячу упасть — у тебя три жизни.</p>
              <div class="overlay-actions">
                <button class="btn btn-primary" id="breakoutOverBtn" type="button">Запустить мяч</button>
              </div>
            </div>
          </div>
        </div>`;

      const $id = (id) => root.querySelector(`#${id}`);
      const canvas = $id("breakoutCanvas");
      const g = canvas.getContext("2d");
      const overlay = $id("breakoutOverlay");
      const overBtn = $id("breakoutOverBtn");
      const overIcon = $id("breakoutOverIcon");
      const overKicker = $id("breakoutOverKicker");
      const overTitle = $id("breakoutOverTitle");
      const overText = $id("breakoutOverText");
      const scoreEl = $id("breakScore");
      const bricksEl = $id("breakBricks");
      const livesEl = $id("breakLives");
      const pauseBtn = $id("breakPause");
      const controller = new AbortController();
      ctx.signal.addEventListener("abort", () => controller.abort(), { once: true });
      const { signal } = controller;

      let bricks = [];
      let bricksLeft = 0;
      let particles = [];
      let trail = [];
      let score = 0;
      let lives = START_LIVES;
      let state = "idle";
      let attached = true;
      let speed = BASE_SPEED;
      let paddleX = (W - PADDLE_W) / 2;
      let ball = { x: W / 2, y: PADDLE_Y - BALL_R - 1, vx: 0, vy: -BASE_SPEED };
      let keys = new Set();
      let rafId = 0;
      let lastFrame = performance.now();

      function setPauseButton(enabled, label) {
        pauseBtn.disabled = !enabled;
        pauseBtn.innerHTML = `${PZ.icon(label === "Продолжить" ? "play" : "pause")}<span>${label}</span>`;
      }

      function updateHud() {
        scoreEl.textContent = score.toLocaleString("ru-RU");
        bricksEl.textContent = String(bricksLeft);
        livesEl.textContent = `${"♥".repeat(Math.max(0, lives))}${"♡".repeat(Math.max(0, START_LIVES - lives))}`;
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

      function makeBricks() {
        bricks = [];
        for (let row = 0; row < BRICK_ROWS; row += 1) {
          for (let col = 0; col < BRICK_COLS; col += 1) {
            bricks.push({
              x: BRICK_SIDE + col * (BRICK_W + BRICK_GAP_X),
              y: BRICK_TOP + row * (BRICK_H + BRICK_GAP_Y),
              w: BRICK_W,
              h: BRICK_H,
              row,
              color: BRICK_COLORS[row],
              points: (BRICK_ROWS - row) * 10,
              alive: true,
            });
          }
        }
        bricksLeft = bricks.length;
      }

      function attachBall() {
        attached = true;
        speed = Math.max(BASE_SPEED, speed);
        ball.x = paddleX + PADDLE_W / 2;
        ball.y = PADDLE_Y - BALL_R - 1;
        ball.vx = 0;
        ball.vy = -speed;
        trail = [];
      }

      function resetGame() {
        window.clearTimeout(0);
        makeBricks();
        particles = [];
        trail = [];
        score = 0;
        lives = START_LIVES;
        speed = BASE_SPEED;
        paddleX = (W - PADDLE_W) / 2;
        keys = new Set();
        state = "idle";
        attachBall();
        updateHud();
        setPauseButton(false, "Пауза");
        ctx.setHint("Нажми «Запустить мяч», чтобы начать игру");
        showOverlay({
          icon: "🧱",
          kicker: "Готов к игре?",
          title: "Разбей все блоки",
          text: "Управляй платформой мышью или стрелками. Не дай мячу упасть — у тебя три жизни.",
          button: "Запустить мяч",
        });
      }

      function launchBall() {
        if (state !== "playing" || !attached) return;
        attached = false;
        const angle = randomBetween(-0.48, 0.48);
        ball.vx = speed * Math.sin(angle);
        ball.vy = -speed * Math.cos(angle);
        ball.x = paddleX + PADDLE_W / 2;
        ball.y = PADDLE_Y - BALL_R - 1;
        trail = [];
        ctx.setHint(PLAY_HINT);
      }

      function startPlaying() {
        state = "playing";
        hideOverlay();
        setPauseButton(true, "Пауза");
        lastFrame = performance.now();
        launchBall();
      }

      function pauseGame() {
        if (state !== "playing") return;
        state = "paused";
        keys.clear();
        setPauseButton(true, "Продолжить");
        ctx.setHint("Пауза · нажми P, пробел или «Продолжить»");
        showOverlay({
          icon: "⏸️",
          kicker: "Перерыв",
          title: "Пауза",
          text: "Мяч и платформа ждут твоего возвращения.",
          button: "Продолжить",
        });
      }

      function resumeGame() {
        if (state !== "paused") return;
        state = "playing";
        hideOverlay();
        setPauseButton(true, "Пауза");
        lastFrame = performance.now();
        ctx.setHint(attached ? "Пробел или клик — запустить мяч" : PLAY_HINT);
      }

      function togglePause() {
        if (state === "playing") pauseGame();
        else if (state === "paused") resumeGame();
      }

      function primaryAction() {
        if (state === "paused") {
          resumeGame();
          return;
        }
        if (state === "idle" || state === "over" || state === "won") {
          resetGame();
          startPlaying();
        }
      }

      function spawnBrickParticles(brick) {
        for (let i = 0; i < 9; i += 1) {
          particles.push({
            x: brick.x + randomBetween(6, brick.w - 6),
            y: brick.y + randomBetween(3, brick.h - 3),
            vx: randomBetween(-150, 150),
            vy: randomBetween(-210, 60),
            size: randomBetween(2, 4.8),
            color: brick.color,
            life: randomBetween(0.35, 0.72),
            maxLife: 0.72,
          });
        }
        if (particles.length > 140) particles.splice(0, particles.length - 140);
      }

      function updateParticles(dt) {
        for (const particle of particles) {
          particle.x += particle.vx * dt;
          particle.y += particle.vy * dt;
          particle.vy += 420 * dt;
          particle.life -= dt;
        }
        particles = particles.filter((particle) => particle.life > 0);
      }

      function normalizeVelocity() {
        const magnitude = Math.hypot(ball.vx, ball.vy) || 1;
        ball.vx = (ball.vx / magnitude) * speed;
        ball.vy = (ball.vy / magnitude) * speed;
      }

      function winGame() {
        state = "won";
        attached = false;
        setPauseButton(false, "Пауза");
        let recordText = "";
        const result = ctx.submitRecord(score);
        if (result.isNew) recordText = " · <strong>Новый рекорд!</strong>";
        ctx.setHint("Победа! Нажми «Сыграть ещё», чтобы побить свой рекорд");
        showOverlay({
          icon: "🏆",
          kicker: "Победа!",
          title: "Все блоки разбиты!",
          text: `Ты очистил поле и набрал <strong>${score.toLocaleString("ru-RU")}</strong> очков${recordText}`,
          button: "Сыграть ещё",
        });
        ctx.toast(`Арканоид пройден! Счёт: ${score.toLocaleString("ru-RU")}`);
      }

      function loseLife() {
        lives -= 1;
        updateHud();
        if (lives <= 0) {
          state = "over";
          attached = false;
          setPauseButton(false, "Пауза");
          const result = ctx.submitRecord(score);
          ctx.setHint("Игра окончена · нажми «Попробовать снова» или пробел");
          showOverlay({
            icon: "💔",
            kicker: "Игра окончена",
            title: "Мяч упущен",
            text: `Твой счёт: <strong>${score.toLocaleString("ru-RU")}</strong>${result.isNew ? " · Новый рекорд!" : ". Попробуй ещё раз — получится!"}`,
            button: "Попробовать снова",
          });
          return;
        }
        attachBall();
        ctx.setHint("Мяч потерян! Пробел или клик — запустить снова");
      }

      function collideWithBricks() {
        for (const brick of bricks) {
          if (!brick.alive) continue;
          const nearestX = Math.max(brick.x, Math.min(ball.x, brick.x + brick.w));
          const nearestY = Math.max(brick.y, Math.min(ball.y, brick.y + brick.h));
          const dx = ball.x - nearestX;
          const dy = ball.y - nearestY;
          if (dx * dx + dy * dy > BALL_R * BALL_R) continue;

          const overlapLeft = ball.x + BALL_R - brick.x;
          const overlapRight = brick.x + brick.w - (ball.x - BALL_R);
          const overlapTop = ball.y + BALL_R - brick.y;
          const overlapBottom = brick.y + brick.h - (ball.y - BALL_R);
          const minOverlap = Math.min(overlapLeft, overlapRight, overlapTop, overlapBottom);

          if (minOverlap === overlapLeft) {
            ball.x -= overlapLeft;
            ball.vx = -Math.abs(ball.vx);
          } else if (minOverlap === overlapRight) {
            ball.x += overlapRight;
            ball.vx = Math.abs(ball.vx);
          } else if (minOverlap === overlapTop) {
            ball.y -= overlapTop;
            ball.vy = -Math.abs(ball.vy);
          } else {
            ball.y += overlapBottom;
            ball.vy = Math.abs(ball.vy);
          }

          brick.alive = false;
          bricksLeft -= 1;
          score += brick.points;
          speed = Math.min(MAX_SPEED, speed + 3.5);
          normalizeVelocity();
          spawnBrickParticles(brick);
          updateHud();
          ctx.submitRecord(score);

          if (bricksLeft === 0) {
            winGame();
          }
          return;
        }
      }

      function stepBall(h) {
        ball.x += ball.vx * h;
        ball.y += ball.vy * h;

        if (ball.x - BALL_R < 0) {
          ball.x = BALL_R;
          ball.vx = Math.abs(ball.vx);
        } else if (ball.x + BALL_R > W) {
          ball.x = W - BALL_R;
          ball.vx = -Math.abs(ball.vx);
        }
        if (ball.y - BALL_R < 0) {
          ball.y = BALL_R;
          ball.vy = Math.abs(ball.vy);
        }

        // Платформа.
        if (
          ball.vy > 0 &&
          ball.y + BALL_R >= PADDLE_Y &&
          ball.y - BALL_R <= PADDLE_Y + PADDLE_H &&
          ball.x + BALL_R >= paddleX &&
          ball.x - BALL_R <= paddleX + PADDLE_W
        ) {
          ball.y = PADDLE_Y - BALL_R - 0.1;
          const relative = PZ.clamp((ball.x - (paddleX + PADDLE_W / 2)) / (PADDLE_W / 2), -1, 1);
          const angle = relative * 1.02;
          speed = Math.min(MAX_SPEED, speed + 1.8);
          ball.vx = speed * Math.sin(angle);
          ball.vy = -speed * Math.cos(angle);
          if (Math.abs(ball.vx) < 34) ball.vx = (ball.vx >= 0 ? 1 : -1) * 34;
          normalizeVelocity();
        }

        collideWithBricks();
        if (state !== "playing") return;

        if (ball.y - BALL_R > H) {
          loseLife();
          return;
        }

        trail.unshift({ x: ball.x, y: ball.y });
        if (trail.length > 13) trail.length = 13;
      }

      function update(dt) {
        let paddleDirection = 0;
        if (keys.has("left")) paddleDirection -= 1;
        if (keys.has("right")) paddleDirection += 1;
        if (paddleDirection !== 0) {
          paddleX = PZ.clamp(paddleX + paddleDirection * PADDLE_SPEED * dt, 0, W - PADDLE_W);
        }

        if (attached) {
          ball.x = paddleX + PADDLE_W / 2;
          ball.y = PADDLE_Y - BALL_R - 1;
        }

        if (!attached) {
          const steps = Math.max(1, Math.ceil(dt / 0.0075));
          const h = dt / steps;
          for (let i = 0; i < steps && state === "playing"; i += 1) stepBall(h);
        }
        if (state === "playing") updateParticles(dt);
      }

      function draw(now) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const backingW = Math.round(W * dpr);
        const backingH = Math.round(H * dpr);
        if (canvas.width !== backingW || canvas.height !== backingH) {
          canvas.width = backingW;
          canvas.height = backingH;
        }
        g.setTransform(dpr, 0, 0, dpr, 0, 0);

        const bg = g.createLinearGradient(0, 0, W, H);
        bg.addColorStop(0, "#0f1830");
        bg.addColorStop(0.55, "#0b1224");
        bg.addColorStop(1, "#100d1d");
        g.fillStyle = bg;
        g.fillRect(0, 0, W, H);

        const glowTop = g.createRadialGradient(690, 20, 0, 690, 20, 370);
        glowTop.addColorStop(0, "rgba(255,125,112,.16)");
        glowTop.addColorStop(1, "rgba(255,125,112,0)");
        g.fillStyle = glowTop;
        g.fillRect(0, 0, W, H);

        const glowBottom = g.createRadialGradient(60, 540, 0, 60, 540, 330);
        glowBottom.addColorStop(0, "rgba(113,95,255,.16)");
        glowBottom.addColorStop(1, "rgba(113,95,255,0)");
        g.fillStyle = glowBottom;
        g.fillRect(0, 0, W, H);

        g.strokeStyle = "rgba(255,255,255,.026)";
        g.lineWidth = 1;
        g.beginPath();
        for (let x = 40; x < W; x += 40) {
          g.moveTo(x + 0.5, 0);
          g.lineTo(x + 0.5, H);
        }
        for (let y = 20; y < H; y += 40) {
          g.moveTo(0, y + 0.5);
          g.lineTo(W, y + 0.5);
        }
        g.stroke();

        // Блоки.
        for (const brick of bricks) {
          if (!brick.alive) continue;
          g.save();
          g.shadowColor = brick.color;
          g.shadowBlur = 10;
          roundRect(g, brick.x, brick.y, brick.w, brick.h, 5);
          g.fillStyle = brick.color;
          g.fill();
          g.restore();

          roundRect(g, brick.x + 4, brick.y + 3, brick.w - 8, 3, 1.5);
          g.fillStyle = "rgba(255,255,255,.28)";
          g.fill();
          roundRect(g, brick.x + 4, brick.y + brick.h - 5, brick.w - 8, 2, 1);
          g.fillStyle = "rgba(0,0,0,.16)";
          g.fill();
        }

        // Частицы.
        for (const particle of particles) {
          const alpha = Math.max(0, particle.life / particle.maxLife);
          g.globalAlpha = alpha;
          g.fillStyle = particle.color;
          g.beginPath();
          g.arc(particle.x, particle.y, particle.size * (0.45 + alpha * 0.55), 0, Math.PI * 2);
          g.fill();
        }
        g.globalAlpha = 1;

        // След мяча.
        if (!attached) {
          for (let i = trail.length - 1; i >= 0; i -= 1) {
            const point = trail[i];
            const strength = 1 - i / trail.length;
            g.fillStyle = `rgba(219, 255, 132, ${0.035 + strength * 0.11})`;
            g.beginPath();
            g.arc(point.x, point.y, BALL_R * (0.35 + strength * 0.62), 0, Math.PI * 2);
            g.fill();
          }
        }

        // Платформа.
        g.save();
        g.shadowColor = "rgba(104, 216, 255, .58)";
        g.shadowBlur = 20;
        const paddleGradient = g.createLinearGradient(paddleX, PADDLE_Y, paddleX + PADDLE_W, PADDLE_Y);
        paddleGradient.addColorStop(0, "#7d92b9");
        paddleGradient.addColorStop(0.5, "#eef9ff");
        paddleGradient.addColorStop(1, "#7d92b9");
        roundRect(g, paddleX, PADDLE_Y, PADDLE_W, PADDLE_H, 7);
        g.fillStyle = paddleGradient;
        g.fill();
        g.restore();
        roundRect(g, paddleX + 13, PADDLE_Y + 3, PADDLE_W - 26, 3, 1.5);
        g.fillStyle = "rgba(255,255,255,.55)";
        g.fill();

        // Мяч.
        g.save();
        g.shadowColor = "rgba(214, 255, 111, .95)";
        g.shadowBlur = 25;
        const ballGradient = g.createRadialGradient(ball.x - 2.5, ball.y - 3, 0.5, ball.x, ball.y, BALL_R + 2);
        ballGradient.addColorStop(0, "#ffffff");
        ballGradient.addColorStop(0.45, "#e2ff8e");
        ballGradient.addColorStop(1, "#b8ee3f");
        g.fillStyle = ballGradient;
        g.beginPath();
        g.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2);
        g.fill();
        g.restore();

        // Подсказка после потери жизни.
        if (state === "playing" && attached) {
          const pulse = 0.65 + 0.25 * Math.sin(now / 260);
          g.fillStyle = `rgba(230, 238, 255, ${pulse})`;
          g.font = '600 17px "Segoe UI", Arial, sans-serif';
          g.textAlign = "center";
          g.fillText("Пробел или клик — запустить мяч", W / 2, PADDLE_Y - 46);
        }

        // Тонкая рамка игрового поля.
        g.strokeStyle = "rgba(255,255,255,.075)";
        g.lineWidth = 2;
        roundRect(g, 1, 1, W - 2, H - 2, 20);
        g.stroke();
      }

      function frame(now) {
        const dt = Math.min(0.034, Math.max(0, (now - lastFrame) / 1000));
        lastFrame = now;
        if (state === "playing") update(dt);
        draw(now);
        rafId = window.requestAnimationFrame(frame);
      }

      function movePaddleToPointer(event) {
        if (state !== "playing") return;
        const rect = canvas.getBoundingClientRect();
        if (!rect.width) return;
        const x = ((event.clientX - rect.left) / rect.width) * W;
        paddleX = PZ.clamp(x - PADDLE_W / 2, 0, W - PADDLE_W);
      }

      overBtn.addEventListener("click", primaryAction, { signal });
      pauseBtn.addEventListener("click", togglePause, { signal });

      window.addEventListener("keydown", (event) => {
        if (event.code === "ArrowLeft" || event.code === "KeyA") {
          event.preventDefault();
          keys.add("left");
          return;
        }
        if (event.code === "ArrowRight" || event.code === "KeyD") {
          event.preventDefault();
          keys.add("right");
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
          if (state === "playing" && attached) launchBall();
          else if (state === "paused") resumeGame();
          else if (state === "idle" || state === "over" || state === "won") primaryAction();
        }
      }, { signal });

      window.addEventListener("keyup", (event) => {
        if (event.code === "ArrowLeft" || event.code === "KeyA") keys.delete("left");
        if (event.code === "ArrowRight" || event.code === "KeyD") keys.delete("right");
      }, { signal });

      canvas.addEventListener("pointermove", movePaddleToPointer, { signal });
      canvas.addEventListener("pointerdown", (event) => {
        if (event.button !== undefined && event.button !== 0) return;
        movePaddleToPointer(event);
        try { canvas.setPointerCapture(event.pointerId); } catch (_error) { /* необязательно */ }
        if (state === "playing" && attached) launchBall();
      }, { signal });

      window.addEventListener("blur", () => {
        keys.clear();
        if (state === "playing") pauseGame();
      }, { signal });
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
          keys.clear();
          if (state === "playing") pauseGame();
        }
      }, { signal });

      resetGame();
      lastFrame = performance.now();
      rafId = window.requestAnimationFrame(frame);

      return () => {
        cancelAnimationFrame(rafId);
        controller.abort();
      };
    },
  };
})();

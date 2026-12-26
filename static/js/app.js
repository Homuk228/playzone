/* PlayZone — интерфейс портала: каталог, избранное, рекорды и запуск игр. */
(function () {
  "use strict";

  const PZ = window.PlayZone;
  const { icon, escapeHtml, storage, plural } = PZ;

  const KEYS = {
    records: "playzone:records:v1",
    favorites: "playzone:favorites:v1",
    recent: "playzone:recent:v1",
  };

  const numberFormat = new Intl.NumberFormat("ru-RU");
  const intText = (value) => (value == null ? "—" : numberFormat.format(value));
  const secondsText = (value) => (value == null ? "—" : `${value} с`);
  const movesText = (value) =>
    value == null ? "—" : `${value} ${plural(value, ["ход", "хода", "ходов"])}`;

  const GAMES = [
    {
      id: "sans",
      title: "Бой с Сансом",
      category: "Экшен",
      categoryKey: "action",
      description: "Bad Time Simulator: легендарная битва с Сансом. Уворачивайся от атак, не теряй решимость и держись до конца.",
      keys: "Стрелки / Z / X",
      icon: "💀",
      accent: "#ff567d",
      recordLabel: "Рекорд",
      recordMode: "max",
      emptyRecord: 0,
      formatRecord: intText,
      hideRecord: true,
      hint: "Стрелки — движение · Z — подтвердить · X — назад · кликни по полю, чтобы управлять",
      controls: ["← ↑ ↓ →", "Z — подтвердить", "X — назад"],
      search: "санс sans bad time simulator undertale босс бой экшен мегалования решимость",
      popular: true,
      featured: true,
      isNew: true,
    },
    {
      id: "upgrader",
      title: "UPGRADER: Прокачай свой инвентарь!",
      category: "Симулятор",
      categoryKey: "simulator",
      description: "Симулятор апгрейда скинов CS2: выбирай предмет, назначай цель подороже и крути рулетку. Три режима, контракты, более 1000 скинов и ежедневные награды.",
      keys: "Яндекс Игры · новая вкладка",
      icon: "UP",
      wordIcon: true,
      accent: "#7edcff",
      hideRecord: true,
      hint: "Игра открывается на официальной странице Яндекс Игр в новой вкладке.",
      controls: ["Яндекс Игры", "Новая вкладка"],
      search: "upgrader апгрейдер прокачай свой инвентарь скины cs2 кейсы рулетка апгрейд симулятор яндекс игры k0reshov upgrade inventory",
      externalUrl: "https://yandex.ru/games/app/upgrader-prokachai-svoi-inventar-512326",
      externalLabel: "Яндекс Игры",
      popular: true,
      featured: true,
      isNew: true,
    },
    {
      id: "snake",
      title: "Змейка: Неон",
      category: "Аркада",
      categoryKey: "arcade",
      description: "Собирай энергию, расти в длине и не врезайся в стены.",
      keys: "Стрелки / WASD",
      icon: "🐍",
      accent: "#c8ff45",
      recordLabel: "Рекорд",
      recordMode: "max",
      emptyRecord: 0,
      formatRecord: intText,
      hint: "Стрелки или WASD — движение · P или пробел — пауза",
      controls: ["← ↑ → ↓", "W A S D", "P — пауза"],
      search: "змейка неон snake аркада реакция энергия яблоко",
      popular: true,
    },
    {
      id: "2048",
      title: "2048: Линия",
      category: "Логика",
      categoryKey: "logic",
      description: "Полное поле 5×8 с разными числами: веди светящуюся полоску по одинаковым соседним числам. После слияния — короткий кулдаун, сверху падают новые числа и снова заполняют поле.",
      keys: "Свайп / мышь",
      icon: "2048",
      wordIcon: true,
      accent: "#ffb24d",
      recordLabel: "Рекорд",
      recordMode: "max",
      emptyRecord: 0,
      formatRecord: intText,
      hint: "Веди полоску по одинаковым числам · после слияния ждём, пока сверху упадут новые",
      controls: ["Свайп / мышь", "5 × 8", "Кулдаун после слияния"],
      search: "2048 block blast merge number blocks линия полоска соедини одинаковые числа ряды логика головоломка",
      popular: true,
    },
    {
      id: "minesweeper",
      title: "Сапёр",
      category: "Логика",
      categoryKey: "logic",
      description: "Вычисли, где спрятаны мины, и открой все безопасные клетки.",
      keys: "Клик / флажок",
      icon: "💣",
      accent: "#64d8ff",
      recordLabel: "Лучшее время",
      recordMode: "min",
      emptyRecord: null,
      formatRecord: secondsText,
      hint: "Открой все безопасные клетки · первая клетка всегда безопасна",
      controls: ["ЛКМ — открыть", "ПКМ — флажок", "Режим флажка"],
      search: "сапер сапёр мины поле головоломка логика minesweeper флажки",
      popular: true,
    },
    {
      id: "memory",
      title: "Мемори",
      category: "Память",
      categoryKey: "memory",
      description: "Переворачивай карточки, находи пары и запоминай их места.",
      keys: "Клик / касание",
      icon: "🃏",
      accent: "#ff7ab8",
      recordLabel: "Меньше ходов",
      recordMode: "min",
      emptyRecord: null,
      formatRecord: movesText,
      hint: "Найди все восемь пар за минимальное число ходов",
      controls: ["Клик / касание"],
      search: "мемори память карточки пары эмодзи внимание memory",
      popular: false,
    },
    {
      id: "tictactoe",
      title: "Крестики-нолики",
      category: "Логика",
      categoryKey: "logic",
      description: "Сразись с умным компьютером или сыграй с другом на одном экране.",
      keys: "Клик по клетке",
      icon: "XO",
      wordIcon: true,
      accent: "#a898ff",
      recordLabel: "Лучшая серия",
      recordMode: "max",
      emptyRecord: 0,
      formatRecord: intText,
      hint: "Собери три своих знака в ряд раньше соперника",
      controls: ["Клик по клетке"],
      search: "крестики нолики xo tic tac toe логика компьютер друг",
      popular: false,
    },
    {
      id: "breakout",
      title: "Арканоид",
      category: "Аркада",
      categoryKey: "arcade",
      description: "Разбивай блоки, отбивай мяч платформой и не теряй жизни.",
      keys: "Мышь / ← →",
      icon: "🧱",
      accent: "#ff8d68",
      recordLabel: "Рекорд",
      recordMode: "max",
      emptyRecord: 0,
      formatRecord: intText,
      hint: "Двигай платформу мышью или стрелками · пробел запускает мяч",
      controls: ["Мышь", "← →", "Пробел — запуск"],
      search: "арканоид breakout блоки мяч платформа аркада bricks",
      popular: false,
    },
  ];

  const GAMES_BY_ID = Object.fromEntries(GAMES.map((game) => [game.id, game]));
  const POPULAR_IDS = GAMES.filter((game) => game.popular).map((game) => game.id);

  function loadRecords() {
    const saved = storage.load(KEYS.records, {});
    const clean = {};
    if (!saved || typeof saved !== "object") return clean;
    for (const game of GAMES) {
      const value = saved[game.id];
      if (typeof value === "number" && Number.isFinite(value) && value >= 0) {
        clean[game.id] = value;
      }
    }
    return clean;
  }

  function loadFavorites() {
    const saved = storage.load(KEYS.favorites, []);
    if (!Array.isArray(saved)) return new Set();
    return new Set(saved.filter((id) => Boolean(GAMES_BY_ID[id])));
  }

  function loadRecent() {
    const saved = storage.load(KEYS.recent, []);
    if (!Array.isArray(saved)) return [];
    return [...new Set(saved.filter((id) => Boolean(GAMES_BY_ID[id])))].slice(0, 8);
  }

  const state = {
    view: "home",
    category: "all",
    query: "",
    records: loadRecords(),
    favorites: loadFavorites(),
    recent: loadRecent(),
    activeGameId: null,
    cleanup: null,
    returnFocus: null,
    lastRandom: null,
  };

  /* ---------- Иллюстрации для карточек ---------- */

  const ART = {
    upgrader: `
      <svg viewBox="0 0 380 190" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="ugCard" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="#2a385c"/>
            <stop offset="1" stop-color="#11182e"/>
          </linearGradient>
          <radialGradient id="ugWheel" cx=".5" cy=".42" r=".64">
            <stop offset="0" stop-color="#1e3253"/>
            <stop offset=".62" stop-color="#121b34"/>
            <stop offset="1" stop-color="#0b1225"/>
          </radialGradient>
        </defs>
        <g opacity=".38" stroke="#86a9e8" stroke-width="1">
          <path d="M0 35h380M0 154h380" opacity=".16"/>
          <path d="M196 0v190" stroke-dasharray="3 8" opacity=".25"/>
        </g>
        <g transform="translate(23 60) rotate(-8 55 52)">
          <rect width="121" height="104" rx="17" fill="url(#ugCard)" stroke="#8ee5ff" stroke-opacity=".48"/>
          <rect x="9" y="9" width="103" height="51" rx="10" fill="#0a1121"/>
          <path d="M20 44l47-19 31 5-2 7-24 5-8 14-16-2 7-13-24 9-5 10-12-4z" fill="#7edcff" fill-opacity=".86"/>
          <rect x="13" y="71" width="54" height="7" rx="3.5" fill="#dceaff"/>
          <rect x="13" y="84" width="31" height="5" rx="2.5" fill="#7c8fb6"/>
          <text x="69" y="94" fill="#7edcff" font-family="Arial,sans-serif" font-size="11" font-weight="700">2 400 ₽</text>
        </g>
        <g transform="translate(64 37) rotate(5 55 51)" opacity=".98">
          <rect width="113" height="98" rx="16" fill="url(#ugCard)" stroke="#ffc07a" stroke-opacity=".57"/>
          <rect x="9" y="9" width="95" height="47" rx="10" fill="#0a1121"/>
          <path d="M21 43l27-22 13 4 8-5 20 7-4 8-18 2-17 13-13-1 5-10-12 5-8 8-10-3z" fill="#ffc07a" fill-opacity=".9"/>
          <rect x="13" y="66" width="51" height="7" rx="3.5" fill="#ffeedb"/>
          <text x="13" y="88" fill="#ffc07a" font-family="Arial,sans-serif" font-size="11" font-weight="700">12 800 ₽</text>
        </g>
        <g transform="translate(180 63)">
          <rect x="0" y="5" width="50" height="41" rx="13" fill="#0c1428" fill-opacity=".8" stroke="#7edcff" stroke-opacity=".3"/>
          <text x="10" y="23" fill="#91ecff" font-family="Arial,sans-serif" font-size="7.5" font-weight="800">UPGRADE</text>
          <text x="15" y="38" fill="#7f92b9" font-family="Arial,sans-serif" font-size="7" font-weight="700">100%</text>
          <path d="M25 56v25m0-25-8 8m8-8 8 8m-8 17-8-8m8 8 8-8" stroke="#7edcff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
        </g>
        <g transform="translate(300 99)">
          <circle r="69" fill="#0a1124" stroke="#7edcff" stroke-opacity=".2"/>
          <circle r="57" fill="url(#ugWheel)" stroke="#7edcff" stroke-opacity=".58" stroke-width="2"/>
          <g stroke="#d4f5ff" stroke-opacity=".35" stroke-width="1.5">
            <path d="M0-55v33M27-48 12-18M48-27 18-12M55 0H22M48 27 18 12M27 48 12 18M0 55V22M-27 48-12 18M-48 27-18 12M-55 0h-33M-48-27-18-12M-27-48-12-18"/>
          </g>
          <circle r="27" fill="#0a1328" stroke="#7edcff" stroke-opacity=".55" stroke-width="2"/>
          <path d="M-6-10 11 0-6 10z" fill="#7edcff"/>
          <path d="M0-74l6 10h-12z" fill="#ffc07a"/>
          <circle r="3" fill="#ffc07a"/>
        </g>
        <circle cx="350" cy="25" r="2.5" fill="#7edcff" opacity=".65"/>
        <circle cx="211" cy="167" r="2.5" fill="#ffc07a" opacity=".7"/>
      </svg>`,
    sans: `
      <span class="art-sans-word" aria-hidden="true">MEGALOVANIA</span>
      <span class="art-sans-slash art-sans-slash--one"></span>
      <span class="art-sans-slash art-sans-slash--two"></span>
      <img class="art-sans-face" src="static/sans/icon-256.png" alt="" draggable="false">
      <svg class="art-sans-heart" viewBox="0 0 7 6" aria-hidden="true">
        <g fill="#ff2e5b">
          <path d="M1 0h2v1H1zM4 0h2v1H4z"/>
          <path d="M0 1h7v2H0zM1 3h5v1H1zM2 4h3v1H2zM3 5h1v1H3z"/>
        </g>
      </svg>
      <span class="art-sans-caption" aria-hidden="true">BAD TIME SIMULATOR</span>`,
    snake: `
      <svg viewBox="0 0 380 190" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="artSnakeGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stop-color="#39d98a"/>
            <stop offset="1" stop-color="#cbff4a"/>
          </linearGradient>
        </defs>
        <path d="M18 142c46 0 43-56 100-53s55 53 103 22 59-52 105-39" stroke="#12271d" stroke-width="35" stroke-linecap="round"/>
        <path d="M18 142c46 0 43-56 100-53s55 53 103 22 59-52 105-39" stroke="url(#artSnakeGrad)" stroke-width="26" stroke-linecap="round"/>
        <path d="M18 135c46 0 43-56 100-53s55 53 103 22 59-52 105-39" stroke="#f1ffd0" stroke-opacity=".28" stroke-width="5" stroke-linecap="round"/>
        <circle cx="326" cy="72" r="18" fill="#cbff4a"/>
        <circle cx="333" cy="66" r="3.6" fill="#0b1510"/>
        <circle cx="320" cy="69" r="3.6" fill="#0b1510"/>
        <circle cx="52" cy="39" r="7" fill="#ff679f"/>
        <circle cx="52" cy="39" r="13" stroke="#ff679f" stroke-opacity=".28"/>
        <circle cx="222" cy="164" r="5" fill="#6ad8ff"/>
        <circle cx="292" cy="28" r="4" fill="#cbff4a"/>
      </svg>`,
    "2048": (() => {
      const palette = {
        2: ["#c9ffa2", "#5de083", "#073218"],
        4: ["#ffc2b1", "#ff8277", "#3c120d"],
        8: ["#ffe8a0", "#ffc34b", "#3a2600"],
        16: ["#ffc3e3", "#ed7dc5", "#3b0b30"],
      };
      const rows = [
        ["8", "2", "4", "16", "2"],
        ["2", "2", "2", "4", "8"],
        ["4", "8", "16", "2", "4"],
        ["16", "4", "8", "2", "8"],
        ["2", "8", "4", "16", "4"],
        ["4", "16", "8", "4", "2"],
        ["8", "4", "2", "8", "16"],
        ["2", "16", "4", "2", "8"],
      ];
      const defs = Object.entries(palette).map(([value, colors]) =>
        `<linearGradient id="ln-${value}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${colors[0]}"/><stop offset="1" stop-color="${colors[1]}"/></linearGradient>`
      ).join("");
      let cells = "";
      for (let r = 0; r < rows.length; r += 1) {
        for (let c = 0; c < 5; c += 1) {
          const value = rows[r][c];
          const x = 234 + c * 22;
          const y = 8 + r * 22;
          cells += `<rect x="${x}" y="${y}" width="19" height="19" rx="4.5" fill="url(#ln-${value})" stroke="rgba(255,255,255,.42)"/><rect x="${x + 3}" y="${y + 2.5}" width="8" height="1.8" rx="0.9" fill="rgba(255,255,255,.36)"/><text x="${x + 9.5}" y="${y + 11.2}" text-anchor="middle" dominant-baseline="central" font-family="Bahnschrift, Arial, sans-serif" font-size="10.5" font-weight="800" fill="${palette[value][2]}">${value}</text>`;
        }
      }
      const line = "M 243.5 39.5 L 265.5 39.5 L 287.5 39.5";
      return `
        <svg viewBox="0 0 380 190" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <defs>${defs}</defs>
          <text x="28" y="78" font-family="Bahnschrift, Arial, sans-serif" font-size="52" font-weight="800" letter-spacing="-1" fill="#f7f9ff">2048</text>
          <text x="30" y="101" font-family="Bahnschrift, Arial, sans-serif" font-size="10.5" font-weight="700" letter-spacing="2" fill="#a8b8eb">СОЕДИНИ ЧИСЛА</text>
          <path d="M 31 127 L 72 127 L 112 127 L 150 127" stroke="#8fff9c" stroke-width="10" stroke-linecap="round" opacity=".2"/>
          <path d="M 31 127 L 72 127 L 112 127 L 150 127" stroke="#fffbe6" stroke-width="4" stroke-linecap="round"/>
          <circle cx="31" cy="127" r="4" fill="#fffbe6"/><circle cx="150" cy="127" r="4" fill="#fffbe6"/>
          <rect x="30" y="144" width="58" height="24" rx="8" fill="rgba(10,17,50,.7)" stroke="rgba(148,167,255,.25)"/>
          <text x="59" y="160" text-anchor="middle" font-family="Bahnschrift, Arial, sans-serif" font-size="12" font-weight="700" fill="#ffd274">5 × 8</text>
          <rect x="226" y="2" width="123" height="186" rx="14" fill="rgba(9,17,53,.8)" stroke="rgba(148,167,255,.24)"/>
          <g>${cells}</g>
          <path d="${line}" stroke="#8fff9c" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" opacity=".76" filter="drop-shadow(0 0 4px #8fff9c)"/>
          <path d="${line}" stroke="#fffbe6" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
          <circle cx="243.5" cy="39.5" r="2.6" fill="#fffbe6"/><circle cx="287.5" cy="39.5" r="2.6" fill="#fffbe6"/>
        </svg>`;
    })(),
    minesweeper: `
      <div class="art-mines-grid">
        <span class="m-art-cell is-open is-one">1</span>
        <span class="m-art-cell"></span>
        <span class="m-art-cell"></span>
        <span class="m-art-cell is-flag">🚩</span>
        <span class="m-art-cell"></span>
        <span class="m-art-cell is-open is-one">1</span>
        <span class="m-art-cell is-open is-two">2</span>
        <span class="m-art-cell"></span>
        <span class="m-art-cell"></span>
        <span class="m-art-cell is-flag">🚩</span>
        <span class="m-art-cell is-open"></span>
        <span class="m-art-cell is-open is-one">1</span>
        <span class="m-art-cell"></span>
        <span class="m-art-cell"></span>
        <span class="m-art-cell"></span>
        <span class="m-art-cell"></span>
        <span class="m-art-cell"></span>
        <span class="m-art-cell is-open is-two">2</span>
        <span class="m-art-cell is-open is-one">1</span>
        <span class="m-art-cell is-open is-one">1</span>
        <span class="m-art-cell is-open is-one">1</span>
        <span class="m-art-cell is-open is-one">1</span>
        <span class="m-art-cell"></span>
        <span class="m-art-cell"></span>
        <span class="m-art-cell is-mine">💣</span>
      </div>`,
    memory: `
      <span class="mem-art-card mem-art-card--one">🪐</span>
      <span class="mem-art-card mem-art-card--two">⚡</span>
      <span class="mem-art-card mem-art-card--three">💎</span>
      <span class="mem-art-card mem-art-card--four">🚀</span>`,
    tictactoe: `
      <div class="art-ttt">
        <span class="t-art-cell is-x is-win">X</span>
        <span class="t-art-cell"></span>
        <span class="t-art-cell is-o">O</span>
        <span class="t-art-cell"></span>
        <span class="t-art-cell is-x is-win">X</span>
        <span class="t-art-cell"></span>
        <span class="t-art-cell is-o">O</span>
        <span class="t-art-cell"></span>
        <span class="t-art-cell is-x is-win">X</span>
      </div>`,
    breakout: (() => {
      const colors = ["#ff6b9f", "#ff9c57", "#ffd166", "#c8ff45", "#61d6ff"];
      let bricks = "";
      for (let row = 0; row < 5; row += 1) {
        for (let col = 0; col < 6; col += 1) {
          const x = 33 + col * 54;
          const y = 22 + row * 23;
          bricks += `<rect x="${x}" y="${y}" width="46" height="14" rx="4" fill="${colors[row]}" opacity="${0.95 - row * 0.06}"/>`;
          bricks += `<rect x="${x + 4}" y="${y + 2}" width="38" height="2.5" rx="1.25" fill="#ffffff" opacity=".25"/>`;
        }
      }
      return `
        <svg viewBox="0 0 380 190" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          ${bricks}
          <circle cx="260" cy="132" r="18" stroke="#d8ff76" stroke-opacity=".13" stroke-width="3"/>
          <circle cx="244" cy="127" r="12" stroke="#d8ff76" stroke-opacity=".22" stroke-width="4"/>
          <circle cx="226" cy="124" r="6" stroke="#d8ff76" stroke-opacity=".32" stroke-width="4"/>
          <circle cx="260" cy="132" r="6" fill="#dbff79"/>
          <rect x="144" y="163" width="94" height="12" rx="6" fill="#e7f4ff"/>
          <rect x="152" y="165" width="78" height="3" rx="1.5" fill="#ffffff" opacity=".75"/>
          <circle cx="88" cy="17" r="2" fill="#ff8e8e" opacity=".7"/>
          <circle cx="300" cy="169" r="2.5" fill="#7cdcff" opacity=".65"/>
        </svg>`;
    })(),
  };

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  const els = {
    homePopular: $("#homePopular"),
    catalogGrid: $("#catalogGrid"),
    favoritesGrid: $("#favoritesGrid"),
    recentGrid: $("#recentGrid"),
    catalogEmpty: $("#catalogEmpty"),
    favoritesEmpty: $("#favoritesEmpty"),
    recentEmpty: $("#recentEmpty"),
    catalogSubtitle: $("#catalogSubtitle"),
    search: $("#searchInput"),
    searchClear: $("#searchClear"),
    favCount: $("#favCount"),
    modal: $("#gameModal"),
    stage: $("#gameStage"),
    gameTitle: $("#gameTitle"),
    modalCategory: $("#modalCategory"),
    modalIcon: $("#modalIcon"),
    recordBox: $(".record-box"),
    recordLabel: $("#recordLabel"),
    recordValue: $("#recordValue"),
    gameHint: $("#gameHint"),
    gameControls: $("#gameControls"),
    sidebar: $("#sidebar"),
    sidebarOverlay: $("#sidebarOverlay"),
    menuButton: $("#menuButton"),
    toastRegion: $("#toastRegion"),
  };

  /* ---------- Рекорды ---------- */

  function rawRecord(id) {
    return Object.prototype.hasOwnProperty.call(state.records, id) ? state.records[id] : undefined;
  }

  function recordForDisplay(id) {
    const meta = GAMES_BY_ID[id];
    const value = rawRecord(id);
    return value === undefined ? meta.emptyRecord : value;
  }

  function updateRecordHud(id, pulse) {
    const meta = GAMES_BY_ID[id];
    if (!meta || meta.hideRecord || state.activeGameId !== id) return;
    els.recordLabel.textContent = meta.recordLabel;
    els.recordValue.textContent = meta.formatRecord(recordForDisplay(id));
    if (pulse) {
      els.recordBox.classList.remove("is-record");
      void els.recordBox.offsetWidth;
      els.recordBox.classList.add("is-record");
    }
  }

  function submitRecord(id, value) {
    const meta = GAMES_BY_ID[id];
    if (!meta || typeof value !== "number" || !Number.isFinite(value) || value < 0) {
      return { isNew: false, value: recordForDisplay(id) };
    }
    const previous = rawRecord(id);
    const improves =
      previous === undefined ||
      (meta.recordMode === "max" ? value > previous : value < previous);

    if (improves) {
      state.records[id] = value;
      storage.save(KEYS.records, state.records);
      updateRecordHud(id, true);
      return { isNew: true, value, previous: previous ?? null };
    }

    return { isNew: false, value: previous, previous: previous ?? null };
  }

  /* ---------- Уведомления ---------- */

  function showToast(message) {
    const node = document.createElement("div");
    node.className = "toast";
    node.textContent = message;
    els.toastRegion.append(node);
    window.setTimeout(() => {
      node.classList.add("is-leaving");
      window.setTimeout(() => node.remove(), 260);
    }, 2600);
  }

  /* ---------- Карточки и разделы ---------- */

  function cardHtml(meta) {
    const isFavorite = state.favorites.has(meta.id);
    const isExternal = Boolean(meta.externalUrl);
    const raw = rawRecord(meta.id);
    const showBest = !isExternal && raw !== undefined && !(meta.recordMode === "max" && raw <= 0);
    const best = showBest ? `<span class="game-best">${escapeHtml(meta.formatRecord(raw))}</span>` : "";
    const favLabel = `${isFavorite ? "Убрать" : "Добавить"} «${meta.title}» ${isFavorite ? "из избранного" : "в избранное"}`;
    const classes = ["game-card", `theme-${meta.id}`];
    if (meta.featured) classes.push("game-card--feature");
    if (isExternal) classes.push("game-card--external");
    const newPill = meta.isNew ? '<span class="new-pill">Новинка</span>' : "";
    const badgeClass = meta.isNew ? "genre-badge genre-badge--shifted" : "genre-badge";
    const externalPill = isExternal
      ? `<span class="external-pill">${escapeHtml(meta.externalLabel || "Внешняя игра")} <span aria-hidden="true">↗</span></span>`
      : "";
    const launchOpen = isExternal
      ? `<a class="game-launch" href="${escapeHtml(meta.externalUrl)}" target="_blank" rel="noopener noreferrer" data-external="${escapeHtml(meta.id)}" aria-label="Открыть игру «${escapeHtml(meta.title)}» на официальной странице Яндекс Игр в новой вкладке">`
      : `<button class="game-launch" type="button" data-play="${meta.id}" aria-label="Играть: ${escapeHtml(meta.title)}">`;
    const launchClose = isExternal ? "</a>" : "</button>";
    const actionText = isExternal ? "Открыть" : "Играть";

    return `
      <article class="${classes.join(" ")}" data-game="${meta.id}">
        ${launchOpen}
          <div class="game-art art-${meta.id}">
            ${ART[meta.id]}
            ${newPill}
            <span class="${badgeClass}">${escapeHtml(meta.category)}</span>
            ${externalPill}
          </div>
          <div class="game-info">
            <div class="game-title-row">
              <h3>${escapeHtml(meta.title)}</h3>
              ${best}
            </div>
            <p class="game-desc">${escapeHtml(meta.description)}</p>
            <div class="game-meta">
              <span class="game-keys">${icon("gamepad")}${escapeHtml(meta.keys)}</span>
              <span class="game-go">${actionText} ${icon("arrow-right")}</span>
            </div>
          </div>
        ${launchClose}
        <button class="fav-button${isFavorite ? " is-favorite" : ""}" type="button" data-favorite="${meta.id}" aria-pressed="${isFavorite}" aria-label="${escapeHtml(favLabel)}" title="${isFavorite ? "Убрать из избранного" : "В избранное"}">
          ${icon("star")}
        </button>
      </article>`;
  }

  function renderHome() {
    els.homePopular.innerHTML = POPULAR_IDS.map((id) => cardHtml(GAMES_BY_ID[id])).join("");
  }

  function filteredGames() {
    const query = state.query.trim().toLowerCase();
    return GAMES.filter((meta) => {
      const matchesCategory = state.category === "all" || meta.categoryKey === state.category;
      if (!matchesCategory) return false;
      if (!query) return true;
      const haystack = `${meta.title} ${meta.description} ${meta.category} ${meta.search}`.toLowerCase();
      return query.split(/\s+/).every((word) => haystack.includes(word));
    });
  }

  function renderCatalog() {
    const list = filteredGames();
    const query = state.query.trim();
    els.catalogGrid.innerHTML = list.map(cardHtml).join("");
    els.catalogGrid.hidden = list.length === 0;
    els.catalogEmpty.hidden = list.length !== 0;

    $$("#categoryPills .pill").forEach((pill) => {
      const active = pill.dataset.category === state.category;
      pill.classList.toggle("is-active", active);
      pill.setAttribute("aria-pressed", String(active));
    });

    if (query) {
      let text = `По запросу «${query}» найдено: ${list.length}`;
      if (state.category !== "all") {
        const label = $("#categoryPills .pill.is-active")?.textContent || "";
        text += ` · ${label}`;
      }
      els.catalogSubtitle.textContent = `${text}.`;
    } else if (state.category !== "all") {
      const active = $("#categoryPills .pill.is-active");
      els.catalogSubtitle.textContent = `${active?.textContent || "Выбранный жанр"} — ${list.length} ${plural(list.length, ["игра", "игры", "игр"])}.`;
    } else {
      els.catalogSubtitle.textContent = "Восемь игр — и каждая на один клик от старта.";
    }
  }

  function renderFavorites() {
    const list = GAMES.filter((meta) => state.favorites.has(meta.id));
    els.favoritesGrid.innerHTML = list.map(cardHtml).join("");
    els.favoritesGrid.hidden = list.length === 0;
    els.favoritesEmpty.hidden = list.length !== 0;
  }

  function renderRecent() {
    const list = state.recent.map((id) => GAMES_BY_ID[id]).filter(Boolean);
    els.recentGrid.innerHTML = list.map(cardHtml).join("");
    els.recentGrid.hidden = list.length === 0;
    els.recentEmpty.hidden = list.length !== 0;
  }

  function updateFavoriteCount() {
    els.favCount.textContent = String(state.favorites.size);
  }

  function renderAllCards() {
    renderHome();
    renderCatalog();
    renderFavorites();
    renderRecent();
    updateFavoriteCount();
  }

  function setView(view, options = {}) {
    if (!["home", "catalog", "favorites", "recent"].includes(view)) return;
    state.view = view;
    $$("[data-view-panel]").forEach((panel) => {
      panel.hidden = panel.dataset.viewPanel !== view;
    });
    $$(".nav-link[data-view]").forEach((button) => {
      const active = button.dataset.view === view;
      button.classList.toggle("is-active", active);
      if (active) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    });
    document.title = view === "home"
      ? "PlayZone — играй прямо в браузере"
      : `${view === "catalog" ? "Все игры" : view === "favorites" ? "Избранное" : "Недавние игры"} — PlayZone`;
    if (!options.keepScroll) {
      window.scrollTo({ top: 0, behavior: options.instant ? "auto" : "smooth" });
    }
    closeSidebar();
  }

  function toggleFavorite(id) {
    const meta = GAMES_BY_ID[id];
    if (!meta) return;
    if (state.favorites.has(id)) {
      state.favorites.delete(id);
      showToast(`«${meta.title}» убрана из избранного`);
    } else {
      state.favorites.add(id);
      showToast(`«${meta.title}» добавлена в избранное`);
    }
    storage.save(KEYS.favorites, Array.from(state.favorites));
    renderAllCards();
  }

  function rememberRecent(id) {
    state.recent = [id, ...state.recent.filter((item) => item !== id)].slice(0, 8);
    storage.save(KEYS.recent, state.recent);
    renderRecent();
  }

  /* ---------- Боковое меню ---------- */

  function openSidebar() {
    document.body.classList.add("sidebar-open");
    els.menuButton.setAttribute("aria-expanded", "true");
    window.setTimeout(() => $("#sidebarClose")?.focus({ preventScroll: true }), 80);
  }

  function closeSidebar() {
    if (!document.body.classList.contains("sidebar-open")) return;
    document.body.classList.remove("sidebar-open");
    els.menuButton.setAttribute("aria-expanded", "false");
  }

  /* ---------- Игровой режим ---------- */

  function focusGameStart() {
    if (!state.activeGameId) return;
    const target =
      els.stage.querySelector(".sans-frame") ||
      els.stage.querySelector(".game-overlay.is-visible .btn") ||
      els.stage.querySelector(".merge-board, canvas, .ttt-cell:not(:disabled), .mine-cell:not(:disabled), button:not(:disabled)");
    if (target) target.focus({ preventScroll: true });
  }

  function cleanupActiveGame() {
    if (typeof state.cleanup === "function") {
      try {
        state.cleanup();
      } catch (error) {
        console.error("PlayZone: ошибка при остановке игры", error);
      }
    }
    state.cleanup = null;
  }

  function mountActiveGame() {
    const id = state.activeGameId;
    const meta = GAMES_BY_ID[id];
    if (!meta) return;

    cleanupActiveGame();
    els.stage.replaceChildren();

    const controller = new AbortController();
    const ctx = {
      signal: controller.signal,
      setHint(text) {
        els.gameHint.textContent = text;
      },
      setControls(controls) {
        els.gameControls.innerHTML = controls.map((text) => `<kbd>${escapeHtml(text)}</kbd>`).join("");
      },
      getRecord() {
        return recordForDisplay(id);
      },
      submitRecord(value) {
        return submitRecord(id, value);
      },
      toast(message) {
        showToast(message);
      },
      isActive() {
        return state.activeGameId === id;
      },
    };

    let gameCleanup = null;
    try {
      const game = window.PlayZoneGames[id];
      if (!game || typeof game.mount !== "function") {
        throw new Error(`Игра «${id}» не подключена`);
      }
      gameCleanup = game.mount(els.stage, ctx);
    } catch (error) {
      console.error(`PlayZone: не удалось запустить игру «${id}»`, error);
      els.stage.innerHTML = `
        <div class="empty-state" style="margin:auto;max-width:560px">
          <span class="empty-icon"><svg class="icon"><use href="#i-restart"></use></svg></span>
          <h2>Не удалось запустить игру</h2>
          <p>Обнови страницу и попробуй ещё раз. Остальные игры должны работать.</p>
        </div>`;
    }

    state.cleanup = () => {
      controller.abort();
      if (typeof gameCleanup === "function") gameCleanup();
    };

    window.setTimeout(focusGameStart, 230);
  }

  function openGame(id) {
    const meta = GAMES_BY_ID[id];
    if (!meta) return;

    cleanupActiveGame();
    state.activeGameId = id;
    state.returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;

    rememberRecent(id);

    els.modal.style.setProperty("--game-accent", meta.accent);
    els.modalIcon.textContent = meta.icon;
    els.modalIcon.classList.toggle("is-word", Boolean(meta.wordIcon));
    els.gameTitle.textContent = meta.title;
    els.modalCategory.textContent = meta.category;
    els.gameHint.textContent = meta.hint;
    els.gameControls.innerHTML = meta.controls.map((text) => `<kbd>${escapeHtml(text)}</kbd>`).join("");
    els.recordBox.classList.remove("is-record");
    els.recordBox.hidden = Boolean(meta.hideRecord);

    document.body.classList.add("modal-open");
    els.modal.setAttribute("aria-hidden", "false");
    mountActiveGame();
    if (!meta.hideRecord) updateRecordHud(id, false);

    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        if (state.activeGameId === id) els.modal.classList.add("is-open");
      });
    });
  }

  function closeGame() {
    if (!state.activeGameId) return;
    const returnFocus = state.returnFocus;
    state.activeGameId = null;
    state.returnFocus = null;
    els.modal.classList.remove("is-open");
    els.modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
    closeSidebar();
    cleanupActiveGame();
    els.stage.replaceChildren();
    renderAllCards();
    window.setTimeout(() => {
      if (returnFocus && returnFocus.isConnected) returnFocus.focus({ preventScroll: true });
    }, 60);
  }

  function restartActiveGame() {
    if (!state.activeGameId) return;
    mountActiveGame();
  }

  function randomGame() {
    const pool = GAMES.filter((meta) => !meta.externalUrl && meta.id !== state.lastRandom);
    const meta = pool[Math.floor(Math.random() * pool.length)] || GAMES[0];
    state.lastRandom = meta.id;
    openGame(meta.id);
  }

  /* ---------- Поиск и фильтры ---------- */

  function applySearch() {
    state.query = els.search.value;
    els.searchClear.hidden = els.search.value.length === 0;
    if (state.query.trim() && state.view !== "catalog") {
      setView("catalog", { instant: true });
    }
    renderCatalog();
  }

  function clearSearch(focusInput) {
    els.search.value = "";
    state.query = "";
    els.searchClear.hidden = true;
    renderCatalog();
    if (focusInput) els.search.focus();
  }

  function resetFilters() {
    state.category = "all";
    clearSearch(false);
    els.search.focus();
  }

  /* ---------- События ---------- */

  function bindEvents() {
    document.addEventListener("click", (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;

      const favorite = target.closest("[data-favorite]");
      if (favorite) {
        event.preventDefault();
        event.stopPropagation();
        toggleFavorite(favorite.dataset.favorite);
        return;
      }

      const play = target.closest("[data-play]");
      if (play) {
        event.preventDefault();
        openGame(play.dataset.play);
        return;
      }

      const external = target.closest("[data-external]");
      if (external) {
        const externalMeta = GAMES_BY_ID[external.dataset.external];
        if (externalMeta && externalMeta.externalUrl) {
          rememberRecent(externalMeta.id);
          showToast(`Открываю «${externalMeta.title}» на Яндекс Играх…`);
        }
        return;
      }

      const go = target.closest("[data-go]");
      if (go) {
        event.preventDefault();
        setView(go.dataset.go);
        return;
      }

      if (target.closest("[data-random]")) {
        event.preventDefault();
        randomGame();
        return;
      }

      const filter = target.closest("[data-category]");
      if (filter) {
        state.category = filter.dataset.category;
        renderCatalog();
        return;
      }

      if (target.closest("#resetFilters")) {
        resetFilters();
        return;
      }

      if (target.closest("[data-close-game]")) {
        closeGame();
      }
    });

    $$(".nav-link[data-view]").forEach((button) => {
      button.addEventListener("click", () => setView(button.dataset.view));
    });

    els.search.addEventListener("input", applySearch);
    els.searchClear.addEventListener("click", () => clearSearch(true));

    els.menuButton.addEventListener("click", openSidebar);
    $("#sidebarClose").addEventListener("click", closeSidebar);
    els.sidebarOverlay.addEventListener("click", closeSidebar);
    els.menuButton.setAttribute("aria-expanded", "false");
    els.menuButton.setAttribute("aria-controls", "sidebar");

    $("#closeGame").addEventListener("click", closeGame);
    $("#restartGame").addEventListener("click", restartActiveGame);

    // Удерживаем фокус внутри игрового окна при навигации клавишей Tab.
    els.modal.addEventListener("keydown", (event) => {
      if (event.key !== "Tab") return;
      const focusable = $$(
        'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        els.modal
      ).filter((node) => node.offsetParent !== null || node === document.activeElement);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });

    document.addEventListener("keydown", (event) => {
      const target = event.target;
      const isTyping =
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);

      if (event.key === "Escape") {
        if (state.activeGameId) {
          if (event.repeat) return;
          event.preventDefault();
          closeGame();
          return;
        }
        if (document.body.classList.contains("sidebar-open")) {
          closeSidebar();
          els.menuButton.focus();
          return;
        }
        if (isTyping && target === els.search && els.search.value) {
          event.preventDefault();
          clearSearch(true);
        }
        return;
      }

      if (event.key === "/" && !state.activeGameId && !isTyping && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault();
        els.search.focus();
        els.search.select();
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 1040) closeSidebar();
    });

    // Возврат фокуса после закрытия игрового окна кликом по фону.
    window.addEventListener("hashchange", () => {
      const hash = window.location.hash.slice(1);
      if (!state.activeGameId && ["home", "catalog", "favorites", "recent"].includes(hash)) {
        setView(hash, { instant: true });
      }
    });

    // Игра в iframe сообщает о нажатии Escape, чтобы закрыть игровое окно.
    window.addEventListener("message", (event) => {
      if (event.origin !== window.location.origin) return;
      if (event.data && event.data.type === "playzone:close-game" && state.activeGameId === "sans") {
        closeGame();
      }
    });
  }

  function init() {
    const year = $("#footerYear");
    if (year) year.textContent = String(new Date().getFullYear());
    // Панель посещаемости есть только у локального сервера — на GitHub Pages
    // эта ссылка остаётся скрытой.
    const localStatsLink = $("#localStatsLink");
    if (localStatsLink && ["127.0.0.1", "localhost", "[::1]"].includes(window.location.hostname)) {
      localStatsLink.hidden = false;
    }
    // Старый рекорд скользящей 2048 несовместим с новой механикой «2048: Линия» 8×5.
    try {
      if (window.localStorage.getItem("playzone:block2048:version") !== "6") {
        delete state.records["2048"];
        storage.save(KEYS.records, state.records);
        window.localStorage.setItem("playzone:block2048:version", "6");
      }
    } catch (_error) {
      // Если localStorage недоступен, рекорды и так не сохраняются.
    }
    bindEvents();
    renderAllCards();
    setView("home", { instant: true });

    // Прямая ссылка на игру: /?game=snake (удобно для закладок и тестов).
    const requestedGame = new URLSearchParams(window.location.search).get("game");
    if (requestedGame && GAMES_BY_ID[requestedGame]) {
      if (GAMES_BY_ID[requestedGame].externalUrl) {
        window.setTimeout(() => window.location.assign(GAMES_BY_ID[requestedGame].externalUrl), 40);
      } else {
        window.setTimeout(() => openGame(requestedGame), 40);
      }
    }

    document.documentElement.dataset.appReady = "true";
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();

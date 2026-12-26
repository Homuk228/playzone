/* PlayZone — «Апгрейдер: Прокачай инвентарь».
   Оригинальная мини-игра по мотивам жанра: свои предметы, графика и код.
   Работает полностью локально: только localStorage, без сети и платежей. */
(function () {
  "use strict";

  const PZ = window.PlayZone;
  const GAMES = window.PlayZoneGames;
  if (!PZ || !GAMES) return;

  const esc = PZ.escapeHtml;
  const STORAGE_KEY = "playzone:upgrader:v1";
  const START_COINS = 3000;
  const START_ITEMS = ["spark", "whirl", "wasp", "storm"];
  const MAX_INVENTORY = 120;
  const MAX_ITEM_VALUE_FOR_CONTRACT = 1300000;
  const BOT_NAMES = ["Вектор", "Ника", "Орион", "Фантом"];

  const RARITY = {
    common: { label: "Базовый", color: "#a9b8d7" },
    uncommon: { label: "Неоновый", color: "#62ddff" },
    rare: { label: "Редкий", color: "#a391ff" },
    epic: { label: "Элитный", color: "#ff87c9" },
    legendary: { label: "Легендарный", color: "#ffd166" },
  };

  function rarityFor(value) {
    if (value < 500) return "common";
    if (value < 2000) return "uncommon";
    if (value < 10000) return "rare";
    if (value < 100000) return "epic";
    return "legendary";
  }

  const RAW_ITEMS = [
    { id: "spark", name: "Пистолет «Искра»", value: 100, shape: "pistol" },
    { id: "whirl", name: "Дробовик «Вихрь»", value: 240, shape: "long" },
    { id: "wasp", name: "Пистолет-пулемёт «Оса»", value: 480, shape: "pistol" },
    { id: "storm", name: "Винтовка «Гроза»", value: 850, shape: "long" },
    { id: "helios", name: "Дробовик «Гелиос»", value: 1400, shape: "long" },
    { id: "hammer", name: "Пулемёт «Молот»", value: 2200, shape: "long" },
    { id: "phantom", name: "Винтовка «Фантом»", value: 3200, shape: "long" },
    { id: "ray", name: "Снайперская «Луч»", value: 4800, shape: "long" },
    { id: "onyx", name: "Пистолет «Оникс»", value: 6800, shape: "pistol" },
    { id: "mirage", name: "Винтовка «Мираж»", value: 9500, shape: "long" },
    { id: "aurora", name: "Клинок «Аврора»", value: 13500, shape: "blade" },
    { id: "pulsar", name: "Клинок «Пульсар»", value: 19000, shape: "blade" },
    { id: "eclipse", name: "Клинок «Затмение»", value: 27000, shape: "blade" },
    { id: "spectrum", name: "Кольцо «Спектр»", value: 38000, shape: "orb" },
    { id: "colossus", name: "Щит «Колосс»", value: 52000, shape: "shield" },
    { id: "dragon", name: "Реликвия «Дракон»", value: 72000, shape: "relic" },
    { id: "abyss", name: "Ядро «Бездна»", value: 100000, shape: "orb" },
    { id: "stellar", name: "Винтовка «Звёздная»", value: 140000, shape: "long" },
    { id: "eternity", name: "Реликвия «Вечность»", value: 200000, shape: "relic" },
    { id: "galaxy", name: "Ядро «Галактика»", value: 290000, shape: "orb" },
    { id: "emperor", name: "Корона «Император»", value: 420000, shape: "crown" },
    { id: "orion", name: "Реликвия «Орион»", value: 620000, shape: "relic" },
    { id: "throne", name: "Корона «Трон»", value: 900000, shape: "crown" },
    { id: "singularity", name: "Ядро «Сингулярность»", value: 1300000, shape: "orb" },
  ];

  const ITEMS = RAW_ITEMS.map((item) => {
    const rarity = rarityFor(item.value);
    return { ...item, rarity, rarityLabel: RARITY[rarity].label, color: RARITY[rarity].color };
  });
  const ITEMS_BY_ID = Object.fromEntries(ITEMS.map((item) => [item.id, item]));
  const MAX_ITEM_VALUE = Math.max(...ITEMS.map((item) => item.value));

  const SHAPES = {
    pistol: `
      <path d="M17 29h61l14 9-7 14H57l-5 22H30l5-22H17z" fill="currentColor"/>
      <path d="M36 43h36v7H36z" fill="#07111f" fill-opacity=".45"/>
      <path d="M23 34h44" stroke="#fff" stroke-opacity=".42" stroke-width="2" stroke-linecap="round"/>
      <circle cx="78" cy="44" r="3" fill="#fff" fill-opacity=".6"/>`,
    long: `
      <path d="M7 53 91 28l13 4-4 11-24 7-15 20-16-4 8-18-41 12z" fill="currentColor"/>
      <path d="M30 54 44 50l-5 21-13-4z" fill="currentColor" opacity=".62"/>
      <path d="M66 32h30v4H66z" fill="#07111f" fill-opacity=".48"/>
      <path d="M26 54 65 42" stroke="#fff" stroke-opacity=".4" stroke-width="2" stroke-linecap="round"/>
      <circle cx="74" cy="36" r="3" fill="#fff" fill-opacity=".65"/>`,
    blade: `
      <path d="M18 67c17-29 43-45 84-51-5 29-25 51-57 62l-13-2 5-13-17 12z" fill="currentColor"/>
      <path d="M30 61c18-20 35-30 53-39" stroke="#fff" stroke-opacity=".42" stroke-width="2" stroke-linecap="round"/>
      <path d="m14 68 15-11 11 7-12 11z" fill="#0b1627"/>
      <circle cx="19" cy="72" r="4" fill="currentColor"/>`,
    orb: `
      <circle cx="60" cy="46" r="21" fill="currentColor" fill-opacity=".83"/>
      <circle cx="60" cy="46" r="30" stroke="currentColor" stroke-opacity=".5" stroke-width="2.5"/>
      <ellipse cx="60" cy="46" rx="45" ry="13" transform="rotate(-20 60 46)" stroke="currentColor" stroke-width="2.5"/>
      <circle cx="48" cy="32" r="4.5" fill="#fff" fill-opacity=".65"/>
      <circle cx="90" cy="25" r="3" fill="currentColor"/>
      <circle cx="29" cy="68" r="2.5" fill="currentColor"/>`,
    crown: `
      <path d="M22 68 15 29l24 20 21-33 21 33 24-20-7 39z" fill="currentColor"/>
      <rect x="24" y="66" width="72" height="11" rx="4" fill="currentColor"/>
      <circle cx="15" cy="27" r="5" fill="currentColor"/>
      <circle cx="60" cy="14" r="5" fill="currentColor"/>
      <circle cx="105" cy="27" r="5" fill="currentColor"/>
      <path d="M33 58h54" stroke="#fff" stroke-opacity=".4" stroke-width="2" stroke-linecap="round"/>
      <circle cx="60" cy="54" r="4" fill="#07111f" fill-opacity=".5"/>`,
    relic: `
      <path d="M60 12 88 38 74 81H46L32 38z" fill="currentColor"/>
      <path d="M60 12v69M32 38h56" stroke="#fff" stroke-opacity=".4" stroke-width="2"/>
      <path d="m60 12 15 26-15 26-15-26z" fill="#fff" fill-opacity=".18"/>
      <path d="M46 81h28" stroke="#fff" stroke-opacity=".35" stroke-width="2"/>`,
    shield: `
      <path d="M60 11 98 26v27c0 20-17 31-38 37-21-6-38-17-38-37V26z" fill="currentColor"/>
      <path d="M60 20 90 32v21c0 16-12 25-30 30-18-5-30-14-30-30V32z" stroke="#07111f" stroke-opacity=".4" stroke-width="2.5" fill="none"/>
      <path d="M60 24v55M44 49h32" stroke="#fff" stroke-opacity=".45" stroke-width="2.5" stroke-linecap="round"/>`,
  };

  const CASES = [
    { id: "spark", name: "Искра", cost: 600, pool: ["spark", "whirl", "wasp", "storm", "helios"] },
    { id: "neon", name: "Неон", cost: 2500, pool: ["storm", "helios", "hammer", "phantom", "ray"] },
    { id: "pulse", name: "Импульс", cost: 9500, pool: ["phantom", "ray", "onyx", "mirage", "aurora", "pulsar"] },
    { id: "elite", name: "Элита", cost: 40000, pool: ["aurora", "pulsar", "eclipse", "spectrum", "colossus", "dragon"] },
    { id: "legend", name: "Легенда", cost: 160000, pool: ["dragon", "abyss", "stellar", "eternity", "galaxy"] },
    { id: "abyss", name: "Бездна", cost: 700000, pool: ["galaxy", "emperor", "orion", "throne", "singularity"] },
  ];
  const CASES_BY_ID = Object.fromEntries(CASES.map((item) => [item.id, item]));

  const CONTRACT_OUTCOMES = [
    { mult: 0.5, weight: 48 },
    { mult: 1.05, weight: 30 },
    { mult: 1.5, weight: 14 },
    { mult: 2.2, weight: 6 },
    { mult: 3.2, weight: 2 },
  ];

  const HINTS = {
    upgrade: "Кликни предмет в инвентаре, выбери цель справа и крути рулетку. Шанс зависит от ставки и цены цели.",
    battle: "Выбери контейнер и число участников. Победитель с самым дорогим предметом забирает весь дроп.",
    contract: "Отметь от 3 до 10 предметов и подпиши контракт — придёт один новый предмет. Результат может быть и дешевле суммы.",
  };
  const FOOTER_CONTROLS = {
    upgrade: ["Мышь / касание", "×2 · ×4 · ×8", "Быстрый режим"],
    battle: ["2–5 участников", "Мышь / касание"],
    contract: ["3–10 предметов", "Мышь / касание"],
  };

  function money(value) {
    return `${Math.round(value).toLocaleString("ru-RU")} C`;
  }

  function chanceText(chance) {
    if (!Number.isFinite(chance) || chance <= 0) return "0%";
    if (chance < 0.1) return "<0,1%";
    return `${chance.toFixed(1).replace(".", ",")}%`;
  }

  function decimal(value) {
    return value.toFixed(1).replace(".", ",");
  }

  function newUid() {
    return `u${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  }

  function dayKey(date = new Date()) {
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${date.getFullYear()}-${month}-${day}`;
  }

  function itemArt(item) {
    return `<svg class="ug-art-svg" viewBox="0 0 120 90" aria-hidden="true">${SHAPES[item.shape] || SHAPES.relic}</svg>`;
  }

  function shuffle(list) {
    const copy = list.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function defaultState() {
    return {
      version: 1,
      coins: START_COINS,
      inventory: START_ITEMS.map((itemId) => ({ uid: newUid(), itemId })),
      stats: { upgrades: 0, upgradeWins: 0, battles: 0, battleWins: 0, contracts: 0, contractWins: 0 },
      bonus: { date: null, streak: 0 },
      createdAt: Date.now(),
    };
  }

  function readState() {
    try {
      const raw = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "null");
      if (!raw || typeof raw !== "object" || raw.version !== 1) return defaultState();
      const coins = Number(raw.coins);
      if (!Number.isFinite(coins) || coins < 0) return defaultState();
      const inventory = [];
      const usedUid = new Set();
      if (Array.isArray(raw.inventory)) {
        for (const entry of raw.inventory) {
          if (!entry || !ITEMS_BY_ID[entry.itemId]) continue;
          let uid = typeof entry.uid === "string" && /^[a-z0-9_-]{1,48}$/i.test(entry.uid) ? entry.uid : newUid();
          if (usedUid.has(uid)) uid = newUid();
          usedUid.add(uid);
          inventory.push({ uid, itemId: entry.itemId });
          if (inventory.length >= MAX_INVENTORY) break;
        }
      }
      const readCount = (key) => (Number.isFinite(Number(raw.stats?.[key])) ? Math.max(0, Math.floor(Number(raw.stats[key]))) : 0);
      const stats = {
        upgrades: readCount("upgrades"),
        upgradeWins: readCount("upgradeWins"),
        battles: readCount("battles"),
        battleWins: readCount("battleWins"),
        contracts: readCount("contracts"),
        contractWins: readCount("contractWins"),
      };
      const bonusDate = typeof raw.bonus?.date === "string" ? raw.bonus.date : null;
      const bonusStreak = Number.isFinite(Number(raw.bonus?.streak)) ? Math.max(0, Math.floor(Number(raw.bonus.streak))) : 0;
      return { version: 1, coins: Math.floor(coins), inventory, stats, bonus: { date: bonusDate, streak: bonusStreak }, createdAt: Number(raw.createdAt) || Date.now() };
    } catch (_error) {
      return defaultState();
    }
  }

  GAMES.upgrader = {
    mount(root, ctx) {
      let state = readState();
      let active = true;
      let timers = new Set();
      const controller = new AbortController();
      const { signal } = controller;

      function createUi() {
        return {
          mode: "upgrade",
          selectedStakeUid: null,
          targetId: null,
          bonus: 0,
          fast: false,
          spinBusy: false,
          lastSpinAngle: 0,
          lastResult: null,
          shopOpen: false,
          contractSelected: [],
          contractBusy: false,
          contractResult: null,
          pendingContract: null,
          battle: null,
          battleCaseId: CASES[0].id,
          battleCount: 2,
        };
      }
      let ui = createUi();
      save();

      function save() {
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch (_error) {
          // Если localStorage недоступен, игра продолжается до конца сеанса.
        }
      }

      function later(callback, delay) {
        const id = window.setTimeout(() => {
          timers.delete(id);
          if (active) callback();
        }, delay);
        timers.add(id);
        return id;
      }

      function stopAll() {
        active = false;
        for (const id of timers) window.clearTimeout(id);
        timers.clear();
        controller.abort();
      }
      ctx.signal.addEventListener("abort", stopAll, { once: true });

      function scrollTop() {
        const body = root.closest(".game-body");
        if (body) body.scrollTo({ top: 0 });
      }

      function entryFor(uid) {
        return state.inventory.find((entry) => entry.uid === uid) || null;
      }

      function addItem(itemId) {
        const entry = { uid: newUid(), itemId };
        state.inventory.push(entry);
        return entry;
      }

      function inventoryTotal() {
        return state.inventory.reduce((sum, entry) => sum + (ITEMS_BY_ID[entry.itemId]?.value || 0), 0);
      }

      function bonusInfo() {
        const today = dayKey();
        if (state.bonus.date === today) return { available: false, amount: 0, streak: state.bonus.streak };
        let streak = 1;
        if (state.bonus.date) {
          const previous = new Date(`${state.bonus.date}T12:00:00`);
          const now = new Date(`${today}T12:00:00`);
          const diff = Math.round((now - previous) / 86400000);
          if (diff === 1) streak = state.bonus.streak + 1;
        }
        return { available: true, amount: 500 + Math.min(streak - 1, 9) * 150, streak };
      }

      /* ---------- Апгрейд ---------- */

      function eligibleTargets(stakeValue) {
        return ITEMS.filter((item) => item.value > stakeValue).sort((a, b) => a.value - b.value);
      }

      function closestToValue(targetValue, pool = ITEMS) {
        let best = null;
        let bestDistance = Infinity;
        for (const item of pool) {
          const distance = Math.abs(Math.log(item.value / Math.max(1, targetValue)));
          if (distance < bestDistance) {
            best = item;
            bestDistance = distance;
          }
        }
        return best?.id || null;
      }

      function targetForMultiplier(multiplier) {
        const stake = entryFor(ui.selectedStakeUid);
        if (!stake) return null;
        const value = ITEMS_BY_ID[stake.itemId].value;
        return closestToValue(value * multiplier, eligibleTargets(value));
      }

      function targetForChance(percent) {
        const stake = entryFor(ui.selectedStakeUid);
        if (!stake) return null;
        const value = ITEMS_BY_ID[stake.itemId].value;
        return closestToValue(value / (percent / 100), eligibleTargets(value));
      }

      function ensureUpgradeSelections() {
        if (ui.selectedStakeUid && !entryFor(ui.selectedStakeUid)) ui.selectedStakeUid = null;
        if (!ui.selectedStakeUid) ui.selectedStakeUid = state.inventory[0]?.uid || null;
        const stake = entryFor(ui.selectedStakeUid);
        const currentTarget = ui.targetId ? ITEMS_BY_ID[ui.targetId] : null;
        if (!stake) {
          ui.targetId = null;
          ui.bonus = 0;
          return;
        }
        if (!currentTarget || currentTarget.value <= ITEMS_BY_ID[stake.itemId].value) {
          const next = targetForMultiplier(2);
          if (next !== ui.targetId) ui.lastSpinAngle = 0;
          ui.targetId = next;
        }
      }

      function chanceFor(total, targetValue) {
        if (!Number.isFinite(total) || !Number.isFinite(targetValue) || total <= 0 || targetValue <= 0) return 0;
        return Math.min(95, Math.floor((total / targetValue) * 1000) / 10);
      }

      function quote() {
        const stakeEntry = entryFor(ui.selectedStakeUid);
        const stakeDef = stakeEntry ? ITEMS_BY_ID[stakeEntry.itemId] : null;
        const targetDef = ui.targetId ? ITEMS_BY_ID[ui.targetId] : null;
        if (!stakeDef) return { stakeEntry: null, stakeDef: null, targetDef, total: 0, bonus: 0, limit: 0, chance: 0, winAngle: 0 };
        let limit = 0;
        if (targetDef && targetDef.value > stakeDef.value) {
          limit = Math.max(0, Math.min(state.coins, Math.floor(targetDef.value * 0.95) - stakeDef.value));
        }
        const bonus = Math.max(0, Math.min(Math.floor(Number(ui.bonus) || 0), limit));
        const total = stakeDef.value + bonus;
        const chance = targetDef && targetDef.value > total ? chanceFor(total, targetDef.value) : 0;
        return { stakeEntry, stakeDef, targetDef, total, bonus, limit, chance, winAngle: chance * 3.6 };
      }

      function setStake(uid) {
        if (!entryFor(uid)) return;
        ui.selectedStakeUid = uid;
        ui.bonus = 0;
        ui.lastResult = null;
        ui.lastSpinAngle = 0;
        ensureUpgradeSelections();
        render();
      }

      function setTarget(itemId) {
        const target = ITEMS_BY_ID[itemId];
        const stake = entryFor(ui.selectedStakeUid);
        if (!target || !stake) return;
        if (target.value <= ITEMS_BY_ID[stake.itemId].value) return;
        ui.bonus = 0;
        ui.targetId = target.id;
        ui.lastResult = null;
        ui.lastSpinAngle = 0;
        render();
      }

      function choosePreset(kind, value) {
        const stake = entryFor(ui.selectedStakeUid);
        if (!stake) return;
        if (kind === "chance") {
          const stakeValue = ITEMS_BY_ID[stake.itemId].value;
          let best = null;
          for (const target of eligibleTargets(stakeValue)) {
            const needed = Math.max(stakeValue, Math.ceil((target.value * value) / 100));
            const bonus = needed - stakeValue;
            if (bonus < 0 || bonus > state.coins) continue;
            if (needed / target.value > 0.95) continue;
            const chance = chanceFor(needed, target.value);
            const diff = Math.abs(chance - value);
            const score = diff * 1e9 + bonus;
            if (!best || score < best.score) best = { id: target.id, bonus, score, diff };
          }
          if (!best) {
            const fallback = targetForChance(value);
            if (!fallback) return;
            ui.targetId = fallback;
            ui.bonus = 0;
            ctx.toast("Не хватает кредитов на такой шанс — выбран ближайший доступный");
          } else {
            ui.targetId = best.id;
            ui.bonus = best.diff > 1.1 ? 0 : best.bonus;
          }
        } else {
          const next = targetForMultiplier(value);
          if (!next) return;
          ui.targetId = next;
          ui.bonus = 0;
        }
        ui.lastResult = null;
        ui.lastSpinAngle = 0;
        render();
      }

      function stepChance(direction) {
        const stake = entryFor(ui.selectedStakeUid);
        if (!stake) return;
        const pool = eligibleTargets(ITEMS_BY_ID[stake.itemId].value);
        let index = pool.findIndex((item) => item.id === ui.targetId);
        if (index < 0) index = pool.findIndex((item) => item.id === targetForMultiplier(2));
        const nextIndex = direction > 0 ? index - 1 : index + 1;
        if (nextIndex < 0 || nextIndex >= pool.length) {
          ctx.toast(direction > 0 ? "Это максимальный шанс для выбранного предмета" : "Это минимальный шанс: цель уже самая дорогая");
          return;
        }
        ui.targetId = pool[nextIndex].id;
        ui.bonus = 0;
        ui.lastResult = null;
        ui.lastSpinAngle = 0;
        render();
      }

      function syncUpgradeDom() {
        const q = quote();
        if (!q.stakeDef || !q.targetDef) return;
        ui.bonus = q.bonus;
        const setText = (key, value) => {
          const node = root.querySelector(`[data-ug="${key}"]`);
          if (node) node.textContent = value;
        };
        setText("chance", chanceText(q.chance));
        setText("stakeTotal", money(q.total));
        setText("bonusValue", `+${money(q.bonus)}`);
        setText("wheelBonus", q.bonus > 0 ? `включая ${money(q.bonus)}` : "ставка из инвентаря");
        const wheel = root.querySelector(".ug-wheel");
        if (wheel) wheel.style.setProperty("--win", `${q.winAngle}deg`);
        const spinBtn = root.querySelector('[data-ug-action="spin"]');
        if (spinBtn) spinBtn.disabled = ui.spinBusy || q.chance <= 0;
        root.querySelectorAll('[data-ug-action="chance"]').forEach((button) => {
          button.classList.toggle("is-active", Math.abs(q.chance - Number(button.dataset.chance)) < 0.65);
        });
        root.querySelectorAll('[data-ug-action="multiplier"]').forEach((button) => {
          button.classList.toggle("is-active", q.bonus === 0 && q.targetDef?.id === targetForMultiplier(Number(button.dataset.mult)));
        });
        root.querySelectorAll(".ug-target-row").forEach((row) => {
          const target = ITEMS_BY_ID[row.dataset.itemId];
          if (!target) return;
          const chanceNode = row.querySelector(".ug-target-chance");
          if (chanceNode) chanceNode.textContent = chanceText(chanceFor(q.total, target.value));
        });
      }

      function spinUpgrade() {
        if (ui.spinBusy) return;
        const q = quote();
        if (!q.stakeEntry || !q.targetDef || q.chance <= 0) return;
        if (q.bonus > state.coins) {
          ctx.toast("Недостаточно кредитов для добавки к ставке");
          return;
        }
        const win = Math.random() * 100 < q.chance;
        const stakeIndex = state.inventory.findIndex((entry) => entry.uid === q.stakeEntry.uid);
        if (stakeIndex < 0) return;
        state.inventory.splice(stakeIndex, 1);
        state.coins -= q.bonus;
        state.stats.upgrades += 1;
        let gift = 0;
        if (win) {
          addItem(q.targetDef.id);
          state.stats.upgradeWins += 1;
        } else {
          gift = Math.max(12, Math.round(q.total * 0.05));
          state.coins += gift;
        }
        save();

        ui.spinBusy = true;
        ui.lastResult = null;
        const winAngle = q.winAngle;
        const angle = win
          ? (winAngle > 4 ? winAngle * 0.08 + Math.random() * winAngle * 0.84 : Math.random() * winAngle)
          : winAngle + ((360 - winAngle) * 0.08 + Math.random() * (360 - winAngle) * 0.84);
        ui.lastSpinAngle = angle;
        const app = root.querySelector(".ug-app");
        if (app) app.classList.add("is-busy");
        const spinBtn = root.querySelector('[data-ug-action="spin"]');
        if (spinBtn) {
          spinBtn.disabled = true;
          spinBtn.textContent = "Крутим…";
        }
        ctx.setHint("Стрелка крутится…");
        const duration = ui.fast ? 70 : 1900;
        const needle = root.querySelector(".ug-wheel-needle");
        if (needle) {
          needle.style.transition = "none";
          needle.style.transform = "rotate(0deg)";
          void needle.offsetWidth;
          needle.style.transition = `transform ${duration}ms cubic-bezier(.12,.72,.16,1)`;
          needle.style.transform = `rotate(${360 * 5 + angle}deg)`;
        }
        later(() => {
          ui.spinBusy = false;
          ui.selectedStakeUid = null;
          ui.bonus = 0;
          ui.lastResult = win
            ? { tone: "win", title: "Победа!", text: `${q.targetDef.name} теперь в инвентаре.` }
            : { tone: "loss", title: "Мимо", text: `Утешительный приз: +${money(gift)}.` };
          ensureUpgradeSelections();
          render();
          ctx.toast(win ? `Победа! Получен ${q.targetDef.name}` : `Не повезло. Возвращено ${money(gift)}`);
        }, duration + 80);
      }

      /* ---------- Сражения ---------- */

      function startBattle() {
        if (ui.battle?.phase === "revealing") return;
        const kase = CASES_BY_ID[ui.battleCaseId] || CASES[0];
        const count = Math.max(2, Math.min(5, Number(ui.battleCount) || 2));
        if (state.coins < kase.cost) {
          ctx.toast(`Не хватает ${money(kase.cost - state.coins)} на взнос`);
          return;
        }
        const pool = shuffle(kase.pool.map((id) => ITEMS_BY_ID[id]).filter(Boolean)).slice(0, count);
        if (pool.length < count) return;
        const drops = pool.map((item) => ({ itemId: item.id }));
        const highest = Math.max(...drops.map((drop) => ITEMS_BY_ID[drop.itemId].value));
        const topIndexes = drops.map((drop, index) => (ITEMS_BY_ID[drop.itemId].value === highest ? index : -1)).filter((index) => index >= 0);
        const winnerIndex = topIndexes[Math.floor(Math.random() * topIndexes.length)];
        const won = winnerIndex === 0;
        state.coins -= kase.cost;
        state.stats.battles += 1;
        if (won) {
          for (const drop of drops) addItem(drop.itemId);
          state.stats.battleWins += 1;
        }
        save();
        ui.lastResult = null;
        ui.battle = { caseId: kase.id, count, drops, winnerIndex, revealed: 0, phase: "revealing", won };
        render();
        ctx.setHint("Контейнеры открываются…");
        later(() => revealBattleStep(), 560);
      }

      function revealBattleStep() {
        const battle = ui.battle;
        if (!battle || battle.phase !== "revealing") return;
        battle.revealed += 1;
        render();
        if (battle.revealed < battle.count) {
          later(() => revealBattleStep(), 560);
        } else {
          later(() => finishBattle(), 950);
        }
      }

      function finishBattle() {
        const battle = ui.battle;
        if (!battle || battle.phase !== "revealing") return;
        battle.phase = "done";
        const winnerName = battle.winnerIndex === 0 ? "Ты" : BOT_NAMES[battle.winnerIndex - 1];
        const winnerItem = ITEMS_BY_ID[battle.drops[battle.winnerIndex].itemId];
        const bankValue = battle.drops.reduce((sum, drop) => sum + ITEMS_BY_ID[drop.itemId].value, 0);
        if (battle.winnerIndex === 0) {
          ui.lastResult = {
            tone: "win",
            title: "Победа в сражении!",
            text: `Ты забираешь все ${battle.count} ${PZ.plural(battle.count, ["предмет", "предмета", "предметов"])} на сумму ${money(bankValue)}.`,
          };
          ctx.toast("Победа! Все предметы из сражения в инвентаре.");
        } else {
          ui.lastResult = {
            tone: "loss",
            title: `Победил бот ${winnerName}`,
            text: `Его ${winnerItem.name} за ${money(winnerItem.value)} оказался дороже. В следующий раз повезёт.`,
          };
        }
        save();
        render();
      }

      /* ---------- Контракт ---------- */

      function contractNearest(total, multiplier) {
        return ITEMS_BY_ID[closestToValue(total * multiplier, ITEMS)];
      }

      function contractResultRange(total) {
        if (!total) return null;
        const values = CONTRACT_OUTCOMES.map((outcome) => contractNearest(total, outcome.mult).value);
        return { min: Math.min(...values), max: Math.max(...values) };
      }

      function rollContract(total) {
        const roll = Math.random() * 100;
        let accumulated = 0;
        const picked = CONTRACT_OUTCOMES.find((outcome) => {
          accumulated += outcome.weight;
          return roll < accumulated;
        }) || CONTRACT_OUTCOMES[0];
        return { ...picked, item: contractNearest(total, picked.mult) };
      }

      function pruneContractSelection() {
        ui.contractSelected = [...new Set(ui.contractSelected)].filter((uid) => Boolean(entryFor(uid))).slice(0, 10);
      }

      function selectedContractTotals() {
        pruneContractSelection();
        const entries = ui.contractSelected.map((uid) => entryFor(uid)).filter(Boolean);
        return { entries, total: entries.reduce((sum, entry) => sum + ITEMS_BY_ID[entry.itemId].value, 0) };
      }

      function toggleContract(uid) {
        if (!entryFor(uid)) return;
        const index = ui.contractSelected.indexOf(uid);
        if (index >= 0) ui.contractSelected.splice(index, 1);
        else if (ui.contractSelected.length >= 10) {
          ctx.toast("В контракт можно положить не больше 10 предметов");
          return;
        } else ui.contractSelected.push(uid);
        ui.contractResult = null;
        render();
      }

      function signContract() {
        if (ui.contractBusy) return;
        const { entries, total } = selectedContractTotals();
        if (entries.length < 3) {
          ctx.toast("Выбери хотя бы 3 предмета для контракта");
          return;
        }
        if (total >= MAX_ITEM_VALUE_FOR_CONTRACT) {
          ctx.toast("Сумма слишком большая — в каталоге нет предмета дороже. Убери часть предметов.");
          return;
        }
        const outcome = rollContract(total);
        const selected = new Set(ui.contractSelected);
        state.inventory = state.inventory.filter((entry) => !selected.has(entry.uid));
        addItem(outcome.item.id);
        state.stats.contracts += 1;
        if (outcome.item.value > total) state.stats.contractWins += 1;
        save();
        ui.contractBusy = true;
        ui.contractSelected = [];
        ui.contractResult = null;
        ui.pendingContract = {
          itemId: outcome.item.id,
          oldTotal: total,
          newValue: outcome.item.value,
          mult: outcome.mult,
          count: entries.length,
        };
        render();
        ctx.setHint("Контракт сканирует предметы…");
        later(() => {
          if (!ui.pendingContract) return;
          ui.contractResult = ui.pendingContract;
          ui.pendingContract = null;
          ui.contractBusy = false;
          render();
          const won = ui.contractResult.newValue > ui.contractResult.oldTotal;
          ctx.toast(won ? "Контракт выгодный! Предмет дороже суммы." : "Контракт завершён. В этот раз предмет дешевле суммы.");
        }, 720);
      }

      /* ---------- Магазин и экономика ---------- */

      function buyItem(itemId) {
        const item = ITEMS_BY_ID[itemId];
        if (!item) return;
        if (state.inventory.length >= MAX_INVENTORY) {
          ctx.toast("Инвентарь заполнен. Продай что-нибудь перед покупкой.");
          return;
        }
        if (state.coins < item.value) {
          ctx.toast(`Не хватает ${money(item.value - state.coins)}`);
          return;
        }
        state.coins -= item.value;
        addItem(item.id);
        save();
        render();
        ctx.toast(`${item.name} куплен за ${money(item.value)}`);
      }

      function sellItem(uid) {
        const index = state.inventory.findIndex((entry) => entry.uid === uid);
        if (index < 0) return;
        const [entry] = state.inventory.splice(index, 1);
        const item = ITEMS_BY_ID[entry.itemId];
        state.coins += item.value;
        if (ui.selectedStakeUid === uid) ui.selectedStakeUid = null;
        ui.contractSelected = ui.contractSelected.filter((itemUid) => itemUid !== uid);
        ui.bonus = 0;
        ui.lastResult = null;
        save();
        render();
        ctx.toast(`${item.name} продан за ${money(item.value)}`);
      }

      function claimBonus() {
        const info = bonusInfo();
        if (!info.available) {
          ctx.toast("Бонус уже получен сегодня. Возвращайся завтра.");
          return;
        }
        state.coins += info.amount;
        state.bonus = { date: dayKey(), streak: info.streak };
        save();
        render();
        ctx.toast(`Ежедневный бонус: +${money(info.amount)}`);
      }

      function rescueInventory() {
        if (state.inventory.length > 0 || state.coins >= 100) return;
        addItem("spark");
        addItem("wasp");
        save();
        render();
        ctx.toast("Выдан страховочный набор: два предмета для новых попыток.");
      }

      /* ---------- Разметка ---------- */

      function bonusButton() {
        const info = bonusInfo();
        if (info.available) {
          return `<button class="ug-btn ug-btn-bonus" type="button" data-ug-action="bonus" title="Ежедневный бесплатный бонус">Бонус дня <span>+${money(info.amount)}</span></button>`;
        }
        return `<button class="ug-btn ug-btn-bonus is-claimed" type="button" data-ug-action="bonus" title="Бонус уже получен сегодня">Бонус получен</button>`;
      }

      function topbar() {
        const tabs = [
          ["upgrade", "Апгрейд"],
          ["battle", "Сражения"],
          ["contract", "Контракт"],
        ].map(([mode, label]) => `
          <button class="ug-tab${ui.mode === mode ? " is-active" : ""}" type="button" role="tab" aria-selected="${ui.mode === mode}" data-ug-action="mode" data-mode="${mode}">${label}</button>`).join("");
        return `
          <div class="ug-topbar">
            <div class="ug-tabs" role="tablist" aria-label="Режимы Апгрейдера">${tabs}</div>
            <div class="ug-top-actions">
              <span class="ug-coin-pill" title="Баланс кредитов"><span class="ug-coin-icon" aria-hidden="true">C</span><strong>${money(state.coins)}</strong></span>
              ${bonusButton()}
              <button class="ug-btn${ui.shopOpen ? " is-active" : ""}" type="button" data-ug-action="shop" aria-expanded="${ui.shopOpen}">${ui.shopOpen ? "К инвентарю" : "Магазин"}</button>
            </div>
          </div>`;
      }

      function resultBanner(result) {
        if (!result) return "";
        return `<div class="ug-result ug-result--${result.tone}" role="status"><strong>${esc(result.title)}</strong><span>${esc(result.text)}</span></div>`;
      }

      function itemCard(entry, options = {}) {
        const item = ITEMS_BY_ID[entry.itemId];
        if (!item) return "";
        const { mode = "upgrade", selected = false, sell = false } = options;
        const action = mode === "contract" ? "contract-toggle" : "select-stake";
        const pressed = selected ? "true" : "false";
        const check = selected ? '<span class="ug-item-check" aria-hidden="true">✓</span>' : "";
        return `
          <article class="ug-item-card rarity-${item.rarity}${selected ? " is-selected" : ""}" data-uid="${esc(entry.uid)}">
            <button class="ug-item-select" type="button" data-ug-action="${action}" data-uid="${esc(entry.uid)}" aria-pressed="${pressed}">
              <span class="ug-item-art">${itemArt(item)}${check}</span>
              <span class="ug-item-rarity">${esc(item.rarityLabel)}</span>
              <span class="ug-item-name">${esc(item.name)}</span>
              <strong class="ug-item-price">${money(item.value)}</strong>
            </button>
            ${sell ? `<button class="ug-sell" type="button" data-ug-action="sell" data-uid="${esc(entry.uid)}">Продать <span>+${money(item.value)}</span></button>` : ""}
          </article>`;
      }

      function collection(mode, selectedSet = new Set()) {
        const total = inventoryTotal();
        const totalText = `${state.inventory.length} ${PZ.plural(state.inventory.length, ["предмет", "предмета", "предметов"])} · ${money(total)}`;
        if (!state.inventory.length) {
          return `
            <section class="ug-collection" aria-label="Мой инвентарь">
              <div class="ug-section-head"><h3>Мой инвентарь</h3><span>${totalText}</span></div>
              <div class="ug-empty">
                <strong>Инвентарь пуст</strong>
                <p>${state.coins < 100 ? "Совсем не осталось кредитов — забери страховочный набор и попробуй ещё раз." : "Загляни в магазин: там можно купить новый предмет."}</p>
                ${state.coins < 100
                  ? '<button class="ug-btn ug-btn-main" type="button" data-ug-action="rescue">Получить набор</button>'
                  : '<button class="ug-btn ug-btn-main" type="button" data-ug-action="shop">Открыть магазин</button>'}
              </div>
            </section>`;
        }
        const cards = state.inventory.map((entry) => itemCard(entry, { mode, selected: selectedSet.has(entry.uid), sell: mode === "upgrade" })).join("");
        const statLine = mode === "upgrade"
          ? `<span class="ug-mini-stat">Апгрейдов: ${state.stats.upgrades} · побед: ${state.stats.upgradeWins}</span>`
          : `<span class="ug-mini-stat">Контрактов: ${state.stats.contracts} · выгодных: ${state.stats.contractWins}</span>`;
        return `
          <section class="ug-collection" aria-label="Мой инвентарь">
            <div class="ug-section-head">
              <div><h3>Мой инвентарь</h3>${statLine}</div>
              <span>${totalText}</span>
            </div>
            <div class="ug-grid">${cards}</div>
          </section>`;
      }

      function upgradeView() {
        ensureUpgradeSelections();
        const q = quote();
        ui.bonus = q.bonus;
        if (!q.stakeDef) {
          return `
            ${resultBanner(ui.lastResult)}
            <div class="ug-intro-card">
              <span class="ug-big-icon" aria-hidden="true">⚙</span>
              <h3>Пора собрать новый инвентарь</h3>
              <p>Купи первый предмет в магазине или получи страховочный набор — и запускай рулетку.</p>
              <button class="ug-btn ug-btn-main" type="button" data-ug-action="shop">Открыть магазин</button>
            </div>
            ${collection("upgrade")}`;
        }
        const target = q.targetDef;
        const multiplier = target ? target.value / q.stakeDef.value : 0;
        const eligible = eligibleTargets(q.stakeDef.value);
        const preset = (kind, value) => {
          const isActive = kind === "chance"
            ? Math.abs(q.chance - value) < 0.65
            : q.bonus === 0 && ui.targetId === targetForMultiplier(value);
          return `${isActive ? " is-active" : ""}`;
        };
        const targetRows = eligible.map((item) => {
          const active = target && item.id === target.id;
          const rowChance = chanceText(chanceFor(q.total, item.value));
          return `
            <button class="ug-target-row${active ? " is-active" : ""}" type="button" data-ug-action="target" data-item-id="${item.id}" aria-pressed="${active}">
              <span class="ug-target-mini" style="--item-color:${item.color}">${itemArt(item)}</span>
              <span class="ug-target-info"><strong>${esc(item.name)}</strong><small>${esc(item.rarityLabel)} · ${money(item.value)}</small></span>
              <span class="ug-target-chance">${rowChance}</span>
            </button>`;
        }).join("");
        const sliderMax = q.limit;
        const sliderStep = 1;
        const sliderValue = sliderMax <= 0 ? 0 : Math.min(q.bonus, sliderMax);
        const fastId = "ugFast";
        const disabledSpin = ui.spinBusy || q.chance <= 0;
        return `
          ${resultBanner(ui.lastResult)}
          <div class="ug-board">
            <section class="ug-side ug-stake-panel" aria-label="Ставка">
              <div class="ug-side-head"><span>Твоя ставка</span><small>из инвентаря</small></div>
              <div class="ug-showcase" style="--item-color:${q.stakeDef.color}">
                ${itemArt(q.stakeDef)}
                <span class="ug-rarity-chip">${esc(q.stakeDef.rarityLabel)}</span>
              </div>
              <h3 class="ug-showcase-name">${esc(q.stakeDef.name)}</h3>
              <p class="ug-showcase-price">${money(q.stakeDef.value)}</p>
              <div class="ug-bet-slider">
                <label for="ugBonusRange"><span>Добавить кредиты</span><strong data-ug="bonusValue">+${money(q.bonus)}</strong></label>
                <input id="ugBonusRange" type="range" min="0" max="${sliderMax}" step="${sliderStep}" value="${sliderValue}" ${sliderMax <= 0 ? "disabled" : ""} aria-label="Добавить кредиты к ставке">
                <div class="ug-range-labels"><span>0 C</span><span>Доступно: ${money(state.coins)}</span></div>
              </div>
            </section>

            <section class="ug-wheel-panel" aria-label="Рулетка апгрейда">
              <div class="ug-wheel" style="--win:${q.winAngle}deg">
                <div class="ug-wheel-needle" style="--spin:${ui.lastSpinAngle}deg"></div>
                <div class="ug-wheel-core">
                  <strong data-ug="chance">${chanceText(q.chance)}</strong>
                  <span>шанс</span>
                </div>
              </div>
              <div class="ug-wheel-caption">
                <span>Ставка <strong data-ug="stakeTotal">${money(q.total)}</strong></span>
                <span data-ug="wheelBonus">${q.bonus > 0 ? `включая ${money(q.bonus)}` : "ставка из инвентаря"}</span>
              </div>
              <button class="ug-btn ug-btn-main ug-spin-btn" type="button" data-ug-action="spin" ${disabledSpin ? "disabled" : ""}>${ui.spinBusy ? "Крутим…" : "Прокачать"}</button>
              <div class="ug-wheel-foot">
                <label class="ug-fast" for="${fastId}"><input id="${fastId}" type="checkbox" ${ui.fast ? "checked" : ""}> Быстро</label>
                <span>Цель: <strong>${target ? money(target.value) : "—"}</strong></span>
              </div>
            </section>

            <section class="ug-side ug-target-panel" aria-label="Выбор цели">
              <div class="ug-side-head"><span>Цель</span><small>${target ? `×${decimal(multiplier)}` : ""}</small></div>
              <div class="ug-target-list">${targetRows}</div>
            </section>
          </div>

          <div class="ug-controls">
            <div class="ug-control-group">
              <span class="ug-control-label">Шанс</span>
              <div class="ug-chip-row">
                ${[35, 55, 75].map((percent) => `<button class="ug-chip${preset("chance", percent)}" type="button" data-ug-action="chance" data-chance="${percent}">${percent}%</button>`).join("")}
                <button class="ug-chip ug-chip-step" type="button" data-ug-action="chance-step" data-dir="-1" aria-label="Уменьшить шанс" title="Уменьшить шанс">−</button>
                <button class="ug-chip ug-chip-step" type="button" data-ug-action="chance-step" data-dir="1" aria-label="Увеличить шанс" title="Увеличить шанс">+</button>
              </div>
            </div>
            <div class="ug-control-group">
              <span class="ug-control-label">Множитель цели</span>
              <div class="ug-chip-row">
                ${[2, 4, 8].map((mult) => `<button class="ug-chip${preset("mult", mult)}" type="button" data-ug-action="multiplier" data-mult="${mult}">×${mult}</button>`).join("")}
              </div>
            </div>
            <div class="ug-control-note"><span class="ug-note-dot"></span>Шанс = ставка ÷ цена цели. Утешительный приз при проигрыше — 5% ставки.</div>
          </div>

          ${collection("upgrade", new Set(ui.selectedStakeUid ? [ui.selectedStakeUid] : []))}`;
      }

      function battleView() {
        const kase = CASES_BY_ID[ui.battleCaseId] || CASES[0];
        const battle = ui.battle;
        const busy = battle?.phase === "revealing";
        const caseButtons = CASES.map((item) => `
          <button class="ug-case-btn${item.id === kase.id ? " is-active" : ""}" type="button" data-ug-action="battle-case" data-case-id="${item.id}" ${busy ? "disabled" : ""} aria-pressed="${item.id === kase.id}">
            <strong>${esc(item.name)}</strong><span>${money(item.cost)}</span>
          </button>`).join("");
        const countButtons = [2, 3, 4, 5].map((count) => `
          <button class="ug-chip ug-count-chip${count === ui.battleCount ? " is-active" : ""}" type="button" data-ug-action="battle-count" data-count="${count}" ${busy ? "disabled" : ""} aria-pressed="${count === ui.battleCount}">${count}</button>`).join("");
        let arena = `
          <div class="ug-arena ug-arena--empty">
            <div class="ug-versus" aria-hidden="true"><span>Ты</span><i>VS</i><span>Боты</span></div>
            <h3>Дуэль за дроп</h3>
            <p>Каждый участник получает один случайный предмет из выбранного контейнера. У кого предмет дороже — тот забирает все.</p>
          </div>`;
        if (battle) {
          const columns = battle.drops.map((drop, index) => {
            const item = ITEMS_BY_ID[drop.itemId];
            const shown = index < battle.revealed || battle.phase === "done";
            const winner = battle.phase === "done" && index === battle.winnerIndex;
            const owner = index === 0 ? "Ты" : BOT_NAMES[index - 1] || `Бот ${index}`;
            return `
              <div class="ug-fighter${index === 0 ? " is-you" : ""}${winner ? " is-winner" : ""}">
                <div class="ug-fighter-name">${esc(owner)}</div>
                <div class="ug-fighter-card${shown ? " is-revealed" : ""}${winner ? " is-winner" : ""}"${shown ? ` style="--item-color:${item.color}"` : ""}>
                  ${shown
                    ? `${itemArt(item)}<span class="ug-fighter-item">${esc(item.name)}</span><strong class="ug-fighter-value">${money(item.value)}</strong>`
                    : '<span class="ug-secret" aria-label="Содержимое скрыто">?</span>'}
                </div>
                ${winner ? '<span class="ug-win-badge">Победитель</span>' : ""}
              </div>`;
          }).join("");
          const totalBank = battle.drops.reduce((sum, drop) => sum + ITEMS_BY_ID[drop.itemId].value, 0);
          arena = `
            <div class="ug-arena" aria-live="polite">
              <div class="ug-arena-head"><span>Сражение · ${esc(kase.name)}</span><span>${battle.count} участников · банк ${money(totalBank)}</span></div>
              <div class="ug-arena-scroll"><div class="ug-arena-cols" style="--cols:${battle.count}">${columns}</div></div>
              <div class="ug-arena-progress">${battle.phase === "revealing" ? `Открываем контейнеры… ${battle.revealed}/${battle.count}` : "Сражение завершено"}</div>
              ${battle.phase === "done" ? `<div class="ug-arena-actions"><button class="ug-btn ug-btn-main" type="button" data-ug-action="battle-repeat" ${state.coins < kase.cost ? "disabled" : ""}>Ещё раз · ${money(kase.cost)}</button><button class="ug-btn" type="button" data-ug-action="battle-reset">Изменить ставку</button></div>` : ""}
            </div>`;
        }
        return `
          ${resultBanner(battle?.phase === "done" ? ui.lastResult : null)}
          <div class="ug-battle-setup">
            <div class="ug-field-group"><span class="ug-control-label">Контейнер</span><div class="ug-case-grid">${caseButtons}</div></div>
            <div class="ug-field-group"><span class="ug-control-label">Участников</span><div class="ug-chip-row">${countButtons}</div></div>
            <button class="ug-btn ug-btn-main" type="button" data-ug-action="battle-start" ${busy || state.coins < kase.cost ? "disabled" : ""}>Начать · ${money(kase.cost)}</button>
          </div>
          <div class="ug-battle-note">Взнос списывается сразу. Победитель получает все выпавшие предметы в инвентарь. Одинаковые предметы в одном сражении не выпадают.</div>
          ${arena}`;
      }

      function contractView() {
        pruneContractSelection();
        const { entries, total } = selectedContractTotals();
        const count = entries.length;
        const busy = ui.contractBusy;
        const range = contractResultRange(total);
        const tooHigh = total >= MAX_ITEM_VALUE_FOR_CONTRACT;
        const canSign = count >= 3 && count <= 10 && !busy && !tooHigh;
        const odds = CONTRACT_OUTCOMES.map((outcome) => `<span>×${String(outcome.mult).replace(".", ",")} — ${outcome.weight}%</span>`).join("");
        let resultNode;
        if (busy) {
          resultNode = `<div class="ug-contract-loading"><span class="ug-scan-ring" aria-hidden="true"></span><strong>Сканируем контракт…</strong><small>Подбираем предмет</small></div>`;
        } else if (ui.contractResult) {
          const result = ui.contractResult;
          const resultItem = ITEMS_BY_ID[result.itemId];
          const profit = result.newValue > result.oldTotal;
          resultNode = `
            <div class="ug-contract-result${profit ? " is-profit" : ""}" style="--item-color:${resultItem.color}">
              <span class="ug-contract-result-label">Результат контракта</span>
              <div class="ug-contract-result-art">${itemArt(resultItem)}</div>
              <strong class="ug-contract-result-name">${esc(resultItem.name)}</strong>
              <span class="ug-contract-result-value">${money(result.newValue)}</span>
              <span class="ug-contract-delta">${profit ? "+" : ""}${money(result.newValue - result.oldTotal)} к сумме ${money(result.oldTotal)}</span>
            </div>`;
        } else {
          resultNode = `
            <div class="ug-contract-placeholder">
              <span class="ug-contract-placeholder-icon" aria-hidden="true">◇</span>
              <strong>${count ? `Выбрано ${count} из 10` : "Выбери предметы"}</strong>
              <p>${count < 3 ? "Нужно как минимум 3 предмета." : tooHigh ? "Сумма слишком большая — убери часть предметов." : "Нажми «Подписать контракт», чтобы получить награду."}</p>
            </div>`;
        }
        return `
          <div class="ug-contract-hero">
            <div class="ug-contract-info">
              <span class="ug-eyebrow">Контракт · обмен предметов</span>
              <h3>${count ? `Выбрано ${count} из 10` : "Обменяй несколько предметов на один"}</h3>
              <p>Отметь от 3 до 10 предметов в инвентаре. Сумма контракта определит диапазон награды, но результат не гарантирован.</p>
              <div class="ug-contract-numbers">
                <div><span>Сумма выбранного</span><strong>${money(total)}</strong></div>
                <div><span>Возможный результат</span><strong>${range ? `${money(range.min)} — ${money(range.max)}` : "—"}</strong></div>
              </div>
              <div class="ug-contract-odds"><span>Шансы:</span>${odds}</div>
              <button class="ug-btn ug-btn-main ug-contract-btn" type="button" data-ug-action="contract-sign" ${canSign ? "" : "disabled"}>${busy ? "Сканируем…" : "Подписать контракт"}</button>
            </div>
            <div class="ug-contract-preview">${resultNode}</div>
          </div>
          ${collection("contract", new Set(ui.contractSelected))}`;
      }

      function shopView() {
        const cards = ITEMS.map((item) => {
          const owned = state.inventory.filter((entry) => entry.itemId === item.id).length;
          const canBuy = state.coins >= item.value && state.inventory.length < MAX_INVENTORY;
          return `
            <article class="ug-item-card ug-shop-card rarity-${item.rarity}" style="--item-color:${item.color}">
              <div class="ug-shop-art">${itemArt(item)}<span class="ug-rarity-chip">${esc(item.rarityLabel)}</span></div>
              <span class="ug-item-name">${esc(item.name)}</span>
              <strong class="ug-shop-price">${money(item.value)}</strong>
              <span class="ug-owned">${owned ? `В инвентаре: ${owned}` : "Нет в инвентаре"}</span>
              <button class="ug-btn ug-buy-btn" type="button" data-ug-action="buy" data-item-id="${item.id}" ${canBuy ? "" : "disabled"}>${state.coins >= item.value ? "Купить" : "Не хватает"}</button>
            </article>`;
        }).join("");
        return `
          <div class="ug-shop-head">
            <div><span class="ug-eyebrow">Витрина</span><h3>Магазин предметов</h3><p>Цена покупки совпадает с ценой продажи. Всего предметов в каталоге: ${ITEMS.length}.</p></div>
            <button class="ug-btn" type="button" data-ug-action="shop">Закрыть магазин</button>
          </div>
          <div class="ug-shop-grid">${cards}</div>
          <div class="ug-shop-footer">
            <span>Баланс: <strong>${money(state.coins)}</strong> · инвентарь: <strong>${state.inventory.length}/${MAX_INVENTORY}</strong></span>
            <button class="ug-reset" type="button" data-ug-action="reset-progress">Сбросить прогресс</button>
          </div>`;
      }

      function render() {
        if (!active) return;
        const busy = Boolean(ui.spinBusy || ui.contractBusy || ui.battle?.phase === "revealing");
        let body;
        if (ui.shopOpen) body = shopView();
        else if (ui.mode === "battle") body = battleView();
        else if (ui.mode === "contract") body = contractView();
        else body = upgradeView();

        root.innerHTML = `<div class="ug-app${busy ? " is-busy" : ""}">
          ${topbar()}
          <div class="ug-mode">${body}</div>
        </div>`;
        if (ui.shopOpen) {
          ctx.setHint("Магазин: покупай предметы за кредиты. Цена покупки равна цене продажи.");
          ctx.setControls(["24 предмета", "Мышь / касание"]);
        } else {
          ctx.setHint(HINTS[ui.mode] || HINTS.upgrade);
          ctx.setControls(FOOTER_CONTROLS[ui.mode] || FOOTER_CONTROLS.upgrade);
        }
      }

      /* ---------- События ---------- */

      function handleAction(actionEl) {
        const action = actionEl.dataset.ugAction;
        if (!action) return;
        const locked = ui.spinBusy || ui.contractBusy || ui.battle?.phase === "revealing";
        if (locked) return;

        if (action === "mode") {
          ui.mode = actionEl.dataset.mode;
          ui.shopOpen = false;
          ui.lastResult = null;
          render();
          scrollTop();
        } else if (action === "shop") {
          ui.shopOpen = !ui.shopOpen;
          render();
          scrollTop();
        } else if (action === "bonus") {
          claimBonus();
        } else if (action === "select-stake") {
          setStake(actionEl.dataset.uid);
        } else if (action === "sell") {
          sellItem(actionEl.dataset.uid);
        } else if (action === "target") {
          setTarget(actionEl.dataset.itemId);
        } else if (action === "chance") {
          choosePreset("chance", Number(actionEl.dataset.chance));
        } else if (action === "multiplier") {
          choosePreset("multiplier", Number(actionEl.dataset.mult));
        } else if (action === "chance-step") {
          stepChance(Number(actionEl.dataset.dir));
        } else if (action === "spin") {
          spinUpgrade();
        } else if (action === "battle-case") {
          ui.battleCaseId = actionEl.dataset.caseId;
          ui.battle = null;
          ui.lastResult = null;
          render();
        } else if (action === "battle-count") {
          ui.battleCount = Number(actionEl.dataset.count);
          ui.battle = null;
          ui.lastResult = null;
          render();
        } else if (action === "battle-start" || action === "battle-repeat") {
          startBattle();
        } else if (action === "battle-reset") {
          ui.battle = null;
          ui.lastResult = null;
          render();
        } else if (action === "contract-toggle") {
          toggleContract(actionEl.dataset.uid);
        } else if (action === "contract-sign") {
          signContract();
        } else if (action === "buy") {
          buyItem(actionEl.dataset.itemId);
        } else if (action === "rescue") {
          rescueInventory();
        } else if (action === "reset-progress") {
          if (!window.confirm("Сбросить весь прогресс Апгрейдера? Инвентарь, кредиты и статистика начнутся заново.")) return;
          state = defaultState();
          ui = createUi();
          save();
          render();
          ctx.toast("Прогресс сброшен. Новый старт!");
        }
      }

      root.addEventListener("click", (event) => {
        const target = event.target instanceof Element ? event.target : null;
        if (!target) return;
        const actionEl = target.closest("[data-ug-action]");
        if (!actionEl || !root.contains(actionEl)) return;
        event.preventDefault();
        handleAction(actionEl);
      }, { signal });

      root.addEventListener("input", (event) => {
        const target = event.target;
        if (!(target instanceof HTMLInputElement) || target.id !== "ugBonusRange") return;
        if (ui.spinBusy) return;
        ui.bonus = Number(target.value) || 0;
        syncUpgradeDom();
      }, { signal });

      root.addEventListener("change", (event) => {
        const target = event.target;
        if (target instanceof HTMLInputElement && target.id === "ugFast") {
          ui.fast = target.checked;
        }
      }, { signal });

      ensureUpgradeSelections();
      render();
    },
  };
})();

/* Fortschritt in localStorage. */
(function () {
  const FD = window.FD;
  const KEY = 'finisher.v1';

  const defaults = () => ({
    checkout: {}, // score -> { box, seen, right, last }
    drills: {}, // id -> { seen, right, streak, best, ms }
    weak: {}, // drillId -> { itemKey: count }
    game: { legs: 0, darts: 0, mathSeen: 0, mathRight: 0, best: null },
    days: {}, // 'YYYY-MM-DD' -> anzahl
    settings: { coMode: 'mc', coRange: 'mix', skill: 'mid', gameStart: 'finish', askEvery: 'dart', vibrate: true },
  });

  let state;
  try {
    state = Object.assign(defaults(), JSON.parse(localStorage.getItem(KEY) || '{}'));
    state.settings = Object.assign(defaults().settings, state.settings);
    state.game = Object.assign(defaults().game, state.game);
  } catch (e) {
    state = defaults();
  }

  let timer;
  function save() {
    clearTimeout(timer);
    timer = setTimeout(() => {
      try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* voll/privat */ }
    }, 100);
  }

  function today() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function tick() {
    const t = today();
    state.days[t] = (state.days[t] || 0) + 1;
    save();
  }

  function streak() {
    let n = 0;
    const d = new Date();
    if (!state.days[today()]) d.setDate(d.getDate() - 1);
    for (;;) {
      const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      if (!state.days[k]) break;
      n++;
      d.setDate(d.getDate() - 1);
    }
    return n;
  }

  function co(score) {
    return state.checkout[score] || (state.checkout[score] = { box: 0, seen: 0, right: 0, last: 0 });
  }

  /** result: 'best' | 'ok' | 'wrong' */
  function recordCheckout(score, result) {
    const c = co(score);
    c.seen++;
    c.last = Date.now();
    if (result === 'best') { c.right++; c.box = Math.min(4, c.box + 1); }
    else if (result === 'wrong') c.box = 0;
    tick();
  }

  function drill(id) {
    return state.drills[id] || (state.drills[id] = { seen: 0, right: 0, streak: 0, best: 0, ms: 0 });
  }

  function recordDrill(id, item, ok, ms) {
    const d = drill(id);
    d.seen++;
    d.ms += Math.min(ms, 60000);
    if (ok) { d.right++; d.streak++; d.best = Math.max(d.best, d.streak); }
    else d.streak = 0;
    const w = state.weak[id] || (state.weak[id] = {});
    if (!ok) w[item] = (w[item] || 0) + 2;
    else if (w[item]) { w[item]--; if (!w[item]) delete w[item]; }
    tick();
  }

  function reset() {
    const s = state.settings;
    state = defaults();
    state.settings = s;
    localStorage.setItem(KEY, JSON.stringify(state));
  }

  FD.store = {
    get state() { return state; }, save, co, recordCheckout, drill, recordDrill, streak, today, reset, tick,
  };
})();

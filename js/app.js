/* UI: Navigation, Quiz-Engine, Modi. */
(function () {
  const FD = window.FD;
  const S = FD.store;
  const $app = document.getElementById('app');
  const ROUND = 10;

  /* ---------- Helfer ---------- */
  const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const shuffle = (arr) => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
  function weighted(items, w) {
    const ws = items.map(w);
    let t = ws.reduce((a, b) => a + b, 0) * Math.random();
    for (let i = 0; i < items.length; i++) { t -= ws[i]; if (t <= 0) return items[i]; }
    return items[items.length - 1];
  }
  const buzz = (p) => { if (S.state.settings.vibrate && navigator.vibrate) navigator.vibrate(p); };
  const routeHTML = (r) => r.split(' ').map((c) => `<span class="chip ${c[0]}">${FD.label(c)}</span>`).join('');

  /* ---------- Router ---------- */
  const views = {};
  let cleanup = null;
  function go(hash) { location.hash = hash; }
  function render() {
    if (cleanup) { cleanup(); cleanup = null; }
    const [name, arg] = (location.hash.slice(1) || 'home').split('/');
    $app.innerHTML = '';
    (views[name] || views.home)(arg);
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', render);

  function header(title, back = '#home') {
    return h(`<header class="top"><a class="back" href="${back}" aria-label="Zurück">‹</a><h1>${title}</h1><span></span></header>`);
  }

  /* ---------- Home ---------- */
  views.home = () => {
    const st = S.state;
    const learned = Object.values(st.checkout).filter((c) => c.box >= 3).length;
    const todayN = st.days[S.today()] || 0;
    const streak = S.streak();
    $app.appendChild(h(`
      <div class="home">
        <div class="hero">
          <div class="logo">🎯</div>
          <div>
            <h1>Finisher</h1>
            <p class="muted">Kopfrechnen & Checkouts für Darts</p>
          </div>
        </div>
        <div class="stats-row">
          <div class="stat"><b>${streak}</b><span>Tage Serie</span></div>
          <div class="stat"><b>${todayN}</b><span>heute</span></div>
          <div class="stat"><b>${learned}/162</b><span>Finishes sicher</span></div>
        </div>
        <nav class="menu">
          <a class="card c1" href="#checkout"><span class="ic">✓</span><div><b>Checkout-Trainer</b><small>Welcher Weg checkt den Rest? Multiple Choice oder Eingabe.</small></div></a>
          <a class="card c2" href="#drills"><span class="ic">±</span><div><b>Kopfrechnen</b><small>Triples, Aufnahmen zählen, Rest rechnen, Doppel finden.</small></div></a>
          <a class="card c3" href="#game"><span class="ic">▶</span><div><b>Leg-Simulation</b><small>Zielen, Fehlwürfe, Rest selbst ausrechnen – wie am Board.</small></div></a>
          <a class="card c4" href="#table"><span class="ic">#</span><div><b>Nachschlagen</b><small>Alle Finishes 2–170 mit Weg, Fehlwurf-Plan und allen Möglichkeiten.</small></div></a>
          <a class="card c5" href="#tips"><span class="ic">i</span><div><b>Tipps</b><small>Gerade/ungerade, Lieblingsdoppel, Rechentricks.</small></div></a>
          <a class="card c6" href="#stats"><span class="ic">▤</span><div><b>Fortschritt</b><small>Was sitzt, was noch nicht.</small></div></a>
        </nav>
      </div>`));
  };

  /* ---------- Quiz-Engine (Duolingo-Stil) ---------- */
  /**
   * opts: { title, back, next(): question, total }
   * question: { kind: 'mc'|'num'|'pad', prompt, ...; check(answer) -> {ok, level, feedback, board}; record(level, ms) }
   */
  function runQuiz(opts) {
    let i = 0, correct = 0, q = null, t0 = 0, answered = false;
    const retry = [];
    const total = opts.total || ROUND;
    const root = h(`<div class="quiz"></div>`);
    root.appendChild(header(opts.title, opts.back));
    const bar = h(`<div class="progress"><div></div></div>`);
    root.appendChild(bar);
    const body = h(`<main class="qbody"></main>`);
    root.appendChild(body);
    const sheet = h(`<div class="sheet hidden"></div>`);
    root.appendChild(sheet);
    $app.appendChild(root);

    const onKey = (e) => {
      if (answered && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); nextQ(); return; }
      if (q && q.onKey) q.onKey(e);
    };
    document.addEventListener('keydown', onKey);
    cleanup = () => document.removeEventListener('keydown', onKey);

    function nextQ() {
      if (i >= total) return finish();
      answered = false;
      sheet.className = 'sheet hidden';
      bar.firstChild.style.width = (i / total) * 100 + '%';
      // falsche Fragen kommen 3 Fragen später nochmal
      const due = retry.findIndex((r) => r.at <= i);
      if (due >= 0) { q = retry.splice(due, 1)[0].q.again(); q.isRetry = true; } else q = opts.next();
      body.innerHTML = '';
      q.mount(body, submit);
      t0 = Date.now();
    }

    function submit(answer) {
      if (answered) return;
      answered = true;
      const res = q.check(answer);
      const ms = Date.now() - t0;
      q.record(res.level, ms);
      if (res.ok) { correct++; buzz(15); } else { buzz([40, 60, 40]); if (!q.isRetry) retry.push({ at: i + rnd(3, 5), q }); }
      i++;
      bar.firstChild.style.width = (i / total) * 100 + '%';
      const cls = res.ok ? (res.level === 'ok' ? 'warn' : 'good') : 'bad';
      const head = res.ok ? (res.level === 'ok' ? 'Geht – aber …' : pick(['Richtig!', 'Sauber!', 'Check!', 'Genau!'])) : 'Nicht ganz';
      sheet.className = 'sheet ' + cls;
      sheet.innerHTML = '';
      sheet.appendChild(h(`<div class="sheet-in"><h3>${head}</h3><div class="fb">${res.feedback || ''}</div><button class="btn primary next">Weiter</button></div>`));
      if (res.board) {
        const b = FD.Board.create();
        b.highlight(res.board, res.boardKind);
        const wrap = h(`<div class="mini-board"></div>`);
        wrap.appendChild(b.svg);
        sheet.querySelector('.fb').appendChild(wrap);
      }
      sheet.querySelector('.next').addEventListener('click', nextQ);
      sheet.querySelector('.next').focus({ preventScroll: true });
    }

    function finish() {
      if (cleanup) { cleanup(); cleanup = null; }
      bar.firstChild.style.width = '100%';
      sheet.className = 'sheet hidden';
      const pct = Math.round((correct / total) * 100);
      body.innerHTML = '';
      body.appendChild(h(`
        <div class="done">
          <div class="big">${pct >= 90 ? '🏆' : pct >= 60 ? '🎯' : '💪'}</div>
          <h2>${correct} von ${total} richtig</h2>
          <p class="muted">${pct >= 90 ? 'Stark! Das sitzt.' : pct >= 60 ? 'Gut – Fehler kommen in der nächsten Runde öfter dran.' : 'Dranbleiben – genau die Fehler werden jetzt öfter wiederholt.'}</p>
          <div class="row"><button class="btn primary again">Nochmal</button><a class="btn" href="${opts.back}">Fertig</a></div>
        </div>`));
      body.querySelector('.again').addEventListener('click', render);
    }

    nextQ();
  }

  /* ---------- Eingabe-Komponenten ---------- */
  function numpad(onSubmit, { prefix = '', max = 4 } = {}) {
    let val = '';
    const wrap = h(`<div class="numpad-wrap">
      <div class="answer"><span class="pre">${prefix}</span><span class="val">&nbsp;</span></div>
      <div class="numpad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button data-k="${n}">${n}</button>`).join('')}
        <button data-k="del" class="fn" aria-label="Löschen">⌫</button><button data-k="0">0</button><button data-k="ok" class="ok">OK</button></div></div>`);
    const out = wrap.querySelector('.val');
    const upd = () => { out.innerHTML = val || '&nbsp;'; };
    function press(k) {
      if (k === 'del') val = val.slice(0, -1);
      else if (k === 'ok') { if (val !== '') onSubmit(parseInt(val, 10)); return; }
      else if (val.length < max) val = (val + k).replace(/^0+(?=\d)/, '');
      upd();
    }
    wrap.querySelector('.numpad').addEventListener('click', (e) => { const k = e.target.dataset.k; if (k) press(k); });
    wrap.onKey = (e) => {
      if (/^[0-9]$/.test(e.key)) press(e.key);
      else if (e.key === 'Backspace') press('del');
      else if (e.key === 'Enter') { e.preventDefault(); press('ok'); }
    };
    return wrap;
  }

  /** Dart-Eingabe: S/D/T + Zahl. onDart(code) */
  function dartPad(onDart, { extra = '' } = {}) {
    let mult = 'S';
    const nums = [];
    for (let n = 1; n <= 20; n++) nums.push(n);
    const wrap = h(`<div class="dartpad">
      <div class="mods"><button data-m="S" class="on">Single</button><button data-m="D">Double</button><button data-m="T">Triple</button></div>
      <div class="nums">${nums.map((n) => `<button data-n="${n}">${n}</button>`).join('')}</div>
      <div class="nums last"><button data-n="25" class="bull">25 / Bull</button>${extra}</div>
    </div>`);
    const setMult = (m) => {
      mult = m;
      wrap.querySelectorAll('.mods button').forEach((b) => b.classList.toggle('on', b.dataset.m === m));
      wrap.querySelector('.bull').disabled = m === 'T';
      wrap.querySelector('.bull').textContent = m === 'D' ? 'Bull (50)' : '25 / Bull';
      wrap.classList.toggle('m-D', m === 'D');
      wrap.classList.toggle('m-T', m === 'T');
    };
    wrap.querySelector('.mods').addEventListener('click', (e) => { const m = e.target.dataset.m; if (m) setMult(mult === m ? 'S' : m); });
    wrap.addEventListener('click', (e) => {
      const n = e.target.dataset.n;
      if (!n) return;
      onDart(mult + n);
      setMult('S');
    });
    wrap.onKey = (e) => {
      const k = e.key.toLowerCase();
      if (k === 's' || k === 'd' || k === 't') setMult(k.toUpperCase());
    };
    return wrap;
  }

  /* ---------- Checkout-Trainer ---------- */
  const RANGES = {
    easy: { label: '2–40', sub: 'Ein Doppel / Single + Doppel', from: 2, to: 40 },
    mid: { label: '41–100', sub: 'Die wichtigsten 2-Dart-Finishes', from: 41, to: 100 },
    hard: { label: '101–170', sub: '3-Dart-Finishes', from: 101, to: 170 },
    mix: { label: 'Alles', sub: 'Gewichtet nach Nützlichkeit', from: 2, to: 170 },
  };

  /** Wie nützlich ist es, diesen Rest zu kennen? (kommt im Hobby-Spiel häufig vor) */
  function priority(s) {
    if (FD.BOGEYS.includes(s)) return 0.5;
    if (s <= 100) return 2.5;
    if (s <= 120) return 1.8;
    if (s <= 140) return 1.3;
    if (s <= 160) return 1;
    return 0.8;
  }
  const BOX_W = [4, 2.2, 1.3, 0.7, 0.35];

  let lastScores = [];
  function nextScore(rangeKey) {
    const r = RANGES[rangeKey];
    const block = Math.min(20, Math.floor((r.to - r.from + 1) / 2));
    const recent = lastScores.slice(0, block);
    const items = [];
    for (let s = r.from; s <= r.to; s++) if (!recent.includes(s)) items.push(s);
    const now = Date.now();
    const s = weighted(items, (x) => {
      const c = S.state.checkout[x];
      if (!c || !c.seen) return priority(x) * 6; // noch nie gesehen → stark bevorzugt
      const mins = (now - c.last) / 60000;
      const fresh = mins < 10 ? 0.2 : mins < 120 ? 0.6 : 1; // auch über Sitzungen hinweg
      return priority(x) * BOX_W[c.box] * fresh;
    });
    lastScores = [s, ...lastScores].slice(0, 20);
    return s;
  }

  function checkoutFeedback(score, extraTop = '') {
    const best = FD.ROUTES[score] ? FD.ROUTES[score][0] : null;
    if (!best) {
      return { html: `${extraTop}<p><b>${score}</b> ist eine <b>Bogey-Zahl</b> – mit 3 Darts nicht checkbar.</p><p class="tip">💡 Bogeys: 159, 162, 163, 165, 166, 168, 169. Mit der Aufnahme auf ein gutes Finish stellen.</p>`, board: null };
    }
    const alts = FD.ROUTES[score].slice(1);
    const miss = FD.missInfo(best)[0];
    let missHTML = '';
    if (miss) {
      missHTML = `<p class="miss">Fehlwurf: nur <b>${miss.hit}</b> statt ${miss.aimed} → Rest <b>${miss.rest}</b>${miss.route ? ` → ${routeHTML(miss.route)}` : miss.rest < 2 ? ' – überworfen' : ` – mit ${miss.left} Dart${miss.left > 1 ? 's' : ''} nicht checkbar`}</p>`;
    }
    const note = FD.NOTES[score] ? `<p class="tip">💡 ${FD.NOTES[score]}</p>` : `<p class="tip">💡 ${FD.autoTip(score)}</p>`;
    return {
      html: `${extraTop}<div class="route big">${routeHTML(best)}</div>
        <div class="chain">${FD.chain(score, best)}</div>
        ${alts.length ? `<p class="alts">Alternativ: ${alts.map((a) => `<span class="alt">${FD.routeLabel(a)}</span>`).join(' ')}</p>` : ''}
        ${missHTML}${note}`,
      board: FD.routeDarts(best).map((d) => d.code),
    };
  }

  function mutateRoute(route, score) {
    const ds = route.split(' ');
    for (let tries = 0; tries < 40; tries++) {
      const k = Math.floor(Math.random() * ds.length);
      const d = FD.dart(ds[k]);
      if (d.n === 25) continue;
      const copy = ds.slice();
      const kind = Math.random();
      if (kind < 0.45) {
        // Zahl knapp daneben (Rechenfehler)
        const n = d.n + pick([-3, -2, -1, 1, 2, 3]);
        if (n < 1 || n > 20) continue;
        copy[k] = d.m + n;
      } else if (kind < 0.7) {
        // Nachbarzahl auf der Scheibe
        copy[k] = d.m + pick(FD.neighbours(d.n));
      } else if (kind < 0.85 && k < ds.length - 1) {
        // Triple/Single/Doppel verwechselt
        copy[k] = pick(['S', 'D', 'T'].filter((m) => m !== d.m)) + d.n;
      } else {
        // anderes Doppel am Ende
        const n = ds.length > 1 ? rnd(1, 20) : d.n + pick([-2, -1, 1, 2]);
        if (n < 1 || n > 20) continue;
        copy[copy.length - 1] = 'D' + n;
      }
      const r = copy.join(' ');
      if (r !== route && FD.routeSum(r) !== score) return r;
    }
    return null;
  }

  function worseRoute(score, best) {
    const table = FD.ROUTES[score] || [];
    const bl = FD.routeDarts(best);
    const cands = FD.solve(score, 3).filter((r) => {
      if (table.some((t) => FD.sameRoute(t, r))) return false;
      const ds = FD.routeDarts(r);
      const last = ds[ds.length - 1];
      if (ds.length > bl.length) return ds.length === bl.length + 1 && !ds.some((d) => d.n === 25);
      if (last.n === 25 && bl[bl.length - 1].n !== 25) return true;
      if (last.n % 2 === 1 && bl[bl.length - 1].n % 2 === 0) return true;
      return false;
    });
    return cands.length ? pick(cands) : null;
  }

  function checkoutMC(score) {
    const best = FD.ROUTES[score] ? FD.ROUTES[score][0] : null;
    const opts = [];
    const seen = new Set();
    const add = (label, value, why, correct = false) => {
      if (!value || seen.has(value)) return;
      seen.add(value);
      opts.push({ label, value, why, correct });
    };
    if (best) {
      add(FD.routeLabel(best), best, '', true);
      if (score >= 150 && Math.random() < 0.5) add('Kein Finish', 'none', `${score} ist checkbar.`);
      if (Math.random() < 0.7) {
        const w = worseRoute(score, best);
        if (w) add(FD.routeLabel(w), w, FD.evaluate(score, w.split(' ')).reason);
      }
      let guard = 0;
      while (opts.length < 4 && guard++ < 40) {
        const m = mutateRoute(best, score);
        if (m) add(FD.routeLabel(m), m, `Rechnung: ${FD.routeDarts(m).map((d) => d.v).join(' + ')} = ${FD.routeSum(m)}, nicht ${score}.`);
      }
    } else {
      add('Kein Finish', 'none', '', true);
      let guard = 0;
      while (opts.length < 4 && guard++ < 40) {
        const near = score + pick([-4, -3, -2, -1, 1, 2, 4, 5, 7]);
        const r = near <= 170 ? FD.bestRoute(near, 3) : FD.bestRoute(score - pick([3, 6, 9]), 3);
        if (r && FD.routeSum(r) !== score) add(FD.routeLabel(r), r, `${FD.routeDarts(r).map((d) => d.v).join(' + ')} = ${FD.routeSum(r)}, nicht ${score}.`);
      }
    }
    shuffle(opts);
    let mountedBody;
    return {
      mount(body, submit) {
        mountedBody = body;
        body.appendChild(h(`<div class="prompt"><small>Rest</small><div class="score">${score}</div><p>Welcher Weg ist empfohlen?</p></div>`));
        const list = h(`<div class="choices"></div>`);
        opts.forEach((o, k) => {
          const b = h(`<button class="choice"><span class="key">${k + 1}</span><span>${o.value === 'none' ? 'Kein Finish' : routeHTML(o.value)}</span></button>`);
          b.addEventListener('click', () => submit(k));
          list.appendChild(b);
        });
        body.appendChild(list);
      },
      onKey(e) { const k = parseInt(e.key, 10); if (k >= 1 && k <= opts.length) mountedBody.querySelectorAll('.choice')[k - 1].click(); },
      check(k) {
        const o = opts[k];
        mountedBody.querySelectorAll('.choice').forEach((b, j) => {
          b.disabled = true;
          if (opts[j].correct) b.classList.add('right');
          else if (j === k) b.classList.add('wrong');
        });
        const top = o.correct ? '' : `<p class="yours">Deine Wahl: <b>${o.label}</b> – ${o.why}</p>`;
        const fb = checkoutFeedback(score, top);
        return { ok: o.correct, level: o.correct ? 'best' : 'wrong', feedback: fb.html, board: fb.board };
      },
      record(level) { S.recordCheckout(score, level); },
      again() { return checkoutMC(score); },
    };
  }

  function checkoutPad(score) {
    let darts = [];
    let root, submitFn;
    const bogey = !FD.ROUTES[score];
    function draw() {
      const slots = root.querySelector('.slots');
      let rest = score;
      slots.innerHTML = [0, 1, 2].map((k) => {
        const c = darts[k];
        if (c) rest -= FD.dart(c).v;
        return `<div class="slot ${c ? 'filled ' + c[0] : ''}">${c ? FD.label(c) : k + 1}</div>`;
      }).join('');
      root.querySelector('.check').disabled = !darts.length;
    }
    return {
      mount(body, submit) {
        submitFn = submit;
        root = h(`<div>
          <div class="prompt"><small>Rest</small><div class="score">${score}</div><p>Gib deinen Weg ein (max. 3 Darts).</p></div>
          <div class="slots"></div>
          <div class="row tight"><button class="btn small undo">⌫ Zurück</button><button class="btn small none">Kein Finish</button><button class="btn primary small check">Prüfen</button></div>
        </div>`);
        const pad = dartPad((code) => { if (darts.length < 3) { darts.push(code); draw(); } });
        this.onKey = (e) => {
          pad.onKey(e);
          if (e.key === 'Backspace') { darts.pop(); draw(); }
          if (e.key === 'Enter' && darts.length) submit(darts);
        };
        root.appendChild(pad);
        root.querySelector('.undo').addEventListener('click', () => { darts.pop(); draw(); });
        root.querySelector('.none').addEventListener('click', () => submit('none'));
        root.querySelector('.check').addEventListener('click', () => submit(darts));
        body.appendChild(root);
        draw();
      },
      check(input) {
        root.querySelectorAll('button').forEach((b) => (b.disabled = true));
        if (input === 'none') {
          const fb = checkoutFeedback(score, bogey ? '' : `<p class="yours">${score} ist checkbar!</p>`);
          return { ok: bogey, level: bogey ? 'best' : 'wrong', feedback: fb.html, board: fb.board };
        }
        if (bogey) {
          const fb = checkoutFeedback(score, `<p class="yours">Dein Weg: ${FD.routeLabel(input.join(' '))} = ${FD.routeSum(input.join(' '))}</p>`);
          return { ok: false, level: 'wrong', feedback: fb.html, board: fb.board };
        }
        const ev = FD.evaluate(score, input);
        const top = ev.level === 'best' ? '' : `<p class="yours">Dein Weg: <b>${FD.routeLabel(ev.route)}</b> – ${ev.reason}</p>`;
        const fb = checkoutFeedback(score, top);
        return { ok: ev.valid, level: ev.level === 'alt' ? 'best' : ev.level, feedback: fb.html, board: fb.board };
      },
      record(level) { S.recordCheckout(score, level); },
      again() { return checkoutPad(score); },
    };
  }

  views.checkout = (arg) => {
    const st = S.state.settings;
    if (arg === 'go') {
      return runQuiz({
        title: 'Checkout · ' + RANGES[st.coRange].label,
        back: '#checkout',
        next: () => { const s = nextScore(st.coRange); return st.coMode === 'mc' ? checkoutMC(s) : checkoutPad(s); },
      });
    }
    $app.appendChild(header('Checkout-Trainer'));
    const el = h(`<main class="setup">
      <h3>Bereich</h3>
      <div class="opts range">${Object.entries(RANGES).map(([k, r]) => `<button data-v="${k}" class="${st.coRange === k ? 'on' : ''}"><b>${r.label}</b><small>${r.sub}</small></button>`).join('')}</div>
      <h3>Modus</h3>
      <div class="opts mode">
        <button data-v="mc" class="${st.coMode === 'mc' ? 'on' : ''}"><b>Multiple Choice</b><small>4 Wege, einer ist der beste</small></button>
        <button data-v="pad" class="${st.coMode === 'pad' ? 'on' : ''}"><b>Eingabe</b><small>Weg selbst eintippen</small></button>
      </div>
      <p class="muted small">Häufige Reste (bis 100) kommen öfter dran. Was du falsch hast, wird wiederholt, bis es sitzt.</p>
      <a class="btn primary wide" href="#checkout/go">Los geht’s · ${ROUND} Fragen</a>
    </main>`);
    el.querySelector('.range').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { st.coRange = b.dataset.v; S.save(); render(); } });
    el.querySelector('.mode').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { st.coMode = b.dataset.v; S.save(); render(); } });
    $app.appendChild(el);
  };

  /* ---------- Kopfrechnen ---------- */
  const recentKeys = {};
  function weakPick(id, gen) {
    const w = S.state.weak[id] || {};
    const keys = Object.keys(w);
    const fresh = keys.filter((k) => !(recentKeys[id] || []).includes(k));
    if (fresh.length && Math.random() < 0.2) return pick(fresh);
    return gen();
  }

  // realistische Würfe rund um 20/19/18 …
  function realisticDart() {
    const area = pick([[20, 1, 5], [20, 1, 5], [19, 7, 3], [19, 7, 3], [18, 4, 1], [17, 2, 3], [16, 8, 7], [15, 10, 2]]);
    const n = Math.random() < 0.5 ? area[0] : pick(area);
    const r = Math.random();
    if (r < 0.28) return 'T' + n;
    if (r < 0.33) return 'D' + n;
    return 'S' + n;
  }
  // beliebiger Wurf irgendwo auf der Scheibe
  function anyDart() {
    if (Math.random() < 0.05) return Math.random() < 0.6 ? 'S25' : 'D25';
    const r = Math.random();
    return (r < 0.3 ? 'T' : r < 0.42 ? 'D' : 'S') + rnd(1, 20);
  }
  const mixDart = () => (Math.random() < 0.5 ? realisticDart() : anyDart());

  const DRILLS = {
    triple: {
      title: 'Triple & Doppel', sub: 'T17 = ? · 57 = T? · D13 = ?',
      gen() {
        const key = weakPick('triple', () => pick(['f', 'f', 'r', 'r', 'd']) + (Math.random() < 0.65 ? rnd(1, 20) : rnd(10, 20)));
        const n = +key.slice(1);
        if (key[0] === 'f') return { key, prompt: `<div class="score">T${n}</div><p>Wie viele Punkte?</p>`, answer: 3 * n, explain: `T${n} = 3 × ${n} = <b>${3 * n}</b>${n >= 10 ? `. Trick: 60 − 3 × ${20 - n} = ${3 * n}` : ''}`, board: ['T' + n] };
        if (key[0] === 'd') return { key, prompt: `<div class="score">D${n}</div><p>Wie viele Punkte?</p>`, answer: 2 * n, explain: `D${n} = 2 × ${n} = <b>${2 * n}</b>`, board: ['D' + n] };
        return { key, prompt: `<div class="score">${3 * n}</div><p>Welches Triple?</p>`, prefix: 'T', answer: n, explain: `${3 * n} ÷ 3 = <b>${n}</b> → T${n}`, board: ['T' + n] };
      },
    },
    sum: {
      title: 'Aufnahme zählen', sub: 'Drei Darts addieren',
      gen() {
        const ds = [mixDart(), mixDart(), mixDart()];
        const vals = ds.map((c) => FD.dart(c).v);
        const sum = vals.reduce((a, b) => a + b, 0);
        return { key: ds.join(' '), prompt: `<div class="darts3">${routeHTML(ds.join(' '))}</div><p>Wie viele Punkte?</p>`, answer: sum, explain: `${vals.join(' + ')} = <b>${sum}</b>`, board: ds };
      },
    },
    rest: {
      title: 'Rest rechnen', sub: 'Rest − Aufnahme',
      gen() {
        const big = Math.random() < 0.5;
        const start = big ? rnd(100, 501) : rnd(40, 170);
        let ds = Array.from({ length: big ? 3 : rnd(1, 3) }, mixDart);
        let sum = ds.reduce((a, c) => a + FD.dart(c).v, 0);
        while (ds.length && start - sum < 2) { ds.pop(); sum = ds.reduce((a, c) => a + FD.dart(c).v, 0); }
        if (!ds.length) { ds = ['S' + rnd(1, Math.min(20, start - 2))]; sum = FD.dart(ds[0]).v; }
        const rest = start - sum;
        const vals = ds.map((c) => FD.dart(c).v);
        return {
          key: start + ':' + ds.join(' '),
          prompt: `<small>Rest</small><div class="score">${start}</div><div class="darts3">${routeHTML(ds.join(' '))}</div><p>Was bleibt übrig?</p>`,
          answer: rest,
          explain: `${ds.length > 1 ? `Aufnahme: ${vals.join(' + ')} = ${sum}<br>` : ''}${FD.subTrick(start, sum)}`,
          board: ds,
        };
      },
    },
    double: {
      title: 'Doppel finden', sub: 'Rest ÷ 2 · aufs Doppel stellen',
      gen() {
        const r = Math.random();
        if (r < 0.4) {
          const s = 2 * rnd(1, 20);
          return { key: 'd' + s, prompt: `<small>Rest</small><div class="score">${s}</div><p>Welches Doppel?</p>`, prefix: 'D', answer: s / 2, explain: `${s} ÷ 2 = <b>${s / 2}</b> → D${s / 2}`, board: ['D' + s / 2] };
        }
        if (r < 0.5) {
          const s = 2 * rnd(1, 20) + 1;
          const single = pick([1, 3, 5, 7, 9, 11, 13, 15, 17, 19].filter((x) => x < s && s - x <= 40));
          return {
            key: 'o' + s + ':' + single,
            prompt: `<small>Rest</small><div class="score">${s}</div><p>Du triffst <b>S${single}</b>. Welches Doppel bleibt?</p>`,
            prefix: 'D', answer: (s - single) / 2,
            explain: `${s} − ${single} = ${s - single} → ÷ 2 = <b>${(s - single) / 2}</b>. Ungerade − ungerade = gerade.`,
            board: ['S' + single, 'D' + (s - single) / 2],
          };
        }
        const target = weighted([16, 20, 8, 12, 18, 10, 14, 4], (t) => ({ 16: 4, 20: 3, 8: 2, 12: 2 }[t] || 1));
        const s = 2 * target + rnd(1, 20);
        return {
          key: 's' + s + ':' + target,
          prompt: `<small>Rest</small><div class="score">${s}</div><p>Welche Single, damit <b>D${target}</b> (${2 * target}) bleibt?</p>`,
          prefix: 'S', answer: s - 2 * target,
          explain: `${s} − ${2 * target} = <b>${s - 2 * target}</b> → S${s - 2 * target}, dann D${target}`,
          board: ['S' + (s - 2 * target), 'D' + target],
        };
      },
    },
    twodart: {
      title: '2-Dart-Finish', sub: 'Triple + Doppel kombinieren',
      gen() {
        // frei kombiniert: beliebiges Triple + beliebiges Doppel
        const t = FD.dart('T' + (Math.random() < 0.7 ? rnd(10, 20) : rnd(1, 20)));
        const d = FD.dart(Math.random() < 0.08 ? 'D25' : 'D' + weighted(Array.from({ length: 20 }, (_, i) => i + 1), (n) => (n % 2 ? 1 : 2)));
        const s = t.v + d.v;
        const route = t.code + ' ' + d.code;
        const best = FD.bestRoute(s, 2);
        const tip = best && !FD.sameRoute(best, route) ? `<br><small>Empfohlen für ${s}: ${FD.routeLabel(best)}</small>` : '';
        if (Math.random() < 0.5) {
          return { key: 't' + route, prompt: `<small>Rest</small><div class="score">${s}</div><p>Ende auf <b>${FD.label(d.code)}</b> (${d.v}) – welches Triple vorher?</p>`, prefix: 'T', answer: t.n, explain: `${s} − ${d.v} = ${t.v} → ${t.v} ÷ 3 = <b>${t.n}</b> → ${routeHTML(route)}${tip}`, board: [t.code, d.code] };
        }
        return { key: 'd' + route, prompt: `<small>Rest</small><div class="score">${s}</div><p>Erst <b>T${t.n}</b> – welches Doppel bleibt?</p>`, prefix: d.n === 25 ? '' : 'D', answer: d.n, explain: `${FD.subTrick(s, t.v)} → ${d.v} ÷ 2 = <b>${d.n}</b> → ${routeHTML(route)}${tip}`, board: [t.code, d.code] };
      },
    },
    miss: {
      title: 'Fehlwurf', sub: 'Daneben geworfen – was bleibt?',
      gen() {
        // beliebiger Weg (auch Alternativen), Fehlwurf an beliebiger Position
        let s, route, k, ds;
        for (;;) {
          s = rnd(10, 170);
          if (!FD.ROUTES[s]) continue;
          route = pick(FD.ROUTES[s]);
          ds = route.split(' ');
          const cand = ds.map((c, i) => i).filter((i) => ds[i][0] !== 'S' && FD.dart(ds[i]).n !== 25);
          if (!cand.length) continue;
          k = pick(cand);
          break;
        }
        const aimed = FD.dart(ds[k]);
        const before = ds.slice(0, k).reduce((a, c) => a + FD.dart(c).v, 0);
        const r = Math.random();
        const hit = r < 0.6 ? 'S' + aimed.n : r < 0.85 ? 'S' + pick(FD.neighbours(aimed.n)) : aimed.m + pick(FD.neighbours(aimed.n));
        const hv = FD.dart(hit).v;
        const now = s - before;
        const rest = now - hv;
        if (rest < 2) return this.gen();
        const left = ds.length - k - 1;
        const next = left ? FD.bestRoute(rest, left) : null;
        const pre = k ? `Schon geworfen: ${routeHTML(ds.slice(0, k).join(' '))} → Rest ${now}<br>` : '';
        return {
          key: 'm' + s + route + k + hit,
          prompt: `<small>Rest</small><div class="score">${s}</div><p>Plan: ${routeHTML(route)}<br>${pre}Statt <b>${FD.label(aimed.code)}</b> triffst du <b>${FD.label(hit)}</b>. Rest?</p>`,
          answer: rest,
          explain: `${FD.subTrick(now, hv)}${left ? (next ? ` → weiter mit ${routeHTML(next)}` : ` → mit ${left} Dart${left > 1 ? 's' : ''} kein Finish mehr`) : ' → nächste Aufnahme'}`,
          board: ds.slice(0, k).concat(hit),
        };
      },
    },
  };

  function drillQuestion(id, given) {
    let d = given;
    if (!d) {
      const rec = recentKeys[id] || (recentKeys[id] = []);
      for (let k = 0; k < 25; k++) { d = DRILLS[id].gen(); if (!rec.includes(d.key)) break; }
      rec.unshift(d.key);
      rec.length = Math.min(rec.length, 25);
    }
    let pad;
    return {
      mount(body, submit) {
        body.appendChild(h(`<div class="prompt">${d.prompt}</div>`));
        pad = numpad(submit, { prefix: d.prefix || '' });
        body.appendChild(pad);
      },
      onKey(e) { pad.onKey(e); },
      check(v) {
        const ok = v === d.answer;
        return {
          ok, level: ok ? 'best' : 'wrong',
          feedback: `${ok ? '' : `<p class="yours">Deine Antwort: ${d.prefix || ''}${v} – richtig ist <b>${d.prefix || ''}${d.answer}</b></p>`}<div class="chain">${d.explain}</div>`,
          board: d.board,
        };
      },
      record(level, ms) { S.recordDrill(id, d.key, level === 'best', ms); },
      again() { return drillQuestion(id, d); },
    };
  }

  views.drills = (arg) => {
    if (arg && (DRILLS[arg] || arg === 'mix')) {
      const ids = Object.keys(DRILLS);
      return runQuiz({
        title: arg === 'mix' ? 'Kopfrechnen · Mix' : DRILLS[arg].title,
        back: '#drills',
        next: () => { const id = arg === 'mix' ? pick(ids) : arg; return drillQuestion(id); },
      });
    }
    $app.appendChild(header('Kopfrechnen'));
    const list = Object.entries(DRILLS).map(([id, d]) => {
      const st = S.state.drills[id];
      const acc = st && st.seen ? Math.round((st.right / st.seen) * 100) + '%' : '–';
      const tm = st && st.seen ? (st.ms / st.seen / 1000).toFixed(1) + ' s' : '';
      return `<a class="card" href="#drills/${id}"><div><b>${d.title}</b><small>${d.sub}</small></div><span class="acc">${acc}<small>${tm}</small></span></a>`;
    }).join('');
    $app.appendChild(h(`<main class="setup"><nav class="menu">${list}<a class="card c1" href="#drills/mix"><div><b>Mix</b><small>Alles durcheinander</small></div><span class="acc">▶</span></a></nav>
      <p class="muted small">Tipp: Nicht schriftlich rechnen – runde auf Zehner und korrigiere (− 57 = − 60 + 3). Antwortzeit wird mitgemessen.</p></main>`));
  };

  /* ---------- Leg-Simulation ---------- */
  const SKILL = {
    low: { label: 'Anfänger', T: 0.12, D: 0.15, S: 0.75, B: 0.08 },
    mid: { label: 'Fortgeschritten', T: 0.25, D: 0.28, S: 0.85, B: 0.15 },
    pro: { label: 'Profi', T: 0.45, D: 0.42, S: 0.95, B: 0.3 },
  };

  function throwAt(code, skill) {
    const p = SKILL[skill];
    const d = FD.dart(code);
    const r = Math.random();
    if (d.n === 25) {
      if (d.m === 'D') return r < p.B ? 'D25' : r < p.B + 0.4 ? 'S25' : 'S' + pick(FD.ORDER);
      return r < p.B * 2.5 ? 'S25' : r < p.B * 2.5 + 0.1 ? 'D25' : 'S' + pick(FD.ORDER);
    }
    const nb = () => pick(FD.neighbours(d.n));
    if (d.m === 'T') return r < p.T ? code : r < p.T + (1 - p.T) * 0.75 ? 'S' + d.n : (Math.random() < 0.3 ? 'T' : 'S') + nb();
    if (d.m === 'D') return r < p.D ? code : r < p.D + (1 - p.D) * 0.45 ? 'S' + d.n : r < p.D + (1 - p.D) * 0.9 ? 'M' : 'D' + nb();
    return r < p.S ? code : r < p.S + (1 - p.S) * 0.8 ? 'S' + nb() : (Math.random() < 0.5 ? 'T' : 'D') + d.n;
  }

  views.game = (arg) => {
    const st = S.state.settings;
    if (arg !== 'go') {
      $app.appendChild(header('Leg-Simulation'));
      const el = h(`<main class="setup">
        <p class="muted">Du wählst, wohin du zielst. Die App „wirft“ – mit realistischen Fehlwürfen. Danach rechnest du den Rest selbst aus.</p>
        <h3>Start</h3>
        <div class="opts start">
          <button data-v="finish" class="${st.gameStart === 'finish' ? 'on' : ''}"><b>Finish</b><small>Zufälliger Rest 41–170</small></button>
          <button data-v="301" class="${st.gameStart === '301' ? 'on' : ''}"><b>301</b><small>Kurzes Leg</small></button>
          <button data-v="501" class="${st.gameStart === '501' ? 'on' : ''}"><b>501</b><small>Ganzes Leg</small></button>
        </div>
        <h3>Trefferquote</h3>
        <div class="opts skill">${Object.entries(SKILL).map(([k, s]) => `<button data-v="${k}" class="${st.skill === k ? 'on' : ''}"><b>${s.label}</b><small>Triple ${Math.round(s.T * 100)}% · Doppel ${Math.round(s.D * 100)}%</small></button>`).join('')}</div>
        <h3>Rest abfragen</h3>
        <div class="opts ask">
          <button data-v="dart" class="${st.askEvery === 'dart' ? 'on' : ''}"><b>Nach jedem Dart</b><small>Einfacher</small></button>
          <button data-v="visit" class="${st.askEvery === 'visit' ? 'on' : ''}"><b>Nach der Aufnahme</b><small>Drei Darts zusammenrechnen</small></button>
        </div>
        <a class="btn primary wide" href="#game/go">Leg starten</a>
      </main>`);
      const bind = (sel, key) => el.querySelector(sel).addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { st[key] = b.dataset.v; S.save(); render(); } });
      bind('.start', 'gameStart'); bind('.skill', 'skill'); bind('.ask', 'askEvery');
      $app.appendChild(el);
      return;
    }

    const start = st.gameStart === 'finish' ? weighted(Array.from({ length: 130 }, (_, i) => i + 41).filter((s) => !FD.BOGEYS.includes(s)), priority) : +st.gameStart;
    const g = { rest: start, turnStart: start, dartsLeft: 3, visit: [], total: 0, mathSeen: 0, mathRight: 0, phase: 'aim', known: start, log: [] };

    const root = h(`<div class="game"></div>`);
    root.appendChild(header('Leg · Start ' + start, '#game'));
    const main = h(`<main class="gbody">
      <div class="gtop">
        <div class="prompt"><small>Rest</small><div class="score gscore"></div><div class="dl"></div></div>
        <div class="visit slots"></div>
      </div>
      <div class="msg"></div>
      <div class="board-wrap"></div>
      <div class="ctrl"></div>
      <div class="row tight"><button class="btn small hint">💡 Tipp</button><span class="muted small mstat"></span></div>
    </main>`);
    root.appendChild(main);
    $app.appendChild(root);
    const board = FD.Board.create({ onTap: (code) => { if (g.phase === 'aim') aim(code); } });
    main.querySelector('.board-wrap').appendChild(board.svg);

    const $score = main.querySelector('.gscore');
    const $dl = main.querySelector('.dl');
    const $visit = main.querySelector('.visit');
    const $msg = main.querySelector('.msg');
    const $ctrl = main.querySelector('.ctrl');
    const $mstat = main.querySelector('.mstat');
    let keyHandler = null;
    const onKey = (e) => keyHandler && keyHandler(e);
    document.addEventListener('keydown', onKey);
    cleanup = () => document.removeEventListener('keydown', onKey);

    function drawTop() {
      $score.textContent = g.known;
      $dl.innerHTML = '●'.repeat(g.dartsLeft) + '<span class="used">' + '●'.repeat(3 - g.dartsLeft) + '</span>';
      $visit.innerHTML = [0, 1, 2].map((k) => {
        const v = g.visit[k];
        if (!v) return `<div class="slot">${k + 1}</div>`;
        return `<div class="slot filled ${v.hit[0]}"><small>${FD.label(v.aim)}</small>${FD.label(v.hit)}</div>`;
      }).join('');
      $mstat.textContent = g.mathSeen ? `Rechnen: ${g.mathRight}/${g.mathSeen} richtig` : '';
    }

    function setMsg(html, cls = '') { $msg.className = 'msg ' + cls; $msg.innerHTML = html; }

    function aimPhase() {
      g.phase = 'aim';
      drawTop();
      $ctrl.innerHTML = '';
      const pad = dartPad(aim);
      $ctrl.appendChild(pad);
      keyHandler = pad.onKey;
      if (!g.visit.length) setMsg(g.rest <= 170 && !FD.BOGEYS.includes(g.rest) ? 'Dein Rest ist checkbar – wohin zielst du?' : g.rest <= 170 ? `${g.rest} ist eine Bogey-Zahl – stell dich auf ein Finish.` : 'Punkte machen! Wohin zielst du?');
    }

    function aim(code) {
      const hit = throwAt(code, st.skill);
      const v = FD.dart(hit).v;
      g.total++;
      g.dartsLeft--;
      const before = g.rest;
      const after = before - v;
      g.visit.push({ aim: code, hit, v });
      board.highlight(g.visit.map((x) => x.hit), 'hit');
      const bust = after < 0 || after === 1 || (after === 0 && FD.dart(hit).m !== 'D');
      if (after === 0 && !bust) {
        g.rest = 0; g.known = 0; drawTop();
        return win(hit);
      }
      if (bust) {
        g.rest = g.turnStart; g.known = g.turnStart;
        buzz([60, 40, 60]);
        setMsg(`<b>${FD.label(hit)}</b> – <b>Überworfen!</b> ${after === 1 ? 'Rest 1 geht nicht.' : after === 0 ? 'Rest 0, aber kein Doppel.' : 'Zu viel.'} Zurück auf ${g.turnStart}.`, 'bad');
        return endTurn(true);
      }
      g.rest = after;
      const hitTxt = hit === code ? `Treffer: <b>${FD.label(hit)}</b> (${v})` : `Gezielt ${FD.label(code)}, getroffen: <b>${FD.label(hit)}</b> (${v})`;
      if (st.askEvery === 'dart' || g.dartsLeft === 0) {
        ask(hitTxt, g.dartsLeft === 0);
      } else {
        setMsg(hitTxt + ' – weiter, Rest wird nach der Aufnahme abgefragt.');
        drawTop();
      }
    }

    function ask(hitTxt, turnOver) {
      g.phase = 'ask';
      drawTop();
      setMsg(`${hitTxt}<br>Wie viel bleibt übrig?`);
      $ctrl.innerHTML = '';
      const pad = numpad((val) => {
        g.mathSeen++;
        S.state.game.mathSeen++;
        const sumVisit = g.visit.reduce((a, x) => a + x.v, 0);
        const from = st.askEvery === 'dart' ? g.known : g.turnStart;
        const used = st.askEvery === 'dart' ? g.visit[g.visit.length - 1].v : sumVisit;
        if (val === g.rest) {
          g.mathRight++; S.state.game.mathRight++; buzz(15);
          setMsg(`✓ Richtig: ${g.rest}`, 'good');
        } else {
          buzz([40, 60, 40]);
          setMsg(`✗ ${val} ist falsch. ${FD.subTrick(from, used)}`, 'bad');
        }
        S.tick();
        g.known = g.rest;
        if (turnOver) endTurn(false); else aimPhase();
        drawTop();
      });
      $ctrl.appendChild(pad);
      keyHandler = pad.onKey;
    }

    function endTurn() {
      g.phase = 'next';
      drawTop();
      $ctrl.innerHTML = '';
      const b = h(`<button class="btn primary wide">Nächste Aufnahme</button>`);
      b.addEventListener('click', () => {
        g.visit = []; g.dartsLeft = 3; g.turnStart = g.rest; g.known = g.rest;
        board.clear();
        aimPhase();
      });
      $ctrl.appendChild(b);
      keyHandler = (e) => { if (e.key === 'Enter') { e.preventDefault(); b.click(); } };
      b.focus({ preventScroll: true });
    }

    function win(hit) {
      g.phase = 'done';
      const gs = S.state.game;
      gs.legs++; gs.darts += g.total;
      S.tick();
      buzz([30, 30, 30, 30, 80]);
      setMsg(`🎯 <b>Check mit ${FD.label(hit)}!</b> ${g.total} Darts. Rechnen: ${g.mathRight}/${g.mathSeen} richtig.`, 'good');
      $ctrl.innerHTML = '';
      const row = h(`<div class="row"><a class="btn primary" href="#game/go">Neues Leg</a><a class="btn" href="#game">Einstellungen</a></div>`);
      row.querySelector('.primary').addEventListener('click', (e) => { e.preventDefault(); render(); });
      $ctrl.appendChild(row);
      keyHandler = null;
    }

    main.querySelector('.hint').addEventListener('click', () => {
      const dl = g.phase === 'next' || g.phase === 'done' ? 3 : g.dartsLeft;
      const r = g.known <= 170 ? FD.bestRoute(g.known, dl) : null;
      if (g.phase === 'ask') { setMsg($msg.innerHTML.split('<p class="tip">')[0] + '<p class="tip">Erst rechnen, dann gibt’s Tipps 😉</p>'); return; }
      if (r) { setMsg(`Empfohlen mit ${dl} Dart${dl > 1 ? 's' : ''}: ${routeHTML(r)}<div class="chain">${FD.chain(g.known, r)}</div>`); board.highlight(FD.routeDarts(r).map((d) => d.code), 'route'); }
      else if (g.known > 170) setMsg(`Über 170: auf T20 (oder T19) gehen. Ziel: auf ein gutes Finish kommen – nicht auf ${FD.BOGEYS.join(', ')}.`);
      else {
        const setups = [];
        for (const c of ['T20', 'T19', 'T18', 'S20', 'S19']) { const left = g.known - FD.dart(c).v; if (left >= 2 && FD.bestRoute(left, 3) && left <= 100) setups.push(`${FD.label(c)} → ${left}`); }
        setMsg(`Mit ${dl} Dart${dl > 1 ? 's' : ''} kein Finish. Stell dich auf: ${setups.slice(0, 3).join(' · ') || 'ein gutes Doppel (32/40)'}`);
      }
    });

    aimPhase();
  };

  /* ---------- Nachschlagen ---------- */
  views.table = (arg) => {
    $app.appendChild(header('Nachschlagen'));
    const score = Math.max(2, Math.min(170, parseInt(arg, 10) || 81));
    const main = h(`<main class="lookup">
      <div class="lk-top">
        <button class="btn small step" data-d="-1">−</button>
        <input type="number" inputmode="numeric" min="2" max="170" value="${score}" aria-label="Rest">
        <button class="btn small step" data-d="1">+</button>
      </div>
      <div class="lk-body"></div>
      <h3>Alle Reste</h3>
      <div class="grid"></div>
    </main>`);
    $app.appendChild(main);
    const input = main.querySelector('input');
    const body = main.querySelector('.lk-body');
    const board = FD.Board.create();

    function show(s) {
      s = Math.max(2, Math.min(170, s || 2));
      input.value = s;
      history.replaceState(null, '', '#table/' + s);
      const fb = checkoutFeedback(s);
      const all = FD.solve(s, 3);
      const by = [1, 2, 3].map((n) => all.filter((r) => r.split(' ').length === n).length);
      const sorted = all.slice().sort((a, b) => FD.routeCost(a) - FD.routeCost(b));
      body.innerHTML = `<div class="fb">${fb.html}</div>
        <div class="board-wrap"></div>
        <details class="allr"><summary>Alle ${all.length} möglichen Wege (${by[0]}× 1 Dart, ${by[1]}× 2 Darts, ${by[2]}× 3 Darts)</summary>
        <div class="allr-list">${sorted.slice(0, 120).map((r) => `<span>${FD.routeLabel(r)}</span>`).join('')}${sorted.length > 120 ? `<span class="muted">… und ${sorted.length - 120} weitere</span>` : ''}</div></details>`;
      body.querySelector('.board-wrap').appendChild(board.svg);
      if (fb.board) board.highlight(fb.board); else board.clear();
      main.querySelectorAll('.grid button').forEach((b) => b.classList.toggle('sel', +b.dataset.s === s));
    }

    const grid = main.querySelector('.grid');
    for (let s = 2; s <= 170; s++) {
      const c = S.state.checkout[s];
      const b = h(`<button data-s="${s}" class="cell box${c ? c.box : 'n'} ${FD.BOGEYS.includes(s) ? 'bogey' : ''}">${s}</button>`);
      grid.appendChild(b);
    }
    grid.addEventListener('click', (e) => { const s = +e.target.dataset.s; if (s) { show(s); window.scrollTo({ top: 0, behavior: 'smooth' }); } });
    input.addEventListener('input', () => { const v = parseInt(input.value, 10); if (v >= 2 && v <= 170) show(v); });
    main.querySelectorAll('.step').forEach((b) => b.addEventListener('click', () => show(parseInt(input.value, 10) + +b.dataset.d)));
    show(score);
  };

  /* ---------- Tipps ---------- */
  views.tips = () => {
    $app.appendChild(header('Tipps'));
    const main = h(`<main class="tips">${FD.TIPS.map((sec, i) => `
      <details ${i < 2 ? 'open' : ''}><summary>${sec.title}</summary><ul>${sec.items.map((t) => `<li>${t}</li>`).join('')}</ul></details>`).join('')}
      <details><summary>Triple-Tabelle</summary><div class="ttable">${Array.from({ length: 20 }, (_, i) => 20 - i).map((n) => `<div><b>T${n}</b>${3 * n}</div>`).join('')}</div></details>
      <details><summary>Nachbarzahlen</summary><div class="nb-board"></div><p class="muted small">Im Uhrzeigersinn: ${FD.ORDER.join(' · ')}</p></details>
      <p class="muted small">Empfohlene Wege nach <a href="https://www.dartcoach.de/dart-checkout" target="_blank" rel="noopener">dartcoach.de</a>.</p>
    </main>`);
    main.querySelector('.nb-board').appendChild(FD.Board.create().svg);
    $app.appendChild(main);
  };

  /* ---------- Fortschritt ---------- */
  views.stats = () => {
    $app.appendChild(header('Fortschritt'));
    const st = S.state;
    const cos = Object.values(st.checkout);
    const seen = cos.reduce((a, c) => a + c.seen, 0);
    const right = cos.reduce((a, c) => a + c.right, 0);
    const boxes = [0, 0, 0, 0, 0];
    for (let s = 2; s <= 170; s++) { if (FD.BOGEYS.includes(s)) continue; const c = st.checkout[s]; if (c) boxes[c.box]++; }
    const unseen = 162 - boxes.reduce((a, b) => a + b, 0);
    const drills = Object.entries(DRILLS).map(([id, d]) => {
      const x = st.drills[id];
      if (!x || !x.seen) return `<tr><td>${d.title}</td><td colspan="3" class="muted">noch nicht geübt</td></tr>`;
      return `<tr><td>${d.title}</td><td>${Math.round((x.right / x.seen) * 100)}%</td><td>${(x.ms / x.seen / 1000).toFixed(1)} s</td><td>${x.best}</td></tr>`;
    }).join('');
    const gm = st.game;
    const main = h(`<main class="statsv">
      <h3>Checkouts</h3>
      <div class="boxes">
        <div><b>${unseen}</b><span>neu</span></div>
        <div class="b0"><b>${boxes[0]}</b><span>üben</span></div>
        <div class="b1"><b>${boxes[1] + boxes[2]}</b><span>wird</span></div>
        <div class="b3"><b>${boxes[3] + boxes[4]}</b><span>sitzt</span></div>
      </div>
      <p class="muted small">${seen} Antworten, ${seen ? Math.round((right / seen) * 100) : 0}% optimal. Tippe auf einen Rest zum Nachschlagen.</p>
      <div class="grid">${Array.from({ length: 169 }, (_, i) => i + 2).map((s) => { const c = st.checkout[s]; return `<a href="#table/${s}" class="cell box${c ? c.box : 'n'} ${FD.BOGEYS.includes(s) ? 'bogey' : ''}">${s}</a>`; }).join('')}</div>
      <h3>Kopfrechnen</h3>
      <table class="tbl"><tr><th></th><th>Quote</th><th>Ø Zeit</th><th>Serie</th></tr>${drills}</table>
      <h3>Leg-Simulation</h3>
      <p>${gm.legs} Legs · ${gm.legs ? (gm.darts / gm.legs).toFixed(1) : '–'} Darts/Leg · Rest richtig gerechnet: ${gm.mathSeen ? Math.round((gm.mathRight / gm.mathSeen) * 100) + '%' : '–'}</p>
      <h3>Einstellungen</h3>
      <label class="toggle"><input type="checkbox" ${st.settings.vibrate ? 'checked' : ''}> Vibration bei Antworten</label>
      <button class="btn danger wide reset">Fortschritt zurücksetzen</button>
    </main>`);
    main.querySelector('.toggle input').addEventListener('change', (e) => { st.settings.vibrate = e.target.checked; S.save(); });
    main.querySelector('.reset').addEventListener('click', () => { if (confirm('Wirklich den gesamten Fortschritt löschen?')) { S.reset(); render(); } });
    $app.appendChild(main);
  };

  render();

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();

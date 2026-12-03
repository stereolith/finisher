/* Dart-Logik: Parsen, Werte, Solver, Bewertung, Erklärungen. */
(function () {
  const FD = window.FD;

  FD.ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];

  const MULT = { S: 1, D: 2, T: 3 };

  function dart(code) {
    if (code === '0' || code === 'M') return { m: 'M', n: 0, v: 0, code: 'M' };
    const m = code[0];
    const n = parseInt(code.slice(1), 10);
    return { m, n, v: MULT[m] * n, code: m + n };
  }

  function label(code) {
    const d = typeof code === 'string' ? dart(code) : code;
    if (d.m === 'M') return 'Miss';
    if (d.n === 25) return d.m === 'D' ? 'Bull' : '25';
    return d.m + d.n;
  }

  function routeDarts(route) {
    return route.trim().split(/\s+/).map(dart);
  }

  function routeSum(route) {
    return routeDarts(route).reduce((a, d) => a + d.v, 0);
  }

  function routeLabel(route) {
    return route.trim().split(/\s+/).map(label).join(' · ');
  }

  // Tabelle parsen
  FD.ROUTES = {};
  FD.ROUTE_TEXT.trim().split('\n').forEach((line) => {
    const [s, rest] = line.split(':');
    FD.ROUTES[+s] = rest.split('|').map((r) => r.trim());
  });

  // Alle möglichen Würfe
  const ALL = [];
  for (let n = 1; n <= 20; n++) ALL.push('S' + n, 'D' + n, 'T' + n);
  ALL.push('S25', 'D25');
  const DOUBLES = ALL.filter((c) => c[0] === 'D');

  const solveCache = {};
  /** Alle Checkout-Wege für score mit max. maxDarts Darts (Reihenfolge der Setup-Darts egal). */
  function solve(score, maxDarts = 3) {
    const key = score + ':' + maxDarts;
    if (solveCache[key]) return solveCache[key];
    const out = [];
    for (const d of DOUBLES) {
      const dv = dart(d).v;
      if (dv === score) out.push(d);
      if (maxDarts >= 2) {
        for (const a of ALL) {
          if (dart(a).v + dv === score) out.push(a + ' ' + d);
        }
      }
      if (maxDarts >= 3) {
        for (let i = 0; i < ALL.length; i++) {
          for (let j = i; j < ALL.length; j++) {
            if (dart(ALL[i]).v + dart(ALL[j]).v + dv === score) {
              // größeren Dart zuerst
              const [x, y] = dart(ALL[i]).v >= dart(ALL[j]).v ? [ALL[i], ALL[j]] : [ALL[j], ALL[i]];
              out.push(x + ' ' + y + ' ' + d);
            }
          }
        }
      }
    }
    solveCache[key] = out;
    return out;
  }

  function doubleRank(n) {
    if (n === 25) return -1;
    return FD.DOUBLE_RANK[n] ?? 0;
  }

  /** Heuristische „Schwierigkeit“ eines Wegs (kleiner = besser). Nur als Fallback. */
  function routeCost(route) {
    const ds = routeDarts(route);
    const last = ds[ds.length - 1];
    let c = ds.length * 1.2;
    c += (4 - doubleRank(last.n)) * 0.9;
    if (last.n === 1) c += 2;
    ds.slice(0, -1).forEach((d) => {
      if (d.m === 'T') c += d.n >= 17 ? 0.6 : 1;
      if (d.m === 'D') c += 2.5;
      if (d.n === 25) c += 2.5;
      if (d.m === 'S' && d.n === 1) c += 0.2;
    });
    return c;
  }

  /** Empfohlener Weg für score mit höchstens darts Darts (oder null). */
  function bestRoute(score, darts = 3) {
    if (score < 2 || score > 170) return null;
    const t = FD.ROUTES[score];
    if (t) {
      const fit = t.find((r) => routeDarts(r).length <= darts);
      if (fit) return fit;
    }
    const all = solve(score, darts);
    if (!all.length) return null;
    return all.slice().sort((a, b) => routeCost(a) - routeCost(b))[0];
  }

  function isBogey(score) {
    return score >= 2 && score <= 170 && solve(score, 3).length === 0;
  }

  function sameRoute(a, b) {
    const A = a.trim().split(/\s+/);
    const B = b.trim().split(/\s+/);
    if (A.length !== B.length) return false;
    if (A[A.length - 1] !== B[B.length - 1]) return false;
    return A.slice(0, -1).sort().join() === B.slice(0, -1).sort().join();
  }

  /** Bewertet einen eingegebenen Weg. */
  function evaluate(score, codes) {
    const route = codes.join(' ');
    const ds = codes.map(dart);
    const sum = ds.reduce((a, d) => a + d.v, 0);
    const last = ds[ds.length - 1];
    const table = FD.ROUTES[score] || [];
    const res = { route, sum, valid: false, level: 'wrong', reason: '' };
    // Prüfen, ob unterwegs schon gecheckt/überworfen wurde
    let rest = score;
    for (let i = 0; i < ds.length; i++) {
      rest -= ds[i].v;
      if (i < ds.length - 1 && (rest < 2)) {
        res.reason = rest === 0 ? `Nach Dart ${i + 1} ist der Rest schon 0 – ohne Doppel = überworfen.` : `Nach Dart ${i + 1} ist der Rest ${rest} – überworfen.`;
        return res;
      }
    }
    if (sum !== score) {
      res.reason = `${ds.map((d) => d.v).join(' + ')} = ${sum}, nicht ${score}.`;
      return res;
    }
    if (last.m !== 'D') {
      res.reason = 'Der letzte Dart muss ein Doppel sein.';
      return res;
    }
    res.valid = true;
    if (table[0] && sameRoute(table[0], route)) {
      res.level = 'best';
    } else if (table.some((r) => sameRoute(r, route))) {
      res.level = 'alt';
      res.reason = 'Auch ein empfohlener Weg.';
    } else {
      res.level = 'ok';
      res.reason = whyWorse(score, route, table[0]);
    }
    return res;
  }

  function whyWorse(score, route, best) {
    if (!best) return 'Geht – aber es gibt einen sichereren Weg.';
    const r = routeDarts(route);
    const b = routeDarts(best);
    const rl = r[r.length - 1];
    const bl = b[b.length - 1];
    if (r.length > b.length) return `Geht, braucht aber ${r.length} statt ${b.length} Darts.`;
    if (rl.n === 25 && bl.n !== 25) return 'Geht, aber das Bull ist schwer zu treffen.';
    if (r.slice(0, -1).some((d) => d.n === 25) && !b.slice(0, -1).some((d) => d.n === 25)) return 'Geht, aber das Bull als Setup ist riskant.';
    if (rl.n % 2 === 1 && bl.n % 2 === 0) return `Geht, endet aber auf dem ungeraden Doppel D${rl.n} – eine Single lässt dort einen ungeraden Rest.`;
    if (doubleRank(rl.n) < doubleRank(bl.n)) return `Geht, aber D${bl.n} ist das bessere Doppel als D${rl.n}.`;
    const miss = missInfo(route);
    const bmiss = missInfo(best);
    if (miss.some((m) => !m.route) && !bmiss.some((m) => !m.route)) return 'Geht, aber bei einem Fehlwurf (Single statt Triple) bleibt kein Finish.';
    return 'Geht – der empfohlene Weg ist aber sicherer bzw. gebräuchlicher.';
  }

  /** Was passiert, wenn ein Triple/Doppel im Setup nur als Single trifft? */
  function missInfo(route) {
    const ds = routeDarts(route);
    const score = ds.reduce((a, d) => a + d.v, 0);
    const out = [];
    let before = 0;
    for (let i = 0; i < ds.length - 1; i++) {
      const d = ds[i];
      if (d.m === 'T' || d.m === 'D') {
        const rest = score - before - d.n;
        const left = ds.length - i - 1;
        const r = rest >= 2 ? bestRoute(rest, left) : null;
        out.push({ index: i, hit: (d.n === 25 ? '25' : 'S' + d.n), aimed: label(d.code), rest, left, route: r });
        break; // nur der erste Fehlwurf ist interessant
      }
      before += d.v;
    }
    return out;
  }

  /** Rechenweg als HTML: 121 − 60 (T20) = 61 → … */
  function chain(score, route) {
    const ds = routeDarts(route);
    let rest = score;
    const parts = [];
    ds.forEach((d, i) => {
      const next = rest - d.v;
      if (i === ds.length - 1) {
        parts.push(`<span class="ch-step"><b>${label(d.code)}</b> = ${d.v} ✓</span>`);
      } else {
        parts.push(`<span class="ch-step">${rest} − ${d.v} <small>(${label(d.code)})</small> = <b>${next}</b></span>`);
      }
      rest = next;
    });
    return parts.join('<span class="ch-arrow">→</span>');
  }

  /** Allgemeiner Hinweis zum Rest. */
  function autoTip(score) {
    if (FD.BOGEYS.includes(score)) return 'Bogey-Zahl: mit 3 Darts nicht checkbar. Stell dich auf ein gutes Finish (z. B. unter 100 oder 32/40).';
    if (score <= 40 && score % 2 === 0) return `Gerade bis 40 → direkt aufs Doppel: ${score} ÷ 2 = ${score / 2}.`;
    if (score === 50) return 'Bull = 50 – aber eine Single + Doppel ist meist sicherer.';
    if (score < 40 && score % 2 === 1) return 'Ungerade → erst eine ungerade Single, damit ein gerades Doppel bleibt.';
    if (score <= 60) {
      const parts = [];
      if (score - 32 <= 20) parts.push(`${score} − 32 = ${score - 32} (→ S${score - 32} + D16)`);
      if (score - 40 >= 1) parts.push(`${score} − 40 = ${score - 40} (→ S${score - 40} + D20)`);
      return `41–60: erst eine Single, dann das Doppel. ${parts.join(' · ')}.`;
    }
    if (score <= 100) return score % 2 === 1 ? 'Ungerader Rest → ungerades Triple (T19, T17, T15 …), dann bleibt ein gerades Doppel.' : 'Gerader Rest → gerades Triple (T20, T18, T16 …), dann bleibt ein gerades Doppel.';
    if (score <= 110) return 'Bis 110 geht es theoretisch mit 2 Darts (T20 + Bull) – sicherer ist Triple, Single, Doppel.';
    return 'Erster Dart so wählen, dass auch eine Single noch ein 2-Dart-Finish lässt.';
  }

  /** Subtraktions-Trick als Text. */
  function subTrick(a, b) {
    if (b <= 10) return `${a} − ${b} = ${a - b}`;
    const ones = b % 10;
    if (ones >= 6) {
      const up = b + (10 - ones);
      return `${a} − ${up} + ${10 - ones} = ${a - up} + ${10 - ones} = ${a - b}`;
    }
    const tens = b - ones;
    if (!ones) return `${a} − ${b} = ${a - b}`;
    return `${a} − ${tens} − ${ones} = ${a - tens} − ${ones} = ${a - b}`;
  }

  function neighbours(n) {
    const i = FD.ORDER.indexOf(n);
    if (i < 0) return [];
    return [FD.ORDER[(i + 19) % 20], FD.ORDER[(i + 1) % 20]];
  }

  Object.assign(FD, {
    ALL, dart, label, routeDarts, routeSum, routeLabel, solve, bestRoute, routeCost,
    isBogey, sameRoute, evaluate, missInfo, chain, autoTip, subTrick, neighbours, doubleRank,
  });
})();

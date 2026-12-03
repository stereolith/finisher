/* Schematische Dartscheibe als SVG. */
(function () {
  const FD = window.FD;
  const R = { bull: 7, outerBull: 16, tripleIn: 99, tripleOut: 109, doubleIn: 160, doubleOut: 170, num: 190 };
  const NS = 'http://www.w3.org/2000/svg';

  function polar(r, deg) {
    const a = ((deg - 90) * Math.PI) / 180;
    return [r * Math.cos(a), r * Math.sin(a)];
  }

  function sector(r1, r2, a1, a2) {
    const [x1, y1] = polar(r2, a1);
    const [x2, y2] = polar(r2, a2);
    const [x3, y3] = polar(r1, a2);
    const [x4, y4] = polar(r1, a1);
    return `M${x1.toFixed(2)} ${y1.toFixed(2)}A${r2} ${r2} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}L${x3.toFixed(2)} ${y3.toFixed(2)}A${r1} ${r1} 0 0 0 ${x4.toFixed(2)} ${y4.toFixed(2)}Z`;
  }

  function segAngles(n) {
    const i = FD.ORDER.indexOf(n);
    return [i * 18 - 9, i * 18 + 9];
  }

  function paths(code) {
    const d = FD.dart(code);
    if (d.n === 25) {
      return d.m === 'D'
        ? [{ type: 'circle', r: R.bull }]
        : [{ type: 'ring', r1: R.bull, r2: R.outerBull }];
    }
    const [a1, a2] = segAngles(d.n);
    if (d.m === 'T') return [{ type: 'path', d: sector(R.tripleIn, R.tripleOut, a1, a2) }];
    if (d.m === 'D') return [{ type: 'path', d: sector(R.doubleIn, R.doubleOut, a1, a2) }];
    return [
      { type: 'path', d: sector(R.outerBull, R.tripleIn, a1, a2) },
      { type: 'path', d: sector(R.tripleOut, R.doubleIn, a1, a2) },
    ];
  }

  function center(code) {
    const d = FD.dart(code);
    if (d.n === 25) return d.m === 'D' ? [0, 0] : [0, -(R.bull + R.outerBull) / 2];
    const i = FD.ORDER.indexOf(d.n);
    const r = d.m === 'T' ? (R.tripleIn + R.tripleOut) / 2 : d.m === 'D' ? (R.doubleIn + R.doubleOut) / 2 : 135;
    return polar(r, i * 18);
  }

  function el(tag, attrs) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  }

  function shape(p, attrs) {
    if (p.type === 'circle') return el('circle', { cx: 0, cy: 0, r: p.r, ...attrs });
    if (p.type === 'ring') return el('circle', { cx: 0, cy: 0, r: (p.r1 + p.r2) / 2, fill: 'none', 'stroke-width': p.r2 - p.r1, ...attrs, stroke: attrs.fill, fill: 'none' });
    return el('path', { d: p.d, ...attrs });
  }

  /**
   * Erstellt eine Scheibe. opts.onTap(code) macht sie anklickbar.
   * Rückgabe: { svg, highlight(codes[]), clear() }
   */
  function create(opts = {}) {
    const svg = el('svg', { viewBox: '-210 -210 420 420', class: 'board', role: 'img', 'aria-label': 'Dartscheibe' });
    svg.appendChild(el('circle', { cx: 0, cy: 0, r: 208, class: 'b-rim' }));
    const base = el('g', {});
    FD.ORDER.forEach((n, i) => {
      const dark = i % 2 === 0;
      const [a1, a2] = [i * 18 - 9, i * 18 + 9];
      const add = (r1, r2, cls, code) => {
        const p = el('path', { d: sector(r1, r2, a1, a2), class: cls, 'data-code': code });
        base.appendChild(p);
      };
      add(R.outerBull, R.tripleIn, dark ? 'b-dark' : 'b-light', 'S' + n);
      add(R.tripleIn, R.tripleOut, dark ? 'b-red' : 'b-green', 'T' + n);
      add(R.tripleOut, R.doubleIn, dark ? 'b-dark' : 'b-light', 'S' + n);
      add(R.doubleIn, R.doubleOut, dark ? 'b-red' : 'b-green', 'D' + n);
      const [x, y] = polar(R.num, i * 18);
      const t = el('text', { x: x.toFixed(1), y: y.toFixed(1), class: 'b-num', 'data-num': n });
      t.textContent = n;
      base.appendChild(t);
    });
    base.appendChild(el('circle', { cx: 0, cy: 0, r: R.outerBull, class: 'b-green', 'data-code': 'S25' }));
    base.appendChild(el('circle', { cx: 0, cy: 0, r: R.bull, class: 'b-red', 'data-code': 'D25' }));
    svg.appendChild(base);
    const over = el('g', { class: 'b-over' });
    svg.appendChild(over);

    if (opts.onTap) {
      svg.classList.add('tappable');
      svg.addEventListener('click', (e) => {
        const code = e.target.getAttribute && e.target.getAttribute('data-code');
        if (code) opts.onTap(code);
      });
    }

    function clear() {
      over.innerHTML = '';
      svg.querySelectorAll('.b-num.hl').forEach((t) => t.classList.remove('hl'));
    }

    /** codes: ['T20','S19',...] – nummeriert in Wurfreihenfolge. kind: 'route' | 'miss' */
    function highlight(codes, kind = 'route') {
      clear();
      const seen = {};
      codes.forEach((code, idx) => {
        if (!code || code === 'M') return;
        paths(code).forEach((p) => over.appendChild(shape(p, { class: 'hl-seg ' + kind + ' s' + idx, fill: 'currentColor' })));
        const d = FD.dart(code);
        const num = svg.querySelector(`.b-num[data-num="${d.n}"]`);
        if (num) num.classList.add('hl');
        let [x, y] = center(code);
        const k = x.toFixed(0) + ',' + y.toFixed(0);
        if (seen[k]) { x += 14 * seen[k]; y += 14 * seen[k]; }
        seen[k] = (seen[k] || 0) + 1;
        const g = el('g', { class: 'hl-badge ' + kind, transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})` });
        g.appendChild(el('circle', { r: 13 }));
        const t = el('text', { y: 1 });
        t.textContent = idx + 1;
        g.appendChild(t);
        over.appendChild(g);
      });
    }

    return { svg, highlight, clear };
  }

  FD.Board = { create };
})();

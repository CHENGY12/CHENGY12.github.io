/* The strip at the top is one pen line. The section you are in is drawn out of that line in a single stroke; everywhere else the line stays flat.
 * strip.to(i) takes the old drawing back, runs along the line and draws the new one. strip.start(i) does the same when the page opens, and draws the line itself on the way. */
(function () {
  'use strict';
  const { svg, clamp, mix, ease2 } = window.Kit, { abs, max, min, round, ceil, cos, PI } = Math;

  /* The label is at x = 0 and the line at y = 0. pen: one stroke, from where it leaves the line to where it comes back. gap: how much of the line it takes up on each side. mark: what the highlighter fills. */
  const DRAW = {
    home: { mark: 'M-8 0V-14A8 8 0 0 1 8-14V0Z',
      pen: 'M-25 0L-25-30.8A1.2 1.2 0 0 0-26.2-32L-32.5-32A1.4 1.4 0 0 1-33.4-34.4L-1.8-64.3A2.6 2.6 0 0 1 1.8-64.3L9-57.5A1.2 1.2 0 0 0 11-58.4V-70C11-78 21-77 21-84C21-90.5 10.5-90.5 10.5-84C10.5-77 20-78 20-70L20-47.6A1.2 1.2 0 0 0 20.4-46.8L33.4-34.4A1.4 1.4 0 0 1 32.5-32L26.2-32A1.2 1.2 0 0 0 25-30.8L25 0L8 0L8-14A8 8 0 0 0-8-14L-8 0' },
    news: { gap: 10.2, mark: 'M11-78H25V-68.5H11Z',
      pen: 'M-10.2 0L-10.1 0A6.9 6.9 0 0 0-3.2-6.9L-3.2-27L-27.4-27A1.6 1.6 0 0 1-29-28.6V-45A12.6 12.6 0 0 1-16.4-57.6A12.8 12.6 0 0 1-3.2-45V-27V-45A12.8 12.6 0 0 0-16.4-57.6L11-57.6L11-76.8A1.2 1.2 0 0 1 12.2-78L23.8-78A1.2 1.2 0 0 1 25-76.8L25-69.7A1.2 1.2 0 0 1 23.8-68.5L11-68.5L11-57.6H17A12.6 12.6 0 0 1 29.6-45L29.6-28.6A1.6 1.6 0 0 1 28-27L3.2-27L3.2-6.9A6.9 6.9 0 0 0 10.1 0L10.2 0' },
    research: { gap: 59, mark: 'M-29.3-62a10.8 10.8 0 0 1 21.6 0a10.8 10.8 0 0 1-21.6 0ZM7.7-62a10.8 10.8 0 0 1 21.6 0a10.8 10.8 0 0 1-21.6 0Z',
      pen: 'M-59 0C-47 0-41.4-2.7-38.39-9.73A7.4 7.4 0 0 1-43.34-20.82A7.4 7.4 0 0 1-31.22-21.61A7.4 7.4 0 0 1-34.68-9.97A7.4 7.4 0 0 1-44.4-17.26A7.4 7.4 0 0 1-34.19-23.84L-29.3-27.3L-34.19-23.84L-35.2-29.7L-34.19-23.84L-22.61-52.01A10.8 10.8 0 0 1-26.15-69.62A10.8 10.8 0 0 1-8.53-66.14A10.8 10.8 0 0 1-18.5-51.2A10.8 10.8 0 0 1-28.47-66.14A10.8 10.8 0 0 1-10.85-69.62A10.8 10.8 0 0 1-14.39-52.01L-2.81-23.84L-1.8-29.7L-2.81-23.84L-7.7-27.3L-2.81-23.84A7.4 7.4 0 0 1 7.26-18.43A7.4 7.4 0 0 1 0-9.6A7.4 7.4 0 0 1-7.26-18.43A7.4 7.4 0 0 1 2.81-23.84L7.7-27.3L2.81-23.84L1.8-29.7L2.81-23.84L14.39-52.01A10.8 10.8 0 0 1 10.85-69.62A10.8 10.8 0 0 1 28.47-66.14A10.8 10.8 0 0 1 18.5-51.2A10.8 10.8 0 0 1 8.53-66.14A10.8 10.8 0 0 1 26.15-69.62A10.8 10.8 0 0 1 22.61-52.01L34.19-23.84L35.2-29.7L34.19-23.84L29.3-27.3L34.19-23.84A7.4 7.4 0 0 1 44.4-17.26A7.4 7.4 0 0 1 34.68-9.97A7.4 7.4 0 0 1 31.22-21.61A7.4 7.4 0 0 1 43.34-20.82A7.4 7.4 0 0 1 38.39-9.73C41.4-2.7 47 0 59 0' },
    publications: { mark: 'M-25 0V-65H-11V0Z',
      pen: 'M-37 0L-37-52.7A1.3 1.3 0 0 1-35.7-54L-26.3-54A1.3 1.3 0 0 1-25-52.7L-25-40L-37-40L-37-46L-25-46L-25 0L-25 0L-25-63.7A1.3 1.3 0 0 1-23.7-65L-12.3-65A1.3 1.3 0 0 1-11-63.7L-11-51L-25-51L-25-57L-11-57L-11 0L-11 0L-11-47.7A1.3 1.3 0 0 1-9.7-49L-1.3-49A1.3 1.3 0 0 1 0-47.7L0-35L-11-35L-11-41L0-41L0 0L0 0L0-58.7A1.3 1.3 0 0 1 1.3-60L12.7-60A1.3 1.3 0 0 1 14-58.7L14-46L0-46L0-52L14-52L14 0L29.8 0L15-50.6A1.3 1.3 0 0 1 15.8-52.2L24.4-54.7A1.3 1.3 0 0 1 26-53.8L29.6-41.6L18.5-38.4L16.8-44.1L27.9-47.4L40.5-4.2A1 1 0 0 1 39.9-3L29.8 0' },
    about: { mark: 'M-22-20C-21-6-18 0-11 0H9C15 0 18-8 19.7-20Z',
      pen: 'M-11 0C-19.5 0-22.5-14-23-38L-7-38C-14-47 3-52-4-61C-9-68 0-76 5-69C10-61-6-54 4-46C7-43.5 7-40 5-38L21-38C20.8-28 19.6-18 17.4-11C42-7 42-35 20.5-30.5C20-23 19-16 17.4-11C15-3.5 13 0 9 0' }
  };

  function learn(D, path) {                                                // how long the stroke is, and where the pen may hurry: along the line and over ink that is already there
    path.setAttribute('d', D.pen); const L = D.L = path.getTotalLength(), n = D.n = ceil(L), P = [], C = D.C = [0]; D.at = s => path.getPointAtLength(s);
    for (let i = 0; i <= n; i++) { const q = path.getPointAtLength(L * i / n); if (i) C.push(C[i - 1] + (abs(q.y) < .3 || P.some((o, j) => j < i - 9 && abs(o.x - q.x) < .8 && abs(o.y - q.y) < .8) ? .12 : 1)); P.push(q); }
    D.a = P[0].x; D.b = P[n].x; D.cost = C[n];
  }
  const spent = (D, s) => { const f = clamp(s / D.L) * D.n, i = min(D.n - 1, f | 0); return mix(D.C[i], D.C[i + 1], f - i); };          // stroke length -> time
  const drawn = (D, c) => { let a = 0, b = D.n; while (b - a > 1) { const m = (a + b) >> 1; D.C[m] <= c ? a = m : b = m; } return (a + clamp((c - D.C[a]) / (D.C[b] - D.C[a]))) / D.n * D.L; };   // and back

  window.Strip = class {
    constructor(el) {
      this.el = el; this.links = [...el.querySelectorAll('nav a')]; this.set = this.links.map(a => DRAW[a.hash.slice(1)]); this.near = this.links.map(() => 0); this.hump = this.links.map(() => 0);
      const s = this.svg = el.querySelector('svg'); this.mark = svg('path', { class: 'mark' }, s); this.line = svg('path', {}, s); this.pen = svg('path', {}, s); this.tip = svg('circle', {}, s);
      this.set.forEach(D => learn(D, this.pen)); this.i = -1; this.lo = this.hi = 0; this.edge = 1e5; this.x = 0; this.r = 0; this.slim = 0;      // drawing i is out, from lo to hi along its stroke; the line has been drawn up to edge; the pen is at x
      this.links.forEach((a, i) => { a.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') { this.near[i] = 1; this.wake(); } }); a.addEventListener('pointerleave', () => { this.near[i] = 0; this.wake(); }); }); this.measure();
    }
    measure() {
      const r = this.el.getBoundingClientRect(), phone = innerWidth < 700; this.W = r.width; this.X = this.links.map(a => { const b = a.getBoundingClientRect(); return b.left - r.left + b.width / 2; });
      this.K = phone ? clamp((this.X[1] - this.X[0]) / 118, .5, .7) : .86; const top = phone ? 35 : 11, label = phone ? 35 : 45; this.tall = round(top + (phone ? 79 : 89) * this.K); this.low = round(9 + 89 * this.K * .56);
      const root = document.documentElement.style; root.setProperty('--head', this.tall + label + 'px'); root.setProperty('--slim', this.low + label + 'px'); this.draw();
    }
    set small(s) { if (abs(s - this.slim) < .001) return; this.slim = s; this.draw(); }
    get k() { return this.K * mix(1, .56, this.slim); }
    get G() { return mix(this.tall, this.low, this.slim); }
    foot(i, end) { return this.X[i] + this.set[i][end] * this.k; }

    /* ---- legs of a trip ---- each has a cost and a go(p) for p from 0 to 1 */
    take(side) {                                                           // pull the drawing back in; the pen starts at the end it holds, or at the far end when the drawing is complete
      const D = this.set[this.i], whole = this.lo <= 0 && this.hi >= D.L, end = whole ? (side > 0 ? 'lo' : 'hi') : this.held, a = spent(D, this[end]), b = spent(D, this[end === 'lo' ? 'hi' : 'lo']), i = this.i;
      return { out: end === 'lo' ? 'b' : 'a', cost: abs(b - a) * .3, go: p => { this.held = end; this.x = null; this[end] = drawn(D, mix(a, b, p)); if (p === 1) { this.x = this.foot(i, end === 'lo' ? 'b' : 'a'); this.i = -1; } } };
    }
    run(from, to, lay) { return { cost: abs(to() - from()) / this.k * (lay ? .3 : .42), go: p => { this.x = mix(from(), to(), p); if (lay) this.edge = max(this.edge, this.x); } }; }
    trace(j, side) {
      const D = this.set[j], end = side > 0 ? 'hi' : 'lo', a = side > 0 ? 0 : D.cost, b = D.cost - a;
      return { cost: D.cost, go: p => { if (this.i !== j) this.bring(j); this.lo = 0; this.hi = D.L; this.held = end; this.x = null; this[end] = drawn(D, mix(a, b, p)); } };
    }
    bring(j) { this.i = j; this.pen.setAttribute('d', this.set[j].pen); this.mark.setAttribute('d', this.set[j].mark); }

    to(j, now) {
      this.goal = j; this.laying = false;
      if (now) { this.trip = null; this.bring(j); this.lo = 0; this.hi = this.set[j].L; this.edge = 1e5; this.r = 0; this.draw(); return; }
      const legs = [], i = this.i;
      if (i === j) { const D = this.set[j], whole = this.lo <= 0 && this.hi >= D.L; if (whole) legs.push(this.take(-1), this.trace(j, 1)); else { const end = this.held, a = spent(D, this[end]), b = end === 'hi' ? D.cost : 0; legs.push({ cost: abs(b - a), go: p => { this.x = null; this[end] = drawn(D, mix(a, b, p)); } }); } }
      else {
        let from; const old = this.X[j] > (i < 0 ? this.x : this.X[i]) ? 1 : -1; if (i >= 0) { const t = this.take(old); legs.push(t); from = () => this.foot(i, t.out); } else { const x = this.x; from = () => x; }
        const side = this.X[j] > from() ? 1 : -1; legs.push(this.run(from, () => this.foot(j, side > 0 ? 'a' : 'b')), this.trace(j, side));
      }
      this.ride(legs, 320, 1.5, 1200);
    }
    start(j) { this.goal = j; this.edge = -4; this.laying = true; this.ride([this.run(() => -4, () => this.foot(j, 'a'), true), this.trace(j, 1), this.run(() => this.foot(j, 'b'), () => this.W + 8, true)], 500, 1.5, 1900); }
    ride(legs, ms, per, cap) { const all = legs.reduce((s, l) => s + l.cost, 0); this.trip = { legs, all, ms: min(cap, ms + all * per), t: 0, n: 0 }; this.wake(); }

    wake() {
      if (this.raf) return; let last = performance.now();
      const f = t => { const dt = min(.05, max(0, (t - last) / 1000)); last = t; this.raf = this.step(dt) ? requestAnimationFrame(f) : 0; this.draw(); }; this.raf = requestAnimationFrame(f);
    }
    step(dt) {
      let live = false; const T = this.trip;
      if (T) {
        T.t = min(1, T.t + dt * 1000 / T.ms); let c = ease2(T.t) * T.all; T.legs.forEach((l, n) => { if (n < T.n) c -= l.cost; });
        while (T.n < T.legs.length) { const l = T.legs[T.n]; if (c < l.cost && T.t < 1) { l.go(c / l.cost); break; } l.go(1); c -= l.cost; T.n++; }
        this.r = 3.3 * min(1, T.t * 7, (1 - T.t) * 9); live = true; if (T.t >= 1) { this.trip = null; this.r = 0; if (this.laying) { this.laying = false; this.edge = 1e5; } }
      }
      if (!this.laying && this.edge < this.W + 4) { this.edge += dt * 4200; live = true; }
      this.hump = this.hump.map((h, i) => { const to = i === this.goal ? 0 : this.near[i], n = h + clamp(to - h, -dt * 6, dt * 6); if (n !== to) live = true; return n; });
      return live;
    }
    lift(x) { let y = 0; this.hump.forEach((h, i) => { const u = (x - this.X[i]) / 30; if (h && abs(u) < 1) y += ease2(h) * 4 * (1 + cos(PI * u)); }); return y; }        // the line rises a little under the pointer
    draw() {
      const { k, G, W, X, i } = this, w = mix(1.75, 1.55, this.slim), D = this.set[i], shown = D && this.hi - this.lo > .01, cut = [], f = v => v.toFixed(2);
      this.hump.forEach((h, n) => { if (h) { const x = X[n], H = G - ease2(h) * 8; cut.push([x - 30, `C${f(x - 12)} ${f(G)} ${f(x - 12)} ${f(H)} ${f(x)} ${f(H)}C${f(x + 12)} ${f(H)} ${f(x + 12)} ${f(G)} ${f(x + 30)} ${f(G)}`, x + 30]); } });
      if (shown && D.gap) { const v = ease2(clamp((this.hi - this.lo) / D.L * 2.6)), a = X[i] - D.gap * k, b = X[i] + D.gap * k, [p, q] = this.lo <= 0 ? [a, mix(a, b, v)] : [mix(b, a, v), b]; cut.push([p, `M${f(q)} ${f(G)}`, q]); }
      const end = min(this.edge, W + 4); let d = `M-4 ${f(G)}`, at = -4; cut.sort((a, b) => a[0] - b[0]).forEach(([x, s, to]) => { if (x < end) { d += 'H' + f(x) + s; at = to; } }); this.line.setAttribute('d', end > at ? d + 'H' + f(end) : d); this.line.setAttribute('stroke-width', w);
      this.pen.style.display = this.mark.style.display = shown ? '' : 'none'; this.svg.classList.toggle('inked', !!shown && this.lo <= 0 && this.hi >= D.L);   // the highlighter comes last
      if (shown) { const m = `translate(${f(X[i])} ${f(G)}) scale(${k.toFixed(4)})`; this.mark.setAttribute('transform', m); this.pen.setAttribute('transform', m); this.pen.setAttribute('stroke-width', (w / k).toFixed(3)); if (this.hi - this.lo >= D.L) this.pen.removeAttribute('stroke-dasharray'); else { this.pen.setAttribute('stroke-dasharray', `${f(this.hi - this.lo)} ${ceil(D.L) + 9}`); this.pen.setAttribute('stroke-dashoffset', f(-this.lo)); } }
      this.tip.setAttribute('r', f(max(0, this.r))); if (this.r > 0) { const q = this.x === null && D ? D.at(this[this.held]) : null; this.tip.setAttribute('cx', f(q ? X[i] + q.x * k : this.x)); this.tip.setAttribute('cy', f(q ? G + q.y * k : G - this.lift(this.x))); }
    }
  };
})();

/* The small world on the home page. Sun, wind and rain are causes; everything else follows from them.
   Sun and wind keep their places when the island is turned: the wind always blows from left to right, and flag, trees, boat, rain and windmill turn with it. */
(function () {
  'use strict';
  const { M4, Model, Pen3D, PlainPen } = window.Solid, { clamp, mix } = window.Kit, { sin, cos, PI, abs, max, min, exp, hypot, atan2 } = Math, { move, rx, ry, rz, size, chain } = M4;
  const PART = { ground: 0, rotor: 1, tree0: 2, tree1: 3, tree2: 4, tree3: 5, pond: 6, boat: 7, cloud: 8, flag: 9, lamp: 10, mill: 11, house: 12, free: 13 }, MAT = { window: 1, bulb: 2, water: 4, cloud: 5, sheet: 6 };   // a sheet is seen from both sides
  const HILL = [-2.25, -1.55], TOP = .72, FACE = .34, SAILS = -.65, POLE = [-.42, -3.55], LAMP = [-.35, 1.15], POND = [2.15, 2.1], HOUSE = [2, -1.7], TREES = [[-3.25, 1.9, 1], [-2.05, 3.2, .8], [4.2, .1, .92], [-4.35, -.35, .78]], CLOUD = [2.55, 4.85, 1.1];
  const BULB = [LAMP[0] + .46, 1.86, LAMP[1]];

  function build() {
    const m = new Model(), g = { part: PART.ground };
    m.tube(5.15, 5.2, .5, { ...g, m: move(0, -.5, 0), n: 96, w: 1.2 });
    m.ball(3.05, { ...g, cut: .76, k: 14, n: 60, m: move(HILL[0], TOP - 3.05, HILL[1]), skip: (a, b) => a[1] < .1 && b[1] < .1 });
    const mill = chain(move(HILL[0], TOP - .04, HILL[1]), ry(FACE)), o = { part: PART.mill };
    m.tube(.56, .36, 1.75, { ...o, m: mill }); m.tube(.43, 0, .5, { ...o, m: M4.mul(mill, move(0, 1.75, 0)) });
    m.sheet([[-.15, 0, .57], [.15, 0, .57], [.15, .5, .52], [-.15, .5, .52]], { ...o, m: mill, w: .75 }); m.lines([[[-.07, 1.12, .455], [.07, 1.12, .455], [.07, 1.3, .435], [-.07, 1.3, .435], [-.07, 1.12, .455]]], { part: o.part, m: mill });
    for (let i = 0; i < 4; i++) { const r = rz(i * PI / 2), q = { part: PART.rotor }; m.box(.055, 1.52, .045, { ...q, m: M4.mul(r, move(0, .04, 0)), w: .8 }); m.box(.33, 1.08, .012, { ...q, m: M4.mul(r, move(.19, .42, 0)), w: .9 }); m.lines([.69, .96, 1.23].flatMap(y => [.009, -.009].map(z => [[.03, y, z], [.355, y, z]])).concat([.009, -.009].map(z => [[.19, .42, z], [.19, 1.5, z]])), { part: q.part, m: r, w: .6 }); }
    m.tube(.085, .085, .1, { part: PART.rotor, n: 18, m: chain(move(0, 0, -.03), rx(PI / 2)) }); m.tube(.045, .045, .34, { part: PART.rotor, n: 14, m: chain(move(0, 0, -.37), rx(PI / 2)) });
    const h = M4.mul(move(HOUSE[0], 0, HOUSE[1]), ry(-.3)), p = { part: PART.house, m: h };
    m.box(1.7, .92, 1.2, p); m.prism([[-1.02, .9], [1.02, .9], [0, 1.7]], 1.42, p);
    m.box(.2, .62, .2, { ...p, m: M4.mul(h, move(.5, 1.12, -.25)) }); m.sheet([[-.5, 0, .605], [-.16, 0, .605], [-.16, .6, .605], [-.5, .6, .605]], { ...p, w: .8 }); m.ball(.022, { ...p, n: 8, k: 6, m: M4.mul(h, move(-.22, .3, .62)), lines: false });
    { const x = .12, y = .34, s = .37; m.sheet([[x, y, .605], [x + .5, y, .605], [x + .5, y + s, .605], [x, y + s, .605]], { ...p, mat: MAT.window, w: .8 }); m.lines([[[x + .25, y, .612], [x + .25, y + s, .612]], [[x, y + s / 2, .612], [x + .5, y + s / 2, .612]]], { ...p, w: .6 }); }
    m.sheet([[.855, .34, .2], [.855, .34, -.2], [.855, .7, -.2], [.855, .7, .2]], { ...p, mat: MAT.window, w: .8 }); m.lines([[[.862, .34, 0], [.862, .7, 0]]], { ...p, w: .6 });
    const l = { part: PART.lamp }, at = move(LAMP[0], 0, LAMP[1]); m.tube(.15, .12, .1, { ...l, m: at, n: 22 }); m.tube(.042, .036, 2.2, { ...l, m: at, n: 14 }); m.box(.48, .04, .04, { ...l, m: M4.mul(at, move(.23, 2.16, 0)), w: .8 }); m.tube(.32, .06, .2, { ...l, n: 30, mat: MAT.cloud, m: M4.mul(at, move(.46, 1.98, 0)) }); m.ball(.15, { ...l, n: 22, k: 14, mat: MAT.bulb, m: move(...BULB) });
    m.tube(.04, .03, 2.45, { part: PART.flag, n: 12, m: move(POLE[0], 0, POLE[1]) }); m.ball(.06, { part: PART.flag, n: 14, k: 10, m: move(POLE[0], 2.48, POLE[1]) });
    TREES.forEach(([x, z, s], i) => { const q = { part: PART.tree0 + i }; m.tube(.055, .04, .75, { ...q, n: 12, m: size(s) }); m.ball(.58, { ...q, m: chain(size(s), move(0, 1.22, 0), size(1, 1.18, 1)) }); });
    m.sheet([...Array(80).keys()].map(i => [cos(i * PI / 40) * 1.18, .02, -sin(i * PI / 40) * .97]), { part: PART.pond, mat: MAT.water, w: 1.1 }); m.lines([[[-.5, .024, .1], [-.2, .024, .1]], [[.25, .024, -.28], [.62, .024, -.28]], [[.1, .024, .45], [.32, .024, .45]]], { part: PART.pond, w: .7 });
    const b = { part: PART.boat, mat: MAT.sheet, m: size(1.55) }; m.add([[-.36, .16, 0], [.36, .16, 0], [0, .14, .15], [0, .14, -.15], [-.18, 0, 0], [.18, 0, 0], [0, .46, 0], [-.15, .13, 0], [.15, .13, 0]], [[0, 4, 5, 1, 2], [1, 5, 4, 0, 3], [7, 8, 6], [8, 7, 6]], b);
    [[0, 0, 0, .62], [.62, -.1, .1, .46], [-.62, -.08, .05, .5], [.25, .28, -.1, .46], [-.28, .22, .1, .4], [.98, -.17, .06, .34], [-1.03, -.18, .04, .33]].forEach(([x, y, z, r]) => m.ball(r, { part: PART.cloud, mat: MAT.cloud, n: 40, m: move(x, y, z) }));
    const path = []; for (let i = 0; i <= 16; i++) { const u = i / 16; path.push([mix(HOUSE[0] - .5, LAMP[0] + .75, u) + sin(u * PI) * .12, .012, mix(HOUSE[1] + .72, 4.6, u)]); } m.lines([path.map(([x, y, z]) => [x - .17, y, z]), path.map(([x, y, z]) => [x + .17, y, z])], { w: .7 });
    [[.75, -3.3], [3.8, -2.5], [-1.35, 1.3], [4.25, 1.5], [-3.4, .2], [2.2, 4.1], [-.2, -1.5], [-.9, 4.35]].forEach(([x, z]) => m.lines([[[x - .1, .15, z], [x - .03, 0, z], [x, .2, z], [x + .03, 0, z], [x + .11, .14, z]]], { w: .7 }));
    return m;
  }

  /* the ring around the world is the sun's path: 0 is sunrise on the left, .25 noon, .5 sunset, .75 midnight */
  window.World = class {
    constructor(box, { onchange } = {}) {
      this.box = box; this.onchange = onchange; this.set = { sun: .16, wind: .55, rain: 0 }; this.az = -.16; this.vaz = 0; this.t = 0; this.graph = 0; this.wantGraph = 0; this.touch = 0;
      this.st = { sun: .16, wind: .55, rain: 0, omega: 0, turn: .5, lamp: 0, flag: .55, trees: .55, pond: 0, fall: 0, vane: this.az, cap: this.az };   // vane and cap: where flag and mill think the wind goes, as angles on the island
      this.hot = false; this.glow = 0;
      const NS = 'http://www.w3.org/2000/svg', el = (t, a, to) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); to?.append(e); return e; }; this.el = el;
      box.innerHTML = '<svg class="sky" aria-hidden="true"></svg><canvas class="land"></canvas><svg class="over" aria-hidden="true"></svg>'; [this.sky, this.cv, this.over] = box.children;
      this.stage();
      const d = el('defs', {}, this.sky); d.innerHTML = '<radialGradient id="glow"><stop offset="0"/><stop offset=".4" stop-opacity=".6"/><stop offset="1" stop-opacity="0"/></radialGradient><clipPath id="dome"><circle r="100"/></clipPath>';
      this.dome = el('circle', { r: 100 }, this.sky); const inside = el('g', { 'clip-path': 'url(#dome)' }, this.sky); this.halo = el('circle', { r: 62, fill: 'url(#glow)' }, inside); this.stars = el('g', { fill: '#fff' }, inside); let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 70; i++) { const a = rnd() * 2 * PI, r = Math.sqrt(rnd()) * 97; el('circle', { cx: (cos(a) * r).toFixed(1), cy: (sin(a) * r).toFixed(1), r: (.18 + rnd() * .42).toFixed(2) }, this.stars); }
      this.ring = el('circle', { r: 100, fill: 'none' }, this.sky); this.moon = el('g', { class: 'moon' }, this.sky); el('circle', { r: 4.6 }, this.moon); el('path', { d: 'M-1.9-1.9a1.1 1.1 0 1 0 .01 0M1.5 1.6a.8 .8 0 1 0 .01 0M1.3-2.3a.5 .5 0 1 0 .01 0' }, this.moon); this.orb = el('g', { class: 'orb' }, this.sky); el('circle', { r: 5.6 }, this.orb); this.rays = el('path', { d: [...Array(12).keys()].map(i => { const a = i * PI / 6; return `M${cos(a) * 7.8} ${sin(a) * 7.8}L${cos(a) * 10} ${sin(a) * 10}`; }).join('') }, this.orb);
      this.look(); this.measure(); new ResizeObserver(() => this.measure()).observe(box);
      this.seen = true; new IntersectionObserver(e => { this.seen = e.at(-1).isIntersecting; this.wake(); }).observe(box); document.addEventListener('visibilitychange', () => this.wake());
      this.hands(); if (this.w) { this.step(0); this.draw(); } this.wake();
    }
    /* A browser may refuse 3D graphics, or take them back later. The same world is then drawn on a plain canvas. */
    stage(plain) {
      const cv = document.createElement('canvas'); cv.className = 'land'; let pen;
      if (plain) pen = new PlainPen(cv, build()); else try { pen = new Pen3D(cv, build()); cv.addEventListener('webglcontextlost', () => { this.stage(true); this.wake(); }, { once: true }); } catch (e) { return this.stage(true); }
      this.pen = pen; this.live = pen.load(new Model(), true); this.cv.replaceWith(cv); this.cv = cv;
    }
    look() {
      const c = getComputedStyle(this.box), g = n => { const v = c.getPropertyValue(n).trim().replace('#', ''); return [0, 2, 4].map(i => parseInt(v.slice(i, i + 2), 16) / 255); }; this.c = { cPaper: g('--w-paper'), cSide: g('--w-side'), cShade: g('--w-shade'), cWater: g('--w-water'), nTop: g('--w-ntop'), nSide: g('--w-nside'), cMark: g('--tint') }; this.ink = [g('--ink'), g('--w-nink')]; this.air = ['--w-sky', '--w-dusk', '--w-night', '--w-half'].map(g); this.half = ['--w-htop', '--w-hside'].map(g);
    }
    measure() { const w = this.box.clientWidth, h = this.box.clientHeight; if (!w || !h) return; this.w = w; this.h = h; this.R = min(w, h) / 2 - 24; this.k = this.R / 5.86; const v = `${-w / 2} ${-h / 2} ${w} ${h}`; this.sky.setAttribute('viewBox', `${-w / 2 / this.R * 100} ${-h / 2 / this.R * 100} ${w / this.R * 100} ${h / this.R * 100}`); this.over.setAttribute('viewBox', v); this.wake(); }
    hands() {                                                              // drag the sun, turn the island, click the cloud for rain
      const b = this.box; let g = null; const at = e => { const r = b.getBoundingClientRect(); return [e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2]; };
      const onsun = ([x, y]) => { const a = this.set.sun * 2 * PI, X = -cos(a) * this.R, Y = -sin(a) * this.R; return hypot(x - X, y - Y) < 26 || abs(hypot(x, y) - this.R) < 9; }, oncloud = ([x, y]) => { if (!this.pen.cam) return false; const q = this.pen.see(CLOUD); return hypot(q[0] - x, q[1] - y) < .95 * this.k; };
      b.addEventListener('pointerdown', e => { if (e.button) return; const p = at(e); g = { p, az: this.az, sun: onsun(p), cloud: oncloud(p), moved: false }; if (g.sun || e.pointerType !== 'touch') { b.setPointerCapture(e.pointerId); if (g.sun) this.toSun(p); } this.vaz = 0; });
      b.addEventListener('pointermove', e => { const p = at(e); if (!g) { const s = onsun(p), h = !s && oncloud(p); b.style.cursor = s ? 'grab' : h ? 'pointer' : hypot(...p) < this.R ? 'move' : ''; if (h !== this.hot) { this.hot = h; this.wake(); } return; } const dx = p[0] - g.p[0]; if (hypot(dx, p[1] - g.p[1]) > 5) g.moved = true; if (g.sun) return this.toSun(p); if (g.moved) { const n = g.az - dx / this.R * 1.15; this.vaz = (n - this.az) * 30; this.az = n; this.touch = performance.now(); this.wake(); } });
      const up = e => { if (!g) return; const q = g; g = null; if (!q.sun && !q.moved && q.cloud) this.change('rain', this.set.rain > .1 ? 0 : 1); }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', () => g = null); b.addEventListener('pointerleave', () => { if (this.hot) { this.hot = false; this.wake(); } });
    }
    toSun([x, y]) { this.rise = false; this.change('sun', ((atan2(-y, -x) / (2 * PI)) % 1 + 1) % 1); }
    change(k, v) { const o = this.set[k]; this.set[k] = v; this.seen = true; this.touch = performance.now(); if (!this.sent || this.sent !== k || performance.now() - this.when > 1500 || abs(o - v) > .3) { this.sent = k; this.when = performance.now(); this.send(k); } this.wake(); this.onchange?.(this, k); }
    wake() { if (this.raf || !this.seen || document.hidden || !this.w) return; let last = performance.now(); const f = t => { if (this.pen.rest && t - last < this.pen.rest(t - this.touch < 700 || abs(this.vaz) > .05)) { this.raf = requestAnimationFrame(f); return; } this.raf = 0; const dt = min(.05, (t - last) / 1000); last = t; const live = this.step(dt); this.draw(); if (live && this.seen && !document.hidden) this.raf = requestAnimationFrame(f); }; this.raf = requestAnimationFrame(f); }
    step(dt) {
      const s = this.st, w = this.set, near = (k, to, r) => { const d = to - s[k]; s[k] += d * (this.calm ? 1 : 1 - exp(-dt * r)); return abs(d) > .002; }; let go = false; this.t += this.calm ? 0 : dt;
      let d = w.sun - s.sun; d -= Math.round(d); s.sun = ((s.sun + d * (this.calm ? 1 : 1 - exp(-dt * (this.rise ? 1.7 : 14)))) % 1 + 1) % 1; if (abs(d) > .0005) go = true;
      go = near('wind', w.wind, 3) || go; go = near('rain', w.rain, 3) || go; go = near('omega', s.wind, 1.3) || go; go = near('flag', s.wind, 3.2) || go; go = near('trees', s.wind, 3.2) || go;
      go = near('lamp', clamp(s.omega * 2.6), 5) || go; go = near('pond', s.rain, s.rain > s.pond ? .45 : .28) || go; if (abs(this.vaz) > .01) { this.az += this.vaz * dt; this.vaz *= exp(-dt * 4); go = true; }
      for (const [k, r] of [['vane', 30], ['cap', 8]]) { let d = this.az - s[k]; d -= Math.round(d / (2 * PI)) * 2 * PI; s[k] += d * (this.calm ? +(s.wind > .02) : 1 - exp(-dt * r * s.wind)); }   // the stronger the wind, the sooner; without wind they stay as they are on the island
      { const to = this.hot ? .3 : 0, o = this.glow; this.glow += (to - o) * (this.calm ? 1 : 1 - exp(-dt * 12)); if (abs(to - o) > .01) go = true; }
      { const o = this.graph; this.graph += (this.wantGraph - o) * (this.calm ? 1 : 1 - exp(-dt * 7)); if (abs(this.wantGraph - o) > .004) go = true; }
      s.turn += s.omega * dt * 3.1; this.blow = (this.blow || .3) + dt * s.wind * 1.5; s.fall += dt * (.6 + s.wind * .2); if (!this.calm && (s.wind > .01 || s.rain > .01)) go = true; if (this.busy) go = true; return this.calm ? abs(d) > .0005 : go;
    }
    draw() {
      if (!this.w) return; const s = this.st, P = this.pen, T = PART, t = this.t, W = s.wind, a = s.sun * 2 * PI, up = sin(a), el = .5, az = this.az, eye = [sin(az) * cos(el), sin(el), cos(az) * cos(el)];
      const night = clamp(.5 - up * 3.2), day = clamp((up + .02) * 5); const cx = -cos(a), cy = max(.2, abs(up)), cz = .55; const X = [cos(az), 0, -sin(az)], Y = [-sin(az) * sin(el), cos(el), -cos(az) * sin(el)]; const side = up >= 0 ? 1 : -1, sun = [0, 1, 2].map(i => X[i] * cx * side * 1.05 + (i === 1 ? cy * 1.25 : 0) + [eye[0], 0, eye[2]][i] * cz); sun[1] = max(sun[1], .26);
      const wx = cos(s.vane), wz = -sin(s.vane);   // downwind
      P.part(T.rotor, chain(move(...this.hub()), ry(s.cap + SAILS), rz(-s.turn))); TREES.forEach(([x, z, k], i) => { const b = s.trees * (.1 + .05 * sin(t * (2.1 + i * .3) + i * 2)); P.part(T.tree0 + i, chain(move(x, 0, z), ry(s.vane), rz(-b), rx(b * .25 * sin(t * 1.7 + i)), ry(-s.vane))); });
      const r = 1 + s.pond * .34; P.part(T.pond, chain(move(POND[0], 0, POND[1]), size(r, 1 + s.pond * 2, r))); const drift = (.1 + sin(t * .35) * .2) * W; P.part(T.boat, chain(move(POND[0] + wx * drift, .02 + s.pond * .04 + sin(t * 2.2) * .012 * (W + s.rain), POND[1] + wz * drift), ry(s.vane + .5 + sin(t * .7) * .16 * W), rz(-.1 * W + sin(t * 2) * .04 * W)));
      P.part(T.cloud, chain(move(CLOUD[0] + wx * sin(t * .22) * .3 * W, CLOUD[1] + sin(t * .5) * .05, CLOUD[2] + wz * sin(t * .22) * .3 * W), size(1 + s.rain * .1))); P.tint[T.cloud * 4 + 3] = this.glow;
      P.fill(this.live, this.moving()); this.off = .42 * this.k * 2;
      const eve = clamp(night * 2), deep = clamp(night * 2 - 1), pale = clamp((deep - .38) * 5), blend = (a, b) => a.map((v, i) => mix(v, b[i], deep)), colors = { ...this.c, nTop: blend(this.half[0], this.c.nTop), nSide: blend(this.half[1], this.c.nSide) }, dark = eve * .9 + deep * .1;   // day, a light evening blue, night
      const ink = this.ink[0].map((v, i) => mix(v, this.ink[1][i], pale)), fade = 1 - this.graph * .84; this.cv.style.opacity = fade;
      P.draw({ w: this.w, h: this.h, dpr: min(2, devicePixelRatio || 1), eye, scale: this.k, target: [0, .86, 0], sun, lamp: BULB, lit: [up > 0 ? day : 0, dark, s.lamp, s.lamp * mix(.55, 1, night)], colors, ink: [...ink, 1], wide: clamp(this.k / 33, .95, 1.45) });
      this.air2d(a, up, night, deep); this.drawGraph?.(pale);
    }
    hub() { const a = this.st.cap + SAILS; return [HILL[0] + sin(a) * .5, TOP + 2.02, HILL[1] + cos(a) * .5]; }
    moving() {                                                             // what changes shape every frame: flag, cable, rain, wind
      const m = new Model(), s = this.st, t = this.t, W = s.wind, wx = cos(s.vane), wz = -sin(s.vane), n = 9, k = 4, V = [], F = [], f = s.flag, q = { part: PART.free };
      for (let i = 0; i <= n; i++) for (let j = 0; j <= k; j++) { const u = i / n, v = j / k, droop = 1 - clamp(f * 1.8), z = sin(u * 6.5 - t * (3 + f * 7) + v * .7) * .13 * u * f; const o = .03 + u * mix(1.12, .2, droop), c = z + droop * sin(u * 9) * .07; V.push([POLE[0] + wx * o - wz * c, 2.36 - v * .64 - u * u * droop * .66 - u * .1 * (1 - f) + sin(u * 5 - t * 6) * .02 * u * f, POLE[1] + wz * o + wx * c]); }
      const id = (i, j) => i * (k + 1) + j; for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) F.push([id(i, j), id(i, j + 1), id(i + 1, j + 1), id(i + 1, j)]); m.add(V, F, { ...q, mat: MAT.sheet, smooth: true, crease: 80, lines: false });
      const rim = []; for (let i = 0; i <= n; i++) rim.push(V[id(i, 0)]); for (let j = 1; j <= k; j++) rim.push(V[id(n, j)]); for (let i = n - 1; i >= 0; i--) rim.push(V[id(i, k)]); for (let j = k - 1; j >= 0; j--) rim.push(V[id(0, j)]); m.lines([rim], { w: 1.1 });
      const wire = (a, b, sag) => { const l = []; for (let i = 0; i <= 14; i++) { const u = i / 14, o = (.03 + sin(t * 1.6 + u * 3) * .03) * W * sin(u * PI); l.push([mix(a[0], b[0], u) + wx * o, mix(a[1], b[1], u) - sin(u * PI) * sag, mix(a[2], b[2], u) + wz * o]); } return l; }; m.lines([wire([HILL[0] + .3, TOP + 1.5, HILL[1] + .2], [LAMP[0], 2.2, LAMP[1]], .5), wire([LAMP[0], 2.2, LAMP[1]], [HOUSE[0] - .75, 1.05, HOUSE[1] + .55], .32)], { w: .7 });
      for (let i = 0; i < 4; i++) { const v = (this.blow * .16 + i * .27) % 1, h = [5.2, 4.25, 5.7, 3.35][i], z = [-1.2, -2.6, -.4, -3.4][i], y = (h - .86) * cos(.5) - z * sin(.5), room = Math.sqrt(max(0, 31 - y * y)), len = [2.4, 1.7, 1.7, 1.5][i] * clamp(W * 2) * min(1, sin(v * PI) * 1.4), x = mix(-room, room - .5, v) - len * v, l = []; if (len < .15) continue;
        for (let j = 0; j <= 26; j++) { const u = j / 26, c = max(0, u - .7) / .3 * 4.6, r = .17 * clamp(W * 1.6), q = x + min(u, .7) / .7 * len + sin(c) * r; l.push([q * cos(this.az), h + sin(u * 4 + i) * .06 + (1 - cos(c)) * r - (z * 0), -q * sin(this.az) + z * cos(this.az)]); l[j][0] += z * sin(this.az); } m.lines([l], { w: .95 }); }
      if (s.rain > .02) { const c = CLOUD, lean = W * .5; for (let i = 0; i < 46 * s.rain; i++) { const h = (i * .618034) % 1, g = (i * .754878) % 1, u = (s.fall * (1.1 + h * .3) + i * .37) % 1, y = mix(c[1] - .5, .05, u), x = c[0] - 1.15 + h * 2.3 + wx * lean * u, z = c[2] - .35 + g * 1.3 + wz * lean * u; if (y < .1) continue; m.lines([[[x, y, z], [x - wx * lean * .07, y + .24, z - wz * lean * .07]]], { w: .8 }); } }
      return m;
    }
    air2d(a, up, night, deep) {
      const X = -cos(a) * 100, Y = -sin(a) * 100, hex = c => 'rgb(' + c.map(v => Math.round(v * 255)).join() + ')', dusk = clamp(1 - abs(up) * 3.4) * clamp(1 - night * 2.4), [day, warm, dark, half] = this.air, c = day.map((v, i) => night < .5 ? mix(mix(v, warm[i], dusk), half[i], night * 2) : mix(half[i], dark[i], deep));   // by way of a clear blue, so that the sky never turns grey
      this.dome.setAttribute('fill', hex(c)); this.orb.setAttribute('transform', `translate(${X.toFixed(2)} ${Y.toFixed(2)})`); this.rays.setAttribute('transform', `rotate(${(this.t * 6).toFixed(1)})`); this.moon.setAttribute('transform', `translate(${(-X).toFixed(2)} ${(-Y).toFixed(2)})`); this.moon.style.opacity = clamp(night * 1.4); this.halo.setAttribute('cx', X); this.halo.setAttribute('cy', Y); this.halo.style.opacity = mix(.55, .25, night); this.stars.style.opacity = deep; this.box.dataset.night = night > .5 ? 'yes' : 'no';
    }
  };
  const FIXED = { wind: [-1.55, 5.7, -.4], shade: [1.15, .02, 3.75] };   // to the right, up, towards the reader
  const NODES = { sun: [null, 0, -20], wind: [null, 0, -18], rain: [[CLOUD[0], CLOUD[1] + .1, CLOUD[2]], 0, -18], mill: [null, -14, 4, 'end'], flag: [null, 14, 5, 'start'], trees: [[TREES[0][0], 1.25, TREES[0][1]], -14, 4, 'end'], lamp: [[BULB[0], BULB[1], BULB[2]], 14, 5, 'start'], pond: [[POND[0] + .2, .05, POND[1]], 0, 26], shade: [null, 0, 26] };
  const EDGES = [['wind', 'mill', .16], ['wind', 'flag', -.12], ['wind', 'trees', .34], ['mill', 'lamp', -.2], ['rain', 'pond', -.14], ['sun', 'shade', -.12]];
  Object.assign(window.World.prototype, {
    label(words) { this.words = words; if (this.nodes) for (const k in this.nodes) this.nodes[k].t.textContent = words[k]; this.wake(); },
    start() {
      const o = this.over, g = this.gEdge = this.el('g', { class: 'edges' }, o), n = this.el('g', { class: 'nodes' }, o); this.edges = EDGES.map(([a, b, c]) => ({ a, b, c, l: this.el('path', { fill: 'none' }, g), h: this.el('path', { class: 'tip' }, g), p: this.el('circle', { r: 5, class: 'pulse' }, g), on: 0, run: -1 }));
      this.nodes = {}; for (const k in NODES) { const q = this.el('g', {}, n); this.nodes[k] = { q, c: this.el('circle', { r: 7 }, q), t: this.el('text', { 'text-anchor': NODES[k][3] || 'middle' }, q), on: 0 }; this.nodes[k].t.textContent = this.words?.[k] || k; }
      this.grip = this.el('circle', { r: 27, class: 'grip' }, o); this.bulb = this.el('circle', { r: 1, fill: 'url(#glow)', class: 'bulb' }, null); o.prepend(this.bulb);
    },
    place(k) {
      const s = this.st, p = FIXED[k], c = cos(this.az), n = sin(this.az); if (p) return [p[0] * c + p[2] * n, p[1], p[2] * c - p[0] * n];
      return k === 'mill' ? this.hub() : k === 'flag' ? [POLE[0] + cos(s.vane) * .5, 2.1, POLE[1] - sin(s.vane) * .5] : NODES[k][0];
    },
    send(from) { this.edges?.forEach(e => { if (e.a === from) { e.run = 0; } }); this.wake(); },   // a pulse runs from a cause to its effects
    drawGraph(night) {
      if (!this.nodes) this.start(); const now = performance.now(), dt = min(.05, (now - (this.gt || now)) / 1000); this.gt = now; const a = this.st.sun * 2 * PI, at = k => k === 'sun' ? [-cos(a) * this.R, -sin(a) * this.R] : this.pen.see(this.place(k)), G = this.graph, shown = {};
      let live = false; for (const e of this.edges) {
        if (e.run >= 0) { e.run += dt / .75; live = true; if (e.run >= 1) { e.run = -1; this.edges.forEach(f => { if (f.a === e.b) f.run = 0; }); e.stay = 1.1; } } if (e.stay > 0) { e.stay -= dt; live = true; }
        const want = e.run >= 0 || e.stay > 0 ? 1 : 0; e.on += (want - e.on) * (this.calm ? 1 : 1 - exp(-dt * 9)); const vis = max(G, e.on * .95); shown[e.a] = max(shown[e.a] || 0, vis); shown[e.b] = max(shown[e.b] || 0, vis);
        const p = at(e.a), q = at(e.b), dx = q[0] - p[0], dy = q[1] - p[1], l = hypot(dx, dy) || 1, c = [(p[0] + q[0]) / 2 - dy * e.c, (p[1] + q[1]) / 2 + dx * e.c], u0 = [c[0] - p[0], c[1] - p[1]], u1 = [q[0] - c[0], q[1] - c[1]], n0 = hypot(...u0) || 1, n1 = hypot(...u1) || 1, g0 = e.a === 'sun' ? 21 : 9, s = [p[0] + u0[0] / n0 * g0, p[1] + u0[1] / n0 * g0], d = [u1[0] / n1, u1[1] / n1], f = [q[0] - d[0] * 11, q[1] - d[1] * 11];
        e.l.setAttribute('d', `M${s.map(v => v.toFixed(1))}Q${c.map(v => v.toFixed(1))} ${f.map(v => v.toFixed(1))}`); e.h.setAttribute('d', `M${f[0] + d[0] * 2} ${f[1] + d[1] * 2}l${-d[0] * 9 - d[1] * 4.5} ${-d[1] * 9 + d[0] * 4.5}l${d[1] * 9} ${-d[0] * 9}z`); e.l.style.opacity = e.h.style.opacity = vis;
        const mid = t => { const w = 1 - t; return [w * w * s[0] + 2 * w * t * c[0] + t * t * f[0], w * w * s[1] + 2 * w * t * c[1] + t * t * f[1]]; };
        if (e.run >= 0) { const m = mid(clamp(e.run)); e.p.setAttribute('cx', m[0]); e.p.setAttribute('cy', m[1]); } e.p.style.opacity = e.run >= 0 ? 1 : 0;
      }
      for (const k in this.nodes) { const o = this.nodes[k], [x, y] = at(k), v = shown[k] || 0, w = NODES[k]; o.q.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`); o.q.style.opacity = v; o.c.style.display = k === 'sun' ? 'none' : ''; if (k === 'sun') { o.t.setAttribute('x', (-x / this.R * 44).toFixed(1)); o.t.setAttribute('y', (-y / this.R * 34 + 5).toFixed(1)); } else { o.t.setAttribute('x', w[1]); o.t.setAttribute('y', w[2]); } }
      this.grip.setAttribute('cx', -cos(a) * this.R); this.grip.setAttribute('cy', -sin(a) * this.R); this.over.classList.toggle('night', night > .5); { const b = this.pen.see(BULB); this.bulb.setAttribute('cx', b[0]); this.bulb.setAttribute('cy', b[1]); this.bulb.setAttribute('r', this.k * 1.15); this.bulb.style.opacity = this.st.lamp * (.12 + .6 * night) * (1 - G); } this.busy = live;
    }
  });
})();

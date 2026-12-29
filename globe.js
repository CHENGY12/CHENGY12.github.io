/* About: a globe drawn with the same pen. It turns to the place of the entry one points at; a paper plane flies between the places. */
(function () {
  'use strict';
  const { M4, Model, Pen3D, unit, cross, dot } = window.Solid, { $, $$, svg, calm, Loop, clamp, mix, ease } = window.Kit, { sin, cos, PI, min, max, abs, acos, exp } = Math, { chain, move, rx, ry, rz, size } = M4;
  const at = (lon, lat, r = 1) => { const a = lon * PI / 180, b = lat * PI / 180; return [cos(b) * sin(a) * r, sin(b) * r, cos(b) * cos(a) * r]; };
  const CITY = { beijing: [116.4, 39.9, 'Beijing', '北京'], abudhabi: [54.4, 24.5, 'Abu Dhabi', '阿布扎比'], pittsburgh: [-80, 40.4, 'Pittsburgh', '匹兹堡'] }, WAY = [['beijing', 'abudhabi'], ['abudhabi', 'pittsburgh'], ['pittsburgh', 'beijing']];
  /* where to look for each stop: longitude, latitude; the whole round is seen from high in the north */
  const LOOK = { beijing: [104, 26], abudhabi: [56, 20], pittsburgh: [-78, 26], both: [6, 60] };
  const arc = ([a, b], u) => { const p = at(CITY[a][0], CITY[a][1]), q = at(CITY[b][0], CITY[b][1]), w = acos(clamp(dot(p, q), -1, 1)), s = sin(w), k = [0, 1, 2].map(i => (p[i] * sin((1 - u) * w) + q[i] * sin(u * w)) / s), h = 1.012 + sin(u * PI) * .055 * w; return k.map(v => v * h); };
  window.Globe = class {
    constructor(box) {
      this.box = box; box.innerHTML = '<canvas></canvas>'; this.cv = box.firstChild; this.over = svg('svg', { class: 'pen', 'aria-hidden': 'true' }, box); const m = new Model(); m.ball(1, { n: 96, k: 56, part: 0, w: 1.15 });
      m.lines(window.COAST.map(l => { const o = []; for (let i = 0; i < l.length; i += 2) o.push(at(l[i] / 10, l[i + 1] / 10, 1.004)); return o; }), { w: .82 });
      for (const k in CITY) { const [lon, lat] = CITY[k], n = at(lon, lat), t = unit(cross([0, 1, 0], n)), b = cross(n, t), M = [...t, 0, ...n, 0, ...b, 0, ...n.map(v => v * 1.002), 1]; m.tube(.03, .03, .012, { part: 1, m: M, n: 28, w: .9 }); }
      this.pen = new Pen3D(this.cv, m); this.live = this.pen.load(new Model(), true); this.pen.tint[4 + 3] = 1; this.lon = 60; this.lat = 24; this.to = 'both'; this.v = 0; this.t = 0; this.fly = 0;
      this.names = Object.keys(CITY).map(k => { const t = svg('text', { 'text-anchor': k === 'beijing' ? 'start' : 'middle' }, this.over); t.innerHTML = `<tspan class="en">${CITY[k][2]}</tspan><tspan class="zh">${CITY[k][3]}</tspan>`; return [k, t]; });
      const c = getComputedStyle(box), g = n => { const v = c.getPropertyValue(n).trim().replace('#', ''); return [0, 2, 4].map(i => parseInt(v.slice(i, i + 2), 16) / 255); }; this.c = { cPaper: g('--paper'), cSide: g('--s-side'), cShade: g('--s-shade'), cWater: g('--paper'), nTop: g('--paper'), nSide: g('--paper'), cMark: g('--mark') }; this.ink = g('--ink');
      this.hands(); this.loop = new Loop(box, dt => this.step(dt)); new ResizeObserver(() => { this.measure(); this.step(0); }).observe(box);
    }
    measure() { this.w = this.box.clientWidth; this.h = this.box.clientHeight; this.over.setAttribute('viewBox', `${-this.w / 2} ${-this.h / 2} ${this.w} ${this.h}`); this.k = min(this.w, this.h) / 2 / 1.2; }
    hands() { const b = this.box; let g = null; b.addEventListener('pointerdown', e => { if (e.button) return; g = [e.clientX, e.clientY]; this.to = null; b.setPointerCapture(e.pointerId); b.classList.add('held'); }); b.addEventListener('pointermove', e => { if (!g) return; const dx = e.clientX - g[0], dy = e.clientY - g[1]; g = [e.clientX, e.clientY]; const s = 57 / this.k; this.lon -= dx * s; this.lat = clamp(this.lat + dy * s, -70, 80); this.v = -dx * s * 30; this.loop.wake(); }); const up = () => { g = null; b.classList.remove('held'); this.loop.wake(); }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
      b.addEventListener('keydown', e => { const d = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, 8], ArrowDown: [0, -8] }[e.key]; if (!d) return; e.preventDefault(); this.to = null; this.lon += d[0]; this.lat = clamp(this.lat + d[1], -70, 80); this.step(0); }); }
    go(k) { if (this.to === k) return; this.to = k; this.v = 0; this.loop.wake(); }
    step(dt) {
      if (!this.w) return false; let live = false; this.t += dt;
      if (this.to) { const [a, b] = LOOK[this.to]; let d = a - this.lon; d -= Math.round(d / 360) * 360; const e = b - this.lat, r = calm.matches ? 1 : 1 - exp(-dt * 3.4); this.lon += d * r; this.lat += e * r; live = abs(d) + abs(e) > .05; } else if (abs(this.v) > .5) { this.lon += this.v * dt; this.v *= exp(-dt * 3); live = true; }
      if (!calm.matches) { this.fly = (this.fly + dt / 5.2) % (1.2 * WAY.length); live = true; } this.draw(); return live;
    }
    draw() {
      const P = this.pen, m = new Model(), f = calm.matches ? -1 : this.fly; WAY.forEach((w, j) => { const n = 46; for (let i = 0; i < n; i += 2) m.lines([[arc(w, i / n), arc(w, (i + 1) / n)]], { w: 1 }); });
      const j = max(0, Math.floor(f / 1.2)), u = (f - j * 1.2) / 1.1; if (u > .02 && u < .98) { const e = ease(u) * .5 + u * .5, p = arc(WAY[j], e), q = arc(WAY[j], min(1, e + .02)), d = unit(q.map((v, i) => v - p[i])), n = unit(p), s = cross(d, n), z = .085 * min(1, sin(u * PI) * 3), pt = (a, b, c) => [0, 1, 2].map(i => p[i] + (d[i] * a + s[i] * b + n[i] * (c + .25)) * z); m.sheet([pt(1.1, 0, 0), pt(-.8, .72, .12), pt(-.55, .1, 0)], { mat: 2, part: 1, w: .8 }); m.sheet([pt(1.1, 0, 0), pt(-.55, -.1, 0), pt(-.8, -.72, .12)], { mat: 2, part: 1, w: .8 }); m.sheet([pt(1.1, 0, 0), pt(-.55, .1, 0), pt(-.62, 0, -.42), pt(-.55, -.1, 0)], { part: 1, w: .7 }); }
      P.fill(this.live, m); const eye = at(this.lon, this.lat);
      const x = [cos(this.lon * PI / 180), 0, -sin(this.lon * PI / 180)], sun = eye.map((v, i) => v * .75 - x[i] * .55 + (i === 1 ? .55 : 0)); P.draw({ w: this.w, h: this.h, dpr: min(2, devicePixelRatio || 1), eye, scale: this.k, target: [0, 0, 0], sun, lit: [1, 0, 0, 0], flat: true, colors: this.c, ink: [...this.ink, 1], wide: clamp(this.k / 190, .95, 1.4) });
      this.names.forEach(([k, t]) => { const p = at(CITY[k][0], CITY[k][1], 1), s = P.see(p), on = dot(unit(p), unit(eye)); const right = k === 'beijing'; t.setAttribute('x', s[0] + (right ? 14 : 0)); t.setAttribute('y', s[1] + (right ? 5 : 26)); t.style.opacity = clamp((on - .12) * 6); });
    }
  };
  const box = $('#globe'); try { const g = new window.Globe(box), rows = $$('#about [data-place]'); rows.forEach(r => { const on = () => { rows.forEach(x => x.classList.toggle('here', x === r)); g.go(r.dataset.place); }; r.addEventListener('pointerenter', on); r.addEventListener('focusin', on); r.addEventListener('click', on); }); rows[0].classList.add('here'); } catch (e) { box.parentNode.remove(); $('#about .bio').classList.add('alone'); }
})();

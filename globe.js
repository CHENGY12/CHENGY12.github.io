/* About: a globe drawn with the same pen, on a plain canvas, so that it never depends on 3D graphics.
   It turns to the place of the entry one points at; a paper plane flies the round between the places. */
(function () {
  'use strict';
  const { unit, cross, dot } = window.Solid, { $, $$, svg, calm, Loop, clamp, mix, ease } = window.Kit, { sin, cos, PI, min, max, abs, acos, exp, hypot, sqrt, round, floor } = Math;
  const at = (lon, lat, r = 1) => { const a = lon * PI / 180, b = lat * PI / 180; return [cos(b) * sin(a) * r, sin(b) * r, cos(b) * cos(a) * r]; };
  const CITY = { beijing: [116.4, 39.9, 'Beijing', '北京'], abudhabi: [54.4, 24.5, 'Abu Dhabi', '阿布扎比'], pittsburgh: [-80, 40.4, 'Pittsburgh', '匹兹堡'] }, WAY = [['beijing', 'abudhabi'], ['abudhabi', 'pittsburgh'], ['pittsburgh', 'beijing']];
  /* where to look for each entry: longitude, latitude; always from high in the north, where the whole round stays in sight */
  const LOOK = { both: [6, 60], abudhabi: [50, 58], beijing: [98, 62] };
  const spot = n => at(CITY[n][0], CITY[n][1]);
  const COAST = window.COAST.map(l => { const o = new Float32Array(l.length / 2 * 3); for (let i = 0; i < l.length; i += 2) o.set(at(l[i] / 10, l[i + 1] / 10), i / 2 * 3); return o; });
  const LEG = WAY.map(([a, b]) => { const p = spot(a), q = spot(b), w = acos(clamp(dot(p, q), -1, 1)); return { p, q, w }; });
  function arc({ p, q, w }, u) { const s = sin(w), h = 1.012 + sin(u * PI) * .055 * w; return [0, 1, 2].map(i => (p[i] * sin((1 - u) * w) + q[i] * sin(u * w)) / s * h); }
  /* the light on the ball, worked out once: paper, a cooler side, and a soft shade away from the sun */
  function ball({ paper, side, shade }) {
    const n = 300, cv = document.createElement('canvas'), g = cv.getContext('2d'), im = g.createImageData(n, n), rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), [P, S, D] = [paper, side, shade].map(rgb), soft = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, sun = unit([-.55, .42, 1.1]); cv.width = cv.height = n;
    for (let j = 0, o = 0; j < n; j++) for (let i = 0; i < n; i++, o += 4) { let x = (i + .5) / n * 2 - 1, y = 1 - (j + .5) / n * 2; const r = hypot(x, y); if (r > 1) { x /= r; y /= r; } const z = sqrt(max(0, 1 - x * x - y * y)), l = soft(0, .16, dot([x, y, z], sun)), t = soft(.15, .95, y * .766 + z * .643); for (let c = 0; c < 3; c++) im.data[o + c] = mix(D[c], mix(S[c], P[c], t), l); im.data[o + 3] = 255; }
    g.putImageData(im, 0, 0); return cv;
  }
  window.Globe = class {
    constructor(box) {
      this.box = box; box.innerHTML = '<canvas></canvas>'; this.cv = box.firstChild; this.g = this.cv.getContext('2d'); this.over = svg('svg', { class: 'pen', 'aria-hidden': 'true' }, box);
      const c = getComputedStyle(box), v = n => c.getPropertyValue(n).trim(); this.c = { ink: v('--ink'), mark: v('--mark'), paper: v('--paper'), side: v('--s-side'), shade: v('--s-shade') }; this.light = ball(this.c);
      this.lon = 60; this.lat = 30; this.to = 'both'; this.v = 0; this.fly = 0;
      this.names = Object.keys(CITY).map(k => { const t = svg('text', { 'text-anchor': k === 'beijing' ? 'start' : 'middle' }, this.over); t.innerHTML = `<tspan class="en">${CITY[k][2]}</tspan><tspan class="zh">${CITY[k][3]}</tspan>`; return [k, t]; });
      this.hands(); this.loop = new Loop(box, dt => this.step(dt)); this.cv.addEventListener('contextrestored', () => this.step(0)); new ResizeObserver(() => { this.measure(); this.step(0); }).observe(box);
    }
    measure() { this.w = this.box.clientWidth; this.h = this.box.clientHeight; this.over.setAttribute('viewBox', `${-this.w / 2} ${-this.h / 2} ${this.w} ${this.h}`); this.k = min(this.w, this.h) / 2 / 1.2; }
    hands() { const b = this.box; let g = null; b.addEventListener('pointerdown', e => { if (e.button) return; g = [e.clientX, e.clientY]; this.to = null; b.setPointerCapture(e.pointerId); b.classList.add('held'); }); b.addEventListener('pointermove', e => { if (!g) return; const dx = e.clientX - g[0], dy = e.clientY - g[1]; g = [e.clientX, e.clientY]; const s = 57 / this.k; this.lon -= dx * s; this.lat = clamp(this.lat + dy * s, -70, 80); this.v = -dx * s * 30; this.loop.wake(); }); const up = () => { g = null; b.classList.remove('held'); this.loop.wake(); }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
      b.addEventListener('keydown', e => { const d = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, 8], ArrowDown: [0, -8] }[e.key]; if (!d) return; e.preventDefault(); this.to = null; this.lon += d[0]; this.lat = clamp(this.lat + d[1], -70, 80); this.step(0); }); }
    go(k) { if (this.to === k) return; this.to = k; this.v = 0; this.loop.wake(); }
    step(dt) {
      if (!this.w) return false; let live = false;
      if (this.to) { const [a, b] = LOOK[this.to]; let d = a - this.lon; d -= round(d / 360) * 360; const e = b - this.lat, r = calm.matches ? 1 : 1 - exp(-dt * 3.4); this.lon += d * r; this.lat += e * r; live = abs(d) + abs(e) > .05; } else if (abs(this.v) > .5) { this.lon += this.v * dt; this.v *= exp(-dt * 3); live = true; }
      if (!calm.matches) { this.fly = (this.fly + dt / 5.2) % (1.2 * WAY.length); live = true; } this.draw(); return live;
    }
    draw() {
      const { g, k, w, h, c } = this, d = min(2, devicePixelRatio || 1), W = round(w * d), H = round(h * d), wide = clamp(k / 190, .95, 1.4); if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; }
      const a = this.lon * PI / 180, b = this.lat * PI / 180, X = [cos(a), 0, -sin(a)], Y = [-sin(b) * sin(a), cos(b), -sin(b) * cos(a)], Z = at(this.lon, this.lat), see = p => [dot(p, X) * k, -dot(p, Y) * k, dot(p, Z)], clear = q => q[2] > 0 || hypot(q[0], q[1]) > k;
      const disc = () => { g.beginPath(); g.arc(0, 0, k, 0, 2 * PI); }, shape = (l, close) => { g.beginPath(); l.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); if (close) g.closePath(); }, pen = (color, width) => { g.strokeStyle = color; g.lineWidth = width * wide; g.stroke(); };
      g.setTransform(d, 0, 0, d, W / 2, H / 2); g.clearRect(-w, -h, 2 * w, 2 * h); g.lineCap = g.lineJoin = 'round'; g.save(); disc(); g.clip(); g.drawImage(this.light, -k, -k, 2 * k, 2 * k); g.restore();
      g.beginPath(); for (const l of COAST) for (let i = 0, on = false; i < l.length; i += 3) { const x = l[i], y = l[i + 1], z = l[i + 2]; if (x * Z[0] + y * Z[1] + z * Z[2] <= 0) { on = false; continue; } const u = (x * X[0] + z * X[2]) * k, v = -(x * Y[0] + y * Y[1] + z * Y[2]) * k; if (on) g.lineTo(u, v); else g.moveTo(u, v); on = true; } pen(c.ink, .7); disc(); pen(c.ink, 1.15);
      /* the round: dashes of one length, with a little paper around them where they cross a coast */
      const dash = []; LEG.forEach(l => { const n = round(l.w / .082); for (let i = 0; i < n; i++) { const s = [0, .3, .6].map(e => see(arc(l, (i + .2 + e) / n))); for (let j = 0; j < 2; j++) if (clear(s[j]) && clear(s[j + 1])) dash.push([s[j], s[j + 1]]); } });
      for (const [color, width] of [[c.paper, 5.4], [c.mark, 2.1]]) { g.beginPath(); for (const [p, q] of dash) { g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); } pen(color, width); }
      for (const n in CITY) { const p = spot(n), s = unit(cross([0, 1, 0], p)), t = cross(p, s); if (dot(p, Z) < .02) continue; shape([...Array(28).keys()].map(i => see(p.map((v, j) => v + (s[j] * cos(i * PI / 14) + t[j] * sin(i * PI / 14)) * .034))), true); g.fillStyle = c.mark; g.fill(); pen(c.ink, 1); }
      const leg = floor(this.fly / 1.2), u = (this.fly - leg * 1.2) / 1.1; if (!calm.matches && u > .02 && u < .98) this.plane(LEG[leg], u, see, clear, shape, pen);
      this.names.forEach(([n, t]) => { const p = spot(n), q = see(p), right = n === 'beijing'; t.setAttribute('x', q[0] + (right ? 14 : 0)); t.setAttribute('y', q[1] + (right ? 5 : 26)); t.style.opacity = clamp((q[2] - .04) * 8); });
    }
    plane(leg, u, see, clear, shape, pen) {
      const { g, c } = this, e = ease(u) * .5 + u * .5, p = arc(leg, e), d = unit(arc(leg, min(1, e + .02)).map((v, i) => v - p[i])), n = unit(p), s = cross(d, n), z = .098 * min(1, sin(u * PI) * 3), pt = (a, b, h) => see([0, 1, 2].map(i => p[i] + (d[i] * a + s[i] * b + n[i] * (h + .25)) * z)); if (!clear(see(p))) return;
      [[[pt(1.1, 0, 0), pt(-.55, .1, 0), pt(-.62, 0, -.42), pt(-.55, -.1, 0)], .22], [[pt(1.1, 0, 0), pt(-.8, .72, .12), pt(-.55, .1, 0)], 0], [[pt(1.1, 0, 0), pt(-.55, -.1, 0), pt(-.8, -.72, .12)], .1]].map(f => [...f, f[0].reduce((m, q) => m + q[2], 0) / f[0].length]).sort((a, b) => a[2] - b[2]).forEach(([l, dark]) => { shape(l, true); g.fillStyle = c.mark; g.fill(); g.fillStyle = `rgba(0,0,0,${dark})`; g.fill(); pen(c.ink, .9); });
    }
  };
  const box = $('#globe'); try { const g = new window.Globe(box), rows = $$('#about [data-place]'); rows.forEach(r => { const on = () => { rows.forEach(x => x.classList.toggle('here', x === r)); g.go(r.dataset.place); }; r.addEventListener('pointerenter', on); r.addEventListener('focusin', on); r.addEventListener('click', on); }); rows[0].classList.add('here'); } catch (e) { box.parentNode.remove(); $('#about .bio').classList.add('alone'); }
})();

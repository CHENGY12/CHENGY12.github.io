/* Research, first figure: three cups, one ball, and a scroll on which the cups leave their tracks.
 * The cups look the same, so one picture cannot tell which of them holds the ball. The scroll keeps the pictures before it: once it is open as far as the moment when the ball was last seen, the track from there leads to the right cup.
 * What is drawn on the cups is worked out by track() from the open part of the scroll, never from the true place of the ball. */
(function () {
  'use strict';
  const { $, $$, bi, calm, Loop, clamp, mix, ease2 } = window.Kit, { sin, cos, PI, hypot, abs, min, max, round, floor, ceil, random } = Math;
  /* Lengths on the table: x to the right, y up, z towards the reader. The cups stand on z = 0; the shut scroll lies at SHUT, the open one ends at LONG. */
  const GAP = 1.5, WIDE = 2.36, BACK = -1.8, SHUT = .96, LONG = 4.2, DEEP = 1.16, BALL = .27, RIM = .5, FOOT = .455, TOP = .35, LIP = .085, TALL = 1.02, STEP = .02, SWAPS = 5, PACE = .53, FIRST = .3, NEAR = .3, QUICK = .62;
  const RING = [...Array(48).keys()].map(i => [cos(i / 24 * PI), sin(i / 24 * PI)]), SUN = [-.47, .8, .37], CAST = '#dbe3f3', SIDE = '#fbfcfe', SHADE = '#dfe6f4', INSIDE = '#ccd6ea';
  const S = q => q * q * q * (q * (q * 6 - 15) + 10), unS = x => { let a = 0, b = 1; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (S(m) < x) a = m; else b = m; } return x <= 0 ? 0 : x >= 1 ? 1 : (a + b) / 2; }, spot = i => (i - 1) * GAP;
  const hull = p => { p = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]); const half = q => { const h = []; for (const c of q) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (c[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (c[0] - h.at(-2)[0]) <= 1e-9) h.pop(); h.push(c); } h.pop(); return h; }; return half(p).concat(half(p.reverse())); };

  /* Which cups may hold the ball, judged from these pictures alone. A picture is { p: the places of the cups from left to right, k: what each one shows (0 closed, 1 the ball, 2 nothing) }.
   * At first every cup may. A ball that is seen settles it, an empty cup is out, and from one picture to the next a cup is the one that stood nearest. since: the picture from which only one is left. */
  function track(pics) {
    let may, was, since = -1;
    pics.forEach(({ p, k }, n) => {
      may = p.map(a => { if (!may) return true; let best = 0, near = 1e9; was.forEach((b, j) => { const d = hypot(a[0] - b[0], a[1] - b[1]); if (d < near) { near = d; best = j; } }); return may[best]; });
      const hit = k.indexOf(1); may = may.map((m, i) => hit < 0 ? m && k[i] !== 2 : i === hit); was = p;
      if (may.filter(Boolean).length > 1) since = -1; else if (since < 0) since = n;
    });
    return { may, since };
  }

  window.Cups = class {
    constructor(box) {
      box.innerHTML = `<p class="spell">${bi('Which cup hides the <mark>ball</mark>?', '<mark>球</mark>在哪个杯子里？')}</p>
        <div class="table" data-keys><canvas aria-hidden="true"></canvas><div class="pull" role="slider" tabindex="0" aria-orientation="vertical" aria-label="How much of the past is open" aria-valuemin="0" aria-valuemax="100"></div>${[1, 2, 3].map(i => `<button type="button" class="cup" aria-label="Cup ${i} of 3"></button>`).join('')}</div>
        <div class="acts"><button type="button" class="more">${bi('Shuffle', '打乱')}</button><div class="switch"><button type="button" data-o="0">${bi('One frame', '只看一帧')}</button><button type="button" data-o="1">${bi('With the past', '结合历史')}</button></div></div>`;
      this.box = box; this.table = $('.table', box); this.cv = $('canvas', box); this.c = this.cv.getContext('2d'); this.hit = $$('.cup', box); this.bar = $('.pull', box); this.btn = $('.acts .more', box); this.sw = $$('.switch button', box);
      this.cups = [0, 1, 2].map(i => ({ id: i, at: i, x: spot(i), z: 0, up: 0, lift: 0, v: 0, lean: 0, was: spot(i), show: 0, may: 3 })); this.ball = floor(random() * 3); this.s = 0; this.pics = []; this.todo = []; this.open = this.run = 1; this.busy = 0;
      this.past(); if (calm.matches) this.cups[this.ball].up = 1; else { this.open = 0; const o = new IntersectionObserver(e => { if (!e.at(-1).isIntersecting) return; o.disconnect(); if (this.used) return; this.busy = 1; this.wait(.5); this.tell(); }, { threshold: .6 }); o.observe(this.table); }
      this.hands(); this.loop = new Loop(this.table, dt => this.step(dt)); new ResizeObserver(() => { this.size(); this.draw(); }).observe(this.table); document.fonts?.ready.then(() => this.w && this.draw());
    }
    cup(i) { return this.cups.find(c => c.at === i); }
    get row() { return [...this.cups].sort((a, b) => a.x - b.x); }

    /* ---- the record: a picture for every STEP of the scroll. x and over are for the drawing: the place of each cup, and which one passed in front ---- */
    note() {
      const row = this.row, last = this.pics.at(-1), pic = { s: this.s, p: row.map(c => [c.x, c.z]), k: row.map(c => c.lift > .5 ? c.id === this.ball ? 1 : 2 : 0), x: this.cups.map(c => c.x), over: [] };
      if (last) for (let i = 0; i < 3; i++) for (let j = 0; j < i; j++) if ((last.x[i] - last.x[j]) * (pic.x[i] - pic.x[j]) < 0) pic.over.push(this.cups[i].z > this.cups[j].z ? i : j);
      this.pics.push(pic); while (this.pics.length > 2 && this.pics[1].s < this.s - LONG - .1) this.pics.shift(); this.fresh = true;
    }
    feed(d) { while (d > 1e-9) { const e = min(d, STEP); this.s += e; d -= e; this.note(); } }
    /* cup a slides to the place of cup b, which goes round behind it. Taken back, the swap takes its track off the scroll again */
    swap(a, b) { this.way = { a, b, xa: spot(a.at), xb: spot(b.at), q: 0, s: this.s }; }
    pass(q) { const w = this.way; while (abs(q - w.q) > 1e-6) { const d = clamp(q - w.q, -.04, .04); w.q += d; const x = S(w.q), h = sin(PI * w.q); w.a.x = mix(w.xa, w.xb, x); w.a.z = .1 * h; w.b.x = mix(w.xb, w.xa, x); w.b.z = -DEEP * h; this.s = w.s + w.q * PACE; if (d < 0) while (this.pics.length > 1 && this.pics.at(-1).s > this.s + 1e-9) this.pics.pop(); this.note(); } }
    settle() { const w = this.way; if (!w) return; this.pass(round(w.q)); if (w.q > .5) [w.a.at, w.b.at] = [w.b.at, w.a.at]; this.way = null; }
    plan(n) { let last = -1; return [...Array(n)].map(() => { let i = floor(random() * 2); if (i === last && random() < .7) i = 1 - i; last = i; return random() < .5 ? [i, i + 1] : [i + 1, i]; }); }
    /* a round without the show, so that there is a past from the start */
    past() { const c = this.cups[this.ball]; c.lift = 1; this.note(); c.lift = 0; this.feed(FIRST); this.plan(SWAPS).forEach(([a, b]) => { this.swap(this.cup(a), this.cup(b)); this.pass(1); this.settle(); }); this.feed(SHUT); }

    /* ---- what happens, one act after another ---- */
    act(time, go, then) { this.todo.push({ time: calm.matches ? 0 : time, go, then, t: 0 }); this.loop.wake(); }
    wait(time, then) { this.act(time, () => {}, then); }
    /* busy: 1 while the scroll opens by itself, which any hand may interrupt, 2 while the cups are shuffled */
    stop() { this.todo = []; this.busy = 0; this.show = false; this.settle(); }
    unroll(to, time) { let from; this.act(time, u => { from ??= this.open; this.turn(mix(from, to, ease2(u))); }); }
    turn(o) { this.open = clamp(o); this.look(this.open); this.fresh = true; }
    lids(list) { this.cups.forEach(c => { c.up = +list.includes(c); if (calm.matches) c.lift = c.up; }); if (calm.matches) this.note(); this.loop.wake(); }
    shuffle() {
      if (this.busy > 1) return; this.stop(); this.used = this.game = true; this.busy = 2; this.btn.disabled = true; this.lids([this.cups[this.ball]]); if (this.open) this.unroll(0, .35 + .6 * this.open); this.wait(.75, () => this.lids([])); this.wait(.38); this.act(.15, (u, d) => this.feed(d * FIRST));
      this.plan(SWAPS).forEach(([a, b], i) => this.act(QUICK * (i ? 1 : 1.3), u => { if (!this.way) this.swap(this.cup(a), this.cup(b)); this.pass(u); }, () => this.settle())); this.act(.3, (u, d) => this.feed(d * SHUT), () => { this.busy = 0; this.btn.disabled = false; });
    }
    /* A lifted cup. After a shuffle the scroll then opens to show the way the ball went. */
    tap(i) {
      if (this.busy > 1) return; this.stop(); const c = this.cup(i); this.used = true; if (!this.game) return this.lids(c.up ? [] : [c]);
      this.game = false; this.lids([c]); this.busy = 2; this.wait(.55, () => this.busy = 1); this.tell();
    }
    /* the scroll opens, the red pen runs along the track, and outside a round the cup it leads to is lifted */
    tell() { this.busy ||= 1; if (this.open === 1) { this.sure = null; this.fresh = true; } this.unroll(1, .1 + 1.3 * (1 - this.open)); this.wait(.01, () => { this.busy = 0; this.show = !this.game; }); }

    step(dt) {
      let left = dt, live = false;
      while (this.todo.length) { const a = this.todo[0], was = a.t; a.t = a.time ? min(1, a.t + left / a.time) : 1; left = max(0, left - (a.t - was) * a.time); a.go(a.t, a.t - was); if (a.t < 1) break; this.todo.shift(); a.then?.(); }
      for (const c of this.cups) {
        if (calm.matches) { c.lift = c.up; c.v = 0; } else if (c.lift !== c.up || c.v) { for (let i = 0; i < 4; i++) { c.v += ((c.up - c.lift) * 210 - c.v * 20) * dt / 4; c.lift += c.v * dt / 4; } if (c.lift <= 0 && !c.up || abs(c.up - c.lift) < .002 && abs(c.v) < .03) { c.lift = c.up; c.v = 0; } live = true; }
        const lean = calm.matches || !dt ? 0 : clamp((c.was - c.x) / dt * .03, -.13, .13); c.lean += (lean - c.lean) * min(1, dt * 16); c.was = c.x; if (abs(c.lean) > .001) live = true; else c.lean = 0;
      }
      const now = this.cups.map(c => c.lift > .5).join(); if (now !== this.lids0) { this.lids0 = now; this.note(); } if (this.fresh) this.think();
      if (this.sure && this.run < 1) { this.run = calm.matches ? 1 : min(1, this.run + dt / (.2 + .22 * (this.s - this.sure.s))); live = true; } if (this.run >= 1 && this.show) { this.show = false; if (this.sure) { this.sure.c.up = 1; live = true; } }
      for (const c of this.cups) { const to = +(c.may > 1 || c.may === 1 && this.run >= 1), d = to - c.show; if (d) { c.show = calm.matches || abs(d) < .02 ? to : c.show + d * min(1, dt * 12); live = true; } }
      this.draw(); return live || this.todo.length > 0;
    }
    /* what the open part of the scroll says about the cups; shut, there is only the present picture */
    think() {
      this.fresh = false; const from = this.open < .02 ? this.pics.length - 1 : this.pics.findIndex(p => p.s > this.s - this.roll + .06), pics = this.pics.slice(from).map((p, i, l) => i < l.length - 1 && this.s - p.s < NEAR ? { ...p, k: [0, 0, 0] } : p), { may, since } = track(pics), row = this.row, m = may.filter(Boolean).length;
      row.forEach((c, i) => c.may = may[i] ? m : 0); const s = since < 0 ? null : pics[since].s; if (s === null) this.sure = null; else { if (this.sure?.s !== s) this.run = this.s - s < .1 ? 1 : 0; this.sure = { s, c: row[may.indexOf(true)] }; }
      this.bar.setAttribute('aria-valuenow', round(this.open * 100)); this.sw.forEach(b => b.setAttribute('aria-pressed', +b.dataset.o ? this.open > .98 : this.open < .02));
    }

    /* ---- hands ---- */
    hands() {
      this.btn.addEventListener('click', () => this.shuffle()); this.sw.forEach(b => b.addEventListener('click', () => { if (this.busy > 1) return; this.stop(); this.used = true; this.lids([]); if (+b.dataset.o) this.tell(); else this.unroll(0, .25 + .95 * this.open); }));
      /* a cup is tapped to lift it, or dragged past its neighbours */
      this.hit.forEach((b, i) => {
        let g = null; b.addEventListener('pointerdown', e => { if (e.button || this.busy > 1) return; g = { x: e.clientX }; this.held = false; b.setPointerCapture(e.pointerId); });
        b.addEventListener('pointermove', e => { if (!g) return; const d = e.clientX - g.x; if (!this.held && abs(d) < 7) return; if (!this.held) { this.stop(); this.held = this.used = true; g.c = this.cup(i); this.lids([]); this.table.classList.add('held'); } this.carry(g.c, spot(i) + d / this.see(0, .4, 0)[2]); });
        for (const k of ['pointerup', 'pointercancel']) b.addEventListener(k, () => { if (!g) return; g = null; this.table.classList.remove('held'); this.drop(); });
        b.addEventListener('click', () => { if (this.held) { this.held = false; return; } this.tap(i); });
        b.addEventListener('keydown', e => { const to = i + ({ ArrowLeft: -1, ArrowRight: 1 }[e.key] || 0); if (to === i) return; e.preventDefault(); if (this.busy > 1 || !this.hit[to]) return; this.stop(); this.used = true; this.lids([]); this.act(.42, u => { if (!this.way) this.swap(this.cup(i), this.cup(to)); this.pass(u); }, () => this.settle()); this.hit[to].focus(); });
      });
      /* the scroll is pulled open and pushed shut */
      let y = null; this.bar.addEventListener('pointerdown', e => { if (e.button || this.busy > 1) return; this.stop(); this.used = true; this.bar.setPointerCapture(e.pointerId); y = e.clientY - this.edge(this.open); }); this.bar.addEventListener('pointermove', e => { if (y === null) return; let a = 0, b = 1; for (let i = 0; i < 16; i++) { const m = (a + b) / 2; if (this.edge(m) < e.clientY - y) a = m; else b = m; } this.turn(b > .985 ? 1 : a < .015 ? 0 : a); this.loop.wake(); });
      for (const k of ['pointerup', 'pointercancel']) this.bar.addEventListener(k, () => y = null);
      this.bar.addEventListener('keydown', e => { const o = this.open, to = { ArrowDown: o + .08, ArrowRight: o + .08, ArrowUp: o - .08, ArrowLeft: o - .08, PageDown: o + .25, PageUp: o - .25, Home: 0, End: 1 }[e.key]; if (to === undefined) return; e.preventDefault(); if (this.busy > 1) return; this.stop(); this.used = true; this.turn(to); this.loop.wake(); });
    }
    carry(c, x) {
      x = clamp(x, spot(0), spot(2)); for (let n = 0; n < 4; n++) {
        if (!this.way) { const d = x - spot(c.at); if (abs(d) < .004) break; this.swap(c, this.cup(c.at + (d > 0 ? 1 : -1))); } const w = this.way, r = (x - w.xa) / (w.xb - w.xa); this.pass(unS(clamp(r))); if (r > 0 && r < 1) break; this.settle(); if (abs(r) < 1e-6 || abs(r - 1) < 1e-6) break;
      } this.loop.wake();
    }
    drop() { const w = this.way; if (!w) return; const q = w.q, to = round(q); this.act(.08 + .4 * abs(to - q), u => this.pass(mix(q, to, u)), () => this.settle()); }

    /* ---- the camera, closer and lower while the scroll is shut ---- */
    size() { const w = this.w = this.table.clientWidth, k = this.k = min(w / 6.25, w < 460 ? 92 : 47); this.h = round(k * 6.05); this.table.style.height = this.h + 'px'; const d = this.d = min(3, max(1, devicePixelRatio || 1)); this.cv.width = round(w * d); this.cv.height = round(this.h * d); const g = getComputedStyle(this.box), v = n => g.getPropertyValue(n).trim(); [this.ink, this.mark, this.tint, this.hair, this.paper] = ['--ink', '--mark', '--tint', '--hair', '--paper'].map(v); this.font = g.fontFamily; this.f = w < 460 ? .9 : 1; this.look(this.open); }
    look(o) { const e = mix(.6, .96, o); this.eye = { k: this.k * mix(min(1.95, this.w / this.k / 5.72), 1, o), s: sin(e), c: cos(e), y: this.k * mix(3.3, 1.7, o) }; }
    see(x, y, z) { const e = this.eye, f = e.k * 17 / (17 - y * e.s - z * e.c); return [this.w / 2 + x * f, e.y - (y * e.c - z * e.s) * f, f]; }
    get roll() { return mix(SHUT, LONG, this.open); }
    edge(o) { const was = this.eye; this.look(o); const y = this.see(0, .1, mix(SHUT, LONG, o) + .1)[1]; this.eye = was; return y; }

    /* ---- drawing ---- */
    line(p, color, wide = 1.6, shut = false, fill) { const c = this.c; c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); if (shut) c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (color) { c.strokeStyle = color; c.lineWidth = wide * this.f; c.stroke(); } }
    draw() {
      if (!this.w) return; const { c, d } = this, z = this.roll; c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, this.w, this.h); c.lineJoin = c.lineCap = 'round'; c.textAlign = 'center'; c.textBaseline = 'middle';
      this.sheet(z); const all = [...this.cups].sort((a, b) => a.z - b.z); all.forEach(q => this.shadow(q)); all.forEach(q => this.vessel(q)); this.spool(z);
      this.hit.forEach((b, i) => { const [x, y, k] = this.see(spot(i), 0, 0), t = this.see(spot(i), TALL, 0)[1] - 6; b.style.transform = `translate(${(x - k * RIM).toFixed(1)}px, ${t.toFixed(1)}px)`; b.style.width = (k * RIM * 2).toFixed(1) + 'px'; b.style.height = (y - t + k * .32).toFixed(1) + 'px'; }); this.bar.style.transform = `translateY(${(this.edge(this.open) - 20).toFixed(1)}px)`;
    }
    sheet(z) {
      const { c, ink, mark, pics, s } = this, P = (x, z) => this.see(x, 0, z), Q = [P(-WIDE, z), P(-WIDE, BACK), P(WIDE, BACK), P(WIDE, z)]; this.line(Q, ink, 1.6, false, this.paper); c.save(); c.beginPath(); Q.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.clip();
      for (let t = ceil((s - z) / PACE) * PACE; t < s - BACK; t += PACE) this.line([P(-WIDE, s - t), P(WIDE, s - t)], this.hair, .8);
      /* the tracks, the upper one with a gap around it where two of them cross; the ball's is red from where it was seen, as far as the pen has come */
      const n = pics.length - 1, from = max(0, pics.findIndex(p => p.s > s - z - .05)), sure = this.sure, red = sure && s - sure.s > .1, tip = red ? mix(sure.s, s, this.run) : 0;
      const part = (i, a, b, test) => { const p = []; for (let k = a; k <= b; k++) if (!test || pics[k].s >= sure.s && pics[k].s <= tip) p.push(P(pics[k].x[i], s - pics[k].s)); return p; };
      const strand = (i, a, b, gap) => { const p = part(i, a, b); if (gap) { c.lineCap = 'butt'; this.line(p, this.paper, 9); c.lineCap = 'round'; } this.line(p, ink, 1.6); if (red && sure.c.id === i) { const r = part(i, a, b, true); if (r.length > 1) this.line(r, mark, 3.2); } };
      c.globalAlpha = clamp(this.open * 7); for (let i = 0; i < 3; i++) strand(i, from, n); for (let k = from; k <= n; k++) for (const i of pics[k].over) strand(i, max(from, k - 6), min(n, k + 6), true);
      let last = -1; for (let k = from; k <= n; k++) { const p = pics[k], i = p.k.findIndex(Boolean); if (i < 0 || p.s - last < .02 || s - p.s < NEAR) continue; last = p.s; const [x, y, r] = P(p.p[i][0], s - p.s); c.beginPath(); c.ellipse(x, y, r * .13, r * .13 * this.eye.s, 0, 0, 7); c.fillStyle = p.k[i] === 1 ? mark : this.paper; c.fill(); c.strokeStyle = ink; c.lineWidth = 1.6 * this.f; c.stroke(); }
      c.restore();
    }
    /* where a point of cup q is: tilted back about its far edge as it is lifted, leaning as it slides */
    spin(q) { const t = 1.12 * q.lift, ct = cos(t), st = sin(t), cl = cos(q.lean), sl = sin(q.lean); return (x, y, z) => { const X = x * cl + y * sl, Y = y * cl - x * sl + abs(sl) * RIM, a = z + RIM; return [X + q.x, Y * ct + a * st, a * ct - Y * st - RIM + q.z]; }; }
    shadow(q) {
      const { c } = this, T = this.spin(q), drop = p => this.see(p[0] - p[1] * SUN[0] / SUN[1], 0, p[2] - p[1] * SUN[2] / SUN[1]), ring = (r, y) => RING.map(([a, b]) => drop(T(a * r, y, b * r))); c.save(); c.globalCompositeOperation = 'multiply'; this.line(hull([...ring(RIM, 0), ...ring(TOP, TALL)]), null, 0, true, CAST);
      if (q.id === this.ball && q.lift > .12) this.line(hull(RING.map(([a, b]) => drop([q.x + a * BALL, BALL + b * BALL * .8, q.z + a * .1]))), null, 0, true, CAST); c.restore();
    }
    vessel(q) {
      const { c, ink, mark, eye } = this, T = this.spin(q), ring = (r, y) => RING.map(([a, b]) => this.see(...T(a * r, y, b * r))), rim = ring(RIM, 0), lip = ring(RIM, LIP), foot = ring(FOOT, LIP), top = ring(TOP, TALL), o = T(0, 0, 0), up = T(0, 1, 0).map((v, i) => v - o[i]), above = up[1] * eye.s + up[2] * eye.c > .02;
      const [bx, by, k] = this.see(q.x, BALL, q.z), r = k * BALL, disc = (x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 7); };
      const ball = () => { if (q.lift < .1 || q.id !== this.ball) return; disc(bx, by, r); c.fillStyle = mark; c.fill(); c.save(); c.clip(); c.beginPath(); c.arc(bx - r * .24, by - r * .3, r * 1.02, 0, 7); c.arc(bx, by, r * 1.4, 0, 7, true); c.fillStyle = 'rgba(70,10,20,.28)'; c.fill(); c.restore(); c.beginPath(); c.arc(bx, by, r * .66, 3.55, 4.35); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2 * this.f; c.stroke(); disc(bx, by, r); c.strokeStyle = ink; c.lineWidth = 1.6 * this.f; c.stroke(); };
      const wall = () => {
        this.line(hull([...foot, ...top]), null, 0, true, SIDE); const runs = []; let run; for (let i = 0; i < 96; i++) { const [a, b] = RING[i % 48], e = T(a, 0, b).map((v, j) => v - o[j]); if (e[0] * SUN[0] + e[1] * SUN[1] + e[2] * SUN[2] < -.1 && e[1] * eye.s + e[2] * eye.c > -.1) { if (!run) runs.push(run = []); run.push(i % 48); } else run = null; }
        const far = runs.sort((a, b) => b.length - a.length)[0]; if (far?.length > 1 && far.length < 48) this.line([...far.map(i => foot[i]), ...far.reverse().map(i => top[i])], null, 0, true, SHADE); this.line(hull([...foot, ...top]), ink, 1.6, true); if (above) this.line(top, ink, 1.6, true, this.paper);
      };
      if (above) { ball(); this.line(hull([...rim, ...lip]), ink, 1.6, true, this.paper); wall(); } else { wall(); this.line(hull([...rim, ...lip]), ink, 1.6, true, this.paper); this.line(ring(RIM - .05, 0), ink, 1.3, true, INSIDE); ball(); }
      /* the guess: a ball in dashes on the front of the cup, with its chance while there is more than one */
      const a = q.show * clamp(1 - q.lift * 5), gy = this.see(q.x, 0, q.z)[1] + k * ((TOP + RIM) * eye.s - TALL * eye.c) / 2; if (a < .01) return; c.save(); c.globalAlpha = a; disc(bx, gy, r * (.8 + .2 * q.show)); c.fillStyle = this.tint; c.fill(); c.setLineDash([r * .2, r * .2]); c.strokeStyle = mark; c.lineWidth = 1.9 * this.f; c.stroke(); if (q.may) q.said = q.may; if (q.said > 1) { c.fillStyle = mark; c.font = `600 ${round(clamp(r * .62, 13, 19))}px ${this.font}`; c.fillText('1/' + q.said, bx, gy + 1); } c.restore();
    }
    spool(z) {
      const { c } = this, r = mix(.17, .09, this.open), tube = (a, b, r, y, fill) => this.line(hull([a, b].flatMap(x => RING.map(([p, q]) => this.see(x, y + q * r, z + y + p * r)))), this.ink, 1.6, true, fill), at = (x, y, z) => this.see(x, y, z);
      c.save(); c.globalCompositeOperation = 'multiply'; this.line([at(-WIDE + .1, 0, z - r * .9), at(WIDE + .34, 0, z - r * .9), at(WIDE + .34, 0, z + r), at(-WIDE + .1, 0, z + r)], null, 0, true, CAST); c.restore(); tube(-WIDE - .25, -WIDE, r * .6, r, this.mark); tube(WIDE, WIDE + .25, r * .6, r, this.mark); tube(-WIDE - .03, WIDE + .03, r, r, this.paper); this.line([at(-WIDE, r * 1.45, z + r * 1.88), at(WIDE, r * 1.45, z + r * 1.88)], this.hair, 1.2);
    }
  };
  window.Cups.track = track;
})();

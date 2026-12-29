/* Research, third figure: edits of real videos by Causal Dioramas (https://sanshuiii.github.io/CausalDiorama/).
 * Each file in media/ holds the original above and the edit below, so both always show the same moment; the line decides how much of each is seen.
 * "What causes it" draws the scene's concepts over the fading picture, once for the original and once for the edit, and the same line parts the two. */
(function () {
  'use strict';
  const { $, $$, bi, svg, calm, Loop, clamp, mix, ease } = window.Kit, { min, max, round, hypot, atan2, PI } = Math, FPS = 24, W0 = 1120, H0 = 640;
  /* say   the instruction, shortened; <mark> is what it changes      rest  where the line stops, as a part of the width
   * nodes key: [name in the original, name in the edit, place in the original, place in the edit, side of the name (l or r), first frame]
   *       a name is null where there is no such thing, the edit's name is 0 where nothing changes; a place is [x, y] in parts of the frame or a list of [frame, x, y]
   * links cause, effect, and 1 to bend the arrow the other way, clear of a name */
  const SCENES = [
    { file: 'strawberry', rest: .44, say: ['Replace the falling dark fruit with a <mark>glossy red strawberry</mark>, and change the clear water to <mark>milk</mark>.', '把掉落的深色果子换成<mark>红草莓</mark>，把清水换成<mark>牛奶</mark>。'],
      nodes: {
        fruit: [['dark fruit', '深色果子'], ['strawberry', '草莓'], [[0, .55, .08], [24, .51, .27], [49, .5, .5], [74, .49, .66], [124, .49, .74]], [[0, .54, .2], [24, .533, .24], [49, .525, .5], [74, .51, .66], [124, .51, .74]], 'r'],
        liquid: [['water', '水'], ['milk', '牛奶'], [.8, .72], [.8, .72], 'r'], splash: [['splash', '水花'], ['milk splash', '奶花'], [.27, .36], [.27, .36], 'l', 44],
        glass: [['glass', '玻璃杯'], 0, [.045, .5], [.045, .5], 'r'], camera: [['camera', '镜头'], 0, [.5, .93], [.5, .93], 'r'] },
      links: [['fruit', 'splash'], ['liquid', 'splash']] },
    { file: 'cat', rest: .33, say: ['Replace the group of cats with a <mark>single black cat</mark>, change the weather to a <mark>foggy morning</mark>, and pan slowly <mark>to the right</mark>.', '把一群猫换成<mark>一只黑猫</mark>，把天气改成<mark>有雾的清晨</mark>，镜头缓缓<mark>向右摇</mark>。'],
      nodes: {
        cats: [['cats', '一群猫'], ['black cat', '黑猫'], [.21, .57], [[0, .46, .57], [21, .435, .57], [42, .405, .57], [64, .37, .57], [85, .345, .57], [107, .315, .57]], 'l'],
        weather: [['clear sky', '晴天'], ['fog', '雾'], [.12, .08], [.12, .08], 'r'], boats: [['boats', '船'], ['boats in fog', '雾里的船'], [.21, .31], [.21, .31], 'r'], road: [['sunlit road', '晒亮的路面'], ['grey road', '灰暗的路面'], [.08, .8], [.08, .8], 'r'],
        truck: [['truck', '卡车'], 0, [[0, .6, .3], [107, .56, .3]], [[0, .6, .3], [107, .47, .3]], 'r'], camera: [['camera', '镜头'], ['camera pans right', '镜头右摇'], [.62, .93], [.62, .93], 'r'] },
      links: [['weather', 'boats', 1], ['weather', 'road']] },
    { file: 'road', rest: .42, say: ['Add a <mark>silver SUV</mark> that slows down and falls behind, and <mark>tilt the camera</mark> gently down.', '加一辆<mark>银色 SUV</mark>，让它减速、逐渐落后，<mark>镜头微微下倾</mark>。'],
      nodes: {
        suv: [null, ['silver SUV', '银色 SUV'], [.5, .7], [[0, .55, .78], [18, .57, .77], [36, .605, .76], [54, .66, .74], [72, .75, .72], [90, .85, .72]], 'l'],
        camera: [['camera tilts up', '镜头上仰'], ['camera tilts down', '镜头下倾'], [.06, .55], [.06, .55], 'r'], view: [['less road in view', '路面渐少'], ['road stays in view', '路面留在画面里'], [.17, .9], [.17, .9], 'r'],
        rock: [['mountains', '山'], 0, [[0, .36, .3], [90, .42, .42]], [[0, .36, .3], [90, .36, .27]], 'r'], day: [['daylight', '日光'], 0, [.09, .09], [.09, .09], 'r'] },
      links: [['camera', 'view']] },
    { file: 'ruins', rest: .3, say: ['Add a <mark>lone traveler</mark> walking along the columns, and change the midday light to a <mark>golden sunset</mark>.', '加一位沿着石柱缓步行走的<mark>旅人</mark>，把正午的阳光换成<mark>金色的日落</mark>。'],
      nodes: {
        walker: [null, ['traveler', '旅人'], [.5, .8], [[0, .637, .8], [24, .6, .81], [49, .527, .8], [74, .44, .81], [99, .35, .82], [124, .3, .82]], 'r'],
        sun: [['midday sun', '正午的太阳'], ['sunset', '日落'], [.74, .2], [.74, .2], 'r'], sky: [['blue sky', '蓝天'], ['golden sky', '金色的天空'], [.27, .2], [.27, .2], 'l'], stone: [['pale stone', '浅色的石头'], ['golden stone', '金色的石头'], [.64, .44], [.64, .44], 'r'],
        castle: [['castle', '城堡'], 0, [[0, .59, .12], [124, .45, .12]], [[0, .59, .12], [124, .46, .12]], 'l'], camera: [['camera', '镜头'], 0, [.86, .93], [.86, .93], 'l'] },
      links: [['sun', 'sky', 1], ['sun', 'stone', 1]] }
  ];
  const place = (p, f) => { if (!Array.isArray(p[0])) return p; const i = p.findIndex(k => k[0] > f); if (i < 0) return p.at(-1).slice(1); if (!i) return p[0].slice(1); const [a, b] = [p[i - 1], p[i]], t = (f - a[0]) / (b[0] - a[0]); return [mix(a[1], b[1], t), mix(a[2], b[2], t)]; };

  window.Scene = class {
    constructor(box) {
      this.box = box; this.cut = calm.matches ? SCENES[0].rest : 1; this.veil = 0; this.deep = false; this.play = !calm.matches; this.i = -1;
      box.innerHTML = `<p class="spell">${SCENES.map(s => `<span>${bi(...s.say)}</span>`).join('')}</p><div class="film"><video muted playsinline loop preload="auto" tabindex="-1" aria-hidden="true"></video><canvas></canvas><div class="half"><svg class="net" aria-hidden="true"></svg><span>${bi('Original', '原片')}</span></div><div class="half"><svg class="net" aria-hidden="true"></svg><span>${bi('Edited', '编辑后')}</span></div><div class="cut" role="slider" tabindex="0" data-keys aria-label="How much of the original is shown" aria-valuemin="0" aria-valuemax="100"></div></div>
        <div class="reel">${SCENES.map((s, i) => `<button type="button" data-i="${i}"><img src="media/${s.file}-small.webp" width="364" height="208" alt="" loading="lazy"></button>`).join('')}</div>
        <div class="acts"><button type="button" class="more"></button><div class="switch"><button type="button" aria-pressed="true" data-d="">${bi('What you see', '看到的')}</button><button type="button" aria-pressed="false" data-d="1">${bi('What causes it', '背后的原因')}</button></div></div>`;
      this.say = $$('.spell > span', box); this.film = $('.film', box); this.cv = $('canvas', box); this.vid = $('video', box); this.half = $$('.half', box); this.net = $$('.net', box); this.bar = $('.cut', box); this.btn = $('.acts .more', box); this.vid.muted = true;
      this.vid.addEventListener('loadeddata', () => { this.ready = true; this.roll(); }); this.loop = new Loop(this.film, dt => this.step(dt));
      $$('.reel button', box).forEach(b => b.addEventListener('click', () => this.show(+b.dataset.i))); this.btn.addEventListener('click', () => { this.play = !this.play; this.button(); this.roll(); });
      $$('.switch button', box).forEach(b => b.addEventListener('click', () => { $$('.switch button', box).forEach(x => x.setAttribute('aria-pressed', x === b)); this.deep = !!b.dataset.d; this.slide(this.deep ? 0 : SCENES[this.i].rest, this.deep ? 1 : this.cut, .5); }));
      const drag = e => { const r = this.film.getBoundingClientRect(); this.trip = null; this.cut = clamp((e.clientX - r.left) / r.width); this.loop.wake(); this.paint(); };
      this.film.addEventListener('pointerdown', e => { if (e.button) return; this.film.setPointerCapture(e.pointerId); this.held = true; drag(e); }); this.film.addEventListener('pointermove', e => { if (this.held) drag(e); }); for (const k of ['pointerup', 'pointercancel']) this.film.addEventListener(k, () => this.held = false);
      this.bar.addEventListener('keydown', e => { const to = { ArrowLeft: this.cut - .05, ArrowDown: this.cut - .05, ArrowRight: this.cut + .05, ArrowUp: this.cut + .05, Home: 0, End: 1 }[e.key]; if (to === undefined) return; e.preventDefault(); this.trip = null; this.cut = clamp(to); this.paint(); });
      /* nothing is loaded until the figure is near, and nothing plays while it is out of sight */
      const near = new IntersectionObserver(e => { if (e.at(-1).isIntersecting) { near.disconnect(); this.show(0); } }, { rootMargin: '600px 0px' }); near.observe(this.film);
      new IntersectionObserver(e => { this.seen = e.at(-1).isIntersecting; if (this.seen && this.wait) { this.wait = false; this.slide(SCENES[this.i].rest, 1, .7); } this.roll(); }, { threshold: .35 }).observe(this.film);
      new ResizeObserver(() => { this.size(); this.paint(); }).observe(this.film); this.button();
    }
    button() { this.btn.innerHTML = this.play ? bi('Pause', '暂停') : bi('Play', '播放'); }
    roll() { if (this.ready && this.seen && this.play) this.vid.play().catch(e => { if (e.name === 'NotAllowedError') { this.play = false; this.button(); } }); else this.vid.pause(); this.loop.wake(); }
    /* moves the line from one place to another after a short wait */
    slide(to, from = this.cut, wait = 0) { if (calm.matches) { this.cut = to; this.veil = +this.deep; this.paint(); return; } this.cut = from; this.trip = { from, to, t: -wait }; this.loop.wake(); }
    show(i) {
      if (i === this.i) return; const s = SCENES[i], first = this.i < 0; this.i = i; this.say.forEach((x, j) => x.classList.toggle('on', j === i)); $$('.reel button', this.box).forEach((b, j) => { b.setAttribute('aria-pressed', j === i); b.setAttribute('aria-label', SCENES[j].say[0].replace(/<\/?mark>/g, '')); });
      this.ready = false; this.vid.pause(); this.vid.src = `media/${s.file}.mp4`; this.vid.load(); this.draw(s); const img = new Image();
      img.onload = () => { if (this.i !== i) return; this.still = img; if (first && !this.seen && !calm.matches) this.wait = true; else this.slide(this.deep ? 0 : s.rest, 1, .5); this.paint(); }; img.src = `media/${s.file}.webp`;
    }
    size() { this.w = this.film.clientWidth; this.h = this.film.clientHeight; const d = min(2, devicePixelRatio || 1, W0 / this.w * 1.2); this.cv.width = round(this.w * d); this.cv.height = round(this.h * d); this.d = d; }
    step(dt) {
      if (this.trip) { const t = this.trip; t.t += dt; this.cut = mix(t.from, t.to, ease(clamp(t.t / 1.5))); if (t.t >= 1.5) this.trip = null; }
      const v = +this.deep - this.veil; this.veil += clamp(v, -dt * 2.4, dt * 2.4); this.paint(); return !this.vid.paused || !!this.trip || abs(v) > .001;
    }
    paint() {
      const src = this.ready && this.vid.readyState > 1 ? this.vid : this.ready ? null : this.still, { w, h, d } = this; if (!w || this.i < 0) return; const x = round(this.cut * w * d) / d;
      if (src) { const c = this.cv.getContext('2d'), k = W0 / w; c.setTransform(d, 0, 0, d, 0, 0); c.globalAlpha = 1; if (x > 0) c.drawImage(src, 0, 0, x * k, H0 - 1, 0, 0, x, h); if (x < w) c.drawImage(src, x * k, H0 + 1, (w - x) * k, H0 - 1, x, 0, w - x, h); if (this.veil) { c.globalAlpha = .74 * ease(this.veil); c.fillStyle = '#f4f7fe'; c.fillRect(0, 0, w, h); } }
      this.half[0].style.clipPath = `inset(0 ${w - x}px 0 0)`; this.half[1].style.clipPath = `inset(0 0 0 ${x}px)`; this.bar.style.transform = `translateX(${x}px)`; this.bar.setAttribute('aria-valuenow', round(this.cut * 100));
      this.net.forEach(n => n.style.opacity = ease(this.veil)); if (this.veil) this.follow(this.ready ? this.vid.currentTime * FPS : 0);
    }

    /* ---- the concepts ---- */
    draw(s) {
      this.marks = this.net.map((n, side) => { n.innerHTML = ''; const E = svg('g', { class: 'edges' }, n), G = svg('g', { class: 'nodes' }, n), at = {};
        for (const k in s.nodes) { const [a, b, pa, pb, lay, from = 0] = s.nodes[k], name = side ? b || a : a; if (!name || side && b === null) continue; const g = svg('g', { class: side && b ? 'new' : '' }, G); svg('circle', { r: 7.5 }, g); const t = svg('text', { x: lay === 'l' ? -14 : 14, y: 5.5, 'text-anchor': lay === 'l' ? 'end' : 'start' }, g); t.innerHTML = `<tspan class="en">${name[0]}</tspan><tspan class="zh">${name[1]}</tspan>`; at[k] = { g, p: side ? pb : pa, from }; }
        return { at, links: s.links.filter(([a, b]) => at[a] && at[b]).map(([a, b, turn]) => ({ a: at[a], b: at[b], turn: turn ? -1 : 1, g: svg('g', {}, E) })).map(l => ({ ...l, line: svg('path', { fill: 'none' }, l.g), tip: svg('path', { class: 'tip' }, l.g) })) }; });
    }
    follow(f) {
      const { w, h } = this;
      for (const { at, links } of this.marks) {
        for (const k in at) { const o = at[k]; [o.x, o.y] = place(o.p, f); o.x *= w; o.y *= h; o.on = calm.matches ? 1 : clamp((f - o.from + 5) / 5); o.g.setAttribute('transform', `translate(${o.x.toFixed(1)} ${o.y.toFixed(1)})`); o.g.style.opacity = o.on; }
        for (const { a, b, turn, g, line, tip } of links) {
          const L = hypot(b.x - a.x, b.y - a.y) || 1, s = b.x > a.x ? turn : -turn, m = [(a.x + b.x) / 2 + (b.y - a.y) * .16 * s, (a.y + b.y) / 2 - (b.x - a.x) * .16 * s], cut = (p, r) => { const d = hypot(m[0] - p.x, m[1] - p.y) || 1; return [p.x + (m[0] - p.x) / d * r, p.y + (m[1] - p.y) / d * r]; }, p = cut(a, 9), e = cut(b, 11), q = cut(b, 18), z = atan2(b.y - m[1], b.x - m[0]) * 180 / PI;
          line.setAttribute('d', `M${p.map(n => n.toFixed(1))}Q${m.map(n => n.toFixed(1))} ${q.map(n => n.toFixed(1))}`); tip.setAttribute('d', 'M0 0L-9-4.2V4.2Z'); tip.setAttribute('transform', `translate(${e.map(n => n.toFixed(1))}) rotate(${z.toFixed(1)})`); g.style.opacity = L < 40 ? 0 : min(a.on, b.on);
        }
      }
    }
  };
  const abs = Math.abs;
})();

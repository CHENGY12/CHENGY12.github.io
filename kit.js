/* Small helpers shared by all sections. */
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg', calm = matchMedia('(prefers-reduced-motion: reduce)');
  const svg = (tag, attrs = {}, to) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); to?.append(e); return e; };
  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t;
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, ease2 = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const DAGGER = '<span class="dagger">†</span>', bi = (en, zh) => `<span class="en">${en}</span><span class="zh">${zh}</span>`;
  /* calls draw(seconds) for as long as the box is on screen and draw returns true; wake() starts it again */
  class Loop {
    constructor(box, draw) { this.draw = draw; this.seen = false; new IntersectionObserver(e => { this.seen = e[e.length - 1].isIntersecting; this.wake(); }).observe(box); document.addEventListener('visibilitychange', () => this.wake()); }
    wake() { if (this.raf || !this.seen || document.hidden) return; let last = performance.now(); const f = t => { this.raf = 0; const dt = Math.min(.05, Math.max(0, (t - last) / 1000)); last = t; if (this.draw(dt) && this.seen && !document.hidden) this.raf = requestAnimationFrame(f); }; this.raf = requestAnimationFrame(f); }
  }
  window.Kit = {
    $: (s, r = document) => r.querySelector(s), $$: (s, r = document) => [...r.querySelectorAll(s)], svg, calm, Loop, clamp, mix, ease, ease2,
    bi,
    title: p => { const t = p.t.replace(/&/g, '&amp;').replace(/</g, '&lt;'); return p.u ? `<a href="${p.u}">${t}</a>` : t; },
    /* the authors of a paper; a raised dagger follows the name where the paper is marked corr */
    authors: p => p.a.replace(/Guangyi Chen(\*?)/, (m, star) => `<b>Guangyi Chen</b>${star}${p.corr ? DAGGER : ''}`),
    /* what the marks in these papers' author lists mean */
    marks: ps => { const s = ps.some(p => p.a.includes('*')), c = ps.some(p => p.corr); return bi([s && '* equal contribution', c && DAGGER + ' corresponding author'].filter(Boolean).join(', '), [s && '* 共同贡献', c && DAGGER + ' 通讯作者'].filter(Boolean).join('，')); },
    /* a line of text under a picture, centred on x as far as the width allows; no text, no line */
    caption: (el, html = '', x = 0) => { el.innerHTML = html && `<span>${html}</span>`; const s = el.firstChild, w = s && Math.ceil(s.getBoundingClientRect().width); if (s) s.style.marginLeft = Math.max(0, Math.min(el.clientWidth - w, x - w / 2)) + 'px'; },
    MONTH: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    /* the paper with this title start */
    find: t => window.SITE.papers.find(p => p.t === t) || window.SITE.papers.find(p => p.t.startsWith(t))
  };
})();

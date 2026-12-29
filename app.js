/* Sections, language, and the way from one section to the next. */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement, body = document.body, main = $('main'), { clamp, mix } = window.Kit;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };
  const ORDER = ['home', 'news', 'research', 'publications', 'about'], VIEW = ORDER.map(id => document.getElementById(id));
  const NAME = { en: ['', 'News', 'Research', 'Publications', 'About'], zh: ['', '新闻', '研究', '论文', '关于'] };
  let lang = store.get('lang') === 'zh' ? 'zh' : 'en', now = 0, aim = 0, at = 0, raf = 0, moving = false, dest = null, slot = {}; const kept = ORDER.map(() => 0);

  /* ---- the strip follows the scroll position: tall at the top of a section, slim further down ---- */
  const el = $('#strip'), who = $('.who', el);
  const strip = window.strip = new window.Strip(el);
  const px = n => parseFloat(getComputedStyle(root).getPropertyValue(n));
  let head = px('--head'), slim = px('--slim');
  function shade(y) { const s = clamp((y - 8) / 90); el.style.setProperty('--now', mix(head, slim, s) + 'px'); el.style.setProperty('--under', clamp((y - 4) / 30)); el.style.setProperty('--s', s); el.style.setProperty('--v', s > .6 ? 'hidden' : 'visible'); strip.small = s; }
  addEventListener('scroll', () => { if (!moving) shade(scrollY); }, { passive: true });

  /* ---- moving ---- the old section leaves and the new one comes in beside it, from the side where its label stands; both are fixed pages until then */
  function lift() {
    if (moving) return; moving = true; kept[now] = scrollY; const h = body.scrollHeight; main.classList.add('move'); body.style.height = h + 'px'; slot = { [now]: 0 }; at = 0; VIEW[now].scrollTop = kept[now];
  }
  function place(u) {
    at = u; const w = innerWidth, y = [0, 0]; VIEW.forEach((s, i) => { const d = slot[i] - u, near = Math.abs(d) < 1; s.classList.toggle('near', near); if (near) { s.style.transform = `translate3d(${(d * w).toFixed(2)}px,0,0)`; y[d > 0 ? 1 : 0] = kept[i]; } }); const f = u - Math.floor(u); shade(f ? mix(y[0], y[1], f) : y[0]);
  }
  const spot = v => Math.max(0, dest.getBoundingClientRect().top - v.getBoundingClientRect().top - slim - 26);
  function land(k) {
    moving = false; now = aim = k; main.classList.remove('move'); body.style.height = ''; VIEW.forEach((v, i) => { v.classList.remove('near'); v.style.transform = ''; v.classList.toggle('on', i === k); }); if (dest) { kept[k] = spot(VIEW[k]); dest = null; }
    scrollTo({ top: kept[k], behavior: 'instant' }); shade(kept[k]); mark(k); dispatchEvent(new CustomEvent('arrive', { detail: ORDER[k] }));
  }
  function mark(k) { who.classList.toggle('off', k === 0); strip.links.forEach((a, i) => i === k ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); document.title = (NAME[lang][k] ? NAME[lang][k] + (lang === 'zh' ? '｜陈广义' : ', Guangyi Chen') : lang === 'zh' ? '陈广义 Guangyi Chen' : 'Guangyi Chen'); }
  function ride(k, push) {
    cancelAnimationFrame(raf); if (push && location.hash.slice(1) !== ORDER[k]) { try { history.pushState(null, '', '#' + ORDER[k]); } catch { /* an embedded page may not */ } } mark(k);
    const still = calm.matches || document.hidden; strip.to(k, still); if (still) return land(k);
    lift(); if (!(k in slot)) { const s = Object.values(slot); slot[k] = k > aim ? Math.max(...s) + 1 : Math.min(...s) - 1; } aim = k; if (dest) { VIEW[k].scrollTop = 0; kept[k] = spot(VIEW[k]); } VIEW[k].scrollTop = kept[k];
    const from = at, d = slot[k] - from, ms = 760, t0 = performance.now(), e = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const step = t => { const p = clamp((t - t0) / ms); if (p >= 1) return land(k); place(from + d * e(p)); raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step);
  }
  function go(id, push = true, focus = false, to = null) { const k = ORDER.indexOf(id); if (k < 0 || moving && k === aim) return; dest = k === now && !moving ? null : to; if (k === now && !moving) { scrollTo({ top: 0, behavior: calm.matches ? 'instant' : 'smooth' }); strip.to(k, calm.matches); return; } kept[k] = 0; ride(k, push); if (focus) addEventListener('arrive', () => $('h1', VIEW[k]).focus({ preventScroll: true }), { once: true }); }
  window.go = go;

  document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return; const id = a.hash.slice(1); if (ORDER.includes(id)) { e.preventDefault(); go(id, true, e.detail === 0, a.dataset.to ? $$('.topic')[a.dataset.to] : null); } });
  addEventListener('popstate', () => { const k = Math.max(0, ORDER.indexOf(location.hash.slice(1))); if (k !== aim) ride(k, false); });
  addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.closest('[data-keys]')) return; const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { const k = clamp(aim + d, 0, ORDER.length - 1); if (k !== aim) { e.preventDefault(); go(ORDER[k]); } } });

  /* ---- language ---- */
  function speak(l) { lang = l; body.dataset.lang = l; root.lang = l === 'zh' ? 'zh-CN' : 'en'; store.set('lang', l); strip.measure(); mark(now); dispatchEvent(new CustomEvent('speak', { detail: l })); }
  /* the Chinese type is fetched when someone reaches for the button, and the page changes once it is there (or after .7 s) */
  let want = lang; const button = $('.lang', el), type = () => Promise.all([300, 400, 600].map(w => document.fonts.load(w + ' 20px WenKai', '陈'))).catch(() => {});
  ['pointerenter', 'pointerdown', 'focus'].forEach(t => button.addEventListener(t, type, { once: true }));
  button.addEventListener('click', () => { want = want === 'zh' ? 'en' : 'zh'; if (want === 'en') return speak('en'); Promise.race([type(), new Promise(r => setTimeout(r, 700))]).then(() => { if (want !== lang) speak(want); }); });
  document.fonts.addEventListener?.('loadingdone', () => strip.measure());

  let wide = innerWidth; addEventListener('resize', () => { strip.measure(); head = px('--head'); slim = px('--slim'); shade(moving ? 0 : scrollY); if (innerWidth !== wide) { wide = innerWidth; if (moving) place(at); } });
  now = aim = Math.max(0, ORDER.indexOf(location.hash.slice(1))); speak(lang); if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; land(now); if (calm.matches || document.hidden) strip.to(now, true); else strip.start(now);
  document.fonts.ready.then(() => { strip.measure(); head = px('--head'); slim = px('--slim'); shade(scrollY); });
})();

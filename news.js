/* News: the year as a line with one sheet for every accepted paper, and the items below it. */
(function () {
  'use strict';
  const { $, $$, bi, svg, calm, title, authors, marks, caption, MONTH } = window.Kit, { papers, news } = window.SITE;
  const VENUE = { 1: 'ICLR', 2: 'CVPR', 4: 'ACL', 5: 'ICML', 6: 'ECCV', 8: 'EMNLP', 9: 'NeurIPS', 11: 'TPAMI' }, box = $('#year'), log = $('#log'), line = $('#sheetname');
  const items = news.map(n => ({ ...n, list: n.n ? papers.filter(p => p.y === 2026 && p.v.startsWith(VENUE[n.m])) : [] }));

  /* ---- the items ---- */
  const key = ps => ps.some(p => p.corr || p.a.includes('*')) ? `<p class="key">${marks(ps)}</p>` : '';
  log.innerHTML = items.map((n, i) => `<li id="n${i}"${i && items[i - 1].m === n.m ? ' class="same"' : ''}><p class="when">${bi(MONTH[n.m - 1], n.m + ' 月')}</p><div><p>${bi(n.en, n.zh)}</p>${n.list.length ? `<button type="button" class="more" aria-expanded="false" aria-controls="n${i}-list">${bi(n.list.length === 1 ? 'Paper' : 'Papers', '论文')}</button><div class="fold" id="n${i}-list"><div><ul>${n.list.map(p => `<li data-t="${p.t.replace(/"/g, '&quot;')}"><span class="t">${title(p)}</span><small>${authors(p)}</small></li>`).join('')}</ul>${key(n.list)}</div></div>` : ''}</div></li>`).join('');
  const open = (i, on) => { const b = $('button', $('#n' + i)); if (!b) return; b.setAttribute('aria-expanded', on); $('.fold', $('#n' + i)).inert = !on; };
  items.forEach((n, i) => { const b = $('button', $('#n' + i)); if (!b) return; open(i, false); b.addEventListener('click', () => open(i, b.getAttribute('aria-expanded') !== 'true')); });

  /* ---- the year ---- */
  /* one sheet at a time is raised and named: the one pointed at, or else the one clicked last */
  let kept = null, up = null;
  const show = c => { up?.classList.remove('on'); up = c?.at; if (!up) return caption(line); up.classList.add('on'); const r = up.getBoundingClientRect(); caption(line, c.html, r.left + r.width / 2 - line.getBoundingClientRect().left); };
  const paper = (w, h) => { const f = w * .28, a = w * .2; return `<path class="p" d="M0 0H${w - f}L${w} ${f}V${h}H0Z"/><path d="M${w - f} 0V${f}H${w}M${a} ${h * .42}H${w - a}M${a} ${h * .6}H${w - a}M${a} ${h * .78}H${w * .58}"/>`; };
  /* the news comes in four kinds. Papers are sheets; the other three have one mark each: a speaker for talks and tutorials, a cup for awards, a group of people for events */
  const EXTRA = {
    talk: '<path class="y" d="M-12.5 0C-12.5-8.4-7.4-11 0-11S12.5-8.4 12.5 0Z"/><circle class="p" cy="-18.6" r="6.2"/><path class="p" d="M-10 5.4H10L7.2 24H-7.2Z"/><path class="p" d="M-17.5 0H17.5L14.6 5.4H-14.6Z"/>',
    award: '<path d="M-12-18.500H-19.500C-19.500-8.500-16-4.500-9.500-3.500M12-18.500H19.500C19.500-8.500 16-4.500 9.500-3.500"/><path class="p" d="M-3 1L-4.200 14H4.200L3 1Z"/><path class="y" d="M-12.500-24H12.500V-13C12.500-3 7.500 3 0 3S-12.500-3-12.500-13Z"/><path class="s" d="M0-20.500L2.200-15.300 7.800-14.800 3.600-11.100 4.800-5.600 0-8.500-4.800-5.600-3.600-11.100-7.800-14.800-2.200-15.300Z"/><path class="p" d="M-11.500 24V18Q-11.500 14-7.500 14H7.500Q11.500 14 11.500 18V24Z"/>',
    event: '<path class="p" d="M-28 24V15C-28 6.500-23.500 3-17.500 3S-7 6.500-7 15V24ZM28 24V15C28 6.500 23.500 3 17.500 3S7 6.500 7 15V24Z"/><circle class="p" cx="-17.500" cy="-4" r="5.400"/><circle class="p" cx="17.500" cy="-4" r="5.400"/><path class="y" d="M-12 24V10C-12 .5-7-3.500 0-3.500S12 .5 12 10V24Z"/><circle class="p" cy="-12" r="6.200"/>'
  };
  function draw() {
    const W = box.clientWidth; if (!W) return; const phone = W < 720, rows = phone ? 2 : 1, per = 12 / rows, w = phone ? 25 : 42, h = w * 1.3, step = phone ? 7 : 15, big = phone ? .52 : 1, rowH = phone ? 112 : 168, H = rowH * rows + 4;
    const month = [...Array(12).keys()].map(i => { const m = i + 1, list = items.flatMap((n, j) => n.m === m ? n.list.map(p => ({ i: j, p })) : []), extra = items.flatMap((n, j) => n.m === m && !n.list.length ? [j] : []).reverse(), room = (extra.length > 1 ? 58 : 52) * big, pile = list.length ? w + (list.length - 1) * step : 0; return { m, list, extra, room, pile, need: pile + extra.length * room }; });
    box.replaceChildren(); show(kept = null); const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H }, box);
    for (let r = 0; r < rows; r++) {                                       // full months get more room than empty ones
      const row = month.slice(r * per, (r + 1) * per), y = (r + 1) * rowH - 34, free = (W - row.reduce((a, q) => a + q.need, 0)) / per; svg('path', { d: `M0 ${y}H${W}` }, s); let x0 = 0;
      row.forEach(({ m, list, extra, room, pile, need }) => {
        const cell = need + free, x = x0 + cell / 2, left = x - need / 2, k = list.length, mid = left + pile / 2; x0 += cell;
        const t = svg('text', { x, y: y + 23, 'text-anchor': 'middle' }, s); t.innerHTML = `<tspan class="en">${MONTH[m - 1].slice(0, 3)}</tspan><tspan class="zh">${m}月</tspan>`; svg('path', { d: `M${x} ${y}v6` }, s);
        extra.forEach((i, n) => { const g = svg('a', { href: '#news', class: 'sheet', transform: `translate(${left + pile + (pile ? 31 * big : room / 2) + n * room} ${y - 24 * big}) scale(${big})` }, s); g.innerHTML = '<g>' + EXTRA[items[i].art] + '</g>'; act(g, i, null, bi(...items[i].name)); });
        list.forEach(({ i, p }, j) => { const u = j - (k - 1) / 2, a = u * 4.5, dip = Math.sin(Math.abs(a) * Math.PI / 180) * w / 2, g = svg('a', { href: '#news', class: 'sheet', transform: `translate(${(mid + u * step - w / 2).toFixed(1)} ${(y - h - dip).toFixed(1)}) rotate(${a.toFixed(1)} ${w / 2} ${h})` }, s); g.innerHTML = `<g>${paper(w, h)}</g>`; act(g, i, p, p.t); });
        if (k) { const v = svg('text', { x: mid, y: y - h - (phone ? 13 : 20), 'text-anchor': 'middle', class: 'venue' }, s); v.textContent = VENUE[m]; }
      });
    }
  }
  function act(g, i, p, name) {
    g.setAttribute('aria-label', p ? p.t : items[i].name[0]); const me = { html: name, at: g }, on = () => { show(me); $('#n' + i).classList.add('lit'); }, off = () => { show(kept); $('#n' + i).classList.remove('lit'); };
    g.addEventListener('pointerenter', on); g.addEventListener('pointerleave', off); g.addEventListener('focus', on); g.addEventListener('blur', off);
    g.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); show(kept = me); open(i, true); $$('.lit', log).forEach(x => x.classList.remove('lit')); const li = p && $$('[data-t]', $('#n' + i)).find(x => x.dataset.t === p.t) || $('#n' + i); li.classList.add('lit'); setTimeout(() => li.classList.remove('lit'), 2600); const r = $('#n' + i).getBoundingClientRect(); scrollTo({ top: scrollY + r.top - innerHeight * .3, behavior: calm.matches ? 'instant' : 'smooth' }); });
  }
  let last = 0; new ResizeObserver(() => { if (box.clientWidth !== last) { last = box.clientWidth; draw(); } }).observe(line);
})();

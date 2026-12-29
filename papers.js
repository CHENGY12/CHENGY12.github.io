/* Publications: a shelf with one book for every paper, and the list below it. */
(function () {
  'use strict';
  const { $, $$, bi, svg, calm, title, authors, marks, caption } = window.Kit, { papers } = window.SITE, box = $('#shelf'), name = $('#bookname'), list = $('#papers'), want = { list: 'short', tag: '', q: '' };
  const nshort = papers.filter(p => p.short).length;
  const LONG = { NeurIPS: 'Advances in Neural Information Processing Systems', ICLR: 'International Conference on Learning Representations', ICML: 'International Conference on Machine Learning', CVPR: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition', ICCV: 'IEEE/CVF International Conference on Computer Vision', ECCV: 'European Conference on Computer Vision', ACL: 'Annual Meeting of the Association for Computational Linguistics', EMNLP: 'Conference on Empirical Methods in Natural Language Processing', 'EMNLP Findings': 'Findings of the Association for Computational Linguistics: EMNLP', AAAI: 'AAAI Conference on Artificial Intelligence', WWW: 'The Web Conference', ICASSP: 'IEEE International Conference on Acoustics, Speech and Signal Processing', ICME: 'IEEE International Conference on Multimedia and Expo', ICIP: 'IEEE International Conference on Image Processing', TPAMI: 'IEEE Transactions on Pattern Analysis and Machine Intelligence', TIP: 'IEEE Transactions on Image Processing' };
  const SKIP = new Set(['a', 'an', 'the', 'on', 'of', 'in', 'to', 'for', 'and', 'with', 'how', 'towards', 'toward']);
  const bib = p => { const who = p.a.replace(/[*†‡]/g, '').split(/,\s*/), key = who[0].split(' ').pop().toLowerCase().replace(/[^a-z]/g, '') + p.y + p.t.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).find(w => w && !SKIP.has(w)), id = ((p.u || '').match(/arxiv\.org\/abs\/([\d.]+)/) || [])[1], jr = p.v === 'arXiv' || p.v === 'TPAMI' || p.v === 'TIP'; return `@${jr ? 'article' : 'inproceedings'}{${key},\n  title     = {{${p.t}}},\n  author    = {${who.join(' and ')}},\n  ${jr ? 'journal  ' : 'booktitle'} = {${p.v === 'arXiv' ? 'arXiv preprint' + (id ? ' arXiv:' + id : '') : LONG[p.v] || p.v}},\n  year      = {${p.y}}\n}`; };
  /* the paper itself: arXiv and OpenReview pages have a PDF beside them, other links open as they are */
  const pdf = p => p.u && p.u.replace('arxiv.org/abs/', 'arxiv.org/pdf/').replace('openreview.net/forum?', 'openreview.net/pdf?');
  const TAKE = { Code: '代码', Project: '项目主页', Data: '数据' }, esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

  /* ---- one entry for every paper; the two lists only arrange them ---- */
  const cards = papers.map((p, i) => {
    const li = document.createElement('li'); li.className = 'paper'; const links = { ...p.links };
    li.innerHTML = `${p.short ? window.sketch(p.t) : ''}<div><h3 class="t">${title(p)}</h3><p class="by">${authors(p)}</p><p class="at">${p.v} ${p.y}${p.n ? `, <b>${p.n}</b>` : ''}</p>${p.en ? `<p class="sum">${bi(p.en, p.zh)}</p>` : ''}<p class="do">${p.u ? `<a href="${pdf(p)}">PDF</a>` : ''}${Object.keys(TAKE).filter(k => links[k]).map(k => `<a href="${links[k]}">${bi(k, TAKE[k])}</a>`).join('')}<button type="button" class="more" aria-expanded="false">${bi('BibTeX', '引用')}</button></p><div class="fold"><div></div></div></div>`;
    li.addEventListener('click', e => { const b = e.target.closest('button'); if (b) unfold(li, p, b); }); li.addEventListener('pointerenter', () => books[i]?.classList.add('up')); li.addEventListener('pointerleave', () => books[i]?.classList.remove('up')); return li;
  });
  function unfold(li, p, b) {
    const on = b.getAttribute('aria-expanded') !== 'true', fold = $('.fold', li); b.setAttribute('aria-expanded', on); fold.classList.toggle('open', on); if (!on) return;
    const text = bib(p); fold.firstChild.innerHTML = `<pre>${esc(text)}</pre><p class="copied" aria-live="polite"></p>`; navigator.clipboard?.writeText(text).then(() => $('.copied', fold).innerHTML = bi('Copied.', '已复制。'), () => {});
  }
  const chosen = () => papers.map((p, i) => i).filter(i => { const p = papers[i], q = want.q.trim().toLowerCase(); return (want.list === 'full' || p.short) && (!want.tag || (p.tags || '').split(' ').includes(want.tag)) && (!q || q.split(/\s+/).every(w => `${p.t} ${p.a} ${p.v} ${p.y} ${p.n || ''}`.toLowerCase().includes(w))); });
  function paint(el, words) {                                              // mark the words that were searched for
    $$('mark', el).forEach(m => m.replaceWith(...m.childNodes)); el.normalize(); if (!words.length) return; const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = []; while (walk.nextNode()) nodes.push(walk.currentNode);
    const re = new RegExp('(' + words.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'gi'); nodes.forEach(n => { if (!re.test(n.data)) return; re.lastIndex = 0; const f = document.createDocumentFragment(); n.data.split(re).forEach((s, i) => { if (!s) return; if (i % 2) { const m = document.createElement('mark'); m.textContent = s; f.append(m); } else f.append(s); }); n.replaceWith(f); });
  }
  function arrange(still) {
    const on = chosen(), full = want.list === 'full', set = new Set(on), words = want.q.trim().toLowerCase().split(/\s+/).filter(w => w.length > 1), before = new Map(), old = new Set(), move = !still && !calm.matches;
    if (move) cards.forEach((c, i) => { if (!c.isConnected) return; old.add(i); const r = c.getBoundingClientRect(); if (r.bottom > -200 && r.top < innerHeight + 200) before.set(i, r); });
    if (!still) label(kept = null); list.className = want.list; list.textContent = '';
    if (!on.length) list.innerHTML = `<p class="none">${bi('No paper matches.', '没有匹配的论文。')}</p>`;
    else if (!full) { const ul = document.createElement('ul'); on.sort((a, b) => papers[a].short - papers[b].short).forEach(i => ul.append(cards[i])); list.append(ul); }
    else { const groups = new Map(); on.forEach(i => { const p = papers[i], k = p.v === 'arXiv' ? 'pre' : p.y; groups.set(k, [...(groups.get(k) || []), i]); }); for (const [k, items] of groups) { const s = document.createElement('section'); s.innerHTML = `<h2>${k === 'pre' ? bi('Preprints', '预印本') : k}</h2><ul></ul>`; items.forEach(i => s.lastChild.append(cards[i])); list.append(s); } }
    on.forEach(i => { paint($('.t', cards[i]), words); paint($('.by', cards[i]), words); });
    const all = full ? papers.length : nshort, part = on.length < all; $('#count').innerHTML = `<span>${bi(part ? `${on.length} of ${all} papers` : `${all} papers`, part ? `${all} 篇中的 ${on.length} 篇` : `共 ${all} 篇`)}</span><span>${marks(on.map(i => papers[i]))}</span>`;
    books.forEach((b, i) => b?.classList.toggle('off', !set.has(i))); if (!move) return;
    on.forEach(i => { const c = cards[i], b = before.get(i), r = c.getBoundingClientRect(); if (r.top > innerHeight + 100 || r.bottom < -100) return; if (b) c.animate([{ transform: `translate(${b.left - r.left}px, ${b.top - r.top}px)` }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.25,1,.35,1)' }); else if (!old.has(i)) c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 380, delay: 120, fill: 'backwards' }); });
  }
  const press = (g, b) => $$('button', g).forEach(x => x.setAttribute('aria-pressed', x === b)), which = $('#which'), tags = $('#tags'), q = $('#q'), shelve = l => { want.list = l; press(which, $(`[data-list=${l}]`, which)); };
  which.addEventListener('click', e => { const b = e.target.closest('button'); if (b && b.dataset.list !== want.list) { shelve(b.dataset.list); if (want.list === 'short') want.q = q.value = ''; arrange(); } });
  tags.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { want.tag = b.dataset.tag; press(tags, b); arrange(); } });
  q.addEventListener('input', () => { want.q = q.value; if (want.q && want.list === 'short') shelve('full'); arrange(); });
  function find(i) {
    if (!cards[i].isConnected) { want.tag = ''; want.q = q.value = ''; press(tags, $('[data-tag=""]', tags)); if (!papers[i].short) shelve('full'); arrange(true); }
    const c = cards[i], r = c.getBoundingClientRect(); scrollTo({ top: scrollY + r.top - innerHeight * .32, behavior: calm.matches ? 'instant' : 'smooth' }); c.classList.add('lit'); setTimeout(() => c.classList.remove('lit'), 2600);
  }

  /* ---- the shelf ---- */
  /* one book at a time is raised and named: the one pointed at, or else the one clicked last */
  const books = []; let kept = null, named = null;
  const label = i => { books[named]?.classList.remove('on'); named = i; if (i === null) return caption(name); books[i].classList.add('on'); const r = books[i].getBoundingClientRect(); caption(name, `${esc(papers[i].t)} <span class="soft">${papers[i].v} ${papers[i].y}</span>`, r.left + r.width / 2 - name.getBoundingClientRect().left); };
  const hash = i => { const x = Math.sin(i * 91.7 + 4.1) * 43758.5; return x - Math.floor(x); };
  function draw() {
    const W = box.clientWidth; if (!W) return; const phone = W < 720, G = new Map(); papers.forEach((p, i) => { const k = p.v === 'arXiv' ? 'pre' : p.y; G.set(k, [...(G.get(k) || []), i]); }); const keys = [...G.keys()].sort((a, b) => (a === 'pre') - (b === 'pre') || a - b);
    /* a year with few books still gets the room its number needs */
    const gap = phone ? 15 : 30, least = phone ? 34 : 22, few = new Set(), rows = [[]]; let bw = 9.6, x = 0;
    while (!phone) { const rest = keys.filter(k => !few.has(k)); bw = Math.min(15, (W - gap * keys.length - least * few.size) / rest.reduce((n, k) => n + G.get(k).length, 0)); const n = few.size; rest.forEach(k => { if (G.get(k).length * bw < least) few.add(k); }); if (few.size === n) break; }
    keys.forEach(k => { const w = Math.max(G.get(k).length * bw, least) + gap; if (x + w - gap > W + 1) { rows.push([]); x = 0; } rows.at(-1).push([k, x]); x += w; });
    const tall = phone ? 66 : 92, rowH = tall + (phone ? 40 : 46), H = rows.length * rowH + 8; box.replaceChildren(); label(kept = null); const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, 'aria-hidden': 'true' }, box);
    rows.forEach((row, r) => {
      const y = r * rowH + tall + 14; svg('path', { d: `M0 ${y}H${W}` }, s);
      row.forEach(([k, x0]) => {
        const ids = [...G.get(k)].reverse(), t = svg('text', { x: x0, y: y + 21 }, s); t.innerHTML = k === 'pre' ? '<tspan class="en">Preprints</tspan><tspan class="zh">预印本</tspan>' : k;
        ids.forEach((i, j) => {
          const p = papers[i], h = p.short ? tall : tall * (.56 + hash(i) * .24), w = bw * (.86 + hash(i + 50) * .14), lean = j === ids.length - 1 && ids.length > 3 && !phone, g = svg('g', { class: 'book', transform: `translate(${(x0 + j * bw).toFixed(1)} ${y})${lean ? ` rotate(-7 0 0) translate(2 0)` : ''}` }, s), m = svg('g', {}, g);
          svg('path', { class: 'p', d: `M0 0V${-h}H${w}V0Z` }, m); svg('path', { d: p.short ? `M0 ${-h + 10}H${w}M0 ${-h + 15}H${w}M0 -12H${w}` : hash(i + 9) > .45 ? `M0 ${-h + 9}H${w}` : `M${w / 2} ${-h + 12}V-14` }, m); svg('path', { class: 'hit', d: `M-1 4V${-tall - 12}H${bw}V4Z` }, g); books[i] = g;
          g.addEventListener('pointerenter', () => label(i)); g.addEventListener('pointerleave', () => label(kept)); g.addEventListener('click', () => { find(i); label(kept = i); });
        });
      });
    });
    const set = new Set(chosen()); books.forEach((b, i) => b.classList.toggle('off', !set.has(i)));
  }
  let last = 0; new ResizeObserver(() => { if (box.clientWidth !== last) { last = box.clientWidth; draw(); } }).observe(name); arrange(true);
})();

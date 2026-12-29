/* Research, second figure: a recorded run of an agent that edits its own context (data in run.js).
 * The sheet is its memory. Each stretch of writing is one block, as long as it has tokens; pale ones cannot be edited, red ones the model wrote for itself.
 * The curve below is the size of that memory, step by step, and the handle on it moves through the run. */
(function () {
  'use strict';
  const { $, $$, bi, svg, calm, Loop, clamp, mix, ease2 } = window.Kit, { turns, edits } = window.RUN, { sin, min, max, floor, round, exp, PI } = Math;
  const N = turns.length, STRIKE = [.03, .72], SHUT = [.75, .89], rnd = i => { const x = sin(i * 127.1 + 11.7) * 43758.5453; return x - floor(x); };
  const num = n => round(n).toLocaleString('en-US'), esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const NAME = { TodoWrite: 'Update the to-do list', '(final answer)': 'Final answer' }, name = s => esc(NAME[s] || s.replace(/^(Bash|Task): /, ''));

  /* ---- the blocks, in the order in which they stand on the sheet ---- */
  /* log: [step, tokens, new text] for the writing and every change; win: the part of its first step in which it is written; slot: the part of an editing step in which it is changed */
  const sheet = [], by = {}, put = (a, what, t, n, kind, win) => { const b = { a, what, kind, win, id: sheet.length, log: [[t, n]] }; sheet.push(b); if (a) by[a] = b; return b; };
  const mem = [turns[0][2].slice(0, 3).reduce((s, b) => s + b[2], 0)], bare = [mem[0]], cut = {}; let gone = 0;
  turns.forEach(([, acts, fresh], t) => {
    const E = edits[t], act = acts - (t ? turns[t - 1][1] : 0), from = E ? .92 : act > 0 ? .3 : 0; if (!t) fresh.slice(0, 3).forEach((b, i) => put(b[0], b[1], -1, b[2], i ? 'tool' : 'lock'));
    if (E) { const w = E[1].map(e => e[1] ? 4 : 1), all = w.reduce((s, x) => s + x); let p = 0; cut[t] = 0;
      E[1].forEach((e, i) => { const [a, text, n = 0, note] = e, win = [p, p + w[i]].map(x => STRIKE[0] + x / all * (STRIKE[1] - STRIKE[0])); p += w[i]; e.win = win; if (note) put(a, '', t, n, 'own', win).text = text; else { const b = by[a]; cut[t] += b.log.at(-1)[1] - n; b.log.push([t, n, text]); b.slot = { ...b.slot, [t]: win }; } if (note) cut[t] -= n; }); gone += cut[t]; }
    if (act > 0) put('', '', t, act, 'act', E ? [.89, .92] : [0, .3]); const last = t ? fresh : fresh.slice(3); last.forEach((b, i) => put(b[0], b[1], t, b[2], 'tool', [i, i + 1].map(x => from + x / last.length * (1 - from))));
    mem.push(turns[t + 1]?.[0] ?? turns[t][0] + max(0, act)); bare.push(mem[t + 1] + gone);
  });
  const count = t => { const E = edits[t][1], c = f => E.filter(f).length; return [c(e => !e[1]), c(e => e[1] && !e[3]), c(e => e[3])]; };
  const sum = t => { const [d, r, a] = count(t); return bi('Edits its memory: ' + [d && d + ' dropped', r && r + ' shortened', a && a + (a > 1 ? ' notes' : ' note') + ' added'].filter(Boolean).join(', '), '编辑记忆：' + [d && '删去 ' + d + ' 块', r && '缩写 ' + r + ' 块', a && '新增 ' + a + ' 条笔记'].filter(Boolean).join('，')); };

  /* block b at step t and the fraction f of it: its length now, how far it is struck out, how strong that stroke still is */
  function look(b, t, f) {
    let n = 0, cross = 0, stroke = 1, own = b.kind === 'own', busy = false;
    b.log.forEach(([s, m, text], i) => {
      if (s > t) return; if (s < t) { n = m; if (text) own = true; return; }
      if (!i) { const g = clamp((f - b.win[0]) / (b.win[1] - b.win[0])); n = m * g; busy = g > 0 && g < 1; return; }
      const [p, q] = b.slot[t], c = ease2(clamp((f - SHUT[0]) / (SHUT[1] - SHUT[0]))); cross = clamp((f - p) / (q - p)); busy = cross > 0 && cross < 1; n = mix(n, m, c); stroke = 1 - c; if (text && c > .5) own = true;
    });
    return { n, cross, stroke, own, busy };
  }

  window.Agent = class {
    constructor(box) {
      this.box = box; this.u = calm.matches ? 37.9999 : 0; this.play = false; this.over = null;
      box.innerHTML = `<p class="spell">${bi('One real run of NCE: editing context while fixing a Django bug', 'NCE 的一次真实运行：<span class="whole">边修 Django 的 bug，边编辑上下文</span>')}</p><div class="run"><canvas></canvas><div class="trace" role="slider" tabindex="0" data-keys aria-label="Step of the run" aria-valuemin="1" aria-valuemax="${N}"></div><p class="acts"><button type="button" class="more"></button><span></span></p><div class="hand"></div></div>`;
      this.cv = $('canvas', box); this.tr = $('.trace', box); this.hand = $('.hand', box); this.btn = $('button', box); this.say = $('.acts span', box); this.loop = new Loop(box, dt => this.step(dt));
      const from = e => { const r = this.tr.getBoundingClientRect(); this.stop(); this.go(floor(clamp((e.clientX - r.left - this.P) / (r.width - 2 * this.P)) * (N - .001)) + .9999); };
      this.tr.addEventListener('pointerdown', e => { if (e.button) return; this.tr.setPointerCapture(e.pointerId); this.held = true; from(e); }); this.tr.addEventListener('pointermove', e => { if (this.held) from(e); }); for (const k of ['pointerup', 'pointercancel']) this.tr.addEventListener(k, () => this.held = false);
      this.tr.addEventListener('keydown', e => { const t = floor(this.u), to = { ArrowRight: t + 1, ArrowUp: t + 1, ArrowLeft: t - 1, ArrowDown: t - 1, PageUp: t + 10, PageDown: t - 10, Home: 0, End: N - 1 }[e.key]; if (to === undefined) return; e.preventDefault(); this.stop(); this.go(clamp(to, 0, N - 1) + .9999); });
      this.btn.addEventListener('click', () => { if (this.play) return this.stop(); if (this.u > N - .01) this.u = 0; this.start(); });
      const point = e => { const r = this.cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, b = this.bits?.find(s => y > s.y - 6.2 && y < s.y + 6.2 && x > s.x - 2.5 && x < s.x + s.w + 2.5)?.b; this.cv.style.cursor = b ? 'pointer' : ''; if (b !== this.over) { this.over = b || null; this.paint(); } };
      this.cv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !this.play) point(e); }); this.cv.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && this.over) { this.over = null; this.paint(); } }); this.cv.addEventListener('click', e => { this.stop(); point(e); });
      new ResizeObserver(() => { this.size(); this.plot(); this.paint(); }).observe(box); if (!calm.matches) { const o = new IntersectionObserver(e => { if (e.at(-1).isIntersecting) { o.disconnect(); if (!this.used) this.start(); } }, { threshold: .55 }); o.observe($('.run', box)); }
      this.button();
    }
    button() { this.btn.innerHTML = this.play ? bi('Pause', '暂停') : this.u > N - .01 ? bi('Replay', '重新播放') : bi('Play', '播放'); }
    start() { this.play = this.used = true; this.over = null; this.button(); this.loop.wake(); }
    stop() { this.used = true; if (this.play) { this.play = false; this.button(); } }
    go(u) { const end = this.u > N - .01; this.u = u; if (end !== u > N - .01) this.button(); this.over = null; this.paint(); }
    step(dt) { if (!this.play) return false; this.u += dt / (edits[floor(this.u)] ? 6.5 : .14); if (this.u >= N - .0001) { this.u = N - .0001; this.play = false; this.button(); } this.paint(); return this.play; }

    /* ---- the sheet ---- */
    size() {
      const s = getComputedStyle(document.documentElement), c = k => s.getPropertyValue(k).trim(); this.ink = c('--ink'); this.pale = '#a9b4d2'; this.mark = c('--mark'); this.w = this.cv.clientWidth; this.h = this.cv.clientHeight; this.d = min(3, max(1, devicePixelRatio || 1)); this.cv.width = round(this.w * this.d); this.cv.height = round(this.h * this.d);
      this.L = 24; this.row = 12.4; this.top = 44; this.wide = this.w - 2 * this.L; this.per = (this.wide * floor((this.h - this.top - 4) / this.row) - 500) / max(...mem); this.long = ceilTo(turns[0][2][0][2] * this.per + 900); this.text = this.write(this.ink); this.thin = this.write(this.pale); this.red = this.write(this.mark);
    }
    write(color) {                                                          // one long line of handwriting; the blocks are pieces of it
      const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = this.long * this.d; c.height = 20 * this.d; g.scale(this.d, this.d); g.strokeStyle = color; g.lineWidth = 1.15; g.lineCap = g.lineJoin = 'round'; g.beginPath();
      for (let x = 1, w = 0; x < this.long - 40; w++) {
        const len = 8 + rnd(w) * 30, A = 1.7 + rnd(w + 300) * .9, l = 4.4 + rnd(w + 600) * 1.6, tall = rnd(w + 900) < .75 ? x + rnd(w + 1200) * len : -99, low = rnd(w + 1500) < .35 ? x + rnd(w + 1800) * len : -99;
        for (let s = 0; s <= len; s += .5) { const X = x + s, y = 11 - A * sin(s / l * 2 * PI) * min(1, (len - s) / 3 + .3) - 5 * exp(-(((X - tall) / 1.3) ** 2)) + 4 * exp(-(((X - low) / 1.3) ** 2)); s ? g.lineTo(X, y) : g.moveTo(X, y); }
        x += len + 4.5;
      }
      g.stroke(); return c;
    }
    paint() {
      if (!this.w) return; const g = this.cv.getContext('2d'), { w: W, h: H, d, L, wide, row } = this, t = min(N - 1, floor(this.u)), f = this.u - t, bits = this.bits = [], F = 30; let p = 0, tip = null;
      g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); g.lineCap = g.lineJoin = 'round'; g.lineWidth = 1.6; g.strokeStyle = this.ink; g.beginPath(); g.moveTo(.8, .8); g.lineTo(W - F, .8); g.lineTo(W - .8, F); g.lineTo(W - .8, H - .8); g.lineTo(.8, H - .8); g.closePath(); g.moveTo(W - F, .8); g.lineTo(W - F, F); g.lineTo(W - .8, F); g.stroke();
      for (const b of sheet) {
        const q = look(b, t, f); if (q.n <= 0) continue; const len = q.n * this.per + 2.2 * min(1, q.n / 20), off = b.kind === 'lock' ? 0 : b.id * 173.3 % 760;
        for (let s = 0; s < len;) { const r = floor((p + s) / wide), x = p + s - r * wide, n = min(len - s, wide - x); if (n > .05) bits.push({ b, q, s, len, off, x: L + x, y: this.top + r * row, w: n }); s += max(n, .05); }
        p += len + 4 * min(1, len / 5);
      }
      if (this.over) { g.lineWidth = 15; for (const c of [this.mark, '#fff']) { g.strokeStyle = c; g.beginPath(); for (const o of bits) if (o.b === this.over) { g.moveTo(o.x + 1, o.y); g.lineTo(o.x + max(1.1, o.w - 1), o.y); } g.stroke(); g.lineWidth = 12; } }
      for (const { b, q, s, off, x, y, w } of bits) { const pale = b.kind === 'lock' || b.kind === 'act', drop = !b.log.at(-1)[1] && q.cross; g.globalAlpha = drop ? .25 + .75 * q.stroke : 1; g.drawImage(q.own ? this.red : pale ? this.thin : this.text, (off + s) * d, 0, w * d, 20 * d, x, y - 11, w, 20); }
      g.globalAlpha = 1; g.strokeStyle = this.mark; g.lineWidth = 1.5; let hue = this.ink;
      for (const { b, q, s, len, x, y, w } of bits) { if (q.cross && q.stroke > .02) { const n = min(w, q.cross * len - s); if (n > 0) { g.globalAlpha = q.stroke; g.beginPath(); g.moveTo(x - 1.5, y + .4); g.lineTo(x + n + 1.5, y - .3); g.stroke(); if (q.busy && n < w) { tip = [x + n, y]; hue = this.mark; } } } else if (q.busy && s + w >= len - .1) { tip = [x + w, y]; if (q.own) hue = this.mark; } }
      g.globalAlpha = 1; if (tip) { g.fillStyle = hue; g.beginPath(); g.arc(tip[0] + 1, tip[1], 2.7, 0, 7); g.fill(); }
      this.follow(t, f); this.tell(t, f);
    }

    /* ---- the curve ---- */
    plot() {
      const W = this.tr.clientWidth; if (!W) return; const H = this.tr.clientHeight, P = this.P = 10, base = H - 7, X = this.X = u => P + u / N * (W - 2 * P), Y = this.Y = n => base - n / bare[N] * (base - 12), line = (m, i0 = 0) => m.slice(i0).map((n, i) => `${i ? 'L' : 'M'}${X(i + i0).toFixed(1)} ${Y(n).toFixed(1)}`).join(''), k = +Object.keys(edits)[0], a = line(mem), b = line(bare, k);
      const back = mem.slice(k).map((n, i) => `L${X(i + k).toFixed(1)} ${Y(n).toFixed(1)}`).reverse().join('');
      this.tr.innerHTML = `<svg class="pen" width="${W}" height="${H}" aria-hidden="true"><defs><clipPath id="agent-past"><rect y="-20" height="${H + 40}"/></clipPath></defs><path class="later" d="${a}${b}"/><g clip-path="url(#agent-past)"><path class="pale none" d="${b}${back}Z"/><path stroke-dasharray="5 5" d="${b}"/><path class="bold" d="${a}"/></g><path d="M0 ${base}H${W}"/><text text-anchor="end"><tspan class="en">Without editing</tspan><tspan class="zh">不编辑时</tspan></text><text><tspan class="en">With its own edits</tspan><tspan class="zh">自己编辑后</tspan></text><circle class="y" r="8.5"/></svg>`;
      const [t1, t2] = $$('text', this.tr); t1.setAttribute('x', X(50)); t1.setAttribute('y', Y(bare[50]) - 9); t2.setAttribute('x', X(40)); t2.setAttribute('y', base - 9); this.clip = $('rect', this.tr); this.dot = $('circle', this.tr);
    }
    follow(t, f) {
      if (!this.dot) return; const x = this.X(t + f), shut = edits[t] ? ease2(clamp((f - SHUT[0]) / (SHUT[1] - SHUT[0]))) : 0, n = edits[t] ? f < .9 ? mem[t] - cut[t] * shut : mem[t + 1] : mix(mem[t], mem[t + 1], f); this.clip.setAttribute('width', x.toFixed(1)); this.dot.setAttribute('cx', x.toFixed(1)); this.dot.setAttribute('cy', this.Y(mix(mem[t], mem[t + 1], f)).toFixed(1));
      const said = `${t}|${round(n)}`; if (said === this.said) return; this.said = said; const all = num(edits[t] ? bare[t + (f >= .9)] : mix(bare[t], bare[t + 1], f)), less = bare[t] > mem[t] || shut > 0; this.say.innerHTML = bi(`Step ${t + 1} of ${N}, ${num(n)} tokens in memory` + (less ? ` instead of ${all}` : ''), `第 ${t + 1} 步，共 ${N} 步，记忆里有 ${num(n)} 个 token` + (less ? `，不编辑会有 ${all} 个` : '')); this.tr.setAttribute('aria-valuenow', t + 1); this.tr.setAttribute('aria-valuetext', `Step ${t + 1}, ${num(n)} tokens in memory, ${num(bare[t + 1])} without editing`);
    }

    /* ---- what the model is doing: its last steps, the edits as it writes them, or the block pointed at ---- */
    tell(t, f) {
      const E = edits[t], key = this.over ? 'b' + this.over.id + '.' + t : E ? 'e' + t : 's' + t;
      if (key !== this.key) { this.key = key; this.hand.className = 'hand ' + (this.over ? 'card' : E ? 'edit' : 'steps'); this.hand.innerHTML = this.over ? this.card(this.over, t) : E ? this.script(t) : this.list(t); this.lines = E && !this.over ? $$('[data-i]', this.hand) : [];
        const more = E || this.over ? 0 : this.hand.scrollHeight - this.hand.clientHeight; this.hand.scrollTop = more; this.hand.classList.toggle('cropped', more > 0); }
      this.lines.forEach((l, i) => l.classList.toggle('wait', f < E[1][i].win[0])); if (!E || this.over) return; const then = this.hand.lastElementChild, last = f < .92 ? this.lines.findLast(l => !l.classList.contains('wait')) : then; then.classList.toggle('wait', f < .92); const over = last ? max(0, last.offsetTop + last.offsetHeight - this.hand.clientHeight) : 0; this.hand.scrollTop = over; this.hand.classList.toggle('cropped', over > 0);
    }
    list(t) { let h = ''; for (let s = max(0, t - 15); s <= t; s++) h += `<li${s === t ? ' class="now"' : ''}><i>${s + 1}</i><span>${edits[s] ? `<mark>${sum(s)}</mark><br>` : ''}${name(turns[s][3] || turns[s][2][0][1])}</span></li>`; return `<ol>${h}</ol>`; }
    script(t) {
      const [why, E] = edits[t], op = (k, a) => `<mark>${k}${a ? ' ' + a.replace(':', ' ') : ''}</mark>`;
      return `<p class="why">${esc(why)}</p><div>${E.map((e, i) => { const [a, text, , note] = e; return text ? `<p data-i="${i}">${op(note ? 'append' : 'rewrite', note ? '' : a)} ${esc(text)}</p>` : `<span data-i="${i}">${op('drop', a)}</span> `; }).join('')}</div><p class="then">${name(turns[t][3] || turns[t][2][0][1])}</p>`;
    }
    card(b, t) {
      const log = b.log.filter(e => e[0] <= t), [s, n] = log[0], e = log.at(-1), text = b.text || e[2], own = b.kind === 'own', num2 = [num(n), num(e[1])];
      return `<p class="what">${own ? bi('A note to itself', '写给自己的笔记') : b.kind === 'act' ? bi('Its own action', '它自己的操作') : name(b.what)}</p><p>${b.kind === 'lock' ? bi(num2[0] + ' tokens, locked', num2[0] + ' 个 token，已锁定') : e !== log[0] ? bi(`Step ${s + 1}, ${num2[0]} tokens. Shortened to ${num2[1]} at step ${e[0] + 1}.`, `第 ${s + 1} 步，${num2[0]} 个 token。第 ${e[0] + 1} 步缩写成 ${num2[1]} 个。`) : bi(s < 0 ? num2[0] + ' tokens' : `Step ${s + 1}, ${num2[0]} tokens`, s < 0 ? num2[0] + ' 个 token' : `第 ${s + 1} 步，${num2[0]} 个 token`)}</p>${text ? `<p class="kept"><mark>${esc(text)}</mark></p>` : ''}`;
    }
  };
  function ceilTo(n) { return Math.ceil(n / 100) * 100; }
})();

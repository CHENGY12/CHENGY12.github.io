/* Home: the controls of the small world, and the latest from the other sections. */
(function () {
  'use strict';
  const { $, $$, bi, calm, MONTH } = window.Kit;
  const { papers, news } = window.SITE, box = $('#world'), toy = $('#toy');
  const WORDS = { en: { sun: 'Sun', wind: 'Wind', rain: 'Rain', mill: 'Windmill', flag: 'Flag', trees: 'Trees', lamp: 'Lamp', pond: 'Pond', shade: 'Shadows' }, zh: { sun: '太阳', wind: '风', rain: '雨', mill: '风车', flag: '旗子', trees: '树', lamp: '路灯', pond: '池塘', shade: '影子' } };
  const flat = () => { toy.classList.add('flat'); box.innerHTML = '<img src="world.webp" alt="">'; };   /* no 3D here: the picture alone, without the controls */
  let w = null; try { w = window.world = new window.World(box, { onchange: (w, k) => $('#k-' + k).value = w.set[k], onfail: flat }); } catch (e) { flat(); }
  if (w) {
    w.calm = calm.matches; const knob = { sun: $('#k-sun'), wind: $('#k-wind'), rain: $('#k-rain') };
    for (const k in knob) { knob[k].value = w.set[k]; knob[k].addEventListener('input', () => w.change(k, +knob[k].value)); }
    $$('#layer button').forEach(b => b.addEventListener('click', () => { w.wantGraph = +b.dataset.graph; $$('#layer button').forEach(x => x.setAttribute('aria-pressed', x === b)); w.wake(); }));
    const words = () => w.label(WORDS[document.body.dataset.lang]); addEventListener('speak', words); words();
    if (!w.calm) { w.set.sun = w.st.sun = .015; w.st.wind = w.st.omega = w.st.flag = w.st.trees = 0; setTimeout(() => { w.set.sun = .16; w.rise = true; w.wake(); }, 350); }
  }
  /* the latest from the other sections */
  const fresh = papers.filter(p => p.short).sort((a, b) => a.short - b.short).slice(0, 3);
  const TOPICS = [['Causal representation learning', '因果表征学习', 'Recovering the latent causal variables behind video, images, text and time series.', '从视频、图像、文本和时间序列中恢复潜在的因果变量。'], ['LLM agents', 'LLM agent', 'Memory, reasoning and world models that people can read, check and steer.', '让人能读懂并引导 agent 的记忆、推理和世界模型。'], ['Controllable generative AI', '可控生成式 AI', 'Learning the concepts behind images and videos, so that each one can be changed on its own.', '学习图像和视频背后的概念，让每个概念都能单独改动。']];
  $('#brief').innerHTML =
    `<div><h2>${bi('Latest news', '最新动态')}</h2><ul>${news.slice(0, 3).map(n => `<li>${bi(n.en, n.zh)}<small>${bi(MONTH[n.m - 1] + ' 2026', '2026 年 ' + n.m + ' 月')}</small></li>`).join('')}</ul><a class="more" href="#news">${bi('All news', '全部新闻')}</a></div>` +
    `<div><h2>${bi('Research', '研究方向')}</h2><ul>${TOPICS.map((t, i) => `<li><a href="#research" data-to="${i}">${bi(t[0], t[1])}</a><small>${bi(t[2], t[3])}</small></li>`).join('')}</ul><a class="more" href="#research">${bi('More on research', '研究详情')}</a></div>` +
    `<div><h2>${bi('New papers', '新论文')}</h2><ul>${fresh.map(p => `<li><a href="${p.u}">${p.t}</a><small>${p.v} ${p.y}</small></li>`).join('')}</ul><a class="more" href="#publications">${bi('All publications', '全部论文')}</a></div>`;
})();

/* Research: puts the three figures into the page. The paper behind an example is named under the words of its topic, and the button below it unfolds the other papers. */
(function () {
  'use strict';
  const { $, $$, find } = window.Kit;
  $$('[data-papers]').forEach(ul => { ul.innerHTML = ul.dataset.papers.split('|').map(find).filter(Boolean).map(p => `<li><a href="${p.u}">${p.t}</a> <small>${p.v} ${p.y}</small></li>`).join(''); });
  $$('#research [aria-controls]').forEach(b => { const fold = $('#' + b.getAttribute('aria-controls')); fold.inert = true; b.addEventListener('click', () => { const on = fold.inert; b.setAttribute('aria-expanded', on); fold.classList.toggle('open', on); fold.inert = !on; }); });
  new window.Cups($('#cups')); new window.Agent($('#agent')); new window.Scene($('#scene'));
})();

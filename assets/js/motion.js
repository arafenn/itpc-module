// Плавность портала: переход между вкладками, шкалы, числа, сообщения. Логику не трогает.
// Если в системе анимации выключены или вкладка браузера скрыта, всё показывается сразу.
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const EASE = 'cubic-bezier(.2,.75,.25,1)', ENTER = 1100;
export const on = () => !calm.matches && !document.hidden && !!Element.prototype.animate;
// past: сколько миллисекунд анимация уже шла до перерисовки экрана
const go = (el, frames, o, past = 0) => { const a = el.animate(frames, { easing: EASE, fill: 'backwards', ...o }); if (past) a.currentTime = past; return a; };

const BLOCKS = '.hd,.panel,.tile,.card,.item,.paper,.conv,.dlg button';
const ROWS = '.kpi,.todo li,.uat li,.kit label,.jobs li,.checks li,.hist li,.strip>*,.board .item,.st';
const BARS = '.route .fill,.meter i';
let key = '', pick, order = 0, t0 = 0, side = 1, was = null;

// Перед перерисовкой запоминаем шкалы и этап, чтобы новые значения продолжили старые.
export function before(view) {
  const n = view.querySelector('.st.now');
  was = { bars: [...view.querySelectorAll(BARS)].map(e => e.style.width), now: n ? n.textContent : '', alerts: new Set([...view.querySelectorAll('.alert')].map(e => e.textContent)) };
}
export function after(view, k, i, chosen) {
  const now = performance.now(), old = was; was = null;
  if (k !== key) { side = key && i < order ? -1 : 1; key = k; order = i; t0 = now; }
  const other = pick !== chosen; pick = chosen;
  if (!on()) return;
  if (now - t0 < ENTER) enter(view, now - t0); else if (other) view.querySelectorAll('#card,.conv,.paper').forEach(e => go(e, [{ opacity: 0, transform: 'translateX(26px)' }, { opacity: 1, transform: 'none' }], { duration: 380 })); else if (old) change(view, old);
}
function enter(view, past) {
  const top = [...view.querySelectorAll(BLOCKS)].filter(e => !e.parentElement.closest(BLOCKS)).slice(0, 14);
  top.forEach((e, i) => go(e, [{ opacity: 0, transform: `translateY(${side * 22}px) scale(.985)` }, { opacity: 1, transform: 'none' }], { duration: 440, delay: i * 50 }, past));
  [...view.querySelectorAll(ROWS)].slice(0, 24).forEach((e, i) => go(e, [{ opacity: 0, transform: 'translateX(-10px)' }, { opacity: 1, transform: 'none' }], { duration: 340, delay: 130 + i * 30 }, past));
  view.querySelectorAll(BARS).forEach((e, i) => go(e, [{ width: 0 }, { width: e.style.width }], { duration: 750, delay: 160 + i * 45 }, past));
  view.querySelectorAll('.tile b,.kpi .v').forEach(e => count(e, 700, past));
}
function change(view, old) {
  const bars = [...view.querySelectorAll(BARS)];
  if (bars.length === old.bars.length) bars.forEach((e, i) => { if (e.style.width !== old.bars[i]) go(e, [{ width: old.bars[i] }, { width: e.style.width }], { duration: 650 }); });
  const n = view.querySelector('.st.now');
  if (n && old.now && n.textContent !== old.now) go(n.querySelector('.dot'), [{ transform: 'scale(.6)' }, { transform: 'scale(1.18)', offset: .6 }, { transform: 'none' }], { duration: 520 });
  view.querySelectorAll('.alert').forEach(e => { if (!old.alerts.has(e.textContent)) go(e, [{ opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'none' }], { duration: 320 }); });
}

// Число набегает от нуля. Текст вокруг числа и запятая остаются как были.
export function count(el, ms = 900, past = 0) {
  const full = el.textContent, m = /^(\D*)(\d+)(?:([.,])(\d+))?([\s\S]*)$/.exec(full);
  if (!m || el.children.length || !on()) return;
  const to = Number(m[2] + (m[4] ? '.' + m[4] : '')), from = performance.now() - past;
  if (!to || past >= ms) return;
  const end = setTimeout(() => { el.textContent = full; }, ms - past + 120);
  (function tick() {
    const p = Math.min(1, (performance.now() - from) / ms);
    if (p >= 1) { clearTimeout(end); el.textContent = full; return; }
    if (!el.isConnected) { clearTimeout(end); return; }
    el.textContent = m[1] + (to * (1 - (1 - p) ** 3)).toFixed(m[4] ? m[4].length : 0).replace('.', m[3] || '.') + m[5];
    requestAnimationFrame(tick);
  })();
}

// Подложка активной вкладки переезжает со старого места на новое.
export const navFrom = nav => { const b = nav.querySelector('[aria-current=page]'); return b ? { v: b.dataset.v, r: b.getBoundingClientRect() } : null; };
export function navTo(nav, from) {
  const b = nav.querySelector('[aria-current=page]'); if (!b || !from || from.v === b.dataset.v || !on()) return;
  const r = b.getBoundingClientRect(); if (!r.width || !from.r.width) return;
  b.animate([{ transform: `translate(${from.r.x - r.x}px,${from.r.y - r.y}px)` }, { transform: 'none' }], { duration: 420, easing: EASE, pseudoElement: '::before' });
}

export function toastIn(el) { if (on()) go(el, [{ opacity: 0, transform: 'translate(-50%,18px) scale(.95)' }, { opacity: 1, transform: 'translate(-50%,0)' }], { duration: 320 }); }
export function toastOut(el, done) {
  if (!on()) { done(); return; }
  go(el, [{ opacity: 1, transform: 'translate(-50%,0)' }, { opacity: 0, transform: 'translate(-50%,10px) scale(.97)' }], { duration: 200, easing: 'ease-in', fill: 'forwards' }).onfinish = e => { done(); e.target.cancel(); };
}
export const pop = (el, me) => { if (on()) go(el, [{ opacity: 0, transform: `translate(${me ? 26 : -26}px,10px) scale(.94)` }, { opacity: 1, transform: 'none' }], { duration: 360 }); };
export const swap = el => { if (on()) go(el, [{ opacity: 0, transform: 'translateY(9px)' }, { opacity: 1, transform: 'none' }], { duration: 300 }); };
export const shake = el => { if (on()) el.animate([0, -8, 7, -5, 3, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: 380 }); };
// Появление при прокрутке для главной и страницы «О проекте»
export const rise = (el, i = 0, x = 0) => go(el, [{ opacity: 0, transform: `translate(${x}px,${x ? 0 : 28}px)` }, { opacity: 1, transform: 'none' }], { duration: 620, delay: i * 80 });

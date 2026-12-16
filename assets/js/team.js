// Раздел «Команда»: подчинённые менеджера, их задачи и что они сдали.
import { S, run, render } from './ui.js';
import { esc, fdt, pl, unwall, CREW, KIT, KIT_WHO, isNowJob, openJobs } from './rules.js';

const GLYPH = {
  analyst: '<path d="M7 4h7l4 4v12H7z"/><path d="M10 12h5M10 16h5"/>',
  designer: '<path d="M5 19l1-4L16 5l3 3L9 18z"/><path d="M14 7l3 3"/>',
  dev: '<path d="M9 8l-4 4 4 4M15 8l4 4-4 4"/>',
  qa: '<path d="M5 8l2 2 3-4M5 16l2 2 3-4M13 8h6M13 16h6"/>',
  ops: '<rect x="4" y="5" width="16" height="6" rx="1.5"/><rect x="4" y="13" width="16" height="6" rx="1.5"/><path d="M8 8h.1M8 16h.1"/>',
  writer: '<path d="M12 7c-2-1.6-4.5-2-8-2v13c3.5 0 6 .4 8 2 2-1.6 4.5-2 8-2V5c-3.5 0-6 .4-8 2zM12 7v13"/>',
};
export const badge = (who, cls = '') => `<span class="role ${cls}" title="${CREW[who]}"><svg viewBox="0 0 24 24" aria-hidden="true">${GLYPH[who]}</svg></span>`;

// Задачи заявки вместе с комплектом документов: его готовят те же люди.
export const jobsOf = r => [...(r.jobs || []), ...(r.stage >= 5 ? KIT.map(([k, t]) => ({ id: 'kit-' + k, who: KIT_WHO[k], t, hint: 'Готово, можно передавать', s: 5, sp: 0, st: r.kit[k] ? 'done' : 'work', res: 'Передано клиенту' })) : [])];
const nowJobs = r => jobsOf(r).filter(j => isNowJob(r, j));
export const whoBusy = r => [...new Set(nowJobs(r).filter(j => j.st !== 'done').map(j => j.who))];

function row(r, j, inCard) {
  const key = `${r.id}:${j.id}`, kit = String(j.id).startsWith('kit-'), canBack = j.st === 'done' && isNowJob(r, j) && !(r.stage === 1 && r.tz === 'sent');
  const head = `<div class="jt">${inCard ? badge(j.who) : ''}<span><b>${esc(j.t)}</b><small>${inCard ? CREW[j.who] : `${r.id}, ${esc(r.title)}`}${j.back ? `, возвращали ${j.back} ${pl(j.back, 'раз', 'раза', 'раз')}` : ''}</small></span></div>`;
  if (j.st !== 'done') {
    return `<li>${head}${j.note ? `<p class="bk">Исправить: ${esc(j.note)}</p>` : ''}<div class="jr">${kit ? '' : `<input type="text" data-res="${key}" value="${esc((S.resBuf || {})[key] ?? j.hint)}" aria-label="Что сделано" maxlength="500">`}<button class="btn okb" data-a="jobDone" data-v="${key}">Сделал</button></div></li>`;
  }
  return `<li class="ok">${head}<p class="res"><i>✓</i><span>${esc(j.res)}</span>${j.done ? `<time>${fdt(unwall(j.done))}</time>` : ''}</p>
    ${S.backOf === key && canBack ? `<div class="jr"><input type="text" id="f-back" placeholder="Что исправить" aria-label="Что исправить" maxlength="500"><button class="btn pri" data-a="jobBack" data-v="${key}">Вернуть</button></div>` : canBack ? `<button class="lnk" data-a="jobAsk" data-v="${key}">Вернуть на доработку</button>` : ''}</li>`;
}
// Блок в карточке заявки: кто работает на этом этапе.
export function jobsHTML(r) {
  const L = nowJobs(r);
  return L.length ? `<div class="crewbox"><h3>Команда на этом этапе</h3><ul class="jobs">${L.map(j => row(r, j, true)).join('')}</ul></div>` : '';
}
export function strip() {
  const busy = {}; S.reqs.forEach(r => nowJobs(r).forEach(j => { if (j.st !== 'done') busy[j.who] = (busy[j.who] || 0) + 1; }));
  return `<div class="panel"><div class="hd"><h3>Команда</h3><button class="btn" data-a="go" data-v="team">Открыть</button></div><div class="strip">${Object.keys(CREW).map(w => `<button data-a="go" data-v="team">${badge(w, busy[w] ? 'on' : '')}<b>${CREW[w]}</b><small>${busy[w] ? `в работе ${busy[w]}` : 'свободен'}</small></button>`).join('')}</div></div>`;
}
export function vTeam() {
  const all = S.reqs.flatMap(r => jobsOf(r).map(j => [r, j])), can = S.reqs.filter(r => r.stage >= 1 && r.stage <= 3 && !(r.stage === 1 && r.tz === 'sent')), f = S.jobForm;
  const work = all.filter(x => x[1].st !== 'done'), done = all.length - work.length;
  return `<div class="stack"><div class="hd"><div><h2>Команда</h2><p class="sub">В работе ${work.length}, сделано ${done}</p></div>${can.length && !f ? '<button class="btn pri" data-a="jobNew">Дать задачу</button>' : ''}</div>
  ${f && can.length ? `<div class="panel newjob"><div class="fld"><label for="j-req">Заявка</label><select id="j-req">${can.map(r => `<option value="${r.id}" ${f.r === r.id ? 'selected' : ''}>${r.id} ${esc(r.title)}</option>`).join('')}</select></div><div class="fld"><label for="j-who">Кому</label><select id="j-who">${Object.entries(CREW).map(([k, t]) => `<option value="${k}" ${f.who === k ? 'selected' : ''}>${t}</option>`).join('')}</select></div><div class="fld wide"><label for="j-t">Что сделать</label><input type="text" id="j-t" value="${esc(f.t || '')}" maxlength="200"></div><div class="row wide"><button class="btn pri" data-a="jobAdd">Выдать</button><button class="btn" data-a="jobNew" data-v="no">Отмена</button></div></div>` : ''}
  <div class="people">${Object.keys(CREW).map(w => {
    const L = all.filter(x => x[1].who === w), W = L.filter(x => x[1].st !== 'done'), D = L.filter(x => x[1].st === 'done').reverse();
    return `<section class="panel"><div class="ph">${badge(w, W.length ? 'on' : '')}<span><b>${CREW[w]}</b><small>сделано ${D.length} из ${L.length}</small></span><span class="chip ${W.length ? 'acc' : 'ok'}">${W.length ? 'в работе' : 'свободен'}</span></div>
    <div class="meter"><i style="width:${L.length ? D.length / L.length * 100 : 0}%;background:var(--ok)"></i></div>
    <ul class="jobs">${[...W, ...D.slice(0, 5)].map(([r, j]) => row(r, j)).join('') || '<li class="sub">Задач пока нет</li>'}</ul></section>`;
  }).join('')}</div></div>`;
}

const split = v => { const i = v.indexOf(':'), id = v.slice(i + 1); return [v.slice(0, i), id.startsWith('kit-') ? { key: id.slice(4) } : { id: +id }]; };
export const actions = {
  jobDone: v => { const [r, x] = split(v), buf = S.resBuf || {}; return x.key ? run('kit', r, { key: x.key, on: true }) : run('jobDone', r, { ...x, res: buf[v] ?? '' }, () => { delete buf[v]; }); },
  jobAsk: v => { S.backOf = v; render(); const i = document.querySelector('#f-back'); if (i) i.focus(); },
  jobBack: v => { const [r, x] = split(v), note = (document.querySelector('#f-back') || {}).value || ''; return x.key ? run('kit', r, { key: x.key, on: false }, () => { S.backOf = null; }) : run('jobBack', r, { ...x, note }, () => { S.backOf = null; }); },
  jobNew: v => { S.jobForm = v === 'no' ? null : {}; render(); },
  jobAdd: () => { const q = id => document.querySelector(id).value, f = S.jobForm = { r: q('#j-req'), who: q('#j-who'), t: q('#j-t') }; return run('jobAdd', f.r, { who: f.who, t: f.t }, () => { S.jobForm = null; }); },
};
document.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.res; if (k) (S.resBuf || (S.resBuf = {}))[k] = e.target.value; });

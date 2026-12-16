// Разделы личного кабинета вокруг модуля: главная, услуги, документы.
// Общие для /portal (данные в браузере) и /app (данные с сервера).
import { esc, fd, pd, pl, ST, KIT, TEAM, openJobs } from './rules.js';
import { strip, badge, whoBusy } from './team.js';
import { unreadOf } from './chat.js';

// Значок человека: у каждого свой цвет.
const FACES = [TEAM.admin, TEAM.manager, TEAM.client];
export const face = name => `<span class="ava p${FACES.indexOf(name)}" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="9" r="4.6"/><path d="M2.5 24c.4-6 4.3-9 9.5-9s9.1 3 9.5 9z"/></svg></span>`;

// Услуги ITPC, подключённые у клиентов. Данные тестовые.
const SERVICES = [
  ['ТОО «Каспий Логистик»', 'Сервер для 1С', 'Серверы', 'до 31.12.2027'],
  ['ТОО «Каспий Логистик»', 'Резервное копирование', 'Серверы', 'до 31.12.2027'],
  ['ТОО «Каспий Логистик»', 'Поддержка по SLA', 'Поддержка', 'до 30.06.2027'],
  ['ТОО «Steppe Retail»', 'Портал дилеров', 'Поддержка', 'до 09.12.2027'],
  ['ТОО «Алтын Трейд»', 'Облачный сервер', 'Серверы', 'до 31.03.2027'],
];
const ICON = {
  'Серверы': '<rect x="5" y="5" width="30" height="13" rx="3"/><rect x="5" y="22" width="30" height="13" rx="3"/><path d="M12 11.5h.1M12 28.5h.1M19 11.5h10M19 28.5h10"/>',
  'Поддержка': '<path d="M6 23v-3a14 14 0 0 1 28 0v3"/><rect x="4" y="21" width="8" height="11" rx="3"/><rect x="28" y="21" width="8" height="11" rx="3"/><path d="M32 32c0 3-4 4-9 4"/>',
};

export function portalViews(S) {
  const client = S.role === 'client';
  const reqs = S.reqs.filter(r => !client || r.client === S.client);
  const serv = SERVICES.filter(x => !client || x[0] === S.client);

  // Что сейчас ждёт именно этого пользователя.
  const todo = reqs.flatMap(r => {
    const ask = unreadOf(r.id) ? [[r, 'Открыть чат', 'goChat', r.id]] : [], own = steps(r);
    return own.length && own[0][2] === 'goChat' ? own : [...own, ...ask];
  });
  function steps(r) {
    if (client) {
      if (r.returned) return [[r, 'Уточнить заявку', 'open', r.id]];
      if (r.stage === 1 && r.tz === 'sent') return [[r, 'Согласовать ТЗ', 'goChat', r.id]];
      if (r.stage === 4) return [[r, 'Принять работу', 'goUat', r.id]];
      if (r.stage === 5 && KIT.every(k => r.kit[k[0]])) return [[r, 'Подписать акт', 'goAct', r.id]];
      return [];
    }
    if (S.role === 'admin') return []; // суперадмин видит всё на доске, ход всегда за клиентом или менеджером
    if (r.stage === 0 && !r.returned) return [[r, 'Проверить заявку', 'go', 'mod']];
    if (r.stage === 5 && !KIT.every(k => r.kit[k[0]])) return [[r, 'Передать документы', 'goAct', r.id]];
    if (r.stage >= 1 && r.stage <= 3 && r.tz !== 'sent' && !openJobs(r).length) return [[r, ['', 'Отправить ТЗ клиенту', 'Закрыть спринт', 'Запустить тесты'][r.stage], 'open', r.id]];
    return [];
  }
  const active = reqs.filter(r => r.stage < 6);

  const card = (r, who) => `<button data-a="open" data-v="${r.id}"><span class="ttl"><b>${esc(r.title)}</b><span class="chip ${r.returned ? 'warn' : r.stage === 6 ? 'ok' : 'acc'}">${r.returned ? 'нужно уточнение' : r.stage === 6 ? 'Сдано' : ST[r.stage][0]}</span></span><span class="steps" aria-hidden="true">${ST.map((_, i) => `<i class="${i < r.stage || r.stage === 6 ? 'd' : i === r.stage ? 'n' : ''}"></i>`).join('')}</span><small>срок ${fd(pd(r.due))}</small>${!client && whoBusy(r).length ? `<span class="busy">${whoBusy(r).map(w => badge(w, 'on')).join('')}</span>` : ''}${who && r.pm ? `<span class="pm">${face(r.pm)}${esc(r.pm)}</span>` : ''}</button>`;
  // Доска: за кем сейчас ход по каждой заявке.
  const turn = r => (r.stage === 6 ? 'done' : r.returned || r.stage === 4 || (r.stage === 1 && r.tz === 'sent') || (r.stage === 5 && KIT.every(k => r.kit[k[0]])) ? 'client' : 'manager');
  const board = () => `<div class="panel"><h3>Чей сейчас ход</h3><div class="board">${[['client', TEAM.client, 'клиент'], ['manager', TEAM.manager, 'менеджер'], ['done', 'Сдано', '']].map(([k, name, role]) => { const own = reqs.filter(r => turn(r) === k), n = `${own.length} ${pl(own.length, 'заявка', 'заявки', 'заявок')}`; return `<section><div class="pmh">${k === 'done' ? '<span class="ava dn" aria-hidden="true">✓</span>' : face(name)}<span><b>${name}</b><small>${role ? role + ', ' : ''}${n}</small></span></div><div class="prog one">${own.map(r => card(r)).join('')}</div></section>`; }).join('')}</div></div>`;

  const home = () => `<div class="stack">
    <div class="hd"><h2>${client ? esc(S.client) : S.role === 'admin' ? 'Все проекты' : 'Рабочее место ITPC'}</h2>${client ? '<button class="btn pri" data-a="go" data-v="new">Новая заявка</button>' : ''}</div>
    <div class="tiles">
      <button class="tile" data-a="go" data-v="list"><b>${active.length}</b><span>${pl(active.length, 'заявка', 'заявки', 'заявок')} в работе</span></button>
      <button class="tile" data-a="go" data-v="srv"><b>${serv.length}</b><span>${pl(serv.length, 'услуга', 'услуги', 'услуг')}</span></button>
      <button class="tile" data-a="go" data-v="docs"><b>${docsOf().length}</b><span>${pl(docsOf().length, 'документ', 'документа', 'документов')}</span></button>
    </div>
    ${todo.length ? `<div class="panel"><h3>Ждёт вас</h3><ul class="todo">${todo.map(([r, t, a, v]) => `<li><span><b>${esc(r.title)}</b><small>${r.id}${client ? '' : ', ' + esc(r.client)}</small></span><button class="btn pri" data-a="${a}" data-v="${v}">${t}</button></li>`).join('')}</ul></div>` : ''}
    ${client ? `<div class="panel"><h3>В работе</h3><div class="prog">${active.map(r => card(r, true)).join('') || '<p class="sub">Пока нет заявок</p>'}</div></div>` : board() + strip()}
  </div>`;

  const services = () => `<div class="stack"><div class="hd"><h2>${client ? 'Мои услуги' : 'Услуги клиентов'}</h2></div>
    <div class="srv">${serv.map(x => `<div class="panel"><svg viewBox="0 0 40 40" aria-hidden="true">${ICON[x[2]]}</svg><h3>${esc(x[1])}</h3><p class="sub">${client ? '' : esc(x[0]) + '<br>'}${x[3]}</p><span class="chip ok">Работает</span></div>`).join('') || '<div class="panel empty">Подключённых услуг нет</div>'}</div></div>`;

  function docsOf() {
    return reqs.flatMap(r => {
      const a = [];
      if (r.stage > 1) a.push([r, 'Техническое задание', 'согласовано', 'ok', 'open']);
      if (r.stage === 6) a.push([r, 'Акт сдачи-приёмки', 'подписан', 'ok', 'open']);
      else if (r.stage === 5) a.push([r, 'Акт сдачи-приёмки', 'ждёт подписи', 'warn', 'goAct']);
      return a;
    });
  }
  const docs = () => `<div class="stack"><div class="hd"><h2>Документы</h2></div><div class="panel"><ul class="todo docs">${docsOf().map(([r, t, st, cls, a]) => `<li><span><b>${t}</b><small>${r.id}, ${esc(r.title)}</small></span><span class="row"><span class="chip ${cls}">${st}</span><button class="btn" data-a="${a}" data-v="${r.id}">Открыть</button></span></li>`).join('') || '<li class="sub">Документов пока нет</li>'}</ul></div></div>`;

  return [['home', 'Главная', home], ['srv', client ? 'Мои услуги' : 'Услуги клиентов', services], ['docs', 'Документы', docs]];
}

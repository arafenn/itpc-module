// /portal: портал без входа, демо-режим. Данные живут в браузере, у каждого посетителя своя копия.
import * as R from './rules.js';
import { seedData, DEMO_CLIENT, DEMO_START } from './seed.js';
import * as U from './ui.js';
const { $ } = U;

const cal = R.calendar(R.DEFAULT_HOLIDAYS);
function fresh() {
  const d = seedData(cal);
  return {
    now: DEMO_START(), cal, role: 'client', client: DEMO_CLIENT, view: 'home', sel: 'ITPC-1039', uatSel: 'ITPC-1039', actSel: 'ITPC-1037', csatFor: null, csatPick: 0, seq: d.seq, paused: false,
    reqs: d.reqs, arch: d.arch, tickets: d.tickets, notif: 0, tried: false, touched: {}, made: null, draft: R.emptyDraft(), mod: {},
    log: d.log.map(e => ({ t: e.t, who: e.who, txt: e.txt })),
  };
}
let S = fresh();
const ctx = () => ({ now: S.now, cal: S.cal, role: S.role });

const H = {
  mode: 'demo',
  clockText: d => U.clockText('Демо-время', d),
  kpi: () => R.stats(S.reqs, S.arch, S.tickets, S.now, S.cal),
  act(name, id, p) {
    const r = U.byId(id);
    const res = R.perform(name, r, p, ctx());
    if (res.err) return res;
    res.log.forEach(e => U.log(e.who, e.txt, e.notify && r.client === S.client));
    return res;
  },
  create(d, bad) {
    if (bad.length) { U.log('Модуль', R.failText(bad)); return { errors: Object.fromEntries(bad.map(f => [f, U.check(f)])) }; }
    const id = 'ITPC-' + S.seq++;
    const r = R.createRequest(d, { id, now: S.now, cal: S.cal, client: S.client });
    S.reqs.push(r);
    U.log('Клиент', R.createdLog(r, S.client).txt);
    return { id };
  },
  actions: {
    role: v => { S.role = v; U.render(); },
    bell: () => { S.notif = 0; S.view = 'list'; U.render(); },
    pause: () => { S.paused = !S.paused; U.renderTop(); },
    reset: () => { stopTour(); S = fresh(); U.setState(S); U.render(); U.toast('Демо-данные сброшены'); },
    tour: () => runTour(),
    tourStop: () => stopTour(),
    tourPause: () => { tourHold = !tourHold; $('#tourPause').textContent = tourHold ? 'Продолжить' : 'Пауза'; },
  },
};

setInterval(() => {
  if (S.paused) return;
  S.now = new Date(S.now.getTime() + 60000);
  U.liveSla();
  R.breaches(S.reqs, S.now, S.cal).forEach(b => { U.log(b.log.who, b.log.txt); if (S.view === 'list' || S.view === 'kpi') U.render(); });
}, 1000);

// ---------- демо-сценарий: 16 шагов ----------
let tourOn = false, tourHold = false;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const hold = async ms => { await sleep(ms); while (tourHold && tourOn) await sleep(200); };
const { setVal } = U;
async function runTour() {
  if (tourOn) return; tourOn = true; S.paused = true;
  $('#tour').hidden = false;
  let newId = null;
  const steps = [
    ['Клиент открывает форму новой заявки в портале', () => { S.role = 'client'; S.view = 'new'; S.made = null; U.render(); }],
    ['Клиент вводит данные, часть из них с ошибками', () => { setVal('contact', 'Сейтова Мадина'); setVal('email', 'seitova.kaspiy-log.kz'); setVal('phone', '+7 701 555'); setVal('type', 'Интеграция'); setVal('title', 'Выгрузка накладных в 1С'); setVal('reqs', 'Накладные выгружаются в 1С автоматически\nОшибки'); setVal('due', R.fd(S.cal.addWork(S.now, 4))); }],
    ['Модуль проверяет поля и показывает, что исправить', () => { U.submitNew(); }],
    ['Клиент исправляет данные: модуль сразу подтверждает каждое поле', () => { setVal('email', 'm.seitova@kaspiy-log.kz'); setVal('phone', '+7 701 555 20 14'); setVal('reqs', 'Накладные выгружаются в 1С автоматически\nЖурнал ошибок выгрузки с повторной отправкой\nОтчёт по выгруженным накладным за день'); setVal('due', R.fd(S.cal.addWork(S.now, 15))); const a = $('#f-agree'); a.checked = true; a.dispatchEvent(new Event('input', { bubbles: true })); R.FIELDS.forEach(f => { S.touched[f] = true; U.paintField(f); }); U.paintSum(); }],
    ['Заявка отправлена: модуль присвоил номер, собрал чек-лист и запустил таймер SLA', () => { newId = U.submitNew(); }],
    ['Менеджер ITPC видит заявку в очереди модерации', () => { S.role = 'manager'; S.view = 'mod'; S.mod[newId] = { pm: 'Антоний', cm: '' }; U.render(); }],
    ['Проверка пройдена: менеджер назначает руководителя проекта и принимает заявку', () => { U.A.accept(newId); S.view = 'list'; S.sel = newId; U.render(); }],
    ['Конвейер CI/CD проверяет версию по заявке ITPC-1041: тесты не прошли', () => { S.sel = 'ITPC-1041'; U.render(); U.A.ci('ITPC-1041'); }],
    ['Ошибки исправлены, повторная сборка проходит, клиента зовут на приёмку', () => { U.A.ci('ITPC-1041'); }],
    ['Клиент проверяет требования ITPC-1039 по чек-листу', () => { S.role = 'client'; S.view = 'uat'; S.uatSel = 'ITPC-1039'; U.render(); }],
    ['Все требования подтверждены, приёмка завершена', () => { const r = U.byId('ITPC-1039'); r.reqs.forEach((x, i) => { if (x.st !== 'ok') R.perform('mark', r, { i, s: 'ok' }, ctx()); }); U.render(); }],
    ['Модуль формирует акт сдачи-приёмки', () => { U.A.uatDone(); S.view = 'act'; S.actSel = 'ITPC-1039'; U.render(); }],
    ['Менеджер передаёт полный комплект документации и кода', () => { S.role = 'manager'; H.act('kit', 'ITPC-1039', { all: true }); U.render(); }],
    ['Клиент подписывает акт и оценивает работу', () => { S.role = 'client'; U.A.sign(); S.csatPick = 5; U.render(); const t = $('#f-csat'); if (t) t.value = 'Интеграция работает, приёмка прошла по чек-листу'; }],
    ['Оценка сохранена, решение ушло на сопровождение', () => { U.A.csat(); }],
    ['Показатели качества пересчитаны: срок сдачи вышел на цель', () => { S.role = 'manager'; S.view = 'kpi'; U.render(); }],
  ];
  for (let i = 0; i < steps.length && tourOn; i++) {
    $('#tourTxt').innerHTML = `<b>Шаг ${i + 1} из ${steps.length}</b>${R.esc(steps[i][0])}`;
    await hold(i ? 2600 : 900); if (!tourOn) break;
    if (i) S.now = new Date(S.now.getTime() + 6 * 60000);
    steps[i][1](); U.renderTop(); window.scrollTo({ top: 0, behavior: 'smooth' });
    await hold(3400);
  }
  if (tourOn) { $('#tourTxt').innerHTML = '<b>Готово</b>Сценарий пройден. Можно продолжить вручную или нажать «Сбросить»'; await sleep(4000); }
  stopTour();
}
function stopTour() { tourOn = false; tourHold = false; const tp = $('#tourPause'); if (tp) tp.textContent = 'Пауза'; S.paused = false; $('#tour').hidden = true; U.renderTop(); }

// С сайта компании приходят ссылки вида portal?type=int#new: сразу открыть форму с нужным видом работ.
const from = location.hash.slice(1), kind = { new: 'Новое решение', int: 'Интеграция', sup: 'Сопровождение' }[new URLSearchParams(location.search).get('type')];
if (['new', 'list', 'uat', 'act', 'kpi'].includes(from)) S.view = from;
if (kind) S.draft.type = kind;

U.init(H, S);
window.__demo = { get S() { return S; }, A: U.A, render: U.render, submitNew: U.submitNew, setVal, paintField: U.paintField, paintSum: U.paintSum, FIELDS: R.FIELDS, runTour };
U.render();
if (new URLSearchParams(location.search).has('tour')) runTour();

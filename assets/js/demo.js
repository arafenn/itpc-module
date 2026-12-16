// /portal: портал без входа. Заявки хранятся в браузере посетителя и не пропадают после обновления страницы.
import * as R from './rules.js';
import { emptyData, DEMO_CLIENT, DEMO_START } from './seed.js';
import * as U from './ui.js';
import { swap } from './motion.js';
const { $ } = U;

const cal = R.calendar(R.DEFAULT_HOLIDAYS);
const fresh = () => ({
  now: DEMO_START(), cal, role: 'client', client: DEMO_CLIENT, view: 'home', sel: null, uatSel: null, actSel: null, csatFor: null, csatPick: 0, paused: false,
  notif: 0, tried: false, touched: {}, made: null, draft: R.emptyDraft(), mod: {}, chat: [], readTo: {}, ...emptyData(),
});

// ---------- сохранение в браузере ----------
const KEY = 'itpc-portal', KEEP = ['now', 'role', 'view', 'sel', 'uatSel', 'actSel', 'csatFor', 'notif', 'draft', 'mod', 'reqs', 'log', 'seq', 'chat', 'readTo'];
const pack = v => (v instanceof Date ? { $d: v.getTime() } : Array.isArray(v) ? v.map(pack) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, pack(x)])) : v);
const unpack = v => (Array.isArray(v) ? v.map(unpack) : v && typeof v === 'object' ? ('$d' in v ? new Date(v.$d) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, unpack(x)]))) : v);
let tourOn = false, tourHold = false, tourRun = 0, mine = null;
function save() {
  if (tourOn) return;
  const put = x => localStorage.setItem(KEY, JSON.stringify(pack(Object.fromEntries(KEEP.map(k => [k, x[k]])))));
  try { put(S); } catch { // место кончилось: сохраняем всё, кроме содержимого вложений
    try { put({ ...S, chat: S.chat.map(m => (m.f ? { ...m, f: undefined, txt: 'Вложение не сохранилось: в браузере кончилось место' } : m)) }); } catch { /* хранилище недоступно: работаем без сохранения */ }
  }
}
function restore() {
  try { const v = JSON.parse(localStorage.getItem(KEY)); if (!v || !Array.isArray(v.reqs)) return fresh(); const x = { ...fresh(), ...unpack(v) }; x.reqs.forEach(r => R.fillJobs(r, x.now)); return x; } catch { return fresh(); }
}
let S = restore();
const ctx = () => ({ now: S.now, cal: S.cal, role: S.role });
const say = (r, m) => { S.chat.push({ id: (S.chat.length ? S.chat[S.chat.length - 1].id : 0) + 1, r, kind: 'msg', role: S.role, name: R.TEAM[S.role], t: new Date(S.now), txt: '', ...m }); };

let sure = null; // «Сбросить» удаляет свои заявки, поэтому срабатывает со второго нажатия
const H = {
  mode: 'demo',
  clockText: d => U.clockText('Демо-время', d),
  kpi: () => R.stats(S.reqs, S.arch, S.tickets, S.now, S.cal),
  act(name, id, p) {
    const r = U.byId(id);
    const res = R.perform(name, r, p, ctx());
    if (res.err) return res;
    res.log.forEach(e => U.log(e.who, e.txt, e.notify && r.client === S.client, e.inner));
    (res.chat || []).forEach(m => say(id, m));
    return res;
  },
  create(d, bad) {
    if (bad.length) { U.log('Модуль', R.failText(bad)); return { errors: Object.fromEntries(bad.map(f => [f, U.check(f)])) }; }
    const id = 'ITPC-' + S.seq++;
    const r = R.createRequest(d, { id, now: S.now, cal: S.cal, client: S.client });
    r.ci = [[2, 120], [0, 120]]; // первая сборка падает, чтобы было видно, что версия с ошибками клиенту не уходит
    S.reqs.push(r);
    U.log('Клиент', R.createdLog(r, S.client).txt);
    return { id };
  },
  photoMax: 900,
  fileUrl: f => f.url,
  unread: id => { const last = (S.readTo[S.role] || {})[id] || 0; return S.chat.filter(m => m.r === id && m.id > last && m.role !== S.role).length; },
  chatRead(id) { const L = S.chat.filter(m => m.r === id); (S.readTo[S.role] || (S.readTo[S.role] = {}))[id] = L.length ? L[L.length - 1].id : 0; },
  chatSend(id, txt) { say(id, { txt }); return {}; },
  async chatFile(id, blob, o) {
    if (blob.size > 2 * 1048576) return { err: 'В демо можно приложить файл до 2 МБ' };
    const url = await new Promise(ok => { const f = new FileReader(); f.onload = () => ok(f.result); f.readAsDataURL(blob); });
    say(id, { f: { kind: o.kind, name: o.name, dur: o.dur, url } }); return {};
  },
  actions: {
    role: v => { S.role = v; U.render(); },
    bell: () => { S.notif = 0; S.view = 'list'; U.render(); },
    pause: () => { S.paused = !S.paused; U.renderTop(); },
    reset: (v, b) => {
      if (tourOn) { stopTour(); return; }
      const calm = () => { clearTimeout(sure); sure = null; b.textContent = 'Сбросить'; };
      if (!sure) { b.textContent = 'Удалить все заявки?'; sure = setTimeout(calm, 4000); return; }
      calm(); S = fresh(); U.setState(S); save(); U.render(); U.toast('Все заявки удалены');
    },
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
setInterval(save, 2000);
addEventListener('pagehide', save);

// ---------- демо-сценарий на отдельной заявке ----------
// Свои заявки на это время откладываются и возвращаются после закрытия сценария.
const sleep = ms => new Promise(r => setTimeout(r, ms));
const { setVal } = U;
async function runTour() {
  if (tourOn) return;
  save(); tourOn = true; tourHold = false;
  const run = ++tourRun, live = () => tourOn && run === tourRun;
  const hold = async ms => { await sleep(ms); while (tourHold && live()) await sleep(200); };
  mine = S; S = fresh(); S.paused = true; U.setState(S);
  $('#tour').hidden = false; $('#tourPause').hidden = false; $('#tourStop').textContent = 'Остановить';
  let id = null;
  const act = (role, view) => { S.role = role; S.view = view; };
  const crew = x => R.openJobs(U.byId(x)).forEach(j => H.act('jobDone', x, { id: j.id }));
  const steps = [
    ['Клиент открывает форму новой заявки', () => { act('client', 'new'); U.render(); }],
    ['Клиент вводит данные, часть из них с ошибками', () => { setVal('contact', 'Арсений'); setVal('email', 'arseniy.kaspiy-log.kz'); setVal('phone', '+7 701 555'); setVal('type', 'Интеграция'); setVal('title', 'Выгрузка накладных в 1С'); setVal('reqs', 'Накладные выгружаются в 1С автоматически\nОшибки'); setVal('due', R.fd(S.cal.addWork(S.now, 4))); }],
    ['Модуль проверяет поля и показывает, что исправить', () => { U.submitNew(); }],
    ['Клиент исправляет данные: модуль сразу подтверждает каждое поле', () => { setVal('email', 'arseniy@kaspiy-log.kz'); setVal('phone', '+7 701 555 20 14'); setVal('reqs', 'Накладные выгружаются в 1С автоматически\nЖурнал ошибок выгрузки с повторной отправкой\nОтчёт по выгруженным накладным за день'); setVal('due', R.fd(S.cal.addWork(S.now, 15))); const a = $('#f-agree'); a.checked = true; a.dispatchEvent(new Event('input', { bubbles: true })); R.FIELDS.forEach(f => { S.touched[f] = true; U.paintField(f); }); U.paintSum(); }],
    ['Заявка отправлена: модуль присвоил номер, собрал чек-лист и запустил таймер SLA', () => { id = U.submitNew(); }],
    ['Менеджер ITPC видит заявку в очереди на модерации', () => { act('manager', 'mod'); S.mod[id] = { pm: 'Антоний', cm: '' }; U.render(); }],
    ['Заявка прошла проверку, менеджер принимает её в работу', () => { U.A.accept(id); S.view = 'list'; S.sel = id; U.render(); }],
    ['Команда работает: аналитик сдал ТЗ и чек-лист', () => { act('manager', 'team'); crew(id); U.render(); }],
    ['Менеджер отправляет ТЗ клиенту в чат на согласование', () => { U.A.tzSend(id); }],
    ['Клиент пишет менеджеру и согласует ТЗ', () => { act('client', 'chat'); S.chatSel = id; say(id, { txt: 'Всё верно, можно начинать' }); U.A.tzOk(id); }],
    ['Разработчик и DevOps сдают работу, менеджер закрывает спринты', () => { act('manager', 'list'); crew(id); U.A.sprint(id); crew(id); U.A.sprint(id); }],
    ['Тестировщик подготовил тесты по чек-листу', () => { crew(id); U.render(); }],
    ['Конвейер CI/CD проверяет версию: тесты не прошли, клиенту она не уходит', () => { U.A.ci(id); }],
    ['Разработчик исправил ошибки, повторная сборка проходит, клиента зовут на приёмку', () => { crew(id); U.A.ci(id); }],
    ['Клиент проверяет каждое требование по чек-листу', () => { act('client', 'uat'); S.uatSel = id; U.render(); }],
    ['Все требования подтверждены', () => { U.byId(id).reqs.forEach((x, i) => R.perform('mark', U.byId(id), { i, s: 'ok' }, ctx())); U.render(); }],
    ['Приёмка завершена, модуль формирует акт', () => { U.A.uatDone(); S.view = 'act'; S.actSel = id; U.render(); }],
    ['Менеджер передаёт полный комплект документации и кода', () => { act('manager', 'act'); H.act('kit', id, { all: true }); U.render(); }],
    ['Клиент подписывает акт и оценивает работу', () => { act('client', 'act'); U.A.sign(); S.csatPick = 5; U.render(); const t = $('#f-csat'); if (t) t.value = 'Выгрузка работает, приёмка прошла по чек-листу'; }],
    ['Оценка сохранена, показатели качества пересчитаны', () => { U.A.csat(); act('manager', 'kpi'); U.render(); }],
  ];
  for (let i = 0; i < steps.length; i++) {
    $('#tourTxt').innerHTML = `<b>Шаг ${i + 1} из ${steps.length}</b>${R.esc(steps[i][0])}`; swap($('#tourTxt')); $('#tour').style.setProperty('--p', (i + 1) / steps.length);
    await hold(i ? 2600 : 900); if (!live()) return;
    if (i) S.now = new Date(S.now.getTime() + 6 * 60000);
    steps[i][1](); U.renderTop(); window.scrollTo({ top: 0, behavior: 'smooth' });
    await hold(3400); if (!live()) return;
  }
  $('#tourTxt').innerHTML = '<b>Готово</b>Решение сдано';
  $('#tourPause').hidden = true; $('#tourStop').textContent = 'Закрыть';
}
function stopTour() {
  if (!tourOn) return;
  tourOn = false; tourHold = false; $('#tour').hidden = true; $('#tourPause').textContent = 'Пауза';
  S = mine; mine = null; U.setState(S); U.render();
}

// С сайта компании приходят ссылки вида portal?type=int#new: сразу открыть форму с нужным видом работ.
const query = new URLSearchParams(location.search), kind = { new: 'Новое решение', int: 'Интеграция', sup: 'Сопровождение' }[query.get('type')];
if (location.hash === '#new') { S.role = 'client'; S.view = 'new'; if (kind) S.draft.type = kind; }

U.init(H, S);
window.__demo = { get S() { return S; }, A: U.A, render: U.render, submitNew: U.submitNew, setVal, runTour };
U.render();
if (query.has('tour')) runTour();

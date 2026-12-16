// Общие правила модуля ITPC. Один файл работает и в браузере (демо и рабочая версия), и на сервере.
// Логика повторяет prototype/index.html и SPEC.md.

export const p2 = n => String(n).padStart(2, '0');
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fd = d => `${p2(d.getDate())}.${p2(d.getMonth() + 1)}.${d.getFullYear()}`;
export const ft = d => `${p2(d.getHours())}:${p2(d.getMinutes())}`;
export const fdt = d => `${p2(d.getDate())}.${p2(d.getMonth() + 1)} ${ft(d)}`;
export const ymd = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const pd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const pru = s => { const m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec((s || '').trim()); if (!m) return null; const d = new Date(+m[3], +m[2] - 1, +m[1]); return d.getMonth() === +m[2] - 1 ? d : null; };
export const pl = (n, a, b, c) => { const m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 12 || h > 14) ? b : c; };
export const pct = (a, b) => (b ? a / b * 100 : 0);
export const n1 = x => x.toFixed(1).replace('.', ',');
export const dur = m => { const a = Math.abs(m), h = Math.floor(a / 60), mm = a % 60; return h ? `${h} ч ${p2(mm)} мин` : `${mm} мин`; };
export const lines = s => String(s || '').split('\n').map(x => x.trim()).filter(Boolean);
// Время «по часам офиса» без часового пояса: 2026-12-14T09:00:00. Так браузер в любом поясе видит те же часы.
export const wall = d => d ? `${ymd(d)}T${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}` : null;
export const unwall = s => s ? new Date(s) : null;

export const DAYS = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
export const DEFAULT_HOLIDAYS = ['2026-12-16', '2027-01-01', '2027-01-02', '2027-01-07'];
export const SLA = { 'Низкий': 16, 'Средний': 8, 'Высокий': 4, 'Критический': 1 };
export const TYPES = ['Новое решение', 'Доработка', 'Интеграция', 'Сопровождение'];
// Кто есть кто: клиент подаёт заявки, менеджер принимает и ведёт, суперадмин видит всё.
// Чат открывается, когда менеджер принял заявку. На модерации вопросы идут через «Вернуть на уточнение».
export const chatOpen = r => r.stage > 0;
export const TEAM = { client: 'Арсений', manager: 'Антоний', admin: 'Арафат' };
export const PMS = [TEAM.manager];
export const ST = [
  ['Модерация', 'менеджер проверяет заявку'], ['ТЗ и чек-лист', 'ТЗ по ГОСТ 34.602-2020'], ['Разработка', 'спринты Scrum'],
  ['Тестирование', 'конвейер GitLab CI/CD'], ['Приёмка (UAT)', 'проверка с клиентом'], ['Передача и акт', 'документы, код, акт'], ['Сопровождение', 'обращения по SLA'],
];
export const SHORT = ['Модерация', 'ТЗ', 'Разработка', 'Тесты', 'Приёмка', 'Акт', 'Поддержка'];
export const KIT = [['user', 'Руководство пользователя'], ['admin', 'Руководство администратора'], ['code', 'Исходный код в GitLab, тег версии v1.0'], ['deploy', 'Инструкция по развёртыванию'], ['uat', 'Протокол приёмочных испытаний']];

// ---------- команда менеджера ----------
// Задачи выдаются сами при переходе на этап. Этап закрывается, когда все сдали работу.
export const CREW = { analyst: 'Аналитик', designer: 'Дизайнер', dev: 'Разработчик', qa: 'Тестировщик', ops: 'DevOps-инженер', writer: 'Технический писатель' };
export const KIT_WHO = { user: 'writer', admin: 'writer', code: 'dev', deploy: 'ops', uat: 'qa' };
const screens = r => r.type === 'Новое решение' || r.type === 'Доработка';
const PLAN = [ // этап, спринт, кто, задача, что сдаёт
  [1, 0, 'analyst', () => 'Написать ТЗ и чек-лист', r => `ТЗ по ГОСТ 34.602-2020, в чек-листе ${r.reqs.length} ${pl(r.reqs.length, 'пункт', 'пункта', 'пунктов')}`],
  [1, 0, 'designer', () => 'Нарисовать макеты экранов', () => 'Макеты главных экранов готовы', screens],
  [2, 1, 'dev', () => 'Сделать первую часть требований', () => 'Первая часть работает, код в GitLab'],
  [2, 1, 'ops', () => 'Подготовить стенд для показа', () => 'Тестовый стенд запущен'],
  [2, 2, 'dev', () => 'Сделать остальные требования', r => `Готовы все требования: ${r.reqs.length} из ${r.reqs.length}`],
  [2, 2, 'designer', () => 'Сверить экраны с макетами', () => 'Экраны совпадают с макетами', screens],
  [3, 0, 'qa', r => (r.rework ? 'Проверить исправления' : 'Подготовить тесты по чек-листу'), r => (r.rework ? 'Замечания клиента исправлены' : 'Тесты готовы, можно запускать сборку')],
];
const addJob = (r, now, who, t, hint, own) => { r.jobs.push({ id: r.jobs.length + 1, who, t, hint, s: r.stage, sp: r.stage === 2 ? r.sprint[0] : 0, st: 'work', res: '', at: wall(new Date(now)), done: null, ...(own ? { own: 1 } : {}) }); };
function issueJobs(r, now) {
  PLAN.filter(p => p[0] === r.stage && (r.stage !== 2 || p[1] === r.sprint[0]) && (!p[5] || p[5](r))).forEach(p => addJob(r, now, p[2], p[3](r), p[4](r)));
}
// Заявки, созданные до появления команды, получают задачи текущего этапа.
export function fillJobs(r, now) {
  if (r.jobs) return r;
  r.jobs = []; r.tz = r.stage > 1 ? 'ok' : '';
  if (r.stage >= 1 && r.stage <= 3) issueJobs(r, now);
  return r;
}
export const isNowJob = (r, j) => j.s === r.stage && j.sp === (r.stage === 2 ? r.sprint[0] : 0);
export const openJobs = r => (r.jobs || []).filter(j => isNowJob(r, j) && j.st !== 'done');
export const waitText = r => 'Ещё не сдали работу: ' + [...new Set(openJobs(r).map(j => CREW[j.who].replace(/^[А-Я](?=[а-я])/, c => c.toLowerCase())))].join(', ');
const notReady = r => (openJobs(r).length ? fail(waitText(r)) : null);

// ---------- рабочий календарь ----------
export function calendar(holidays = DEFAULT_HOLIDAYS) {
  const H = new Set(holidays);
  const isWork = d => d.getDay() % 6 !== 0 && !H.has(ymd(d));
  const addWork = (d, n) => { const x = new Date(d); x.setHours(0, 0, 0, 0); let k = 0; while (k < n) { x.setDate(x.getDate() + 1); if (isWork(x)) k++; } return x; };
  const dayStart = d => { const x = new Date(d); if (isWork(x) && x.getHours() < 9) { x.setHours(9, 0, 0, 0); return x; } if (isWork(x) && x.getHours() < 18) return x; do { x.setDate(x.getDate() + 1); x.setHours(9, 0, 0, 0); } while (!isWork(x)); return x; };
  const addWH = (d, h) => { let x = dayStart(d), left = h * 60; for (;;) { const end = new Date(x); end.setHours(18, 0, 0, 0); const use = Math.min((end - x) / 60000, left); x = new Date(x.getTime() + use * 60000); left -= use; if (left <= 0) return x; x = dayStart(new Date(end.getTime() + 60000)); } };
  const workMin = (a, b) => { if (b < a) return -workMin(b, a); let m = 0, x = new Date(a); while (x < b) { const s = new Date(x); s.setHours(9, 0, 0, 0); const e = new Date(x); e.setHours(18, 0, 0, 0); if (isWork(x)) { const lo = Math.max(x, s), hi = Math.min(b, e); if (hi > lo) m += (hi - lo) / 60000; } x = new Date(x); x.setDate(x.getDate() + 1); x.setHours(0, 0, 0, 0); } return Math.round(m); };
  return { holidays: [...H].sort(), isWork, addWork, dayStart, addWH, workMin };
}

// ---------- форма заявки ----------
export const FIELDS = ['contact', 'email', 'phone', 'title', 'type', 'reqs', 'due', 'agree'];
export const LABELS = { contact: 'Контактное лицо', email: 'E-mail', phone: 'Телефон', title: 'Название решения', type: 'Тип работ', reqs: 'Требования', due: 'Дата сдачи', agree: 'Согласие с регламентом' };
export const HINT = { contact: 'Ф. И. О. ответственного за приёмку', email: 'На него придут уведомления о статусе', phone: 'Для срочных вопросов по заявке', title: 'Как решение будет называться в акте', type: '', reqs: 'Каждая строка станет пунктом чек-листа приёмки', due: '', agree: '' };
export const emptyDraft = () => ({ contact: '', email: '', phone: '', title: '', type: '', reqs: '', due: '', prio: 'Средний', attach: '', agree: false });
export const minDue = (now, cal) => cal.addWork(now, 10);

export function checkField(f, d, now, cal) {
  const v = d[f] ?? '';
  switch (f) {
    case 'contact': return String(v).trim().length < 3 ? 'Укажите, кто принимает решение со стороны клиента' : '';
    case 'email': return !/^[^\s@]+@[^\s@]+\.[a-zа-я]{2,}$/i.test(String(v).trim()) ? 'Нужен адрес вида name@company.kz' : '';
    case 'phone': { const n = String(v).replace(/\D/g, ''); return !(n.length === 11 && /^[78]7/.test(n)) ? `Номер в формате +7 7XX XXX XX XX, сейчас цифр: ${n.length}` : ''; }
    case 'title': return String(v).trim().length < 5 ? 'Коротко назовите решение, минимум 5 символов' : '';
    case 'type': return !TYPES.includes(v) ? 'Выберите тип работ' : '';
    case 'reqs': { const L = lines(v); if (L.length < 3) return `Нужно минимум 3 требования, по одному в строке. Сейчас: ${L.length}`; const k = L.findIndex(x => x.length < 10); return k >= 0 ? `Требование Т-${k + 1} слишком короткое: опишите, что должно работать` : ''; }
    case 'due': { if (!v) return 'Укажите желаемую дату сдачи'; const dd = pru(v); if (!dd) return 'Дата в формате дд.мм.гггг, например 15.01.2027'; const m = minDue(now, cal); return dd < m ? `Слишком близкий срок: на разработку и приёмку нужно не меньше 10 рабочих дней, то есть не раньше ${fd(m)}` : ''; }
    case 'agree': return v !== true ? 'Нужно согласие с регламентом сдачи' : '';
  }
  return '';
}
export function validate(d, now, cal) {
  const errors = {};
  FIELDS.forEach(f => { const e = checkField(f, d, now, cal); if (e) errors[f] = e; });
  if (d.prio !== undefined && !SLA[d.prio]) errors.prio = 'Выберите приоритет';
  return errors;
}
export const sumTitle = n => `Заявка не отправлена: исправьте ${n} ${n === 1 ? 'поле' : n < 5 ? 'поля' : 'полей'}`;
export const failText = bad => `Проверка формы: заявка не отправлена, ошибок ${bad.length} (${bad.map(f => (LABELS[f] || f).toLowerCase()).join(', ')})`;

export const mk = (list, ok = 0) => list.map((t, i) => ({ t, st: i < ok ? 'ok' : 'wait', note: '', first: i < ok }));

export function createRequest(d, { id, now, cal, client }) {
  const prio = SLA[d.prio] ? d.prio : 'Средний';
  const r = { id, title: d.title.trim(), client, type: d.type, prio, due: ymd(pru(d.due)), created: new Date(now), stage: 0, pm: '', contact: d.contact.trim(), email: d.email.trim(), phone: String(d.phone).trim(), attach: d.attach || '', rework: 0, kit: {}, csat: null, csatNote: '', sprint: [1, 2], ci: [[0, 120]], ciN: 10, reqs: mk(lines(d.reqs)), jobs: [], tz: '', hist: [] };
  r.sla = { due: cal.addWH(r.created, SLA[r.prio]), met: null };
  r.hist.push([new Date(now), 'Заявка создана клиентом, чек-лист приёмки собран из ' + r.reqs.length + ' требований']);
  return r;
}
export const createdLog = (r, client) => ({ who: 'Клиент', txt: `${client} создало заявку ${r.id}. Таймер SLA запущен: ответ до ${fdt(r.sla.due)}` });

// ---------- модерация и SLA ----------
export function modChecks(r, cal) {
  const m = cal.addWork(r.created, 10);
  return [
    ['Контакты клиента указаны', !!(r.contact && r.email && r.phone)],
    [`Требований не меньше 3 (сейчас ${r.reqs.length})`, r.reqs.length >= 3],
    [`Срок ${fd(pd(r.due))} не раньше ${fd(m)}`, pd(r.due) >= m],
    [r.attach ? `ТЗ клиента приложено: ${r.attach}` : 'ТЗ клиента не приложено (необязательно)', r.attach ? true : null],
  ];
}
export function slaState(r, now, cal) {
  const total = SLA[r.prio] * 60, left = cal.workMin(now, r.sla.due), p = Math.max(0, Math.min(100, left / total * 100));
  return { total, left, p, cls: left < 0 ? 'err' : p < 35 ? 'warn' : '' };
}
// Заявки на модерации с просроченным первым ответом: эскалация пишется один раз.
export function breaches(reqs, now, cal) {
  const out = [];
  reqs.filter(r => r.stage === 0 && !r.returned && !r.breachLogged && cal.workMin(now, r.sla.due) < 0).forEach(r => {
    r.breachLogged = true;
    r.hist.push([new Date(now), 'SLA первого ответа нарушен, эскалация руководителю службы поддержки']);
    out.push({ r, log: { who: 'Модуль', txt: `SLA по ${r.id} нарушен: заявка эскалирована руководителю службы поддержки` } });
  });
  return out;
}
const onTimeAt = (r, now) => now <= new Date(pd(r.due).getTime() + 86399000);

// ---------- переходы этапов ----------
// Каждое действие проверяет этап, роль и данные. Ответ: { err } или { hist: [...], log: [{ who, txt, notify }], toast }.
const MGR = ['manager', 'admin'], CLI = ['client'];
const fail = (err, field) => ({ err, field });
const need = (r, stage, text) => (r.stage !== stage ? fail(text || 'Действие недоступно на этом этапе заявки') : null);
export const ACTIONS = {
  accept: { roles: MGR, run(r, p, c) {
    if (r.stage !== 0 || r.returned) return fail('Заявка уже не на модерации');
    if (modChecks(r, c.cal).some(x => x[1] === false)) return fail('Принять нельзя: заявка не прошла проверку');
    const pm = p.pm || (PMS.length === 1 ? PMS[0] : '');
    if (!PMS.includes(pm)) return fail('Выберите руководителя проекта', 'pm');
    const cm = String(p.cm || '').trim();
    r.pm = pm; r.stage = 1; r.tz = ''; r.sla.met = c.cal.workMin(c.now, r.sla.due) >= 0; issueJobs(r, c.now);
    return { hist: [`Модерация пройдена, назначен РП ${r.pm}${cm ? '. Комментарий: ' + cm : ''}`], log: [{ who: 'Менеджер', txt: `${r.id} принята в работу, назначен РП ${r.pm}. SLA первого ответа ${r.sla.met ? 'выполнен' : 'нарушен'}`, notify: true }], toast: `${r.id} принята в работу` };
  } },
  ret: { roles: MGR, run(r, p, c) {
    if (r.stage !== 0 || r.returned) return fail('Заявка уже не на модерации');
    const cm = String(p.cm || '').trim();
    if (cm.length < 10) return fail('Чтобы вернуть заявку, напишите, что уточнить (от 10 символов)', 'cm');
    r.returned = cm; r.sla.met = c.cal.workMin(c.now, r.sla.due) >= 0;
    return { hist: ['Возвращена на уточнение: ' + cm], log: [{ who: 'Менеджер', txt: `${r.id} возвращена клиенту на уточнение`, notify: true }], toast: `${r.id} возвращена на уточнение` };
  } },
  resend: { roles: CLI, run(r, p, c) {
    if (r.stage !== 0 || !r.returned) return fail('Заявка не возвращалась на уточнение');
    const L = lines(p.add);
    if (!L.length) return fail('Добавьте хотя бы одно требование', 'add');
    r.reqs.push(...mk(L)); r.returned = null; r.sla = { due: c.cal.addWH(c.now, SLA[r.prio]), met: null }; r.breachLogged = false;
    return { hist: [`Клиент дополнил заявку: +${L.length} требований, повторная модерация`], log: [{ who: 'Клиент', txt: `${r.id} дополнена и снова на модерации` }] };
  } },
  // Работа подчинённых: сдал, вернули на доработку, новая задача. Клиент эти записи журнала не видит (inner).
  jobDone: { roles: MGR, run(r, p, c) {
    const j = r.jobs.find(x => x.id === +p.id);
    if (!j || !isNowJob(r, j) || j.st !== 'work') return fail('Эта задача уже закрыта');
    j.res = (String(p.res || '').trim() || j.hint || 'Готово').slice(0, 500); j.st = 'done'; j.done = wall(new Date(c.now));
    return { inner: true, hist: [`${CREW[j.who]}: ${j.t}. Сделано: ${j.res}`], log: [{ who: 'Менеджер', txt: `${r.id}: ${CREW[j.who]} сдал работу «${j.t}»`, inner: true }], toast: `${CREW[j.who]} сдал работу` };
  } },
  jobBack: { roles: MGR, run(r, p) {
    const j = r.jobs.find(x => x.id === +p.id), note = String(p.note || '').trim().slice(0, 500);
    if (!j || !isNowJob(r, j) || j.st !== 'done') return fail('Этап уже закрыт, вернуть работу нельзя');
    if (r.stage === 1 && r.tz === 'sent') return fail('ТЗ уже у клиента, дождитесь ответа');
    if (note.length < 5) return fail('Напишите, что исправить, от 5 символов');
    j.st = 'work'; j.note = note; j.done = null; j.back = (j.back || 0) + 1;
    return { hist: [], log: [{ who: 'Менеджер', txt: `${r.id}: работа «${j.t}» возвращена (${CREW[j.who]}): ${note}`, inner: true }], toast: 'Работа возвращена' };
  } },
  jobAdd: { roles: MGR, run(r, p, c) {
    const t = String(p.t || '').trim().slice(0, 200), who = String(p.who || '');
    if (r.stage < 1 || r.stage > 3) return fail('Задачу можно дать на этапах ТЗ, разработки и тестов');
    if (r.stage === 1 && r.tz === 'sent') return fail('ТЗ уже у клиента, дождитесь ответа');
    if (!Object.prototype.hasOwnProperty.call(CREW, who)) return fail('Выберите, кому дать задачу');
    if (t.length < 5) return fail('Напишите задачу, от 5 символов');
    addJob(r, c.now, who, t, 'Готово', true);
    return { hist: [], log: [{ who: 'Менеджер', txt: `${r.id}: новая задача «${t}» (${CREW[who]})`, inner: true }], toast: 'Задача выдана: ' + CREW[who] };
  } },
  // Согласование ТЗ: менеджер отправляет, клиент соглашается или пишет замечания. Всё видно в чате заявки.
  tzSend: { roles: MGR, run(r) {
    const e = need(r, 1) || notReady(r); if (e) return e;
    if (r.tz === 'sent') return fail('ТЗ уже у клиента, ждём ответа');
    r.tz = 'sent';
    return { hist: ['ТЗ и чек-лист отправлены клиенту на согласование'], log: [{ who: 'Менеджер', txt: `${r.id}: ТЗ отправлено клиенту на согласование`, notify: true }], chat: [{ kind: 'tz', txt: 'ТЗ и чек-лист на согласование' }], toast: 'ТЗ отправлено клиенту в чат' };
  } },
  tzOk: { roles: CLI, run(r, p, c) {
    const e = need(r, 1); if (e) return e;
    if (r.tz !== 'sent') return fail('Менеджер ещё не отправил ТЗ');
    r.tz = 'ok'; r.stage = 2; issueJobs(r, c.now);
    return { hist: ['Клиент согласовал ТЗ и чек-лист, начата разработка'], log: [{ who: 'Клиент', txt: `${r.id}: ТЗ согласовано, спринт 1 начат` }], chat: [{ kind: 'sys', txt: 'ТЗ согласовано, начинаем разработку' }], toast: 'ТЗ согласовано' };
  } },
  tzBack: { roles: CLI, run(r, p, c) {
    const e = need(r, 1); if (e) return e;
    const note = String(p.note || '').trim().slice(0, 500);
    if (r.tz !== 'sent') return fail('Менеджер ещё не отправил ТЗ');
    if (note.length < 5) return fail('Напишите, что поправить в ТЗ, от 5 символов', 'tz');
    r.tz = 'back'; addJob(r, c.now, 'analyst', 'Поправить ТЗ: ' + note, 'ТЗ исправлено по замечаниям клиента');
    return { hist: ['Замечания клиента к ТЗ: ' + note], log: [{ who: 'Клиент', txt: `${r.id}: есть замечания к ТЗ` }], chat: [{ kind: 'msg', txt: 'Замечания к ТЗ: ' + note }], toast: 'Замечания отправлены менеджеру' };
  } },
  sprint: { roles: MGR, run(r, p, c) {
    const e = need(r, 2) || notReady(r); if (e) return e;
    const hist = [`Спринт ${r.sprint[0]} закрыт, демо клиенту проведено`];
    if (r.sprint[0] >= r.sprint[1]) { r.stage = 3; issueJobs(r, c.now); return { hist, log: [{ who: 'Менеджер', txt: `${r.id}: последний спринт закрыт, версия передана на тестирование`, notify: true }] }; }
    r.sprint[0]++; issueJobs(r, c.now);
    return { hist, log: [{ who: 'Менеджер', txt: `${r.id}: спринт закрыт, начат спринт ${r.sprint[0]}` }] };
  } },
  // Результат сборки приходит из адаптера CI. Без результата работает имитация: берётся следующий из очереди заявки.
  ci: { roles: [...MGR, 'system'], run(r, p, c) {
    const e = need(r, 3, 'Сборку можно запустить только на этапе тестирования') || (c.role === 'system' ? null : notReady(r)); if (e) return e;
    let res = p.result;
    if (res) { res = [Math.max(0, parseInt(res[0], 10) || 0), Math.max(1, parseInt(res[1], 10) || 1)]; } else res = r.ci.length ? r.ci.shift() : [0, 120];
    r.ciN = p.build ? parseInt(p.build, 10) || r.ciN + 1 : r.ciN + 1; r.ciLast = res;
    if (res[0]) addJob(r, c.now, 'dev', `Исправить ошибки сборки #${r.ciN}: ${res[0]} ${pl(res[0], 'тест', 'теста', 'тестов')}`, 'Ошибки исправлены, тесты проходят');
    if (res[0]) return { hist: [`Сборка #${r.ciN}: не прошли ${res[0]} из ${res[1]} тестов, возврат разработчику`], log: [{ who: 'GitLab CI/CD', txt: `${r.id}: сборка #${r.ciN} не прошла, ${res[0]} из ${res[1]} тестов с ошибками. Клиенту версия не уходит` }] };
    r.stage = 4;
    return { hist: [`Сборка #${r.ciN} прошла: ${res[1]} тестов без ошибок, передано на приёмку (UAT)`], log: [{ who: 'GitLab CI/CD', txt: `${r.id}: сборка #${r.ciN} прошла, ${res[1]} тестов. Клиент приглашён на приёмку`, notify: true }] };
  } },
  mark: { roles: CLI, run(r, p) {
    const e = need(r, 4); if (e) return e;
    const x = r.reqs[+p.i];
    if (!x || !['ok', 'rem'].includes(p.s)) return fail('Нет такого требования');
    x.st = p.s; if (x.st === 'ok' && r.rework === 0) x.first = true; if (x.st === 'rem') x.first = false;
    return { hist: [], log: [] };
  } },
  uatDone: { roles: CLI, run(r) {
    const e = need(r, 4); if (e) return e;
    const n = r.reqs.length;
    if (r.reqs.some(x => x.st !== 'ok')) return fail(`Завершить приёмку можно, когда подтверждены все требования: осталось ${r.reqs.filter(x => x.st !== 'ok').length}`);
    r.stage = 5;
    return { hist: [`Приёмка завершена: ${n} из ${n} требований подтверждены`], log: [{ who: 'Клиент', txt: `${r.id}: приёмка завершена, формируется акт сдачи-приёмки` }], toast: 'Приёмка завершена, акт сформирован' };
  } },
  uatBack: { roles: CLI, run(r, p, c) {
    const e = need(r, 4); if (e) return e;
    const notes = p.notes || {};
    r.reqs.forEach((x, i) => { if (x.st === 'rem' && notes[i] !== undefined) x.note = String(notes[i]); });
    const rem = r.reqs.filter(x => x.st === 'rem');
    if (!rem.length) return fail('Нет замечаний: отметьте требования с замечанием');
    if (!rem.every(x => x.note.trim().length >= 5)) return fail('Опишите каждое замечание, от 5 символов');
    r.stage = 2; r.rework++; r.sprint = [1, 1]; r.ci = [[0, 140]]; rem.forEach(x => { x.st = 'wait'; });
    addJob(r, c.now, 'dev', 'Исправить замечания клиента: ' + rem.map(x => x.note.trim()).join('; '), 'Замечания исправлены');
    return { hist: [`Замечаний ${rem.length}: ${rem.map(x => x.note.trim()).join('; ')}. Возврат в разработку`], log: [{ who: 'Клиент', txt: `${r.id}: ${rem.length} замечаний по приёмке, заявка вернулась в разработку` }], toast: 'Замечания отправлены команде' };
  } },
  kit: { roles: MGR, run(r, p) {
    const e = need(r, 5, 'Комплект отмечается на этапе передачи и акта'); if (e) return e;
    const was = KIT.every(k => r.kit[k[0]]);
    if (p.all) {
      KIT.forEach(k => { r.kit[k[0]] = true; });
      return { hist: ['Передан полный комплект: 5 из 5'], log: [{ who: 'Менеджер', txt: `${r.id}: передан полный комплект документации и кода`, notify: true }] };
    }
    const k = KIT.find(x => x[0] === p.key);
    if (!k) return fail('Нет такой позиции комплекта');
    r.kit[k[0]] = !!p.on;
    if (!p.on) return { hist: [], log: [] };
    const out = { hist: ['Передано: ' + k[1]], log: [{ who: 'Менеджер', txt: `${r.id}: передано «${k[1]}»` }] };
    if (!was && KIT.every(x => r.kit[x[0]])) out.log.push({ who: 'Система', txt: `${r.id}: комплект 5 из 5, акт готов к подписи клиента`, notify: true });
    return out;
  } },
  sign: { roles: CLI, run(r, p, c) {
    const e = need(r, 5); if (e) return e;
    const kitN = KIT.filter(k => r.kit[k[0]]).length;
    if (kitN < KIT.length) return fail(`Подписать можно после передачи полного комплекта: не хватает ${KIT.length - kitN}`);
    r.stage = 6; r.signedAt = new Date(c.now); r.onTime = onTimeAt(r, c.now);
    return { hist: ['Акт сдачи-приёмки подписан клиентом'], log: [{ who: 'Клиент', txt: `${r.id}: акт подписан${r.onTime ? ', решение сдано в срок' : ', сдача с опозданием'}` }] };
  } },
  csat: { roles: CLI, run(r, p) {
    const e = need(r, 6); if (e) return e;
    if (r.csat) return fail('Оценка уже сохранена');
    const score = parseInt(p.score, 10), note = String(p.note || '').trim();
    if (!(score >= 1 && score <= 5)) return fail('Выберите оценку от 1 до 5');
    if (score <= 3 && note.length < 5) return fail('При оценке 3 и ниже напишите, что улучшить', 'csat');
    r.csat = score; r.csatNote = note;
    return { hist: [`Оценка CSAT ${r.csat} из 5. Решение передано на сопровождение`], log: [{ who: 'Клиент', txt: `${r.id}: оценка CSAT ${r.csat} из 5, показатели пересчитаны` }], toast: 'Спасибо! Оценка сохранена' };
  } },
};
// c = { now, cal, role }. Меняет заявку r на месте и дописывает её историю.
export function perform(name, r, p, c) {
  const a = Object.prototype.hasOwnProperty.call(ACTIONS, name) && ACTIONS[name];
  if (!a) return fail('Неизвестное действие');
  if (!r) return fail('Заявка не найдена');
  if (!a.roles.includes(c.role)) return fail('Это действие недоступно для вашей роли');
  fillJobs(r, c.now);
  const res = a.run(r, p || {}, c);
  if (res.err) return res;
  res.hist.forEach(t => r.hist.push([new Date(c.now), t, ...(res.inner ? [1] : [])])); // с пометкой видит только команда
  return res;
}

// ---------- показатели качества ----------
export function stats(reqs, arch, tickets, now, cal) {
  const done = [...arch, ...reqs.filter(r => r.stage === 6 && r.csat).map(r => ({ id: r.id, title: r.title, client: r.client, n: r.reqs.length, first: r.reqs.filter(x => x.first).length, onTime: r.onTime, csat: r.csat, rework: r.rework, kit: KIT.every(k => r.kit[k[0]]) }))];
  const N = done.length, sum = k => done.reduce((s, x) => s + (typeof x[k] === 'boolean' ? +x[k] : x[k]), 0);
  const mod = reqs.filter(r => r.sla.met !== null && r.sla.met !== undefined), metM = mod.filter(r => r.sla.met).length;
  const live = reqs.filter(r => r.stage === 0 && !r.returned && cal.workMin(now, r.sla.due) < 0).length;
  const slaA = tickets[1] + metM, slaB = tickets[0] + mod.length + live;
  const rows = [
    ['Требования подтверждены с первого предъявления', `${sum('first')} из ${sum('n')} требований`, pct(sum('first'), sum('n')), 95, n1(pct(sum('first'), sum('n'))) + ' %', true],
    ['Полный комплект документации и кода при сдаче', `${sum('kit')} из ${N} ${N === 1 ? 'сдачи' : 'сдач'}`, pct(sum('kit'), N), 100, Math.round(pct(sum('kit'), N)) + ' %', true],
    ['Доработки после сдачи, на одно решение', `${sum('rework')} на ${N} ${pl(N, 'решение', 'решения', 'решений')}, в проектах 2026 г. было 1,0`, sum('rework') / N * 100, 70, n1(sum('rework') / N), false],
    ['Оценка клиентов CSAT, из 5', `${N} ${pl(N, 'анкета', 'анкеты', 'анкет')}`, sum('csat') / N / 5 * 100, 90, (sum('csat') / N).toFixed(2).replace('.', ','), true],
    ['Обращения и первые ответы в сроки SLA', `${slaA} из ${slaB}`, pct(slaA, slaB), 95, n1(pct(slaA, slaB)) + ' %', true],
    ['Решения сданы в согласованный срок', `${sum('onTime')} из ${N} ${N === 1 ? 'решения' : 'решений'}`, pct(sum('onTime'), N), 90, n1(pct(sum('onTime'), N)) + ' %', true],
  ];
  const good = rows.filter(x => (x[5] ? x[2] >= x[3] - 1e-9 : x[2] <= x[3])).length;
  return { done, N, rows, good };
}

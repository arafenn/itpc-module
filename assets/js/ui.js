// Экраны модуля. Один код для /portal (данные в браузере) и /app (данные с сервера).
// Хост (demo.js или app.js) даёт состояние и выполняет действия: H.act, H.create, H.kpi.
import * as R from './rules.js';
import * as P from './portal.js';
import * as T from './team.js';
import * as C from './chat.js';
import * as M from './motion.js';
const { esc, fd, ft, fdt, pd, pl, pct, dur, lines, SLA, TYPES, PMS, ST, SHORT, KIT, FIELDS, LABELS, HINT, DAYS } = R;

export let S; export let H;
export const $ = s => document.querySelector(s);
export const byId = id => S.reqs.find(r => r.id === id);
const mine = () => S.reqs.filter(r => S.role !== 'client' || r.client === S.client);
const isM = () => S.role !== 'client';
const minDue = () => R.minDue(S.now, S.cal);
export const check = (f, v) => R.checkField(f, v === undefined ? S.draft : { ...S.draft, [f]: v }, S.now, S.cal);

export function setState(s) { S = s; }
export function log(who, txt, clientNote, inner) {
  S.log.unshift({ t: new Date(S.now), who, txt, fresh: true, ...(inner ? { inner } : {}) });
  if (clientNote) S.notif++;
  renderLog(); renderTop();
}
let toastT;
// kind: ok, err или msg. У нового сообщения есть кнопка, которая открывает чат.
export function toast(t, kind = 'ok', chat) {
  const el = $('#toast'); el.className = 'toast ' + kind; el.innerHTML = `<i aria-hidden="true">${{ ok: '✓', err: '!', msg: '' }[kind]}</i><span>${esc(t)}</span>${chat ? `<button class="btn pri" data-a="goChat" data-v="${esc(chat)}">Открыть</button>` : ''}`;
  el.setAttribute('role', kind === 'err' ? 'alert' : 'status'); el.hidden = false; M.toastIn(el); clearTimeout(toastT); toastT = setTimeout(() => M.toastOut(el, () => { el.hidden = true; }), chat ? 8000 : 4200);
}
export const toastOff = () => { clearTimeout(toastT); $('#toast').hidden = true; };
export const flash = sel => { const el = $(sel); if (el) { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); } };
const then = (x, f) => (x && typeof x.then === 'function' ? x.then(f) : f(x));

// ---------- форма ----------
export function paintField(f) {
  const box = $(`#w-${f}`); if (!box) return;
  const e = check(f); const show = S.tried || S.touched[f];
  box.classList.toggle('bad', !!(e && show));
  box.classList.toggle('good', !e && show && f !== 'agree');
  const m = box.querySelector('.msg');
  if (m) m.textContent = e && show ? e : (!e && show && f !== 'agree' ? 'Заполнено верно' : (f === 'due' ? `Не раньше ${fd(minDue())}: минимум 10 рабочих дней` : HINT[f]));
}
function paintPreview() {
  const L = lines(S.draft.reqs);
  const el = $('#pv-reqs'); if (el) el.innerHTML = L.length ? `<ol>${L.map(t => `<li><span>${esc(t)}</span></li>`).join('')}</ol>` : '<p class="sub" style="margin-top:8px">Пока пусто. Впишите требования слева, по одному в строке.</p>';
  const c = $('#pv-n'); if (c) c.textContent = `${L.length} ${pl(L.length, 'пункт', 'пункта', 'пунктов')}`;
  const s = $('#pv-sla'); if (s) s.textContent = `${SLA[S.draft.prio]} рабочих ч, до ${fdt(S.cal.addWH(S.now, SLA[S.draft.prio]))}`;
}
export function paintSum() {
  const bad = FIELDS.filter(f => check(f));
  $('#sum').innerHTML = S.tried && bad.length ? `<div class="alert err" id="sumBox"><b>${R.sumTitle(bad.length)}</b><ul>${bad.map(f => `<li><a href="#f-${f}" data-a="focus" data-v="${f}" style="color:inherit">${LABELS[f]}</a>: ${esc(check(f).charAt(0).toLowerCase() + check(f).slice(1))}</li>`).join('')}</ul></div>` : '';
}
export function submitNew() {
  S.tried = true; FIELDS.forEach(paintField); paintSum();
  const bad = FIELDS.filter(f => check(f));
  return then(H.create(S.draft, bad), res => {
    if (!res || res.err || res.errors) {
      if (bad.length) flash('#sumBox'); else if (res) toast(res.err || Object.values(res.errors)[0], 'err');
      return null;
    }
    S.made = res.id; S.sel = res.id;
    S.draft = R.emptyDraft(); S.draftFile = null; S.tried = false; S.touched = {};
    toast(`Заявка ${res.id} отправлена на модерацию`);
    render(); return res.id;
  });
}
export const setVal = (id, v) => { const el = $('#f-' + id); if (!el) return; el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); };

// ---------- экраны ----------
function routeHTML(r, counts) {
  const cur = r ? r.stage : -1;
  const w = r ? (Math.min(cur, 6) / 6 * 86) : 0;
  return `<div class="route${r ? ' cmp' : ''}" id="route"><div class="fill" style="width:${w}%"></div>${ST.map((s, i) => `<div class="st ${r ? (i < cur || (i === 6 && cur === 6) ? 'done' : i === cur ? 'now' : '') : ''}"><div class="dot">${i + 1}${counts && counts[i] ? `<span class="n">${counts[i]}</span>` : ''}</div><b>${r ? SHORT[i] : s[0]}</b><span>${s[1]}</span></div>`).join('')}</div>`;
}
function slaHTML(r) {
  if (r.stage > 0 || r.returned) {
    if (r.sla.met === true) return `<div class="sla"><span class="chip ok">SLA первого ответа выполнен</span> <span class="sub">ответ менеджера до ${fdt(r.sla.due)}</span></div>`;
    if (r.sla.met === false) return `<div class="sla err"><span class="chip err">SLA первого ответа нарушен</span> <span class="sub">срок был до ${fdt(r.sla.due)}</span></div>`;
  }
  const { left, p, cls } = R.slaState(r, S.now, S.cal);
  return `<div class="sla ${cls} sla-live" data-id="${r.id}"><div class="row" style="justify-content:space-between"><span class="sub">Первый ответ менеджера по SLA (${SLA[r.prio]} рабочих ч, приоритет «${r.prio}»)</span><span class="big">${left < 0 ? 'просрочено на ' + dur(left) : 'осталось ' + dur(left)}</span></div><div class="bar"><i style="width:${p}%"></i></div><p class="sub" style="margin-top:6px">Срок ответа: ${fdt(r.sla.due)}${left < 0 ? '. Заявка эскалирована руководителю службы поддержки' : ''}</p></div>`;
}
function vNew() {
  const d = S.draft, m = minDue();
  const f = (id, inner, cls = '') => `<div class="fld ${cls}" id="w-${id}"><label for="f-${id}">${LABELS[id]} <s>*</s></label>${inner}<p class="msg"></p></div>`;
  const ok = S.made ? byId(S.made) : null;
  return `<div class="stack">
  <div class="hd"><div><h2>Новая заявка на IT-решение</h2><p class="sub">${esc(S.client)}, личный кабинет клиента. Поля со звёздочкой обязательны</p></div><span class="chip">Шаг 1 из 7: заявка уходит на модерацию</span></div>
  ${ok ? `<div class="alert ok" id="madeOk"><b>Заявка ${ok.id} создана и отправлена на модерацию</b>Менеджер ITPC ответит по SLA до ${fdt(ok.sla.due)}. Из требований собран чек-лист приёмки: ${ok.reqs.length} ${pl(ok.reqs.length, 'пункт', 'пункта', 'пунктов')}. <button class="btn" style="margin-left:6px" data-a="open" data-v="${ok.id}">Открыть заявку</button></div>` : ''}
  <div id="sum"></div>
  <div class="grid2">
  <form class="panel form" id="frm" novalidate>
    ${f('contact', `<input type="text" id="f-contact" value="${esc(d.contact)}" autocomplete="off">`)}
    ${f('email', `<input type="email" id="f-email" value="${esc(d.email)}" autocomplete="off">`)}
    ${f('phone', `<input type="tel" id="f-phone" value="${esc(d.phone)}" placeholder="+7 7XX XXX XX XX" autocomplete="off">`)}
    ${f('type', `<select id="f-type"><option value="">Выберите</option>${TYPES.map(t => `<option ${d.type === t ? 'selected' : ''}>${t}</option>`).join('')}</select>`)}
    ${f('title', `<input type="text" id="f-title" value="${esc(d.title)}" autocomplete="off">`, 'full')}
    ${f('reqs', `<textarea id="f-reqs" placeholder="Например: Обмен заказами с 1С каждые 15 минут">${esc(d.reqs)}</textarea>`, 'full')}
    ${f('due', `<input type="text" id="f-due" value="${esc(d.due)}" placeholder="дд.мм.гггг" inputmode="numeric" autocomplete="off">`)}
    <div class="fld" id="w-prio"><label>Приоритет <s>*</s></label><div class="radios">${Object.keys(SLA).map(p => `<label><input type="radio" name="prio" value="${p}" ${d.prio === p ? 'checked' : ''}>${p}</label>`).join('')}</div><p class="msg">Определяет срок первого ответа по SLA</p></div>
    <div class="fld full" id="w-attach"><label>ТЗ или другие файлы клиента</label><label class="btn fbtn" for="f-attach">Прикрепить файл</label><input type="file" id="f-attach" class="vh"${H.accept ? ` accept="${H.accept}"` : ''}><p class="msg">${d.attach ? 'Приложено: ' + esc(d.attach) : 'Необязательно, но ускоряет модерацию'}</p></div>
    <div class="fld full" id="w-agree"><label class="check" for="f-agree" style="font-weight:400"><input type="checkbox" id="f-agree" ${d.agree ? 'checked' : ''}><span>Согласен с регламентом сдачи: приёмка по чек-листу требований, акт сдачи-приёмки и оценка CSAT</span></label><p class="msg"></p></div>
    <div class="full row"><button class="btn pri" type="submit" id="send">Отправить на модерацию</button><button class="btn" type="button" data-a="sample">Заполнить пример</button></div>
  </form>
  <div class="panel prev"><h3>Что сделает модуль</h3><p class="sub" style="margin-top:4px">Предпросмотр меняется, пока вы вводите данные</p>
    <dl class="kv" style="margin-top:12px"><dt>Номер заявки</dt><dd>ITPC-${S.seq}</dd><dt>Первый ответ</dt><dd id="pv-sla"></dd><dt>Самый ранний срок</dt><dd>${fd(m)}</dd><dt>Дальше</dt><dd>модерация, ТЗ, разработка, тесты, приёмка, акт</dd></dl>
    <div class="row" style="justify-content:space-between;margin-top:16px"><h3>Чек-лист приёмки</h3><span class="chip acc" id="pv-n"></span></div>
    <div id="pv-reqs"></div></div>
  </div></div>`;
}
function afterNew() {
  const frm = $('#frm'); if (!frm) return;
  FIELDS.forEach(paintField); paintPreview();
  frm.addEventListener('input', e => {
    const id = e.target.id.replace('f-', '');
    if (e.target.name === 'prio') { S.draft.prio = e.target.value; paintPreview(); return; }
    if (id === 'attach') return;
    if (id === 'agree') S.draft.agree = e.target.checked; else S.draft[id] = e.target.value;
    if (id === 'phone') { const n = e.target.value.replace(/\D/g, '').slice(0, 11); if (n.length >= 2) { const g = [n.slice(0, 1), n.slice(1, 4), n.slice(4, 7), n.slice(7, 9), n.slice(9, 11)].filter(Boolean); const v = '+' + g.join(' ').replace(/^\+8/, '+7'); e.target.value = v.replace(/^\+8/, '+7'); S.draft.phone = e.target.value; } }
    if (id === 'due' && e.inputType !== 'deleteContentBackward') { const n = e.target.value.replace(/\D/g, '').slice(0, 8); const v = [n.slice(0, 2), n.slice(2, 4), n.slice(4, 8)].filter(Boolean).join('.'); if (/^\d/.test(e.target.value)) { e.target.value = v; S.draft.due = v; } }
    if (id === 'reqs') { S.touched.reqs = S.touched.reqs || lines(S.draft.reqs).length >= 3; paintPreview(); }
    if (S.touched[id] || S.tried || id === 'agree' || id === 'type' || (id === 'due' && S.draft.due.length === 10)) { S.touched[id] = true; paintField(id); }
    if (S.tried) paintSum();
  });
  frm.addEventListener('focusout', e => { const id = e.target.id.replace('f-', ''); if (FIELDS.includes(id)) { S.touched[id] = true; paintField(id); } });
  $('#f-attach').addEventListener('change', e => {
    const f = e.target.files[0], msg = $('#w-attach .msg'), w = $('#w-attach');
    const bad = f && H.checkFile ? H.checkFile(f) : '';
    w.classList.toggle('bad', !!bad);
    if (bad) { e.target.value = ''; S.draft.attach = ''; S.draftFile = null; msg.textContent = bad; return; }
    S.draft.attach = f ? f.name : ''; S.draftFile = f || null;
    msg.textContent = f ? 'Приложено: ' + f.name : 'Необязательно, но ускоряет модерацию';
  });
  frm.addEventListener('submit', e => { e.preventDefault(); submitNew(); });
}
function vList() {
  const L = mine(), counts = ST.map((_, i) => L.filter(r => r.stage === i).length);
  if (!L.length) return `<div class="panel empty"><h2 style="color:var(--ink)">Заявок пока нет</h2>${isM() ? '' : '<button class="btn pri" style="margin-top:14px" data-a="go" data-v="new">Новая заявка</button>'}</div>`;
  if (!L.find(r => r.id === S.sel)) S.sel = L[0] && L[0].id;
  const r = byId(S.sel);
  return `<div class="stack">
  <div class="hd"><div><h2>${isM() ? 'Все заявки' : 'Мои заявки'}</h2><p class="sub">${isM() ? 'Здесь заявки всех клиентов' : 'Клиент видит только заявки своей компании: ' + esc(S.client)}</p></div><span class="chip">${L.length} ${pl(L.length, 'заявка', 'заявки', 'заявок')}</span></div>
  <div class="panel"><h3 style="margin-bottom:12px">Сколько заявок на каждом этапе</h3>${routeHTML(null, counts)}</div>
  <div class="grid2 split">
    <div class="list">${L.map(x => `<button class="item" data-a="sel" data-v="${x.id}" aria-current="${x.id === S.sel}"><span><b>${x.id}</b> ${esc(x.title)}<br><small>${isM() ? esc(x.client) + ', ' : ''}срок ${fd(pd(x.due))}</small></span><span>${stageChip(x)}</span></button>`).join('')}</div>
    ${r ? cardHTML(r) : '<div class="panel empty">Заявок пока нет</div>'}
  </div></div>`;
}
function stageChip(r) {
  if (r.returned) return '<span class="chip warn">нужно уточнение</span>';
  if (r.stage === 0 && S.cal.workMin(S.now, r.sla.due) < 0) return '<span class="chip err">модерация, SLA нарушен</span>';
  return `<span class="chip ${r.stage === 6 ? 'ok' : r.stage === 0 ? 'warn' : 'acc'}">${ST[r.stage][0]}</span>`;
}
function filesHTML(r) {
  const list = r.files && r.files.length ? r.files.map(f => (f.has ? `<a href="/api/files/${f.id}" style="color:inherit">${esc(f.name)}</a>` : esc(f.name))).join(', ') : esc(r.attach);
  const up = H.canUpload && H.canUpload(r) ? ` <label class="btn fbtn" style="min-height:32px;padding:4px 10px;font-size:13px;margin-left:6px">Приложить файл<input type="file" class="vh" data-upload="${r.id}"${H.accept ? ` accept="${H.accept}"` : ''}></label>` : '';
  return list || up ? `<dt>Файлы</dt><dd>${list || '<span class="sub">нет</span>'}${up}</dd>` : '';
}
// Кнопка этапа работает, когда вся команда сдала работу.
const step = (a, r, text) => { const w = R.openJobs(r).length; return `<button class="btn pri" data-a="${a}" data-v="${r.id}" ${w ? 'disabled' : ''}>${text}</button>${w ? `<p class="sub" style="margin-top:6px">${R.waitText(r)}</p>` : ''}`; };
function cardHTML(r) {
  const okN = r.reqs.filter(x => x.st === 'ok').length, M = isM();
  let act = '';
  if (r.returned && !M) act = `<div class="alert warn"><b>Менеджер вернул заявку на уточнение</b>${esc(r.returned)}</div><div class="fld" id="w-add" style="margin-top:10px"><label for="f-add">Добавьте требования, по одному в строке</label><textarea id="f-add" style="min-height:90px">${esc(S.addBuf || '')}</textarea><p class="msg"></p></div><button class="btn pri" data-a="resend" data-v="${r.id}">Отправить повторно</button>`;
  else if (r.returned) act = `<div class="alert warn"><b>Ждём уточнения от клиента</b>${esc(r.returned)}</div>`;
  else if (r.stage === 0) act = M ? `<button class="btn pri" data-a="go" data-v="mod">Открыть модерацию</button>` : `<p class="sub">Заявка у менеджера ITPC на модерации.</p>`;
  else if (r.stage === 1) act = r.tz === 'sent' ? C.tzHTML(r) : M ? T.jobsHTML(r) + step('tzSend', r, r.tz === 'back' ? 'Отправить исправленное ТЗ' : 'Отправить ТЗ клиенту на согласование') : `<p class="sub">Команда готовит ТЗ. Когда оно будет готово, придёт вам на согласование.</p>`;
  else if (r.stage === 2) act = M ? T.jobsHTML(r) + step('sprint', r, `Закрыть спринт ${r.sprint[0]} из ${r.sprint[1]}`) : `<p class="sub">Идёт спринт ${r.sprint[0]} из ${r.sprint[1]}. В конце спринта команда показывает результат.</p>`;
  else if (r.stage === 3) act = M ? `${T.jobsHTML(r)}${step('ci', r, 'Запустить сборку и тесты')}${r.ciLast ? `<div class="alert ${r.ciLast[0] ? 'err' : 'ok'}" style="margin-top:10px" id="ciRes"><b>Сборка #${r.ciN}: ${r.ciLast[0] ? `не прошли ${r.ciLast[0]} из ${r.ciLast[1]} тестов` : `${r.ciLast[1]} тестов без ошибок`}</b>${r.ciLast[0] ? 'Версия не уходит клиенту: задача возвращена разработчику' : 'Версия передана на приёмку'}</div>` : ''}` : `<p class="sub">Версия проходит автоматические тесты. Клиенту её покажут только после успешной сборки.</p>${r.ciLast && r.ciLast[0] ? `<div class="alert warn" style="margin-top:10px">Последняя сборка не прошла тесты, команда исправляет ошибки</div>` : ''}`;
  else if (r.stage === 4) act = M ? `<p class="sub">Клиент проверяет требования: подтверждено ${okN} из ${r.reqs.length}.</p>` : `<button class="btn pri" data-a="goUat" data-v="${r.id}">Перейти к приёмке</button>`;
  else if (r.stage === 5) act = (M ? T.jobsHTML(r) : '') + `<button class="btn pri" data-a="goAct" data-v="${r.id}">Перейти к акту</button>`;
  else act = `<div class="alert ok"><b>Решение сдано и на сопровождении</b>Оценка клиента: ${r.csat ?? 'нет'} из 5${r.csatNote ? '. «' + esc(r.csatNote) + '»' : ''}</div>`;
  return `<div class="panel" id="card"><div class="hd"><div><p class="sub">${r.id}, ${esc(r.type.toLowerCase())}</p><h2 style="font-size:21px">${esc(r.title)}</h2></div><div class="row">${stageChip(r)}${R.chatOpen(r) ? `<button class="btn chatb" data-a="goChat" data-v="${r.id}">${M ? 'Чат с клиентом' : 'Чат с менеджером'}${C.unreadOf(r.id) ? `<em>${C.unreadOf(r.id)}</em>` : ''}</button>` : ''}</div></div>
  ${routeHTML(r)}
  <dl class="kv" style="margin:16px 0"><dt>Клиент</dt><dd>${esc(r.client)}, ${esc(r.contact)}</dd><dt>Срок сдачи</dt><dd>${fd(pd(r.due))}</dd><dt>Руководитель проекта</dt><dd>${r.pm ? `<span class="pm">${P.face(r.pm)}${esc(r.pm)}</span>` : 'назначит менеджер'}</dd><dt>Требования</dt><dd>${r.reqs.length}, подтверждено при приёмке: ${okN}</dd>${filesHTML(r)}${r.jira && M ? `<dt>Jira</dt><dd>${esc(r.jira)}</dd>` : ''}</dl>
  ${slaHTML(r)}
  <div style="margin-top:14px">${act}</div>
  <h3 style="margin:18px 0 6px">История заявки</h3><ul class="hist">${r.hist.filter(h => M || !h[2]).reverse().map(h => `<li><time>${fdt(h[0])}</time><span>${esc(h[1])}</span></li>`).join('')}</ul></div>`;
}
// Менеджер один, поэтому он выбран сразу.
const pmOf = m => m.pm || (PMS.length === 1 ? PMS[0] : '');
function vMod() {
  const Q = S.reqs.filter(r => r.stage === 0 && !r.returned);
  return `<div class="stack"><div class="hd"><div><h2>Модерация заявок</h2><p class="sub">Менеджер проверяет полноту заявки, назначает руководителя проекта или возвращает на уточнение</p></div><span class="chip ${Q.length ? 'warn' : 'ok'}">в очереди: ${Q.length}</span></div>
  ${Q.length ? Q.map(r => { const C = R.modChecks(r, S.cal), fail = C.some(c => c[1] === false), m = S.mod[r.id] || {}; return `<div class="panel" id="m-${r.id}"><div class="hd"><div><p class="sub">${r.id}, ${esc(r.client)}, создана ${fdt(r.created)}</p><h3 style="font-size:19px">${esc(r.title)}</h3></div><span class="chip">${esc(r.type)}, ${r.prio.toLowerCase()} приоритет</span></div>
    <div class="grid2"><div>${slaHTML(r)}<ul class="checks">${C.map(c => `<li class="${c[1] === false ? 'no' : c[1] === null ? 'opt' : ''}">${esc(c[0])}</li>`).join('')}</ul>
    <p class="sub" style="margin-top:8px">Требования: ${r.reqs.map((x, i) => `Т-${i + 1} ${esc(x.t)}`).join('; ')}</p></div>
    <div><div class="fld"><label id="pm-${r.id}">Руководитель проекта</label><div class="pick" role="group" aria-labelledby="pm-${r.id}">${PMS.map(p => `<button type="button" data-a="pm" data-v="${r.id}" data-p="${p}" aria-pressed="${pmOf(m) === p}">${P.face(p)}${p}</button>`).join('')}</div><p class="msg">${fail ? 'Принять нельзя: заявка не прошла проверку' : ''}</p></div>
    <div class="fld ${m.bad ? 'bad' : ''}" id="wc-${r.id}"><label for="cm-${r.id}">Комментарий клиенту</label><textarea id="cm-${r.id}" data-cm="${r.id}" style="min-height:70px" placeholder="${fail ? 'Что уточнить: например, добавьте требования и перенесите срок' : 'Необязательно'}">${esc(m.cm || '')}</textarea><p class="msg">${m.bad ? 'Чтобы вернуть заявку, напишите, что уточнить (от 10 символов)' : ''}</p></div>
    <div class="row"><button class="btn okb" data-a="accept" data-v="${r.id}" ${fail || !pmOf(m) ? 'disabled' : ''}>Принять в работу</button><button class="btn" data-a="ret" data-v="${r.id}">Вернуть на уточнение</button></div></div></div></div>`; }).join('') : '<div class="panel empty">Очередь пуста: все заявки обработаны</div>'}
  </div>`;
}
function vUat() {
  const E = mine().filter(r => r.stage === 4);
  if (!E.find(r => r.id === S.uatSel)) S.uatSel = E[0] && E[0].id;
  const r = byId(S.uatSel);
  if (!r) return `<div class="panel empty"><h2 style="color:var(--ink)">Сейчас нет заявок на приёмке</h2><p style="margin-top:8px">Заявка попадает сюда после успешной сборки и тестов.</p></div>`;
  const ok = r.reqs.filter(x => x.st === 'ok').length, rem = r.reqs.filter(x => x.st === 'rem'), n = r.reqs.length, C = S.role === 'client';
  const remOk = rem.length && rem.every(x => x.note.trim().length >= 5);
  return `<div class="stack"><div class="hd"><div><h2>Приёмочные испытания (UAT)</h2><p class="sub">Клиент проверяет каждое требование чек-листа. Цель проекта: не меньше 95 % требований с первого предъявления</p></div>
  ${E.length > 1 ? `<select class="btn" data-uatsel="1">${E.map(x => `<option value="${x.id}" ${x.id === r.id ? 'selected' : ''}>${x.id} ${esc(x.title)}</option>`).join('')}</select>` : `<span class="chip acc">${r.id}</span>`}</div>
  <div class="panel" id="uat"><div class="hd"><div><h3 style="font-size:19px">${esc(r.title)}</h3><p class="sub">${esc(r.client)}, срок сдачи ${fd(pd(r.due))}${r.rework ? `, раунд приёмки ${r.rework + 1}` : ''}</p></div><div style="text-align:right"><div class="sla" style="padding:6px 12px;display:inline-block"><span class="big" style="font-size:20px">${ok} из ${n}</span> <span class="sub">подтверждено, ${Math.round(pct(ok, n))} %</span></div></div></div>
  <div class="meter" style="margin-bottom:12px"><i style="width:${pct(ok, n)}%;background:var(--ok)"></i><span class="tg" style="left:95%"></span></div>
  ${C ? '' : `<div class="alert warn" style="margin-bottom:10px">${H.mode === 'demo' ? 'Отмечает клиент. Переключитесь на роль «Клиент», чтобы проверить требования' : 'Требования отмечает клиент в своём кабинете'}</div>`}
  <ul class="uat">${r.reqs.map((x, i) => `<li><span class="code">Т-${i + 1}</span><span>${esc(x.t)}</span><span class="tog"><button data-a="mark" data-v="${i}" data-s="ok" class="${x.st === 'ok' ? 'on-ok' : ''}" ${C ? '' : 'disabled'}>Подтверждено</button><button data-a="mark" data-v="${i}" data-s="rem" class="${x.st === 'rem' ? 'on-rem' : ''}" ${C ? '' : 'disabled'}>Замечание</button></span>${x.st === 'rem' ? `<span class="note"><input type="text" data-note="${i}" value="${esc(x.note)}" placeholder="Что не так: опишите замечание" ${C ? '' : 'disabled'}></span>` : ''}</li>`).join('')}</ul>
  <div class="row" style="margin-top:14px"><button class="btn okb" data-a="uatDone" ${C && ok === n ? '' : 'disabled'}>Завершить приёмку</button><button class="btn" data-a="uatBack" ${C && remOk ? '' : 'disabled'}>Отправить на доработку (${rem.length})</button><span class="sub">${ok === n ? 'Все требования подтверждены, можно переходить к акту' : rem.length ? 'Замечания вернутся команде, после исправления будет новый раунд приёмки' : `Осталось проверить: ${n - ok}`}</span></div></div></div>`;
}
function vAct() {
  const E = mine().filter(r => r.stage === 5 || r.id === S.csatFor);
  if (!E.find(r => r.id === S.actSel)) S.actSel = E[0] && E[0].id;
  const r = byId(S.actSel);
  if (!r) return `<div class="panel empty"><h2 style="color:var(--ink)">Нет актов на подписании</h2><p style="margin-top:8px">Акт формируется после завершения приёмки.</p></div>`;
  const kitN = KIT.filter(k => r.kit[k[0]]).length, M = isM(), signed = r.stage === 6;
  const ok = r.reqs.filter(x => x.st === 'ok').length;
  return `<div class="stack"><div class="hd"><div><h2>Акт сдачи-приёмки и оценка</h2><p class="sub">Менеджер передаёт комплект, клиент подписывает акт и оценивает работу</p></div>
  ${E.length > 1 ? `<select class="btn" data-actsel="1">${E.map(x => `<option value="${x.id}" ${x.id === r.id ? 'selected' : ''}>${x.id} ${esc(x.title)}</option>`).join('')}</select>` : `<span class="chip acc">${r.id}</span>`}</div>
  <div class="grid2"><div class="paper" id="paper"><h3>АКТ СДАЧИ-ПРИЁМКИ № А-${r.id.slice(5)}</h3><p class="c">от ${fd(signed && r.signedAt ? r.signedAt : S.now)}, г. Алматы</p>
    <table><tr><td>Исполнитель</td><td>ITPC</td></tr><tr><td>Заказчик</td><td>${esc(r.client)}</td></tr><tr><td>Решение</td><td>${esc(r.title)} (заявка ${r.id})</td></tr><tr><td>Приёмка</td><td>Подтверждено требований: ${ok} из ${r.reqs.length} по чек-листу UAT</td></tr><tr><td>Передано</td><td>${kitN} из ${KIT.length} позиций комплекта</td></tr><tr><td>Срок</td><td>план ${fd(pd(r.due))}, факт ${fd(signed && r.signedAt ? r.signedAt : S.now)}, ${(signed ? r.onTime : S.now <= new Date(pd(r.due).getTime() + 86399000)) ? 'в срок' : 'с опозданием'}</td></tr><tr><td>Подписи</td><td>${signed ? `<b style="color:#0B7A45">подписан клиентом ${fdt(r.signedAt)}</b>` : 'ожидает подписи клиента'}</td></tr></table></div>
  <div class="stack"><div class="panel kit"><div class="row" style="justify-content:space-between;margin-bottom:6px"><h3>Комплект передачи</h3><span class="chip ${kitN === KIT.length ? 'ok' : 'warn'}">${kitN} из ${KIT.length}</span></div>
    ${KIT.map(k => M && !signed ? `<label><input type="checkbox" data-kit="${k[0]}" ${r.kit[k[0]] ? 'checked' : ''}>${k[1]}</label>` : `<label style="cursor:default"><span class="tick" style="color:${r.kit[k[0]] ? 'var(--ok)' : 'var(--mut)'}">${r.kit[k[0]] ? '✓' : '○'}</span>${k[1]}${r.kit[k[0]] ? '' : '<span class="sub" style="margin-left:auto">ещё не передано</span>'}</label>`).join('')}
    <p class="sub" style="margin-top:8px">${M ? (signed ? 'Акт подписан, комплект закрыт' : 'Отмечает менеджер при передаче') : 'Отмечает менеджер ITPC при передаче'}</p></div>
    ${signed ? csatHTML(r) : `<div class="panel"><button class="btn pri" data-a="sign" id="signBtn" ${!M && kitN === KIT.length ? '' : 'disabled'}>Подписать акт</button><p class="sub" style="margin-top:8px">${M ? 'Подписывает клиент в своём кабинете' : kitN === KIT.length ? 'Комплект полный, акт можно подписать' : `Подписать можно после передачи полного комплекта: не хватает ${KIT.length - kitN}`}</p></div>`}
  </div></div></div>`;
}
function csatHTML(r) {
  if (r.csat) return `<div class="panel" id="csat"><h3>Оценка клиента (CSAT)</h3><p style="font-size:30px;font-weight:600;margin-top:6px">${r.csat} из 5</p><p class="sub">${r.csatNote ? '«' + esc(r.csatNote) + '»' : 'Без комментария'}. Решение передано на сопровождение по SLA</p></div>`;
  const need = S.csatPick && S.csatPick <= 3;
  return `<div class="panel" id="csat"><h3>Оцените работу по заявке</h3><p class="sub" style="margin:4px 0 10px">Анкета CSAT: насколько вы довольны результатом, от 1 до 5</p>
  <div class="stars">${[1, 2, 3, 4, 5].map(i => `<button data-a="star" data-v="${i}" class="${S.csatPick >= i ? 'on' : ''}" ${S.role === 'client' ? '' : 'disabled'} aria-label="${i} из 5">${i}</button>`).join('')}</div>
  <div class="fld ${S.csatErr ? 'bad' : ''}" style="margin-top:10px"><label for="f-csat">Комментарий${need ? ' <s>*</s>' : ''}</label><textarea id="f-csat" style="min-height:64px" ${S.role === 'client' ? '' : 'disabled'}>${esc(S.csatNote || '')}</textarea><p class="msg">${S.csatErr || (need ? 'При оценке 3 и ниже напишите, что улучшить' : '')}</p></div>
  <button class="btn pri" data-a="csat" ${S.csatPick && S.role === 'client' ? '' : 'disabled'}>Отправить оценку</button></div>`;
}
function vKpi() {
  const K = H.kpi();
  if (!K.N) return '<div class="panel empty"><h2 style="color:var(--ink)">Показателей пока нет</h2><p style="margin-top:8px">Они появятся, когда клиент подпишет первый акт и поставит оценку.</p></div>';
  return `<div class="stack"><div class="hd"><div><h2>Показатели качества: ${K.good} из 6 на уровне цели</h2><p class="sub">Критерии из устава проекта. Считаются по закрытым заявкам${H.mode === 'demo' ? ' демо-режима' : ''} и обновляются после каждого действия</p></div><span class="chip ${K.good === 6 ? 'ok' : 'warn'}">${K.good === 6 ? 'все критерии выполнены' : 'есть отставание'}</span></div>
  <div class="panel" id="kpis">${K.rows.map(r => { const hit = r[5] ? r[2] >= r[3] - 1e-9 : r[2] <= r[3]; return `<div class="kpi"><div><b>${r[0]}</b><small>${r[1]}. Цель: ${r[5] ? (r[3] === 90 && r[0].includes('CSAT') ? 'не ниже 4,5' : 'не меньше ' + r[3] + ' %') : 'не больше 0,7'}</small></div><div class="meter"><i style="width:${Math.min(100, r[2])}%;background:${hit ? 'var(--ok)' : 'var(--warn)'}"></i><span class="tg" style="left:calc(${r[3]}% - 1px)"></span></div><div class="v" style="color:${hit ? 'var(--ok)' : 'var(--warn)'}">${r[4]}</div></div>`; }).join('')}
  <p class="sub" style="margin-top:10px">Тёмная метка на шкале показывает цель. Для доработок лучше меньше: шкала показывает долю от уровня 2026 г.</p></div>
  <div class="panel"><h3 style="margin-bottom:8px">Закрытые заявки: ${K.done.length}${K.done.length !== K.N ? ` из ${K.N}` : ''}</h3>${K.done.length !== K.N ? '<p class="sub" style="margin-bottom:8px">В таблице только заявки вашей компании, показатели посчитаны по всем сдачам ITPC</p>' : ''}<div class="scroll"><table class="tbl"><thead><tr><th>Заявка</th><th>Решение</th><th class="r">Требования</th><th class="r">С первого раза</th><th class="r">В срок</th><th class="r">CSAT</th></tr></thead><tbody>${K.done.slice().reverse().map(x => `<tr><td>${x.id}</td><td>${esc(x.title)}</td><td class="r">${x.n}</td><td class="r">${x.first}</td><td class="r">${x.onTime ? 'да' : 'нет'}</td><td class="r">${x.csat}</td></tr>`).join('')}</tbody></table></div></div></div>`;
}

// ---------- отрисовка ----------
// У клиента и менеджера свои вкладки модуля, суперадмин видит все.
const TABS = {
  client: [['new', 'Новая заявка'], ['list', 'Мои заявки'], ['uat', 'Приёмка (UAT)'], ['act', 'Акт и оценка']],
  manager: [['mod', 'Модерация'], ['team', 'Команда'], ['list', 'Все заявки'], ['act', 'Передача и акт'], ['kpi', 'Показатели']],
  admin: [['mod', 'Модерация'], ['team', 'Команда'], ['list', 'Все заявки'], ['uat', 'Приёмка (UAT)'], ['act', 'Передача и акт'], ['kpi', 'Показатели']],
};
const TITLE = document.title;
const tabs = () => TABS[S.role];
const cabinet = () => [...P.portalViews(S), ['chat', 'Чат', C.vChat, C.afterChat], ...(H.extraViews ? H.extraViews() : [])];
const V = { new: vNew, list: vList, mod: vMod, team: T.vTeam, uat: vUat, act: vAct, kpi: vKpi };
export function renderTop() {
  const d = S.now, c = $('#clock'); if (c) c.textContent = H.clockText(d);
  document.querySelectorAll('[data-a=role]').forEach(b => b.setAttribute('aria-pressed', S.role === b.dataset.v));
  const b = $('#bellN'); if (b) { b.hidden = !S.notif || S.role !== 'client'; b.textContent = S.notif; }
  const bell = $('#bell'); if (bell) bell.hidden = S.role !== 'client';
  const p = $('#pause'); if (p) p.textContent = S.paused ? 'Пуск' : 'Пауза';
  const L = mine(), cnt = { list: L.filter(r => r.stage < 6).length, mod: S.reqs.filter(r => r.stage === 0 && !r.returned).length, uat: L.filter(r => r.stage === 4).length, act: L.filter(r => r.stage === 5).length, chat: C.unreadAll(), team: S.reqs.reduce((n, r) => n + T.jobsOf(r).filter(j => j.st !== 'done').length, 0) };
  const link = ([k, t]) => `<button data-a="go" data-v="${k}" ${S.view === k ? 'aria-current="page"' : ''}><span>${t}</span>${cnt[k] ? `<em${k === 'chat' ? ' class="hot"' : ''}>${cnt[k]}</em>` : ''}</button>`;
  document.title = `${cnt.chat ? `(${cnt.chat}) ` : ''}${TITLE}`;
  const nav = $('#nav'), html = `<p class="sidecap">Личный кабинет</p>${cabinet().map(link).join('')}<p class="sidecap mod">Модуль сдачи IT-решений</p>${tabs().map(link).join('')}`;
  if (nav.drawn !== html) { const from = M.navFrom(nav); nav.innerHTML = nav.drawn = html; M.navTo(nav, from); }
}
export const refreshChat = () => C.refresh();
export function renderLog() {
  // Клиент не видит события по заявкам других компаний.
  const own = e => S.role !== 'client' || !e.inner && !(e.txt.match(/ITPC-\d+/g) || []).some(id => { const r = byId(id); return r && r.client !== S.client; });
  const L = S.log.filter(own), k = S.logN ?? L.length; $('#logN').textContent = k + ' ' + pl(k, 'событие', 'события', 'событий');
  $('#log').innerHTML = L.slice(0, 40).map(e => `<li class="${e.fresh ? 'fresh' : ''}"><time>${ft(e.t)}</time><span><span class="who">${esc(e.who)}</span>${esc(e.txt)}</span></li>`).join('');
  S.log.forEach(e => { e.fresh = false; });
}
export function render() {
  if (![...cabinet(), ...tabs()].some(v => v[0] === S.view)) S.view = 'home';
  renderTop();
  const extra = cabinet().find(v => v[0] === S.view), view = $('#view'); M.before(view);
  view.innerHTML = extra ? extra[2]() : (V[S.view] || vList)();
  if (extra && extra[3]) extra[3]();
  if (S.view === 'new') afterNew();
  M.after(view, S.role + S.view, [...cabinet(), ...tabs()].findIndex(v => v[0] === S.view), { list: S.sel, chat: S.chatSel, uat: S.uatSel, act: S.actSel }[S.view]);
  renderLog();
}
export function liveSla() {
  document.querySelectorAll('.sla-live').forEach(el => { const r = byId(el.dataset.id); if (r) el.outerHTML = slaHTML(r); });
  const c = $('#clock'); if (c) c.textContent = H.clockText(S.now);
}
export const clockText = (label, d) => `${label}: ${DAYS[d.getDay()]} ${fd(d)}, ${ft(d)}`;

// ---------- действия ----------
// Результат действия: { err, field } или { toast }. В демо он приходит сразу, в рабочей версии через сервер.
export function run(name, id, p, after) {
  return then(H.act(name, id, p), res => {
    if (!res || res.err) { if (res && res.err) toast(res.err, 'err'); render(); return null; }
    if (after) after(res);
    if (res.toast) toast(res.toast);
    render(); return res;
  });
}
export const A = {
  go: v => { S.view = v; S.made = v === 'new' ? S.made : null; render(); window.scrollTo({ top: 0 }); },
  focus: v => { const el = $('#f-' + v); if (el) el.focus(); },
  sample: () => { Object.assign(S.draft, { contact: 'Арсений', email: 'arseniy@kaspiy-log.kz', phone: '+7 701 555 20 14', title: 'Мобильный кабинет водителя', type: 'Новое решение', reqs: 'Список рейсов водителя на неделю\nОтметка прибытия и отгрузки с фото\nОбмен данными с 1С каждые 15 минут\nУведомление диспетчеру о задержке рейса', due: fd(S.cal.addWork(S.now, 20)), agree: true }); S.touched = {}; FIELDS.forEach(f => { S.touched[f] = true; }); render(); },
  open: v => { S.sel = v; S.view = 'list'; S.made = null; render(); },
  sel: v => { S.sel = v; render(); },
  goUat: v => { S.uatSel = v; S.view = 'uat'; render(); },
  goAct: v => { S.actSel = v; S.view = 'act'; render(); },
  accept: v => { const m = S.mod[v] || {}; return run('accept', v, { pm: pmOf(m), cm: m.cm }, () => { delete S.mod[v]; }); },
  ret: v => {
    const m = S.mod[v] || (S.mod[v] = {});
    if ((m.cm || '').trim().length < 10) { m.bad = true; render(); flash('#wc-' + v); return null; }
    m.bad = false; return run('ret', v, { cm: m.cm }, () => { delete S.mod[v]; });
  },
  resend: v => {
    const add = ($('#f-add') || {}).value || '';
    if (!lines(add).length) { const w = $('#w-add'); w.classList.add('bad'); w.querySelector('.msg').textContent = 'Добавьте хотя бы одно требование'; return null; }
    return run('resend', v, { add }, () => { S.addBuf = ''; });
  },
  pm: (v, b) => { (S.mod[v] = S.mod[v] || {}).pm = b.dataset.p; render(); },
  sprint: v => run('sprint', v),
  ci: v => run('ci', v),
  mark: (v, b) => { const s = b && b.dataset ? b.dataset.s : b; return run('mark', S.uatSel, { i: +v, s }, () => { if (s === 'rem') setTimeout(() => { const i = document.querySelector(`[data-note="${v}"]`); if (i) i.focus(); }); }); },
  uatDone: () => { const id = S.uatSel; return run('uatDone', id, {}, () => { S.actSel = id; }); },
  uatBack: () => { const r = byId(S.uatSel), notes = {}; r.reqs.forEach((x, i) => { if (x.st === 'rem') notes[i] = x.note; }); return run('uatBack', r.id, { notes }); },
  sign: () => { const id = S.actSel; return run('sign', id, {}, () => { S.csatFor = id; S.csatPick = 0; S.csatNote = ''; S.csatErr = ''; }); },
  star: v => { S.csatPick = +v; S.csatNote = ($('#f-csat') || {}).value || ''; S.csatErr = ''; render(); },
  csat: () => {
    const note = (($('#f-csat') || {}).value || '').trim();
    if (S.csatPick <= 3 && note.length < 5) { S.csatErr = 'При оценке 3 и ниже напишите, что улучшить'; S.csatNote = note; render(); return null; }
    S.csatNote = note;
    return run('csat', S.csatFor, { score: S.csatPick, note });
  },
  kit: (key, on) => run('kit', S.actSel, { key, on }),
};

Object.assign(A, T.actions, C.actions);

export function init(host, state) {
  H = host; S = state;
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
    if (b.tagName === 'A') e.preventDefault();
    const f = (H.actions && H.actions[b.dataset.a]) || A[b.dataset.a];
    if (f) f(b.dataset.v, b);
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.uatsel) { S.uatSel = t.value; render(); }
    if (t.dataset.actsel) { S.actSel = t.value; render(); }
    if (t.dataset.kit) A.kit(t.dataset.kit, t.checked);
    if (t.dataset.upload && H.upload && t.files[0]) H.upload(t.dataset.upload, t.files[0]);
  });
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.id === 'f-csat') S.csatNote = t.value;
    if (t.id === 'f-add') S.addBuf = t.value;
    if (t.dataset.cm) { (S.mod[t.dataset.cm] = S.mod[t.dataset.cm] || {}).cm = t.value; }
    if (t.dataset.note !== undefined) {
      const r = byId(S.uatSel); r.reqs[+t.dataset.note].note = t.value;
      (S.noteBuf || (S.noteBuf = {}))[`${r.id}:${t.dataset.note}`] = t.value;
      const btn = document.querySelector('[data-a="uatBack"]'); const rem = r.reqs.filter(x => x.st === 'rem');
      if (btn) btn.disabled = !(rem.length && rem.every(x => x.note.trim().length >= 5));
    }
  });
}

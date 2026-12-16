// Чат менеджера и клиента по заявке: текст, фото, файлы, голосовые и согласование ТЗ.
import { S, H, $, byId, run, render, renderTop, toast, toastOff } from './ui.js';
import { esc, ft, fd, ymd, TEAM, chatOpen } from './rules.js';
import { face } from './portal.js';
import { pop } from './motion.js';

const I = {
  photo: '<rect x="3" y="6" width="18" height="13" rx="2.5"/><circle cx="12" cy="12.5" r="3.5"/><path d="M8 6l1.5-2h5L16 6"/>',
  file: '<path d="M20 11l-8 8a5 5 0 0 1-7-7l8.5-8.5a3.3 3.3 0 0 1 4.7 4.7L9.7 16.7a1.6 1.6 0 0 1-2.3-2.3L15 7"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  send: '<path d="M4 12l16-8-6 16-3-6z"/>',
};
const ic = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
const own = () => S.reqs.filter(r => S.role !== 'client' || r.client === S.client);
const mine = () => own().filter(chatOpen);
const msgs = id => (S.chat || []).filter(m => m.r === id);
const unread = id => (H.unread ? H.unread(id) : (S.unread || {})[id]) || 0;
export const unreadOf = id => (chatOpen(byId(id)) ? unread(id) : 0);
export const unreadAll = () => mine().reduce((n, r) => n + unread(r.id), 0);
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const ROLE = { client: 'клиент', manager: 'менеджер', admin: 'суперадмин' };
const brief = m => (!m ? 'Сообщений пока нет' : m.f ? { photo: 'Фото', voice: 'Голосовое сообщение', file: m.f.name }[m.f.kind] : m.txt);

// Согласование ТЗ: один и тот же блок в чате и в карточке заявки.
export function tzHTML(r) {
  const C = S.role === 'client', sent = r.stage === 1 && r.tz === 'sent';
  const st = sent ? ['warn', C ? 'ждёт вашего ответа' : 'ждём ответ клиента'] : r.stage > 1 ? ['ok', 'согласовано'] : ['warn', 'есть замечания'];
  return `<div class="tz"><div class="row" style="justify-content:space-between"><b>ТЗ и чек-лист</b><span class="chip ${st[0]}">${st[1]}</span></div><p class="sub">${esc(r.title)}, срок ${r.due.split('-').reverse().join('.')}</p>
  <ol>${r.reqs.map(x => `<li>${esc(x.t)}</li>`).join('')}</ol>
  ${C && sent ? (S.tzNote === r.id ? `<textarea id="f-tz" placeholder="Что поправить в ТЗ" aria-label="Что поправить в ТЗ" maxlength="500">${esc(S.tzBuf || '')}</textarea><div class="row"><button class="btn pri" data-a="tzBack" data-v="${r.id}">Отправить замечания</button><button class="btn" data-a="tzAsk" data-v="">Отмена</button></div>` : `<div class="row"><button class="btn okb" data-a="tzOk" data-v="${r.id}">Согласовать</button><button class="btn" data-a="tzAsk" data-v="${r.id}">Есть замечания</button></div>`) : ''}</div>`;
}

// ---------- сообщения ----------
const bars = id => Array.from({ length: 26 }, (_, i) => `<i style="height:${25 + ((id * 37 + i * i * 13 + i * 29) % 70)}%"></i>`).join('');
function bubble(m, lastTz, r) {
  if (m.kind === 'sys') return `<p class="sys">${esc(m.txt)}, ${ft(m.t)}</p>`;
  const me = m.role === S.role, f = m.f;
  const body = m.kind === 'tz' ? (lastTz ? tzHTML(r) : '<div class="tz"><b>ТЗ и чек-лист</b> <span class="chip">прошлая версия</span></div>')
    : f && f.kind === 'photo' ? `<button class="ph" data-a="zoom" data-v="${esc(H.fileUrl(f))}" aria-label="Открыть фото"><img src="${esc(H.fileUrl(f))}" alt="Фото от ${esc(m.name)}"></button>`
    : f && f.kind === 'voice' ? `<div class="vo"><button data-a="play" data-v="${m.id}" aria-label="Слушать">▶</button><span class="wv">${bars(m.id)}</span><time>${mmss(f.dur || 0)}</time></div>`
    : f ? `<a class="fl" href="${esc(H.fileUrl(f))}" download="${esc(f.name)}">${ic('file')}<span>${esc(f.name)}</span></a>`
    : `<p>${esc(m.txt)}</p>`;
  return `<div class="ms ${me ? 'me' : ''}">${me ? '' : face(m.name)}<div class="bb">${me ? '' : `<small>${esc(m.name)}, ${ROLE[m.role]}</small>`}${body}<time>${ft(m.t)}</time></div></div>`;
}
function paint(force) {
  const box = $('#msgs'), id = S.chatSel, r = byId(id); if (!box || !r) return;
  const L = msgs(id), tz = L.filter(m => m.kind === 'tz').pop(), low = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
  const live = !force && box.dataset.r === id;
  if (force || box.dataset.r !== id) { box.innerHTML = ''; box.dataset.r = id; }
  if (!L.length) box.innerHTML = '<p class="sys" data-k="0">Напишите первым</p>';
  else { const e = box.querySelector('[data-k="0"]'); if (e) e.remove(); }
  let day = '', added = false;
  L.forEach(m => {
    const d = ymd(m.t), key = `${m.id}${m === tz ? `-${r.stage}${r.tz}${S.tzNote === id}` : m.kind === 'tz' ? '-old' : ''}`;
    const old = box.querySelector(`[data-m="${m.id}"]`);
    if (!old) {
      const w = document.createElement('div'); w.dataset.m = m.id; w.dataset.k = key;
      w.innerHTML = (d !== day ? `<p class="sys">${fd(m.t)}</p>` : '') + bubble(m, m === tz, r); box.append(w); added = true; if (live) pop(w.querySelector('.ms') || w, m.role === S.role);
    } else if (old.dataset.k !== key) { old.dataset.k = key; old.innerHTML = (d !== day ? `<p class="sys">${fd(m.t)}</p>` : '') + bubble(m, m === tz, r); }
    day = d;
  });
  if (added && (low || force)) { box.scrollTop = box.scrollHeight; box.querySelectorAll('img').forEach(i => { i.onload = () => { box.scrollTop = box.scrollHeight; }; }); }
  if (unread(id) && !document.hidden) Promise.resolve(H.chatRead(id)).then(() => { renderTop(); dialogs(); });
}
function dialogs() {
  const box = $('#dlg'); if (!box) return;
  const html = mine().map(r => [r, msgs(r.id).pop()]).sort((a, b) => (b[1] ? b[1].id : 0) - (a[1] ? a[1].id : 0) || b[0].id.localeCompare(a[0].id)).map(([r, m]) => `<button data-a="chatSel" data-v="${r.id}" aria-current="${r.id === S.chatSel}"><span><b>${esc(r.title)}</b><small>${esc(brief(m))}</small></span>${unread(r.id) ? `<em>${unread(r.id)}</em>` : ''}</button>`).join('');
  if (box.drawn !== html) box.innerHTML = box.drawn = html;
}
// Сервер прислал новое: дописываем сообщения, не трогая поле ввода и запись голоса.
export function refresh() { if (!$('#msgs') || !byId(S.chatSel)) { render(); return; } dialogs(); paint(); }

export function vChat() {
  const L = mine();
  if (!L.length && own().length) return `<div class="panel empty"><h2 style="color:var(--ink)">Чат откроется, когда менеджер примет заявку</h2><p style="margin:10px auto 18px;max-width:34em">${S.role === 'client' ? 'Сейчас она на модерации. Если что-то непонятно, менеджер вернёт её с комментарием.' : 'Заявка ещё на модерации. Если что-то непонятно, её можно вернуть клиенту на уточнение.'}</p><button class="btn pri" data-a="go" data-v="${S.role === 'client' ? 'list' : 'mod'}">${S.role === 'client' ? 'Открыть мои заявки' : 'Перейти к модерации'}</button></div>`;
  if (!L.length) return '<div class="panel empty"><h2 style="color:var(--ink)">Чат появится вместе с первой заявкой</h2></div>';
  if (!L.find(r => r.id === S.chatSel)) { const last = (S.chat || []).filter(m => L.some(r => r.id === m.r)).pop(); S.chatSel = last ? last.r : L[L.length - 1].id; }
  const r = byId(S.chatSel), who = S.role === 'client' ? TEAM.manager : TEAM.client;
  return `<div class="chat"><div class="dlg" id="dlg"></div><div class="panel conv">
    <div class="ch">${face(who)}<span><b>${who}${S.role === 'admin' ? ` и ${TEAM.manager}` : ''}</b><small>${r.id}, ${esc(r.title)}</small></span><button class="btn" data-a="open" data-v="${r.id}">Заявка</button></div>
    <div class="msgs" id="msgs" role="log" aria-label="Сообщения"></div>
    <form class="say" id="say"><label class="ib" title="Фото">${ic('photo')}<input type="file" class="vh" id="c-photo" accept="image/*" aria-label="Отправить фото"></label><label class="ib" title="Файл">${ic('file')}<input type="file" class="vh" id="c-file" aria-label="Отправить файл"${H.accept ? ` accept="${H.accept}"` : ''}></label>
      <textarea id="c-txt" rows="1" placeholder="Сообщение" aria-label="Сообщение" maxlength="2000">${esc((S.chatBuf || {})[r.id] || '')}</textarea>
      <button type="button" class="ib" data-a="rec" title="Голосовое" aria-label="Записать голосовое">${ic('mic')}</button><button class="ib go" title="Отправить" aria-label="Отправить">${ic('send')}</button></form>
    <div class="say rec" id="recbar" hidden><span class="dot"></span><b id="rectime">0:00</b><span class="sub">Идёт запись</span><button class="btn" data-a="recNo">Отмена</button><button class="btn pri" data-a="recOk">Отправить</button></div>
  </div></div>`;
}
export function afterChat() {
  dialogs(); paint(true);
  const f = $('#say'), t = $('#c-txt'); if (!f) return;
  const grow = () => { t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight + 2, 140) + 'px'; }; grow();
  f.addEventListener('submit', e => { e.preventDefault(); sendText(); });
  t.addEventListener('input', () => { (S.chatBuf || (S.chatBuf = {}))[S.chatSel] = t.value; grow(); });
  t.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); sendText(); } });
  t.addEventListener('paste', e => { const p = [...(e.clipboardData || {}).files || []].find(x => x.type.startsWith('image/')); if (p) { e.preventDefault(); sendPhoto(p); } });
  $('#c-photo').addEventListener('change', e => { const p = e.target.files[0]; e.target.value = ''; if (p) sendPhoto(p); });
  $('#c-file').addEventListener('change', e => { const p = e.target.files[0]; e.target.value = ''; if (p) deliver(p, { kind: 'file', name: p.name }); });
}

// ---------- отправка ----------
const done = res => { if (res && res.err) { toast(res.err, 'err'); return false; } refresh(); const b = $('#msgs'); if (b) b.scrollTop = b.scrollHeight; return true; };
async function sendText() {
  const t = $('#c-txt'), txt = t.value.trim(), id = S.chatSel; if (!txt) return;
  t.value = ''; t.style.height = 'auto'; if (S.chatBuf) delete S.chatBuf[id];
  if (!done(await H.chatSend(id, txt)) && !t.value) { t.value = txt; (S.chatBuf || (S.chatBuf = {}))[id] = txt; }
}
async function deliver(blob, o) {
  const bad = o.kind === 'file' && H.checkFile ? H.checkFile(blob) : ''; if (bad) { toast(bad, 'err'); return; }
  const r = o.r || S.chatSel;
  done(await H.chatFile(r, o.kind === 'voice' && H.mode === 'app' ? await wav(blob) : blob, o));
}
// Фото уменьшаем в браузере: быстрее уходит, и в файле не остаётся координат съёмки.
async function sendPhoto(file) {
  const r = S.chatSel;
  try {
    const bmp = await createImageBitmap(file), k = Math.min(1, (H.photoMax || 1600) / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.82)); if (!blob) throw new Error();
    await deliver(blob, { kind: 'photo', name: 'фото.jpg', r });
  } catch { toast('Не получилось открыть фото. Подойдут JPG, PNG или WEBP', 'err'); }
}

// ---------- голосовые ----------
// Chrome пишет голос в WebM, его открывает не каждый iPhone. WAV понимают все. Если перевести не вышло, уходит исходная запись.
async function wav(blob) {
  if (blob.type === 'audio/mp4') return blob;
  try {
    const rate = 16000, a = await new OfflineAudioContext(1, 1, rate).decodeAudioData(await blob.arrayBuffer()), n = a.length;
    const ch = Array.from({ length: a.numberOfChannels }, (_, i) => a.getChannelData(i)), v = new DataView(new ArrayBuffer(44 + n * 2));
    const str = (at, t) => [...t].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
    str(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); str(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) { const x = ch.reduce((sum, c) => sum + c[i], 0) / ch.length; v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x)) * 32767, true); }
    return n ? new Blob([v], { type: 'audio/wav' }) : blob;
  } catch { return blob; }
}
const MIC = { NotFoundError: 'Микрофон не найден', NotReadableError: 'Микрофон занят другой программой' };
let rec = null;
const bar = on => { const a = $('#say'), b = $('#recbar'); if (a) a.hidden = on; if (b) b.hidden = !on; };
async function startRec() {
  if (rec) return;
  if (!navigator.mediaDevices || !window.MediaRecorder) { toast('Здесь микрофон недоступен. Откройте сайт в Chrome или Safari, а не внутри Telegram', 'err'); return; }
  const me = rec = { r: S.chatSel, parts: [] };
  try { me.stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { rec = null; toast(MIC[e && e.name] || 'Разрешите сайту доступ к микрофону в настройках браузера', 'err'); return; }
  const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'].find(t => MediaRecorder.isTypeSupported(t));
  try { me.mr = new MediaRecorder(me.stream, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 32000 }); } catch { me.stream.getTracks().forEach(t => t.stop()); rec = null; toast('Этот браузер не умеет записывать голос', 'err'); return; }
  me.mr.ondataavailable = e => { if (e.data.size) me.parts.push(e.data); };
  me.mr.onstop = () => {
    clearInterval(me.timer); me.stream.getTracks().forEach(t => t.stop()); rec = null; bar(false);
    if (!me.ok) return;
    const blob = new Blob(me.parts, { type: (me.mr.mimeType || 'audio/webm').split(';')[0] });
    if (blob.size) deliver(blob, { kind: 'voice', name: 'голосовое', dur: Math.max(1, Math.round(me.len)), r: me.r }); else toast('Запись пустая, попробуйте ещё раз', 'err');
  };
  me.t0 = Date.now(); me.len = 0; me.mr.start(500); bar(true); $('#rectime').textContent = '0:00';
  me.timer = setInterval(() => {
    me.len = (Date.now() - me.t0) / 1000; const t = $('#rectime');
    if (!t) { stopRec(false); return; } // ушли из чата: запись не отправляем
    bar(true); t.textContent = mmss(me.len); if (me.len >= 120) stopRec(true);
  }, 250);
}
function stopRec(ok) { if (rec && rec.mr && rec.mr.state !== 'inactive') { rec.ok = ok; rec.len = (Date.now() - rec.t0) / 1000; rec.mr.stop(); } }

let au = null, auId = null;
function play(id) {
  const m = S.chat.find(x => String(x.id) === id); if (!m) return;
  const btn = () => document.querySelector(`[data-a="play"][data-v="${id}"]`);
  if (au && auId === id && !au.paused) { au.pause(); return; }
  if (!au || auId !== id) { if (au) au.pause(); au = new Audio(H.fileUrl(m.f)); auId = id; }
  const a = au, len = m.f.dur || 1, show = on => { const b = btn(); if (!b) return; b.textContent = on ? '❚❚' : '▶'; const k = a.ended ? 0 : a.currentTime / len * 26; b.nextElementSibling.querySelectorAll('i').forEach((x, i) => x.classList.toggle('on', i < k)); };
  a.ontimeupdate = () => show(!a.paused); a.onpause = a.onended = () => show(false); a.onplay = () => show(true);
  a.play().catch(e => { if (e.name !== 'AbortError') toast('Не получилось воспроизвести запись', 'err'); });
}
function zoom(url) {
  const d = document.createElement('dialog'); d.className = 'zoom'; d.innerHTML = '<img alt="Фото"><button class="btn" autofocus>Закрыть</button>';
  d.querySelector('img').src = url; d.addEventListener('click', () => d.close()); d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal();
}

export const actions = {
  goChat: v => { toastOff(); S.chatSel = v; S.view = 'chat'; render(); window.scrollTo({ top: 0 }); },
  chatSel: v => { S.chatSel = v; S.tzNote = null; render(); },
  tzSend: v => run('tzSend', v, {}, () => { S.chatSel = v; S.view = 'chat'; }),
  tzOk: v => run('tzOk', v),
  tzAsk: v => { S.tzNote = v || null; render(); const t = $('#f-tz'); if (t) t.focus(); },
  tzBack: v => run('tzBack', v, { note: S.tzBuf || '' }, () => { S.tzNote = null; S.tzBuf = ''; }),
  rec: startRec, recOk: () => stopRec(true), recNo: () => stopRec(false), play, zoom,
};
document.addEventListener('input', e => { if (e.target.id === 'f-tz') S.tzBuf = e.target.value; });

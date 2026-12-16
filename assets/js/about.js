// Главная: блок команды, руководитель и ссылка на презентацию берутся из config/site.json.
import { esc } from './rules.js';

fetch('site.json', { cache: 'no-cache' }).then(r => (r.ok ? r.json() : {})).then(c => {
  const team = (c.team || []).filter(x => x && x.name);
  if (team.length || c.supervisor) {
    document.getElementById('teamSec').hidden = false;
    document.getElementById('team').innerHTML = team.map(x => `<div><b>${esc(x.name)}</b><span>${esc(x.role || '')}</span></div>`).join('');
    if (c.supervisor) { const s = document.getElementById('supervisor'); s.hidden = false; s.textContent = 'Руководитель: ' + c.supervisor; }
  }
  if (/^https:\/\//.test(c.presentationUrl || '')) { const p = document.getElementById('pres'); p.href = c.presentationUrl; p.hidden = false; }
}).catch(() => {});

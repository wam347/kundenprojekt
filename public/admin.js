'use strict';
// Lehrerbereich: Konten, Klassen, Auswertung
const $ = (s, el = document) => el.querySelector(s);
const app = $('#app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const de = n => String(n).replace('.', ',');
const eu = n => Math.round(n).toLocaleString('de-DE') + ' €';
let me = null;
let st = { view: 'classes', classId: null, tab: 'matrix', teamId: null };

async function api(p, body) {
  const r = await fetch('/api/t' + p, body !== undefined ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {});
  const j = await r.json().catch(() => ({}));
  if (r.status === 401) { me = null; renderLogin(); throw new Error(j.error || 'Bitte anmelden'); }
  if (!r.ok) throw new Error(j.error || 'Fehler');
  return j;
}
const err = (el, e) => { el.innerHTML = `<div class="err">${esc(e.message)}</div>`; };
async function act(fn) { try { await fn(); } catch (e) { if (e.message !== 'Bitte anmelden') alert(e.message); } }
const pctClass = p => p === null || p === undefined ? 'ce' : p < 40 ? 'c0' : p < 60 ? 'c1' : p < 85 ? 'c2' : 'c3';
const barColor = p => p < 40 ? 'var(--red)' : p < 60 ? 'var(--orange)' : p < 85 ? 'var(--green)' : '#1f8a4c';

async function boot() {
  try { me = await api('/me'); go(st.view); } catch (e) { /* Login wird angezeigt */ }
}
function go(view, extra = {}) { Object.assign(st, { view }, extra); render(); window.scrollTo(0, 0); }
function render() { ({ classes: renderClasses, teachers: renderTeachers, class: renderClass, team: renderTeam }[st.view] || renderClasses)(); }

function renderLogin() {
  app.innerHTML = `<h1>🍕 Lehrkräfte</h1><div class="box" style="max-width:420px">
    <form id="f"><label>Benutzername</label><input name="login" autocomplete="username" autocapitalize="off"><label>Passwort</label><input name="password" type="password" autocomplete="current-password"><div id="m"></div><button class="btn">Anmelden</button></form>
    <p class="mute">Erste Anmeldung: Benutzername <b>admin</b>, Passwort aus der Umgebungsvariable ADMIN_PASSWORD des Stacks.</p></div><p><a href="/">Zum Spiel</a></p>`;
  $('#f').onsubmit = async ev => { ev.preventDefault(); try { await api('/login', Object.fromEntries(new FormData(ev.target))); await boot(); } catch (e) { err($('#m'), e); } };
}

function header() {
  return `<div class="hdr"><div class="grow"><h1 style="margin:0">🍕 Projekt Mario · Lehrkräfte</h1><div class="mute">Angemeldet: ${esc(me.name)}${me.admin ? ' (Administrator)' : ''}</div></div>
    <button class="btn small ${st.view === 'teachers' ? 'ghost' : 'alt'}" id="nvC">Klassen</button><button class="btn small ${st.view === 'teachers' ? 'alt' : 'ghost'}" id="nvT">Lehrkräfte</button>
    <button class="btn small ghost" id="pw">Passwort ändern</button><button class="btn small ghost" id="lo">Abmelden</button></div>
    ${me.defaultPw ? '<div class="warn">Achtung: Das Administrator-Konto nutzt noch das Standardpasswort. Bitte gleich ändern oder ADMIN_PASSWORD im Stack setzen!</div>' : ''}`;
}
function bindHeader() {
  $('#nvC').onclick = () => go('classes'); $('#nvT').onclick = () => go('teachers');
  $('#lo').onclick = async () => { await api('/logout', {}).catch(() => {}); me = null; renderLogin(); };
  $('#pw').onclick = () => modal(`<h2>Passwort ändern</h2><label>Altes Passwort</label><input type="password" id="o1"><label>Neues Passwort (ab 6 Zeichen)</label><input type="password" id="o2"><label>Wiederholen</label><input type="password" id="o3"><div id="mm"></div><button class="btn" id="ok">Speichern</button> <button class="btn ghost" id="cx">Abbrechen</button>`, async () => {
    if ($('#o2').value !== $('#o3').value) return err($('#mm'), new Error('Die neuen Passwörter stimmen nicht überein.'));
    try { await api('/password', { old: $('#o1').value, new: $('#o2').value }); closeModal(); me = await api('/me'); render(); alert('Passwort geändert.'); } catch (e) { err($('#mm'), e); }
  });
}
function modal(html, onOk) {
  $('#modal').innerHTML = `<div class="modal"><div class="box" style="max-width:520px">${html}</div></div>`;
  if ($('#cx')) $('#cx').onclick = closeModal;
  if ($('#ok')) $('#ok').onclick = onOk;
}
const closeModal = () => { $('#modal').innerHTML = ''; };
// Auswahl der zugeordneten Lehrkräfte (anlegende Lehrkraft ist immer dabei)
const teacherPicker = (all, ownerId, selected) => `<div class="tpick">${all.map(t => t.id === ownerId
  ? `<label class="check"><input type="checkbox" checked disabled><span>${esc(t.name)} <span class="mute">(angelegt)</span></span></label>`
  : `<label class="check"><input type="checkbox" data-tid="${t.id}" ${selected.includes(t.id) ? 'checked' : ''}><span>${esc(t.name)}${t.id === me.id ? ' <span class="mute">(du)</span>' : ''}</span></label>`).join('')}</div>`;
const pickedTids = root => [...root.querySelectorAll('[data-tid]:checked')].map(x => x.dataset.tid);
const teacherLine = c => `Lehrkräfte: <b>${esc([c.owner, ...c.teachers].join(', '))}</b>`;

// ---------- Klassen ----------
async function renderClasses() {
  const [list, all] = await Promise.all([api('/classes'), api('/teachers')]);
  const now = new Date(); const y = now.getMonth() >= 7 ? now.getFullYear() : now.getFullYear() - 1;
  app.innerHTML = header() + `
    <div class="box"><h2>Neue Klasse anlegen</h2><div class="row"><div class="grow"><label>Bezeichnung</label><input id="cn" placeholder="z. B. FISI11a"></div><div class="grow"><label>Schuljahr</label><input id="cy" value="${y}/${y + 1}"></div></div>
    ${all.length > 1 ? `<label>Weitere Lehrkräfte dieser Klasse</label><div id="newT">${teacherPicker(all, me.id, [])}</div>` : ''}
    <div id="m"></div><button class="btn" id="ad">Anlegen</button><p class="mute">Alle zugeordneten Lehrkräfte sind gleichberechtigt: Auswertung, Freigabe, Schüler und Firmen. Gibt es die Klasse im Schuljahr schon, lass dich von einer der Lehrkräfte dazunehmen.</p></div>
    <div class="box" id="kat"><span class="mute">Katalog wird geprüft …</span></div>
    <h2>Meine Klassen</h2>
    ${list.length ? list.map(c => `<div class="box"><div class="row"><div class="grow"><h2>${esc(c.name)} <span class="mute">${esc(c.year)}</span></h2>
      <div>Klassencode: <b style="font-size:20px;color:var(--yellow)">${esc(c.code)}</b></div>
      <div class="mute">${c.users} Schüler · ${c.teams} Firmen · Freigabe: ${c.release.eps.length ? 'Ep. ' + c.episodes.filter(e => c.release.eps.includes(e.id)).map(e => e.nr).join(', ') + (c.release.seq ? ' (nacheinander)' : ' (beliebig)') : 'keine'} </div><div>${teacherLine(c)}</div></div>
      <button class="btn small ghost" data-ct="${c.id}">👥 Lehrkräfte</button><button class="btn alt" data-c="${c.id}">Auswertung öffnen</button></div></div>`).join('') : '<p class="mute">Noch keine Klassen.</p>'}`;
  bindHeader();
  $('#ad').onclick = async () => { try { await api('/classes', { name: $('#cn').value, year: $('#cy').value, teacherIds: $('#newT') ? pickedTids($('#newT')) : [] }); render(); } catch (e) { err($('#m'), e); } };
  app.querySelectorAll('[data-ct]').forEach(b => b.onclick = () => {
    const c = list.find(x => x.id === b.dataset.ct);
    modal(`<h2>Lehrkräfte – ${esc(c.name)}</h2><p class="mute">Alle angehakten Lehrkräfte sehen die Klasse und können sie gleichberechtigt betreuen.</p>${teacherPicker(all, c.ownerId, c.teacherIds)}<div id="mm"></div><button class="btn" id="ok">Speichern</button> <button class="btn ghost" id="cx">Abbrechen</button>`,
      async () => { try { await api(`/class/${c.id}/teachers`, { teacherIds: pickedTids($('#modal')) }); closeModal(); render(); } catch (e) { err($('#mm'), e); } });
  });
  app.querySelectorAll('[data-c]').forEach(b => b.onclick = () => go('class', { classId: b.dataset.c, tab: 'matrix' }));
  const showKat = k => { $('#kat').innerHTML = `<div class="row"><div class="grow"><b>Gerätekatalog und Preise</b> <span class="mute">(gepflegt in Mainboard 3D → Lehrer-Ansicht → Konfigurator → Katalog)</span><br>
    Quelle: <b>${esc(k.source)}</b> · Stand ${esc(k.version || '?')}${k.at ? ' · geladen ' + new Date(k.at).toLocaleString('de-DE') : ''}${k.error ? `<br><span style="color:var(--orange)">Letzter Abruf fehlgeschlagen: ${esc(k.error)} – es gilt die zuletzt geladene Kopie.</span>` : ''}<br><span class="mute">${esc(k.url)}</span></div>
    <button class="btn small alt" id="katR">Jetzt neu laden</button></div><p class="mute">Neue Preise gelten für Aufgaben, die eine Firma noch nicht geöffnet hat. Bereits geöffnete Rechenaufgaben behalten ihre Zahlen.</p>`;
    $('#katR').onclick = () => act(async () => showKat(await api('/katalog/refresh', {}))); };
  api('/katalog').then(showKat).catch(() => {});
}

// ---------- Lehrkräfte ----------
async function renderTeachers() {
  const list = await api('/teachers');
  app.innerHTML = header() + (me.admin ? `
    <div class="box"><h2>Neue Lehrkraft</h2><div class="row"><div class="grow"><label>Name (wie er angezeigt wird)</label><input id="tn" placeholder="z. B. Hr. Müller"></div><div class="grow"><label>Benutzername</label><input id="tl" autocapitalize="off"></div><div class="grow"><label>Startpasswort (ab 6 Zeichen)</label><input id="tp"></div></div>
    <label class="check"><input type="checkbox" id="ta"><span>Administrator (darf Lehrkräfte verwalten und sieht alle Klassen)</span></label><div id="m"></div><button class="btn" id="ad">Anlegen</button></div>` : '<p class="mute">Neue Lehrkräfte legt ein Administrator an.</p>') + `
    <div class="box"><h2>Lehrkräfte</h2><table class="rank"><tr><th>Name</th>${me.admin ? '<th>Benutzername</th>' : ''}<th>Rolle</th><th>Klassen</th>${me.admin ? '<th></th>' : ''}</tr>
    ${list.map(t => `<tr><td>${esc(t.name)}</td>${me.admin ? `<td>${esc(t.login)}</td>` : ''}<td>${t.admin ? 'Administrator' : 'Lehrkraft'}</td><td>${t.classNames && t.classNames.length ? esc(t.classNames.join(', ')) : `<span class="mute">${t.classes || '–'}</span>`}</td>
      ${me.admin ? `<td>${t.id === me.id ? '<span class="mute">das bist du</span>' : `<button class="btn small ghost" data-pw="${t.id}">Passwort</button><button class="btn small ghost" data-ad="${t.id}">${t.admin ? 'Admin entziehen' : 'zum Admin'}</button><button class="btn small red" data-del="${t.id}">Löschen</button>`}</td>` : ''}</tr>`).join('')}</table></div>`;
  bindHeader();
  if (!me.admin) return;
  $('#ad').onclick = async () => { try { await api('/teachers', { name: $('#tn').value, login: $('#tl').value, password: $('#tp').value, admin: $('#ta').checked }); render(); } catch (e) { err($('#m'), e); } };
  app.querySelectorAll('[data-pw]').forEach(b => b.onclick = () => act(async () => { const pw = prompt('Neues Passwort (ab 6 Zeichen):'); if (pw) { await api(`/teachers/${b.dataset.pw}/password`, { password: pw }); alert('Passwort gesetzt.'); } }));
  app.querySelectorAll('[data-ad]').forEach(b => b.onclick = () => act(async () => { await api(`/teachers/${b.dataset.ad}/admin`, {}); render(); }));
  app.querySelectorAll('[data-del]').forEach(b => b.onclick = () => act(async () => { if (confirm('Lehrkraft löschen? Ihre Klassen gehen an dich über.')) { await api(`/teachers/${b.dataset.del}/delete`, {}); render(); } }));
}

// ---------- Klasse: Auswertung ----------
async function renderClass() {
  const d = await api('/class/' + st.classId);
  const c = d.class; const canManage = true, canDelete = me.admin || c.ownerId === me.id;
  const tabs = [['matrix', 'Punkte-Übersicht'], ['stats', 'Aufgaben-Analyse'], ['teams', 'Firmen'], ['students', 'Schüler'], ['ranking', 'Rangliste'], ['settings', 'Einstellungen']];
  let body = '';
  if (st.tab === 'matrix') {
    body = `<p class="mute">Prozent der erreichten Punkte je Aufgabe. Klick auf eine Firma zeigt alle Antworten im Detail.</p>
      <div class="legend"><span class="c0">&lt; 40 %</span><span class="c1">40–59 %</span><span class="c2">60–84 %</span><span class="c3">≥ 85 %</span><span class="cw">⏳ Gutachten fehlen</span><span>· nicht bearbeitet</span></div>
      <div class="matrix"><table><tr><th rowspan="2" style="text-align:left">Firma</th>${d.episodes.map(e => `<th class="ep-h" colspan="${e.tasks.length + 1}">Ep. ${e.nr} · ${esc(e.title)}</th>`).join('')}<th rowspan="2">★</th><th rowspan="2">Zufr.</th><th rowspan="2">Kasse</th><th rowspan="2">Verzug</th><th rowspan="2">♾️ Training</th></tr>
      <tr>${d.episodes.map(e => e.tasks.map((t, i) => `<th class="t" title="${esc(t.title)}"><div>${i + 1}. ${esc(t.title)}</div></th>`).join('') + '<th class="t"><div><b>Summe</b></div></th>').join('')}</tr>
      ${d.matrix.map(tm => `<tr><td class="name" data-t="${tm.id}"><span class="sw" style="background:${tm.color}"></span>${esc(tm.name)}<div class="mute">${esc(tm.members.join(', '))}</div></td>
        ${tm.episodes.map(e => e.cells.map(v => v === null ? '<td class="ce">·</td>' : v === 'wait' ? '<td class="cw">⏳</td>' : `<td class="${pctClass(v)}">${v}</td>`).join('') + `<td><b>${de(e.score.points)}/${e.score.max}</b>${e.done ? ' ✓' : ''}</td>`).join('')}
        <td>${de(tm.values.sterne)}</td><td>${tm.values.zufriedenheit}</td><td>${eu(tm.values.kasse)}</td><td>${tm.values.tage}</td><td>${tm.training.count ? `${de(tm.training.points)} P. / ${tm.training.count} Aufträge` : '·'}</td></tr>`).join('')}
      <tr><td class="name"><b>Ø Klasse</b></td>${d.episodes.map(e => e.tasks.map(t => `<td class="${pctClass(t.avg)}"><b>${t.avg ?? '·'}</b></td>`).join('') + '<td></td>').join('')}<td colspan="5"></td></tr>
      </table></div>`;
  }
  if (st.tab === 'stats') {
    body = `<p class="mute">Durchschnitt aller Firmen je Aufgabe – so siehst du, welche Themen im Unterricht noch einmal aufgegriffen werden sollten. n = Anzahl bewerteter Abgaben.</p>` +
      d.episodes.map(e => `<div class="box"><h2>Ep. ${e.nr}: ${esc(e.title)} <span class="mute">Kap. ${esc(e.kapitel)}</span></h2>
        ${[...e.tasks].sort((a, b) => (a.avg ?? 101) - (b.avg ?? 101)).map(t => `<div class="statrow"><div>${esc(t.title)} <span class="mute">(${t.points} P.)</span></div><div class="statbar">${t.avg !== null ? `<i style="width:${t.avg}%;background:${barColor(t.avg)}"></i>` : ''}</div><div><b>${t.avg !== null ? t.avg + ' %' : '–'}</b></div><div class="mute">n=${t.n}</div></div>`).join('')}
        <p class="mute">Sortiert von der schwächsten zur stärksten Aufgabe.</p></div>`).join('');
  }
  if (st.tab === 'teams') {
    body = `<div class="box"><table class="rank"><tr><th>Firma</th><th>Teamcode</th><th>Mitglieder</th>${d.episodes.map(e => `<th class="n">Ep. ${e.nr}</th>`).join('')}<th></th></tr>
      ${d.matrix.map(tm => `<tr><td><span class="sw" style="background:${tm.color}"></span>${esc(tm.name)}</td><td>${esc(tm.code)}</td><td>${esc(tm.members.join(', ')) || '<span class="mute">leer</span>'}</td>${tm.episodes.map(e => `<td class="n">${de(e.score.points)}/${e.score.max}${e.done ? ' ✓' : ''}${e.score.pending ? ' ⏳' : ''}</td>`).join('')}
      <td><button class="btn small alt" data-t="${tm.id}">Details</button><button class="btn small red" data-tdel="${tm.id}">Löschen</button></td></tr>`).join('')}</table></div>`;
  }
  if (st.tab === 'students') {
    body = `<div class="box"><p class="mute">Abgaben = Aufgaben, die die Person für ihre Firma abgeschickt hat. Gutachten = bewertete Texte anderer Firmen. Endlos = beantwortete Zusatzaufträge im Endlosmodus. Das zeigt, wer im Team aktiv ist.</p>
      <table class="rank"><tr><th>Name</th><th>Benutzername</th><th>Firma</th><th class="n">Abgaben</th><th class="n">Gutachten</th><th class="n">Endlos</th><th></th></tr>
      ${d.students.sort((a, b) => a.name.localeCompare(b.name)).map(s => `<tr><td>${esc(s.name)}</td><td>${esc(s.login)}</td><td>${esc(s.team)}</td><td class="n">${s.abgaben}</td><td class="n">${s.gutachten}</td><td class="n">${s.training}</td>
      <td><button class="btn small ghost" data-upw="${s.id}">Passwort</button><button class="btn small ghost" data-kick="${s.id}">aus Firma</button><button class="btn small red" data-udel="${s.id}">Löschen</button></td></tr>`).join('')}</table></div>`;
  }
  if (st.tab === 'ranking') {
    const r = d.ranking;
    body = `<div class="box"><h2>Gesamt</h2><table class="rank"><tr><th>#</th><th>Firma</th><th class="n">★</th><th class="n">Zufr.</th><th class="n">Kasse</th><th class="n">Filialen</th></tr>${r.total.map((x, i) => `<tr><td>${i + 1}</td><td><span class="sw" style="background:${x.color}"></span>${esc(x.team)}</td><td class="n">${de(x.sterne)}</td><td class="n">${x.zufriedenheit}</td><td class="n">${eu(x.kasse)}</td><td class="n">${x.filialen}</td></tr>`).join('')}</table></div>` +
      (r.training && r.training.length ? `<div class="box"><h2>♾️ Endlosmodus</h2><table class="rank"><tr><th>#</th><th>Firma</th><th class="n">Punkte</th><th class="n">Aufträge</th><th class="n">fehlerfrei</th></tr>${r.training.map((x, i) => `<tr><td>${i + 1}</td><td>${esc(x.team)}</td><td class="n">${de(x.points)}</td><td class="n">${x.count}</td><td class="n">${x.correct}</td></tr>`).join('')}</table></div>` : '') +
      r.episodes.map(e => `<div class="box"><h2>Ausschreibung Ep. ${e.nr}</h2>${e.done.length ? `<table class="rank">${e.done.map((x, i) => `<tr><td>${i === 0 ? '🥇' : i + 1}</td><td>${esc(x.team)}</td><td class="n">${de(x.points)}/${x.max}</td></tr>`).join('')}</table>` : '<p class="mute">Noch keine Abgaben.</p>'}</div>`).join('');
  }
  if (st.tab === 'settings') {
    const all = await api('/teachers');
    const rel = c.release;
    body = `<div class="box"><h2>Freigabe der Episoden</h2><p class="mute">Nur angehakte Episoden können die Firmen dieser Klasse öffnen. Bereits begonnene Episoden bleiben immer offen.</p>
      ${c.episodes.map(e => `<label class="check"><input type="checkbox" data-rel="${e.id}" ${rel.eps.includes(e.id) ? 'checked' : ''}><span>Episode ${e.nr}: ${esc(e.title)} <span class="mute">(Kap. ${esc(e.kapitel)})</span></span></label>`).join('')}
      <label class="check" style="margin-top:8px"><input type="checkbox" id="relSeq" ${rel.seq ? 'checked' : ''}><span><b>Reihenfolge einhalten</b> – eine Episode öffnet sich erst, wenn die vorherige abgeschlossen ist</span></label>
      <div class="row"><button class="btn" id="svRel">Speichern</button><button class="btn small ghost" id="relAllSeq">Alle frei – nacheinander</button><button class="btn small ghost" id="relAllFree">Alle frei – ohne Reihenfolge</button><button class="btn small ghost" id="relNone">Alle sperren</button></div></div>
      <div class="box"><h2>Klassencode</h2><p>Aktuell: <b style="font-size:20px;color:var(--yellow)">${esc(c.code)}</b></p><button class="btn ghost" id="nc">Neuen Code erzeugen</button><p class="mute">Der alte Code funktioniert danach nicht mehr für neue Registrierungen. Bestehende Konten bleiben.</p></div>
      <div class="box" id="tbox"><h2>Lehrkräfte der Klasse</h2><p class="mute">Alle angehakten Lehrkräfte sind gleichberechtigt: Auswertung, Freigabe, Freitexte bewerten, Schüler und Firmen verwalten. Löschen kann die Klasse nur ${esc(c.owner)} (angelegt) oder ein Administrator.</p>
      ${all.length > 1 ? teacherPicker(all, c.ownerId, c.teacherIds) + '<button class="btn" id="svT">Speichern</button>' : '<p class="mute">Es gibt noch keine weiteren Lehrkräfte. Ein Administrator legt sie unter „Lehrkräfte“ an.</p>'}</div>
      ${canManage ? `<div class="box"><h2>Klasse umbenennen</h2><div class="row"><div class="grow"><input id="rn" value="${esc(c.name)}"></div><div class="grow"><input id="ry" value="${esc(c.year)}"></div></div><button class="btn ghost" id="svR">Speichern</button></div>` : ''}
      ${canDelete ? `<div class="box"><h2>Klasse löschen</h2><p class="mute">Löscht alle Schüler, Firmen und Abgaben dieser Klasse endgültig. Vorher am besten die CSV-Dateien sichern.</p><button class="btn red" id="dl">Klasse endgültig löschen</button></div>` : ''}`;
  }
  app.innerHTML = header() + `<p><button class="btn small ghost" id="bk">◀ Klassen</button></p>
    <div class="row"><div class="grow"><h1 style="margin:0">${esc(c.name)} <span class="mute">${esc(c.year)}</span></h1><div class="mute">Klassencode <b>${esc(c.code)}</b> · ${c.users} Schüler · ${c.teams} Firmen</div></div>
    <a class="btn small" href="/urkunde?class=${c.id}" target="_blank">🏆 Urkunden drucken</a><a class="btn small green" href="/api/t/class/${c.id}/export/results">⬇ Ergebnisse (CSV)</a><a class="btn small green" href="/api/t/class/${c.id}/export/texts">⬇ Freitexte (CSV)</a></div>
    <div class="row" style="margin:10px 0">${tabs.map(([k, l]) => `<button class="btn small ${st.tab === k ? '' : 'ghost'}" data-tab="${k}">${l}</button>`).join('')}</div>${body}`;
  bindHeader();
  $('#bk').onclick = () => go('classes');
  app.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => go('class', { tab: b.dataset.tab }));
  app.querySelectorAll('[data-t]').forEach(b => b.onclick = () => go('team', { teamId: b.dataset.t }));
  const P = `/class/${c.id}`;
  app.querySelectorAll('[data-tdel]').forEach(b => b.onclick = () => act(async () => { if (confirm('Firma löschen? Alle Abgaben der Firma gehen verloren, die Mitglieder bleiben ohne Firma.')) { await api(`${P}/team/${b.dataset.tdel}/delete`, {}); render(); } }));
  app.querySelectorAll('[data-upw]').forEach(b => b.onclick = () => act(async () => { const pw = prompt('Neues Passwort für den Schüler (ab 4 Zeichen):'); if (pw) { await api(`${P}/user/${b.dataset.upw}/password`, { password: pw }); alert('Passwort gesetzt.'); } }));
  app.querySelectorAll('[data-kick]').forEach(b => b.onclick = () => act(async () => { if (confirm('Schüler aus seiner Firma entfernen?')) { await api(`${P}/user/${b.dataset.kick}/kick`, {}); render(); } }));
  app.querySelectorAll('[data-udel]').forEach(b => b.onclick = () => act(async () => { if (confirm('Schülerkonto endgültig löschen?')) { await api(`${P}/user/${b.dataset.udel}/delete`, {}); render(); } }));
  const saveRel = async (eps, seq) => act(async () => { await api(`${P}/release`, { eps, seq }); render(); alert('Freigabe gespeichert.'); });
  if ($('#svRel')) $('#svRel').onclick = () => saveRel([...app.querySelectorAll('[data-rel]:checked')].map(x => x.dataset.rel), $('#relSeq').checked);
  if ($('#relAllSeq')) $('#relAllSeq').onclick = () => saveRel(c.episodes.map(e => e.id), true);
  if ($('#relAllFree')) $('#relAllFree').onclick = () => saveRel(c.episodes.map(e => e.id), false);
  if ($('#relNone')) $('#relNone').onclick = () => saveRel([], true);
  if ($('#nc')) $('#nc').onclick = () => act(async () => { if (confirm('Neuen Klassencode erzeugen?')) { await api(`${P}/newcode`, {}); render(); } });
  if ($('#svT')) $('#svT').onclick = () => act(async () => { await api(`${P}/teachers`, { teacherIds: pickedTids($('#tbox')) }); render(); alert('Gespeichert.'); });
  if ($('#svR')) $('#svR').onclick = () => act(async () => { await api(`${P}/rename`, { name: $('#rn').value, year: $('#ry').value }); render(); });
  if ($('#dl')) $('#dl').onclick = () => act(async () => { if (prompt(`Zum Löschen den Klassennamen „${c.name}“ eintippen:`) === c.name) { await api(`${P}/delete`, {}); go('classes'); } });
}

// ---------- Firma im Detail ----------
async function renderTeam() {
  const d = await api(`/class/${st.classId}/team/${st.teamId}`);
  const t = d.team; const P = `/class/${st.classId}`;
  app.innerHTML = header() + `<p><button class="btn small ghost" id="bk">◀ Klasse</button></p>
    <h1><span class="sw" style="background:${t.color};width:20px;height:20px"></span>${esc(t.name)}</h1>
    <p class="mute">${esc(t.members.join(', '))} · Teamcode ${esc(t.code)} · ★ ${de(t.values.sterne)} · Zufriedenheit ${t.values.zufriedenheit} · Kasse ${eu(t.values.kasse)} · Verzug ${t.values.tage} Tage</p>
    ${d.episodes.map(ep => `<div class="box"><h2>Ep. ${ep.nr}: ${esc(ep.title)} – ${de(ep.score.points)} / ${ep.score.max} Punkte${ep.score.pending ? ` <span class="mute">(+${ep.score.pending} in Begutachtung)</span>` : ''}</h2>
      ${ep.tasks.map((x, i) => {
        const a = x.answer;
        if (!a) return `<div class="ans"><div class="head"><b>${i + 1}. ${esc(x.title)}</b><span class="mute">nicht bearbeitet</span></div></div>`;
        const pct = a.ratio === null ? null : Math.round(a.ratio * 100);
        let extra = '';
        if (a.submission) {
          const s = a.submission;
          extra = `<div class="subtext">${esc(s.text)}</div>
            ${s.reviews.map((r, k) => `<p><b>Gutachten ${k + 1}</b> (${esc(r.team)}, ${esc(r.by)}): ${r.checks.filter(Boolean).length}/${r.checks.length}${r.comment ? ' – „' + esc(r.comment) + '“' : ''}</p>`).join('') || '<p class="mute">Noch keine Gutachten.</p>'}
            <details ${typeof s.teacherRatio === 'number' ? 'open' : ''}><summary><b>Selbst bewerten</b> <span class="mute">(überschreibt die Gutachten)</span></summary>
            ${s.checklist.map((c, k) => `<label class="check"><input type="checkbox" data-s="${s.id}" data-k="${k}" ${(s.teacherChecks || [])[k] ? 'checked' : ''}><span>${esc(c)}</span></label>`).join('')}
            <button class="btn small" data-grade="${s.id}">Bewertung speichern</button>${typeof s.teacherRatio === 'number' ? `<button class="btn small ghost" data-ungrade="${s.id}">Lehrer-Bewertung entfernen</button>` : ''}</details>`;
        }
        return `<div class="ans"><div class="head"><b>${i + 1}. ${esc(x.title)}</b><span class="pill ${pctClass(pct)}">${a.points === null ? '⏳' : de(a.points) + ' / ' + x.points}</span><span class="mute">von ${esc(a.by)}, ${new Date(a.at).toLocaleString('de-DE')}</span>
          <button class="btn small ghost" data-reset="${ep.id}|${x.id}">Freigeben zum Wiederholen</button></div>
          ${a.given && a.given.length ? `<div><b>Antwort:</b><ul>${a.given.map(g => `<li>${esc(g)}</li>`).join('')}</ul></div>` : ''}
          ${a.solution && a.solution.length && x.type !== 'text' ? `<details><summary class="mute">Lösung</summary><ul>${a.solution.map(g => `<li>${esc(g)}</li>`).join('')}</ul></details>` : ''}${extra}</div>`;
      }).join('')}</div>`).join('')}`;
  bindHeader();
  $('#bk').onclick = () => go('class');
  app.querySelectorAll('[data-reset]').forEach(b => b.onclick = () => act(async () => { const [ep, task] = b.dataset.reset.split('|'); if (confirm('Abgabe löschen, damit die Firma die Aufgabe erneut bearbeiten kann?')) { await api(`${P}/team/${st.teamId}/reset`, { ep, task }); render(); } }));
  app.querySelectorAll('[data-grade]').forEach(b => b.onclick = () => act(async () => { const sid = b.dataset.grade; const checks = [...app.querySelectorAll(`[data-s="${sid}"]`)].map(x => x.checked); await api(`${P}/submission/${sid}/grade`, { checks }); render(); }));
  app.querySelectorAll('[data-ungrade]').forEach(b => b.onclick = () => act(async () => { await api(`${P}/submission/${b.dataset.ungrade}/grade`, { clear: true }); render(); }));
}

boot();

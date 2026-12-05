'use strict';
// Kundenprojekt – Marios Pizzakette (Client)
const $ = (s, el = document) => el.querySelector(s);
const app = $('#app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const euro = n => Math.round(n).toLocaleString('de-DE') + ' €';
let state = { me: null, view: 'home', ep: null, taskIdx: 0, lexikon: null };

async function api(path, body) {
  const r = await fetch('/api' + path, body !== undefined ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {});
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || 'Fehler'), { status: r.status });
  return j;
}
function showErr(el, e) { el.innerHTML = `<div class="err">${esc(e.message)}</div>`; }

// ---------- Pixel-Sprites ----------
const PAL = { '.': null, k: '#0d0f22', s: '#f2c194', r: '#e63946', w: '#ffffff', b: '#5a3825', m: '#3b2416', g: '#52b788', y: '#f4d35e', u: '#4cc9f0', p: '#9b5de5', o: '#f08a4b', d: '#6c6f93', n: '#2b2d42' };
const SPRITES = {
  Mario: ['...wwwwww...', '..wwwwwwww..', '..wwwwwwww..', '...wwwwww...', '..ssssssss..', '..skssssks..', '..ssssssss..', '..mmmmmmmm..', '...ssmmss...', '..wwrrrrww..', '.wwwwrrwwww.', '.wwwwwwwwww.'],
  'Erzähler': ['............', '....yyyy....', '...yyyyyy...', '...yy..yy...', '.......yy...', '......yy....', '.....yy.....', '.....yy.....', '............', '.....yy.....', '.....yy.....', '............'],
  'Chefin eurer Firma': ['............', '...pppppp...', '..pppppppp..', '..pssssssp..', '..pskssksp..', '..pssssssp..', '..pssrrssp..', '...ssssss...', '....ssss....', '..uuuuuuuu..', '.uuuuwwuuuu.', '.uuuuuuuuuu.'],
  'Luigi': ['............', '...nnnnnn...', '..nnnnnnnn..', '..nssssssn..', '..skssssks..', '..ssssssss..', '..ssmmmmss..', '...ssssss...', '....srrs....', '..kwkrrkwk..', '.kkwwwwwwkk.', '.kkwwwwwwkk.'],
  'Toad': ['............', '...uuuuuu...', '..uuuuuuuu..', '.uuuwwwwuuu.', '.uussssssuu.', '..skssssks..', '..ssssssss..', '..ssrrrrss..', '...ssssss...', '..oooooooo..', '.ooooyyoooo.', '.oooooooooo.'],
  'Kunde': ['............', '...bbbbbb...', '..bbbbbbbb..', '..bssssssb..', '..skssssks..', '..ssssssss..', '..ssrrrrss..', '...ssssss...', '....ssss....', '..pppppppp..', '.pppppwpppp.', '.pppppppppp.'],
  'Großhändler': ['............', '...oooooo...', '..oooooooo..', '.oooooooooo.', '..ssssssss..', '..skssssks..', '..ssssssss..', '..ssbbbbss..', '...ssssss...', '..dddddddd..', '.ddddyddddd.', '.dddddddddd.']
};
function spriteURL(who) {
  const sp = SPRITES[who] || SPRITES[/^(Frau|Herr|Dr\.)/.test(who) ? 'Kunde' : 'Erzähler'];
  const c = document.createElement('canvas'); c.width = 12; c.height = 12;
  const x = c.getContext('2d');
  sp.forEach((row, y) => [...row].forEach((ch, i) => { if (PAL[ch]) { x.fillStyle = PAL[ch]; x.fillRect(i, y, 1, 1); } }));
  return c.toDataURL();
}
const sceneHTML = lines => (lines || []).map(l => `<div class="scene"><img class="avatar" src="${spriteURL(l.who)}" alt=""><div class="bubble"><b>${esc(l.who)}</b>${esc(l.text)}</div></div>`).join('');

// ---------- Stadtkarte ----------
function drawMap(canvas, team) {
  const W = 240, H = 150; canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d'); g.imageSmoothingEnabled = false;
  const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  R(0, 0, W, H, '#3a7d44');
  for (let i = 0; i < 160; i++) { const x = (i * 97) % W, y = (i * 53) % H; R(x, y, 1, 1, i % 2 ? '#4f9d5a' : '#2f6b39'); }
  // Straßen
  R(0, 66, W, 14, '#4a4e69'); R(108, 0, 14, H, '#4a4e69');
  for (let x = 2; x < W; x += 10) R(x, 72, 5, 2, '#f4d35e');
  for (let y = 2; y < H; y += 10) R(114, y, 2, 5, '#f4d35e');
  // Fluss
  for (let x = 0; x < W; x++) { const y = 140 + Math.round(Math.sin(x / 9) * 2); R(x, y, 1, 10, '#4cc9f0'); }
  const house = (x, y, wall, roof, sign) => {
    R(x, y + 8, 28, 18, wall); R(x - 2, y + 4, 32, 6, roof); R(x + 2, y, 24, 5, roof);
    R(x + 4, y + 14, 6, 6, '#bde0fe'); R(x + 18, y + 14, 6, 6, '#bde0fe'); R(x + 11, y + 17, 6, 9, '#5a3825');
    if (sign) { R(x + 6, y + 9, 16, 4, sign); }
    R(x, y + 26, 28, 2, '#0d0f22');
  };
  const lot = (x, y, nr) => {
    R(x - 2, y + 4, 32, 24, '#8d6e4f');
    for (let i = 0; i < 32; i += 4) { R(x - 2 + i, y + 2, 2, 4, '#f08a4b'); R(x - 2 + i, y + 26, 2, 4, '#f08a4b'); }
    g.fillStyle = '#f4f1de'; g.font = 'bold 9px monospace'; g.fillText(String(nr), x + 10, y + 19);
  };
  // Marios Stammhaus
  house(20, 28, '#f4f1de', '#e63946', '#52b788');
  g.fillStyle = '#0d0f22'; g.font = 'bold 6px monospace'; g.fillText('MARIO', 23, 25);
  // eigene IT-Firma
  const col = (team && team.color) || '#4cc9f0';
  R(135, 20, 30, 40, col); R(133, 16, 34, 5, '#0d0f22');
  for (let yy = 24; yy < 52; yy += 8) for (let xx = 139; xx < 162; xx += 8) R(xx, yy, 5, 5, '#bde0fe');
  R(146, 52, 8, 8, '#0d0f22');
  // Filialen (eine je Episode)
  const spots = [[66, 28], [180, 28], [20, 92], [66, 92], [140, 92], [190, 92]];
  (team ? team.episodes : []).forEach((ep, i) => {
    const [x, y] = spots[i];
    if (ep.done) { house(x, y, '#f4f1de', '#e63946', '#f4d35e'); }
    else lot(x, y, i + 1);
  });
}

// ---------- Ansichten ----------
async function boot() {
  try { state.me = await api('/me'); } catch (e) { state.me = null; }
  render();
}
function nav() {
  const n = $('#nav');
  if (!state.me || !state.me.team) { n.hidden = true; return; }
  n.hidden = false;
  const items = [['home', '🏠', 'Firma'], ['reviews', '⚖️', 'Gutachten'], ['ranking', '🏆', 'Rangliste'], ['lexikon', '📖', 'Lexikon']];
  n.innerHTML = items.map(([v, i, l]) => `<button class="${state.view === v ? 'on' : ''}" data-v="${v}"><span>${i}</span>${l}</button>`).join('');
  n.querySelectorAll('button').forEach(b => b.onclick = () => go(b.dataset.v));
}
function go(view, extra = {}) { Object.assign(state, { view }, extra); render(); window.scrollTo(0, 0); }

function render() {
  nav();
  if (!state.me) return renderAuth();
  if (!state.me.team) return renderTeamSetup();
  ({ home: renderHome, episode: renderEpisode, reviews: renderReviews, ranking: renderRanking, lexikon: renderLexikon, training: renderTraining }[state.view] || renderHome)();
}

function renderAuth(mode = 'login') {
  app.innerHTML = `
    <h1>🍕 Projekt Mario</h1>
    <p class="mute">Marios Pizzakette braucht IT. Gründet eure IT-Firma und gewinnt die Ausschreibungen!</p>
    <div class="box">
      <div class="tabs"><button class="btn ${mode === 'login' ? '' : 'off'}" id="tl">Anmelden</button><button class="btn ${mode === 'reg' ? '' : 'off'}" id="tr">Registrieren</button></div>
      <form id="f">
        ${mode === 'reg' ? `
        <label>Klassencode (von deiner Lehrkraft)</label><input name="classCode" autocapitalize="characters" required>
        <div class="row"><div class="grow"><label>Vorname</label><input name="first" required></div><div class="grow"><label>Nachname</label><input name="last" required></div></div>` : ''}
        <label>Benutzername</label><input name="login" autocapitalize="off" autocomplete="username" required>
        <label>Passwort</label><input name="password" type="password" autocomplete="${mode === 'reg' ? 'new-password' : 'current-password'}" required>
        <div id="msg"></div>
        <button class="btn">${mode === 'reg' ? 'Konto anlegen' : 'Los geht\'s'}</button>
      </form>
      ${mode === 'reg' ? '<p class="mute">Angezeigt werden nur dein Vorname und der erste Buchstabe deines Nachnamens.</p>' : ''}
    </div>
    <p class="mute"><a href="/admin">Bereich für Lehrkräfte</a></p>`;
  $('#tl').onclick = () => renderAuth('login'); $('#tr').onclick = () => renderAuth('reg');
  $('#f').onsubmit = async ev => {
    ev.preventDefault();
    const d = Object.fromEntries(new FormData(ev.target));
    try { await api(mode === 'reg' ? '/register' : '/login', d); await boot(); } catch (e) { showErr($('#msg'), e); }
  };
}

function renderTeamSetup() {
  const colors = ['#4cc9f0', '#f4d35e', '#52b788', '#9b5de5', '#f08a4b', '#e63946', '#f15bb5', '#00bbf9'];
  app.innerHTML = `
    <h1>Hallo ${esc(state.me.user.first)}!</h1>
    <p class="mute">${esc(state.me.user.class)} · Du brauchst eine IT-Firma (1–4 Personen).</p>
    <div class="box"><h2>Firma gründen</h2>
      <label>Firmenname</label><input id="tn" maxlength="30" placeholder="z. B. ByteBäcker IT">
      <label>Firmenfarbe</label><div class="row" id="cols">${colors.map((c, i) => `<button class="btn small" data-c="${c}" style="background:${c};width:44px;height:36px;${i === 0 ? 'outline:3px solid #fff' : ''}"></button>`).join('')}</div>
      <div id="m1"></div><button class="btn" id="cr">Gründen</button>
    </div>
    <div class="box"><h2>Einer Firma beitreten</h2>
      <label>Teamcode (bekommst du vom Gründer)</label><input id="tc" autocapitalize="characters">
      <div id="m2"></div><button class="btn alt" id="jn">Beitreten</button>
    </div>
    <button class="btn ghost small" id="lo">Abmelden</button>`;
  let color = colors[0];
  $('#cols').querySelectorAll('button').forEach(b => b.onclick = () => { color = b.dataset.c; $('#cols').querySelectorAll('button').forEach(x => x.style.outline = ''); b.style.outline = '3px solid #fff'; });
  $('#cr').onclick = async () => { try { await api('/team/create', { name: $('#tn').value, color }); await boot(); } catch (e) { showErr($('#m1'), e); } };
  $('#jn').onclick = async () => { try { await api('/team/join', { code: $('#tc').value }); await boot(); } catch (e) { showErr($('#m2'), e); } };
  $('#lo').onclick = logout;
}
async function logout() { await api('/logout', {}); state.me = null; render(); }

function statsHTML(v) {
  return `<div class="stats">
    <div class="stat"><div class="v">${v.zufriedenheit}</div><div class="l">Zufriedenheit</div><div class="bar"><i style="width:${v.zufriedenheit}%"></i></div></div>
    <div class="stat"><div class="v">${euro(v.kasse)}</div><div class="l">Firmenkasse</div></div>
    <div class="stat"><div class="v">${v.tage > 0 ? '+' + v.tage : '±0'}</div><div class="l">Tage Verzug</div></div>
    <div class="stat"><div class="v">${v.sterne.toLocaleString('de-DE')} ★</div><div class="l">Reputation</div></div>
  </div>`;
}

function renderHome() {
  const t = state.me.team;
  app.innerHTML = `
    <div class="top"><div class="logo" style="background:${t.color}">${esc(t.name[0])}</div><div class="grow"><div class="name">${esc(t.name)}</div><div class="mute">${esc(t.members.join(', '))} · Teamcode <b>${esc(t.code)}</b></div></div></div>
    ${statsHTML(t.values)}
    <canvas id="map" aria-label="Stadtkarte mit Marios Filialen"></canvas>
    <p class="mute">Jede abgeschlossene Episode baut eine neue Filiale für Mario.</p>
    <h2>Episoden</h2>
    ${state.me.episodes.map((e, i) => { const s = t.episodes[i]; return `
      <div class="box ep ${s.done ? 'done' : ''} ${e.open ? '' : 'locked'}" ${e.open ? `data-ep="${e.id}" style="cursor:pointer"` : ''}>
        <div class="nr">${s.done ? '✓' : e.nr}</div>
        <div class="grow"><div class="t">${esc(e.title)}</div><div class="mute">Kap. ${esc(e.kapitel)} · ${esc(e.teaser)}</div>
        ${e.open ? `<div class="mute">${s.answered} Aufgaben bearbeitet · ${String(s.score.points).replace('.', ',')} / ${s.score.max} Punkte${s.score.pending ? ` (+${s.score.pending} in Begutachtung)` : ''}</div>` : `<div class="mute">🔒 ${esc(e.lock || 'gesperrt')}</div>`}</div>
      </div>`; }).join('')}
    ${t.doneCount ? `<div class="box endless"><h2>♾️ Endlosmodus</h2><p>Neue Kunden haben von euch gehört! Zusatzaufträge mit immer neuen Zahlen und Wiederholungen aus ${t.doneCount === 6 ? 'allen Episoden' : 'euren abgeschlossenen Episoden'}.</p>
      <p class="mute">${t.training.count} Aufträge erledigt · ${String(t.training.points).replace('.', ',')} Trainingspunkte · ${t.training.correct} fehlerfrei</p><button class="btn alt" id="tr">Zusatzauftrag holen</button></div>` : ''}
    ${t.complete ? `<div class="box urk"><h2>🏆 Projekt abgeschlossen!</h2><p>Marios Pizzakette ist komplett ausgestattet. Holt euch eure Urkunde.</p><a class="btn" href="/urkunde">Urkunde ansehen</a></div>` : ''}
    <h2>Abzeichen</h2>
    <div class="badges">${t.badges.length ? t.badges.map(b => `<span class="badge">${b.icon} ${esc(b.name)}</span>`).join('') : '<span class="mute">Noch keine – los geht\'s!</span>'}</div>
    <p><button class="btn ghost small" id="lv">Team verlassen</button> <button class="btn ghost small" id="lo">Abmelden</button></p>`;
  drawMap($('#map'), t);
  if ($('#tr')) $('#tr').onclick = () => go('training', { trainingResult: null });
  app.querySelectorAll('[data-ep]').forEach(el => el.onclick = () => openEpisode(el.dataset.ep));
  $('#lo').onclick = logout;
  $('#lv').onclick = async () => { if (confirm('Team wirklich verlassen? Der Fortschritt bleibt beim Team.')) { await api('/team/leave', {}); await boot(); } };
}

// ---------- Episode ----------
async function openEpisode(id) {
  try {
    const ep = await api('/episode/' + id);
    const first = ep.tasks.findIndex(t => !t.result);
    const started = ep.tasks.some(t => t.result);
    go('episode', { ep, taskIdx: !started ? -1 : (first < 0 ? ep.tasks.length : first) });
  } catch (e) { alert(e.message); }
}
async function reloadEpisode() { state.ep = await api('/episode/' + state.ep.id); }

function renderEpisode() {
  const ep = state.ep; const i = state.taskIdx;
  const dots = `<div class="dots"><div class="dot ${i === -1 ? 'cur' : ''}" data-i="-1">▶</div>${ep.tasks.map((t, k) => `<div class="dot ${t.result ? (t.result.ratio === null ? 'wait' : 'done') : ''} ${k === i ? 'cur' : ''}" data-i="${k}">${k + 1}</div>`).join('')}<div class="dot ${i === ep.tasks.length ? 'cur' : ''}" data-i="${ep.tasks.length}">★</div></div>`;
  let body;
  if (i === -1) {
    body = `<div class="box">${sceneHTML(ep.intro)}<button class="btn" id="nx">Auftrag annehmen</button></div>`;
  } else if (i >= ep.tasks.length) {
    const open = ep.tasks.filter(t => !t.result).length;
    body = `<div class="box"><h2>Ausschreibung</h2>
      <p class="points">${String(ep.score.points).replace('.', ',')} / ${ep.score.max} Punkte</p>
      ${ep.score.pending ? `<p class="mute">${ep.score.pending} Punkte warten noch auf Gutachten anderer Teams.</p>` : ''}
      ${open ? `<p>Noch ${open} Aufgabe(n) offen.</p>` : sceneHTML(ep.outro)}
      <button class="btn alt" id="rk">Zur Rangliste</button> <button class="btn ghost" id="hm">Zur Firma</button></div>`;
  } else body = taskHTML(ep.tasks[i]);
  app.innerHTML = `<div class="row"><button class="btn ghost small" id="bk">◀ Firma</button><div class="grow"><b>EP. ${ep.nr}: ${esc(ep.title)}</b><div class="mute">Kapitel ${esc(ep.kapitel)}</div></div></div>${dots}${body}`;
  $('#bk').onclick = async () => { await boot(); go('home'); };
  app.querySelectorAll('.dot').forEach(d => d.onclick = () => go('episode', { taskIdx: Number(d.dataset.i) }));
  if ($('#nx')) $('#nx').onclick = () => go('episode', { taskIdx: state.taskIdx + 1 });
  if ($('#rk')) $('#rk').onclick = () => go('ranking');
  if ($('#hm')) $('#hm').onclick = async () => { await boot(); go('home'); };
  if (i >= 0 && i < ep.tasks.length) bindTask(ep.tasks[i]);
}

function taskHTML(t) {
  const done = !!t.result; const r = t.result;
  let input = '';
  if (t.type === 'mc' || t.type === 'decision') {
    const picked = done ? [].concat(r.payload ? r.payload.choice : []).map(Number) : [];
    input = t.options.map((o, k) => {
      let cls = picked.includes(k) ? 'sel' : '';
      if (done && t.type === 'mc' && r.solution) cls = r.solution.includes(o.text) ? 'right' : (picked.includes(k) ? 'wrong' : '');
      return `<label class="opt ${cls}"><input type="${t.multi ? 'checkbox' : 'radio'}" name="o" value="${k}" ${picked.includes(k) ? 'checked' : ''} ${done ? 'disabled' : ''}><span>${esc(o.text)}</span></label>`;
    }).join('');
    if (t.multi && !done) input = '<p class="mute">Mehrere Antworten möglich. Falsche Kreuze geben Abzug.</p>' + input;
  }
  if (t.type === 'match') {
    const ans = done && r.payload ? r.payload.answers : [];
    input = t.items.map((it, k) => `<div class="match"><div>${esc(it)}</div><select data-k="${k}" ${done ? 'disabled' : ''}><option value="">– zuordnen –</option>${t.categories.map(c => `<option ${ans[k] === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></div>`).join('');
  }
  if (t.type === 'number') {
    input = `<p class="mute">${esc(t.hint || '')}</p><div class="row"><input id="num" inputmode="decimal" style="max-width:200px" value="${done && r.payload ? esc(r.payload.value) : ''}" ${done ? 'disabled' : ''}><b>${esc(t.unit || '')}</b></div>`;
  }
  if (t.type === 'text') {
    input = `<textarea id="txt" ${done ? 'disabled' : ''} placeholder="Euer Text …">${done && r.payload ? esc(r.payload.text) : ''}</textarea><div class="mute" id="wc"></div>
      <details><summary class="mute">Danach bewerten andere Teams (Checkliste)</summary><ul>${t.checklist.map(c => `<li class="mute">${esc(c)}</li>`).join('')}</ul></details>`;
  }
  if (t.type === 'interview') {
    const picked = done ? (r.payload.choice || []).map(Number) : [];
    input = `<p class="mute">Wählt genau ${t.pick} Fragen.</p>` + t.options.map((o, k) => `<label class="opt ${picked.includes(k) ? 'sel' : ''}"><input type="checkbox" name="o" value="${k}" ${picked.includes(k) ? 'checked' : ''} ${done ? 'disabled' : ''}><span><b class="who">an ${esc(o.who)}:</b> ${esc(o.text)}</span></label>`).join('');
  }
  if (t.type === 'order') {
    if (!done && (!state.order || state.order.task !== t.id)) state.order = { task: t.id, list: t.steps.map((_, i) => i) };
    const list = done ? r.payload.order.map(Number) : state.order.list;
    input = list.map((k, pos) => `<div class="step"><div class="pos">${pos + 1}</div><div class="grow">${esc(t.steps[k])}</div>${done ? '' : `<div class="mv"><button class="btn small ghost" data-up="${pos}" ${pos === 0 ? 'disabled' : ''}>▲</button><button class="btn small ghost" data-dn="${pos}" ${pos === list.length - 1 ? 'disabled' : ''}>▼</button></div>`}</div>`).join('');
  }
  if (t.type === 'gantt') input = ganttHTML(t, done ? r.payload.starts : null);
  if (t.type === 'select') {
    const picked = done ? Number(r.payload.choice) : (state.selectPick && state.selectPick.task === t.id ? state.selectPick.i : -1);
    input = `<div class="tbl"><b>Anforderungen</b><ul>${t.reqs.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` + t.options.map((o, k) => `
      <label class="opt dev ${picked === k ? 'sel' : ''}"><input type="radio" name="o" value="${k}" ${picked === k ? 'checked' : ''} ${done ? 'disabled' : ''}>
        <div class="grow"><div class="row"><b class="grow">${esc(o.name)}</b><b class="price">${euro2(o.price)}</b></div><div class="mute">${esc(o.desc || '')}</div>
        <table class="facts">${t.reqs.map((x, j) => `<tr><td>${esc(x.replace(/^(mind\.|höchstens) /, ''))}</td><td><b>${esc(o.facts[j])}</b></td></tr>`).join('')}</table></div></label>`).join('');
  }
  if (t.type === 'konfig') input = konfigHTML(t, done ? r.payload.sel : null);
  let pre = '';
  for (const tb of [].concat(t.table || [])) { const num = tb.num || []; const last = tb.rows.length - 1;
    pre += `<div class="tbl">${tb.title ? `<b>${esc(tb.title)}</b>` : ''}<table class="rank dt"><tr>${tb.head.map((h, i) => `<th class="${num.includes(i) ? 'n' : ''}">${esc(h)}</th>`).join('')}</tr>${tb.rows.map((row, ri) => `<tr class="${ri === last && /summe/i.test(row.join(' ')) ? 'sum' : ''}">${row.map((c, i) => `<td class="${num.includes(i) ? 'n' : ''}">${i === 0 && (!tb.plain || c.length <= 3) ? `<b>${esc(c)}</b>` : esc(c)}</td>`).join('')}</tr>`).join('')}</table>${tb.note ? `<div class="mute" style="font-size:12px;margin-top:6px">${esc(tb.note)}</div>` : ''}</div>`; }
  if (t.activities) pre += vorgangslisteHTML(t.activities);
  if (t.rules) pre += `<div class="rules"><b>Regeln</b><ol>${t.rules.map(x => `<li>${esc(x)}</li>`).join('')}</ol></div>`;
  let fb = '';
  if (done) {
    fb = `<div class="feedback">${r.points !== null ? `<div class="points">${String(r.points).replace('.', ',')} / ${t.points} Punkte</div>` : `<div class="points">⏳ ${r.reviews || 0} / ${r.needed} Gutachten</div>`}
      ${r.extra && r.extra.answers ? `<p><b>Antworten aus dem Interview (für spätere Aufgaben merken!):</b></p>${r.extra.answers.map(a => `<p class="quote">${esc(a)}</p>`).join('')}` : ''}
      ${r.teacher ? '<p class="mute">Von der Lehrkraft bewertet.</p>' : ''}
      <p>${esc(r.feedback)}</p>${r.solution && r.solution.length ? `<p><b>Lösung:</b><br>${r.solution.map(esc).join('<br>')}</p>` : ''}<p class="mute">Abgegeben von ${esc(r.by)}</p></div>`;
  }
  return `<div class="box"><h2 class="qtitle">${esc(t.title)}</h2>${sceneHTML(t.scene)}<p><b>${esc(t.question)}</b></p>${pre}${input}
    <div id="msg"></div>${fb}
    <div class="row">${done ? '' : `<button class="btn" id="sub">Abgeben (${t.points} P.)</button>`}
    ${done ? '<button class="btn" id="nx">Weiter ▶</button>' : ''}
    ${t.lexikon ? `<button class="btn ghost small" id="lx">📖 Lexikon</button>` : ''}</div>
    ${done ? '' : '<p class="mute">Achtung: Jede Aufgabe kann euer Team nur einmal abgeben – besprecht euch vorher!</p>'}</div>`;
}

const euro2 = n => (+n).toLocaleString('de-DE', { maximumFractionDigits: 2 }) + ' €';
function konfigHTML(t, fixed) {
  if (!fixed && (!state.konfig || state.konfig.task !== t.id)) state.konfig = { task: t.id, sel: {}, ev: null };
  const sel = fixed || state.konfig.sel;
  const ev = fixed ? null : state.konfig.ev;
  const all = Object.fromEntries(t.cats.flatMap(c => c.parts).map(x => [x.id, x]));
  const total = Object.values(sel).filter(Boolean).reduce((a, id) => a + (all[id] ? all[id].price : 0), 0);
  return `<div class="tbl"><b>Auftrag: ${esc(t.order.title)}</b><p>${esc(t.order.story)}</p><b>Anforderungen:</b><ul>${t.order.reqs.map(x => `<li>${esc(x)}</li>`).join('')}<li>Budget höchstens ${euro2(t.order.budget)}</li></ul></div>
    ${t.cats.map(c => { const cur = all[sel[c.id]]; return `<div class="match"><div><b>${c.icon} ${esc(c.name)}</b>${c.optional ? ' <span class="mute">(optional)</span>' : ''}</div>
      <select data-slot="${c.id}" ${fixed ? 'disabled' : ''}><option value="">${c.optional ? '– keine –' : '– wählen –'}</option>${c.parts.map(x => `<option value="${x.id}" ${sel[c.id] === x.id ? 'selected' : ''}>${esc(x.name)} – ${euro2(x.price)}</option>`).join('')}</select>
      ${cur ? `<div class="mute" style="font-size:13px">${esc(cur.spec)}</div>` : ''}</div>`; }).join('')}
    <div class="konfsum ${total > t.order.budget ? 'over' : ''}">Summe: <b>${euro2(total)}</b> von ${euro2(t.order.budget)}</div>
    ${ev ? `<div class="tbl"><b>Prüfung</b><ul>${ev.issues.map(i => `<li class="lvl-${i.lvl}">${i.lvl === 'err' ? '⛔' : i.lvl === 'warn' ? '⚠️' : 'ℹ️'} ${esc(i.text)}</li>`).join('') || '<li>✅ Keine Kompatibilitätsprobleme.</li>'}
      ${ev.reqs.map(q => `<li>${q.ok ? '✅' : '❌'} ${esc(q.label)} <span class="mute">(${esc(q.detail)})</span></li>`).join('')}</ul></div>` : ''}`;
}

function vorgangslisteHTML(acts) {
  const succ = a => acts.filter(x => x.pred.includes(a.id)).map(x => x.id).join(', ') || '–';
  return `<div class="tbl"><b>Vorgangsliste</b><table class="rank vl"><tr><th>Nr.</th><th>Vorgang</th><th>Tage</th><th>Vorgänger</th><th>Nachfolger</th></tr>${acts.map(a => `<tr><td><b>${a.id}</b></td><td>${esc(a.name)}</td><td>${a.dur}</td><td><b>${a.pred.join(', ') || '–'}</b></td><td>${succ(a)}</td></tr>`).join('')}</table><div class="mute" style="font-size:12px">Vorgänger = muss vorher fertig sein · Nachfolger = darf erst danach beginnen</div></div>`;
}

function ganttHTML(t, fixed) {
  const days = t.deadline + 4;
  const st = fixed || state.gantt || {};
  const end = {}; t.activities.forEach(a => { if (st[a.id] !== undefined) end[a.id] = st[a.id] + a.dur; });
  let h = `<p class="mute">Tippt in der Zeile unter einem Vorgang auf den Tag, an dem er starten soll. Rote Balken = Abhängigkeit verletzt. Rote Linie = letzter Arbeitstag vor der Eröffnung.</p><div class="gantt"><table><tr>${[...Array(days).keys()].map(d => `<th class="${d === t.deadline - 1 ? 'dl' : ''}">${d}</th>`).join('')}</tr>`;
  for (const a of t.activities) {
    const s = st[a.id];
    const bad = s !== undefined && a.pred.some(p => end[p] === undefined || s < end[p]);
    h += `<tr><td class="lbl" colspan="${days}"><b>${a.id}</b> ${esc(a.name)} <span class="mute">(${a.dur} Tage${a.pred.length ? ' · nach ' + a.pred.join(', ') : ''})${s !== undefined ? ` · belegt Tag ${s}${a.dur > 1 ? '–' + (s + a.dur - 1) : ''}` : ''}</span></td></tr><tr>`;
    for (let d = 0; d < days; d++) {
      const on = s !== undefined && d >= s && d < s + a.dur;
      h += `<td class="c ${on ? (bad ? 'bad' : 'on') : ''} ${d === t.deadline - 1 ? 'dl' : ''}" data-a="${a.id}" data-d="${d}"></td>`;
    }
    h += '</tr>';
  }
  const ends = Object.values(end);
  h += `</table></div><p id="gend" class="mute">${ends.length === t.activities.length ? `Letzter Arbeitstag: Tag ${Math.max(...ends) - 1} (erlaubt bis Tag ${t.deadline - 1})` : `${ends.length} von ${t.activities.length} Vorgängen geplant`}</p>`;
  return h;
}

function bindTask(t) {
  if ($('#lx')) $('#lx').onclick = () => showLexikon(t.lexikon);
  if ($('#nx')) $('#nx').onclick = () => go('episode', { taskIdx: state.taskIdx + 1 });
  app.querySelectorAll('.opt input').forEach(inp => inp.onchange = () => app.querySelectorAll('.opt').forEach(o => o.classList.toggle('sel', $('input', o).checked)));
  if (t.type === 'interview' && !t.result) app.querySelectorAll('.opt input').forEach(inp => inp.addEventListener('change', () => {
    const n = app.querySelectorAll('.opt input:checked').length;
    if (n > t.pick) { inp.checked = false; inp.closest('.opt').classList.remove('sel'); showErr($('#msg'), new Error(`Nur ${t.pick} Fragen erlaubt – Mario hat keine Zeit!`)); } else $('#msg').innerHTML = '';
  }));
  if (t.type === 'select' && !t.result) app.querySelectorAll('.opt input').forEach(inp => inp.addEventListener('change', () => { state.selectPick = { task: t.id, i: Number(inp.value) }; }));
  if (t.type === 'konfig' && !t.result) {
    app.querySelectorAll('[data-slot]').forEach(sl => sl.onchange = async () => {
      state.konfig.sel[sl.dataset.slot] = sl.value; if (!sl.value) delete state.konfig.sel[sl.dataset.slot];
      try { state.konfig.ev = await api('/konfig/check', { sel: state.konfig.sel, order: 'marios' }); } catch (e) { state.konfig.ev = null; }
      const y = window.scrollY; render(); window.scrollTo(0, y);
    });
    if (!state.konfig.ev && Object.keys(state.konfig.sel).length) api('/konfig/check', { sel: state.konfig.sel }).then(ev => { state.konfig.ev = ev; const y = window.scrollY; render(); window.scrollTo(0, y); }).catch(() => {});
  }
  if (t.type === 'order' && !t.result) {
    const L = state.order.list;
    app.querySelectorAll('[data-up]').forEach(b => b.onclick = () => { const i = +b.dataset.up; [L[i - 1], L[i]] = [L[i], L[i - 1]]; render(); });
    app.querySelectorAll('[data-dn]').forEach(b => b.onclick = () => { const i = +b.dataset.dn; [L[i + 1], L[i]] = [L[i], L[i + 1]]; render(); });
  }
  if ($('#txt') && !t.result) { const upd = () => { const n = $('#txt').value.split(/\s+/).filter(Boolean).length; $('#wc').textContent = `${n} Wörter (${t.minWords}–${t.maxWords})`; }; $('#txt').oninput = upd; upd(); }
  if (t.type === 'gantt' && !t.result) {
    state.gantt = state.gantt || {};
    app.querySelectorAll('.gantt td.c').forEach(td => td.onclick = () => { state.gantt[td.dataset.a] = Number(td.dataset.d); const sx = $('.gantt').scrollLeft; render(); $('.gantt').scrollLeft = sx; });
  }
  const sub = $('#sub'); if (!sub) return;
  sub.onclick = async () => {
    let body = {};
    if (t.type === 'mc' || t.type === 'decision') { const c = [...app.querySelectorAll('.opt input:checked')].map(x => Number(x.value)); body.choice = t.multi ? c : c[0]; if (!c.length) return showErr($('#msg'), new Error('Bitte eine Antwort wählen.')); }
    if (t.type === 'interview') { body.choice = [...app.querySelectorAll('.opt input:checked')].map(x => Number(x.value)); if (body.choice.length !== t.pick) return showErr($('#msg'), new Error(`Bitte genau ${t.pick} Fragen wählen.`)); }
    if (t.type === 'order') body.order = state.order.list;
    if (t.type === 'select') { const c = app.querySelector('.opt input:checked'); if (!c) return showErr($('#msg'), new Error('Bitte ein Gerät auswählen.')); body.choice = Number(c.value); }
    if (t.type === 'konfig') body.sel = state.konfig.sel;
    if (t.type === 'match') { body.answers = [...app.querySelectorAll('.match select')].map(s => s.value); if (body.answers.some(a => !a)) return showErr($('#msg'), new Error('Bitte alles zuordnen.')); }
    if (t.type === 'number') body.value = $('#num').value;
    if (t.type === 'text') body.text = $('#txt').value;
    if (t.type === 'gantt') { body.starts = state.gantt || {}; if (Object.keys(body.starts).length < t.activities.length) return showErr($('#msg'), new Error('Bitte alle Vorgänge einplanen.')); }
    if (state.view !== 'training' && !confirm('Endgültig abgeben?')) return;
    sub.disabled = true;
    try {
      if (state.view === 'training') {
        const r = await api('/training/answer', body);
        state.gantt = null; state.order = null; state.selectPick = null;
        state.trainingResult = r; render(); return;
      }
      const r = await api(`/episode/${state.ep.id}/answer/${t.id}`, body);
      state.me.team = r.team; state.gantt = null; state.order = null; state.konfig = null; state.selectPick = null;
      await reloadEpisode(); render();
    } catch (e) { sub.disabled = false; showErr($('#msg'), e); if (e.status === 400 && /schon abgegeben/.test(e.message)) { await reloadEpisode(); render(); } }
  };
}

// ---------- Endlosmodus ----------
async function renderTraining() {
  const res = state.trainingResult;
  let d;
  if (res) d = { stats: res.stats, task: res.task, available: true };
  else { app.innerHTML = '<p class="blink">Neuer Auftrag kommt …</p>'; try { d = await api('/training'); } catch (e) { return showErr(app, e); } }
  if (!d.available || !d.task) { app.innerHTML = '<h1>♾️ Endlosmodus</h1><div class="box">Schließt zuerst eine Episode ab – dann gibt es Zusatzaufträge.</div>'; return; }
  app.innerHTML = `<div class="row"><button class="btn ghost small" id="bk">◀ Firma</button><div class="grow"><b>♾️ ENDLOSMODUS</b><div class="mute">${d.stats.count} Aufträge · ${String(d.stats.points).replace('.', ',')} Punkte · ${d.stats.correct} fehlerfrei</div></div></div>${taskHTML(d.task)}
    ${res ? '' : '<p><button class="btn ghost small" id="skip">Auftrag überspringen</button></p>'}`;
  $('#bk').onclick = async () => { await boot(); go('home'); };
  bindTask(d.task);
  if ($('#nx')) { $('#nx').textContent = 'Nächster Auftrag ▶'; $('#nx').onclick = () => { state.trainingResult = null; render(); window.scrollTo(0, 0); }; }
  if ($('#skip')) $('#skip').onclick = async () => { await api('/training/skip', {}); state.trainingResult = null; render(); };
  const hint = app.querySelector('.box > p.mute:last-child'); if (hint && /nur einmal/.test(hint.textContent)) hint.remove();
}

// ---------- Gutachten ----------
async function renderReviews() {
  app.innerHTML = '<h1>⚖️ Gutachten</h1><p class="mute">Bewertet anonym die Texte anderer Firmen. Jedes Gutachten bringt eurer Firma Reputation (+0,1 ★).</p><div id="rv" class="blink">Lade …</div><h2>Gutachten zu euren Texten</h2><div id="rc"></div>';
  try {
    const d = await api('/reviews');
    $('#rv').classList.remove('blink');
    $('#rv').innerHTML = `<p class="mute">Eure Firma hat bisher ${d.written} Gutachten geschrieben.</p>` + (d.open.length ? d.open.map(s => `
      <div class="box" data-s="${s.id}"><h3>Ep. ${s.episode}: ${esc(s.title)}</h3><p class="mute">${esc(s.question)}</p><div class="subtext">${esc(s.text)}</div>
      <h3>Checkliste – was ist erfüllt?</h3>${s.checklist.map((c, i) => `<label class="check"><input type="checkbox" data-i="${i}"><span>${esc(c)}</span></label>`).join('')}
      <label>Kurzer Kommentar (freundlich und konkret)</label><input class="cm" maxlength="500">
      <div class="m"></div><button class="btn sv">Gutachten abgeben</button></div>`).join('') : '<div class="box">Gerade gibt es nichts zu begutachten. Schaut später wieder vorbei!</div>');
    app.querySelectorAll('[data-s]').forEach(box => {
      $('.sv', box).onclick = async () => {
        const checks = [...box.querySelectorAll('.check input')].map(x => x.checked);
        if (!confirm(`${checks.filter(Boolean).length} von ${checks.length} Punkten erfüllt – abgeben?`)) return;
        try { await api('/reviews/' + box.dataset.s, { checks, comment: $('.cm', box).value }); state.me = await api('/me'); renderReviews(); } catch (e) { showErr($('.m', box), e); }
      };
    });
    const rc = await api('/reviews/received');
    $('#rc').innerHTML = rc.length ? rc.map(s => `<div class="box"><h3>Ep. ${s.episode}: ${esc(s.title)}</h3>${s.teacher ? `<p><b>Bewertung der Lehrkraft:</b> ${s.teacher.checks.filter(Boolean).length}/${s.teacher.checks.length} erfüllt</p><ul>${s.checklist.map((c, i) => `<li class="mute">${s.teacher.checks[i] ? '✅' : '❌'} ${esc(c)}</li>`).join('')}</ul>` : ''}${s.reviews.length ? s.reviews.map((r, k) => `<p><b>Gutachten ${k + 1}:</b> ${r.checks.filter(Boolean).length}/${r.checks.length} erfüllt${r.comment ? ' – „' + esc(r.comment) + '“' : ''}</p><ul>${s.checklist.map((c, i) => `<li class="mute">${r.checks[i] ? '✅' : '❌'} ${esc(c)}</li>`).join('')}</ul>`).join('') : '<p class="mute">Noch keine Gutachten.</p>'}</div>`).join('') : '<p class="mute">Ihr habt noch keine Texte abgegeben.</p>';
  } catch (e) { showErr($('#rv'), e); }
}

// ---------- Rangliste ----------
async function renderRanking() {
  app.innerHTML = '<h1>🏆 Rangliste</h1><div id="rk" class="blink">Lade …</div>';
  try {
    const d = await api('/ranking');
    const sw = c => `<span class="sw" style="background:${c}"></span>`;
    $('#rk').classList.remove('blink');
    $('#rk').innerHTML = `<div class="box"><h2>Gesamt</h2><table class="rank"><tr><th>#</th><th>Firma</th><th class="n">★</th><th class="n">Zufr.</th><th class="n">Kasse</th><th class="n">🍕</th></tr>
      ${d.total.map((r, i) => `<tr><td>${i + 1}</td><td>${sw(r.color)}${esc(r.team)}</td><td class="n">${r.sterne.toLocaleString('de-DE')}</td><td class="n">${r.zufriedenheit}</td><td class="n">${euro(r.kasse)}</td><td class="n">${r.filialen}</td></tr>`).join('')}</table></div>
      ${d.episodes.map(ep => `<div class="box"><h2>Ausschreibung Ep. ${ep.nr}: ${esc(ep.title)}</h2>${ep.done.length ? `<table class="rank">${ep.done.map((r, i) => `<tr><td>${i === 0 ? '🥇 Auftrag' : i + 1}</td><td>${sw(r.color)}${esc(r.team)}</td><td class="n">${String(r.points).replace('.', ',')} / ${r.max}</td></tr>`).join('')}</table>` : '<p class="mute">Noch keine Firma hat abgegeben.</p>'}</div>`).join('')}
      ${d.training && d.training.length ? `<div class="box"><h2>♾️ Endlosmodus</h2><table class="rank"><tr><th>#</th><th>Firma</th><th class="n">Punkte</th><th class="n">Aufträge</th><th class="n">fehlerfrei</th></tr>${d.training.map((r, i) => `<tr><td>${i + 1}</td><td>${sw(r.color)}${esc(r.team)}</td><td class="n">${String(r.points).replace('.', ',')}</td><td class="n">${r.count}</td><td class="n">${r.correct}</td></tr>`).join('')}</table></div>` : ''}
      <p class="mute">Die Firma mit den meisten Punkten einer Episode bekommt den Auftrag. Gutachten-Punkte zählen, sobald zwei Gutachten vorliegen.</p>`;
  } catch (e) { showErr($('#rk'), e); }
}

// ---------- Lexikon ----------
async function loadLex() { if (!state.lexikon) state.lexikon = await api('/lexikon'); return state.lexikon; }
async function renderLexikon() {
  const lx = await loadLex();
  app.innerHTML = '<h1>📖 Lexikon</h1><div class="box"><b>Inhalt</b><ul class="toc">' + Object.entries(lx).map(([k, e]) => `<li><a href="#lx-${k}">${esc(e.title)}</a> <span class="mute">${esc(e.kapitel || '')}</span></li>`).join('') + '</ul></div>' + Object.entries(lx).map(([k, e]) => `<div class="box" id="lx-${k}">${lexHTML(e)}</div>`).join('');
}
function lexHTML(e) {
  return `<h2>📖 ${esc(e.title)}</h2>${e.kapitel ? `<div class="mute">Kapitel ${esc(e.kapitel)}</div>` : ''}<p><b>${esc(e.kurz || e.text || '')}</b></p>
    ${(e.abschnitte || []).map(a => `<h3>${esc(a.h)}</h3>${a.text ? `<p>${esc(a.text)}</p>` : ''}${a.liste ? `<ul>${a.liste.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}`).join('')}
    ${e.beispiel ? `<div class="feedback"><b>Beispiel:</b> ${esc(e.beispiel)}</div>` : ''}${e.merke ? `<div class="merke">💡 ${esc(e.merke)}</div>` : ''}`;
}
async function showLexikon(key) {
  const lx = await loadLex(); const e = lx[key]; if (!e) return;
  const m = $('#modal');
  m.innerHTML = `<div class="modal"><div class="box">${lexHTML(e)}<button class="btn" id="mc">Schließen</button></div></div>`;
  $('#mc').onclick = () => m.innerHTML = '';
  $('.modal', m).onclick = ev => { if (ev.target.classList.contains('modal')) m.innerHTML = ''; };
}

boot();

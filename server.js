// Kundenprojekt – Marios Pizzakette
// Lernspiel LF2 (2.5–2.10) für FISI-Klassen. Node.js ohne externe Abhängigkeiten.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { EPISODES, LEXIKON } = require('./episodes');

const PORT = process.env.PORT || 8080;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'lehrer';
const PUBLIC = path.join(__dirname, 'public');

const START_VALUES = { zufriedenheit: 50, kasse: 10000, tage: 0, sterne: 0 };
const REVIEWS_NEEDED = 2;

// ---------- Datenhaltung ----------
fs.mkdirSync(DATA_DIR, { recursive: true });
let db = { classes: [], users: [], teams: [], submissions: [], sessions: {} };
if (fs.existsSync(DB_FILE)) {
  try { db = Object.assign(db, JSON.parse(fs.readFileSync(DB_FILE, 'utf8'))); }
  catch (e) { console.error('db.json defekt, Sicherung angelegt', e); fs.copyFileSync(DB_FILE, DB_FILE + '.broken-' + Date.now()); }
}
let saveTimer = null;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const tmp = DB_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(db));
    fs.renameSync(tmp, DB_FILE);
  }, 150);
}

const id = () => crypto.randomBytes(8).toString('hex');
const code = (n = 6) => { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < n; i++) s += a[crypto.randomInt(a.length)]; return s; };
function hashPw(pw, salt = crypto.randomBytes(16).toString('hex')) {
  return { salt, hash: crypto.scryptSync(pw, salt, 32).toString('hex') };
}
function checkPw(pw, u) {
  const h = crypto.scryptSync(pw, u.salt, 32);
  return crypto.timingSafeEqual(h, Buffer.from(u.hash, 'hex'));
}
const norm = s => String(s || '').trim().toLowerCase();
function seedOf(str) { let h = 2166136261; for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

// ---------- HTTP-Helfer ----------
function send(res, status, obj, headers = {}) {
  res.writeHead(status, Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, headers));
  res.end(JSON.stringify(obj));
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let d = '';
    req.on('data', c => { d += c; if (d.length > 200000) { reject(new Error('zu groß')); req.destroy(); } });
    req.on('end', () => { try { resolve(d ? JSON.parse(d) : {}); } catch (e) { reject(e); } });
  });
}
function cookies(req) {
  const o = {};
  (req.headers.cookie || '').split(';').forEach(p => { const i = p.indexOf('='); if (i > 0) o[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1)); });
  return o;
}
function newSession(payload) {
  const t = crypto.randomBytes(24).toString('hex');
  db.sessions[t] = Object.assign({ exp: Date.now() + 1000 * 60 * 60 * 24 * 60 }, payload);
  save();
  return t;
}
function sessionOf(req) {
  const t = cookies(req).sid; const s = t && db.sessions[t];
  if (!s || s.exp < Date.now()) return null;
  return s;
}
const cookieHdr = t => ({ 'Set-Cookie': `sid=${t}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 60}` });

// ---------- Spiellogik ----------
const userName = u => `${u.first} ${u.last.charAt(0)}.`;
const teamOf = u => u && db.teams.find(t => t.id === u.teamId);
const episodeOf = epId => EPISODES.find(e => e.id === epId);

function taskFor(team, ep, task) {
  // Varianten und Zahlen je Team (gleicher Seed = gleiche Aufgabe für alle Teammitglieder)
  const seed = seedOf(team.id + ':' + ep.id + ':' + task.id);
  if (task.variants) { const v = task.variants[seed % task.variants.length]; return Object.assign({}, task, v, { variants: undefined }); }
  if (task.generate) return Object.assign({}, task, task.generate(seed));
  return task;
}

// Aufgaben ohne Lösungen an den Browser
function publicTask(t) {
  const p = { id: t.id, type: t.type, title: t.title, scene: t.scene, question: t.question, points: t.points, lexikon: t.lexikon };
  if (t.type === 'mc' || t.type === 'decision') { p.multi = !!t.multi; p.options = t.options.map(o => ({ text: o.text })); }
  if (t.type === 'match') { p.categories = t.categories; p.items = t.items.map(i => i.text); }
  if (t.type === 'number') { p.unit = t.unit; p.hint = t.hint; }
  if (t.type === 'text') { p.minWords = t.minWords; p.maxWords = t.maxWords; p.checklist = t.checklist; }
  if (t.type === 'gantt') { p.activities = t.activities; p.deadline = t.deadline; }
  return p;
}

function evaluate(t, payload) {
  // Rückgabe: { points, ratio, feedback, effects, solution }
  const max = t.points;
  if (t.type === 'mc') {
    const picked = (Array.isArray(payload.choice) ? payload.choice : [payload.choice]).map(Number).filter(n => n >= 0 && n < t.options.length);
    if (!picked.length) throw new Error('Bitte eine Antwort wählen.');
    const correct = t.options.map((o, i) => o.correct ? i : -1).filter(i => i >= 0);
    let ratio;
    if (t.multi) {
      const right = picked.filter(i => correct.includes(i)).length;
      const wrong = picked.length - right;
      ratio = Math.max(0, (right - wrong) / correct.length);
    } else ratio = correct.includes(picked[0]) ? 1 : 0;
    const fb = picked.map(i => t.options[i].feedback).filter(Boolean);
    return { ratio, feedback: [t.explain, ...fb].filter(Boolean).join(' '), solution: correct.map(i => t.options[i].text) };
  }
  if (t.type === 'decision') {
    const i = Number(payload.choice);
    const o = t.options[i]; if (!o) throw new Error('Bitte eine Entscheidung wählen.');
    return { ratio: o.score, feedback: [o.feedback, t.explain].filter(Boolean).join(' '), effects: o.effects || {}, solution: [t.options.reduce((a, b) => b.score > a.score ? b : a).text] };
  }
  if (t.type === 'match') {
    const ans = payload.answers || [];
    let right = 0;
    t.items.forEach((it, i) => { if (ans[i] === it.answer) right++; });
    return { ratio: right / t.items.length, feedback: t.explain || '', solution: t.items.map(it => `${it.text} → ${it.answer}`) };
  }
  if (t.type === 'number') {
    const v = Number(String(payload.value).replace(',', '.'));
    if (!isFinite(v)) throw new Error('Bitte eine Zahl eingeben.');
    const ok = Math.abs(v - t.answer) <= (t.tolerance || 0);
    return { ratio: ok ? 1 : 0, feedback: t.explain || '', solution: [`${String(t.answer).replace('.', ',')} ${t.unit || ''}`.trim()] };
  }
  if (t.type === 'gantt') {
    const starts = payload.starts || {};
    const acts = t.activities;
    let depOk = 0, depAll = 0; const end = {};
    for (const a of acts) {
      const s = Number(starts[a.id]); if (!Number.isInteger(s) || s < 0) throw new Error(`Startag für ${a.id} fehlt.`);
      end[a.id] = s + a.dur;
    }
    for (const a of acts) for (const p of a.pred) { depAll++; if (Number(starts[a.id]) >= end[p]) depOk++; }
    const projEnd = Math.max(...Object.values(end));
    const depRatio = depAll ? depOk / depAll : 1;
    const late = Math.max(0, projEnd - t.deadline);
    const ratio = Math.max(0, depRatio - (depRatio === 1 ? late * 0.1 : 0.3) );
    const tage = depRatio < 1 ? 5 : late;
    return { ratio, effects: { tage }, feedback: `Projektende: Tag ${projEnd} (Eröffnung geplant: Tag ${t.deadline}). Abhängigkeiten eingehalten: ${depOk} von ${depAll}. ${t.explain || ''}`, solution: t.solution, extra: { projEnd } };
  }
  throw new Error('Unbekannter Aufgabentyp');
}

function computeValues(team) {
  const v = Object.assign({}, START_VALUES);
  let reviewStars = 0;
  for (const ep of EPISODES) {
    const pr = team.progress[ep.id]; if (!pr) continue;
    for (const [tid, a] of Object.entries(pr.answers)) {
      const t = ep.tasks.find(x => x.id === tid); if (!t) continue;
      let ratio = a.ratio;
      if (t.type === 'text') { const s = db.submissions.find(x => x.id === a.submissionId); ratio = textRatio(s); if (ratio === null) continue; }
      const eff = a.effects || {};
      v.zufriedenheit += eff.zufriedenheit !== undefined ? eff.zufriedenheit : (ratio >= 0.8 ? 4 : ratio < 0.5 ? -4 : 0);
      v.kasse += eff.kasse || 0;
      v.tage += eff.tage || 0;
    }
    if (pr.done) v.kasse += Math.round(ep.revenue * episodeRatio(team, ep));
  }
  reviewStars = db.submissions.reduce((n, s) => n + s.reviews.filter(r => r.teamId === team.id).length, 0) * 0.1;
  v.zufriedenheit = Math.max(0, Math.min(100, v.zufriedenheit));
  const epStars = EPISODES.reduce((n, ep) => n + (team.progress[ep.id] && team.progress[ep.id].done ? Math.round(episodeRatio(team, ep) * 3 * 2) / 2 : 0), 0);
  v.sterne = Math.round((epStars + reviewStars) * 10) / 10;
  return v;
}
function textRatio(s) {
  if (!s || s.reviews.length < REVIEWS_NEEDED) return null;
  const rs = s.reviews.slice(0, REVIEWS_NEEDED);
  return rs.reduce((n, r) => n + r.ratio, 0) / rs.length;
}
function episodeScore(team, ep) {
  const pr = team.progress[ep.id]; if (!pr) return { points: 0, max: ep.tasks.reduce((n, t) => n + t.points, 0), pending: 0 };
  let points = 0, pending = 0;
  for (const t of ep.tasks) {
    const a = pr.answers[t.id]; if (!a) continue;
    if (t.type === 'text') { const r = textRatio(db.submissions.find(x => x.id === a.submissionId)); if (r === null) { pending += t.points; continue; } points += r * t.points; }
    else points += a.ratio * t.points;
  }
  return { points: Math.round(points * 10) / 10, max: ep.tasks.reduce((n, t) => n + t.points, 0), pending };
}
const episodeRatio = (team, ep) => { const s = episodeScore(team, ep); return s.max ? s.points / s.max : 0; };

function badgesOf(team) {
  const b = [];
  for (const ep of EPISODES) {
    const pr = team.progress[ep.id]; if (!pr || !pr.done) continue;
    const first = db.teams.filter(t => t.classId === team.classId && t.progress[ep.id] && t.progress[ep.id].done).sort((a, c) => a.progress[ep.id].doneAt - c.progress[ep.id].doneAt)[0];
    if (first && first.id === team.id) b.push({ id: 'erst-' + ep.id, name: `Erstlöser Ep. ${ep.nr}`, icon: '🥇' });
    const nums = ep.tasks.filter(t => t.type === 'number' || t.type === 'gantt');
    if (nums.length && nums.every(t => pr.answers[t.id] && pr.answers[t.id].ratio === 1)) b.push({ id: 'rechen-' + ep.id, name: `Rechenkönig Ep. ${ep.nr}`, icon: '🧮' });
  }
  const reviews = db.submissions.reduce((n, s) => n + s.reviews.filter(r => r.teamId === team.id).length, 0);
  if (reviews >= 10) b.push({ id: 'gutachter', name: 'Fairer Gutachter', icon: '⚖️' });
  const v = computeValues(team);
  if (Object.values(team.progress).some(p => p.done) && v.tage <= 0) b.push({ id: 'puenktlich', name: 'Kein Tag Verzug', icon: '⏱️' });
  if (v.sterne >= 15) b.push({ id: 'fuenfsterne', name: 'Fünf-Sterne-Firma', icon: '⭐' });
  return b;
}

function teamView(team, withMembers = true) {
  const members = withMembers ? db.users.filter(u => u.teamId === team.id).map(userName) : undefined;
  return { id: team.id, name: team.name, color: team.color, code: team.code, members, values: computeValues(team), badges: badgesOf(team),
    episodes: EPISODES.map(ep => ({ id: ep.id, done: !!(team.progress[ep.id] && team.progress[ep.id].done), answered: team.progress[ep.id] ? Object.keys(team.progress[ep.id].answers).length : 0, score: episodeScore(team, ep) })) };
}

function ranking(classId) {
  const teams = db.teams.filter(t => t.classId === classId);
  const eps = EPISODES.filter(e => e.ready).map(ep => {
    const done = teams.filter(t => t.progress[ep.id] && t.progress[ep.id].done).map(t => ({ team: t.name, color: t.color, points: episodeScore(t, ep).points, max: episodeScore(t, ep).max })).sort((a, b) => b.points - a.points);
    return { id: ep.id, nr: ep.nr, title: ep.title, done };
  });
  const total = teams.map(t => { const v = computeValues(t); return { team: t.name, color: t.color, sterne: v.sterne, zufriedenheit: v.zufriedenheit, kasse: v.kasse, tage: v.tage, filialen: 1 + EPISODES.filter(e => t.progress[e.id] && t.progress[e.id].done).length }; })
    .sort((a, b) => b.sterne - a.sterne || b.kasse - a.kasse);
  return { episodes: eps, total };
}

// ---------- API ----------
async function api(req, res, url) {
  const p = url.pathname.replace(/^\/api/, '');
  const m = req.method;
  const s = sessionOf(req);
  const user = s && s.userId ? db.users.find(u => u.id === s.userId) : null;
  const isAdmin = s && s.admin;

  if (p === '/register' && m === 'POST') {
    const b = await readBody(req);
    const cls = db.classes.find(c => c.code === String(b.classCode || '').trim().toUpperCase());
    if (!cls) return send(res, 400, { error: 'Klassencode unbekannt.' });
    const first = String(b.first || '').trim(), last = String(b.last || '').trim(), login = norm(b.login), pw = String(b.password || '');
    if (!first || !last || login.length < 3 || pw.length < 4) return send(res, 400, { error: 'Bitte alle Felder ausfüllen (Benutzername ab 3, Passwort ab 4 Zeichen).' });
    if (db.users.some(u => u.login === login)) return send(res, 400, { error: 'Benutzername ist schon vergeben.' });
    if (db.users.some(u => u.classId === cls.id && norm(u.first) === norm(first) && norm(u.last) === norm(last))) return send(res, 400, { error: 'Diese Person ist in der Klasse schon registriert. Bitte anmelden.' });
    const u = Object.assign({ id: id(), first, last, login, classId: cls.id, teamId: null, created: Date.now() }, hashPw(pw));
    db.users.push(u); save();
    return send(res, 200, { ok: true }, cookieHdr(newSession({ userId: u.id })));
  }
  if (p === '/login' && m === 'POST') {
    const b = await readBody(req);
    const u = db.users.find(x => x.login === norm(b.login));
    if (!u || !checkPw(String(b.password || ''), u)) return send(res, 400, { error: 'Benutzername oder Passwort falsch.' });
    return send(res, 200, { ok: true }, cookieHdr(newSession({ userId: u.id })));
  }
  if (p === '/logout' && m === 'POST') {
    const t = cookies(req).sid; if (t) { delete db.sessions[t]; save(); }
    return send(res, 200, { ok: true }, { 'Set-Cookie': 'sid=; Path=/; Max-Age=0' });
  }
  if (p === '/admin/login' && m === 'POST') {
    const b = await readBody(req);
    if (String(b.password || '') !== ADMIN_PASSWORD) return send(res, 400, { error: 'Falsches Lehrerpasswort.' });
    return send(res, 200, { ok: true }, cookieHdr(newSession({ admin: true })));
  }
  if (p === '/lexikon') return send(res, 200, LEXIKON);

  // ---- Lehrkraft ----
  if (p.startsWith('/admin/')) {
    if (!isAdmin) return send(res, 401, { error: 'Nicht angemeldet.' });
    if (p === '/admin/classes' && m === 'GET') return send(res, 200, db.classes.map(c => ({ ...c, users: db.users.filter(u => u.classId === c.id).length, teams: db.teams.filter(t => t.classId === c.id).length })));
    if (p === '/admin/classes' && m === 'POST') {
      const b = await readBody(req);
      const name = String(b.name || '').trim(), year = String(b.year || '').trim();
      if (!name || !year) return send(res, 400, { error: 'Klassenname und Schuljahr angeben.' });
      if (db.classes.some(c => norm(c.name) === norm(name) && c.year === year)) return send(res, 400, { error: 'Diese Klasse gibt es in dem Schuljahr schon.' });
      const c = { id: id(), name, year, code: code() }; db.classes.push(c); save();
      return send(res, 200, c);
    }
    const mm = p.match(/^\/admin\/class\/([a-f0-9]+)(\/export)?$/);
    if (mm) {
      const c = db.classes.find(x => x.id === mm[1]); if (!c) return send(res, 404, { error: 'Klasse nicht gefunden' });
      if (mm[2]) {
        const rows = db.submissions.filter(sb => sb.classId === c.id).map(sb => {
          const t = db.teams.find(x => x.id === sb.teamId); const ep = episodeOf(sb.ep); const task = ep && ep.tasks.find(x => x.id === sb.taskId);
          const r = textRatio(sb);
          return { team: t ? t.name : '?', episode: ep ? ep.nr : '?', aufgabe: task ? task.title : sb.taskId, text: sb.text, bewertungen: sb.reviews.length, punkte: r === null ? '' : Math.round(r * task.points * 10) / 10, abgegeben: new Date(sb.at).toLocaleString('de-DE') };
        });
        const csv = '﻿' + ['Team;Episode;Aufgabe;Text;Bewertungen;Punkte;Abgegeben', ...rows.map(r => [r.team, r.episode, r.aufgabe, r.text, r.bewertungen, r.punkte, r.abgegeben].map(x => '"' + String(x).replace(/"/g, '""') + '"').join(';'))].join('\r\n');
        res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="freitexte-${c.name}.csv"` });
        return res.end(csv);
      }
      return send(res, 200, { class: c, users: db.users.filter(u => u.classId === c.id).map(u => ({ name: `${u.first} ${u.last}`, login: u.login, team: (teamOf(u) || {}).name || '–' })), teams: db.teams.filter(t => t.classId === c.id).map(t => teamView(t)), ranking: ranking(c.id) });
    }
    return send(res, 404, { error: 'unbekannt' });
  }

  // ---- Schüler ----
  if (!user) return send(res, 401, { error: 'Bitte anmelden.' });
  const cls = db.classes.find(c => c.id === user.classId);
  let team = teamOf(user);

  if (p === '/me') return send(res, 200, { user: { name: userName(user), first: user.first, class: cls ? `${cls.name} (${cls.year})` : '' }, team: team ? teamView(team) : null, episodes: EPISODES.map(e => ({ id: e.id, nr: e.nr, title: e.title, kapitel: e.kapitel, teaser: e.teaser, ready: e.ready })) });
  if (p === '/team/create' && m === 'POST') {
    if (team) return send(res, 400, { error: 'Du bist schon in einem Team.' });
    const b = await readBody(req);
    const name = String(b.name || '').trim().slice(0, 30);
    if (name.length < 3) return send(res, 400, { error: 'Firmenname ab 3 Zeichen.' });
    if (db.teams.some(t => t.classId === user.classId && norm(t.name) === norm(name))) return send(res, 400, { error: 'Diesen Firmennamen gibt es in der Klasse schon.' });
    const color = /^#[0-9a-f]{6}$/i.test(b.color) ? b.color : '#3aa0ff';
    team = { id: id(), name, color, code: code(5), classId: user.classId, founderId: user.id, created: Date.now(), progress: {} };
    db.teams.push(team); user.teamId = team.id; save();
    return send(res, 200, teamView(team));
  }
  if (p === '/team/join' && m === 'POST') {
    if (team) return send(res, 400, { error: 'Du bist schon in einem Team.' });
    const b = await readBody(req);
    const t = db.teams.find(x => x.code === String(b.code || '').trim().toUpperCase() && x.classId === user.classId);
    if (!t) return send(res, 400, { error: 'Teamcode in deiner Klasse nicht gefunden.' });
    if (db.users.filter(u => u.teamId === t.id).length >= 4) return send(res, 400, { error: 'Das Team ist voll (max. 4).' });
    user.teamId = t.id; save();
    return send(res, 200, teamView(t));
  }
  if (p === '/team/leave' && m === 'POST') {
    if (!team) return send(res, 400, { error: 'Kein Team.' });
    user.teamId = null; save();
    return send(res, 200, { ok: true });
  }
  if (p === '/ranking') return send(res, 200, ranking(user.classId));

  if (!team) return send(res, 400, { error: 'Bitte zuerst ein Team gründen oder beitreten.' });

  let mm = p.match(/^\/episode\/(\w+)$/);
  if (mm && m === 'GET') {
    const ep = episodeOf(mm[1]); if (!ep || !ep.ready) return send(res, 404, { error: 'Episode noch nicht verfügbar.' });
    const pr = team.progress[ep.id] || { answers: {} };
    const tasks = ep.tasks.map(t => {
      const tt = taskFor(team, ep, t); const a = pr.answers[t.id];
      const pub = publicTask(tt);
      if (a) {
        pub.result = { ratio: a.ratio, points: a.ratio !== null ? Math.round(a.ratio * t.points * 10) / 10 : null, feedback: a.feedback, solution: a.solution, payload: a.payload, by: a.by };
        if (t.type === 'text') { const sb = db.submissions.find(x => x.id === a.submissionId); const r = textRatio(sb); pub.result.ratio = r; pub.result.points = r === null ? null : Math.round(r * t.points * 10) / 10; pub.result.reviews = sb ? sb.reviews.length : 0; pub.result.needed = REVIEWS_NEEDED; }
      }
      return pub;
    });
    return send(res, 200, { id: ep.id, nr: ep.nr, title: ep.title, kapitel: ep.kapitel, intro: ep.intro, outro: ep.outro, done: !!pr.done, tasks, score: episodeScore(team, ep) });
  }
  mm = p.match(/^\/episode\/(\w+)\/answer\/(\w+)$/);
  if (mm && m === 'POST') {
    const ep = episodeOf(mm[1]); if (!ep || !ep.ready) return send(res, 404, { error: 'Episode nicht gefunden.' });
    const base = ep.tasks.find(t => t.id === mm[2]); if (!base) return send(res, 404, { error: 'Aufgabe nicht gefunden.' });
    team.progress[ep.id] = team.progress[ep.id] || { answers: {}, done: false };
    const pr = team.progress[ep.id];
    if (pr.answers[base.id]) return send(res, 400, { error: 'Diese Aufgabe hat dein Team schon abgegeben.' });
    const b = await readBody(req);
    const t = taskFor(team, ep, base);
    let rec;
    try {
      if (t.type === 'text') {
        const text = String(b.text || '').trim().slice(0, 4000);
        const words = text.split(/\s+/).filter(Boolean).length;
        if (words < (t.minWords || 1)) throw new Error(`Mindestens ${t.minWords} Wörter (aktuell ${words}).`);
        const sb = { id: id(), teamId: team.id, classId: team.classId, ep: ep.id, taskId: t.id, text, at: Date.now(), reviews: [] };
        db.submissions.push(sb);
        rec = { ratio: null, submissionId: sb.id, feedback: 'Abgegeben! Zwei andere Teams bewerten euren Text anonym. Die Punkte erscheinen danach.', solution: t.sample ? [t.sample] : [], payload: { text } };
      } else {
        const r = evaluate(t, b);
        rec = { ratio: Math.round(r.ratio * 1000) / 1000, effects: r.effects, feedback: r.feedback, solution: r.solution, payload: b };
      }
    } catch (e) { return send(res, 400, { error: e.message }); }
    rec.by = userName(user); rec.at = Date.now();
    pr.answers[base.id] = rec;
    if (!pr.done && ep.tasks.every(x => pr.answers[x.id])) { pr.done = true; pr.doneAt = Date.now(); }
    save();
    return send(res, 200, { result: { ratio: rec.ratio, points: rec.ratio !== null ? Math.round(rec.ratio * base.points * 10) / 10 : null, feedback: rec.feedback, solution: rec.solution, effects: rec.effects }, done: pr.done, team: teamView(team) });
  }

  // ---- Peer-Review ----
  if (p === '/reviews' && m === 'GET') {
    const mine = db.submissions.filter(sb => sb.teamId !== team.id && sb.reviews.length < REVIEWS_NEEDED && !sb.reviews.some(r => r.teamId === team.id));
    mine.sort((a, b) => (a.classId === team.classId ? 0 : 1) - (b.classId === team.classId ? 0 : 1) || a.reviews.length - b.reviews.length || a.at - b.at);
    const open = mine.slice(0, 5).map(sb => { const ep = episodeOf(sb.ep); const t = ep.tasks.find(x => x.id === sb.taskId); return { id: sb.id, episode: ep.nr, title: t.title, question: t.question, text: sb.text, checklist: t.checklist }; });
    const written = db.submissions.reduce((n, sb) => n + sb.reviews.filter(r => r.teamId === team.id).length, 0);
    return send(res, 200, { open, written });
  }
  mm = p.match(/^\/reviews\/(\w+)$/);
  if (mm && m === 'POST') {
    const sb = db.submissions.find(x => x.id === mm[1]);
    if (!sb || sb.teamId === team.id) return send(res, 404, { error: 'Abgabe nicht gefunden.' });
    if (sb.reviews.some(r => r.teamId === team.id)) return send(res, 400, { error: 'Diese Abgabe habt ihr schon bewertet.' });
    if (sb.reviews.length >= REVIEWS_NEEDED) return send(res, 400, { error: 'Diese Abgabe ist schon fertig bewertet.' });
    const ep = episodeOf(sb.ep); const t = ep.tasks.find(x => x.id === sb.taskId);
    const b = await readBody(req);
    const checks = t.checklist.map((_, i) => !!(b.checks && b.checks[i]));
    const comment = String(b.comment || '').trim().slice(0, 500);
    sb.reviews.push({ teamId: team.id, by: userName(user), checks, comment, ratio: checks.filter(Boolean).length / checks.length, at: Date.now() });
    save();
    return send(res, 200, { ok: true });
  }
  if (p === '/reviews/received' && m === 'GET') {
    const list = db.submissions.filter(sb => sb.teamId === team.id).map(sb => { const ep = episodeOf(sb.ep); const t = ep.tasks.find(x => x.id === sb.taskId); return { episode: ep.nr, title: t.title, reviews: sb.reviews.map(r => ({ checks: r.checks, comment: r.comment })), checklist: t.checklist }; });
    return send(res, 200, list);
  }
  return send(res, 404, { error: 'Unbekannte Anfrage.' });
}

// ---------- Statische Dateien ----------
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
function serveStatic(req, res, url) {
  let f = decodeURIComponent(url.pathname);
  if (f === '/') f = '/index.html';
  if (f === '/admin') f = '/admin.html';
  const full = path.normalize(path.join(PUBLIC, f));
  if (!full.startsWith(PUBLIC)) { res.writeHead(403); return res.end(); }
  fs.readFile(full, (err, data) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Nicht gefunden'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(full)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  try {
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);
    serveStatic(req, res, url);
  } catch (e) {
    console.error(e);
    send(res, 500, { error: 'Serverfehler: ' + e.message });
  }
}).listen(PORT, () => console.log(`Kundenprojekt läuft auf Port ${PORT}`));

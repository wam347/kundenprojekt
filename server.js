// Kundenprojekt – Marios Pizzakette
// Lernspiel LF2 (2.5–2.10) für FISI-Klassen. Node.js ohne externe Abhängigkeiten.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { EPISODES, LEXIKON } = require('./episodes');
const MB = require('./mainboard');
const RULES = require('./vendor/konfig-rules');
const TRAINING = require('./training');

const PORT = process.env.PORT || 8080;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'bitte-aendern';
const PUBLIC = path.join(__dirname, 'public');

const START_VALUES = { zufriedenheit: 50, kasse: 10000, tage: 0, sterne: 0 };
const REVIEWS_NEEDED = 2;

// ---------- Datenhaltung ----------
fs.mkdirSync(DATA_DIR, { recursive: true });
let db = { classes: [], users: [], teams: [], submissions: [], teachers: [], sessions: {} };
if (fs.existsSync(DB_FILE)) {
  try { db = Object.assign(db, JSON.parse(fs.readFileSync(DB_FILE, 'utf8'))); }
  catch (e) { console.error('db.json defekt, Sicherung angelegt', e); fs.copyFileSync(DB_FILE, DB_FILE + '.broken-' + Date.now()); }
}
let saveTimer = null, dirtySince = 0;
function flush() {
  clearTimeout(saveTimer); saveTimer = null;
  if (!dirtySince) return;
  dirtySince = 0;
  const tmp = DB_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db));
  fs.renameSync(tmp, DB_FILE);
}
// gebündelt speichern, aber spätestens nach 1 s – auch wenn ständig Anfragen kommen
function save() {
  if (!dirtySince) dirtySince = Date.now();
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flush, Date.now() - dirtySince > 1000 ? 0 : 150);
}
// beim Stoppen des Containers (Portainer-Neubau) nichts verlieren
for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => { try { flush(); } finally { process.exit(0); } });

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

// Erstes Lehrer-Konto (Administrator) und Übernahme alter Klassen
if (!db.teachers.length) {
  db.teachers.push(Object.assign({ id: id(), name: 'Administrator', login: 'admin', admin: true, created: Date.now() }, hashPw(ADMIN_PASSWORD)));
  save();
}
const firstAdmin = () => db.teachers.find(t => t.admin);
for (const c of db.classes) {
  if (!c.ownerId) { c.ownerId = firstAdmin().id; save(); }
  if (!c.teacherIds) { c.teacherIds = []; save(); }
}

// ---------- HTTP-Helfer ----------
function send(res, status, obj, headers = {}) {
  res.writeHead(status, Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, headers));
  res.end(JSON.stringify(obj));
}
function sendCsv(res, name, header, rows) {
  const cell = x => '"' + String(x ?? '').replace(/"/g, '""') + '"';
  const csv = '﻿' + [header.map(cell).join(';'), ...rows.map(r => r.map(cell).join(';'))].join('\r\n');
  res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${name.replace(/[^\w.-]+/g, '_')}"` });
  res.end(csv);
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
// Schüler- und Lehrer-Sitzung getrennt, damit beides im selben Browser geht
function newSession(cookieName, payload) {
  const t = crypto.randomBytes(24).toString('hex');
  db.sessions[t] = Object.assign({ exp: Date.now() + 1000 * 60 * 60 * 24 * 60 }, payload);
  save();
  return { 'Set-Cookie': `${cookieName}=${t}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 60}` };
}
function sessionOf(req, cookieName) {
  const t = cookies(req)[cookieName]; const s = t && db.sessions[t];
  if (!s || s.exp < Date.now()) return null;
  return s;
}
function endSession(req, res, cookieName) {
  const t = cookies(req)[cookieName]; if (t) { delete db.sessions[t]; save(); }
  return send(res, 200, { ok: true }, { 'Set-Cookie': `${cookieName}=; Path=/; Max-Age=0` });
}

// ---------- Spiellogik ----------
const userName = u => `${u.first} ${u.last.charAt(0)}.`;
const teamOf = u => u && db.teams.find(t => t.id === u.teamId);
const episodeOf = epId => EPISODES.find(e => e.id === epId);

function taskFor(team, ep, task) {
  // Varianten und Zahlen je Team (gleicher Seed = gleiche Aufgabe für alle Teammitglieder)
  const seed = seedOf(team.id + ':' + ep.id + ':' + task.id);
  let t = task;
  if (task.variants) { const v = task.variants[seed % task.variants.length]; t = Object.assign({}, task, v, { variants: undefined }); }
  if (!task.live && !task.generate) return shuffleOrder(t, seed);
  if (task.live) {
    // Preise aus dem Katalog beim ersten Öffnen einfrieren, damit sich die Aufgabe für das Team nicht mehr ändert
    team.frozen = team.frozen || {};
    const key = ep.id + ':' + task.id;
    let basis;
    if (ep.basis) {
      const bkey = ep.id + ':basis';
      if (!team.frozen[bkey]) { team.frozen[bkey] = ep.basis(); save(); }
      basis = team.frozen[bkey];
    }
    if (!team.frozen[key]) {
      let g = {};
      if (task.generate) g = task.generate(seed, basis);
      if (task.type === 'select') g.options = MB.devicesOf(task.cat).map(d => Object.assign({}, d));
      g.catalogVersion = MB.status().version; g.frozenAt = Date.now();
      team.frozen[key] = g; save();
    }
    t = Object.assign({}, task, team.frozen[key]);
  } else if (task.generate) t = Object.assign({}, task, task.generate(seed));
  return shuffleOrder(t, seed);
}
// Variante und gemischte Reihenfolge für einen beliebigen Seed (Endlosmodus)
function taskWithSeed(task, seed) {
  let t = task;
  if (task.variants) { const v = task.variants[seed % task.variants.length]; t = Object.assign({}, task, v, { variants: undefined }); }
  return shuffleOrder(t, seed);
}
function shuffleOrder(t, seed) {
  if (t.type === 'order') {
    // gemischte Reihenfolge je Team, nie schon richtig sortiert
    const idx = t.steps.map((_, i) => i); let r = seed || 1;
    for (let i = idx.length - 1; i > 0; i--) { r = (Math.imul(r, 1103515245) + 12345) >>> 0; const j = r % (i + 1); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    if (idx.every((v, i) => v === i)) idx.reverse();
    t = Object.assign({}, t, { shuffled: idx });
  }
  return t;
}

// Aufgaben ohne Lösungen an den Browser
function publicTask(t) {
  const p = { id: t.id, type: t.type, title: t.title, scene: t.scene, question: t.question, points: t.points, lexikon: t.lexikon, info: t.info, rules: t.rules };
  if (t.activities) p.activities = t.activities;
  if (t.deadline) p.deadline = t.deadline;
  if (t.table) p.table = t.table;
  if (t.type === 'mc' || t.type === 'decision') { p.multi = !!t.multi; p.options = t.options.map(o => ({ text: o.text })); }
  if (t.type === 'interview') { p.pick = t.pick; p.options = t.options.map(o => ({ text: o.text, who: o.who })); }
  if (t.type === 'order') { p.steps = t.shuffled.map(i => t.steps[i]); }
  if (t.type === 'match') { p.categories = t.categories; p.items = t.items.map(i => i.text); }
  if (t.type === 'number') { p.unit = t.unit; p.hint = t.hint; }
  if (t.type === 'select') {
    p.reqs = t.reqs.map(r => r.label);
    p.options = t.options.map(o => ({ id: o.id, name: o.name, desc: o.desc, price: o.price, facts: t.reqs.map(r => r.v(o)) }));
  }
  if (t.type === 'konfig') {
    const cat = MB.catalog(); const order = MB.order(t.order) || { title: 'Kassen-PC', story: '', budget: 900, reqs: [] };
    p.order = { title: order.title, story: order.story, budget: order.budget, reqs: (order.reqs || []).map(RULES.reqLabel) };
    p.cats = cat.cats.map(c => ({ id: c.id, name: c.name, icon: c.icon, optional: !!c.optional || c.id === 'ssd2' || c.id === 'gpu',
      parts: cat.parts.filter(x => (x.cat === c.id || (c.from && x.cat === c.from)) && x.active !== false).map(x => ({ id: x.id, name: x.name, price: x.price, spec: RULES.specLine(x) })) }));
  }
  if (t.type === 'text') { p.minWords = t.minWords; p.maxWords = t.maxWords; p.checklist = t.checklist; }
  return p;
}

function evaluate(t, payload) {
  // Rückgabe: { ratio, feedback, effects?, solution }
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
  if (t.type === 'interview') {
    const picked = [...new Set([].concat(payload.choice ?? []).map(Number))].filter(n => n >= 0 && n < t.options.length);
    if (picked.length !== t.pick) throw new Error(`Bitte genau ${t.pick} Fragen auswählen.`);
    const best = t.options.map(o => o.score).sort((a, b) => b - a).slice(0, t.pick).reduce((a, b) => a + b, 0);
    const got = picked.reduce((n, i) => n + t.options[i].score, 0);
    const answers = picked.map(i => `${t.options[i].who}: „${t.options[i].reply}“`);
    return { ratio: Math.max(0, got / best), feedback: t.explain || '', solution: t.options.filter(o => o.score >= 2).map(o => o.text), extra: { answers } };
  }
  if (t.type === 'order') {
    // payload.order = Indizes in der angezeigten (gemischten) Reihenfolge → in Original-Indizes umrechnen
    const ord = [].concat(payload.order ?? []).map(Number);
    if (ord.length !== t.steps.length || new Set(ord).size !== t.steps.length) throw new Error('Bitte alle Schritte in eine Reihenfolge bringen.');
    const orig = ord.map(i => t.shuffled[i]);
    const right = orig.filter((o, pos) => o === pos).length;
    return { ratio: right / t.steps.length, feedback: t.explain || '', solution: t.steps.map((s, i) => `${i + 1}. ${s}`) };
  }
  if (t.type === 'match') {
    const ans = Array.isArray(payload.answers) ? payload.answers : [];
    let right = 0;
    t.items.forEach((it, i) => { if (ans[i] === it.answer) right++; });
    return { ratio: right / t.items.length, feedback: t.explain || '', solution: t.items.map(it => `${it.text} → ${it.answer}`) };
  }
  if (t.type === 'number') {
    let raw = String(payload.value || '').replace(/[\s€%]/g, '').replace(/[^\d,.-]/g, '');
    if (raw.includes(',')) raw = raw.replace(/\./g, '').replace(',', '.');           // 3.909,51 → 3909.51
    else if (/^-?\d{1,3}(\.\d{3})+$/.test(raw)) raw = raw.replace(/\./g, '');     // 3.909 → 3909
    const v = raw === '' ? NaN : Number(raw);
    if (!isFinite(v)) throw new Error('Bitte eine Zahl eingeben.');
    const ok = Math.abs(v - t.answer) <= (t.tolerance || 0);
    return { ratio: ok ? 1 : 0, feedback: t.explain || '', solution: [`${String(t.answer).replace('.', ',')} ${t.unit || ''}`.trim()] };
  }
  if (t.type === 'select') {
    const i = Number(payload.choice); const o = t.options[i];
    if (!o) throw new Error('Bitte ein Gerät auswählen.');
    const met = d => t.reqs.filter(r => r.f(d)).length;
    const best = Math.max(...t.options.map(met));
    const lines = t.reqs.map(r => `${r.f(o) ? '✓' : '✗'} ${r.label} (${r.v(o)})`);
    const bestOpts = t.options.filter(d => met(d) === best);
    return { ratio: best ? met(o) / best : 0, feedback: `Euer Gerät ${o.name} erfüllt ${met(o)} von ${t.reqs.length} Anforderungen: ` + lines.join(' · '), solution: bestOpts.map(d => `${d.name} (${t.reqs.filter(r => r.f(d)).length}/${t.reqs.length} Anforderungen, ${d.price.toLocaleString('de-DE')} €)`) };
  }
  if (t.type === 'konfig') {
    const sel = {}; for (const k of RULES.SLOTS) if (payload.sel && typeof payload.sel[k] === 'string' && payload.sel[k]) sel[k] = payload.sel[k].slice(0, 60);
    const cat = MB.catalog(); const order = MB.order(t.order);
    const ev = RULES.evaluate(cat, sel, order); const sc = RULES.autoScore(ev);
    if (!ev.complete) throw new Error('Bitte alle Pflicht-Komponenten auswählen.');
    const errs = ev.issues.filter(i => i.lvl === 'err').map(i => i.text);
    const P = RULES.partMap(cat);
    return { ratio: sc.pts / sc.max, extra: { total: ev.total, parts: RULES.SLOTS.filter(k => sel[k]).map(k => `${P[sel[k]].name} (${P[sel[k]].price} €)`) },
      feedback: `Gesamtpreis ${ev.total.toLocaleString('de-DE')} € (Budget ${order ? order.budget.toLocaleString('de-DE') : '?'} €). ${errs.length ? 'Fehler: ' + errs.join(' ') : 'Keine Kompatibilitätsfehler.'} Anforderungen: ${ev.reqs.map(r => (r.ok ? '✓ ' : '✗ ') + r.label + ' (' + r.detail + ')').join(' · ')}. Bewertung wie im Konfigurator von Mainboard 3D: vollständig 2, fehlerfrei 3, Budget 2, Anforderungen 3 Punkte = ${sc.pts}/${sc.max}.`,
      solution: [] };
  }
  if (t.type === 'gantt') {
    const starts = payload.starts && typeof payload.starts === 'object' ? payload.starts : {};
    const acts = t.activities;
    let depOk = 0, depAll = 0; const end = {};
    for (const a of acts) {
      const s = Number(starts[a.id]); if (!Number.isInteger(s) || s < 0) throw new Error(`Starttag für ${a.id} fehlt.`);
      end[a.id] = s + a.dur;
    }
    for (const a of acts) for (const p of a.pred) { depAll++; if (Number(starts[a.id]) >= end[p]) depOk++; }
    const projEnd = Math.max(...Object.values(end));
    const depRatio = depAll ? depOk / depAll : 1;
    const late = Math.max(0, projEnd - t.deadline);
    const ratio = Math.max(0, depRatio === 1 ? 1 - late * 0.1 : depRatio - 0.3);
    const tage = depRatio < 1 ? 5 : late;
    return { ratio, effects: { tage }, feedback: `Letzter Arbeitstag in eurem Plan: Tag ${projEnd - 1} (spätestens erlaubt: Tag ${t.deadline - 1}). Abhängigkeiten eingehalten: ${depOk} von ${depAll}. ${t.explain || ''}`, solution: t.solution };
  }
  throw new Error('Unbekannter Aufgabentyp');
}

function textRatio(s) {
  if (!s) return null;
  if (typeof s.teacherRatio === 'number') return s.teacherRatio;
  if (s.reviews.length < REVIEWS_NEEDED) return null;
  const rs = s.reviews.slice(0, REVIEWS_NEEDED);
  return rs.reduce((n, r) => n + r.ratio, 0) / rs.length;
}
function answerRatio(t, a) {
  if (!a) return undefined;
  if (t.type === 'text') return textRatio(db.submissions.find(x => x.id === a.submissionId));
  return a.ratio;
}
function computeValues(team) {
  const v = Object.assign({}, START_VALUES);
  for (const ep of EPISODES) {
    const pr = team.progress[ep.id]; if (!pr) continue;
    for (const [tid, a] of Object.entries(pr.answers)) {
      const t = ep.tasks.find(x => x.id === tid); if (!t) continue;
      const ratio = answerRatio(t, a); if (ratio === null || ratio === undefined) continue;
      const eff = a.effects || {};
      v.zufriedenheit += eff.zufriedenheit !== undefined ? eff.zufriedenheit : (ratio >= 0.8 ? 4 : ratio < 0.5 ? -4 : 0);
      v.kasse += eff.kasse || 0;
      v.tage += eff.tage || 0;
    }
    if (pr.done) v.kasse += Math.round(ep.revenue * episodeRatio(team, ep));
  }
  const reviewStars = db.submissions.reduce((n, s) => n + s.reviews.filter(r => r.teamId === team.id).length, 0) * 0.1;
  v.zufriedenheit = Math.max(0, Math.min(100, v.zufriedenheit));
  const epStars = EPISODES.reduce((n, ep) => n + (team.progress[ep.id] && team.progress[ep.id].done ? Math.round(episodeRatio(team, ep) * 3 * 2) / 2 : 0), 0);
  v.sterne = Math.round((epStars + reviewStars) * 10) / 10;
  return v;
}
function episodeScore(team, ep) {
  const max = ep.tasks.reduce((n, t) => n + t.points, 0);
  const pr = team.progress[ep.id]; if (!pr) return { points: 0, max, pending: 0 };
  let points = 0, pending = 0;
  for (const t of ep.tasks) {
    const a = pr.answers[t.id]; if (!a) continue;
    const r = answerRatio(t, a);
    if (r === null) { pending += t.points; continue; }
    points += r * t.points;
  }
  return { points: Math.round(points * 10) / 10, max, pending };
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
  return { id: team.id, name: team.name, color: team.color, code: team.code, members, values: computeValues(team), badges: badgesOf(team), training: trainingStats(team), complete: allDone(team), doneCount: doneEpisodes(team).length,
    episodes: EPISODES.map(ep => ({ id: ep.id, done: !!(team.progress[ep.id] && team.progress[ep.id].done), answered: team.progress[ep.id] ? Object.keys(team.progress[ep.id].answers).length : 0, score: episodeScore(team, ep) })) };
}

function ranking(classId) {
  const teams = db.teams.filter(t => t.classId === classId);
  const eps = EPISODES.filter(e => e.ready).map(ep => {
    const done = teams.filter(t => t.progress[ep.id] && t.progress[ep.id].done).map(t => { const s = episodeScore(t, ep); return { team: t.name, color: t.color, points: s.points, max: s.max }; }).sort((a, b) => b.points - a.points);
    return { id: ep.id, nr: ep.nr, title: ep.title, done };
  });
  const total = teams.map(t => { const v = computeValues(t); return { team: t.name, color: t.color, sterne: v.sterne, zufriedenheit: v.zufriedenheit, kasse: v.kasse, tage: v.tage, filialen: 1 + EPISODES.filter(e => t.progress[e.id] && t.progress[e.id].done).length }; })
    .sort((a, b) => b.sterne - a.sterne || b.kasse - a.kasse);
  const training = teams.filter(t => t.training && t.training.count).map(t => ({ team: t.name, color: t.color, ...trainingStats(t) })).sort((a, b) => b.points - a.points);
  return { episodes: eps, total, training };
}

// ---------- Freigabe der Episoden je Klasse ----------
// cls.release = { eps: ['ep1', …] freigegebene Episoden, seq: true = nur nacheinander }
function releaseOf(cls) {
  const r = (cls && cls.release) || {};
  return { eps: Array.isArray(r.eps) ? r.eps : EPISODES.filter(e => e.ready).map(e => e.id), seq: r.seq !== false };
}
function accessOf(team, cls, ep) {
  if (!ep.ready) return { ok: false, reason: 'Kommt bald' };
  const started = team && team.progress[ep.id] && Object.keys(team.progress[ep.id].answers).length;
  if (started) return { ok: true };                        // begonnene Episoden bleiben immer offen
  const r = releaseOf(cls);
  if (!r.eps.includes(ep.id)) return { ok: false, reason: 'Noch nicht freigegeben' };
  if (r.seq && team) {
    const prev = EPISODES.filter(e => e.ready && e.nr < ep.nr).pop();
    if (prev && !(team.progress[prev.id] && team.progress[prev.id].done)) return { ok: false, reason: `Erst Episode ${prev.nr} abschließen` };
  }
  return { ok: true };
}

// ---------- Endlosmodus ----------
const doneEpisodes = team => EPISODES.filter(e => e.ready && team.progress[e.id] && team.progress[e.id].done).map(e => e.id);
const trainingOf = team => (team.training = team.training || { points: 0, count: 0, correct: 0, current: null, history: [] });
function trainingTaskObj(cur) {
  if (!cur) return null;
  if (cur.kind === 'gen') return cur.data;
  const ep = episodeOf(cur.ep); const base = ep && ep.tasks.find(t => t.id === cur.task); if (!base) return null;
  return Object.assign({}, taskWithSeed(base, cur.seed), { id: 'w' + cur.seed, points: 3, title: `Wiederholung Ep. ${ep.nr}: ${base.title}` });
}
function trainingStats(team) { const tr = trainingOf(team); return { points: Math.round(tr.points * 10) / 10, count: tr.count, correct: tr.correct }; }

// ---------- Urkunden ----------
const allDone = team => EPISODES.filter(e => e.ready).every(e => team.progress[e.id] && team.progress[e.id].done);
function urkundeOf(team) {
  const cls = db.classes.find(c => c.id === team.classId);
  const rk = ranking(team.classId).total; const pos = rk.findIndex(r => r.team === team.name) + 1;
  const v = computeValues(team);
  const pts = EPISODES.filter(e => e.ready).reduce((a, e) => { const s = episodeScore(team, e); return { p: a.p + s.points, m: a.m + s.max }; }, { p: 0, m: 0 });
  const wins = ranking(team.classId).episodes.filter(e => e.done[0] && e.done[0].team === team.name).length;
  return { team: team.name, color: team.color, members: db.users.filter(u => u.teamId === team.id).map(u => `${u.first} ${u.last}`), klasse: cls ? `${cls.name} (${cls.year})` : '',
    platz: pos, teams: rk.length, sieger: pos === 1, complete: allDone(team), values: v, punkte: Math.round(pts.p * 10) / 10, max: pts.m, ausschreibungen: wins,
    filialen: 1 + doneEpisodes(team).length, badges: badgesOf(team), training: trainingStats(team), datum: new Date().toLocaleDateString('de-DE', { timeZone: 'Europe/Berlin' }) };
}

// ---------- Auswertung für Lehrkräfte ----------
function classReport(cls) {
  const teams = db.teams.filter(t => t.classId === cls.id);
  const users = db.users.filter(u => u.classId === cls.id);
  const episodes = EPISODES.filter(e => e.ready).map(ep => ({
    id: ep.id, nr: ep.nr, title: ep.title, kapitel: ep.kapitel,
    tasks: ep.tasks.map(t => {
      const rs = teams.map(tm => answerRatio(t, tm.progress[ep.id] && tm.progress[ep.id].answers[t.id])).filter(r => typeof r === 'number');
      return { id: t.id, title: t.title, type: t.type, points: t.points, avg: rs.length ? Math.round(rs.reduce((a, b) => a + b, 0) / rs.length * 100) : null, n: rs.length };
    })
  }));
  const matrix = teams.map(tm => ({
    id: tm.id, name: tm.name, color: tm.color, code: tm.code,
    members: users.filter(u => u.teamId === tm.id).map(u => `${u.first} ${u.last}`),
    values: computeValues(tm), training: trainingStats(tm),
    episodes: episodes.map(e => {
      const ep = episodeOf(e.id); const pr = tm.progress[ep.id];
      return { id: ep.id, score: episodeScore(tm, ep), done: !!(pr && pr.done), cells: ep.tasks.map(t => { const a = pr && pr.answers[t.id]; if (!a) return null; const r = answerRatio(t, a); return r === null ? 'wait' : Math.round(r * 100); }) };
    })
  }));
  const students = users.map(u => {
    let abgaben = 0, gutachten = 0;
    for (const tm of teams) for (const pr of Object.values(tm.progress)) for (const a of Object.values(pr.answers)) if (a.byId === u.id) abgaben++;
    for (const s of db.submissions) gutachten += s.reviews.filter(r => r.byId === u.id).length;
    let training = 0; for (const tm of teams) for (const h of (tm.training && tm.training.history) || []) if (h.byId === u.id) training++;
    const tm = teamOf(u);
    return { id: u.id, name: `${u.first} ${u.last}`, login: u.login, team: tm ? tm.name : '–', abgaben, gutachten, training, created: u.created };
  });
  return { class: classInfo(cls), episodes, matrix, students, ranking: ranking(cls.id) };
}
function classInfo(c) {
  const owner = db.teachers.find(t => t.id === c.ownerId);
  return { id: c.id, name: c.name, year: c.year, code: c.code, owner: owner ? owner.name : '?', ownerId: c.ownerId, teacherIds: c.teacherIds || [],
    teachers: (c.teacherIds || []).map(tid => (db.teachers.find(t => t.id === tid) || {}).name).filter(Boolean),
    users: db.users.filter(u => u.classId === c.id).length, teams: db.teams.filter(t => t.classId === c.id).length, release: releaseOf(c),
    episodes: EPISODES.filter(e => e.ready).map(e => ({ id: e.id, nr: e.nr, title: e.title, kapitel: e.kapitel })) };
}
function teamDetail(tm) {
  return {
    team: { id: tm.id, name: tm.name, color: tm.color, code: tm.code, members: db.users.filter(u => u.teamId === tm.id).map(u => `${u.first} ${u.last}`), values: computeValues(tm) },
    episodes: EPISODES.filter(e => e.ready).map(ep => {
      const pr = tm.progress[ep.id] || { answers: {} };
      return { id: ep.id, nr: ep.nr, title: ep.title, score: episodeScore(tm, ep), tasks: ep.tasks.map(base => {
        const t = taskFor(tm, ep, base); const a = pr.answers[base.id];
        const out = { id: base.id, title: t.title, type: t.type, points: t.points, question: t.question };
        if (!a) return out;
        const r = answerRatio(t, a);
        out.answer = { ratio: r, points: r === null ? null : Math.round(r * t.points * 10) / 10, by: a.by, at: a.at, given: describeAnswer(t, a), solution: a.solution, feedback: a.feedback };
        if (t.type === 'text') {
          const s = db.submissions.find(x => x.id === a.submissionId);
          if (s) out.answer.submission = { id: s.id, text: s.text, checklist: t.checklist, teacherRatio: s.teacherRatio, teacherChecks: s.teacherChecks, reviews: s.reviews.map(rv => ({ team: (db.teams.find(x => x.id === rv.teamId) || {}).name, by: rv.by, checks: rv.checks, comment: rv.comment })) };
        }
        return out;
      }) };
    })
  };
}
function describeAnswer(t, a) {
  const p = a.payload || {};
  try {
    if (t.type === 'mc' || t.type === 'decision') return [].concat(p.choice).map(i => t.options[i] && t.options[i].text).filter(Boolean);
    if (t.type === 'interview') return (p.choice || []).map(i => t.options[i] && `${t.options[i].who}: ${t.options[i].text}`);
    if (t.type === 'order') return (p.order || []).map((i, k) => `${k + 1}. ${t.steps[t.shuffled[i]]}`);
    if (t.type === 'match') return t.items.map((it, i) => `${it.text} → ${(p.answers || [])[i] || '–'}${(p.answers || [])[i] === it.answer ? ' ✓' : ' ✗'}`);
    if (t.type === 'number') return [`${p.value} ${t.unit || ''}`];
    if (t.type === 'gantt') return t.activities.map(x => `${x.id}: Tag ${p.starts[x.id]}–${p.starts[x.id] + x.dur - 1}`);
    if (t.type === 'text') return [];
    if (t.type === 'select') { const o = t.options[p.choice]; return o ? [`${o.name} – ${o.price} €`] : []; }
    if (t.type === 'konfig') return (a.extra && a.extra.parts || []).concat(a.extra ? [`Summe: ${a.extra.total} €`] : []);
  } catch (e) { /* ignorieren */ }
  return [JSON.stringify(p)];
}
function resultRows(cls) {
  const rows = [];
  for (const tm of db.teams.filter(t => t.classId === cls.id)) {
    const members = db.users.filter(u => u.teamId === tm.id).map(u => `${u.first} ${u.last}`).join(', ');
    for (const ep of EPISODES.filter(e => e.ready)) {
      const pr = tm.progress[ep.id];
      for (const base of ep.tasks) {
        const a = pr && pr.answers[base.id]; const r = a ? answerRatio(base, a) : undefined;
        rows.push([tm.name, members, ep.nr, base.title, base.points, a ? (r === null ? 'in Begutachtung' : String(Math.round(r * base.points * 10) / 10).replace('.', ',')) : '', a ? a.by : '', a ? new Date(a.at).toLocaleString('de-DE', { timeZone: 'Europe/Berlin' }) : '']);
      }
    }
  }
  return rows;
}

// ---------- API: Lehrkräfte ----------
async function teacherApi(req, res, p, m) {
  if (p === '/t/login' && m === 'POST') {
    const b = await readBody(req);
    const t = db.teachers.find(x => x.login === norm(b.login));
    if (!t || !checkPw(String(b.password || ''), t)) return send(res, 400, { error: 'Benutzername oder Passwort falsch.' });
    return send(res, 200, { ok: true }, newSession('tsid', { teacherId: t.id }));
  }
  if (p === '/t/logout' && m === 'POST') return endSession(req, res, 'tsid');
  const s = sessionOf(req, 'tsid');
  const me = s && db.teachers.find(t => t.id === s.teacherId);
  if (!me) return send(res, 401, { error: 'Bitte als Lehrkraft anmelden.' });
  const visible = c => me.admin || c.ownerId === me.id || (c.teacherIds || []).includes(me.id);
  const canManage = c => visible(c);                    // alle zugeordneten Lehrkräfte sind gleichberechtigt
  const canDelete = c => me.admin || c.ownerId === me.id; // Löschen nur durch anlegende Lehrkraft oder Admin
  const cleanTids = (list, ownerId) => [...new Set((Array.isArray(list) ? list : []).filter(tid => tid !== ownerId && db.teachers.some(t => t.id === tid)))];

  if (p === '/t/me') return send(res, 200, { id: me.id, name: me.name, login: me.login, admin: !!me.admin, defaultPw: me.login === 'admin' && checkPw(ADMIN_PASSWORD, me) && ADMIN_PASSWORD === 'bitte-aendern' });
  if (p === '/t/password' && m === 'POST') {
    const b = await readBody(req);
    if (!checkPw(String(b.old || ''), me)) return send(res, 400, { error: 'Altes Passwort stimmt nicht.' });
    if (String(b.new || '').length < 6) return send(res, 400, { error: 'Neues Passwort ab 6 Zeichen.' });
    Object.assign(me, hashPw(String(b.new))); save();
    return send(res, 200, { ok: true });
  }
  if (p === '/t/katalog' && m === 'GET') return send(res, 200, MB.status());
  if (p === '/t/katalog/refresh' && m === 'POST') { await MB.refresh(); return send(res, 200, MB.status()); }
  if (p === '/t/teachers' && m === 'GET') return send(res, 200, db.teachers.map(t => ({ id: t.id, name: t.name, login: me.admin ? t.login : undefined, admin: !!t.admin, classes: db.classes.filter(c => c.ownerId === t.id || (c.teacherIds || []).includes(t.id)).length,
    classNames: db.classes.filter(c => c.ownerId === t.id || (c.teacherIds || []).includes(t.id)).filter(visible).map(c => c.name + ' ' + c.year) })));
  if (p === '/t/teachers' && m === 'POST') {
    if (!me.admin) return send(res, 403, { error: 'Nur Administratoren legen Lehrkräfte an.' });
    const b = await readBody(req);
    const name = String(b.name || '').trim(), login = norm(b.login), pw = String(b.password || '');
    if (!name || login.length < 2 || pw.length < 6) return send(res, 400, { error: 'Name, Benutzername (ab 2) und Passwort (ab 6 Zeichen) angeben.' });
    if (db.teachers.some(t => t.login === login)) return send(res, 400, { error: 'Diesen Benutzernamen gibt es schon.' });
    if (db.teachers.some(t => norm(t.name) === norm(name))) return send(res, 400, { error: 'Eine Lehrkraft mit diesem Namen gibt es schon.' });
    db.teachers.push(Object.assign({ id: id(), name, login, admin: !!b.admin, created: Date.now() }, hashPw(pw))); save();
    return send(res, 200, { ok: true });
  }
  let mm = p.match(/^\/t\/teachers\/(\w+)\/(password|delete|admin)$/);
  if (mm && m === 'POST') {
    if (!me.admin) return send(res, 403, { error: 'Nur für Administratoren.' });
    const t = db.teachers.find(x => x.id === mm[1]); if (!t) return send(res, 404, { error: 'Lehrkraft nicht gefunden.' });
    const b = await readBody(req);
    if (mm[2] === 'password') { if (String(b.password || '').length < 6) return send(res, 400, { error: 'Passwort ab 6 Zeichen.' }); Object.assign(t, hashPw(String(b.password))); }
    if (mm[2] === 'admin') { if (t.id === me.id) return send(res, 400, { error: 'Eigene Rechte nicht änderbar.' }); t.admin = !t.admin; }
    if (mm[2] === 'delete') {
      if (t.id === me.id) return send(res, 400, { error: 'Du kannst dich nicht selbst löschen.' });
      db.classes.forEach(c => { if (c.ownerId === t.id) c.ownerId = me.id; c.teacherIds = (c.teacherIds || []).filter(x => x !== t.id); });
      db.teachers = db.teachers.filter(x => x.id !== t.id);
      for (const [k, v] of Object.entries(db.sessions)) if (v.teacherId === t.id) delete db.sessions[k];
    }
    save(); return send(res, 200, { ok: true });
  }

  if (p === '/t/classes' && m === 'GET') return send(res, 200, db.classes.filter(visible).map(classInfo));
  if (p === '/t/classes' && m === 'POST') {
    const b = await readBody(req);
    const name = String(b.name || '').trim(), year = String(b.year || '').trim();
    if (!name || !/^\d{4}\/\d{4}$/.test(year)) return send(res, 400, { error: 'Klassenname und Schuljahr (z. B. 2026/2027) angeben.' });
    if (db.classes.some(c => norm(c.name) === norm(name) && c.year === year)) return send(res, 400, { error: 'Diese Klasse gibt es in dem Schuljahr schon. Lass dich von einer zugeordneten Lehrkraft eintragen.' });
    const c = { id: id(), name, year, code: code(), ownerId: me.id, teacherIds: cleanTids(b.teacherIds, me.id) }; db.classes.push(c); save();
    return send(res, 200, classInfo(c));
  }

  mm = p.match(/^\/t\/class\/(\w+)(?:\/(.+))?$/);
  if (!mm) return send(res, 404, { error: 'Unbekannte Anfrage.' });
  const cls = db.classes.find(c => c.id === mm[1]);
  if (!cls || !visible(cls)) return send(res, 404, { error: 'Klasse nicht gefunden.' });
  const sub = mm[2] || '';

  if (!sub && m === 'GET') return send(res, 200, classReport(cls));
  if (sub === 'teachers' && m === 'POST') {
    const b = await readBody(req);
    cls.teacherIds = cleanTids(b.teacherIds, cls.ownerId);
    if (!me.admin && cls.ownerId !== me.id && !cls.teacherIds.includes(me.id)) cls.teacherIds.push(me.id); // sich nicht versehentlich selbst aussperren
    save();
    return send(res, 200, classInfo(cls));
  }
  if (sub === 'rename' && m === 'POST') {
    if (!canManage(cls)) return send(res, 403, { error: 'Keine Berechtigung.' });
    const b = await readBody(req); const name = String(b.name || '').trim(), year = String(b.year || cls.year).trim();
    if (!name) return send(res, 400, { error: 'Name fehlt.' });
    if (db.classes.some(c => c.id !== cls.id && norm(c.name) === norm(name) && c.year === year)) return send(res, 400, { error: 'Diese Klasse gibt es schon.' });
    cls.name = name; cls.year = year; save(); return send(res, 200, classInfo(cls));
  }
  if (sub === 'release' && m === 'POST') {
    const b = await readBody(req);
    const ready = EPISODES.filter(e => e.ready).map(e => e.id);
    cls.release = { eps: (Array.isArray(b.eps) ? b.eps : []).filter(x => ready.includes(x)), seq: b.seq !== false };
    save(); return send(res, 200, classInfo(cls));
  }
  if (sub === 'newcode' && m === 'POST') { cls.code = code(); save(); return send(res, 200, classInfo(cls)); }
  if (sub === 'delete' && m === 'POST') {
    if (!canDelete(cls)) return send(res, 403, { error: 'Keine Berechtigung.' });
    const tIds = db.teams.filter(t => t.classId === cls.id).map(t => t.id);
    db.submissions = db.submissions.filter(s => s.classId !== cls.id);
    db.teams = db.teams.filter(t => t.classId !== cls.id);
    const uIds = db.users.filter(u => u.classId === cls.id).map(u => u.id);
    db.users = db.users.filter(u => u.classId !== cls.id);
    for (const [k, v] of Object.entries(db.sessions)) if (uIds.includes(v.userId)) delete db.sessions[k];
    db.classes = db.classes.filter(c => c.id !== cls.id); save();
    return send(res, 200, { ok: true, removedTeams: tIds.length });
  }
  if (sub === 'urkunden' && m === 'GET') return send(res, 200, { klasse: `${cls.name} (${cls.year})`, urkunden: db.teams.filter(t => t.classId === cls.id).map(urkundeOf) });
  if (sub === 'export/results') return sendCsv(res, `ergebnisse-${cls.name}.csv`, ['Firma', 'Mitglieder', 'Episode', 'Aufgabe', 'Max. Punkte', 'Punkte', 'Abgegeben von', 'Zeitpunkt'], resultRows(cls));
  if (sub === 'export/texts') {
    const rows = db.submissions.filter(sb => sb.classId === cls.id).map(sb => {
      const t = db.teams.find(x => x.id === sb.teamId); const ep = episodeOf(sb.ep); const task = ep && ep.tasks.find(x => x.id === sb.taskId);
      const r = textRatio(sb);
      return [t ? t.name : '?', ep ? ep.nr : '?', task ? task.title : sb.taskId, sb.text, sb.reviews.length, typeof sb.teacherRatio === 'number' ? 'Lehrkraft' : 'Gutachten', r === null ? '' : String(Math.round(r * task.points * 10) / 10).replace('.', ','), new Date(sb.at).toLocaleString('de-DE', { timeZone: 'Europe/Berlin' })];
    });
    return sendCsv(res, `freitexte-${cls.name}.csv`, ['Firma', 'Episode', 'Aufgabe', 'Text', 'Gutachten', 'Bewertet durch', 'Punkte', 'Abgegeben'], rows);
  }
  let m2 = sub.match(/^team\/(\w+)(?:\/(reset|delete))?$/);
  if (m2) {
    const tm = db.teams.find(t => t.id === m2[1] && t.classId === cls.id); if (!tm) return send(res, 404, { error: 'Firma nicht gefunden.' });
    if (!m2[2] && m === 'GET') return send(res, 200, teamDetail(tm));
    if (m2[2] === 'reset' && m === 'POST') {
      const b = await readBody(req); const pr = tm.progress[b.ep];
      if (!pr || !pr.answers[b.task]) return send(res, 400, { error: 'Keine Abgabe vorhanden.' });
      const a = pr.answers[b.task];
      if (a.submissionId) db.submissions = db.submissions.filter(s => s.id !== a.submissionId);
      delete pr.answers[b.task]; pr.done = false; delete pr.doneAt; save();
      return send(res, 200, { ok: true });
    }
    if (m2[2] === 'delete' && m === 'POST') {
      db.users.forEach(u => { if (u.teamId === tm.id) u.teamId = null; });
      db.submissions = db.submissions.filter(s => s.teamId !== tm.id);
      db.submissions.forEach(s => { s.reviews = s.reviews.filter(r => r.teamId !== tm.id); });
      db.teams = db.teams.filter(t => t.id !== tm.id); save();
      return send(res, 200, { ok: true });
    }
  }
  m2 = sub.match(/^submission\/(\w+)\/grade$/);
  if (m2 && m === 'POST') {
    const sb = db.submissions.find(s => s.id === m2[1] && s.classId === cls.id); if (!sb) return send(res, 404, { error: 'Abgabe nicht gefunden.' });
    const b = await readBody(req);
    if (b.clear) { delete sb.teacherRatio; delete sb.teacherChecks; }
    else {
      const task = episodeOf(sb.ep).tasks.find(x => x.id === sb.taskId);
      const checks = task.checklist.map((_, i) => !!(b.checks && b.checks[i]));
      sb.teacherChecks = checks; sb.teacherRatio = checks.filter(Boolean).length / checks.length; sb.teacherBy = me.name;
    }
    save(); return send(res, 200, { ok: true });
  }
  m2 = sub.match(/^user\/(\w+)\/(password|kick|delete)$/);
  if (m2 && m === 'POST') {
    const u = db.users.find(x => x.id === m2[1] && x.classId === cls.id); if (!u) return send(res, 404, { error: 'Schüler nicht gefunden.' });
    const b = await readBody(req);
    if (m2[2] === 'password') { if (String(b.password || '').length < 4) return send(res, 400, { error: 'Passwort ab 4 Zeichen.' }); Object.assign(u, hashPw(String(b.password))); }
    if (m2[2] === 'kick') u.teamId = null;
    if (m2[2] === 'delete') { db.users = db.users.filter(x => x.id !== u.id); for (const [k, v] of Object.entries(db.sessions)) if (v.userId === u.id) delete db.sessions[k]; }
    save(); return send(res, 200, { ok: true });
  }
  return send(res, 404, { error: 'Unbekannte Anfrage.' });
}

// ---------- API: Schüler ----------
async function api(req, res, url) {
  const p = url.pathname.replace(/^\/api/, '');
  const m = req.method;
  if (p.startsWith('/t/')) return teacherApi(req, res, p, m);
  const s = sessionOf(req, 'sid');
  const user = s && s.userId ? db.users.find(u => u.id === s.userId) : null;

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
    return send(res, 200, { ok: true }, newSession('sid', { userId: u.id }));
  }
  if (p === '/login' && m === 'POST') {
    const b = await readBody(req);
    const u = db.users.find(x => x.login === norm(b.login));
    if (!u || !checkPw(String(b.password || ''), u)) return send(res, 400, { error: 'Benutzername oder Passwort falsch.' });
    return send(res, 200, { ok: true }, newSession('sid', { userId: u.id }));
  }
  if (p === '/logout' && m === 'POST') return endSession(req, res, 'sid');
  if (p === '/lexikon') return send(res, 200, LEXIKON);

  if (!user) return send(res, 401, { error: 'Bitte anmelden.' });
  const cls = db.classes.find(c => c.id === user.classId);
  let team = teamOf(user);

  if (p === '/me') return send(res, 200, { user: { name: userName(user), first: user.first, class: cls ? `${cls.name} (${cls.year})` : '' }, team: team ? teamView(team) : null, episodes: EPISODES.map(e => { const a = accessOf(team, cls, e); return { id: e.id, nr: e.nr, title: e.title, kapitel: e.kapitel, teaser: e.teaser, ready: e.ready, open: a.ok, lock: a.reason }; }) });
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
  if (p === '/katalog') { const st = MB.status(); return send(res, 200, { source: st.source, version: st.version, at: st.at }); }
  if (p === '/konfig/check' && m === 'POST') {
    const b = await readBody(req); const sel = {};
    for (const k of RULES.SLOTS) if (b.sel && typeof b.sel[k] === 'string' && b.sel[k]) sel[k] = b.sel[k].slice(0, 60);
    const ev = RULES.evaluate(MB.catalog(), sel, MB.order(String(b.order || 'marios')));
    return send(res, 200, { total: ev.total, issues: ev.issues, reqs: ev.reqs, complete: ev.complete, budgetOk: ev.budgetOk, ok: ev.ok, score: RULES.autoScore(ev) });
  }

  if (!team) return send(res, 400, { error: 'Bitte zuerst ein Team gründen oder beitreten.' });

  let mm = p.match(/^\/episode\/(\w+)$/);
  if (mm && m === 'GET') {
    const ep = episodeOf(mm[1]); if (!ep || !ep.ready) return send(res, 404, { error: 'Episode noch nicht verfügbar.' });
    { const a = accessOf(team, cls, ep); if (!a.ok) return send(res, 403, { error: a.reason + '.' }); }
    const pr = team.progress[ep.id] || { answers: {} };
    const tasks = ep.tasks.map(t => {
      const tt = taskFor(team, ep, t); const a = pr.answers[t.id];
      const pub = publicTask(tt);
      if (a) {
        const r = answerRatio(tt, a);
        pub.result = { ratio: r, points: r === null ? null : Math.round(r * t.points * 10) / 10, feedback: a.feedback, solution: a.solution, payload: a.payload, by: a.by, extra: a.extra };
        if (t.type === 'text') { const sb = db.submissions.find(x => x.id === a.submissionId); pub.result.reviews = sb ? sb.reviews.length : 0; pub.result.needed = REVIEWS_NEEDED; pub.result.teacher = sb && typeof sb.teacherRatio === 'number'; }
      }
      return pub;
    });
    return send(res, 200, { id: ep.id, nr: ep.nr, title: ep.title, kapitel: ep.kapitel, intro: ep.intro, outro: ep.outro, done: !!pr.done, tasks, score: episodeScore(team, ep) });
  }
  mm = p.match(/^\/episode\/(\w+)\/answer\/(\w+)$/);
  if (mm && m === 'POST') {
    const ep = episodeOf(mm[1]); if (!ep || !ep.ready) return send(res, 404, { error: 'Episode nicht gefunden.' });
    { const a = accessOf(team, cls, ep); if (!a.ok) return send(res, 403, { error: a.reason + '.' }); }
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
        rec = { ratio: Math.round(r.ratio * 1000) / 1000, effects: r.effects, feedback: r.feedback, solution: r.solution, extra: r.extra, payload: b };
      }
    } catch (e) { return send(res, 400, { error: e.message }); }
    rec.by = userName(user); rec.byId = user.id; rec.at = Date.now();
    pr.answers[base.id] = rec;
    if (!pr.done && ep.tasks.every(x => pr.answers[x.id])) { pr.done = true; pr.doneAt = Date.now(); }
    save();
    return send(res, 200, { done: pr.done, team: teamView(team) });
  }

  // ---- Endlosmodus ----
  if (p === '/training' && m === 'GET') {
    const done = doneEpisodes(team); const tr = trainingOf(team);
    if (!done.length) return send(res, 200, { available: false, stats: trainingStats(team) });
    if (!tr.current || !trainingTaskObj(tr.current)) { tr.current = TRAINING.newTask(done, EPISODES); save(); }
    const t = trainingTaskObj(tr.current);
    return send(res, 200, { available: true, eps: done.length, stats: trainingStats(team), task: t ? publicTask(t) : null, history: tr.history.slice(-8).reverse() });
  }
  if (p === '/training/answer' && m === 'POST') {
    const tr = trainingOf(team); const t = trainingTaskObj(tr.current);
    if (!t) return send(res, 400, { error: 'Kein offener Zusatzauftrag.' });
    const b = await readBody(req); let r;
    try { r = evaluate(t, b); } catch (e) { return send(res, 400, { error: e.message }); }
    const ratio = Math.round(r.ratio * 1000) / 1000;
    tr.points += ratio * 3; tr.count++; if (ratio >= 0.999) tr.correct++;
    tr.history.push({ at: Date.now(), title: t.title, ratio, by: userName(user), byId: user.id }); if (tr.history.length > 200) tr.history.shift();
    const pub = publicTask(t); pub.result = { ratio, points: Math.round(ratio * 30) / 10, feedback: r.feedback, solution: r.solution, payload: b, by: userName(user), extra: r.extra };
    tr.current = null; save();
    return send(res, 200, { task: pub, stats: trainingStats(team) });
  }
  if (p === '/training/skip' && m === 'POST') { const tr = trainingOf(team); tr.current = null; save(); return send(res, 200, { ok: true }); }
  if (p === '/urkunde' && m === 'GET') return send(res, 200, urkundeOf(team));

  // ---- Peer-Review ----
  if (p === '/reviews' && m === 'GET') {
    const mine = db.submissions.filter(sb => sb.teamId !== team.id && sb.reviews.length < REVIEWS_NEEDED && typeof sb.teacherRatio !== 'number' && !sb.reviews.some(r => r.teamId === team.id));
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
    sb.reviews.push({ teamId: team.id, by: userName(user), byId: user.id, checks, comment, ratio: checks.filter(Boolean).length / checks.length, at: Date.now() });
    save();
    return send(res, 200, { ok: true });
  }
  if (p === '/reviews/received' && m === 'GET') {
    const list = db.submissions.filter(sb => sb.teamId === team.id).map(sb => { const ep = episodeOf(sb.ep); const t = ep.tasks.find(x => x.id === sb.taskId); return { episode: ep.nr, title: t.title, teacher: typeof sb.teacherRatio === 'number' ? { checks: sb.teacherChecks } : null, reviews: sb.reviews.map(r => ({ checks: r.checks, comment: r.comment })), checklist: t.checklist }; });
    return send(res, 200, list);
  }
  return send(res, 404, { error: 'Unbekannte Anfrage.' });
}

// ---------- Statische Dateien ----------
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.ico': 'image/x-icon', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
function serveStatic(req, res, url) {
  let f = decodeURIComponent(url.pathname);
  if (f === '/') f = '/index.html';
  if (f === '/admin' || f === '/lehrer') f = '/admin.html';
  if (f === '/urkunde') f = '/urkunde.html';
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

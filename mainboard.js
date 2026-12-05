// Verbindung zu Mainboard 3D: Gerätekatalog, Preise und Finanzierungswerte werden dort gepflegt
// (Lehrer-Ansicht → Konfigurator → Katalog) und hier regelmäßig geladen.
'use strict';
const fs = require('fs');
const path = require('path');

const URL_BASE = (process.env.MAINBOARD_URL || 'https://mainboard-3d.walinski-it.de').replace(/\/+$/, '');
const REFRESH_MIN = +(process.env.CATALOG_REFRESH_MIN || 15);
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const CACHE = path.join(DATA_DIR, 'catalog-cache.json');
const FALLBACK = path.join(__dirname, 'vendor', 'catalog-fallback.json');

let current = null;
let status = { source: 'mitgeliefert', at: null, error: null, url: URL_BASE + '/api/catalog' };

function valid(c) { return c && Array.isArray(c.parts) && Array.isArray(c.cats) && Array.isArray(c.orders); }
function loadFile(f) { try { const c = JSON.parse(fs.readFileSync(f, 'utf8')); return valid(c) ? c : null; } catch { return null; } }

// Start: zuerst die zuletzt geladene Kopie, sonst die mitgelieferte
current = loadFile(CACHE);
if (current) status = { ...status, source: 'Zwischenspeicher', at: fs.statSync(CACHE).mtimeMs };
else current = loadFile(FALLBACK);

async function refresh() {
  if (URL_BASE === 'off') return status;
  try {
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 8000);
    const r = await fetch(URL_BASE + '/api/catalog', { signal: ctrl.signal, headers: { Accept: 'application/json' } });
    clearTimeout(t);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const c = await r.json();
    if (!valid(c)) throw new Error('Antwort ist kein gültiger Katalog');
    if (!Array.isArray(c.devices) || !c.finance) throw new Error('Katalog ohne Geräte/Finanzierung – ist Mainboard 3D aktuell?');
    current = c;
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(CACHE + '.tmp', JSON.stringify(c)); fs.renameSync(CACHE + '.tmp', CACHE);
    status = { ...status, source: 'Mainboard 3D (live)', at: Date.now(), error: null };
  } catch (e) {
    status = { ...status, error: e.message, lastTry: Date.now() };
    console.warn('Katalog von Mainboard 3D nicht geladen:', e.message);
  }
  return status;
}
refresh();
setInterval(refresh, REFRESH_MIN * 60 * 1000).unref();

const catalog = () => current;
const device = id => (current.devices || []).find(d => d.id === id);
const devicesOf = cat => (current.devices || []).filter(d => d.cat === cat && d.active !== false);
const finance = () => Object.assign({ leasingFaktor: 2.9, leasingMonate: 36, mieteProzent: 4.5, daasArbeitsplatz: 59, kreditZins: 7.9 }, current.finance || {});
const order = id => current.orders.find(o => o.id === id);

module.exports = { catalog, device, devicesOf, finance, order, refresh, status: () => ({ ...status, version: current && current.version }) };

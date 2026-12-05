// Endlosmodus: Zusatzaufträge neuer Kunden mit immer neuen Zahlen
// und Wiederholungsaufgaben aus abgeschlossenen Episoden.
'use strict';

const r2 = n => Math.round(n * 100) / 100;
const eur = n => (Math.round(n * 100) / 100).toLocaleString('de-DE', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 }) + ' €';
const de = n => String(n).replace('.', ',');
const pick = (rnd, a) => a[Math.floor(rnd() * a.length)];
const int = (rnd, min, max, step = 1) => min + step * Math.floor(rnd() * ((max - min) / step + 1));
function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }

const KUNDEN = [
  { name: 'Frau Yilmaz', firma: 'Friseursalon Schnittpunkt' },
  { name: 'Herr Kovalenko', firma: 'Autowerkstatt Kovalenko' },
  { name: 'Dr. Berger', firma: 'Tierarztpraxis am Stadtpark' },
  { name: 'Frau Haas', firma: 'Bäckerei Haas' },
  { name: 'Herr Rahimi', firma: 'Gemüsehandel Rahimi' },
  { name: 'Frau Novak', firma: 'Fahrschule Novak' },
  { name: 'Herr Lindner', firma: 'Steuerbüro Lindner' },
  { name: 'Frau Okafor', firma: 'Yogastudio Atem' }
];

// Jeder Generator gehört zu einer Episode und ist erst nach deren Abschluss verfügbar.
const GENERATORS = [
  { id: 'nps', ep: 'ep1', lexikon: 'nps', title: 'Kundenumfrage auswerten', make(rnd, k) {
    const n = pick(rnd, [40, 50, 80, 100, 200]); const p = Math.round(n * (0.3 + rnd() * 0.4)); const d = Math.round(n * (0.05 + rnd() * 0.2)); const pas = n - p - d;
    const pc = x => Math.round(x / n * 1000) / 10; const nps = r2(pc(p) - pc(d));
    return { question: `${k.firma} hat ${n} Kunden befragt: ${p} gaben 9–10 Punkte, ${pas} gaben 7–8 und ${d} gaben 0–6 Punkte. Wie hoch ist der NPS?`, unit: 'Punkte', answer: nps, tolerance: 0.5,
      explain: `Promotoren ${de(pc(p))} % − Kritiker ${de(pc(d))} % = ${de(nps)}.` }; } },
  { id: 'speicher', ep: 'ep2', lexikon: 'speicher', title: 'Speicherbedarf schätzen', make(rnd, k) {
    const b = int(rnd, 20, 400, 10), kb = int(rnd, 3, 40), tage = pick(rnd, [250, 280, 300, 310]), j = pick(rnd, [6, 10]);
    const gb = r2(b * kb * tage * j / 1e6);
    return { question: `${k.firma} erfasst ${b} Vorgänge pro Arbeitstag zu je ${kb} KB, an ${tage} Tagen im Jahr. Die Daten müssen ${j} Jahre aufbewahrt werden. Wie viel Speicher in GB (1 GB = 1.000.000 KB) wird benötigt? Auf zwei Nachkommastellen.`, unit: 'GB', answer: gb, tolerance: 0.02,
      explain: `${b} × ${kb} KB × ${tage} × ${j} = ${(b * kb * tage * j).toLocaleString('de-DE')} KB = ${de(gb)} GB.` }; } },
  { id: 'leasing', ep: 'ep3', lexikon: 'finanzierung', title: 'Leasingrate berechnen', make(rnd, k) {
    const A = int(rnd, 1500, 12000, 50), lf = pick(rnd, [2.6, 2.7, 2.8, 2.9, 3.0, 3.2]), m = pick(rnd, [24, 36, 48]);
    const rate = r2(A * lf / 100);
    return { question: `${k.name} (${k.firma}) will IT für ${eur(A)} leasen. Leasingfaktor ${de(lf)} %, Laufzeit ${m} Monate. Wie hoch ist die monatliche Rate?`, unit: '€', answer: rate, tolerance: 0.05,
      explain: `${eur(A)} × ${de(lf)} ÷ 100 = ${eur(rate)} pro Monat (gesamt ${eur(r2(rate * m))}).` }; } },
  { id: 'bezug', ep: 'ep4', lexikon: 'handelskalkulation', title: 'Bezugspreis kalkulieren', make(rnd, k) {
    const L = int(rnd, 400, 9000, 10), ra = pick(rnd, [0, 5, 8, 10, 12, 15]), sk = pick(rnd, [0, 2, 3]), fr = pick(rnd, [0, 19, 29, 39, 49, 79]);
    const zep = r2(L * (1 - ra / 100)), bep = r2(zep * (1 - sk / 100)), bp = r2(bep + fr);
    return { question: `Für ${k.firma} kauft ihr Hardware zum Listenpreis von ${eur(L)}. Rabatt ${ra} %, Skonto ${sk} %, Fracht ${eur(fr)}. Wie hoch ist der Bezugspreis?`, unit: '€', answer: bp, tolerance: 0.5,
      explain: `${eur(L)} − ${ra} % = ${eur(zep)} − ${sk} % = ${eur(bep)} + ${eur(fr)} = ${eur(bp)}.` }; } },
  { id: 'verkauf', ep: 'ep4', lexikon: 'handelskalkulation', title: 'Listenverkaufspreis kalkulieren', make(rnd, k) {
    const bp = int(rnd, 300, 6000, 5), hk = pick(rnd, [15, 20, 25, 30]), g = pick(rnd, [8, 10, 12, 15]), ks = pick(rnd, [0, 2, 3]), kr = pick(rnd, [0, 5, 10]);
    const sk = r2(bp * (1 + hk / 100)), bvp = r2(sk * (1 + g / 100)), zvp = r2(bvp / (1 - ks / 100)), lvp = r2(zvp / (1 - kr / 100));
    return { question: `Bezugspreis ${eur(bp)}, Handlungskosten ${hk} %, Gewinn ${g} %, Kundenskonto ${ks} %, Kundenrabatt ${kr} % (Skonto und Rabatt im Hundert). Wie hoch ist der Listenverkaufspreis netto für ${k.firma}?`, unit: '€', answer: lvp, tolerance: 1,
      explain: `${eur(bp)} + ${hk} % = ${eur(sk)} + ${g} % = ${eur(bvp)} ÷ ${de(1 - ks / 100)} = ${eur(zvp)} ÷ ${de(1 - kr / 100)} = ${eur(lvp)}.` }; } },
  { id: 'stundensatz', ep: 'ep4', lexikon: 'stundensatz', title: 'Stundensatz kalkulieren', make(rnd) {
    const lohn = int(rnd, 32000, 56000, 400), ag = pick(rnd, [20, 21, 22]), gk = int(rnd, 18000, 45000, 1000), h = int(rnd, 1200, 1550, 50), gz = pick(rnd, [10, 12, 15, 20]);
    const lk = r2(lohn * (1 + ag / 100)), s = r2((lk + gk) / h), satz = r2(s * (1 + gz / 100));
    return { question: `Bruttolohn ${eur(lohn)} pro Jahr, Arbeitgeberanteil ${ag} %, anteilige Gemeinkosten ${eur(gk)}, ${h.toLocaleString('de-DE')} produktive Stunden, Gewinnzuschlag ${gz} %. Wie hoch ist der Stundensatz netto?`, unit: '€', answer: satz, tolerance: 0.05,
      explain: `(${eur(lk)} + ${eur(gk)}) ÷ ${h} = ${eur(s)} + ${gz} % = ${eur(satz)}.` }; } },
  { id: 'amort', ep: 'ep4', lexikon: 'roi', title: 'Amortisationsdauer', make(rnd, k) {
    const I = int(rnd, 2000, 20000, 100), nutzen = int(rnd, 120, 900, 10);
    const m = Math.round(I / nutzen * 10) / 10;
    return { question: `${k.firma} investiert ${eur(I)} in neue IT und spart dadurch ${eur(nutzen)} pro Monat. Nach wie vielen Monaten hat sich die Investition amortisiert? (eine Nachkommastelle)`, unit: 'Monate', answer: m, tolerance: 0.15,
      explain: `${eur(I)} ÷ ${eur(nutzen)} = ${de(m)} Monate.` }; } },
  { id: 'nutzwert', ep: 'ep5', lexikon: 'nutzwertanalyse', title: 'Nutzwert berechnen', make(rnd, k) {
    const ws = pick(rnd, [[40, 30, 20, 10], [35, 25, 25, 15], [50, 20, 20, 10], [30, 30, 25, 15]]); const krit = ['Preis', 'Lieferzeit', 'Service', 'Zuverlässigkeit'];
    const pts = ws.map(() => int(rnd, 2, 10)); const nw = r2(ws.reduce((a, w, i) => a + w / 100 * pts[i], 0));
    return { question: `Ein Lieferant für ${k.firma} wird bewertet: ${krit.map((c, i) => `${c} (${ws[i]} %): ${pts[i]} Punkte`).join(', ')}. Wie hoch ist der Nutzwert?`, unit: 'Punkte', answer: nw, tolerance: 0.01,
      explain: ws.map((w, i) => `${de(w / 100)} × ${pts[i]}`).join(' + ') + ` = ${de(nw)}.` }; } },
  { id: 'risiko', ep: 'ep6', lexikon: 'risikoanalyse', title: 'Schadenserwartungswert', make(rnd, k) {
    const p = pick(rnd, [2, 5, 8, 10, 15, 20, 25]), sch = int(rnd, 500, 30000, 100);
    const e = r2(p / 100 * sch);
    return { question: `Bei ${k.firma} liegt die Wahrscheinlichkeit für einen Ausfall des Servers bei ${p} % pro Jahr. Der Schaden beträgt ${eur(sch)}. Wie hoch ist der jährliche Schadenserwartungswert?`, unit: '€', answer: e, tolerance: 0.5,
      explain: `${p} % × ${eur(sch)} = ${eur(e)}.` }; } }
];

const REUSE_TYPES = ['mc', 'match', 'order', 'gantt'];

/** Neuen Zusatzauftrag für ein Team erzeugen (doneEps = abgeschlossene Episoden-IDs) */
function newTask(doneEps, episodes) {
  const seed = (Math.random() * 4294967296) >>> 0; const rnd = rng(seed);
  const gens = GENERATORS.filter(g => doneEps.includes(g.ep));
  const reuse = episodes.filter(e => doneEps.includes(e.id)).flatMap(e => e.tasks.filter(t => REUSE_TYPES.includes(t.type) && !t.live).map(t => ({ ep: e.id, task: t.id })));
  if (!gens.length && !reuse.length) return null;
  const useGen = gens.length && (!reuse.length || rnd() < 0.6);
  if (useGen) {
    const g = pick(rnd, gens); const k = pick(rnd, KUNDEN);
    const d = g.make(rnd, k);
    return { kind: 'gen', seed, gen: g.id, ep: g.ep, data: Object.assign({ id: 'z' + seed, type: 'number', points: 3, title: `Zusatzauftrag: ${g.title}`, lexikon: g.lexikon,
      scene: [{ who: k.name, text: `Hallo! Hier ist ${k.name} von ${k.firma}. Mario hat euch empfohlen – könnt ihr mir kurz helfen?` }] }, d) };
  }
  const r = pick(rnd, reuse);
  return { kind: 'task', seed, ep: r.ep, task: r.task };
}

module.exports = { newTask, GENERATORS };

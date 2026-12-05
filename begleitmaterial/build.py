"""Baut Arbeitsblatt + Präsentation aus einer Inhalts-Beschreibung (SPEC)."""
import random, re, math
from lib import Arbeitsblatt, Praesentation, textbox, hline, solution, inch, cm, DARK, ORANGE, LIGHT, RED
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR

GREY = RGBColor(0x40, 0x40, 0x40)
LETTERS = 'abcdefghijklmnop'


def est_h(text, width_cm=17.9, size=14):
    plain = re.sub(r'\*\*', '', text)
    cpl = width_cm * 4.4 * 14 / size          # Zeichen pro Zeile (Calibri)
    lines = max(1, math.ceil(len(plain) / cpl))
    return lines * 0.62 * size / 14 + 0.25


def order_items(steps, seed):
    idx = list(range(len(steps))); rnd = random.Random(seed)
    while True:
        rnd.shuffle(idx)
        if sum(1 for i, v in enumerate(idx) if i == v) <= 1: break
    return [(steps[i], str(i + 1)) for i in idx]


# ================================================================ Arbeitsblatt
def ab_blocks(ab, s, blocks, y, tag):
    n = 0
    for b in blocks:
        kind = b[0]; n += 1
        if kind == 'text':
            h = b[2] if len(b) > 2 else est_h(b[1])
            ab.text(s, y, b[1], h=h); y += h + 0.1
        elif kind == 'space':
            y += b[1]
        elif kind == 'lines':
            y = ab.lines(s, y, b[1], f'Lösung {tag}{n}')
        elif kind in ('qa', 'order'):
            items = b[1] if kind == 'qa' else order_items(b[1], b[2] if len(b) > 2 else n)
            opt = (b[2] if kind == 'qa' and len(b) > 2 else {}) or {}
            if kind == 'order': opt = {'lw': 15.6, 'ax': 16.9, 'aw': 1.9}
            lw, ax, aw = opt.get('lw', 11.3), opt.get('ax', 12.6), opt.get('aw', 6.2)
            for i, (q, a) in enumerate(items):
                label = f'{LETTERS[i]}) {q}'
                h = max(0.8, est_h(label, lw) - 0.15)
                textbox(s, 1.3, y, lw, h, label)
                hline(s, ax, y + 0.75, aw)
                sb = solution(s, ax + 0.1, y + 0.1, aw - 0.2, a, f'Lösung {tag}{n} {LETTERS[i]})')
                if kind == 'order': sb.text_frame.paragraphs[0].alignment = PP_ALIGN.CENTER
                y += max(1.0, h + 0.2)
        elif kind == 'grid':
            cols, rows, sol = b[1], b[2], b[3]
            x = 0.9
            xs = []
            for title, w in cols:
                xs.append((x, w)); textbox(s, x, y, w, 0.7, title, bold=True, inset=0); x += w
            hline(s, 0.9, y + 0.72, x - 0.9); y += 0.8
            for r, row in enumerate(rows):
                hmax = max(0.75, max(est_h(str(c), w - 0.1) - 0.2 for c, (xx, w) in zip(row, xs)))
                for c, ((xx, w), val) in enumerate(zip(xs, row)):
                    if (r, c) in sol:
                        sb = solution(s, xx, y, w - 0.15, val, f'Lösung {tag}{n} {r + 1}.{c + 1}', h=hmax - 0.1)
                        sb.text_frame.vertical_anchor = MSO_ANCHOR.TOP
                    else:
                        textbox(s, xx, y, w - 0.1, hmax, val, inset=0, bold=str(val).startswith('='))
                hline(s, 0.9, y + hmax, x - 0.9); y += hmax + 0.08
            y += 0.2
    return y


def build_ab(spec, tpl, path):
    ab = Arbeitsblatt(tpl)
    s = ab.page(); ab.head(s, 'Kundenprojekt', spec['head'][0], spec.get('head_short', spec['head'][1]))
    y = ab_blocks(ab, s, spec['p1'], 2.1, 'A')
    if y > 25.2: print('WARNUNG Seite 1 zu voll', y)
    ab.text(s, 25.3, spec.get('p1_end', 'Löse danach die **Übungen** auf Seite 3 und die **Handlungsaufgabe** auf Seite 4.'), h=1.3)
    s = ab.page(); ab.info(s, spec['info'])
    s = ab.page()
    y = ab.zuordnung(s, 0.1, spec['zuordnung'], spec['wort1'])
    y = ab.wahrfalsch(s, y + 0.3, spec['wf'], spec['wort2'])
    textbox(s, 0.9, y + 0.3, 18.0, 0.8, '**Gib** die Kurzantwort:'); y += 1.3
    for i, (q, a) in enumerate(spec['kurz'], 1):
        y = ab.qa(s, y, q, a, f'Lösung Kurzantwort {i}', lx=1.3, lw=8.8, ax=10.2, aw=8.6)
    if y > 26.8: print('WARNUNG Seite 3 zu voll', y)
    s = ab.page()
    y = ab_blocks(ab, s, spec['p4'], 0.3, 'B')
    if y > 26.8: print('WARNUNG Seite 4 zu voll', y)
    ab.save(path)


# ================================================================ Präsentation
def boxes_right(pr, s, boxes, cols=2):
    if not boxes: return
    w = 6.2 if cols == 1 else 3.0; gap = 0.2
    rows = math.ceil(len(boxes) / cols)
    h = min(1.0, (4.6 - (rows - 1) * gap) / rows)
    for i, bx in enumerate(boxes):
        t, sub, st = (list(bx) + ['', 'dark'])[:3]
        r, c = divmod(i, cols)
        pr.box(s, 6.75 + c * (w + gap), 1.7 + r * (h + gap), w, h, t, sub, st, size=16 if h >= 0.8 else 14)


def ppt_exercises(pr, blocks, title_prefix=''):
    """Übungsfolien aus den Arbeitsblatt-Blöcken (Lösungen per Klick)."""
    head = ''
    for n, b in enumerate(blocks, 1):
        kind = b[0]
        if kind == 'text':
            head = b[1]; continue
        if kind == 'space': continue
        if kind in ('qa', 'order'):
            items = b[1] if kind == 'qa' else order_items(b[1], b[2] if len(b) > 2 else n)
            for part in range(0, len(items), 8):
                chunk = items[part:part + 8]
                s = pr.slide(); hb = textbox(s, 0.37, 1.4, 12.6, 0.8, head, size=20, unit=inch)
                step = 0.55 if len(chunk) <= 6 else 0.48
                size = 18 if len(chunk) <= 6 else 16
                if kind == 'order':
                    sols = [pr.qa(s, 2.3 + i * step, f'{LETTERS[part + i]}) {q}', a, lw=10.8, ax=11.4, aw=1.4, size=size) for i, (q, a) in enumerate(chunk)]
                else:
                    sols = [pr.qa(s, 2.3 + i * step, f'{LETTERS[part + i]}) {q}', a, lw=7.0, ax=7.6, aw=5.3, size=size) for i, (q, a) in enumerate(chunk)]
                pr.animate(s, sols)
        elif kind == 'lines':
            s = pr.slide(); textbox(s, 0.37, 1.4, 12.6, 0.8, head, size=20, unit=inch)
            sols = []
            for i, a in enumerate(b[1]):
                hline(s, 0.67, 2.75 + i * 0.6, 12.0, unit=inch)
                sols.append(pr.red(s, 0.72, 2.35 + i * 0.6, 11.9, 0.38, a, size=18))
            pr.animate(s, sols)
        elif kind == 'grid':
            cols, rows, sol = b[1], b[2], b[3]
            s = pr.slide(); textbox(s, 0.37, 1.4, 12.6, 0.8, head, size=20, unit=inch)
            total = sum(w for _, w in cols); scale = 12.4 / total
            rh = min(0.42, 4.2 / (len(rows) + 1)); size = 14 if rh >= 0.36 else 12
            x = 0.5; xs = []
            y = 2.3
            for t, w in cols:
                xs.append((x, w * scale)); textbox(s, x, y, w * scale, rh, t, size=size, bold=True, unit=inch, inset=0); x += w * scale
            hline(s, 0.5, y + rh, x - 0.5, unit=inch); y += rh + 0.04
            sols = []
            for r, row in enumerate(rows):
                for c, ((xx, w), val) in enumerate(zip(xs, row)):
                    if (r, c) in sol:
                        rb = pr.red(s, xx, y, w - 0.05, rh, val, size=size); rb.text_frame.vertical_anchor = MSO_ANCHOR.TOP; sols.append(rb)
                    else: textbox(s, xx, y, w - 0.05, rh, val, size=size, unit=inch, inset=0, bold=str(val).startswith('='))
                hline(s, 0.5, y + rh, x - 0.5, unit=inch); y += rh + 0.02
            pr.animate(s, sols)


def build_ppt(spec, tpl, path):
    pr = Praesentation(tpl)
    pr.set_title(['Lernfeld 2', 'Arbeitsplätze nach Kundenwunsch ausstatten'], f'Kundenprojekt – {spec["head"][0]}: {spec["head"][1]}')
    pr.set_dialog(f'Kundenprojekt: {spec["head"][1]}', spec['dialog'], spec['fragen'])
    for sl in spec['slides']:
        s = pr.slide()
        pr.bullets(s, sl['heading'], sl['items'])
        boxes_right(pr, s, sl.get('boxes', []), sl.get('cols', 2))
        if sl.get('note'):
            textbox(s, 6.75, 6.1, 6.2, 0.5, sl['note'], size=13, unit=inch, color=GREY)
    ppt_exercises(pr, spec['p1'])
    # Zuordnung
    s = pr.slide(); pr.heading(s, '**Ordne** jedem Begriff die passende Erklärung zu! (Lösungswort)')
    sols = []
    w1 = spec['wort1']
    for i, (t, e) in enumerate(spec['zuordnung']):
        textbox(s, 0.5, 2.0 + i * 0.4, 5.6, 0.4, f'({i + 1}) {e}', size=15, unit=inch)
        sols.append(pr.red(s, 6.2, 2.03 + i * 0.4, 3.3, 0.35, f'{w1[i]} – {t}', size=15))
    textbox(s, 9.6, 2.4, 3.4, 0.5, 'Lösungswort:', size=18, unit=inch)
    sols.append(pr.red(s, 9.6, 3.0, 3.4, 0.6, '  '.join(w1), size=26))
    pr.animate(s, sols)
    # wahr/falsch
    s = pr.slide(); pr.heading(s, '**Gib** an, ob die Aussagen richtig oder falsch sind!')
    sols = []; w2 = spec['wort2']
    for i, (t, ok) in enumerate(spec['wf']):
        textbox(s, 0.6, 2.05 + i * 0.55, 9.6, 0.5, f'{i + 1}. {t}', size=17, unit=inch)
        sols.append(pr.red(s, 10.4, 2.1 + i * 0.55, 2.5, 0.4, ('wahr' if ok else 'falsch') + f' ({w2[i]})', size=17))
    textbox(s, 0.6, 5.5, 3.0, 0.5, 'Lösungswort:', size=18, unit=inch)
    sols.append(pr.red(s, 2.4, 5.45, 5, 0.55, '  '.join(w2), size=26))
    pr.animate(s, sols)
    # Kurzantworten
    s = pr.slide(); pr.heading(s, '**Gib** die Kurzantwort:')
    sols = [pr.qa(s, 2.1 + i * 0.7, q, a, lw=6.0, ax=6.7, aw=6.2) for i, (q, a) in enumerate(spec['kurz'])]
    pr.animate(s, sols)
    ppt_exercises(pr, spec['p4'])
    pr.save(path)

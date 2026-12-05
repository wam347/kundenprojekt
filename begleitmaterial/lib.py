"""Generator für Arbeitsblätter (A4 hochkant) und Präsentationen im Stil von Marcus Walinski.
Grundlage sind seine Dateien zu 2.7 (Layouts, Kopf, Tabellen, Klick-Animationen)."""
import copy, random, re
from pptx import Presentation
from pptx.util import Emu, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE, MSO_CONNECTOR
from lxml import etree

NS = {'a': 'http://schemas.openxmlformats.org/drawingml/2006/main', 'p': 'http://schemas.openxmlformats.org/presentationml/2006/main',
      'r': 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'}
RED = RGBColor(0xFF, 0, 0)
DARK, LIGHT, ORANGE = RGBColor(0x66, 0x72, 0x74), RGBColor(0xE3, 0xEB, 0xED), RGBColor(0xF4, 0x99, 0x00)
cm = lambda v: Emu(int(round(v * 360000)))
inch = lambda v: Emu(int(round(v * 914400)))


def _runs(p, text, size, bold=False, color=None, font='Calibri'):
    """Text mit **fett**-Markierung als Runs in Absatz p."""
    parts = re.split(r'(\*\*.+?\*\*)', text)
    for part in parts:
        if not part:
            continue
        b = part.startswith('**') and part.endswith('**')
        r = p.add_run(); r.text = part[2:-2] if b else part
        r.font.size = Pt(size); r.font.bold = bold or b; r.font.name = font
        if color is not None: r.font.color.rgb = color


def textbox(slide, x, y, w, h, paras, size=14, bold=False, color=None, name=None, inset=None, anchor=None, align=None, unit=cm, spacing=None):
    """paras: str oder Liste von str bzw. (str, dict) mit dict-Optionen size/bold/color/space."""
    tb = slide.shapes.add_textbox(unit(x), unit(y), unit(w), unit(h))
    if name: tb.name = name
    tf = tb.text_frame; tf.word_wrap = True
    if inset is not None:
        tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = inset
    if anchor: tf.vertical_anchor = anchor
    if isinstance(paras, str): paras = [paras]
    first = True
    for item in paras:
        txt, opt = (item, {}) if isinstance(item, str) else item
        p = tf.paragraphs[0] if first else tf.add_paragraph(); first = False
        if align: p.alignment = align
        sp = opt.get('space', spacing)
        if sp is not None: p.space_before = Pt(sp)
        _runs(p, txt, opt.get('size', size), opt.get('bold', bold), opt.get('color', color))
    return tb


def hline(slide, x, y, w, unit=cm):
    ln = slide.shapes.add_connector(MSO_CONNECTOR.STRAIGHT, unit(x), unit(y), unit(x + w), unit(y))
    ln.line.color.rgb = RGBColor(0, 0, 0); ln.line.width = Emu(9525)
    return ln


def solution(slide, x, y, w, text, name='Lösung', size=14, unit=cm, h=None):
    """Rote Lösung als einzelnes Textfeld (unten bündig auf der Linie)."""
    h = h if h is not None else (0.6 if unit is cm else 0.33)
    tb = slide.shapes.add_textbox(unit(x), unit(y), unit(w), unit(h)); tb.name = name
    tf = tb.text_frame; tf.word_wrap = True
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    tf.vertical_anchor = MSO_ANCHOR.BOTTOM
    _runs(tf.paragraphs[0], text, size, False, RED)
    return tb


# ======================================================================== Arbeitsblatt
class Arbeitsblatt:
    W = 19.05

    def __init__(self, template):
        self.prs = Presentation(template)
        src = self.prs.slides
        # Tabellen-Vorlagen merken (Zuordnung 2 Spalten, wahr/falsch 3 Spalten)
        self.tbl_match = self.tbl_wf = None
        for s in src:
            for sh in s.shapes:
                if sh.has_table:
                    cols = len(sh.table.columns)
                    if cols == 2 and self.tbl_match is None: self.tbl_match = copy.deepcopy(sh._element)
                    if cols == 3 and self.tbl_wf is None: self.tbl_wf = copy.deepcopy(sh._element)
        self.layouts = {l.name: l for l in self.prs.slide_layouts}
        # Position und Textkörper der Kopf-Platzhalter aus Seite 1 der Vorlage merken
        self.head_geo = {}
        for ph in src[0].placeholders:
            i = ph.placeholder_format.idx
            if i in (14, 15): self.head_geo[i] = (ph.left, ph.top, ph.width, ph.height, copy.deepcopy(ph._element.find('.//a:bodyPr', NS)))
        # alle vorhandenen Seiten entfernen
        sldIdLst = self.prs.slides._sldIdLst
        for sldId in list(sldIdLst):
            self.prs.part.drop_rel(sldId.rId); sldIdLst.remove(sldId)
        self.n = 0

    def page(self, kind=None):
        self.n += 1
        if kind is None: kind = 'Titelfolie' if self.n == 1 else ('gerade Seite' if self.n % 2 == 0 else 'ungerade Seite')
        s = self.prs.slides.add_slide(self.layouts[kind])
        # leere Inhaltsplatzhalter entfernen (Kopf-Platzhalter 14/15 bleiben)
        for ph in list(s.placeholders):
            if ph.placeholder_format.idx not in (14, 15):
                ph._element.getparent().remove(ph._element)
        return s

    def head(self, s, left, right1, right2):
        for ph in s.placeholders:
            idx = ph.placeholder_format.idx
            tf = ph.text_frame
            if idx == 14: tf.text = left
            if idx == 15:
                tf.text = right1
                p = tf.add_paragraph(); p.text = right2
            if idx in self.head_geo:
                l, t, w, h, bp = self.head_geo[idx]
                ph.left, ph.top, ph.width, ph.height = l, t, w, h
                old_bp = ph._element.find('.//a:bodyPr', NS)
                if old_bp is not None and bp is not None: old_bp.getparent().replace(old_bp, copy.deepcopy(bp))

    # ---- Bausteine (Koordinaten in cm, y = Oberkante)
    def text(self, s, y, text, x=0.8, w=17.9, h=0.8, bold=False, size=14):
        return textbox(s, x, y, w, h, text, size=size, bold=bold)

    def qa(self, s, y, label, answer, name, lx=1.3, lw=10.4, ax=11.8, aw=7.0):
        """Frage links, Linie mit roter Lösung rechts. Gibt nächstes y zurück."""
        textbox(s, lx, y, lw, 0.8, label)
        hline(s, ax, y + 0.75, aw)
        solution(s, ax + 0.1, y + 0.1, aw - 0.3, answer, name)
        return y + 1.0

    def lines(self, s, y, answers, name, x=1.3, w=17.4):
        """Mehrere volle Antwortlinien mit Lösungen. Gibt nächstes y zurück."""
        for i, a in enumerate(answers, 1):
            hline(s, x, y + 0.75, w)
            solution(s, x + 0.2, y + 0.1, w - 0.3, a, f'{name} {i}')
            y += 1.0
        return y

    def info(self, s, blocks, x=0.3, y=0.3, w=17.9, h=26.7):
        """blocks: Liste aus ('h1', text) | ('h2', text) | ('p', text) | ('li', text)"""
        paras = []
        for kind, txt in blocks:
            if kind == 'h1': paras.append((txt, {'size': 16, 'bold': True}))
            elif kind == 'h2': paras.append((txt, {'size': 14, 'bold': True, 'space': 6}))
            elif kind == 'li': paras.append(('•  ' + txt, {'size': 14}))
            else: paras.append((txt, {'size': 14}))
        return textbox(s, x, y, w, h, paras)

    def _table(self, proto, s, x, y, w, rows):
        el = copy.deepcopy(proto)
        s.shapes._spTree.append(el)
        tbl = el.find('.//a:tbl', NS)
        trs = tbl.findall('a:tr', NS)
        head = trs[0] if len(trs[0].findall('a:tc', NS)) == 3 and 'wahr' in ''.join(trs[0].itertext()) else None
        body_proto = trs[1] if head is not None else trs[0]
        for tr in trs: tbl.remove(tr)
        if head is not None: tbl.append(head)
        for row in rows:
            tr = copy.deepcopy(body_proto)
            for tc, val in zip(tr.findall('a:tc', NS), row):
                ps = tc.findall('.//a:p', NS)
                for extra in ps[1:]: extra.getparent().remove(extra)
                p = ps[0]; rs = p.findall('a:r', NS)
                for extra in rs[1:]: p.remove(extra)
                if rs: rs[0].find('a:t', NS).text = val
                else:
                    r = etree.SubElement(p, '{%s}r' % NS['a']); etree.SubElement(r, '{%s}t' % NS['a']).text = val
            tbl.append(tr)
        # Position und Höhe
        off = el.find('.//p:xfrm/a:off', NS); ext = el.find('.//p:xfrm/a:ext', NS)
        off.set('x', str(int(x * 360000))); off.set('y', str(int(y * 360000)))
        # Spaltenbreiten skalieren
        cols = tbl.findall('a:tblGrid/a:gridCol', NS); total = sum(int(c.get('w')) for c in cols)
        for c in cols: c.set('w', str(int(int(c.get('w')) * w * 360000 / total)))
        ext.set('cx', str(int(w * 360000)))
        n = len(rows) + (1 if head is not None else 0)
        for tr in tbl.findall('a:tr', NS): tr.set('h', str(int(0.62 * 360000)))
        ext.set('cy', str(int(n * 0.62 * 360000)))
        # eindeutige ID
        cnv = el.find('.//p:cNvPr', NS); cnv.set('id', str(9000 + len(s.shapes._spTree))); cnv.set('name', f'Tabelle {len(s.shapes._spTree)}')
        return y + n * 0.8

    def loesungswort(self, s, y, word, name, x0=4.6, step=0.98):
        textbox(s, 0.9, y, 3.3, 0.9, 'Lösungswort:')
        for i, ch in enumerate(word):
            x = x0 + i * step
            hline(s, x, y + 0.65, 0.8)
            textbox(s, x - 0.15, y + 0.8, 1.1, 0.8, str(i + 1), align=PP_ALIGN.CENTER, inset=0)
            sb = solution(s, x, y, 0.8, ch, f'{name} {i + 1}')
            sb.text_frame.paragraphs[0].alignment = PP_ALIGN.CENTER
        return y + 1.9

    def zuordnung(self, s, y, pairs, word, seed=1):
        """pairs: [(Begriff, Erklärung)] in Lösungsreihenfolge; Buchstaben ergeben word."""
        assert len(pairs) == len(word)
        rnd = random.Random(seed)
        terms = [(word[i], t) for i, (t, _) in enumerate(pairs)]
        order = list(range(len(terms)))
        while True:
            rnd.shuffle(order)
            if all(order[i] != i for i in range(len(order))): break
        rows = [[f'({terms[order[i]][0]}) {terms[order[i]][1]}', f'({i + 1}) {pairs[i][1]}'] for i in range(len(pairs))]
        textbox(s, 0.9, y, 18.0, 0.8, 'Ordne jedem Begriff die passende Erklärung zu!', bold=True)
        y = self._table(self.tbl_match, s, 0.6, y + 0.8, 18.4, rows)
        return self.loesungswort(s, y + 0.1, word, 'Lösung Zuordnung')

    def wahrfalsch(self, s, y, items, word, seed=2):
        """items: [(Aussage, True/False)], Buchstabe des richtigen Feldes ergibt word."""
        rnd = random.Random(seed); alpha = 'ABDEGHIKLMNOPRSTUVZ'
        rows = []
        for (txt, ok), ch in zip(items, word):
            other = rnd.choice([c for c in alpha if c != ch])
            rows.append([ch, other, txt] if ok else [other, ch, txt])
        textbox(s, 0.9, y, 18.0, 0.8, 'Gib an, ob die Aussagen richtig oder falsch sind!', bold=True)
        y = self._table(self.tbl_wf, s, 0.6, y + 0.8, 18.4, rows)
        return self.loesungswort(s, y + 0.1, word, 'Lösung wahr/falsch')

    def save(self, path):
        self.prs.save(path)


# ======================================================================== Präsentation
class Praesentation:
    def __init__(self, template):
        self.prs = Presentation(template)
        sl = list(self.prs.slides)
        self.layout = sl[2].slide_layout          # „Zwei Inhalte“ mit grauem Titelbalken
        self.title_slide, self.dialog_slide = sl[0], sl[1]
        self.bar = None
        for sh in sl[2].shapes:
            if sh.shape_type == 17 and sh.has_text_frame and sh.text_frame.text.strip().isupper():
                self.bar = copy.deepcopy(sh._element)
        sldIdLst = self.prs.slides._sldIdLst
        for sldId in list(sldIdLst)[2:]:
            self.prs.part.drop_rel(sldId.rId); sldIdLst.remove(sldId)
        self.topic = ''

    def set_title(self, lf_lines, thema, autor='Dipl.-Ing. Marcus Walinski'):
        s = self.title_slide
        for ph in s.placeholders:
            if ph.placeholder_format.type == 1 or ph.placeholder_format.idx == 0:   # Titel
                runs = ph.text_frame.paragraphs[0].runs
                for r, t in zip(runs, lf_lines + [thema]): r.text = t
            elif ph.placeholder_format.idx == 1:
                ph.text_frame.paragraphs[0].runs[0].text = autor

    def set_dialog(self, topic, lines, questions):
        """lines: 4 Sprechblasen (Max, Lena, Max, Lena), questions: 3 Fragen."""
        self.topic = topic.upper()
        s = self.dialog_slide
        bubbles = sorted([sh for sh in s.shapes if sh.name.startswith('Rechteckige Legende')], key=lambda sh: sh.top)
        for sh, (who, txt) in zip(bubbles, lines):
            p = sh.text_frame.paragraphs[0]
            rs = p.runs
            rs[0].text = f'{who}: '
            rest = f'„{txt}“'
            if len(rs) > 1:
                rs[1].text = rest
                for r in rs[2:]: r.text = ''
            else: rs[0].text += rest
            for extra in sh.text_frame.paragraphs[1:]: extra._p.getparent().remove(extra._p)
        for sh in s.shapes:
            if sh.has_text_frame and sh.text_frame.text.strip().isupper():
                sh.text_frame.paragraphs[0].runs[0].text = self.topic
                for r in sh.text_frame.paragraphs[0].runs[1:]: r.text = ''
            elif sh.name == 'Text Placeholder 1' and sh.text_frame.text.strip():
                ps = sh.text_frame.paragraphs
                for p, q in zip(ps, questions):
                    p.runs[0].text = q
                    for r in p.runs[1:]: r.text = ''

    def slide(self):
        s = self.prs.slides.add_slide(self.layout)
        tr = self.dialog_slide._element.find('p:transition', NS)
        if tr is None: tr = self.title_slide._element.find('p:transition', NS)
        if tr is None:
            for alt in self.prs.slides:
                tr = alt._element.find('.//p:transition', NS)
                if tr is not None: break
        if tr is not None:
            el = copy.deepcopy(tr)
            cm_ = s._element.find('p:clrMapOvr', NS)
            if cm_ is not None: cm_.addnext(el)
            else: s._element.find('p:cSld', NS).addnext(el)
        for ph in list(s.placeholders):
            if ph.placeholder_format.idx == 0:
                ph.text_frame.text = self.topic
            else:
                ph._element.getparent().remove(ph._element)
        if self.bar is not None:
            el = copy.deepcopy(self.bar)
            el.find('.//p:cNvPr', NS).set('id', str(5000 + len(s.shapes._spTree)))
            s.shapes._spTree.append(el)
            ts = el.findall('.//a:t', NS)
            ts[0].text = self.topic
            for t in ts[1:]: t.text = ''
        return s

    def bullets(self, s, heading, items, x=0.37, y=1.55, w=6.2, h=5.2, size=20):
        paras = [(f'{heading}', {'bold': True, 'size': size, 'color': DARK})]
        for it in items: paras.append(('•  ' + it, {'size': size - 2, 'space': 6, 'color': RGBColor(0x40, 0x40, 0x40)}))
        return textbox(s, x, y, w, h, paras, unit=inch)

    def box(self, s, x, y, w, h, title, sub='', style='dark', size=16):
        fill = {'dark': DARK, 'light': LIGHT, 'orange': ORANGE}[style]
        fg = RGBColor(0x26, 0x26, 0x26) if style == 'light' else RGBColor(0xFF, 0xFF, 0xFF)
        sh = s.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, inch(x), inch(y), inch(w), inch(h))
        sh.adjustments[0] = 0.12
        sh.fill.solid(); sh.fill.fore_color.rgb = fill; sh.line.fill.background(); sh.shadow.inherit = False
        tf = sh.text_frame; tf.word_wrap = True; tf.vertical_anchor = MSO_ANCHOR.MIDDLE
        tf.margin_left = tf.margin_right = Emu(54864)
        p = tf.paragraphs[0]; p.alignment = PP_ALIGN.CENTER; _runs(p, title, size, True, fg)
        if sub:
            p2 = tf.add_paragraph(); p2.alignment = PP_ALIGN.CENTER; _runs(p2, sub, size - 2, False, fg)
        return sh

    def heading(self, s, text, y=1.45):
        return textbox(s, 0.37, y, 12.6, 0.6, text, size=22, unit=inch)

    def qa(self, s, y, label, answer, lx=0.67, lw=6.2, ax=6.87, aw=6.0, size=18):
        textbox(s, lx, y, lw, 0.42, label, size=size, unit=inch)
        hline(s, ax, y + 0.42, aw, unit=inch)
        return solution(s, ax + 0.05, y + 0.05, aw - 0.1, answer, size=size, unit=inch, h=0.35)

    def red(self, s, x, y, w, h, text, size=18):
        return solution(s, x, y, w, text, size=size, unit=inch, h=h)

    def animate(self, s, shapes):
        """Alle übergebenen Lösungen erscheinen mit einem Klick."""
        if not shapes: return
        ids = [sh.shape_id for sh in shapes]
        cid = [2]
        def nid(): cid[0] += 1; return cid[0]
        pars = []
        for i, spid in enumerate(ids):
            a, b = nid(), nid()
            node = 'clickEffect' if i == 0 else 'withEffect'
            pars.append(f'<p:par><p:cTn id="{a}" presetID="1" presetClass="entr" presetSubtype="0" fill="hold" grpId="0" nodeType="{node}"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst><p:set><p:cBhvr><p:cTn id="{b}" dur="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn><p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl><p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr><p:to><p:strVal val="visible"/></p:to></p:set></p:childTnLst></p:cTn></p:par>')
        outer, inner = nid(), nid()
        xml = (f'<p:timing xmlns:p="{NS["p"]}"><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst>'
               f'<p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst><p:par><p:cTn id="{outer}" fill="hold"><p:stCondLst><p:cond delay="indefinite"/></p:stCondLst><p:childTnLst>'
               f'<p:par><p:cTn id="{inner}" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>{"".join(pars)}</p:childTnLst></p:cTn></p:par>'
               f'</p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn><p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst>'
               f'<p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst></p:seq></p:childTnLst></p:cTn></p:par></p:tnLst>'
               f'<p:bldLst>{"".join(f"<p:bldP spid=\"{i}\" grpId=\"0\"/>" for i in ids)}</p:bldLst></p:timing>')
        el = etree.fromstring(xml)
        sld = s._element
        old = sld.find('p:timing', NS)
        if old is not None: sld.remove(old)
        # timing muss nach clrMapOvr/transition stehen, vor extLst
        ext = sld.find('p:extLst', NS)
        if ext is not None: ext.addprevious(el)
        else: sld.append(el)

    def save(self, path):
        self.prs.save(path)

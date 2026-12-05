"""Episode 1 – Der erste Anruf (2.5 Kundenanforderungen, Marketing, Projektmanagement)"""
import sys
from lib import Arbeitsblatt, Praesentation, textbox, hline, solution, inch, cm, DARK, ORANGE, LIGHT, RED
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN
from pptx.util import Emu

AB_TPL, PPT_TPL, OUT = sys.argv[1], sys.argv[2], sys.argv[3]

# ---------------------------------------------------------------- gemeinsame Inhalte
KANO = [('Die Kasse funktioniert jeden Tag zuverlässig.', 'Basisanforderung'),
        ('Je schneller der Bon gedruckt wird, desto besser.', 'Leistungsanforderung'),
        ('Toad sieht live die beste Route mit Stauwarnung.', 'Begeisterungsanforderung'),
        ('Kundendaten sind datenschutzkonform gesichert.', 'Basisanforderung')]
ZUORD = [('Basisanforderung', 'wird erwartet; fehlt sie, ist der Kunde unzufrieden'),
         ('Leistungsanforderung', 'je besser erfüllt, desto zufriedener der Kunde'),
         ('Begeisterungsanforderung', 'wird nicht erwartet und begeistert den Kunden'),
         ('Promotor', 'Kunde, der 9 oder 10 Punkte vergibt'),
         ('Kritiker', 'Kunde, der 0 bis 6 Punkte vergibt'),
         ('Preispolitik', 'Rabatte, Skonto und Zahlungsbedingungen'),
         ('Kommunikationspolitik', 'Werbung, Messen und Verkaufsförderung'),
         ('Distributionspolitik', 'Vertriebswege, z. B. ein Online-Shop'),
         ('AIDA', 'Werbewirkungsmodell in vier Stufen'),
         ('magisches Dreieck', 'Zeit, Kosten und Qualität hängen zusammen')]
WORT1 = 'BEGEISTERT'
WF = [('Ein Projekt ist einmalig und zeitlich begrenzt.', True),
      ('Das tägliche Backup ist ein Projekt.', False),
      ('Auf dem kritischen Pfad gibt es keinen Puffer.', True),
      ('Passive Kunden (7–8 Punkte) zählen beim NPS in die Differenz.', False),
      ('Soll ein Projekt schneller fertig werden, steigen meist die Kosten.', True),
      ('Beim AIDA-Modell steht das erste A für „Angebot“.', False)]
WORT2 = 'PUFFER'
KURZ = [('Wofür steht das letzte A in AIDA?', 'Action – Handlungsaufforderung'),
        ('Längste Kette ohne Puffer im Projektplan?', 'kritischer Pfad'),
        ('Kennzahl für die Weiterempfehlung?', 'Net Promoter Score (NPS)'),
        ('Wann darf ein Vorgang starten?', 'wenn alle Vorgänger fertig sind')]
ACTS = [('A', 'Anforderungsgespräch', 2, '–', 0), ('B', 'Pflichtenheft erstellen', 3, 'A', 2), ('C', 'Hardware bestellen', 2, 'B', 5),
        ('D', 'Lieferzeit Hardware', 5, 'C', 7), ('E', 'Netzwerk verkabeln', 3, 'B', 5), ('F', 'Geräte installieren', 3, 'D, E', 12),
        ('G', 'Personal schulen', 1, 'F', 15), ('H', 'Abnahme und Übergabe', 1, 'G', 16)]

# ================================================================ Arbeitsblatt
ab = Arbeitsblatt(AB_TPL)

# ---- Seite 1: Auftrag
s = ab.page(); ab.head(s, 'Kundenprojekt', 'Episode 1', 'Der erste Anruf')
ab.text(s, 2.1, 'Mario, Inhaber von **Marios Pizza**, will eine **zweite Filiale** eröffnen. Er braucht eine Kasse, einen Büro-Laptop, einen Bildschirm für seine Küche und ein Tablet für **Toad**, seinen Pizzaboten. Mehrere IT-Firmen bewerben sich. **Informiere Dich** auf Seite 2 und bereite das erste Gespräch vor.', h=2.2)
ab.text(s, 5.0, 'Mario fragt: „Was könnt ihr mir anbieten?“ **Formuliere** zwei **offene Fragen**, mit denen Du seinen Bedarf ermittelst:', h=1.4, bold=False)
y = ab.lines(s, 6.4, ['Wie läuft eine Bestellung heute ab – vom Anruf bis zur Lieferung?', 'Was stört Sie und Ihr Team bei der Arbeit am meisten?'], 'Lösung Frage')
ab.text(s, y + 0.2, '**Ordne** Marios Wünsche dem **Kano-Modell** zu:', bold=False)
y += 1.2
for i, (q, a) in enumerate(KANO):
    y = ab.qa(s, y, f'{"abcd"[i]}) {q}', a, f'Lösung Kano {"abcd"[i]})', lw=11.3, ax=12.6, aw=6.2)
ab.text(s, y + 0.2, 'Eure Firma hat 50 frühere Kunden befragt: 30 gaben 9–10 Punkte, 12 gaben 7–8 Punkte und 8 gaben 0–6 Punkte. **Berechne** den **Net Promoter Score**:', h=1.4)
y = ab.lines(s, y + 1.6, ['Promotoren 30/50 = 60 %, Kritiker 8/50 = 16 %  →  NPS = 60 − 16 = 44'], 'Lösung NPS')
ab.text(s, y + 0.2, '**Nenne** vier Merkmale, die Marios neue Filiale zu einem **Projekt** machen:')
y = ab.lines(s, y + 1.2, ['einmalig, zeitlich begrenzt (Eröffnung an Tag 17),', 'klares Ziel, begrenzte Ressourcen (Budget, Personal)'], 'Lösung Projekt')
ab.text(s, 25.3, 'Löse danach die **Übungen** auf Seite 3 und plane auf Seite 4 das **Projekt**. Im Spiel „Kundenprojekt“ findest Du alles in **Episode 1**.', h=1.3, bold=False)

# ---- Seite 2: Info
s = ab.page()
ab.info(s, [
    ('h1', 'Kundenzufriedenheit und Marketing'),
    ('p', 'Kundenzufriedenheit entsteht aus dem Vergleich von **Erwartung** und **erlebter Leistung**. Im Erstgespräch zählt deshalb die **Bedarfsermittlung**: offene W-Fragen stellen, aktiv zuhören und zusammenfassen – erst danach kommt ein Angebot.'),
    ('h2', 'Kano-Modell'),
    ('li', '**Basisanforderungen** werden vorausgesetzt. Fehlen sie, ist der Kunde unzufrieden (z. B. eine zuverlässige Kasse).'),
    ('li', '**Leistungsanforderungen**: je besser erfüllt, desto zufriedener (z. B. schneller Bondruck).'),
    ('li', '**Begeisterungsanforderungen** erwartet niemand – sie begeistern (z. B. Live-Route für den Pizzaboten).'),
    ('h2', 'Net Promoter Score (NPS)'),
    ('p', 'Frage: „Wie wahrscheinlich empfehlen Sie uns weiter?“ (0–10). **Promotoren** 9–10, **Passive** 7–8, **Kritiker** 0–6. **NPS = % Promotoren − % Kritiker** (−100 bis +100).'),
    ('h2', 'Marketing-Mix (4 P) und AIDA'),
    ('li', '**Produktpolitik**: Leistungen, Service, Wartungsverträge'),
    ('li', '**Preispolitik**: Preise, Rabatte, Skonto, Zahlungsbedingungen'),
    ('li', '**Kommunikationspolitik**: Werbung, Messen, Verkaufsförderung'),
    ('li', '**Distributionspolitik**: Vertriebswege, z. B. Online-Shop'),
    ('p', 'Eine Werbebotschaft folgt dem **AIDA-Modell**: **A**ttention (Aufmerksamkeit), **I**nterest (Interesse), **D**esire (Wunsch), **A**ction (Handlung).'),
    ('h1', 'Projektmanagement'),
    ('p', 'Ein **Projekt** ist ein **einmaliges** Vorhaben mit **klarem Ziel**, festem **Anfang und Ende** und **begrenzten Ressourcen** (DIN 69901). Routinearbeit ist kein Projekt.'),
    ('li', '**Magisches Dreieck**: Zeit, Kosten und Qualität hängen zusammen. Soll es schneller gehen, steigen die Kosten oder der Umfang sinkt.'),
    ('li', '**Vorgangsliste**: Jeder Vorgang hat eine Dauer und Vorgänger. Er beginnt erst, wenn **alle** Vorgänger fertig sind.'),
    ('li', '**Gantt-Diagramm**: Vorgänge als Balken auf der Zeitachse. Unabhängige Vorgänge laufen **parallel**.'),
    ('li', '**Kritischer Pfad**: die längste Kette abhängiger Vorgänge. Sie hat **keinen Puffer** – jede Verspätung verschiebt das Projektende.'),
])

# ---- Seite 3: Übungen
s = ab.page()
y = ab.zuordnung(s, 0.1, ZUORD, WORT1)
y = ab.wahrfalsch(s, y + 0.3, WF, WORT2)
textbox(s, 0.9, y + 0.3, 18.0, 0.8, '**Gib** die Kurzantwort:')
y += 1.3
for i, (q, a) in enumerate(KURZ, 1):
    y = ab.qa(s, y, q, a, f'Lösung Kurzantwort {i}', lx=1.3, lw=10.0, ax=11.4, aw=7.3)

# ---- Seite 4: Projektplan
s = ab.page()
ab.text(s, 0.3, 'Mario will an **Tag 17** eröffnen. **Plane** die Vorgänge im Gantt-Diagramm: Zeichne für jeden Vorgang einen Balken ab seinem frühesten Starttag. Ein Vorgang startet erst, wenn **alle Vorgänger** fertig sind.', h=1.9)
# Vorgangsliste
y0 = 2.4
heads = [('Nr.', 0.9, 1.0), ('Vorgang', 1.9, 5.6), ('Dauer', 7.6, 2.1), ('Vorgänger', 9.8, 2.8)]
for t, x, w in heads: textbox(s, x, y0, w, 0.7, t, bold=True)
for i, (n, name, d, v, st) in enumerate(ACTS):
    yy = y0 + 0.75 + i * 0.68
    for t, x, w in [(n, 0.9, 1.0), (name, 1.9, 5.6), (f'{d} Tage', 7.6, 2.1), (v, 9.8, 2.8)]:
        textbox(s, x, yy, w, 0.7, t)
hline(s, 0.9, y0 + 0.72, 11.7)
# Gantt-Raster
gy = 9.7; gx = 2.0; cw = 0.82; rh = 0.62; days = 20
textbox(s, 0.9, gy - 0.7, 10, 0.7, '**Gantt-Diagramm** (Tag 0 = Projektstart)', size=14)
for d in range(days):
    tb = textbox(s, gx + d * cw, gy, cw, 0.5, str(d), size=10, align=PP_ALIGN.CENTER, inset=0)
for i, a in enumerate(ACTS):
    textbox(s, 0.9, gy + 0.55 + i * rh, 1.0, rh, a[0], bold=True)
grid = []
for r in range(len(ACTS) + 1):
    hline(s, gx, gy + 0.55 + r * rh, days * cw)
for d in range(days + 1):
    c = s.shapes.add_connector(1, cm(gx + d * cw), cm(gy + 0.55), cm(gx + d * cw), cm(gy + 0.55 + len(ACTS) * rh))
    c.line.color.rgb = RGBColor(0xBF, 0xBF, 0xBF) if d != 17 else RED; c.line.width = Emu(9525 if d != 17 else 28575)
textbox(s, gx + 17 * cw - 1.0, gy + 0.6 + len(ACTS) * rh, 3.5, 0.5, 'Eröffnung (Tag 17)', size=10, color=RED)
for i, (n, name, d, v, st) in enumerate(ACTS):
    bar = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, cm(gx + st * cw + 0.03), cm(gy + 0.55 + i * rh + 0.12), cm(d * cw - 0.06), cm(rh - 0.24))
    bar.name = f'Lösung Balken {n}'; bar.fill.solid(); bar.fill.fore_color.rgb = RED; bar.line.fill.background(); bar.shadow.inherit = False
y = gy + 0.55 + len(ACTS) * rh + 0.9
y = ab.qa(s, y, 'Letzter Arbeitstag des Projekts:', 'Tag 16 – die Eröffnung an Tag 17 klappt', 'Lösung Projektende', lw=8.0, ax=9.4, aw=9.4)
y = ab.qa(s, y, 'Vorgänge auf dem kritischen Pfad:', 'A – B – C – D – F – G – H', 'Lösung kritischer Pfad', lw=8.0, ax=9.4, aw=9.4)
y = ab.qa(s, y, 'Puffer von Vorgang E:', '4 Tage', 'Lösung Puffer', lw=8.0, ax=9.4, aw=9.4)
ab.text(s, y + 0.2, 'Mario ruft an: „Ich kann zwei Wochen **früher** eröffnen!“ **Erkläre** mit dem **magischen Dreieck**, was Du ihm vorschlägst:', h=1.4)
ab.lines(s, y + 1.6, ['Schneller geht nur mit mehr Kosten oder weniger Umfang:', 'Kasse und Küche zuerst, Toads Tablet später – Mario entscheidet.'], 'Lösung Dreieck')
ab.save(f'{OUT}/AB Kundenprojekt Episode 1 Der erste Anruf.pptx')

# ================================================================ Präsentation
pr = Praesentation(PPT_TPL)
pr.set_title(['Lernfeld 2', 'Arbeitsplätze nach Kundenwunsch ausstatten'], 'Kundenprojekt – Episode 1: Der erste Anruf')
pr.set_dialog('Kundenprojekt: Der erste Anruf', [
    ('Max', 'Mario will eine zweite Filiale aufmachen. Wir sollen ihm ein Angebot schicken!'),
    ('Lena', 'Langsam. Erst müssen wir verstehen, was er wirklich braucht.'),
    ('Max', 'Und wie überzeugen wir ihn, dass er gerade uns nimmt?'),
    ('Lena', 'Mit zufriedenen Kunden, guter Werbung und einem sauberen Projektplan.')],
    ['Was macht Kunden mit einer IT-Firma wirklich zufrieden?', 'Wie macht eine IT-Firma neue Kunden auf sich aufmerksam?', 'Was gehört in einen Projektplan?'])

s = pr.slide()
pr.bullets(s, 'Kano-Modell:', ['Basisanforderungen werden erwartet', 'Leistungsanforderungen: je mehr, desto besser', 'Begeisterungsanforderungen überraschen', 'Begeisterung von heute ist die Basis von morgen'])
pr.box(s, 6.75, 1.7, 6.2, 1.0, 'Basis', 'zuverlässige Kasse', 'dark')
pr.box(s, 6.75, 2.9, 6.2, 1.0, 'Leistung', 'schneller Bondruck', 'light')
pr.box(s, 6.75, 4.1, 6.2, 1.0, 'Begeisterung', 'Live-Route für Pizzabote Toad', 'orange')

s = pr.slide()
pr.bullets(s, 'Net Promoter Score:', ['„Wie wahrscheinlich empfehlen Sie uns weiter?“ (0–10)', 'Promotoren 9–10, Passive 7–8, Kritiker 0–6', 'NPS = % Promotoren − % Kritiker', 'Wertebereich −100 bis +100'])
pr.box(s, 6.75, 1.7, 2.0, 1.6, '60 %', 'Promotoren', 'dark', size=24)
pr.box(s, 8.85, 1.7, 2.0, 1.6, '24 %', 'Passive', 'light', size=24)
pr.box(s, 10.95, 1.7, 2.0, 1.6, '16 %', 'Kritiker', 'light', size=24)
pr.box(s, 6.75, 3.6, 6.2, 1.2, 'NPS = 60 − 16 = 44', 'Passive zählen nicht in die Differenz', 'orange', size=22)

s = pr.slide()
pr.bullets(s, 'Marketing-Mix (4 P):', ['Product: Leistung, Service, Wartung', 'Price: Preise, Rabatt, Skonto', 'Promotion: Werbung, Messen', 'Place: Vertriebswege, Online-Shop'])
pr.box(s, 6.75, 1.7, 3.0, 1.0, 'Attention', 'Aufmerksamkeit', 'dark')
pr.box(s, 9.95, 1.7, 3.0, 1.0, 'Interest', 'Interesse', 'light')
pr.box(s, 6.75, 2.9, 3.0, 1.0, 'Desire', 'Wunsch', 'light')
pr.box(s, 9.95, 2.9, 3.0, 1.0, 'Action', 'Handlung', 'orange')
textbox(s, 6.75, 4.1, 6.2, 1.2, '„Schluss mit Zettelchaos!“ → „Bestellungen direkt auf den Küchenbildschirm“ → „Kein vergessener Bon mehr“ → „Rufen Sie bis Freitag an!“', size=14, unit=inch, color=RGBColor(0x40, 0x40, 0x40))

s = pr.slide()
pr.bullets(s, 'Projekt (DIN 69901):', ['einmalig', 'klares Ziel', 'zeitlich begrenzt', 'begrenzte Ressourcen', 'Routine ist kein Projekt'])
tri = s.shapes.add_shape(MSO_SHAPE.ISOSCELES_TRIANGLE, inch(7.6), inch(1.8), inch(4.6), inch(3.4))
tri.fill.solid(); tri.fill.fore_color.rgb = LIGHT; tri.line.color.rgb = DARK; tri.shadow.inherit = False
pr.box(s, 9.1, 1.55, 1.6, 0.6, 'Zeit', '', 'dark')
pr.box(s, 6.9, 4.9, 1.8, 0.6, 'Kosten', '', 'dark')
pr.box(s, 11.1, 4.9, 1.8, 0.6, 'Qualität', '', 'orange')
textbox(s, 8.4, 3.6, 3.0, 0.8, 'magisches Dreieck', size=16, bold=True, unit=inch, align=PP_ALIGN.CENTER, color=DARK)

s = pr.slide()
pr.bullets(s, 'Gantt und kritischer Pfad:', ['Start erst, wenn alle Vorgänger fertig sind', 'unabhängige Vorgänge laufen parallel', 'kritischer Pfad: längste Kette, kein Puffer', 'Verspätung dort = späteres Projektende'])
gx, gy, cw, rh = 6.9, 1.75, 0.3, 0.42
for i, (n, name, d, v, st) in enumerate(ACTS):
    textbox(s, gx - 0.4, gy + i * rh, 0.4, rh, n, size=14, bold=True, unit=inch)
    crit = n != 'E'
    b = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, inch(gx + st * cw), inch(gy + i * rh + 0.08), inch(d * cw - 0.03), inch(rh - 0.16))
    b.fill.solid(); b.fill.fore_color.rgb = ORANGE if crit else DARK; b.line.fill.background(); b.shadow.inherit = False
textbox(s, gx, gy + 8 * rh + 0.05, 5.4, 0.4, 'orange = kritischer Pfad · grau = E mit 4 Tagen Puffer', size=12, unit=inch, color=RGBColor(0x60, 0x60, 0x60))

# Übungen mit Klick-Lösungen
s = pr.slide()
pr.heading(s, '**Ordne** Marios Wünsche dem **Kano-Modell** zu:')
sols = [pr.qa(s, 2.1 + i * 0.6, f'{"abcd"[i]}) {q}', a, lw=7.3, ax=7.9, aw=5.0) for i, (q, a) in enumerate(KANO)]
textbox(s, 0.37, 4.75, 12.6, 0.5, '50 Kunden: 30 × 9–10, 12 × 7–8, 8 × 0–6 Punkte. **NPS?**', size=18, unit=inch)
sols.append(pr.red(s, 0.67, 5.3, 12.0, 0.4, '60 % Promotoren − 16 % Kritiker = NPS 44'))
pr.animate(s, sols)

s = pr.slide()
pr.heading(s, '**Ordne** jedem Begriff die passende Erklärung zu! (Lösungswort)')
sols = []
for i, (t, e) in enumerate(ZUORD):
    textbox(s, 0.5, 2.0 + i * 0.4, 5.6, 0.4, f'({i + 1}) {e}', size=15, unit=inch)
    sols.append(pr.red(s, 6.2, 2.03 + i * 0.4, 3.3, 0.35, f'{WORT1[i]} – {t}', size=15))
textbox(s, 9.6, 2.4, 3.4, 0.5, 'Lösungswort:', size=18, unit=inch)
sols.append(pr.red(s, 9.6, 3.0, 3.4, 0.6, '  '.join(WORT1), size=26))
pr.animate(s, sols)

s = pr.slide()
pr.heading(s, '**Gib** an, ob die Aussagen richtig oder falsch sind!')
sols = []
for i, (t, ok) in enumerate(WF):
    textbox(s, 0.6, 2.05 + i * 0.55, 9.6, 0.5, f'{i + 1}. {t}', size=17, unit=inch)
    sols.append(pr.red(s, 10.4, 2.1 + i * 0.55, 2.5, 0.4, ('wahr' if ok else 'falsch') + f' ({WORT2[i]})', size=17))
textbox(s, 0.6, 5.5, 3.0, 0.5, 'Lösungswort:', size=18, unit=inch)
sols.append(pr.red(s, 2.4, 5.45, 5, 0.55, '  '.join(WORT2), size=26))
pr.animate(s, sols)

s = pr.slide()
pr.heading(s, '**Plane** das Projekt: Vorgangsliste und Gantt-Diagramm')
gx, gy, cw, rh = 5.0, 2.1, 0.38, 0.42
for i, (n, name, d, v, st) in enumerate(ACTS):
    textbox(s, 0.5, gy + i * rh, 4.4, rh, f'{n}  {name} ({d} T, nach {v})', size=13, unit=inch)
for d in range(20):
    textbox(s, gx + d * cw, gy - 0.32, cw, 0.3, str(d), size=10, unit=inch, align=PP_ALIGN.CENTER)
for r in range(len(ACTS) + 1): hline(s, gx, gy + r * rh, 20 * cw, unit=inch)
sols = []
for i, (n, name, d, v, st) in enumerate(ACTS):
    b = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, inch(gx + st * cw), inch(gy + i * rh + 0.08), inch(d * cw - 0.03), inch(rh - 0.16))
    b.fill.solid(); b.fill.fore_color.rgb = RED; b.line.fill.background(); b.shadow.inherit = False; b.name = 'Lösung'
    sols.append(b)
c = s.shapes.add_connector(1, inch(gx + 17 * cw), inch(gy - 0.05), inch(gx + 17 * cw), inch(gy + 8 * rh + 0.05)); c.line.color.rgb = DARK; c.line.width = Emu(28575)
sols.append(pr.red(s, 0.5, 5.75, 12.4, 0.4, 'Letzter Arbeitstag 16 · kritischer Pfad A–B–C–D–F–G–H · E hat 4 Tage Puffer', size=17))
pr.animate(s, sols)

s = pr.slide()
pr.heading(s, '**Gib** die Kurzantwort:')
sols = [pr.qa(s, 2.1 + i * 0.7, q, a, lw=6.0, ax=6.7, aw=6.2) for i, (q, a) in enumerate(KURZ)]
textbox(s, 0.37, 5.0, 12.6, 0.5, 'Mario will zwei Wochen früher eröffnen. Was schlagt ihr vor?', size=18, unit=inch, bold=True)
sols.append(pr.red(s, 0.67, 5.55, 12.0, 0.4, 'Magisches Dreieck: mehr Personal (Kosten) oder weniger Umfang – Mario entscheidet', size=17))
pr.animate(s, sols)

pr.save(f'{OUT}/PPT Kundenprojekt Episode 1 Der erste Anruf.pptx')
print('ok')

// Inhalte der Episoden. Lösungen bleiben auf dem Server.
'use strict';
const MB = require('./mainboard');

const MARIO = 'Mario';
const CHEFIN = 'Chefin eurer Firma';

// ===================================================================
// Episode 1 – Kapitel 2.5
// ===================================================================
const GANTT_ACTS = [
  { id: 'A', name: 'Anforderungsgespräch', dur: 2, pred: [] },
  { id: 'B', name: 'Pflichtenheft erstellen', dur: 3, pred: ['A'] },
  { id: 'C', name: 'Hardware bestellen', dur: 2, pred: ['B'] },
  { id: 'D', name: 'Lieferzeit Hardware', dur: 5, pred: ['C'] },
  { id: 'E', name: 'Netzwerk verkabeln', dur: 3, pred: ['B'] },
  { id: 'F', name: 'Geräte installieren', dur: 3, pred: ['D', 'E'] },
  { id: 'G', name: 'Personal schulen', dur: 1, pred: ['F'] },
  { id: 'H', name: 'Abnahme und Übergabe', dur: 1, pred: ['G'] }
];
const GANTT_RULES = [
  'Ein Vorgang darf erst beginnen, wenn ALLE seine Vorgänger vollständig fertig sind (Ende-Anfang-Beziehung).',
  'Vorgänge, die nicht voneinander abhängen, dürfen gleichzeitig (parallel) laufen – eure Firma hat genug Mitarbeiter.',
  'Tag 0 ist der erste Projekttag. Ein Vorgang mit Start Tag 2 und Dauer 3 belegt die Tage 2, 3 und 4 – sein Nachfolger kann ab Tag 5 starten.',
  'Die Eröffnung ist an Tag 17. Der letzte Arbeitstag ist also Tag 16 (rote Linie).'
];

const ep1 = {
  id: 'ep1', nr: 1, kapitel: '2.5', ready: true, revenue: 2000,
  title: 'Der erste Anruf',
  teaser: 'Mario will eine zweite Filiale eröffnen. Gewinnt ihn als Kunden!',
  intro: [
    { who: 'Erzähler', text: 'Eure IT-Firma ist frisch gegründet. Das Telefon klingelt – auf dem Display steht „Marios Pizza“.' },
    { who: MARIO, text: 'Pronto! Hier ist Mario. Meine Pizzeria läuft super, ich will in sechs Wochen eine zweite Filiale aufmachen. Mit Kasse, Büro, einem Bildschirm für meine Küche und einem Tablet für Toad, meinen Pizzaboten. Mehrere IT-Firmen machen mir ein Angebot. Überzeugt mich!' }
  ],
  outro: [
    { who: MARIO, text: 'Bene! Ihr habt mir zugehört und einen Plan. Mal sehen, ob ihr besser seid als die anderen Firmen …' },
    { who: 'Erzähler', text: 'Auf eurer Stadtkarte taucht der Bauplatz für die neue Filiale auf.' }
  ],
  tasks: [
    {
      id: 'gespraech', type: 'mc', points: 4, lexikon: 'kundengespraech',
      title: 'Das Gespräch beginnen',
      scene: [{ who: MARIO, text: 'Also, was könnt ihr mir anbieten?' }],
      question: 'Wie reagiert ihr am besten auf Marios Frage?',
      options: [
        { text: 'Sofort ein Komplettpaket „Gastro-IT Premium“ für 15.000 € anbieten.', feedback: 'Ein Angebot ohne Bedarfsermittlung wirkt unprofessionell.' },
        { text: 'Offene Fragen zu seinen Abläufen stellen und aktiv zuhören.', correct: true },
        { text: 'Nach seinem Budget fragen und danach eine Preisliste per Mail schicken.', feedback: 'Das Budget ist wichtig, aber zuerst kommt der Bedarf.' },
        { text: 'Erklären, dass ihr erst ein Pflichtenheft braucht, und auflegen.', feedback: 'Das Pflichtenheft entsteht erst nach der Anforderungsanalyse – gemeinsam mit dem Kunden.' }
      ],
      explain: 'Kundenzufriedenheit beginnt mit der Bedarfsermittlung: offene Fragen (W-Fragen), aktives Zuhören, Zusammenfassen.'
    },
    {
      id: 'kano', type: 'match', points: 6, lexikon: 'kano',
      title: 'Was macht Mario zufrieden?',
      scene: [{ who: MARIO, text: 'Ich schreibe euch auf, was mir wichtig ist. Aber nicht alles ist gleich wichtig, oder?' }],
      question: 'Ordnet Marios Wünsche den Anforderungsarten nach dem Kano-Modell zu.',
      categories: ['Basisanforderung', 'Leistungsanforderung', 'Begeisterungsanforderung'],
      items: [
        { text: 'Die Kasse funktioniert jeden Tag zuverlässig.', answer: 'Basisanforderung' },
        { text: 'Kundendaten werden datenschutzkonform gespeichert.', answer: 'Basisanforderung' },
        { text: 'Je schneller der Bon gedruckt wird, desto besser.', answer: 'Leistungsanforderung' },
        { text: 'Je kürzer die Reaktionszeit bei einer Störung, desto zufriedener ist Mario.', answer: 'Leistungsanforderung' },
        { text: 'Der Pizzabote sieht live die beste Route mit Stauwarnung – daran hatte Mario nie gedacht.', answer: 'Begeisterungsanforderung' },
        { text: 'Gäste bekommen automatisch eine SMS, wenn die Pizza aus dem Ofen kommt.', answer: 'Begeisterungsanforderung' }
      ],
      explain: 'Basisanforderungen werden vorausgesetzt (fehlen = Unzufriedenheit). Leistungsanforderungen steigern die Zufriedenheit proportional. Begeisterungsanforderungen erwartet der Kunde nicht – sie begeistern.'
    },
    {
      id: 'nps', type: 'number', points: 4, lexikon: 'nps', unit: 'Punkte',
      title: 'Zufriedene Kunden als Referenz',
      scene: [{ who: MARIO, text: 'Woher weiß ich, dass eure bisherigen Kunden zufrieden sind?' }],
      hint: 'NPS = Anteil Promotoren in % − Anteil Kritiker in %',
      generate(seed) {
        const n = 50; const p = 20 + (seed % 16); const d = 2 + ((seed >>> 4) % 9); const pas = n - p - d;
        const pc = x => Math.round(x / n * 1000) / 10;
        const nps = Math.round((pc(p) - pc(d)) * 10) / 10;
        const de = x => String(x).replace('.', ',');
        return {
          question: `Ihr habt ${n} frühere Kunden gefragt: „Wie wahrscheinlich empfehlen Sie uns weiter? (0–10)“. ${p} Kunden gaben 9–10 Punkte, ${pas} Kunden 7–8 Punkte und ${d} Kunden 0–6 Punkte. Berechnet den Net Promoter Score (NPS), den ihr Mario nennt.`,
          answer: nps, tolerance: 0.5,
          explain: `Promotoren (9–10): ${p} von ${n} = ${de(pc(p))} %. Kritiker (0–6): ${d} von ${n} = ${de(pc(d))} %. NPS = ${de(pc(p))} − ${de(pc(d))} = ${de(nps)}. Die Passiven (7–8) zählen nicht mit.`
        };
      }
    },
    {
      id: 'massnahmen', type: 'mc', multi: true, points: 4, lexikon: 'kundenzufriedenheit',
      title: 'Zufriedenheit im Leistungsprozess',
      scene: [{ who: CHEFIN, text: 'Wenn wir Mario gewinnen, soll er Stammkunde werden. Was machen wir dafür im Projekt?' }],
      question: 'Welche Maßnahmen erhöhen die Kundenzufriedenheit während des Leistungsprozesses? (Mehrere Antworten)',
      options: [
        { text: 'Vereinbarte Termine einhalten und Verzögerungen früh melden', correct: true },
        { text: 'Einen festen Ansprechpartner für Mario benennen', correct: true },
        { text: 'Reklamationen schnell und freundlich bearbeiten', correct: true },
        { text: 'Zusatzleistungen ohne Rückfrage ausführen und berechnen', feedback: 'Ungefragte Zusatzkosten sind eine typische Ursache für Unzufriedenheit.' },
        { text: 'Viele Fachbegriffe verwenden, damit es kompetent wirkt', feedback: 'Fachbegriffe ohne Erklärung verunsichern Kunden.' }
      ],
      explain: 'Zufriedenheit = erfüllte oder übertroffene Erwartungen. Verlässlichkeit, Erreichbarkeit und Kulanz sind dabei zentral.'
    },
    {
      id: 'marketingmix', type: 'match', points: 6, lexikon: 'marketingmix',
      title: 'Werbung für eure IT-Firma',
      scene: [{ who: CHEFIN, text: 'Die anderen IT-Firmen machen Werbung in ganz Memmingen. Wir brauchen auch einen Marketing-Mix!' }],
      question: 'Ordnet jede Maßnahme dem passenden Bereich des Marketing-Mix (4 P) zu.',
      categories: ['Produktpolitik', 'Preispolitik', 'Kommunikationspolitik', 'Distributionspolitik'],
      items: [
        { text: 'Wartungsvertrag „Gastro-Sorglos“ als Zusatzleistung', answer: 'Produktpolitik' },
        { text: '10 % Rabatt für Neukunden im ersten Jahr', answer: 'Preispolitik' },
        { text: '2 % Skonto bei Zahlung innerhalb von 10 Tagen', answer: 'Preispolitik' },
        { text: 'Anzeige im Magazin des Gastro-Verbands', answer: 'Kommunikationspolitik' },
        { text: 'Messestand auf der regionalen Gastro-Messe', answer: 'Kommunikationspolitik' },
        { text: 'Online-Shop, über den Kunden Zubehör direkt bestellen', answer: 'Distributionspolitik' }
      ],
      explain: 'Produkt (Was?), Preis (Zu welchen Konditionen?), Kommunikation (Wie erfahren Kunden davon?), Distribution (Wie kommt die Leistung zum Kunden?).'
    },
    {
      id: 'aida', type: 'match', points: 4, lexikon: 'aida',
      title: 'Ein Werbebrief nach AIDA',
      scene: [{ who: CHEFIN, text: 'Unser Praktikant hat Sätze für einen Werbebrief geschrieben. Welcher gehört wohin?' }],
      question: 'Ordnet die Sätze den Stufen des AIDA-Modells zu.',
      categories: ['Attention', 'Interest', 'Desire', 'Action'],
      items: [
        { text: '„Schluss mit Zettelchaos in der Küche!“', answer: 'Attention' },
        { text: '„Bestellungen landen bei uns automatisch auf einem Tablet direkt am Ofen.“', answer: 'Interest' },
        { text: '„Stellen Sie sich vor: kein vergessener Bon mehr – zufriedene Gäste, entspanntes Team.“', answer: 'Desire' },
        { text: '„Rufen Sie uns bis Freitag an und sichern Sie sich die kostenlose Erstberatung.“', answer: 'Action' }
      ],
      explain: 'AIDA: Aufmerksamkeit wecken → Interesse durch Informationen → Wunsch nach dem Produkt → Handlungsaufforderung.'
    },
    {
      id: 'flyer', type: 'text', points: 12, lexikon: 'aida', minWords: 50, maxWords: 160,
      title: 'Euer Werbetext für Mario',
      scene: [{ who: MARIO, text: 'Schickt mir eine kurze Mail, warum ich gerade euch nehmen soll. Aber nicht zu lang – ich muss Pizza backen!' }],
      question: 'Schreibt eine Werbe-Mail an Mario nach dem AIDA-Modell (50–160 Wörter). Bezieht euch auf seine neue Filiale.',
      checklist: [
        'Der Einstieg weckt Aufmerksamkeit (Attention).',
        'Der Text bezieht sich konkret auf Marios neue Filiale.',
        'Der Nutzen für Mario wird konkret beschrieben (Interest/Desire).',
        'Es gibt eine klare Handlungsaufforderung mit Kontaktweg (Action).',
        'Der Ton ist höflich und kundenorientiert (Anrede, Gruß).',
        'Der Text ist fachlich richtig und weitgehend fehlerfrei.'
      ],
      sample: 'Beispiel: „Lieber Herr Mario, keine Lust auf verlorene Bons? Für Ihre neue Filiale richten wir ein Kassensystem ein, das Bestellungen direkt auf einen Bildschirm in Ihrer Küche schickt – und Ihr Pizzabote sieht die beste Route. Weniger Stress, schnellere Lieferung, zufriedenere Gäste. Alles aus einer Hand, mit festem Ansprechpartner und 24-h-Störungshilfe. Rufen Sie uns bis Freitag unter 08331 123456 an – die Erstberatung ist kostenlos. Mit freundlichen Grüßen, Ihr Team …“'
    },
    {
      id: 'projekt', type: 'mc', multi: true, points: 4, lexikon: 'projekt',
      title: 'Ist das ein Projekt?',
      scene: [{ who: CHEFIN, text: 'Die Filiale wird ein richtiges Projekt. Aber was macht ein Projekt eigentlich aus?' }],
      question: 'Welche Merkmale kennzeichnen ein Projekt? (Mehrere Antworten)',
      options: [
        { text: 'Einmaligkeit des Vorhabens', correct: true },
        { text: 'Zeitliche Begrenzung mit Start und Ende', correct: true },
        { text: 'Klar definiertes Ziel', correct: true },
        { text: 'Begrenzte Ressourcen (Personal, Budget)', correct: true },
        { text: 'Regelmäßig wiederkehrende Routineaufgabe', feedback: 'Routine ist Tagesgeschäft, kein Projekt.' },
        { text: 'Unbegrenztes Budget', feedback: 'Projekte haben immer ein begrenztes Budget.' }
      ],
      explain: 'Projekt nach DIN 69901: einmalig, zeitlich begrenzt, zielorientiert, begrenzte Ressourcen, meist neuartig und komplex.'
    },
    {
      id: 'ereignis', type: 'decision', points: 6, lexikon: 'dreieck',
      title: 'Ereignis!',
      variants: [
        {
          scene: [{ who: MARIO, text: 'Mamma mia! Mein Vermieter sagt, ich kann schon zwei Wochen früher eröffnen. Das schafft ihr doch, oder?' }],
          question: 'Wie reagiert ihr auf den neuen Termin?',
          options: [
            { text: 'Sofort zusagen, der Plan bleibt gleich.', score: 0, effects: { tage: 10, zufriedenheit: -12 }, feedback: 'Ohne Änderung an Kosten oder Umfang ist der Termin nicht zu halten – die Eröffnung verzögert sich und Mario ist enttäuscht.' },
            { text: 'Mit Mario Prioritäten klären: Kasse und Küche zuerst, das Tablet für den Pizzaboten zwei Wochen später.', score: 1, effects: { zufriedenheit: 6 }, feedback: 'Stark! Ihr verändert den Umfang zum Termin hin – transparent und gemeinsam mit dem Kunden.' },
            { text: 'Einen zusätzlichen Techniker einsetzen und Mario die Mehrkosten anbieten.', score: 0.8, effects: { kasse: -600, zufriedenheit: 2 }, feedback: 'Möglich: Mehr Ressourcen verkürzen die Zeit, kosten aber Geld.' },
            { text: 'Ablehnen – der Termin steht im Vertrag.', score: 0.3, effects: { zufriedenheit: -6 }, feedback: 'Rechtlich korrekt, aber wenig kundenorientiert.' }
          ]
        },
        {
          scene: [{ who: 'Großhändler', text: 'Leider ist das Tablet-Modell, das ihr eingeplant habt, sechs Wochen nicht lieferbar.' }],
          question: 'Was tut ihr?',
          options: [
            { text: 'Einfach warten, bis das Modell wieder da ist.', score: 0, effects: { tage: 10, zufriedenheit: -10 }, feedback: 'Die Eröffnung verzögert sich – Mario verliert Umsatz.' },
            { text: 'Ein gleichwertiges Modell suchen und Mario vor der Bestellung informieren.', score: 1, effects: { zufriedenheit: 5 }, feedback: 'Richtig: Qualität und Termin bleiben, der Kunde ist informiert.' },
            { text: 'Ein teureres Modell bestellen, ohne Mario zu fragen.', score: 0.4, effects: { kasse: -800, zufriedenheit: -4 }, feedback: 'Termin gehalten, aber Kosten ohne Absprache – das ärgert Kunden.' },
            { text: 'Ein günstigeres, schwächeres Modell nehmen und nichts sagen.', score: 0, effects: { zufriedenheit: -15 }, feedback: 'Qualität heimlich zu senken zerstört Vertrauen.' }
          ]
        }
      ],
      explain: 'Magisches Dreieck des Projektmanagements: Zeit, Kosten und Qualität/Umfang hängen zusammen. Ändert sich eine Größe, muss mindestens eine andere angepasst werden – am besten gemeinsam mit dem Kunden.'
    },
    {
      id: 'gantt', type: 'gantt', points: 10, lexikon: 'gantt', deadline: 17,
      title: 'Der Projektplan',
      scene: [{ who: MARIO, text: 'Die Eröffnung ist an Tag 17 nach Auftrag. Zeigt mir, wie ihr das schafft!' }],
      question: 'Plant alle Vorgänge aus der Vorgangsliste im Gantt-Diagramm. Wählt für jeden Vorgang den Starttag so, dass alle Abhängigkeiten eingehalten werden und das Projekt rechtzeitig fertig ist.',
      activities: GANTT_ACTS,
      rules: GANTT_RULES,
      solution: ['A: Tag 0–1', 'B: Tag 2–4', 'C: Tag 5–6', 'D: Tag 7–11', 'E: Tag 5–7 (parallel zu C und D, 4 Tage Puffer)', 'F: Tag 12–14', 'G: Tag 15', 'H: Tag 16'],
      explain: 'C und E hängen beide nur von B ab und laufen deshalb parallel. F braucht D UND E. Der kritische Pfad A–B–C–D–F–G–H hat keinen Puffer.'
    },
    {
      id: 'kritisch', type: 'mc', multi: true, points: 4, lexikon: 'gantt',
      title: 'Der kritische Pfad',
      scene: [{ who: CHEFIN, text: 'Bei welchen Vorgängen dürfen wir uns keinen einzigen Tag Verspätung leisten?' }],
      question: 'Welche Vorgänge der Vorgangsliste liegen auf dem kritischen Pfad? Kreuzt jeden kritischen Vorgang einzeln an.',
      activities: GANTT_ACTS,
      rules: ['Der kritische Pfad ist die längste Kette von Vorgängen vom Projektstart bis zum Projektende.', 'Ein Vorgang ist kritisch, wenn er keinen Puffer hat: Jede Verspätung verschiebt das Projektende.', 'Tipp: Rechnet für jeden Vorgang den frühesten Start (FAZ) aus. Wo zwei Vorgänger zusammenlaufen, bestimmt der spätere das Weiterarbeiten.'],
      options: GANTT_ACTS.map(a => ({ text: `${a.id} – ${a.name}`, correct: a.id !== 'E', feedback: a.id === 'E' ? 'E ist nicht kritisch: E endet nach Tag 7, F kann aber wegen D erst an Tag 12 beginnen – 4 Tage Puffer.' : undefined })),
      explain: 'Kritischer Pfad: A → B → C → D → F → G → H (2 + 3 + 2 + 5 + 3 + 1 + 1 = 17 Tage). E (3 Tage) läuft parallel zu C + D (7 Tage) und hat 4 Tage Puffer.'
    }
  ]
};

// ===================================================================
// Episode 2 – Kapitel 2.6
// ===================================================================
const LUIGI = 'Luigi';
const TOAD = 'Toad';

const ep2 = {
  id: 'ep2', nr: 2, kapitel: '2.6', ready: true, revenue: 2500,
  title: 'Was braucht Mario wirklich?',
  teaser: 'Interviews mit Mario, Kellner Luigi und Pizzabote Toad – Anforderungen ermitteln, formulieren und Systemvoraussetzungen prüfen.',
  intro: [
    { who: 'Erzähler', text: 'Mario hat eure Bewerbung gelesen. Bevor ihr ein Angebot machen dürft, sollt ihr herausfinden, was die neue Filiale wirklich braucht.' },
    { who: MARIO, text: 'Kommt Samstag vorbei. Ich stehe selbst am Ofen – Luigi, mein Kellner, und Toad, mein Pizzabote, sind auch da. Aber stellt gute Fragen, wir haben viel zu tun!' },
    { who: LUIGI, text: 'Ciao! Ich nehme die Bestellungen an der Theke und am Telefon an. Und in Marios Küche: nichts anfassen, was heiß ist!' }
  ],
  outro: [
    { who: MARIO, text: 'Ihr habt verstanden, wie wir arbeiten. Das hat noch keine Firma so gründlich gemacht!' },
    { who: TOAD, text: 'Und wenn mein Tablet wirklich die ganze Tour durchhält, lade ich euch auf eine Pizza ein.' },
    { who: 'Erzähler', text: 'Die zweite Baustelle auf eurer Stadtkarte wird zur Filiale.' }
  ],
  tasks: [
    {
      id: 'interview', type: 'interview', pick: 4, points: 8, lexikon: 'ermittlung',
      title: 'Das Interview',
      scene: [{ who: MARIO, text: 'Ihr habt zehn Minuten. Danach muss ich Teig machen. Vier Fragen, dann ist Schluss!' }],
      question: 'Wählt genau 4 Fragen aus, die ihr Mario, Luigi und Toad stellt. Gute Fragen liefern Informationen, die ihr für die Anforderungen braucht.',
      options: [
        { who: MARIO, text: 'Wie läuft eine Bestellung heute ab – vom Anruf bis zur Lieferung?', score: 3, reply: 'Luigi nimmt die Bestellung am Telefon an und schreibt sie auf einen Zettel. Den hängt er mir über den Ofen, ich backe, und Toad holt die Pizza und fährt los. Samstags sind es 180 Bestellungen, da geht schon mal ein Zettel verloren.' },
        { who: MARIO, text: 'Wollen Sie ein iPad oder ein Samsung-Tablet?', score: 0, reply: 'Äh … keine Ahnung. Ist das wichtig? Ihr seid doch die Experten.' },
        { who: MARIO, text: 'Wie viel Geld haben Sie für die Technik eingeplant?', score: 2, reply: 'Für die ganze Technik der neuen Filiale etwa 12.000 Euro.' },
        { who: MARIO, text: 'Welche Daten müssen Sie wie lange aufbewahren?', score: 2, reply: 'Mein Steuerberater sagt: alle Kassendaten zehn Jahre, und man darf sie nicht nachträglich ändern.' },
        { who: MARIO, text: 'Was stört Sie bei der Arbeit in der Küche am meisten?', score: 3, reply: 'Die Zettel! Fettige Finger, Mehl überall, und Luigis Schrift kann ich kaum lesen. Ein Bildschirm muss abwischbar sein und ich muss ihn am Ofen aus zwei Metern lesen können.' },
        { who: LUIGI, text: 'Wie läuft das Kassieren an der Theke heute ab?', score: 2, reply: 'Ich tippe den Betrag in die alte Registrierkasse und sage ihn laut an. Ein Display für den Gast gibt es nicht – manche wundern sich über den Betrag. Und es muss schnell gehen: große Knöpfe, wenig Tippen.' },
        { who: TOAD, text: 'Welche Informationen brauchen Sie unterwegs bei einer Lieferung?', score: 3, reply: 'Adresse, Telefonnummer und ob schon bezahlt ist. Und ein Navi. Mein Handy-Akku ist nach vier Stunden leer, meine Schicht dauert aber sechs.' },
        { who: TOAD, text: 'Fahren Sie gerne Roller?', score: 0, reply: 'Klar … warum fragt ihr das?' }
      ],
      explain: 'Gute Interviewfragen sind offen (W-Fragen), beziehen sich auf Abläufe und Probleme und richten sich an alle Beteiligten (Stakeholder). Fragen nach einer fertigen Lösung („iPad oder Samsung?“) überfordern den Kunden – die Lösung ist eure Aufgabe.'
    },
    {
      id: 'prozess', type: 'order', points: 6, lexikon: 'anforderungsanalyse',
      title: 'Der Weg zum Lastenheft',
      scene: [{ who: CHEFIN, text: 'Damit wir nichts vergessen, gehen wir bei jeder Anforderungsanalyse gleich vor. Bringt die Schritte in die richtige Reihenfolge!' }],
      question: 'Sortiert die Schritte der Anforderungsanalyse. Tippt die Pfeile, um einen Schritt nach oben oder unten zu schieben.',
      steps: [
        'Stakeholder ermitteln (Wer ist betroffen? Mario, Luigi, Toad, Steuerberater …)',
        'Ist-Zustand erheben und analysieren (Wie läuft es heute? Wo sind Probleme?)',
        'Soll-Anforderungen ermitteln (Interviews, Beobachtung, Workshop)',
        'Anforderungen formulieren und dokumentieren (funktional / nicht funktional)',
        'Anforderungen priorisieren und mit dem Kunden abstimmen (validieren)',
        'Anforderungen verwalten: Änderungswünsche prüfen und nachführen'
      ],
      explain: 'Erst wird geklärt, WER betroffen ist und WIE es heute läuft (Ist). Daraus ergeben sich die Anforderungen (Soll). Sie werden dokumentiert, priorisiert und vom Kunden bestätigt. Danach müssen Änderungen kontrolliert verwaltet werden.'
    },
    {
      id: 'techniken', type: 'match', points: 5, lexikon: 'ermittlung',
      title: 'Wie kommt man an Anforderungen?',
      scene: [{ who: CHEFIN, text: 'Ein Interview reicht oft nicht. Welche Technik ist das jeweils?' }],
      question: 'Ordnet jede Situation der passenden Ermittlungstechnik zu.',
      categories: ['Interview', 'Fragebogen', 'Beobachtung', 'Dokumentenanalyse', 'Workshop'],
      items: [
        { text: 'Ihr steht Samstagabend zwei Stunden an Theke und Ofen und schaut zu, wie Bestellungen bearbeitet werden.', answer: 'Beobachtung' },
        { text: 'Alle zwölf Mitarbeiter beantworten online dieselben zehn Fragen.', answer: 'Fragebogen' },
        { text: 'Ihr lest die Bedienungsanleitung der alten Kasse und die Rechnungen der letzten Monate.', answer: 'Dokumentenanalyse' },
        { text: 'Ein Einzelgespräch mit Mario über seine Ziele für die neue Filiale.', answer: 'Interview' },
        { text: 'Mario, Luigi und Toad sammeln gemeinsam mit euch Ideen an einer Pinnwand.', answer: 'Workshop' }
      ],
      explain: 'Beobachtung zeigt, was wirklich passiert (nicht nur, was erzählt wird). Fragebögen erreichen viele Personen. Dokumente liefern Fakten. Interviews gehen in die Tiefe. Workshops bringen verschiedene Sichtweisen zusammen.'
    },
    {
      id: 'lastenheft', type: 'match', points: 6, lexikon: 'lastenheft',
      title: 'Lastenheft oder Pflichtenheft?',
      scene: [{ who: MARIO, text: 'Mein Schwager sagt, ich brauche ein Lastenheft. Oder war es Pflichtenheft? Was ist der Unterschied?' }],
      question: 'Ordnet jede Aussage dem Lastenheft oder dem Pflichtenheft zu.',
      categories: ['Lastenheft', 'Pflichtenheft'],
      items: [
        { text: 'Wird vom Auftraggeber (Mario) erstellt.', answer: 'Lastenheft' },
        { text: 'Beschreibt, WAS das System leisten soll und WOFÜR.', answer: 'Lastenheft' },
        { text: 'Ist die Grundlage, damit mehrere IT-Firmen Angebote abgeben können.', answer: 'Lastenheft' },
        { text: 'Wird vom Auftragnehmer (eurer IT-Firma) erstellt.', answer: 'Pflichtenheft' },
        { text: 'Beschreibt, WIE und WOMIT die Anforderungen umgesetzt werden.', answer: 'Pflichtenheft' },
        { text: 'Enthält konkrete Geräte, z. B. „Tablet 10,9 Zoll, Schutzart IP54“.', answer: 'Pflichtenheft' }
      ],
      explain: 'Lastenheft = Anforderungen aus Sicht des Kunden (Was? Wofür?). Pflichtenheft = Umsetzungskonzept des Auftragnehmers (Wie? Womit?). Das Pflichtenheft baut auf dem Lastenheft auf.'
    },
    {
      id: 'arten', type: 'match', points: 6, lexikon: 'anforderungsarten',
      title: 'Funktional oder nicht funktional?',
      scene: [{ who: CHEFIN, text: 'Aus den Interviews haben wir eine Liste gemacht. Sortiert sie für das Lastenheft!' }],
      question: 'Ordnet jede Anforderung zu: Beschreibt sie eine Funktion (was das System tut) oder eine Eigenschaft/Qualität (wie gut es das tut)?',
      categories: ['funktional', 'nicht funktional'],
      items: [
        { text: 'Bestellungen erscheinen nach dem Bonieren automatisch auf dem Küchenbildschirm.', answer: 'funktional' },
        { text: 'Der Pizzabote kann die Lieferadresse direkt in der Navigation öffnen.', answer: 'funktional' },
        { text: 'Die Kasse erstellt auf Knopfdruck einen Tagesabschluss.', answer: 'funktional' },
        { text: 'Der Küchenbildschirm ist aus 2 m Entfernung lesbar.', answer: 'nicht funktional' },
        { text: 'Der Akku des Tablets für den Pizzaboten hält mindestens 7 Stunden.', answer: 'nicht funktional' },
        { text: 'Der Küchenbildschirm ist spritzwassergeschützt (mindestens IP54).', answer: 'nicht funktional' }
      ],
      explain: 'Funktionale Anforderungen beschreiben, WAS das System tut (Funktionen, Abläufe, Daten). Nicht funktionale Anforderungen beschreiben, WIE GUT es das tut (Leistung, Benutzbarkeit, Zuverlässigkeit, Sicherheit, Umgebungsbedingungen).'
    },
    {
      id: 'formulierung', type: 'mc', multi: true, points: 4, lexikon: 'formulierung',
      title: 'Gut formuliert?',
      scene: [{ who: CHEFIN, text: 'Unser Praktikant hat Anforderungen aufgeschrieben. Welche könnten wir so ins Lastenheft übernehmen?' }],
      question: 'Welche Anforderungen sind eindeutig und überprüfbar formuliert? (Mehrere Antworten)',
      options: [
        { text: 'Das System soll schnell sein.', feedback: '„Schnell“ ist nicht messbar.' },
        { text: 'Die Kasse muss den Bon spätestens 2 Sekunden nach Abschluss der Bestellung drucken.', correct: true },
        { text: 'Wir brauchen gute Tablets für den Lieferdienst.', feedback: '„Gut“ ist nicht überprüfbar und „Tablet“ ist schon eine Lösung.' },
        { text: 'Das System muss dem Pizzaboten die Möglichkeit bieten, den Bezahlstatus einer Bestellung anzuzeigen.', correct: true },
        { text: 'Die Software sollte möglichst benutzerfreundlich sein usw.', feedback: '„Möglichst“ und „usw.“ machen eine Anforderung unklar.' },
        { text: 'Der Küchenbildschirm muss bei einer Umgebungstemperatur von bis zu 40 °C dauerhaft betrieben werden können.', correct: true }
      ],
      explain: 'Gute Anforderungen sind vollständig, eindeutig, messbar/überprüfbar und lösungsneutral. Die Satzschablone hilft: „Das System muss/soll/wird <wem?> die Möglichkeit bieten, <Objekt> <Tätigkeit>.“'
    },
    {
      id: 'moscow', type: 'match', points: 6, lexikon: 'moscow',
      title: 'Was ist wirklich wichtig?',
      scene: [{ who: MARIO, text: '12.000 Euro, mehr habe ich nicht. Was davon muss sein und was kann warten?' }],
      question: 'Ordnet die Wünsche nach der MoSCoW-Methode ein. Beachtet Marios Aussagen.',
      categories: ['Must have', 'Should have', 'Could have', 'Won\'t have (diesmal)'],
      items: [
        { text: 'Kasse mit Bondrucker – ohne sie darf Mario nichts verkaufen.', answer: 'Must have' },
        { text: 'Küchenbildschirm – Mario: „Das ist der Hauptgrund für das ganze Projekt!“', answer: 'Must have' },
        { text: 'Tablet mit Navigation für den Pizzaboten – wichtig, aber zur Not geht vorerst sein Handy.', answer: 'Should have' },
        { text: 'SMS an Gäste, wenn die Pizza fertig ist – schön, wenn Geld übrig bleibt.', answer: 'Could have' },
        { text: 'Online-Bestellseite – schön, wenn Geld übrig bleibt.', answer: 'Could have' },
        { text: 'Kunden-App mit Treuepunkten – Mario: „Das machen wir nächstes Jahr.“', answer: 'Won\'t have (diesmal)' }
      ],
      explain: 'Must = unverzichtbar, ohne geht es nicht. Should = wichtig, aber es gibt eine Übergangslösung. Could = wünschenswert, falls Zeit und Geld reichen. Won\'t = bewusst nicht in diesem Projekt (aber vielleicht später).'
    },
    {
      id: 'systemvoraussetzungen', type: 'mc', multi: true, points: 6, lexikon: 'systemvoraussetzungen',
      title: 'Reicht der alte Büro-PC?',
      scene: [{ who: MARIO, text: 'Für die neue Filiale nehme ich die Kassensoftware „GastroKasse Pro 5“. Mein alter Büro-PC kann doch mit, oder? Der war mal teuer!' }],
      question: 'Vergleicht die Systemvoraussetzungen mit Marios PC. Welche Anforderungen erfüllt der PC NICHT? (Mehrere Antworten)',
      table: {
        head: ['Komponente', 'GastroKasse Pro 5 braucht', 'Marios Büro-PC'],
        rows: [
          ['Betriebssystem', 'Windows 11 Pro, 64 Bit', 'Windows 10 Pro, 64 Bit – Upgrade-Prüfung: „Prozessor nicht unterstützt, kein TPM 2.0“'],
          ['Prozessor', 'mind. 4 Kerne, ab 2,5 GHz', 'Intel Core i5-4570, 4 Kerne, 3,2 GHz'],
          ['Arbeitsspeicher', 'mind. 8 GB', '8 GB DDR3'],
          ['Massenspeicher', 'SSD mit mind. 128 GB frei', 'HDD 500 GB, davon 300 GB frei'],
          ['Netzwerk', 'LAN 1 Gbit/s', 'LAN 1 Gbit/s'],
          ['Anschlüsse', '2 × USB (Bondrucker, Kassenlade)', '4 × USB 2.0, 2 × USB 3.0']
        ]
      },
      options: [
        { text: 'Betriebssystem', correct: true },
        { text: 'Prozessor', feedback: 'Kerne und Takt reichen für die Kassensoftware – das Problem ist nur, dass Windows 11 diesen Prozessor nicht unterstützt.' },
        { text: 'Arbeitsspeicher', feedback: '8 GB sind genau die Mindestanforderung – das reicht (knapp).' },
        { text: 'Massenspeicher', correct: true },
        { text: 'Netzwerk', feedback: 'LAN 1 Gbit/s ist vorhanden.' },
        { text: 'Anschlüsse', feedback: 'Es gibt genug USB-Anschlüsse.' }
      ],
      explain: 'Windows 11 lässt sich auf dem PC nicht installieren (zu alter Prozessor, kein TPM 2.0), und die Software verlangt eine SSD statt einer HDD. Empfehlung: neuen Kassen-PC einplanen. Bei der Prüfung immer jede Komponente einzeln mit der Mindestanforderung vergleichen.'
    },
    {
      id: 'speicher', type: 'number', points: 5, lexikon: 'speicher', unit: 'GB',
      title: 'Wie viel Speicher für 10 Jahre?',
      scene: [{ who: MARIO, text: 'Mein Steuerberater sagt, die Kassendaten müssen 10 Jahre aufbewahrt werden. Passt das überhaupt auf die Festplatte?' }],
      hint: 'Rechnet mit Dezimalpräfixen: 1 MB = 1.000 KB, 1 GB = 1.000 MB. Ergebnis auf zwei Nachkommastellen.',
      generate(seed) {
        const b = 150 + (seed % 16) * 10; const k = 4 + ((seed >>> 5) % 5); const tage = 310; const jahre = 10;
        const kb = b * k * tage * jahre; const gb = Math.round(kb / 1e4) / 100;
        const de = x => x.toLocaleString('de-DE');
        return {
          question: `Die neue Filiale rechnet mit durchschnittlich ${b} Bestellungen pro Öffnungstag. Jede Bestellung belegt in der Datenbank ${k} KB (inklusive Protokoll der TSE). Die Filiale hat ${tage} Öffnungstage im Jahr. Wie viel Speicherplatz in GB brauchen die Kassendaten für ${jahre} Jahre?`,
          answer: gb, tolerance: 0.02,
          explain: `${b} Bestellungen × ${k} KB × ${tage} Tage × ${jahre} Jahre = ${de(kb)} KB = ${de(kb / 1000)} MB = ${String(gb).replace('.', ',')} GB. Das passt locker auf die geforderte SSD – trotzdem braucht es eine Datensicherung!`
        };
      }
    },
    {
      id: 'anforderungen', type: 'text', points: 12, lexikon: 'formulierung', minWords: 40, maxWords: 220,
      title: 'Anforderungen für Toads Tablet',
      scene: [{ who: TOAD, text: 'Schreibt bitte genau auf, was mein Gerät können muss. Nicht wieder so ein Handy, das nach vier Stunden aus ist!' }],
      question: 'Formuliert 4 Anforderungen für das Gerät des Pizzaboten für das Lastenheft: 2 funktionale und 2 nicht funktionale. Nutzt die Satzschablone („Das System muss …“) und messbare Angaben. Nennt keine Marken oder Modelle.',
      checklist: [
        'Es sind genau oder mindestens 4 Anforderungen vorhanden.',
        'Mindestens 2 Anforderungen sind funktional (was das Gerät tut).',
        'Mindestens 2 Anforderungen sind nicht funktional (wie gut / unter welchen Bedingungen).',
        'Die Anforderungen nutzen die Satzschablone mit muss / soll / wird.',
        'Die nicht funktionalen Anforderungen sind messbar (Zahlen, Einheiten).',
        'Die Anforderungen passen zu Toads Interview und nennen keine Marke / kein Modell.'
      ],
      sample: 'Beispiel: 1. Das System muss dem Pizzaboten die Möglichkeit bieten, Lieferadresse und Telefonnummer einer Bestellung anzuzeigen. 2. Das System muss dem Pizzaboten die Möglichkeit bieten, die Lieferadresse mit einem Fingertipp in der Navigation zu öffnen. 3. Der Akku des Geräts muss eine Laufzeit von mindestens 7 Stunden im Navigationsbetrieb haben. 4. Das Display muss bei Sonnenlicht lesbar sein (Helligkeit mindestens 500 cd/m²).'
    },
    {
      id: 'ereignis2', type: 'decision', points: 6, lexikon: 'aenderungen',
      title: 'Ereignis!',
      variants: [
        {
          scene: [{ who: MARIO, text: 'Ach, mir ist noch was eingefallen: Eine Kunden-App mit Treuepunkten will ich jetzt doch gleich mit dabei haben!' }],
          question: 'Das Lastenheft ist eigentlich schon abgestimmt. Wie geht ihr mit dem neuen Wunsch um?',
          options: [
            { text: 'Sofort zusagen und einfach mit einplanen.', score: 0, effects: { tage: 8, kasse: -1000 }, feedback: 'Ohne Prüfung wächst der Umfang unkontrolliert („Scope Creep“) – Zeit und Budget laufen davon.' },
            { text: 'Den Wunsch als Änderungsantrag aufnehmen, Aufwand und Kosten schätzen und Mario entscheiden lassen.', score: 1, effects: { zufriedenheit: 4 }, feedback: 'Genau so: Änderungen werden dokumentiert, bewertet und vom Kunden freigegeben (Änderungsmanagement).' },
            { text: 'Ablehnen – das Lastenheft ist fertig.', score: 0.3, effects: { zufriedenheit: -6 }, feedback: 'Änderungen sind normal. Sie müssen nur kontrolliert ablaufen.' },
            { text: 'Freundlich nicken und den Wunsch einfach vergessen.', score: 0, effects: { zufriedenheit: -12 }, feedback: 'Spätestens bei der Abnahme kommt das raus – und Mario fühlt sich nicht ernst genommen.' }
          ]
        },
        {
          scene: [{ who: LUIGI, text: 'Ich will ein Tablet, damit ich die Bestellungen direkt am Tisch aufnehmen kann!' }, { who: MARIO, text: 'Viel zu teuer. Luigi kann doch an der Kasse tippen.' }],
          question: 'Kellner und Chef sind sich nicht einig. Was macht ihr?',
          options: [
            { text: 'Luigis Wunsch umsetzen – er arbeitet ja damit.', score: 0.3, effects: { kasse: -400, zufriedenheit: -3 }, feedback: 'Der Nutzer ist wichtig, aber der Auftraggeber zahlt und entscheidet.' },
            { text: 'Marios Wunsch umsetzen, ohne mit Luigi zu sprechen.', score: 0.4, effects: { zufriedenheit: -4 }, feedback: 'Wenn Luigi für jede Bestellung zur Kasse laufen muss, warten die Gäste länger – der Nutzen bleibt ungeprüft.' },
            { text: 'Den Nutzen messbar machen (z. B. Laufwege und Wartezeit pro Bestellung), zwei Varianten mit Kosten vorlegen und Mario als Auftraggeber entscheiden lassen.', score: 1, effects: { zufriedenheit: 6 }, feedback: 'Stark: Ihr löst den Konflikt sachlich mit einer messbaren Anforderung und klaren Alternativen.' },
            { text: 'Die Entscheidung bis nach der Lieferung vertagen.', score: 0, effects: { tage: 5 }, feedback: 'Ohne Entscheidung kann nicht bestellt werden – das Projekt verzögert sich.' }
          ]
        }
      ],
      explain: 'Anforderungen ändern sich im Projekt. Wichtig ist ein geregeltes Änderungsmanagement: Änderung dokumentieren → Auswirkungen auf Zeit, Kosten, Qualität bewerten → Kunde entscheidet → Lastenheft aktualisieren.'
    }
  ]
};


// ===================================================================
// Episode 3 – Kapitel 2.7 (Geräte und Preise live aus Mainboard 3D)
// ===================================================================
const eur = n => (Math.round(n * 100) / 100).toLocaleString('de-DE', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 }) + ' €';
const dev = (id, fb) => MB.device(id) || { name: fb, price: 0 };

const ep3 = {
  id: 'ep3', nr: 3, kapitel: '2.7', ready: true, revenue: 3000,
  title: 'Das Pflichtenheft',
  teaser: 'Desktop, Laptop, Tablet oder Thin Client? Geräte aus dem Katalog auswählen und Finanzierung klären.',
  intro: [
    { who: 'Erzähler', text: 'Das Lastenheft ist fertig. Jetzt seid ihr dran: Im Pflichtenheft legt ihr fest, WOMIT ihr Marios Anforderungen erfüllt.' },
    { who: CHEFIN, text: 'Unser Großhändler hat uns seinen aktuellen Katalog geschickt. Die Preise ändern sich ständig – schaut genau hin!' },
    { who: MARIO, text: 'Und bitte: Ich bin Pizzabäcker, kein Millionär. Erklärt mir auch, ob ich kaufen, leasen oder mieten soll.' }
  ],
  outro: [
    { who: MARIO, text: 'Jetzt weiß ich genau, was ich bekomme und was es kostet. Perfetto!' },
    { who: 'Erzähler', text: 'Die dritte Filiale auf eurer Stadtkarte ist fertig.' }
  ],
  tasks: [
    {
      id: 'klassen', type: 'match', points: 5, lexikon: 'geraeteklassen',
      title: 'Welches Gerät für welchen Zweck?',
      scene: [{ who: CHEFIN, text: 'Bevor wir Modelle aussuchen: Welche Geräteklasse passt überhaupt?' }],
      question: 'Ordnet jedem Einsatzzweck die passende Geräteklasse zu.',
      categories: ['Desktop-PC', 'Workstation', 'Laptop', 'Tablet', 'Thin Client'],
      items: [
        { text: 'Kassenarbeitsplatz an der Theke: fester Platz, günstig, gut aufrüstbar.', answer: 'Desktop-PC' },
        { text: 'Ein Architekt im Nachbarhaus zeichnet 3D-Pläne mit zertifizierter CAD-Software.', answer: 'Workstation' },
        { text: 'Mario macht die Buchhaltung mal im Büro, mal zu Hause und beim Steuerberater.', answer: 'Laptop' },
        { text: 'Toad braucht auf dem Roller ein leichtes Gerät mit Touchbedienung.', answer: 'Tablet' },
        { text: 'Später sollen fünf Filialen gleiche Kassenplätze haben, die zentral auf einem Server laufen.', answer: 'Thin Client' }
      ],
      explain: 'Desktop-PC: stationär, günstig, aufrüstbar. Workstation: Hochleistung, zertifiziert, zuverlässig. Laptop: mobil mit Tastatur. Tablet: sehr mobil, Touch. Thin Client: schlankes Endgerät, Programme laufen zentral auf dem Server.'
    },
    {
      id: 'workstation', type: 'mc', multi: true, points: 3, lexikon: 'geraeteklassen',
      title: 'Was macht eine Workstation aus?',
      scene: [{ who: CHEFIN, text: 'Der Architekt will auch ein Angebot. Was unterscheidet eine Workstation von einem normalen Desktop-PC?' }],
      question: 'Welche Merkmale sind typisch für eine Workstation? (Mehrere Antworten)',
      options: [
        { text: 'Arbeitsspeicher mit Fehlerkorrektur (ECC-RAM)', correct: true },
        { text: 'Profi-Grafikkarte mit zertifizierten Treibern für CAD-Programme (ISV-Zertifizierung)', correct: true },
        { text: 'Komponenten für Dauerlast, z. B. Xeon- oder Threadripper-Prozessoren', correct: true },
        { text: 'RGB-Beleuchtung im Gehäuse', feedback: 'Das ist ein Gaming-Merkmal und sagt nichts über die Eignung aus.' },
        { text: 'Immer günstiger als ein Desktop-PC', feedback: 'Workstations sind wegen der Profi-Komponenten deutlich teurer.' }
      ],
      explain: 'Workstations sind auf Zuverlässigkeit und Rechenleistung ausgelegt: ECC-RAM, zertifizierte Hard- und Software, oft mehrere Prozessorkerne und viel Arbeitsspeicher.'
    },
    {
      id: 'kassenpc', type: 'konfig', points: 10, lexikon: 'desktop', order: 'marios',
      title: 'Den Kassen-PC zusammenstellen',
      scene: [{ who: MARIO, text: 'Für die Theke will ich einen richtigen PC. Leise muss er sein, die Gäste sitzen direkt daneben!' }],
      question: 'Stellt aus dem Katalog des Großhändlers den Kassen-PC zusammen. Alle Teile müssen zueinander passen, die Anforderungen erfüllt sein und das Budget darf nicht überschritten werden. Die Prüfung zeigt euch sofort Fehler an.'
    },
    {
      id: 'laptop', type: 'select', points: 6, lexikon: 'mobilgeraete', live: true, cat: 'laptop', budget: 1000,
      title: 'Ein Laptop für Mario',
      scene: [{ who: MARIO, text: 'Für die Buchhaltung brauche ich einen Laptop. Er muss sich im Firmennetz anmelden, das Backoffice der Kasse läuft nur unter Windows. Und schleppen will ich nicht viel!' }],
      question: 'Wählt aus dem Katalog den Laptop, der Marios Anforderungen am besten erfüllt.',
      reqs: [
        { label: 'Windows 11 Pro (Anmeldung im Firmennetz)', f: d => d.os === 'Windows 11 Pro', v: d => d.os },
        { label: 'mind. 16 GB Arbeitsspeicher', f: d => d.ram >= 16, v: d => d.ram + ' GB' },
        { label: 'mind. 512 GB SSD', f: d => d.ssd >= 512, v: d => d.ssd + ' GB' },
        { label: 'höchstens 1,6 kg', f: d => d.kg <= 1.6, v: d => String(d.kg).replace('.', ',') + ' kg' },
        { label: 'Akkulaufzeit mind. 8 Stunden', f: d => d.akku >= 8, v: d => d.akku + ' h' },
        { label: 'mind. 3 Jahre Garantie (Geschäftsgerät)', f: d => d.garantie >= 3, v: d => d.garantie + ' Jahr(e)' },
        { label: 'Preis höchstens 1.000 €', f: d => d.price <= 1000, v: d => eur(d.price) }
      ]
    },
    {
      id: 'tablet', type: 'select', points: 6, lexikon: 'mobilgeraete', live: true, cat: 'tablet',
      title: 'Ein Tablet für Toad',
      scene: [{ who: TOAD, text: 'Denkt an mein Interview: Akku, Sonne, Navi – und mir fällt das Ding bestimmt mal aus der Hand. Im Regen stehe ich auch oft.' }],
      question: 'Wählt aus dem Katalog das Tablet, das Toads Anforderungen aus dem Lastenheft am besten erfüllt.',
      reqs: [
        { label: 'Akkulaufzeit mind. 7 Stunden', f: d => d.akku >= 7, v: d => d.akku + ' h' },
        { label: 'Display mind. 500 cd/m² (bei Sonne lesbar)', f: d => d.nits >= 500, v: d => d.nits + ' cd/m²' },
        { label: 'Mobilfunk (LTE) für Navigation unterwegs', f: d => !!d.lte, v: d => d.lte ? 'LTE' : 'nur WLAN' },
        { label: 'Schutz gegen Wasser mind. IP54', f: d => /IP[5-6][4-8]/.test(d.ip || ''), v: d => d.ip || 'kein Schutz' },
        { label: 'robust (sturzfest)', f: d => !!d.robust, v: d => d.robust ? 'ja' : 'nein' },
        { label: 'Preis höchstens 600 €', f: d => d.price <= 600, v: d => eur(d.price) }
      ]
    },
    {
      id: 'thinclient', type: 'mc', multi: true, points: 4, lexikon: 'thinclient',
      title: 'Thin Clients für die Kette?',
      scene: [{ who: MARIO, text: 'Mein Schwager sagt, für viele Filialen nimmt man Thin Clients. Was soll daran gut sein?' }],
      question: 'Welche Aussagen über Thin Clients sind richtig? (Mehrere Antworten)',
      options: [
        { text: 'Updates und Programme werden zentral auf dem Server gepflegt.', correct: true },
        { text: 'Sie sind meist lüfterlos, leise und brauchen wenig Strom.', correct: true },
        { text: 'Die Daten liegen auf dem Server – ein gestohlenes Gerät verrät kaum etwas.', correct: true },
        { text: 'Sie funktionieren auch ohne Netzwerk und Server ganz normal.', feedback: 'Ohne Verbindung zum Server kann ein Thin Client praktisch nichts.' },
        { text: 'Es entstehen keine Serverkosten.', feedback: 'Der Terminalserver und seine Lizenzen kosten Geld (siehe Katalog).' },
        { text: 'Sie eignen sich besonders für aufwendige 3D-Grafik.', feedback: 'Grafiklastige Arbeit braucht lokale Leistung (Workstation).' }
      ],
      explain: 'Thin Clients sind schlanke Endgeräte. Die Rechenleistung und die Daten liegen zentral auf einem Terminalserver. Vorteil: einfache Verwaltung, Sicherheit, wenig Strom. Nachteil: Abhängigkeit vom Netzwerk und Serverkosten.'
    },
    {
      id: 'finanzarten', type: 'match', points: 5, lexikon: 'finanzierung',
      title: 'Kaufen, mieten, leasen?',
      scene: [{ who: MARIO, text: 'Meine Bank, der Großhändler und ein Vertreter erzählen mir alle was anderes. Was ist was?' }],
      question: 'Ordnet jede Beschreibung der richtigen Beschaffungsart zu.',
      categories: ['Kauf', 'Finanzierung (Kredit)', 'Miete', 'Leasing', 'DaaS'],
      items: [
        { text: 'Mario bezahlt sofort aus eigenem Geld und ist Eigentümer.', answer: 'Kauf' },
        { text: 'Die Bank leiht Mario das Geld. Er zahlt es mit Zinsen zurück und ist Eigentümer der Geräte.', answer: 'Finanzierung (Kredit)' },
        { text: 'Kurze, flexible Nutzung, jederzeit kündbar – z. B. Kassen für ein Stadtfest.', answer: 'Miete' },
        { text: 'Feste Laufzeit und feste Rate. Der Geber bleibt Eigentümer, am Ende Rückgabe oder Kauf.', answer: 'Leasing' },
        { text: 'Monatlicher Preis je Gerät inklusive Einrichtung, Wartung, Updates und Austausch.', answer: 'DaaS' }
      ],
      explain: 'Kauf und Kredit machen Mario zum Eigentümer. Bei Miete, Leasing und DaaS (Device as a Service) nutzt er die Geräte nur. DaaS enthält zusätzlich Service.'
    },
    {
      id: 'leasingrate', type: 'number', points: 4, lexikon: 'finanzierung', unit: '€ pro Monat', live: true,
      title: 'Die Leasingrate',
      scene: [{ who: MARIO, text: 'Was würde ich denn pro Monat zahlen, wenn ich lease?' }],
      hint: 'Leasingrate = Anschaffungswert × Leasingfaktor ÷ 100. Auf Cent runden.',
      generate() {
        const lap = dev('lap-e14', 'Laptop'), tab = dev('tab-active5', 'Tablet'), mon = dev('mon-kueche', 'Küchenmonitor');
        const f = MB.finance(); const A = lap.price + 2 * tab.price + mon.price; const rate = Math.round(A * f.leasingFaktor) / 100;
        return {
          question: `Mario will diese Geräte leasen: 1 × ${lap.name} (${eur(lap.price)}), 2 × ${tab.name} (je ${eur(tab.price)}) und 1 × ${mon.name} (${eur(mon.price)}). Die Leasinggesellschaft rechnet mit einem Leasingfaktor von ${String(f.leasingFaktor).replace('.', ',')} % bei ${f.leasingMonate} Monaten Laufzeit. Wie hoch ist die monatliche Leasingrate?`,
          answer: rate, tolerance: 0.05,
          explain: `Anschaffungswert: ${eur(lap.price)} + 2 × ${eur(tab.price)} + ${eur(mon.price)} = ${eur(A)}. Rate = ${eur(A)} × ${String(f.leasingFaktor).replace('.', ',')} ÷ 100 = ${eur(rate)} pro Monat.`
        };
      }
    },
    {
      id: 'leasingkosten', type: 'number', points: 4, lexikon: 'finanzierung', unit: '€', live: true,
      title: 'Was kostet Leasing mehr?',
      scene: [{ who: MARIO, text: 'Und wie viel zahle ich am Ende drauf im Vergleich zum Kauf?' }],
      hint: 'Leasingkosten gesamt = Rate × Laufzeit. Mehrkosten = Leasingkosten gesamt − Kaufpreis.',
      generate() {
        const lap = dev('lap-e14', 'Laptop'), tab = dev('tab-active5', 'Tablet'), mon = dev('mon-kueche', 'Küchenmonitor');
        const f = MB.finance(); const A = lap.price + 2 * tab.price + mon.price; const rate = Math.round(A * f.leasingFaktor) / 100;
        const total = Math.round(rate * f.leasingMonate * 100) / 100; const mehr = Math.round((total - A) * 100) / 100;
        return {
          question: `Gleiche Geräte wie in der Aufgabe davor: Anschaffungswert ${eur(A)}, Leasingfaktor ${String(f.leasingFaktor).replace('.', ',')} %, Laufzeit ${f.leasingMonate} Monate. Wie viel Euro kostet das Leasing über die ganze Laufzeit mehr als ein Kauf?`,
          answer: mehr, tolerance: 1,
          explain: `Rate ${eur(rate)} × ${f.leasingMonate} Monate = ${eur(total)}. Mehrkosten: ${eur(total)} − ${eur(A)} = ${eur(mehr)}. Dafür bleibt Marios Geld im Betrieb (Liquidität) und die Raten sind als Betriebsausgaben planbar.`
        };
      }
    },
    {
      id: 'empfehlung', type: 'decision', points: 5, lexikon: 'finanzierung',
      title: 'Eure Empfehlung',
      scene: [{ who: MARIO, text: 'Also: Ich habe wenig Erspartes, will jeden Monat wissen, was es kostet, in drei Jahren neue Technik – und ich habe keine Lust, mich um Updates und Reparaturen zu kümmern. Einen IT-Mitarbeiter habe ich auch nicht.' }],
      question: 'Welche Beschaffungsart empfehlt ihr Mario?',
      options: [
        { text: 'Kauf aus eigenen Mitteln', score: 0.2, effects: { zufriedenheit: -4 }, feedback: 'Mario hat kaum Erspartes – der Kauf würde seine Liquidität aufbrauchen.' },
        { text: 'Bankkredit und Kauf', score: 0.4, feedback: 'Möglich, aber Mario muss sich weiter selbst um Service kümmern und trägt das Risiko veralteter Technik.' },
        { text: 'Miete', score: 0.3, feedback: 'Miete ist für kurze Zeiträume gedacht und auf drei Jahre meist am teuersten.' },
        { text: 'Leasing über 36 Monate', score: 0.8, effects: { zufriedenheit: 2 }, feedback: 'Gut: planbare Raten, Austausch nach 36 Monaten. Updates und Reparaturen bleiben aber an Mario hängen.' },
        { text: 'Device as a Service (DaaS)', score: 1, effects: { zufriedenheit: 6 }, feedback: 'Passt perfekt: fester Monatspreis je Gerät, Service inklusive, Austausch nach Laufzeitende – ideal ohne eigenen IT-Mitarbeiter.' }
      ],
      explain: 'Entscheidend sind Liquidität, Planbarkeit, Nutzungsdauer und Servicebedarf. Ohne eigene IT ist ein Rundum-Paket (DaaS) oft die wirtschaftlich und organisatorisch beste Lösung.'
    },
    {
      id: 'pflichtenheft', type: 'text', points: 12, lexikon: 'lastenheft', minWords: 60, maxWords: 260,
      title: 'Auszug aus eurem Pflichtenheft',
      scene: [{ who: CHEFIN, text: 'Jetzt schreiben wir es ordentlich auf. Mario soll sehen, wie wir jede seiner Anforderungen erfüllen.' }],
      question: 'Schreibt einen Pflichtenheft-Auszug zu drei Lastenheft-Anforderungen: (1) Küchenbildschirm aus 2 m lesbar und spritzwassergeschützt, (2) Gerät für den Pizzaboten mit mind. 7 h Akku, bei Sonne lesbar, (3) leiser Kassen-PC. Nennt jeweils das Gerät aus dem Katalog (WOMIT), wie es die Anforderung erfüllt (WIE, mit Werten) und den Preis.',
      checklist: [
        'Alle drei Anforderungen werden behandelt.',
        'Zu jeder Anforderung wird ein konkretes Gerät aus dem Katalog genannt.',
        'Es wird mit technischen Werten begründet, wie die Anforderung erfüllt wird (z. B. IP54, cd/m², Stunden, dB).',
        'Die Preise werden genannt und stimmen mit dem Katalog überein.',
        'Die Gliederung ist klar (Anforderung → Lösung → Begründung).',
        'Fachsprache ist richtig verwendet, der Text ist weitgehend fehlerfrei.'
      ],
      sample: 'Beispiel: (1) Küchenbildschirm: Elo 2203LM 22 Zoll Touchmonitor. Die Front ist nach IP54 gegen Spritzwasser geschützt, 22 Zoll Full HD sind aus 2 m gut lesbar, Bedienung per Touch auch mit Handschuh. (2) Gerät für den Pizzaboten: Samsung Galaxy Tab Active5 – Akku 13 h und wechselbar, 600 cd/m², LTE, IP68 und sturzfest. (3) Kassen-PC: im Konfigurator zusammengestellt mit gedämmtem Gehäuse und Kühler unter 25 dB(A). Preise laut Katalog.'
    },
    {
      id: 'ereignis3', type: 'decision', points: 6, lexikon: 'mobilgeraete',
      title: 'Ereignis!',
      variants: [
        {
          scene: [{ who: MARIO, text: 'Schaut mal, im Elektromarkt gibt es einen Laptop für 399 Euro! Warum soll ich eurem teuren nehmen?' }],
          question: 'Wie antwortet ihr Mario?',
          options: [
            { text: '„Dann nehmen Sie halt den.“', score: 0, effects: { zufriedenheit: -6 }, feedback: 'Ihr gebt die Beratung auf – und Mario merkt später, dass der Laptop nicht passt.' },
            { text: 'Sachlich vergleichen: Windows Home statt Pro (keine Anmeldung im Firmennetz), 1 Jahr statt 3 Jahre Garantie, kein Vor-Ort-Service, schwerer und kürzere Akkulaufzeit.', score: 1, effects: { zufriedenheit: 5 }, feedback: 'Genau: Ihr zeigt anhand der Anforderungen, warum ein Geschäftsgerät auf Dauer günstiger ist.' },
            { text: 'Den Preis eures Angebots ohne Begründung auf 399 € senken.', score: 0.2, effects: { kasse: -400 }, feedback: 'Ihr verliert Geld – und das Gerät erfüllt trotzdem die Anforderungen nicht besser.' },
            { text: 'Sagen, dass Elektromärkte grundsätzlich schlechte Ware verkaufen.', score: 0.1, effects: { zufriedenheit: -3 }, feedback: 'Pauschales Schlechtreden wirkt unprofessionell.' }
          ]
        },
        {
          scene: [{ who: 'Großhändler', text: 'Achtung: Die Speicherpreise steigen nächste Woche um 40 %. Unser Angebot gilt nur noch bis Freitag!' }],
          question: 'Was macht ihr?',
          options: [
            { text: 'Sofort alles bestellen, Mario erfährt es später.', score: 0.3, effects: { zufriedenheit: -4 }, feedback: 'Schnell, aber ohne Auftrag und Freigabe des Kunden riskant.' },
            { text: 'Mario sofort informieren, Varianten zeigen (z. B. jetzt bestellen oder kleinerer Speicher) und seine Freigabe einholen.', score: 1, effects: { zufriedenheit: 5 }, feedback: 'Richtig: Transparenz und eine schnelle Entscheidung des Kunden.' },
            { text: 'Abwarten, vielleicht sinken die Preise wieder.', score: 0, effects: { kasse: -300, tage: 3 }, feedback: 'Spekulieren auf Kosten des Kunden geht meist schief.' },
            { text: 'Die Preissteigerung still auf Marios Rechnung aufschlagen.', score: 0, effects: { zufriedenheit: -12 }, feedback: 'Heimliche Preiserhöhungen zerstören Vertrauen.' }
          ]
        }
      ],
      explain: 'Bei Abweichungen vom Plan gilt immer: Kunden informieren, Alternativen mit Folgen zeigen, Entscheidung dokumentieren.'
    }
  ]
};

// ===================================================================
// Episode 4 – Kapitel 2.8 (gemeinsame Geräteliste, Preise aus Mainboard 3D)
// ===================================================================
const r2 = n => Math.round(n * 100) / 100;
const pz = n => String(n).replace('.', ',') + ' %';
const KASSEN_PC = ['cpu-i3-13100', 'mb-b760m-ds3h-ddr4', 'ram-d4-2x16-3200', 'ssd-sn770-1tb', 'cool-nh-l9i', 'psu-sp10-450', 'case-define7c'];
const PAKET = [['lap-e14', 1], ['tab-active5', 2], ['mon-kueche', 1], ['mon-kunde', 1], ['kas-bon', 1], ['kas-lade', 1], ['kas-tse', 1], ['kas-lizenz', 1]];
const K = { rabatt: 10, skonto: 2, bezugskosten: 49, hk: 25, gewinn: 12, kSkonto: 2, kRabatt: 5, ust: 19,
  lohn: 40800, agAnteil: 21, gemein: 36000, stunden: 1400, gZuschlag: 15,
  dl: [['Netzwerk in der Filiale verkabeln', 6], ['Kassen-PC aufbauen und einrichten', 4], ['Laptop und Tablets einrichten', 3], ['Kassensoftware und TSE einrichten', 4], ['Personal schulen', 3]], anfahrt: 2, anfahrtPreis: 35,
  betrieb: [['Strom aller Geräte', 180], ['Wartungsvertrag „Gastro-Sorglos“', 360], ['Software-Updates Kasse', 240]], jahre: 3, entsorgung: 50,
  nutzen: [['weniger verlorene Bestellungen: 15 pro Monat × 9 € Deckungsbeitrag', 135], ['Zeitersparnis: 12 Stunden pro Monat × 14 € Lohnkosten', 168]], laufend: 65 };

function basis4() {
  const cat = MB.catalog(); const P = Object.fromEntries(cat.parts.map(x => [x.id, x]));
  const pcParts = KASSEN_PC.map(id => P[id]).filter(Boolean);
  const pcPreis = pcParts.reduce((a, x) => a + x.price, 0);
  const rows = [{ name: 'Kassen-PC (Referenzkonfiguration)', menge: 1, ep: pcPreis }]
    .concat(PAKET.map(([id, m]) => { const d = MB.device(id) || { name: id, price: 0 }; return { name: d.name, menge: m, ep: d.price }; }));
  rows.forEach(r => { r.summe = r.menge * r.ep; });
  const L = rows.reduce((a, r) => a + r.summe, 0);
  const zep = r2(L * (1 - K.rabatt / 100)), bep = r2(zep * (1 - K.skonto / 100)), bp = r2(bep + K.bezugskosten);
  const sk = r2(bp * (1 + K.hk / 100)), bvp = r2(sk * (1 + K.gewinn / 100)), zvp = r2(bvp / (1 - K.kSkonto / 100)), lvp = r2(zvp / (1 - K.kRabatt / 100));
  const lohnkosten = r2(K.lohn * (1 + K.agAnteil / 100)); const skStd = r2((lohnkosten + K.gemein) / K.stunden); const satz = r2(skStd * (1 + K.gZuschlag / 100));
  const dlStunden = K.dl.reduce((a, d) => a + d[1], 0); const dl = r2(dlStunden * satz + K.anfahrt * K.anfahrtPreis);
  const angebotNetto = r2(zvp + dl); // Kundenrabatt ist abgezogen, Skonto erst bei Zahlung
  const betriebJahr = K.betrieb.reduce((a, b) => a + b[1], 0); const tco = r2(angebotNetto + betriebJahr * K.jahre + K.entsorgung);
  const nutzenMonat = K.nutzen.reduce((a, b) => a + b[1], 0) - K.laufend;
  const amort = Math.round(angebotNetto / nutzenMonat * 10) / 10;
  const roi = Math.round(((nutzenMonat * 36 - angebotNetto) / angebotNetto) * 1000) / 10;
  return { rows, pcInfo: pcParts.map(x => `${x.name} (${eur(x.price)})`).join(', '), L, zep, bep, bp, sk, bvp, zvp, lvp, lohnkosten, skStd, satz, dlStunden, dl, angebotNetto, betriebJahr, tco, nutzenMonat, amort, roi, version: MB.status().version };
}
const listeTable = b => ({ title: 'Geräteliste – Listeneinkaufspreise netto (Katalog des Großhändlers)', head: ['Artikel', 'Einzelpreis', 'Gesamt'], num: [1, 2], plain: true,
  rows: b.rows.map(r => [`${r.menge} × ${r.name}`, eur(r.ep), eur(r.summe)]).concat([['Summe', '', eur(b.L)]]),
  note: b.pcInfo ? 'Kassen-PC = ' + b.pcInfo : '' });

const ep4 = {
  id: 'ep4', nr: 4, kapitel: '2.8', ready: true, revenue: 4000, basis: basis4,
  title: 'Das Angebot',
  teaser: 'Kalkuliert euer Angebot – Handelskalkulation, Stundensatz, TCO und Amortisation. Mario vergibt den Auftrag!',
  intro: [
    { who: CHEFIN, text: 'Damit alle Angebote vergleichbar sind, hat Mario eine feste Geräteliste vorgegeben. Die Einkaufspreise stehen im Katalog unseres Großhändlers.' },
    { who: MARIO, text: 'Ich will ein sauberes Angebot: Geräte, Arbeitszeit, alles drin. Und sagt mir, wann sich das für mich rechnet!' },
    { who: 'Erzähler', text: 'Jetzt entscheidet sich die Ausschreibung: Die Firma mit dem besten Ergebnis bekommt den Auftrag.' }
  ],
  outro: [
    { who: MARIO, text: 'Das ist ein Angebot, das ich verstehe. Ich unterschreibe!' },
    { who: 'Erzähler', text: 'Die vierte Filiale wächst auf eurer Stadtkarte. Schaut in der Rangliste nach, wer die Ausschreibung gewonnen hat.' }
  ],
  tasks: [
    {
      id: 'fixvar', type: 'match', points: 6, lexikon: 'kosten',
      title: 'Fixe oder variable Kosten?',
      scene: [{ who: CHEFIN, text: 'Bevor wir kalkulieren: Welche Kosten hat unsere Firma immer – und welche nur, wenn wir einen Auftrag ausführen?' }],
      question: 'Ordnet die Kosten eurer IT-Firma zu.',
      categories: ['fixe Kosten', 'variable Kosten'],
      items: [
        { text: 'Miete für Büro und Lager', answer: 'fixe Kosten' },
        { text: 'Gehälter der fest angestellten Mitarbeiter', answer: 'fixe Kosten' },
        { text: 'Leasingrate für den Firmenwagen', answer: 'fixe Kosten' },
        { text: 'Einkauf der Geräte für Marios Filiale', answer: 'variable Kosten' },
        { text: 'Kabel und Kleinmaterial für die Installation', answer: 'variable Kosten' },
        { text: 'Kraftstoff für die Fahrten zu Kunden', answer: 'variable Kosten' }
      ],
      explain: 'Fixe Kosten fallen unabhängig von der Auftragsmenge an. Variable Kosten steigen und fallen mit der Menge der Aufträge.'
    },
    {
      id: 'buchfuehrung', type: 'match', points: 6, lexikon: 'buchfuehrung',
      title: 'Welche Buchführung?',
      scene: [{ who: MARIO, text: 'Mein Steuerberater redet von EÜR und Bilanz. Was betrifft mich, was betrifft eure GmbH?' }],
      question: 'Ordnet jede Aussage der Einnahmen-Überschuss-Rechnung (EÜR) oder der doppelten Buchführung mit Bilanz zu.',
      categories: ['EÜR', 'doppelte Buchführung (Bilanz)'],
      items: [
        { text: 'Gewinn = Betriebseinnahmen − Betriebsausgaben (Zuflussprinzip).', answer: 'EÜR' },
        { text: 'Erlaubt für Freiberufler und kleine Gewerbetreibende ohne Buchführungspflicht.', answer: 'EÜR' },
        { text: 'Mario als Einzelunternehmer mit unter 800.000 € Umsatz und 80.000 € Gewinn darf sie nutzen.', answer: 'EÜR' },
        { text: 'Pflicht für eure IT-Firma als GmbH (Kaufmann kraft Rechtsform).', answer: 'doppelte Buchführung (Bilanz)' },
        { text: 'Jeder Geschäftsvorfall wird im Soll und im Haben gebucht.', answer: 'doppelte Buchführung (Bilanz)' },
        { text: 'Zum Jahresende werden Vermögen und Schulden gegenübergestellt, dazu kommt eine Gewinn- und Verlustrechnung.', answer: 'doppelte Buchführung (Bilanz)' }
      ],
      explain: 'Kaufleute nach HGB (z. B. GmbH) müssen doppelt buchen und bilanzieren. Kleine Einzelunternehmen (Grenzen § 241a HGB / § 141 AO: 800.000 € Umsatz, 80.000 € Gewinn) und Freiberufler dürfen die einfachere EÜR nutzen.'
    },
    {
      id: 'schema', type: 'order', points: 8, lexikon: 'handelskalkulation',
      title: 'Das Kalkulationsschema',
      scene: [{ who: CHEFIN, text: 'Unser Azubi hat das Kalkulationsschema durcheinandergebracht. Bringt die Zwischenergebnisse in die richtige Reihenfolge!' }],
      question: 'Sortiert die Stufen der Handelskalkulation vom Einkauf bis zum Verkauf.',
      steps: [
        'Listeneinkaufspreis (Preis laut Katalog des Großhändlers)',
        'Zieleinkaufspreis (nach Abzug des Liefererrabatts)',
        'Bareinkaufspreis (nach Abzug des Liefererskontos)',
        'Bezugspreis / Einstandspreis (plus Bezugskosten wie Fracht)',
        'Selbstkostenpreis (plus Handlungskosten)',
        'Barverkaufspreis (plus Gewinn)',
        'Zielverkaufspreis (plus Kundenskonto)',
        'Listenverkaufspreis netto (plus Kundenrabatt)'
      ],
      explain: 'Bezugskalkulation (Einkauf): Listeneinkaufspreis → Bezugspreis. Verkaufskalkulation: Bezugspreis → Selbstkosten → Listenverkaufspreis. Danach kommt noch die Umsatzsteuer dazu.'
    },
    {
      id: 'bezugspreis', type: 'number', points: 6, lexikon: 'handelskalkulation', unit: '€', live: true,
      title: 'Was kosten uns die Geräte?',
      scene: [{ who: 'Großhändler', text: 'Für euch als Fachhändler gibt es 10 % Rabatt. Bei Zahlung innerhalb von 10 Tagen nochmal 2 % Skonto. Die Lieferung kostet pauschal 49 €.' }],
      hint: 'Listeneinkaufspreis − Liefererrabatt = Zieleinkaufspreis − Liefererskonto = Bareinkaufspreis + Bezugskosten = Bezugspreis. Jeden Schritt auf Cent runden.',
      generate(seed, b) {
        return {
          table: listeTable(b),
          question: `Berechnet den Bezugspreis für die gesamte Geräteliste. Liefererrabatt ${pz(K.rabatt)}, Liefererskonto ${pz(K.skonto)}, Bezugskosten ${eur(K.bezugskosten)}.`,
          answer: b.bp, tolerance: 0.5,
          explain: `Listeneinkaufspreis ${eur(b.L)} − ${pz(K.rabatt)} Rabatt = Zieleinkaufspreis ${eur(b.zep)} − ${pz(K.skonto)} Skonto = Bareinkaufspreis ${eur(b.bep)} + Bezugskosten ${eur(K.bezugskosten)} = Bezugspreis ${eur(b.bp)}.`
        };
      }
    },
    {
      id: 'verkaufspreis', type: 'number', points: 8, lexikon: 'handelskalkulation', unit: '€', live: true,
      title: 'Der Verkaufspreis',
      scene: [{ who: CHEFIN, text: 'Ich habe den Bezugspreis nachgerechnet – damit rechnen alle weiter. Jetzt kommen unsere Kosten und unser Gewinn drauf.' }],
      hint: 'Selbstkosten = Bezugspreis + Handlungskosten (vom Hundert). Barverkaufspreis = Selbstkosten + Gewinn (vom Hundert). Kundenskonto und Kundenrabatt werden IM HUNDERT gerechnet: Zielverkaufspreis = Barverkaufspreis ÷ 0,98; Listenverkaufspreis = Zielverkaufspreis ÷ 0,95.',
      generate(seed, b) {
        return {
          question: `Bezugspreis: ${eur(b.bp)}. Eure Firma rechnet mit ${pz(K.hk)} Handlungskosten und ${pz(K.gewinn)} Gewinn. Mario soll ${pz(K.kSkonto)} Skonto und ${pz(K.kRabatt)} Rabatt bekommen können. Wie hoch ist der Listenverkaufspreis (netto) der Geräte?`,
          answer: b.lvp, tolerance: 1,
          explain: `Bezugspreis ${eur(b.bp)} + ${pz(K.hk)} = Selbstkosten ${eur(b.sk)} + ${pz(K.gewinn)} = Barverkaufspreis ${eur(b.bvp)}. Kundenskonto im Hundert: ${eur(b.bvp)} ÷ 0,98 = Zielverkaufspreis ${eur(b.zvp)}. Kundenrabatt im Hundert: ${eur(b.zvp)} ÷ 0,95 = Listenverkaufspreis ${eur(b.lvp)}.`
        };
      }
    },
    {
      id: 'stundensatz', type: 'number', points: 6, lexikon: 'stundensatz', unit: '€ pro Stunde', live: true,
      title: 'Was kostet eine Technikerstunde?',
      scene: [{ who: CHEFIN, text: 'Die Geräte sind das eine – aber unser Techniker arbeitet auch zwei Tage in Marios Filiale. Was müssen wir pro Stunde verlangen?' }],
      hint: 'Stundensatz = (Lohnkosten + anteilige Gemeinkosten) ÷ produktive Stunden, dann Gewinnzuschlag. Zwischenergebnisse auf Cent runden.',
      generate(seed, b) {
        return {
          question: `Euer Techniker verdient ${eur(K.lohn)} brutto im Jahr. Dazu kommen ${pz(K.agAnteil)} Arbeitgeberanteil zur Sozialversicherung. Auf ihn entfallen ${eur(K.gemein)} Gemeinkosten pro Jahr (Fahrzeug, Werkzeug, Büro, Verwaltung). Er arbeitet ${K.stunden.toLocaleString('de-DE')} produktive (beim Kunden abrechenbare) Stunden im Jahr. Ihr rechnet ${pz(K.gZuschlag)} Gewinnzuschlag. Wie hoch ist der Stundensatz (netto)?`,
          answer: b.satz, tolerance: 0.05,
          explain: `Lohnkosten: ${eur(K.lohn)} × 1,${String(K.agAnteil).padStart(2, '0')} = ${eur(b.lohnkosten)}. + Gemeinkosten ${eur(K.gemein)} = ${eur(r2(b.lohnkosten + K.gemein))}. ÷ ${K.stunden.toLocaleString('de-DE')} h = ${eur(b.skStd)} Selbstkosten je Stunde. + ${pz(K.gZuschlag)} Gewinn = ${eur(b.satz)} pro Stunde.`
        };
      }
    },
    {
      id: 'dienstleistung', type: 'number', points: 4, lexikon: 'stundensatz', unit: '€', live: true,
      title: 'Der Dienstleistungsanteil',
      scene: [{ who: CHEFIN, text: 'Hier ist unsere Arbeitsplanung für die Filiale. Rechnet aus, was wir dafür berechnen.' }],
      hint: 'Summe der Stunden × Stundensatz + Anfahrten.',
      generate(seed, b) {
        return {
          table: { head: ['Tätigkeit', 'Stunden'], rows: K.dl.map(d => [d[0], String(d[1])]).concat([['Summe', String(b.dlStunden)]]) },
          question: `Stundensatz: ${eur(b.satz)}. Dazu kommen ${K.anfahrt} Anfahrten zu je ${eur(K.anfahrtPreis)} pauschal. Wie hoch ist der Dienstleistungsanteil (netto) im Angebot?`,
          answer: b.dl, tolerance: 0.5,
          explain: `${b.dlStunden} h × ${eur(b.satz)} = ${eur(r2(b.dlStunden * b.satz))} + ${K.anfahrt} × ${eur(K.anfahrtPreis)} = ${eur(b.dl)}.`
        };
      }
    },
    {
      id: 'tco', type: 'number', points: 5, lexikon: 'tco', unit: '€', live: true,
      title: 'Was kostet die Technik wirklich? (TCO)',
      scene: [{ who: MARIO, text: 'Der Anschaffungspreis ist doch nicht alles, oder? Was kostet mich das Ganze in drei Jahren?' }],
      hint: 'TCO = Anschaffungskosten + laufende Kosten über die Nutzungsdauer + Kosten am Ende (z. B. Entsorgung).',
      generate(seed, b) {
        return {
          table: { head: ['Laufende Kosten pro Jahr', 'Betrag'], rows: K.betrieb.map(x => [x[0], eur(x[1])]).concat([['Summe pro Jahr', eur(b.betriebJahr)]]) },
          question: `Euer Angebot an Mario beträgt netto ${eur(b.angebotNetto)} (Geräte nach Abzug des Kundenrabatts: ${eur(b.zvp)}, plus Dienstleistung ${eur(b.dl)}). Die Nutzungsdauer ist ${K.jahre} Jahre, am Ende kostet die Entsorgung ${eur(K.entsorgung)}. Wie hoch sind die Gesamtkosten (Total Cost of Ownership) für Mario?`,
          answer: b.tco, tolerance: 0.5,
          explain: `${eur(b.angebotNetto)} + ${K.jahre} × ${eur(b.betriebJahr)} + ${eur(K.entsorgung)} = ${eur(b.tco)}. Die laufenden Kosten machen einen großen Teil der Gesamtkosten aus – darum lohnt der Blick über den Kaufpreis hinaus.`
        };
      }
    },
    {
      id: 'amortisation', type: 'number', points: 5, lexikon: 'roi', unit: 'Monate', live: true,
      title: 'Wann rechnet sich das?',
      scene: [{ who: MARIO, text: 'Ihr sagt, mit der neuen Technik verdiene ich mehr. Wann habe ich das Geld wieder drin?' }],
      hint: 'Amortisationsdauer = Investition ÷ monatlicher Nutzen (Rückfluss). Auf eine Nachkommastelle runden.',
      generate(seed, b) {
        return {
          table: { head: ['Nutzen und laufende Kosten pro Monat', 'Betrag'], rows: K.nutzen.map(x => [x[0], '+ ' + eur(x[1])]).concat([['laufende Kosten (Strom, Wartung, Updates)', '− ' + eur(K.laufend)], ['Rückfluss pro Monat', eur(b.nutzenMonat)]]) },
          question: `Investition: ${eur(b.angebotNetto)} netto. Nach wie vielen Monaten hat sich die Investition für Mario amortisiert?`,
          answer: b.amort, tolerance: 0.15,
          explain: `${eur(b.angebotNetto)} ÷ ${eur(b.nutzenMonat)} pro Monat = ${String(b.amort).replace('.', ',')} Monate. Danach verdient Mario mit der Technik Geld.`
        };
      }
    },
    {
      id: 'roi', type: 'number', points: 4, lexikon: 'roi', unit: '%', live: true,
      title: 'Die Rendite der Investition (ROI)',
      scene: [{ who: MARIO, text: 'Und wie viel Prozent bringt mir das in drei Jahren?' }],
      hint: 'ROI = (Rückfluss gesamt − Investition) ÷ Investition × 100. Auf eine Nachkommastelle runden.',
      generate(seed, b) {
        return {
          question: `Investition: ${eur(b.angebotNetto)}. Rückfluss: ${eur(b.nutzenMonat)} pro Monat über 36 Monate. Wie hoch ist der Return on Investment (ROI) nach drei Jahren?`,
          answer: b.roi, tolerance: 0.2,
          explain: `Rückfluss gesamt: 36 × ${eur(b.nutzenMonat)} = ${eur(36 * b.nutzenMonat)}. ROI = (${eur(36 * b.nutzenMonat)} − ${eur(b.angebotNetto)}) ÷ ${eur(b.angebotNetto)} × 100 = ${String(b.roi).replace('.', ',')} %.`
        };
      }
    },
    {
      id: 'angebot', type: 'text', points: 12, lexikon: 'angebot', minWords: 70, maxWords: 300, live: true,
      title: 'Das Angebot an Mario',
      scene: [{ who: CHEFIN, text: 'Jetzt fassen wir alles zu einem richtigen Angebot zusammen. Mario muss alles nachvollziehen können!' }],
      generate(seed, b) {
        return {
          question: `Schreibt das Angebot an Mario. Verwendet diese Werte: Geräte laut Liste, Listenverkaufspreis ${eur(b.lvp)} abzüglich ${pz(K.kRabatt)} Rabatt (= ${eur(b.zvp)}), Dienstleistung ${eur(b.dl)} (${b.dlStunden} Stunden + Anfahrten). Ergänzt Umsatzsteuer ${pz(K.ust)}, den Bruttobetrag, ${pz(K.kSkonto)} Skonto bei Zahlung innerhalb von 10 Tagen, Lieferzeit und wie lange das Angebot gilt.`
        };
      },
      checklist: [
        'Anrede, Bezug (Angebot Nr./Datum) und Gruß sind vorhanden.',
        'Geräte und Dienstleistung sind als eigene Positionen aufgeführt.',
        'Rabatt ist richtig abgezogen und der Nettobetrag stimmt.',
        'Umsatzsteuer (19 %) und Bruttobetrag sind richtig berechnet.',
        'Zahlungsbedingungen (Skonto, Zahlungsziel), Lieferzeit und Gültigkeit des Angebots sind genannt.',
        'Der Text ist kundenfreundlich, übersichtlich und weitgehend fehlerfrei.'
      ],
      sample: 'Beispiel: Angebot Nr. 2026-041 vom 07.12.2026. Sehr geehrter Herr Mario, vielen Dank für Ihre Anfrage. Pos. 1 Geräte laut Liste: Listenpreis … abzüglich 5 % Rabatt = … € netto. Pos. 2 Installation, Einrichtung und Schulung (20 Std.) inkl. 2 Anfahrten: … € netto. Summe netto … €, zzgl. 19 % USt … €, Gesamtbetrag … € brutto. Zahlbar innerhalb von 30 Tagen netto oder innerhalb von 10 Tagen mit 2 % Skonto. Lieferzeit ca. 2 Wochen nach Auftrag. Das Angebot gilt bis zum 31.01.2027. Wir freuen uns auf Ihren Auftrag. Mit freundlichen Grüßen …'
    },
    {
      id: 'ereignis4', type: 'decision', points: 6, lexikon: 'handelskalkulation',
      title: 'Ereignis!',
      variants: [
        {
          scene: [{ who: MARIO, text: 'Euer Angebot ist gut. Aber 10 % mehr Rabatt – sonst nehme ich die andere Firma!' }],
          question: 'Wie reagiert ihr auf Marios Forderung?',
          options: [
            { text: 'Sofort zusagen – Hauptsache, wir bekommen den Auftrag.', score: 0.2, effects: { kasse: -500 }, feedback: 'Euer Gewinn schmilzt. Wer sofort nachgibt, wirkt außerdem, als wäre der Preis vorher zu hoch gewesen.' },
            { text: 'Die Preisuntergrenze (Selbstkosten) im Blick behalten und ein Gegenangebot machen: etwas Rabatt nur gegen einen 3-Jahres-Wartungsvertrag oder einen kleineren Leistungsumfang.', score: 1, effects: { zufriedenheit: 5 }, feedback: 'Professionell: Ihr gebt nur gegen eine Gegenleistung nach und bleibt über euren Selbstkosten.' },
            { text: 'Rabatt bis unter die Selbstkosten geben, das holen wir später rein.', score: 0, effects: { kasse: -1200 }, feedback: 'Unter Selbstkosten macht ihr mit jedem Auftrag Verlust.' },
            { text: 'Kategorisch ablehnen und das Gespräch beenden.', score: 0.3, effects: { zufriedenheit: -6 }, feedback: 'Der Preis ist geschützt, aber der Kunde fühlt sich nicht ernst genommen.' }
          ]
        },
        {
          scene: [{ who: MARIO, text: 'Die Konkurrenz ist 20 % billiger! Allerdings ohne Schulung und ohne Wartung.' }],
          question: 'Wie überzeugt ihr Mario?',
          options: [
            { text: 'Den Preis sofort um 20 % senken.', score: 0.2, effects: { kasse: -900 }, feedback: 'Damit verdient ihr kaum noch etwas – und vergleicht Äpfel mit Birnen.' },
            { text: 'Die Angebote auf gleicher Basis vergleichen: fehlende Schulung und Wartung einrechnen und mit der TCO über drei Jahre argumentieren.', score: 1, effects: { zufriedenheit: 6 }, feedback: 'Genau: Wer die Gesamtkosten zeigt, verkauft Nutzen statt Preis.' },
            { text: 'Die Konkurrenz schlechtmachen.', score: 0.1, effects: { zufriedenheit: -4 }, feedback: 'Unprofessionell und wenig überzeugend.' },
            { text: 'Schulung und Wartung heimlich aus dem Angebot streichen.', score: 0, effects: { zufriedenheit: -12 }, feedback: 'Mario merkt es spätestens bei der ersten Störung.' }
          ]
        }
      ],
      explain: 'Die Preisuntergrenze liegt langfristig bei den Selbstkosten. Preisnachlässe sollten nur gegen Gegenleistung gewährt werden. Gegen billige Konkurrenz helfen Nutzenargumente und TCO-Vergleiche.'
    }
  ]
};

// ===================================================================
// Episode 5 – Kapitel 2.9 (Lieferanten leiten ihre Preise aus dem Mainboard-3D-Katalog ab)
// ===================================================================
const LIEF = [
  { id: 'A', name: 'TechDirekt Online GmbH', faktor: 0.95, rabatt: 0, skonto: 3, fracht: 79, tage: 14, ziel: '14 Tage', service: 'Einsenden an das Zentrallager', kurzService: 'Einsenden', bewertung: '3,6/5' },
  { id: 'B', name: 'Allgäu IT-Distribution KG', faktor: 1.00, rabatt: 8, skonto: 2, fracht: 0, tage: 3, ziel: '30 Tage', service: 'Vor-Ort-Austausch am nächsten Werktag', kurzService: 'Vor-Ort', bewertung: '4,7/5' },
  { id: 'C', name: 'MegaByte Handels AG', faktor: 1.02, rabatt: 15, skonto: 2, fracht: 39, tage: 7, ziel: '10 Tage', service: 'Einsenden an den Hersteller', kurzService: 'Hersteller', bewertung: '3,9/5' }
];
const NWA = { krit: [['Preis (Bezugspreis)', 40], ['Lieferzeit', 25], ['Service und Garantie', 20], ['Zuverlässigkeit (Bewertungen)', 15]],
  punkte: { A: [5, 2, 4, 6], B: [8, 10, 9, 8], C: [10, 6, 3, 4] } };
const nwOf = id => r2(NWA.krit.reduce((a, k, i) => a + k[1] / 100 * NWA.punkte[id][i], 0));

function basis5() {
  const b4 = basis4();
  const lief = LIEF.map(l => {
    const lp = r2(b4.L * l.faktor), zep = r2(lp * (1 - l.rabatt / 100)), bep = r2(zep * (1 - l.skonto / 100)), bp = r2(bep + l.fracht);
    return Object.assign({}, l, { lp, zep, bep, bp });
  });
  return { rows: b4.rows, L: b4.L, lief, version: MB.status().version };
}
const liefTable = b => [
  { title: 'Angebote der Großhändler – Preise (gesamte Geräteliste)', head: ['', 'Listenpreis', 'Rabatt', 'Skonto', 'Fracht'], num: [1, 2, 3, 4],
    rows: b.lief.map(l => [l.id, eur(l.lp), pz(l.rabatt), pz(l.skonto), l.fracht ? eur(l.fracht) : 'frei']) },
  { title: 'Lieferung und Service', head: ['', 'Lieferzeit', 'Ziel', 'Service', 'Bewertung'], plain: true,
    rows: b.lief.map(l => [l.id, l.tage + ' Tage', l.ziel, l.kurzService, l.bewertung]),
    note: b.lief.map(l => `${l.id} = ${l.name} (Service: ${l.service})`).join(' · ') + `. Katalogpreis der Geräteliste: ${eur(b.L)}.` }
];
const bezugExplain = l => `${eur(l.lp)} − ${pz(l.rabatt)} Rabatt = ${eur(l.zep)} − ${pz(l.skonto)} Skonto = ${eur(l.bep)} + Fracht ${eur(l.fracht)} = Bezugspreis ${eur(l.bp)}.`;

const ep5 = {
  id: 'ep5', nr: 5, kapitel: '2.9', ready: true, revenue: 3500, basis: basis5,
  title: 'Einkauf beim Großhändler',
  teaser: 'Drei Großhändler, drei Angebote: Beschaffung planen, Angebote vergleichen, Nutzwertanalyse, Verträge und AGB.',
  intro: [
    { who: MARIO, text: 'Ich habe unterschrieben – jetzt liefert mir pünktlich, die Eröffnung steht!' },
    { who: CHEFIN, text: 'Wir kaufen die Geräte nicht blind beim erstbesten Händler. Drei Großhändler haben uns Angebote geschickt. Wir vergleichen genau – Preis ist nicht alles.' }
  ],
  outro: [
    { who: CHEFIN, text: 'Gut eingekauft! Die Ware ist geprüft und eingelagert.' },
    { who: 'Erzähler', text: 'Die fünfte Filiale steht auf eurer Stadtkarte. Jetzt fehlt nur noch die Lieferung und Übergabe.' }
  ],
  tasks: [
    {
      id: 'prozess5', type: 'order', points: 8, lexikon: 'beschaffung',
      title: 'Der Beschaffungsprozess',
      scene: [{ who: CHEFIN, text: 'Unsere Einkaufs-Checkliste ist durcheinandergeraten. Bringt die Schritte in die richtige Reihenfolge!' }],
      question: 'Sortiert die Schritte des Beschaffungsprozesses.',
      steps: [
        'Bedarf ermitteln (Was, wie viel, bis wann?)',
        'Bezugsquellen ermitteln (Lieferantenkartei, Internet, Messen)',
        'Anfragen an mehrere Lieferanten senden',
        'Angebote vergleichen (quantitativ und qualitativ)',
        'Bestellung an den ausgewählten Lieferanten senden',
        'Auftragsbestätigung prüfen',
        'Wareneingang prüfen (Menge, Beschädigung, Mängel)',
        'Rechnung prüfen und fristgerecht bezahlen'
      ],
      explain: 'Die Beschaffung beginnt mit dem Bedarf und endet erst mit der geprüften Rechnung. Wareneingangs- und Rechnungsprüfung gehören dazu, denn Mängel müssen sofort gemeldet werden.'
    },
    {
      id: 'planung', type: 'match', points: 5, lexikon: 'beschaffung',
      title: 'Die Beschaffungsplanung',
      scene: [{ who: CHEFIN, text: 'Bevor wir anfragen, planen wir. Welche Frage gehört zu welchem Teil der Planung?' }],
      question: 'Ordnet jede Überlegung dem passenden Bereich der Beschaffungsplanung zu.',
      categories: ['Bedarfs- und Mengenplanung', 'Zeitplanung', 'Bezugsquellenplanung', 'Kostenplanung'],
      items: [
        { text: 'Wir brauchen 2 Tablets für Toad und den Wochenend-Boten – plus 1 Ersatzgerät für Ausfälle?', answer: 'Bedarfs- und Mengenplanung' },
        { text: 'Die Geräte müssen spätestens 5 Tage vor der Eröffnung da sein, damit wir sie einrichten können.', answer: 'Zeitplanung' },
        { text: 'Welche Großhändler führen robuste Tablets und liefern in die Region?', answer: 'Bezugsquellenplanung' },
        { text: 'Wie hoch darf der Bezugspreis sein, damit unsere Kalkulation aus Episode 4 aufgeht?', answer: 'Kostenplanung' },
        { text: 'Bestellen wir alles auf einmal oder in zwei Lieferungen?', answer: 'Bedarfs- und Mengenplanung' }
      ],
      explain: 'Die Beschaffungsplanung klärt: Was und wie viel (Bedarf/Menge), wann (Zeit), bei wem (Bezugsquelle) und zu welchen Kosten.'
    },
    {
      id: 'vertragsschluss', type: 'match', points: 4, lexikon: 'vertragsschluss',
      title: 'Wann ist der Vertrag geschlossen?',
      scene: [{ who: CHEFIN, text: 'Wichtig: Ab wann sind wir rechtlich gebunden?' }],
      question: 'Ordnet jedem Schritt die rechtliche Bedeutung zu.',
      categories: ['unverbindlich', 'verbindlicher Antrag', 'Annahme – Kaufvertrag kommt zustande'],
      items: [
        { text: 'Eure Anfrage bei drei Großhändlern', answer: 'unverbindlich' },
        { text: 'Ein Katalog oder eine Werbeanzeige des Großhändlers', answer: 'unverbindlich' },
        { text: 'Das Angebot des Großhändlers an euch mit Preis und Frist', answer: 'verbindlicher Antrag' },
        { text: 'Eure Bestellung, die genau dem Angebot entspricht', answer: 'Annahme – Kaufvertrag kommt zustande' }
      ],
      explain: 'Ein Vertrag entsteht durch zwei übereinstimmende Willenserklärungen: Antrag und Annahme. Anfragen und Kataloge sind nur Aufforderungen, ein Angebot abzugeben. Bestellt man ohne vorheriges Angebot, ist die Bestellung der Antrag – dann schließt erst die Auftragsbestätigung den Vertrag.'
    },
    {
      id: 'bezugB', type: 'number', points: 5, lexikon: 'angebotsvergleich', unit: '€', live: true,
      title: 'Angebotsvergleich: Großhändler B',
      scene: [{ who: CHEFIN, text: 'Für Großhändler A habe ich den Bezugspreis schon ausgerechnet. Macht ihr B!' }],
      hint: 'Listenpreis − Rabatt = Zieleinkaufspreis − Skonto = Bareinkaufspreis + Fracht = Bezugspreis. Jeden Schritt auf Cent runden.',
      generate(seed, b) {
        const A = b.lief[0], B = b.lief[1];
        return { table: liefTable(b), question: `Beispiel Großhändler A: ${bezugExplain(A)} Berechnet den Bezugspreis bei Großhändler B (${B.name}).`, answer: B.bp, tolerance: 0.5, explain: 'Großhändler B: ' + bezugExplain(B) };
      }
    },
    {
      id: 'bezugC', type: 'number', points: 5, lexikon: 'angebotsvergleich', unit: '€', live: true,
      title: 'Angebotsvergleich: Großhändler C',
      scene: [{ who: CHEFIN, text: 'Und jetzt C – der hat den höchsten Listenpreis, aber auch den höchsten Rabatt.' }],
      hint: 'Gleicher Rechenweg wie bei B.',
      generate(seed, b) {
        const C = b.lief[2];
        return { table: liefTable(b), question: `Berechnet den Bezugspreis bei Großhändler C (${C.name}). Welcher Großhändler ist danach rein rechnerisch am günstigsten?`, answer: C.bp, tolerance: 0.5,
          explain: 'Großhändler C: ' + bezugExplain(C) + ` Vergleich: A ${eur(b.lief[0].bp)}, B ${eur(b.lief[1].bp)}, C ${eur(C.bp)} – rein rechnerisch ist ${[...b.lief].sort((x, y) => x.bp - y.bp)[0].id} am günstigsten.` };
      }
    },
    {
      id: 'nutzwert', type: 'number', points: 5, lexikon: 'nutzwertanalyse', unit: 'Punkte', live: true,
      title: 'Die Nutzwertanalyse',
      scene: [{ who: MARIO, text: 'Hauptsache, die Geräte sind rechtzeitig da. Wenn ein Tablet kaputtgeht, brauche ich sofort Ersatz!' }],
      hint: 'Nutzwert = Summe aus (Gewichtung × Punkte). Gewichtung als Dezimalzahl, z. B. 40 % = 0,4. Auf zwei Nachkommastellen runden.',
      generate(seed, b) {
        return {
          table: { title: 'Bewertung (Punkte 1–10, 10 = sehr gut)', head: ['Kriterium', 'Gewicht', 'A', 'B', 'C'], num: [1, 2, 3, 4], plain: true,
            rows: NWA.krit.map((k, i) => [k[0], pz(k[1]), String(NWA.punkte.A[i]), String(NWA.punkte.B[i]), String(NWA.punkte.C[i])]).concat([['Nutzwert', '100 %', String(nwOf('A')).replace('.', ','), '?', String(nwOf('C')).replace('.', ',')]]),
            note: `Bezugspreise: A ${eur(b.lief[0].bp)}, B ${eur(b.lief[1].bp)}, C ${eur(b.lief[2].bp)}. Lieferzeiten: A 14, B 3, C 7 Tage.` },
          question: 'Berechnet den Nutzwert von Großhändler B.', answer: nwOf('B'), tolerance: 0.01,
          explain: 'Nutzwert B = ' + NWA.krit.map((k, i) => `${String(k[1] / 100).replace('.', ',')} × ${NWA.punkte.B[i]}`).join(' + ') + ` = ${String(nwOf('B')).replace('.', ',')}. Zum Vergleich: A ${String(nwOf('A')).replace('.', ',')}, C ${String(nwOf('C')).replace('.', ',')}.`
        };
      }
    },
    {
      id: 'wahl', type: 'decision', points: 4, lexikon: 'nutzwertanalyse',
      title: 'Bei wem bestellt ihr?',
      scene: [{ who: CHEFIN, text: 'C ist am billigsten, B hat den höchsten Nutzwert. Wie entscheiden wir?' }],
      question: 'Bei welchem Großhändler bestellt ihr – und warum?',
      options: [
        { text: 'Bei A – der Listenpreis ist am niedrigsten.', score: 0, effects: { tage: 8 }, feedback: 'Der niedrige Listenpreis täuscht: Ohne Rabatt und mit Fracht ist A am teuersten, und 14 Tage Lieferzeit gefährden die Eröffnung.' },
        { text: 'Bei B – höchster Nutzwert: schnelle Lieferung, Vor-Ort-Austausch, zuverlässig. Der Mehrpreis ist durch die Sicherheit für Marios Eröffnung gerechtfertigt.', score: 1, effects: { zufriedenheit: 5 }, feedback: 'Richtig: Die Nutzwertanalyse bezieht die qualitativen Kriterien mit ein, die Mario wichtig sind.' },
        { text: 'Bei C – Preis ist das Einzige, was zählt.', score: 0.4, effects: { kasse: 150, zufriedenheit: -4 }, feedback: 'Günstig im Einkauf, aber schlechter Service. Fällt ein Tablet aus, wartet Mario lange auf Ersatz.' },
        { text: 'Bei allen dreien je ein Drittel bestellen.', score: 0.2, effects: { tage: 3 }, feedback: 'Drei Lieferungen, drei Rechnungen, drei Ansprechpartner – das erhöht nur den Aufwand.' }
      ],
      explain: 'Der quantitative Angebotsvergleich zeigt nur den Preis. Die Nutzwertanalyse bewertet zusätzlich qualitative Kriterien (Lieferzeit, Service, Zuverlässigkeit) nach ihrer Wichtigkeit.'
    },
    {
      id: 'vertragsarten', type: 'match', points: 5, lexikon: 'vertragsarten',
      title: 'Welcher Vertrag ist das?',
      scene: [{ who: CHEFIN, text: 'In diesem Projekt schließen wir viele Verträge. Welche Vertragsart ist es jeweils?' }],
      question: 'Ordnet jeden Vorgang der passenden Vertragsart (BGB) zu.',
      categories: ['Kaufvertrag', 'Werkvertrag', 'Dienstvertrag', 'Mietvertrag', 'Lizenzvertrag'],
      items: [
        { text: 'Ihr kauft die Geräte beim Großhändler.', answer: 'Kaufvertrag' },
        { text: 'Ihr schuldet Mario ein fertig eingerichtetes, funktionierendes Kassennetzwerk.', answer: 'Werkvertrag' },
        { text: 'Mario bucht 10 Stunden Telefon-Support pro Monat – ohne bestimmten Erfolg.', answer: 'Dienstvertrag' },
        { text: 'Für das Stadtfest leiht Mario gegen Entgelt zwei Kassen für ein Wochenende.', answer: 'Mietvertrag' },
        { text: 'Mario erhält das Nutzungsrecht an der Kassensoftware GastroKasse Pro 5.', answer: 'Lizenzvertrag' }
      ],
      explain: 'Kauf: Eigentum gegen Geld (§ 433 BGB). Werk: ein Erfolg wird geschuldet (§ 631). Dienst: Tätigkeit wird geschuldet, kein Erfolg (§ 611). Miete: Gebrauch auf Zeit gegen Entgelt (§ 535). Lizenz: Nutzungsrecht an Software.'
    },
    {
      id: 'agb', type: 'mc', multi: true, points: 6, lexikon: 'agb',
      title: 'Das Kleingedruckte',
      scene: [{ who: CHEFIN, text: 'Lest die AGB von Großhändler C genau! Ein paar Klauseln kommen mir komisch vor.' }],
      question: 'Welche dieser AGB-Klauseln sind unwirksam? (Mehrere Antworten)',
      options: [
        { text: '„Bei Neuware wird jede Gewährleistung ausgeschlossen.“', correct: true, feedback: 'Ein vollständiger Ausschluss der Mängelhaftung bei neuen Sachen benachteiligt unangemessen (§ 307, § 309 Nr. 8 BGB).' },
        { text: '„Die Ware bleibt bis zur vollständigen Bezahlung unser Eigentum.“', feedback: 'Der Eigentumsvorbehalt ist zulässig und üblich (§ 449 BGB).' },
        { text: '„Wir dürfen den Preis nach Vertragsschluss nach eigenem Ermessen erhöhen.“', correct: true, feedback: 'Eine einseitige, unbegrenzte Preiserhöhung ist eine unangemessene Benachteiligung (§ 307 BGB).' },
        { text: '„Mit dem Kauf eines Bondruckers verpflichtet sich der Käufer, 5 Jahre lang Papierrollen bei uns zu beziehen.“', correct: true, feedback: 'Eine überraschende Klausel, mit der niemand rechnen muss, wird nicht Vertragsbestandteil (§ 305c BGB).' },
        { text: '„Erkennbare Mängel sind unverzüglich nach Lieferung zu rügen.“', feedback: 'Zwischen Kaufleuten gilt ohnehin die Rügepflicht (§ 377 HGB).' },
        { text: '„Gerichtsstand ist Memmingen.“', feedback: 'Unter Kaufleuten darf ein Gerichtsstand vereinbart werden (§ 38 ZPO).' }
      ],
      explain: 'AGB werden nur Vertragsbestandteil, wenn auf sie hingewiesen wird und man sie zur Kenntnis nehmen kann. Individuelle Absprachen gehen vor (§ 305b). Überraschende Klauseln gelten nicht (§ 305c), unangemessen benachteiligende sind unwirksam (§§ 307–309 BGB).'
    },
    {
      id: 'bestellung', type: 'text', points: 12, lexikon: 'vertragsschluss', minWords: 60, maxWords: 260, live: true,
      title: 'Die Bestellung',
      scene: [{ who: CHEFIN, text: 'Wir nehmen Großhändler B. Schreibt die Bestellung – so, dass nichts unklar bleibt.' }],
      generate(seed, b) {
        const B = b.lief[1];
        return { table: liefTable(b), question: `Schreibt die Bestellung an ${B.name} (Bezug auf deren Angebot). Nennt die Geräte mit Mengen, Preis und Konditionen (Listenpreis ${eur(B.lp)}, ${pz(B.rabatt)} Rabatt, ${pz(B.skonto)} Skonto, ${B.fracht ? 'Fracht ' + eur(B.fracht) : 'frei Haus'}), den spätesten Liefertermin, die Lieferadresse (Marios neue Filiale) und die Zahlungsbedingungen.` };
      },
      checklist: [
        'Absender, Empfänger, Datum und Betreff „Bestellung“ sind vorhanden.',
        'Es wird auf das Angebot des Großhändlers Bezug genommen (Nummer/Datum).',
        'Alle Geräte sind mit Menge und Bezeichnung aufgeführt.',
        'Preis und Konditionen (Rabatt, Skonto, Fracht) stimmen mit dem Angebot überein.',
        'Liefertermin, Lieferadresse und Zahlungsbedingungen sind eindeutig genannt.',
        'Der Text ist geschäftsmäßig, klar und weitgehend fehlerfrei.'
      ],
      sample: 'Beispiel: Bestellung zu Ihrem Angebot Nr. A-2211 vom 03.12.2026. Sehr geehrte Damen und Herren, wir bestellen zu den Bedingungen Ihres Angebots: 1 Kassen-PC (Referenzkonfiguration), 1 Lenovo ThinkPad E14 Gen 6, 2 Samsung Galaxy Tab Active5, … Listenpreis gesamt … € netto abzüglich 8 % Rabatt, Lieferung frei Haus. Liefertermin: spätestens 14.12.2026. Lieferadresse: Marios Pizza, Filiale 2, … Zahlung innerhalb von 30 Tagen oder innerhalb von 10 Tagen mit 2 % Skonto. Bitte bestätigen Sie den Auftrag. Mit freundlichen Grüßen …'
    },
    {
      id: 'ereignis5', type: 'decision', points: 6, lexikon: 'stoerungen',
      title: 'Ereignis!',
      variants: [
        {
          scene: [{ who: 'Erzähler', text: 'Die Lieferung ist da. Beim Auspacken entdeckt ihr: Ein Tablet hat ein gesprungenes Display. Der Fahrer des Paketdienstes will schnell weiter.' }],
          question: 'Was tut ihr?',
          options: [
            { text: 'Unterschreiben – das klären wir irgendwann später.', score: 0, effects: { kasse: -569 }, feedback: 'Zwischen Kaufleuten müssen Mängel unverzüglich gerügt werden (§ 377 HGB). Wer zu spät rügt, verliert seine Rechte.' },
            { text: 'Schaden auf dem Lieferschein vermerken, fotografieren und sofort schriftlich beim Großhändler rügen; Ersatzlieferung verlangen.', score: 1, effects: { zufriedenheit: 3 }, feedback: 'Richtig: dokumentieren, unverzüglich rügen, Nacherfüllung (Ersatzlieferung) verlangen.' },
            { text: 'Die ganze Lieferung zurückschicken.', score: 0.2, effects: { tage: 4 }, feedback: 'Übertrieben: Nur ein Gerät ist mangelhaft. Die Eröffnung verzögert sich unnötig.' },
            { text: 'Selbst ein Ersatzdisplay einbauen.', score: 0.1, effects: { kasse: -150 }, feedback: 'Damit verliert ihr eure Gewährleistungsrechte und tragt die Kosten selbst.' }
          ]
        },
        {
          scene: [{ who: 'Großhändler', text: 'Tut uns leid, die Tablets kommen erst eine Woche später als bestätigt.' }],
          question: 'Der Liefertermin war fest vereinbart. Was macht ihr?',
          options: [
            { text: 'Einfach warten und Mario nichts sagen.', score: 0, effects: { tage: 7, zufriedenheit: -10 }, feedback: 'Mario erfährt es am Eröffnungstag – das schlechteste Ergebnis.' },
            { text: 'Schriftlich eine kurze, angemessene Nachfrist setzen, Mario informieren und für den Notfall bei Großhändler C eine Ersatzbeschaffung vorbereiten.', score: 1, effects: { zufriedenheit: 4 }, feedback: 'Richtig: Lieferverzug → Nachfrist setzen; danach Rücktritt oder Schadensersatz möglich. Kunde informieren, Plan B vorbereiten.' },
            { text: 'Sofort vom Vertrag zurücktreten, ohne Frist.', score: 0.3, feedback: 'Bei einem nicht als Fixgeschäft vereinbarten Termin braucht es in der Regel erst eine Nachfrist.' },
            { text: 'Dem Großhändler mit einer schlechten Online-Bewertung drohen.', score: 0.1, effects: { zufriedenheit: -2 }, feedback: 'Unprofessionell und rechtlich ohne Wirkung.' }
          ]
        }
      ],
      explain: 'Störungen beim Kaufvertrag: Bei Mängeln unverzüglich rügen (§ 377 HGB) und Nacherfüllung verlangen. Bei Lieferverzug Nachfrist setzen, danach Rücktritt oder Schadensersatz.'
    }
  ]
};

// ===================================================================
// Episode 6 – Kapitel 2.10
// ===================================================================
const RISIKEN = [['Ransomware über eine Phishing-Mail legt Kasse und Daten lahm', 10, 15000], ['Festplattendefekt im Kassen-PC ohne aktuelle Sicherung', 5, 6000], ['Diebstahl eines Tablets des Pizzaboten mit Kundendaten', 20, 1500], ['Stromausfall während des Tagesabschlusses (Datenverlust)', 15, 800]];

const ep6 = {
  id: 'ep6', nr: 6, kapitel: '2.10', ready: true, revenue: 3000,
  title: 'Lieferung und Übergabe',
  teaser: 'Aufbau mit Arbeitsschutz, Risikoanalyse, Entsorgung der Altgeräte und die große Übergabe an Mario.',
  intro: [
    { who: 'Erzähler', text: 'Die Geräte sind da. Morgen früh baut ihr in Marios neuer Filiale auf – übermorgen ist Eröffnung.' },
    { who: MARIO, text: 'Die alte Kasse und den alten Büro-PC nehmt ihr bitte mit. Und erklärt mir alles so, dass ich es auch um Mitternacht noch verstehe!' },
    { who: LUIGI, text: 'Und passt im Gastraum auf: Um 11 Uhr kommen die ersten Gäste – dann muss alles laufen!' }
  ],
  outro: [
    { who: MARIO, text: 'Alles läuft! Die Bestellungen kommen bei mir am Ofen an, Luigi kassiert in Sekunden und Toad findet jede Adresse. Grazie mille!' },
    { who: TOAD, text: 'Versprochen ist versprochen: Die Pizza geht auf mich!' },
    { who: 'Erzähler', text: 'Marios Pizzakette ist komplett. Holt euch eure Urkunde – und im Endlosmodus warten weitere Aufträge.' }
  ],
  tasks: [
    {
      id: 'abnahmevorb', type: 'mc', multi: true, points: 5, lexikon: 'abnahme',
      title: 'Die Abnahme vorbereiten',
      scene: [{ who: CHEFIN, text: 'Bevor Mario unterschreibt, muss alles vorbereitet sein. Was gehört dazu?' }],
      question: 'Was gehört zur Vorbereitung der Abnahme? (Mehrere Antworten)',
      options: [
        { text: 'Eine Prüfliste aus dem Pflichtenheft erstellen: Jede Anforderung wird getestet.', correct: true },
        { text: 'Ein Abnahmeprotokoll vorbereiten (Geräte, Seriennummern, Tests, Mängel, Unterschriften).', correct: true },
        { text: 'Die Dokumentation bereitlegen: Netzwerkplan, Zugangsdaten, Anleitungen, Garantiebelege.', correct: true },
        { text: 'Einen Termin mit Mario vereinbaren, an dem er Zeit für Test und Einweisung hat.', correct: true },
        { text: 'Bekannte kleine Fehler nicht ansprechen, damit Mario schneller unterschreibt.', feedback: 'Verschwiegene Mängel fallen später auf und schaden dem Vertrauen – und rechtlich euch.' },
        { text: 'Die Rechnung vor dem Test vollständig bezahlen lassen.', feedback: 'Beim Werkvertrag wird die Vergütung erst mit der Abnahme fällig (§ 641 BGB).' }
      ],
      explain: 'Eine gute Abnahme ist geplant: Prüfliste aus dem Pflichtenheft, vorbereitetes Protokoll, vollständige Dokumentation und ein fester Termin mit dem Kunden.'
    },
    {
      id: 'abnahmefolgen', type: 'mc', multi: true, points: 4, lexikon: 'abnahme',
      title: 'Was bewirkt die Abnahme?',
      scene: [{ who: MARIO, text: 'Wenn ich das Protokoll unterschreibe – was heißt das dann für mich?' }],
      question: 'Welche rechtlichen Folgen hat die Abnahme beim Werkvertrag? (Mehrere Antworten)',
      options: [
        { text: 'Die Vergütung wird fällig – ihr dürft die Schlussrechnung stellen.', correct: true },
        { text: 'Die Gefahr geht auf Mario über (z. B. bei zufälliger Beschädigung).', correct: true },
        { text: 'Die Verjährungsfrist für Mängelansprüche beginnt zu laufen.', correct: true },
        { text: 'Mario kann danach überhaupt keine Mängel mehr geltend machen.', feedback: 'Mängelansprüche bestehen weiter – nur muss Mario Mängel nach der Abnahme beweisen. Bekannte Mängel muss er sich bei der Abnahme vorbehalten.' }
      ],
      explain: 'Die Abnahme (§ 640 BGB) ist beim Werkvertrag der wichtigste Zeitpunkt: Vergütung fällig, Gefahrübergang, Beginn der Verjährung, Beweislast für Mängel geht auf den Kunden über.'
    },
    {
      id: 'gefaehrdungen', type: 'match', points: 6, lexikon: 'arbeitsschutz',
      title: 'Gefahren beim Aufbau',
      scene: [{ who: CHEFIN, text: 'Bevor wir anfangen: Gefährdungsbeurteilung! Was kann beim Aufbau in der Filiale passieren?' }],
      question: 'Ordnet jede Situation der passenden Gefährdungsart zu.',
      categories: ['elektrische Gefährdung', 'mechanische Gefährdung', 'körperliche Belastung', 'Brandgefahr'],
      items: [
        { text: 'Eine Steckdosenleiste mit beschädigtem Kabel liegt hinter der Theke.', answer: 'elektrische Gefährdung' },
        { text: 'Das Netzwerkkabel läuft quer über den Gang zur Küche.', answer: 'mechanische Gefährdung' },
        { text: 'Scharfe Blechkanten im Gehäuse des Kassen-PCs.', answer: 'mechanische Gefährdung' },
        { text: 'Ein Techniker trägt den 25-kg-Karton mit dem Küchenmonitor allein die Treppe hoch.', answer: 'körperliche Belastung' },
        { text: 'Mehrere Mehrfachsteckdosen sind hintereinander gesteckt, dazu läuft die Fritteuse.', answer: 'Brandgefahr' },
        { text: 'Am Wasserbecken in der Küche wird ein Gerät ohne Schutzart angeschlossen.', answer: 'elektrische Gefährdung' }
      ],
      explain: 'Die Gefährdungsbeurteilung (§ 5 ArbSchG) erfasst Gefahren vor Arbeitsbeginn. Maßnahmen nach dem STOP-Prinzip: Substitution, technische, organisatorische, persönliche Schutzmaßnahmen.'
    },
    {
      id: 'elektro', type: 'mc', multi: true, points: 4, lexikon: 'arbeitsschutz',
      title: 'Was dürft ihr als IT-Techniker?',
      scene: [{ who: MARIO, text: 'Wenn ihr schon da seid: Könnt ihr mir gleich noch eine neue Steckdose über meiner Arbeitsplatte setzen?' }],
      question: 'Welche Arbeiten dürft ihr als IT-Fachkräfte (ohne Ausbildung als Elektrofachkraft) ausführen? (Mehrere Antworten)',
      options: [
        { text: 'Netzwerkkabel im Kabelkanal verlegen und Netzwerkdosen auflegen', correct: true },
        { text: 'Geräte über vorhandene Steckdosen anschließen', correct: true },
        { text: 'Den Patchschrank bestücken und Patchkabel stecken', correct: true },
        { text: 'Eine neue 230-V-Steckdose installieren', feedback: 'Arbeiten an der festen 230-V-Installation sind Elektrofachkräften vorbehalten (DGUV Vorschrift 3, VDE 0105-100).' },
        { text: 'Im Sicherungskasten einen Stromkreis umklemmen', feedback: 'Nur durch eine Elektrofachkraft!' }
      ],
      explain: 'IT-Fachkräfte arbeiten im Bereich der Kleinspannung und an Netzwerkverkabelung. Arbeiten an der 230-V-Hausinstallation dürfen nur Elektrofachkräfte durchführen. Mobile Geräte müssen regelmäßig nach DGUV Vorschrift 3 geprüft werden.'
    },
    {
      id: 'ergonomie', type: 'mc', multi: true, points: 4, lexikon: 'gesundheitsschutz',
      title: 'Marios Büroarbeitsplatz',
      scene: [{ who: MARIO, text: 'Im Büro mache ich abends zwei Stunden Buchhaltung. Danach tut mir immer der Nacken weh.' }],
      question: 'Welche Empfehlungen für einen Bildschirmarbeitsplatz gebt ihr Mario? (Mehrere Antworten)',
      options: [
        { text: 'Die oberste Bildschirmzeile liegt auf Augenhöhe oder leicht darunter.', correct: true },
        { text: 'Abstand zwischen Augen und Bildschirm etwa 50–70 cm.', correct: true },
        { text: 'Bildschirm seitlich zum Fenster aufstellen, damit nichts blendet oder spiegelt.', correct: true },
        { text: 'Den Laptop flach auf den Tisch stellen und nach unten schauen – das spart Platz.', feedback: 'Der gebeugte Nacken ist genau die Ursache der Schmerzen: Dockingstation oder Laptopständer mit externer Tastatur verwenden.' },
        { text: 'Den Monitor direkt vor das Fenster stellen, damit Mario rausschauen kann.', feedback: 'Gegenlicht blendet und ermüdet die Augen.' }
      ],
      explain: 'Bildschirmarbeitsplätze regelt die Arbeitsstättenverordnung (ArbStättV, Anhang 6): ergonomische Aufstellung, blendfreie Beleuchtung, regelmäßige Pausen oder Tätigkeitswechsel.'
    },
    {
      id: 'risiko', type: 'number', points: 5, lexikon: 'risikoanalyse', unit: '€ pro Jahr',
      title: 'Die IT-Risikoanalyse',
      scene: [{ who: CHEFIN, text: 'Mario soll wissen, welche IT-Risiken in der Filiale bestehen. Wir bewerten sie mit dem Schadenserwartungswert.' }],
      hint: 'Erwartungswert = Eintrittswahrscheinlichkeit pro Jahr × Schadenshöhe. Dann alle Risiken addieren.',
      table: { title: 'Risiken in Marios Filiale', head: ['Risiko', 'Wahrsch. pro Jahr', 'Schaden'], num: [1, 2], plain: true, rows: RISIKEN.map(r => [r[0], r[1] + ' %', eur(r[2])]) },
      question: 'Berechnet den jährlichen Schadenserwartungswert aller vier Risiken zusammen.',
      answer: RISIKEN.reduce((a, r) => a + r[1] / 100 * r[2], 0), tolerance: 1,
      explain: RISIKEN.map(r => `${r[1]} % × ${eur(r[2])} = ${eur(r[1] / 100 * r[2])}`).join(' · ') + ` → Summe ${eur(RISIKEN.reduce((a, r) => a + r[1] / 100 * r[2], 0))} pro Jahr. Das größte Risiko ist Ransomware – dort lohnen sich Schutzmaßnahmen am meisten.`
    },
    {
      id: 'massnahmen6', type: 'match', points: 5, lexikon: 'risikoanalyse',
      title: 'Die passenden Schutzmaßnahmen',
      scene: [{ who: MARIO, text: 'Und was machen wir gegen diese Risiken?' }],
      question: 'Ordnet jedem Risiko die wirksamste Schutzmaßnahme zu.',
      categories: ['Offline-Sicherung, Updates und Mitarbeiterschulung', 'tägliche Datensicherung nach der 3-2-1-Regel', 'Gerätesperre und Fernlöschung (Mobile-Device-Management)', 'unterbrechungsfreie Stromversorgung (USV)', 'eigene Benutzerkonten und automatische Bildschirmsperre'],
      items: [
        { text: 'Ransomware über eine Phishing-Mail', answer: 'Offline-Sicherung, Updates und Mitarbeiterschulung' },
        { text: 'Festplattendefekt im Kassen-PC', answer: 'tägliche Datensicherung nach der 3-2-1-Regel' },
        { text: 'Diebstahl eines Tablets des Pizzaboten', answer: 'Gerätesperre und Fernlöschung (Mobile-Device-Management)' },
        { text: 'Stromausfall während des Tagesabschlusses', answer: 'unterbrechungsfreie Stromversorgung (USV)' },
        { text: 'Ein Gast schaut an der unbesetzten Theke in die Kasse', answer: 'eigene Benutzerkonten und automatische Bildschirmsperre' }
      ],
      explain: 'Risiken werden vermieden, vermindert, übertragen (Versicherung) oder bewusst getragen. Technische Maßnahmen (Backup, USV, MDM) wirken am besten zusammen mit organisatorischen (Schulung, Regeln).'
    },
    {
      id: 'entsorgung', type: 'mc', multi: true, points: 6, lexikon: 'entsorgung',
      title: 'Wohin mit den Altgeräten?',
      scene: [{ who: MARIO, text: 'Den alten Büro-PC und die alte Kasse könnt ihr einfach in meinen Müllcontainer werfen.' }],
      question: 'Was ist bei der Entsorgung der Altgeräte richtig? (Mehrere Antworten)',
      options: [
        { text: 'Elektroaltgeräte gehören nicht in den Restmüll – das Symbol der durchgestrichenen Mülltonne zeigt es.', correct: true },
        { text: 'Die Festplatte muss vorher sicher gelöscht oder physisch zerstört werden (Datenschutz, DIN 66399).', correct: true },
        { text: 'Akkus und Batterien werden vorher entnommen und getrennt entsorgt (BattDG).', correct: true },
        { text: 'Händler mit großer Verkaufsfläche nehmen beim Kauf eines Neugeräts ein gleichartiges Altgerät kostenlos zurück (ElektroG).', correct: true },
        { text: 'Formatieren der Festplatte reicht, dann sind die Kassendaten weg.', feedback: 'Nach einer Schnellformatierung lassen sich Daten oft wiederherstellen.' },
        { text: 'Kassendaten dürfen gelöscht werden, sobald die neue Kasse läuft.', feedback: 'Die Kassendaten unterliegen der 10-jährigen Aufbewahrungspflicht – vorher exportieren und sichern!' }
      ],
      explain: 'Elektro- und Elektronikgerätegesetz (ElektroG): getrennte Sammlung, Rücknahme durch Händler und Wertstoffhöfe, fachgerechtes Recycling. Vorher: Daten sichern (Aufbewahrungspflicht!), dann sicher löschen und das Löschen protokollieren.'
    },
    {
      id: 'uebergabe', type: 'order', points: 7, lexikon: 'uebergabe',
      title: 'Der Übergabeprozess',
      scene: [{ who: CHEFIN, text: 'Morgen ist der große Tag. Wie läuft die Übergabe ab?' }],
      question: 'Bringt die Schritte der Systemlieferung und -übergabe in die richtige Reihenfolge.',
      steps: [
        'Geräte liefern, Wareneingang prüfen und aufstellen',
        'Installieren und konfigurieren (Netzwerk, Kasse, Tablets)',
        'Funktionstest anhand der Prüfliste aus dem Pflichtenheft',
        'Einweisung und Schulung von Mario, Luigi und Toad',
        'Dokumentation übergeben (Netzwerkplan, Zugangsdaten, Anleitungen)',
        'Gemeinsame Abnahme mit unterschriebenem Abnahmeprotokoll',
        'Rechnung stellen und Nachbetreuung (Support, Wartung) vereinbaren'
      ],
      explain: 'Erst wenn alles installiert, getestet und erklärt ist, wird abgenommen. Danach folgen Rechnung und Nachbetreuung (After-Sales) – sie entscheiden über Folgeaufträge.'
    },
    {
      id: 'praesentation', type: 'mc', multi: true, points: 4, lexikon: 'uebergabe',
      title: 'Die Präsentation für Mario',
      scene: [{ who: MARIO, text: 'Erklärt mir das System in zehn Minuten. Aber bitte ohne Computer-Chinesisch!' }],
      question: 'Was macht eine gute Übergabe-Präsentation für Mario aus? (Mehrere Antworten)',
      options: [
        { text: 'Den Nutzen für Mario zeigen: Wie läuft eine Bestellung jetzt ab?', correct: true },
        { text: 'Live vorführen und Mario selbst ausprobieren lassen.', correct: true },
        { text: 'Am Ende klar sagen, wen Mario bei Störungen anruft (Notfallnummer, Supportzeiten).', correct: true },
        { text: 'Alle technischen Daten aller Geräte vorlesen.', feedback: 'Mario interessiert, was er tun muss – nicht die Taktfrequenz.' },
        { text: 'Möglichst viele Fachbegriffe verwenden, damit es professionell wirkt.', feedback: 'Zielgruppengerecht heißt: einfache Sprache, Fachbegriffe erklären.' }
      ],
      explain: 'Gute Präsentationen sind zielgruppengerecht, zeigen den Nutzen, lassen ausprobieren und enden mit klaren nächsten Schritten.'
    },
    {
      id: 'protokoll', type: 'text', points: 12, lexikon: 'abnahme', minWords: 70, maxWords: 300,
      title: 'Das Abnahmeprotokoll',
      scene: [{ who: CHEFIN, text: 'Fast alles läuft. Nur das Kundendisplay zeigt „Pizza Fung‰hi“ statt „Pizza Funghi“ – die Umlaute und Sonderzeichen stimmen nicht. Das schreiben wir ins Protokoll.' }],
      question: 'Schreibt das Abnahmeprotokoll für Marios Filiale. Berücksichtigt: Projekt und Datum, Teilnehmer, übergebene Geräte, durchgeführte Tests mit Ergebnis, den festgestellten Mangel mit Frist zur Behebung, übergebene Dokumentation, Erklärung der Abnahme (unter Vorbehalt des Mangels) und Platz für Unterschriften.',
      checklist: [
        'Projekt, Ort, Datum und Teilnehmer sind genannt.',
        'Die übergebenen Geräte sind aufgeführt (möglichst mit Seriennummer/Inventar).',
        'Durchgeführte Funktionstests und ihre Ergebnisse sind dokumentiert.',
        'Der Mangel (Kundendisplay) ist beschrieben, mit Frist zur Behebung.',
        'Die Abnahme wird erklärt – mit Vorbehalt wegen des Mangels.',
        'Übergebene Dokumentation und Unterschriftenfelder (Auftraggeber, Auftragnehmer) sind vorhanden.'
      ],
      sample: 'Beispiel: Abnahmeprotokoll – Projekt IT-Ausstattung Filiale 2, Marios Pizza, 15.12.2026. Teilnehmer: Mario (Auftraggeber), N. N. (Projektleitung). Übergeben: 1 Kassen-PC (SN …), 1 Laptop ThinkPad E14 (SN …), 2 Tablets Galaxy Tab Active5 (SN …), Küchenmonitor, Kundendisplay, Bondrucker, Kassenlade, TSE. Tests: Bestellung bonieren → erscheint auf Küchenmonitor: i. O.; Bondruck < 2 s: i. O.; Navigation auf Tablet: i. O.; Tagesabschluss: i. O.; Kundendisplay: Mangel – Sonderzeichen falsch, Behebung bis 18.12.2026. Übergebene Dokumentation: Netzwerkplan, Zugangsdaten (versiegelt), Kurzanleitungen. Der Auftraggeber nimmt die Leistung unter Vorbehalt des genannten Mangels ab. Unterschriften …'
    },
    {
      id: 'ereignis6', type: 'decision', points: 6, lexikon: 'abnahme',
      title: 'Ereignis!',
      variants: [
        {
          scene: [{ who: MARIO, text: 'Solange das Kundendisplay nicht richtig geht, unterschreibe ich gar nichts – und bezahle auch nichts!' }],
          question: 'Wie reagiert ihr?',
          options: [
            { text: 'Ihr droht mit Anwalt und packt die Geräte wieder ein.', score: 0, effects: { zufriedenheit: -15 }, feedback: 'Eskalation zerstört die Kundenbeziehung – und ist unnötig.' },
            { text: 'Ruhig erklären: Wegen eines unwesentlichen Mangels darf die Abnahme nicht verweigert werden. Vorschlag: Abnahme mit Vorbehalt, Mangel mit Frist ins Protokoll, Mario darf bis zur Behebung einen angemessenen Teil der Zahlung zurückhalten.', score: 1, effects: { zufriedenheit: 6 }, feedback: 'Professionell: Ihr kennt die Rechtslage (§ 640 BGB) und bietet eine faire Lösung an.' },
            { text: 'Den Mangel als „Feature“ bezeichnen.', score: 0, effects: { zufriedenheit: -8 }, feedback: 'Mario fühlt sich zu Recht nicht ernst genommen.' },
            { text: 'Ohne Abnahme gehen und hoffen, dass Mario es vergisst.', score: 0.2, effects: { tage: 5 }, feedback: 'Ohne Abnahme ist die Vergütung nicht fällig – ihr wartet auf euer Geld.' }
          ]
        },
        {
          scene: [{ who: LUIGI, text: 'Ich habe die Kasse, die Kaffeemaschine und den Heizstrahler für die Terrasse an eure Steckdosenleiste gehängt. Praktisch, oder?' }],
          question: 'Was macht ihr?',
          options: [
            { text: 'Nichts – es ist Luigis Theke.', score: 0, effects: { zufriedenheit: -6 }, feedback: 'Ihr habt die Gefahr erkannt und schweigt – im Brandfall eine schlimme Lage für alle.' },
            { text: 'Die Geräte sofort trennen, Luigi die Brandgefahr erklären, die Kasse an eine eigene Steckdose mit USV hängen und Mario empfehlen, eine Elektrofachkraft zusätzliche Steckdosen setzen zu lassen.', score: 1, effects: { zufriedenheit: 5 }, feedback: 'Genau: Gefahr beseitigen, erklären, fachgerechte Lösung empfehlen.' },
            { text: 'Selbst schnell eine neue Steckdose setzen.', score: 0, effects: { zufriedenheit: -4 }, feedback: 'Das dürfen nur Elektrofachkräfte!' },
            { text: 'Eine zweite Steckdosenleiste dahinterstecken, dann reicht der Platz.', score: 0, effects: { zufriedenheit: -10 }, feedback: 'Hintereinandergesteckte Mehrfachsteckdosen erhöhen die Brandgefahr noch weiter.' }
          ]
        }
      ],
      explain: 'Bei der Übergabe zählt Professionalität: Rechtslage kennen, Mängel offen dokumentieren, Gefahren sofort ansprechen und fachgerechte Lösungen anbieten.'
    }
  ]
};

const soon = (id, nr, kapitel, title, teaser) => ({ id, nr, kapitel, title, teaser, ready: false, revenue: 0, tasks: [] });

const EPISODES = [
  ep1,
  ep2,
  ep3,
  ep4,
  ep5,
  ep6
];

// ===================================================================
// Lexikon
// ===================================================================
const LEXIKON = {
  kundengespraech: {
    title: 'Kundengespräch und Bedarfsermittlung', kapitel: '2.5.1',
    kurz: 'Im ersten Gespräch geht es nicht ums Verkaufen, sondern ums Verstehen: Welches Problem hat der Kunde und was braucht er wirklich?',
    abschnitte: [
      { h: 'Ablauf eines Beratungsgesprächs', liste: ['Begrüßung und Kontakt: freundlich, Namen nennen, Zeitrahmen klären', 'Bedarfsermittlung: Fragen stellen, zuhören, notieren', 'Zusammenfassen: „Habe ich richtig verstanden, dass …?“', 'Lösungsideen vorstellen (erst danach!)', 'Nächste Schritte vereinbaren: Angebot, Termin, Ansprechpartner'] },
      { h: 'Fragetechniken', liste: ['Offene Fragen (W-Fragen: Was? Wie? Warum? Wofür?) – liefern viele Informationen', 'Geschlossene Fragen (Antwort Ja/Nein) – sichern Ergebnisse ab', 'Alternativfragen („Lieber A oder B?“) – führen zu einer Entscheidung', 'Suggestivfragen („Sie wollen doch sicher …?“) – vermeiden, sie beeinflussen den Kunden'] },
      { h: 'Aktives Zuhören', text: 'Blickkontakt, nicken, nicht unterbrechen, nachfragen und das Gehörte in eigenen Worten wiederholen (Paraphrasieren). So merkt der Kunde, dass er ernst genommen wird, und Missverständnisse fallen früh auf.' }
    ],
    beispiel: 'Statt „Wollen Sie ein Tablet?“ besser: „Wie kommen die Bestellungen heute in die Küche?“',
    merke: 'Erst fragen, dann verstehen, dann anbieten.'
  },
  kano: {
    title: 'Kano-Modell der Kundenzufriedenheit', kapitel: '2.5.1',
    kurz: 'Das Kano-Modell (Noriaki Kano, 1978) teilt Kundenanforderungen in Gruppen ein, die die Zufriedenheit ganz unterschiedlich beeinflussen.',
    abschnitte: [
      { h: 'Basisanforderungen (Muss-Merkmale)', text: 'Werden selbstverständlich erwartet und oft gar nicht ausgesprochen. Sind sie erfüllt, ist der Kunde nicht besonders zufrieden – fehlen sie, ist er sehr unzufrieden. Beispiel: Die Kasse funktioniert zuverlässig.' },
      { h: 'Leistungsanforderungen (Soll-Merkmale)', text: 'Werden ausdrücklich gefordert. Je besser sie erfüllt sind, desto zufriedener ist der Kunde (linearer Zusammenhang). Beispiel: Je schneller der Bondruck, desto besser.' },
      { h: 'Begeisterungsanforderungen (Kann-Merkmale)', text: 'Erwartet der Kunde nicht. Fehlen sie, ist er nicht unzufrieden – sind sie da, ist er begeistert. Beispiel: automatische SMS an Gäste.' },
      { h: 'Weitere Kategorien', liste: ['Unerhebliche Merkmale: dem Kunden egal', 'Rückweisungsmerkmale: führen zu Unzufriedenheit, wenn sie vorhanden sind'] }
    ],
    merke: 'Begeisterung von heute ist die Basisanforderung von morgen (z. B. Touchscreen, WLAN).'
  },
  nps: {
    title: 'Net Promoter Score (NPS)', kapitel: '2.5.1',
    kurz: 'Kennzahl für Kundenzufriedenheit und Weiterempfehlungsbereitschaft.',
    abschnitte: [
      { h: 'Die Frage', text: '„Wie wahrscheinlich ist es, dass Sie uns einem Freund oder Kollegen weiterempfehlen?“ Antwort auf einer Skala von 0 bis 10.' },
      { h: 'Einteilung', liste: ['Promotoren: 9–10 Punkte (begeisterte Kunden, empfehlen weiter)', 'Passive: 7–8 Punkte (zufrieden, aber nicht begeistert – zählen nicht in die Formel)', 'Kritiker (Detraktoren): 0–6 Punkte (unzufrieden, raten eher ab)'] },
      { h: 'Berechnung', text: 'NPS = Anteil Promotoren in % − Anteil Kritiker in %. Der Wert liegt zwischen −100 und +100. Ein positiver Wert gilt als gut, über 50 als sehr gut.' }
    ],
    beispiel: '100 Befragte: 45 Promotoren, 35 Passive, 20 Kritiker → 45 % − 20 % = NPS 25.',
    merke: 'Die Passiven zählen bei der Anzahl der Befragten mit, aber nicht in der Differenz.'
  },
  kundenzufriedenheit: {
    title: 'Kundenzufriedenheit im Leistungsprozess', kapitel: '2.5.1',
    kurz: 'Zufriedenheit entsteht aus dem Vergleich von Erwartung (Soll) und erlebter Leistung (Ist) – nicht nur am Ende, sondern während des ganzen Auftrags.',
    abschnitte: [
      { h: 'Confirmation/Disconfirmation-Modell', liste: ['Ist < Soll → Unzufriedenheit', 'Ist = Soll → Zufriedenheit', 'Ist > Soll → Begeisterung'] },
      { h: 'Maßnahmen im Leistungsprozess', liste: ['vor dem Auftrag: ehrliche Beratung, realistische Zusagen, klares Angebot', 'während des Auftrags: Termintreue, fester Ansprechpartner, Zwischenstände melden, Probleme früh ansprechen', 'nach dem Auftrag: Einweisung, Dokumentation, Nachbetreuung (After-Sales), Zufriedenheit abfragen'] },
      { h: 'Umgang mit Reklamationen', text: 'Zuhören, Verständnis zeigen, Problem aufnehmen, schnelle Lösung anbieten, nachfassen. Eine gut gelöste Reklamation kann die Kundenbindung sogar stärken.' }
    ],
    merke: 'Zufriedene Kunden kaufen wieder und empfehlen weiter – Neukunden zu gewinnen ist um ein Vielfaches teurer.'
  },
  marketingmix: {
    title: 'Marketing-Mix (4 P)', kapitel: '2.5.2',
    kurz: 'Der Marketing-Mix fasst die Instrumente zusammen, mit denen ein Unternehmen seine Leistungen am Markt platziert.',
    abschnitte: [
      { h: 'Product – Produktpolitik', text: 'Was bieten wir an? Leistungsumfang, Qualität, Service, Garantie, Wartungsverträge, Sortiment.' },
      { h: 'Price – Preispolitik', text: 'Zu welchen Bedingungen? Preis, Rabatte, Skonto, Zahlungsziele, Finanzierung, Leasing.' },
      { h: 'Promotion – Kommunikationspolitik', liste: ['Werbung: Anzeigen, Flyer, Social Media, Website', 'Verkaufsförderung: Aktionen, Gutscheine, Messestände, Vorführungen', 'Öffentlichkeitsarbeit (PR): Presseartikel, Sponsoring', 'Persönlicher Verkauf: Beratung beim Kunden'] },
      { h: 'Place – Distributionspolitik', text: 'Wie kommt die Leistung zum Kunden? Ladengeschäft, Online-Shop, Außendienst, Fernwartung.' }
    ],
    beispiel: '„Gastro-Sorglos“-Wartung (Product) mit 10 % Einführungsrabatt (Price), beworben auf der Gastro-Messe (Promotion), buchbar online (Place).'
  },
  aida: {
    title: 'AIDA-Modell', kapitel: '2.5.2',
    kurz: 'Werbewirkungsmodell: Eine Werbebotschaft führt den Kunden in vier Stufen zur Handlung.',
    abschnitte: [
      { h: 'Die vier Stufen', liste: ['Attention – Aufmerksamkeit erregen: Frage, Problem, überraschende Aussage („Schluss mit Zettelchaos!“)', 'Interest – Interesse wecken: Informationen, Fakten, wie funktioniert die Lösung?', 'Desire – Wunsch auslösen: Nutzen für den Kunden, Vorstellung des Ergebnisses („Stellen Sie sich vor …“)', 'Action – Handlung auslösen: klare Aufforderung mit Kontaktweg und evtl. Frist („Rufen Sie bis Freitag an!“)'] },
      { h: 'Tipps für Werbe-Mails', liste: ['persönliche Anrede und Gruß', 'kurz und konkret, Bezug zur Situation des Kunden', 'Nutzen statt Technik-Fachbegriffe', 'eine eindeutige Handlungsaufforderung'] }
    ],
    merke: 'Ohne Action keine Wirkung: Jede Werbung braucht eine klare Aufforderung.'
  },
  projekt: {
    title: 'Projekt und Projektmanagement', kapitel: '2.5.3',
    kurz: 'Ein Projekt ist ein Vorhaben, das im Wesentlichen durch die Einmaligkeit seiner Bedingungen gekennzeichnet ist (DIN 69901).',
    abschnitte: [
      { h: 'Merkmale eines Projekts', liste: ['einmalig und meist neuartig', 'klares, messbares Ziel', 'zeitlich begrenzt (Start- und Endtermin)', 'begrenzte Ressourcen (Personal, Budget, Material)', 'eigene Projektorganisation, oft fachübergreifend', 'komplex und mit Risiko verbunden'] },
      { h: 'Projektphasen', liste: ['Initialisierung: Idee, Auftrag, Ziele', 'Definition: Anforderungen, Lastenheft, Machbarkeit', 'Planung: Aufgaben, Termine, Ressourcen, Kosten (z. B. Gantt-Diagramm)', 'Durchführung und Controlling: umsetzen, Soll-Ist-Vergleich', 'Abschluss: Abnahme, Übergabe, Dokumentation, Rückblick (Lessons Learned)'] },
      { h: 'Kein Projekt', text: 'Routineaufgaben wie das tägliche Backup oder die monatliche Rechnungsstellung sind Tagesgeschäft.' }
    ]
  },
  dreieck: {
    title: 'Magisches Dreieck', kapitel: '2.5.3',
    kurz: 'Die drei Zielgrößen eines Projekts – Zeit, Kosten und Qualität (Leistungsumfang) – hängen voneinander ab.',
    abschnitte: [
      { h: 'Zusammenhang', liste: ['Soll das Projekt früher fertig werden → mehr Kosten (mehr Personal) oder weniger Umfang/Qualität', 'Soll es billiger werden → mehr Zeit oder weniger Umfang/Qualität', 'Soll mehr geleistet werden → mehr Zeit oder mehr Kosten'] },
      { h: 'Was tun bei Änderungen?', text: 'Auswirkungen auf die anderen Größen offen benennen, Alternativen aufzeigen und den Kunden entscheiden lassen. Nie heimlich Qualität senken!' }
    ],
    merke: 'Man kann nicht alles gleichzeitig haben: schnell, billig UND gut.'
  },
  gantt: {
    title: 'Vorgangsliste, Gantt-Diagramm und kritischer Pfad', kapitel: '2.5.3',
    kurz: 'Mit einer Vorgangsliste und einem Gantt-Diagramm (Balkendiagramm) plant man, welche Arbeiten wann stattfinden und welche voneinander abhängen.',
    abschnitte: [
      { h: 'Vorgangsliste', text: 'Tabelle mit allen Vorgängen: Nummer, Bezeichnung, Dauer und Vorgänger. Ein Vorgänger muss fertig sein, bevor der Vorgang beginnen darf (Ende-Anfang-Beziehung).' },
      { h: 'Parallele Vorgänge', text: 'Vorgänge, die nicht voneinander abhängen, dürfen gleichzeitig laufen – z. B. Netzwerk verkabeln, während die Hardware geliefert wird. Hat ein Vorgang mehrere Vorgänger, darf er erst beginnen, wenn der LETZTE davon fertig ist.' },
      { h: 'Gantt-Diagramm', text: 'Jeder Vorgang ist ein Balken auf einer Zeitachse. Länge = Dauer. Man sieht sofort, was parallel läuft und wann das Projekt endet.' },
      { h: 'Frühester Start und Puffer', liste: ['FAZ (frühester Anfangszeitpunkt) = spätestes Ende aller Vorgänger', 'FEZ (frühester Endzeitpunkt) = FAZ + Dauer', 'Puffer = wie viele Tage sich ein Vorgang verschieben darf, ohne das Projektende zu verschieben'] },
      { h: 'Kritischer Pfad', text: 'Die längste Kette abhängiger Vorgänge vom Start bis zum Ende. Alle Vorgänge darauf haben 0 Tage Puffer – jede Verspätung verschiebt das Projektende. Die Länge des kritischen Pfads ist die Mindestdauer des Projekts.' }
    ],
    beispiel: 'B (Tag 2–4) ist Vorgänger von C und E. C (2 Tage) + D (5 Tage) dauern 7 Tage, E nur 3 Tage. F braucht D und E, startet also erst nach D. E hat 4 Tage Puffer und ist nicht kritisch.',
    merke: 'Mehrere Vorgänger? Der langsamste bestimmt den Start.'
  },

  // ---------------- Episode 2 ----------------
  anforderungsanalyse: {
    title: 'Prozess der Anforderungsanalyse', kapitel: '2.6.1',
    kurz: 'Die Anforderungsanalyse (Requirements Engineering) klärt systematisch, was ein IT-System leisten soll – bevor geplant und gekauft wird.',
    abschnitte: [
      { h: 'Schritte', liste: ['1. Stakeholder ermitteln: Wer ist betroffen oder entscheidet mit? (Kunde, Nutzer, Steuerberater, Datenschutz …)', '2. Ist-Analyse: Wie läuft es heute? Welche Geräte gibt es? Wo sind Schwachstellen?', '3. Soll-Anforderungen ermitteln: Was soll künftig möglich sein? (Interview, Beobachtung, Workshop …)', '4. Anforderungen formulieren und dokumentieren: funktional / nicht funktional, im Lastenheft', '5. Priorisieren und validieren: Wichtigkeit festlegen (z. B. MoSCoW), vom Kunden bestätigen lassen', '6. Anforderungen verwalten: Änderungen dokumentieren, bewerten, freigeben'] },
      { h: 'Warum so gründlich?', text: 'Fehler in den Anforderungen sind die teuersten Fehler im Projekt: Wird erst bei der Abnahme bemerkt, dass etwas fehlt, muss neu gekauft oder umgebaut werden.' }
    ],
    merke: 'Erst Ist, dann Soll – und alles vom Kunden bestätigen lassen.'
  },
  ermittlung: {
    title: 'Ermittlungstechniken und Interviewfragen', kapitel: '2.6.1',
    kurz: 'Anforderungen liegen selten fertig vor. Man muss sie mit passenden Techniken bei den Stakeholdern „ausgraben“.',
    abschnitte: [
      { h: 'Techniken', liste: ['Interview: Gespräch mit einer Person, geht in die Tiefe, zeitaufwendig', 'Fragebogen: viele Personen, gleiche Fragen, gut auswertbar, wenig Tiefe', 'Beobachtung: Abläufe vor Ort ansehen, zeigt auch, was niemand erzählt', 'Dokumentenanalyse: Handbücher, Rechnungen, alte Verträge, Gesetze auswerten', 'Workshop: mehrere Stakeholder gemeinsam, bringt Sichtweisen zusammen, löst Konflikte'] },
      { h: 'Gute Interviewfragen', liste: ['offen und auf Abläufe bezogen: „Wie läuft eine Bestellung ab?“', 'nach Problemen fragen: „Was stört Sie am meisten?“', 'nach Rahmenbedingungen fragen: Budget, Termine, Gesetze (Aufbewahrungsfristen)', 'alle Beteiligten befragen, nicht nur den Chef'] },
      { h: 'Schlechte Interviewfragen', liste: ['nach fertigen Lösungen fragen („iPad oder Samsung?“) – das ist Aufgabe der IT-Firma', 'Fragen ohne Bezug zum Projekt', 'Suggestivfragen'] }
    ]
  },
  lastenheft: {
    title: 'Lastenheft und Pflichtenheft', kapitel: '2.6.2 / 2.7',
    kurz: 'Beide Dokumente halten Anforderungen fest – aus zwei verschiedenen Blickwinkeln (DIN 69901-5).',
    abschnitte: [
      { h: 'Lastenheft', liste: ['wird vom Auftraggeber erstellt (ggf. mit Hilfe)', 'beschreibt WAS und WOFÜR – lösungsneutral', 'Grundlage für Ausschreibung und Angebote', 'Inhalte: Ausgangssituation (Ist), Ziele, funktionale und nicht funktionale Anforderungen, Rahmenbedingungen (Budget, Termine, Gesetze)'] },
      { h: 'Pflichtenheft', liste: ['wird vom Auftragnehmer erstellt', 'beschreibt WIE und WOMIT die Anforderungen umgesetzt werden', 'nennt konkrete Hardware, Software, Konfiguration', 'wird vom Kunden freigegeben und ist Grundlage für Vertrag und Abnahme'] }
    ],
    beispiel: 'Lastenheft: „Der Küchenbildschirm muss aus 2 m lesbar sein.“ – Pflichtenheft: „24-Zoll-Monitor, Full HD, Schutzart IP54, Wandhalterung.“',
    merke: 'Lastenheft = Kunde: Was? Wofür? · Pflichtenheft = Auftragnehmer: Wie? Womit?'
  },
  anforderungsarten: {
    title: 'Funktionale und nicht funktionale Anforderungen', kapitel: '2.6.2',
    kurz: 'Anforderungen werden danach unterschieden, ob sie eine Funktion oder eine Eigenschaft (Qualität) beschreiben.',
    abschnitte: [
      { h: 'Funktionale Anforderungen', text: 'Beschreiben, WAS das System tun soll: Funktionen, Abläufe, Ein- und Ausgaben, Daten. Beispiel: „Die Kasse erstellt einen Tagesabschluss.“' },
      { h: 'Nicht funktionale Anforderungen', text: 'Beschreiben, WIE GUT oder unter welchen Bedingungen das System arbeitet. Sie sollten immer messbar sein.' },
      { h: 'Typische nicht funktionale Bereiche (vgl. ISO/IEC 25010)', liste: ['Leistung/Effizienz: Antwortzeit, Druckgeschwindigkeit', 'Benutzbarkeit: Lesbarkeit, einfache Bedienung, Barrierefreiheit', 'Zuverlässigkeit: Verfügbarkeit, Akkulaufzeit', 'Sicherheit: Zugriffsschutz, Datenschutz', 'Umgebung: Schutzart (IP54), Temperatur, Lautstärke', 'Rechtliches: Aufbewahrungspflicht (GoBD), Kassensicherungsverordnung (TSE)'] }
    ],
    merke: 'Funktional = WAS? · Nicht funktional = WIE GUT?'
  },
  formulierung: {
    title: 'Anforderungen richtig formulieren', kapitel: '2.6.2',
    kurz: 'Eine Anforderung muss so formuliert sein, dass man später bei der Abnahme eindeutig prüfen kann, ob sie erfüllt ist.',
    abschnitte: [
      { h: 'Satzschablone (nach Chris Rupp)', text: '[Wann/unter welcher Bedingung?] Das System MUSS/SOLL/WIRD [wem?] die Möglichkeit bieten, [Objekt] [Prozesswort]. Beispiel: „Nach Abschluss einer Bestellung muss das System dem Koch die Möglichkeit bieten, die Bestellung auf dem Küchenbildschirm anzuzeigen.“' },
      { h: 'Verbindlichkeit', liste: ['MUSS = Pflicht', 'SOLL = dringend gewünscht', 'WIRD = künftig geplant'] },
      { h: 'Qualitätskriterien', liste: ['eindeutig: nur eine Deutung möglich', 'messbar/überprüfbar: Zahlen und Einheiten („mind. 7 Stunden“, „max. 2 Sekunden“)', 'vollständig: wer, was, unter welcher Bedingung', 'lösungsneutral: keine Marken oder Modelle im Lastenheft', 'realistisch und konsistent'] },
      { h: 'Verbotene Wörter', text: '„schnell“, „gut“, „einfach“, „möglichst“, „usw.“, „benutzerfreundlich“ ohne Messgröße.' }
    ],
    merke: 'Nicht messbar = nicht prüfbar = Streit bei der Abnahme.'
  },
  moscow: {
    title: 'Priorisierung mit MoSCoW', kapitel: '2.6.2',
    kurz: 'Wenn Budget oder Zeit nicht für alles reichen, wird festgelegt, welche Anforderungen zuerst umgesetzt werden.',
    abschnitte: [
      { h: 'Die vier Stufen', liste: ['Must have: unverzichtbar – ohne diese Anforderung ist das Projekt gescheitert (auch gesetzliche Pflichten)', 'Should have: wichtig, aber es gibt eine Übergangslösung', 'Could have: wünschenswert, wird umgesetzt, wenn Zeit und Geld reichen', 'Won\'t have (this time): bewusst nicht in diesem Projekt, eventuell später'] },
      { h: 'Wer priorisiert?', text: 'Der Kunde entscheidet. Die IT-Firma berät und zeigt Kosten und Folgen auf.' }
    ],
    merke: 'Erst alle Musts sichern – dann Shoulds – dann Coulds.'
  },
  systemvoraussetzungen: {
    title: 'Hardware- und Systemvoraussetzungen prüfen', kapitel: '2.6.3',
    kurz: 'Softwarehersteller nennen Mindestanforderungen. Vor dem Einsatz wird jede Komponente einzeln damit verglichen.',
    abschnitte: [
      { h: 'Vorgehen', liste: ['Systemvoraussetzungen des Herstellers besorgen (Mindest- und empfohlene Werte)', 'Vorhandene Hardware erfassen (z. B. msinfo32, Geräte-Manager, Typenschild, Inventarliste)', 'Komponente für Komponente vergleichen: Betriebssystem, CPU, RAM, Massenspeicher, Grafik, Netzwerk, Anschlüsse', 'Ergebnis dokumentieren: erfüllt / nicht erfüllt / knapp', 'Empfehlung: aufrüsten oder neu kaufen (Wirtschaftlichkeit beachten)'] },
      { h: 'Windows 11 – typische Hürden', liste: ['TPM 2.0 (Trusted Platform Module) muss vorhanden und aktiv sein', 'UEFI mit Secure Boot', 'unterstützter Prozessor (Intel ab ca. 8. Generation, AMD ab Ryzen 2000)', 'mind. 4 GB RAM und 64 GB Speicher'] },
      { h: 'Achtung bei „knapp“', text: 'Wer genau die Mindestanforderung erfüllt, hat keine Reserve. Für den Dauerbetrieb lieber die empfohlenen Werte einplanen.' }
    ],
    merke: 'Eine einzige nicht erfüllte Voraussetzung reicht, damit das System nicht einsetzbar ist.'
  },
  speicher: {
    title: 'Speicherbedarf und Aufbewahrungspflichten', kapitel: '2.6.3',
    kurz: 'Für die Wahl des Massenspeichers wird geschätzt, wie viele Daten über die gesamte Nutzungs- bzw. Aufbewahrungszeit anfallen.',
    abschnitte: [
      { h: 'Rechenweg', text: 'Datenmenge = Anzahl Datensätze pro Tag × Größe pro Datensatz × Tage pro Jahr × Jahre. Danach in die passende Einheit umrechnen.' },
      { h: 'Einheiten', liste: ['Dezimal (SI, Festplattenhersteller): 1 KB = 1.000 Byte, 1 MB = 1.000 KB, 1 GB = 1.000 MB, 1 TB = 1.000 GB', 'Binär (IEC): 1 KiB = 1.024 Byte, 1 MiB = 1.024 KiB, 1 GiB = 1.024 MiB', 'Darum zeigt Windows eine „500-GB“-Platte mit ca. 465 GB an.'] },
      { h: 'Aufbewahrungspflichten', liste: ['Kassendaten, Buchungsbelege, Rechnungen: 10 Jahre (§ 147 AO, GoBD)', 'Handels- und Geschäftsbriefe: 6 Jahre', 'Daten müssen unveränderbar und jederzeit lesbar sein', 'Kassen brauchen eine zertifizierte technische Sicherheitseinrichtung (TSE)'] }
    ],
    beispiel: '200 Bestellungen × 6 KB × 310 Tage × 10 Jahre = 3.720.000 KB = 3.720 MB = 3,72 GB.',
    merke: 'Speicher ist billig – Datenverlust nicht. Immer eine Datensicherung einplanen.'
  },
  aenderungen: {
    title: 'Änderungsmanagement und Stakeholder-Konflikte', kapitel: '2.6.1',
    kurz: 'Anforderungen ändern sich fast immer. Entscheidend ist, dass Änderungen kontrolliert ablaufen.',
    abschnitte: [
      { h: 'Ablauf eines Änderungsantrags (Change Request)', liste: ['Änderungswunsch schriftlich aufnehmen', 'Auswirkungen bewerten: Zeit, Kosten, Qualität (magisches Dreieck)', 'Kunden informieren und entscheiden lassen', 'bei Freigabe: Lastenheft, Plan und Angebot aktualisieren'] },
      { h: 'Scope Creep', text: 'Wenn der Umfang ohne Kontrolle immer weiter wächst, laufen Zeit und Budget aus dem Ruder. Gegenmittel: jede Änderung über den Änderungsantrag.' },
      { h: 'Konflikte zwischen Stakeholdern', text: 'Unterschiedliche Wünsche (Nutzer vs. Auftraggeber) sachlich klären: Anforderung messbar machen, Alternativen mit Kosten zeigen, der Auftraggeber entscheidet.' }
    ]
  },
  // ---------------- Episode 3 ----------------
  geraeteklassen: {
    title: 'Geräteklassen: Desktop, Workstation, Laptop, Tablet, Thin Client', kapitel: '2.7',
    kurz: 'Welche Geräteklasse passt, ergibt sich aus dem Einsatzort, der benötigten Leistung und der Mobilität.',
    abschnitte: [
      { h: 'Desktop-PC', text: 'Stationärer Arbeitsplatz. Günstiges Preis-Leistungs-Verhältnis, gut aufrüstbar und reparierbar, viele Anschlüsse. Bauformen: Tower, Small-Form-Factor, Mini-PC, All-in-One.' },
      { h: 'Workstation', liste: ['Hochleistungs-PC für CAD, 3D, Simulation, Videoschnitt, Datenanalyse', 'ECC-Arbeitsspeicher (erkennt und korrigiert Speicherfehler)', 'Profi-Grafikkarte mit zertifizierten Treibern (ISV-Zertifizierung)', 'Prozessoren für Dauerlast (Xeon, Threadripper), viel RAM', 'deutlich teurer, längerer Herstellersupport'] },
      { h: 'Laptop (Notebook)', text: 'Mobiler Arbeitsplatz mit Tastatur und Akku. Bei Geschäftsgeräten wichtig: Windows Pro, robuste Verarbeitung, lange Garantie mit Vor-Ort-Service, Dockingstation.' },
      { h: 'Tablet', text: 'Sehr mobil, Touchbedienung, oft mit LTE/5G. Für Datenerfassung unterwegs, Kassen, Lager. Robuste Tablets (rugged) halten Stürze, Staub und Wasser aus.' },
      { h: 'Thin Client', text: 'Schlankes Endgerät ohne eigene Rechenlast. Programme und Daten liegen auf einem Terminalserver oder in der Cloud (Virtual Desktop).' }
    ],
    merke: 'Erst die Anforderungen, dann die Geräteklasse, dann das Modell.'
  },
  desktop: {
    title: 'Einen Desktop-PC zusammenstellen', kapitel: '2.7.1',
    kurz: 'Bei der Zusammenstellung muss jedes Teil zu den anderen passen – und die Anforderungen des Kunden müssen erfüllt sein.',
    abschnitte: [
      { h: 'Kompatibilität prüfen', liste: ['CPU und Mainboard: gleicher Sockel (z. B. LGA1700 oder AM5)', 'RAM: Typ muss zum Mainboard passen (DDR4 oder DDR5), möglichst 2 Module (Dual-Channel)', 'CPU ohne Grafik („F“-Modell) braucht eine Grafikkarte', 'Kühler: Halterung für den Sockel, genug Kühlleistung (W), passt in die Gehäusehöhe', 'Mainboard-Formfaktor (ATX, mATX) muss ins Gehäuse passen', 'Netzteil: Höchstlast plus ca. 30 % Reserve'] },
      { h: 'Anforderungen eines Kassen-PCs', liste: ['leise: Kühler ≤ 25 dB(A) und gedämmtes Gehäuse', 'genug Bildausgänge für Kasse und Küchen- bzw. Kundendisplay', 'zuverlässige NVMe-SSD mit Platz für Daten und Sicherungen', '16 GB RAM für Kasse, Browser und Bestellportal'] },
      { h: 'Wirtschaftlichkeit', text: 'Nicht das stärkste, sondern das passende Gerät wählen. Überdimensionierte Teile kosten Geld und Strom.' }
    ],
    merke: 'Der Konfigurator prüft wie Mainboard 3D: Sockel, Speicher, Kühler, Gehäuse, Netzteil und Budget.'
  },
  mobilgeraete: {
    title: 'Laptops und Tablets auswählen', kapitel: '2.7.2',
    kurz: 'Bei mobilen Geräten zählen neben der Leistung vor allem Akku, Gewicht, Display, Robustheit, Betriebssystem und Service.',
    abschnitte: [
      { h: 'Auswahlkriterien', liste: ['Akkulaufzeit (realistische Herstellerangabe, besser mit Reserve)', 'Gewicht und Displaygröße', 'Helligkeit in cd/m² (Nits): ab ca. 500 cd/m² im Freien lesbar', 'Mobilfunk (LTE/5G) für Arbeit ohne WLAN', 'Robustheit: Schutzart (IP), Sturztests (MIL-STD-810H)', 'Betriebssystem: Windows Pro für Domäne/Firmennetz, Home nur privat', 'Garantie und Service (z. B. 3 Jahre Vor-Ort)'] },
      { h: 'Schutzarten (IP-Code, DIN EN 60529)', liste: ['1. Ziffer = Schutz gegen Fremdkörper/Staub (0–6), 2. Ziffer = Schutz gegen Wasser (0–9)', 'IP52: begrenzt staubgeschützt, Schutz gegen schräg fallendes Tropfwasser', 'IP54: staubgeschützt, Schutz gegen Spritzwasser', 'IP65: staubdicht, Schutz gegen Strahlwasser', 'IP68: staubdicht, Schutz bei dauerndem Untertauchen'] },
      { h: 'Consumer- oder Business-Gerät?', text: 'Consumer-Geräte sind günstiger, haben aber oft Windows Home, kurze Garantie und schnell wechselnde Modelle. Business-Geräte sind länger lieferbar, besser wartbar und haben Service-Optionen. Über die Nutzungsdauer gerechnet sind sie oft günstiger.' }
    ],
    merke: 'Eine Anforderung nicht erfüllt = Gerät ungeeignet, egal wie günstig.'
  },
  thinclient: {
    title: 'Thin Clients und Terminalserver', kapitel: '2.7.3',
    kurz: 'Ein Thin Client zeigt nur Bild, Ton und Eingaben an. Gerechnet wird auf einem zentralen Server.',
    abschnitte: [
      { h: 'So funktioniert es', text: 'Der Thin Client verbindet sich per Netzwerk (z. B. RDP, Citrix) mit einem Terminalserver oder einer virtuellen Desktop-Umgebung (VDI). Programme laufen dort, die Daten bleiben im Rechenzentrum.' },
      { h: 'Vorteile', liste: ['zentrale Verwaltung: Updates und Software nur einmal am Server', 'hohe Datensicherheit, Diebstahl des Geräts unkritisch', 'lüfterlos, leise, wenig Strom (ca. 5–15 W)', 'lange Nutzungsdauer, schneller Austausch bei Defekt'] },
      { h: 'Nachteile', liste: ['ohne Netzwerk/Server keine Arbeit möglich', 'Kosten für Server, Lizenzen (CAL, RDS) und Administration', 'ungeeignet für grafikintensive Anwendungen'] },
      { h: 'Fat Client / Zero Client', text: 'Fat Client = normaler PC mit lokaler Rechenleistung. Zero Client = noch schlanker als ein Thin Client, ohne eigenes Betriebssystem.' }
    ],
    merke: 'Viele gleiche Arbeitsplätze + gutes Netzwerk = Thin Clients prüfen.'
  },
  finanzierung: {
    title: 'Kauf, Kredit, Miete, Leasing und DaaS', kapitel: '2.7.4',
    kurz: 'IT muss nicht gekauft werden. Je nach Liquidität, Laufzeit und Servicebedarf passt eine andere Beschaffungsart.',
    abschnitte: [
      { h: 'Kauf', text: 'Sofortige Zahlung, Eigentum. Günstigste Variante über die Nutzungsdauer, bindet aber Kapital. Abschreibung über die Nutzungsdauer (Computer: 1 Jahr).' },
      { h: 'Finanzierung (Kredit)', text: 'Bank leiht das Geld, Rückzahlung mit Zinsen. Kunde wird Eigentümer. Mehrkosten durch Zinsen.' },
      { h: 'Miete', text: 'Kurzfristige, flexible Nutzung, meist kündbar. Vermieter ist Eigentümer und für die Instandhaltung zuständig. Auf lange Sicht teuer.' },
      { h: 'Leasing', liste: ['Leasinggeber kauft die Geräte und überlässt sie gegen feste Raten', 'feste Grundmietzeit (z. B. 36 Monate), meist nicht kündbar', 'Leasingrate = Anschaffungswert × Leasingfaktor ÷ 100', 'Raten sind Betriebsausgaben, Liquidität bleibt erhalten', 'am Ende: Rückgabe, Verlängerung oder Kauf'] },
      { h: 'DaaS (Device as a Service)', text: 'Monatlicher Preis je Gerät inklusive Beschaffung, Einrichtung, Wartung, Updates, Reparatur und Austausch. Ideal für Betriebe ohne eigene IT-Abteilung.' }
    ],
    beispiel: 'Anschaffungswert 2.500 €, Leasingfaktor 2,9 % → Rate 72,50 € pro Monat. Über 36 Monate: 2.610 €, also 110 € Mehrkosten gegenüber dem Kauf.',
    merke: 'Kauf = günstig, aber Kapital weg · Leasing/DaaS = planbar, aber Mehrkosten.'
  },
  // ---------------- Episode 4 ----------------
  kosten: {
    title: 'Umsatz, Kosten, Gewinn und Rendite', kapitel: '2.8.1',
    kurz: 'Ein Unternehmen arbeitet wirtschaftlich, wenn die Umsatzerlöse dauerhaft höher sind als die Kosten.',
    abschnitte: [
      { h: 'Grundbegriffe', liste: ['Umsatz (Erlös) = verkaufte Menge × Verkaufspreis (netto)', 'Kosten = Werteverzehr für die Leistungserstellung (Material, Personal, Miete …)', 'Gewinn = Umsatz − Kosten (negativ: Verlust)'] },
      { h: 'Fixe und variable Kosten', liste: ['fixe Kosten: unabhängig von der Menge (Miete, Gehälter, Versicherungen, Leasingraten)', 'variable Kosten: abhängig von der Menge (Wareneinkauf, Material, Fahrtkosten, Provisionen)', 'Gesamtkosten = Fixkosten + variable Kosten'] },
      { h: 'Rendite', liste: ['Umsatzrendite = Gewinn ÷ Umsatz × 100', 'Eigenkapitalrendite = Gewinn ÷ Eigenkapital × 100', 'ROI = (Rückfluss − Investition) ÷ Investition × 100'] }
    ],
    beispiel: 'Umsatz 480.000 €, Kosten 444.000 € → Gewinn 36.000 €, Umsatzrendite 7,5 %.',
    merke: 'Umsatz ist nicht Gewinn: Erst nach Abzug aller Kosten bleibt etwas übrig.'
  },
  buchfuehrung: {
    title: 'Buchführungsarten', kapitel: '2.8.1',
    kurz: 'Unternehmen müssen ihre Geschäftsvorfälle aufzeichnen. Welche Art Pflicht ist, hängt von Rechtsform und Größe ab.',
    abschnitte: [
      { h: 'Einnahmen-Überschuss-Rechnung (EÜR)', liste: ['einfache Gegenüberstellung: Betriebseinnahmen − Betriebsausgaben = Gewinn', 'Zuflussprinzip: gezählt wird, wann Geld fließt', 'erlaubt für Freiberufler und kleine Gewerbetreibende ohne Buchführungspflicht (Grenzen seit 2024: 800.000 € Umsatz und 80.000 € Gewinn, § 241a HGB, § 141 AO)'] },
      { h: 'Doppelte Buchführung mit Bilanz', liste: ['Pflicht für Kaufleute nach HGB (z. B. GmbH, AG, eingetragene Einzelkaufleute über den Grenzen)', 'jeder Geschäftsvorfall wird doppelt gebucht: Soll und Haben', 'Jahresabschluss: Bilanz (Vermögen und Kapital) und Gewinn- und Verlustrechnung (GuV)'] },
      { h: 'Grundsätze', text: 'GoB/GoBD: vollständig, richtig, zeitgerecht, geordnet, unveränderbar. Keine Buchung ohne Beleg. Aufbewahrung: 10 Jahre für Bücher und Belege.' }
    ],
    merke: 'Kleine Einzelunternehmen dürfen EÜR, eine GmbH muss bilanzieren.'
  },
  handelskalkulation: {
    title: 'Handelskalkulation', kapitel: '2.8.2',
    kurz: 'Mit der Handelskalkulation wird aus dem Einkaufspreis eines Artikels der Verkaufspreis berechnet.',
    abschnitte: [
      { h: 'Bezugskalkulation (Einkauf)', liste: ['Listeneinkaufspreis', '− Liefererrabatt (vom Hundert) = Zieleinkaufspreis', '− Liefererskonto (vom Hundert) = Bareinkaufspreis', '+ Bezugskosten (Fracht, Verpackung, Versicherung) = Bezugspreis (Einstandspreis)'] },
      { h: 'Verkaufskalkulation', liste: ['Bezugspreis', '+ Handlungskosten (vom Hundert) = Selbstkostenpreis', '+ Gewinn (vom Hundert) = Barverkaufspreis', '+ Kundenskonto (im Hundert: ÷ (1 − Skontosatz)) = Zielverkaufspreis', '+ Kundenrabatt (im Hundert: ÷ (1 − Rabattsatz)) = Listenverkaufspreis netto', '+ Umsatzsteuer 19 % = Listenverkaufspreis brutto'] },
      { h: 'Warum „im Hundert“?', text: 'Skonto und Rabatt zieht der Kunde später vom Zielverkaufs- bzw. Listenverkaufspreis ab. Damit danach genau der Barverkaufspreis übrig bleibt, muss man rückwärts rechnen: der höhere Preis ist 100 %, der Barverkaufspreis z. B. 98 %.' },
      { h: 'Kalkulationszuschlag und Handelsspanne', text: 'Kalkulationszuschlag = (Listenverkaufspreis netto − Bezugspreis) ÷ Bezugspreis × 100. Handelsspanne = (Listenverkaufspreis netto − Bezugspreis) ÷ Listenverkaufspreis netto × 100.' }
    ],
    beispiel: 'Bezugspreis 1.000 € → +25 % = 1.250 € → +12 % = 1.400 € → ÷ 0,98 = 1.428,57 € → ÷ 0,95 = 1.503,76 € Listenverkaufspreis netto.',
    merke: 'Einkauf: vom Hundert abziehen · Verkauf: Gewinn vom Hundert, Skonto und Rabatt im Hundert.'
  },
  stundensatz: {
    title: 'Stundensatzkalkulation für Dienstleistungen', kapitel: '2.8.3',
    kurz: 'Ein IT-Dienstleister verkauft Arbeitszeit. Der Stundensatz muss alle Kosten decken und einen Gewinn bringen.',
    abschnitte: [
      { h: 'Rechenweg', liste: ['Lohnkosten = Bruttolohn + Arbeitgeberanteil Sozialversicherung (ca. 20–21 %)', '+ anteilige Gemeinkosten (Fahrzeug, Werkzeug, Büro, Verwaltung, Weiterbildung)', '÷ produktive Stunden pro Jahr = Selbstkosten je Stunde', '+ Gewinnzuschlag = Stundensatz netto', '+ Umsatzsteuer = Stundensatz brutto'] },
      { h: 'Produktive Stunden', text: 'Von rund 1.700 bezahlten Jahresstunden fallen Urlaub, Krankheit, Fortbildung, Fahrzeiten und interne Arbeit ab. Abrechenbar sind oft nur 1.300–1.500 Stunden.' },
      { h: 'Im Angebot', text: 'Dienstleistungsanteil = geplante Stunden × Stundensatz + Pauschalen (Anfahrt, Material).' }
    ],
    merke: 'Je weniger produktive Stunden, desto höher muss der Stundensatz sein.'
  },
  tco: {
    title: 'Total Cost of Ownership (TCO)', kapitel: '2.8.4',
    kurz: 'Die TCO umfasst alle Kosten eines IT-Systems über die gesamte Nutzungsdauer – nicht nur den Kaufpreis.',
    abschnitte: [
      { h: 'Direkte Kosten', liste: ['Anschaffung: Hardware, Software, Lizenzen', 'Einführung: Installation, Einrichtung, Schulung', 'Betrieb: Strom, Wartung, Support, Updates, Lizenzverlängerungen', 'Ende: Datenlöschung, Entsorgung, Umstellung'] },
      { h: 'Indirekte Kosten', liste: ['Ausfallzeiten bei Störungen', 'Zeit der Mitarbeiter für Selbsthilfe', 'Einarbeitung'] },
      { h: 'Nutzen der TCO', text: 'Angebote werden vergleichbar: Ein billiges Gerät mit hohen Folgekosten kann teurer sein als ein teureres mit Service.' }
    ],
    merke: 'Der Kaufpreis ist nur die Spitze des Eisbergs.'
  },
  roi: {
    title: 'ROI und Amortisation', kapitel: '2.8.4',
    kurz: 'Mit ROI und Amortisationsdauer bewertet man, ob sich eine Investition lohnt.',
    abschnitte: [
      { h: 'Amortisationsdauer', text: 'Zeitraum, bis die Investition durch Rückflüsse (Mehrerlöse oder Einsparungen minus laufende Kosten) wieder hereingeholt ist. Amortisationsdauer = Investition ÷ Rückfluss pro Periode. Je kürzer, desto geringer das Risiko.' },
      { h: 'Return on Investment (ROI)', text: 'ROI = (Rückfluss gesamt − Investition) ÷ Investition × 100. Ein ROI von 50 % bedeutet: Die Investition hat sich bezahlt gemacht und zusätzlich die Hälfte ihres Werts erwirtschaftet.' },
      { h: 'Rückflüsse in der IT', liste: ['weniger Fehler und verlorene Aufträge', 'Zeitersparnis der Mitarbeiter', 'geringere Wartungs- und Energiekosten', 'neue Umsätze (z. B. Online-Bestellungen)'] }
    ],
    beispiel: 'Investition 6.000 €, Rückfluss 250 € pro Monat → Amortisation nach 24 Monaten. Nach 36 Monaten: 9.000 € Rückfluss → ROI = 50 %.',
    merke: 'Amortisation = Wann ist das Geld wieder da? · ROI = Wie viel Prozent bringt es?'
  },
  angebot: {
    title: 'Ein Angebot erstellen', kapitel: '2.8',
    kurz: 'Ein Angebot ist eine verbindliche Willenserklärung: Der Anbieter ist an Preise und Bedingungen gebunden, solange das Angebot gilt.',
    abschnitte: [
      { h: 'Inhalte eines Angebots', liste: ['Absender, Empfänger, Datum, Angebotsnummer', 'Bezug auf die Anfrage', 'Positionen mit Menge, Bezeichnung, Einzelpreis und Gesamtpreis', 'Rabatte, Summe netto, Umsatzsteuer (19 %), Summe brutto', 'Lieferzeit und Leistungszeitraum', 'Zahlungsbedingungen (Zahlungsziel, Skonto)', 'Bindefrist / Gültigkeit des Angebots', 'Hinweis auf AGB, freundlicher Schluss'] },
      { h: 'Rechtliches', text: 'Mit „freibleibend“ oder „ohne Gewähr“ schränkt man die Bindung ein. Ohne Frist gilt ein Angebot unter Abwesenden nur so lange, wie man unter normalen Umständen mit einer Antwort rechnen darf (§ 147 BGB).' }
    ],
    merke: 'Netto + 19 % USt = Brutto. Skonto erst bei Zahlung, Rabatt schon im Angebot.'
  }
,
  // ---------------- Episode 5 ----------------
  beschaffung: {
    title: 'Beschaffungsprozess und Beschaffungsplanung', kapitel: '2.9.1',
    kurz: 'Ziel der Beschaffung: die richtigen Güter in der richtigen Menge und Qualität, zur richtigen Zeit, am richtigen Ort, zum günstigsten Preis.',
    abschnitte: [
      { h: 'Ablauf', liste: ['Bedarf ermitteln', 'Bezugsquellen ermitteln (Lieferantendatei, Internet, Messen, Branchenverzeichnisse)', 'Anfragen stellen (allgemein oder bestimmt)', 'Angebote vergleichen (quantitativ und qualitativ)', 'Bestellen', 'Auftragsbestätigung prüfen', 'Wareneingang prüfen und Mängel rügen', 'Rechnung prüfen und bezahlen'] },
      { h: 'Beschaffungsplanung', liste: ['Bedarfs- und Mengenplanung: Was und wie viel? Reserve, Ersatzgeräte', 'Zeitplanung: Wann muss bestellt werden, damit die Ware rechtzeitig da ist? Lieferzeit + Puffer', 'Bezugsquellenplanung: Bei wem? Lieferantenauswahl', 'Kostenplanung: Welches Budget steht zur Verfügung?'] },
      { h: 'Bestellzeitpunkt', text: 'Spätester Bestelltermin = Bedarfstermin − Lieferzeit − Zeit für Prüfung und Einrichtung.' }
    ],
    merke: 'Die Beschaffung ist erst abgeschlossen, wenn Ware und Rechnung geprüft sind.'
  },
  vertragsschluss: {
    title: 'Anfrage, Angebot, Bestellung, Kaufvertrag', kapitel: '2.9.4',
    kurz: 'Ein Vertrag entsteht durch zwei übereinstimmende Willenserklärungen: Antrag und Annahme.',
    abschnitte: [
      { h: 'Rechtliche Wirkung', liste: ['Anfrage: unverbindlich, verpflichtet zu nichts', 'Kataloge, Werbung, Onlineshop-Auslagen: unverbindliche Aufforderung, ein Angebot abzugeben', 'Angebot: verbindlicher Antrag – der Anbieter ist gebunden (Einschränkung durch „freibleibend“, „solange Vorrat reicht“)', 'Bestellung auf ein Angebot: Annahme → Kaufvertrag', 'Bestellung ohne Angebot: Antrag → Vertrag erst mit der Auftragsbestätigung'] },
      { h: 'Inhalte einer Bestellung', liste: ['Bezug auf Angebot (Nummer, Datum)', 'Artikel, Menge, Preis', 'Rabatt, Skonto, Fracht', 'Liefertermin und Lieferadresse', 'Zahlungsbedingungen'] },
      { h: 'Pflichten aus dem Kaufvertrag (§ 433 BGB)', text: 'Verkäufer: mangelfreie Sache übergeben und Eigentum verschaffen. Käufer: Kaufpreis zahlen und Sache abnehmen.' }
    ],
    merke: 'Antrag + Annahme = Vertrag.'
  },
  angebotsvergleich: {
    title: 'Quantitativer Angebotsvergleich', kapitel: '2.9.2',
    kurz: 'Beim quantitativen Angebotsvergleich werden die Angebote auf den Bezugspreis umgerechnet – erst dann sind sie vergleichbar.',
    abschnitte: [
      { h: 'Warum nicht den Listenpreis vergleichen?', text: 'Lieferanten geben unterschiedliche Rabatte, Skonti und Frachtkosten. Ein niedriger Listenpreis kann durch fehlenden Rabatt und hohe Fracht teurer werden.' },
      { h: 'Rechenweg (Bezugskalkulation)', liste: ['Listeneinkaufspreis', '− Liefererrabatt = Zieleinkaufspreis', '− Liefererskonto = Bareinkaufspreis', '+ Bezugskosten (Fracht, Verpackung, Versicherung) = Bezugspreis'] },
      { h: 'Grenzen', text: 'Der quantitative Vergleich berücksichtigt nur Zahlen. Lieferzeit, Service, Qualität und Zuverlässigkeit fließen erst in der Nutzwertanalyse ein.' }
    ],
    merke: 'Verglichen wird der Bezugspreis, nicht der Listenpreis.'
  },
  nutzwertanalyse: {
    title: 'Nutzwertanalyse (qualitativer Angebotsvergleich)', kapitel: '2.9.3',
    kurz: 'Mit der Nutzwertanalyse werden mehrere Kriterien nach ihrer Wichtigkeit gewichtet und zu einer Gesamtpunktzahl verrechnet.',
    abschnitte: [
      { h: 'Vorgehen', liste: ['Kriterien festlegen (Preis, Lieferzeit, Service, Qualität, Zuverlässigkeit …)', 'Kriterien gewichten (Summe = 100 %)', 'Jede Alternative je Kriterium bewerten (z. B. 1–10 Punkte)', 'gewichtete Punkte = Gewicht × Punkte', 'Nutzwert = Summe der gewichteten Punkte', 'Alternative mit dem höchsten Nutzwert wählen'] },
      { h: 'Vorteile und Nachteile', liste: ['Vorteil: Qualitative Kriterien werden vergleichbar, Entscheidung nachvollziehbar', 'Nachteil: Gewichtung und Punkte sind subjektiv – Ergebnis begründen!'] }
    ],
    beispiel: 'Preis 40 % × 8 + Lieferzeit 25 % × 10 + Service 20 % × 9 + Zuverlässigkeit 15 % × 8 = 3,2 + 2,5 + 1,8 + 1,2 = 8,7.',
    merke: 'Der billigste Lieferant ist nicht automatisch der beste.'
  },
  vertragsarten: {
    title: 'Vertragsarten in der IT', kapitel: '2.9.4',
    kurz: 'Je nachdem, was geschuldet wird, gelten unterschiedliche Vorschriften des BGB.',
    abschnitte: [
      { h: 'Die wichtigsten Verträge', liste: ['Kaufvertrag (§ 433 BGB): Übergabe und Eigentum gegen Kaufpreis – z. B. Hardware', 'Werkvertrag (§ 631): ein bestimmter Erfolg wird geschuldet – z. B. fertig eingerichtetes Netzwerk, Abnahme nötig', 'Werklieferungsvertrag (§ 650): Herstellung einer beweglichen Sache aus eigenem Material – Kaufrecht gilt', 'Dienstvertrag (§ 611): Tätigkeit wird geschuldet, kein Erfolg – z. B. Support-Stunden, Beratung', 'Mietvertrag (§ 535): Gebrauch auf Zeit gegen Entgelt', 'Leasingvertrag: im BGB nicht geregelt, ähnelt der Miete', 'Lizenzvertrag: Nutzungsrecht an Software (Urheberrecht)'] },
      { h: 'Warum ist das wichtig?', text: 'Die Vertragsart bestimmt, ob ein Erfolg geschuldet ist, ob eine Abnahme nötig ist und welche Rechte bei Mängeln bestehen.' }
    ],
    merke: 'Erfolg geschuldet = Werkvertrag · nur Tätigkeit = Dienstvertrag.'
  },
  agb: {
    title: 'Allgemeine Geschäftsbedingungen (AGB)', kapitel: '2.9.4',
    kurz: 'AGB sind vorformulierte Vertragsbedingungen für viele Verträge (§ 305 BGB). Das Gesetz schützt den Vertragspartner vor unfairen Klauseln.',
    abschnitte: [
      { h: 'Einbeziehung', liste: ['ausdrücklicher Hinweis bei Vertragsschluss', 'zumutbare Möglichkeit, die AGB zu lesen', 'Einverständnis des Vertragspartners'] },
      { h: 'Schutzregeln', liste: ['Individuelle Absprachen gehen den AGB vor (§ 305b)', 'Überraschende Klauseln werden nicht Vertragsbestandteil (§ 305c)', 'Unklare Klauseln gehen zulasten des Verwenders (§ 305c Abs. 2)', 'Unangemessen benachteiligende Klauseln sind unwirksam (§ 307), Klauselverbote (§§ 308, 309)', 'Ist eine Klausel unwirksam, gilt der Rest des Vertrags, statt der Klausel das Gesetz (§ 306)'] },
      { h: 'Zulässige typische Klauseln', liste: ['Eigentumsvorbehalt bis zur Bezahlung', 'Gerichtsstand unter Kaufleuten', 'Rügefrist für erkennbare Mängel unter Kaufleuten'] }
    ],
    merke: 'AGB lesen, bevor man bestellt – unwirksame Klauseln gelten nicht, aber Streit kostet Zeit.'
  },
  stoerungen: {
    title: 'Störungen beim Kaufvertrag', kapitel: '2.9.4',
    kurz: 'Wird mangelhaft oder zu spät geliefert, hat der Käufer Rechte – wenn er richtig und rechtzeitig handelt.',
    abschnitte: [
      { h: 'Mangelhafte Lieferung (Schlechtleistung)', liste: ['Wareneingang sofort prüfen: Menge, Transportschäden, offene Mängel', 'unter Kaufleuten unverzüglich rügen (§ 377 HGB), sonst gilt die Ware als genehmigt', 'zuerst Nacherfüllung: Reparatur oder Ersatzlieferung (§ 439 BGB)', 'danach ggf. Rücktritt, Minderung oder Schadensersatz', 'Gewährleistung: 2 Jahre ab Ablieferung (§ 438 BGB)'] },
      { h: 'Lieferverzug (Nicht-rechtzeitig-Lieferung)', liste: ['Voraussetzungen: Fälligkeit, Mahnung (entbehrlich bei kalendermäßig bestimmtem Termin), Verschulden', 'Rechte: weiter auf Lieferung bestehen und Verzugsschaden verlangen', 'nach angemessener Nachfrist: Rücktritt und/oder Schadensersatz statt der Leistung', 'Fixgeschäft („Lieferung am 14.12. fix“): sofortiger Rücktritt möglich'] },
      { h: 'Garantie ≠ Gewährleistung', text: 'Gewährleistung ist gesetzlich (Händler haftet für Mängel bei Übergabe). Garantie ist ein freiwilliges Versprechen, meist vom Hersteller.' }
    ],
    merke: 'Prüfen, dokumentieren, sofort rügen – und bei Verzug Nachfrist setzen.'
  }
,
  // ---------------- Episode 6 ----------------
  abnahme: {
    title: 'Abnahme von Produkten und Leistungen', kapitel: '2.10.1',
    kurz: 'Mit der Abnahme bestätigt der Kunde, dass die Leistung im Wesentlichen vertragsgemäß erbracht wurde (§ 640 BGB).',
    abschnitte: [
      { h: 'Vorbereitung', liste: ['Prüfliste aus dem Pflichtenheft: jede Anforderung testbar', 'Abnahmeprotokoll vorbereiten', 'Dokumentation zusammenstellen (Netzwerkplan, Zugangsdaten, Anleitungen, Lizenzen, Garantiebelege)', 'Termin mit dem Kunden und allen Beteiligten'] },
      { h: 'Inhalt des Abnahmeprotokolls', liste: ['Projekt, Ort, Datum, Teilnehmer', 'übergebene Geräte und Leistungen (Seriennummern)', 'durchgeführte Tests und Ergebnisse', 'festgestellte Mängel mit Frist zur Behebung', 'Erklärung der Abnahme (ggf. unter Vorbehalt)', 'Unterschriften beider Seiten'] },
      { h: 'Rechtsfolgen der Abnahme', liste: ['Vergütung wird fällig (§ 641 BGB)', 'Gefahrübergang auf den Kunden', 'Beginn der Verjährung für Mängelansprüche (meist 2 Jahre)', 'Beweislast für Mängel liegt nun beim Kunden', 'Bekannte Mängel müssen bei der Abnahme vorbehalten werden'] },
      { h: 'Verweigerung', text: 'Wegen unwesentlicher Mängel darf die Abnahme nicht verweigert werden. Der Kunde kann aber bis zur Behebung einen angemessenen Teil der Vergütung (in der Regel das Doppelte der Mängelbeseitigungskosten) zurückhalten.' }
    ],
    merke: 'Ohne Abnahme kein Geld – ohne Protokoll kein Beweis.'
  },
  arbeitsschutz: {
    title: 'Arbeitssicherheit bei der Installation', kapitel: '2.10.2',
    kurz: 'Der Arbeitgeber muss Gefährdungen beurteilen und Schutzmaßnahmen festlegen (Arbeitsschutzgesetz). Jeder Mitarbeiter muss sie einhalten.',
    abschnitte: [
      { h: 'Gefährdungsbeurteilung (§ 5 ArbSchG)', liste: ['Gefährdungen ermitteln (elektrisch, mechanisch, Brand, körperliche Belastung, Lärm …)', 'Risiko bewerten', 'Maßnahmen festlegen und umsetzen', 'Wirksamkeit prüfen und dokumentieren'] },
      { h: 'STOP-Prinzip (Rangfolge der Maßnahmen)', liste: ['S – Substitution: Gefahr beseitigen oder ersetzen', 'T – technische Maßnahmen: Kabelkanal, Abdeckung, Hebehilfe', 'O – organisatorische Maßnahmen: Unterweisung, zu zweit tragen, Absperren', 'P – persönliche Schutzausrüstung: Handschuhe, Sicherheitsschuhe'] },
      { h: 'Elektrische Sicherheit', liste: ['Arbeiten an der 230-V-Installation nur durch Elektrofachkräfte (DGUV Vorschrift 3, VDE 0105-100)', 'ortsveränderliche Geräte regelmäßig prüfen lassen', 'keine Mehrfachsteckdosen hintereinanderstecken', 'in Küchen und Feuchträumen nur Geräte mit passender Schutzart'] },
      { h: 'Typische Gefahren bei IT-Installationen', text: 'Stolperfallen durch Kabel, scharfe Kanten in Gehäusen und Racks, schweres Heben (Monitore, USV, Server), Stürze von Leitern bei Arbeiten an der Decke.' }
    ],
    merke: 'Erst die Gefahr beseitigen, dann technisch schützen, dann organisieren – Schutzausrüstung zuletzt.'
  },
  gesundheitsschutz: {
    title: 'Gesundheitsschutz am Bildschirmarbeitsplatz', kapitel: '2.10.2',
    kurz: 'Die Arbeitsstättenverordnung (ArbStättV, Anhang 6) legt fest, wie Bildschirmarbeitsplätze gestaltet sein müssen.',
    abschnitte: [
      { h: 'Ergonomie', liste: ['oberste Bildschirmzeile auf oder leicht unter Augenhöhe', 'Sehabstand ca. 50–70 cm', 'Bildschirm seitlich zum Fenster (Blickrichtung parallel zur Fensterfront)', 'Tastatur getrennt vom Bildschirm, Handballen können aufliegen', 'Laptop für Daueranwendung nur mit Ständer oder Dockingstation'] },
      { h: 'Organisation', liste: ['regelmäßige Pausen oder Tätigkeitswechsel', 'Angebot einer Augenuntersuchung (Vorsorge)', 'höhenverstellbarer Stuhl und Tisch'] }
    ],
    merke: 'Nacken gerade, Bildschirm auf Augenhöhe, Licht von der Seite.'
  },
  risikoanalyse: {
    title: 'IT-Risikoanalyse am Arbeitsplatz', kapitel: '2.10.3',
    kurz: 'Eine Risikoanalyse zeigt, welche Gefahren für IT und Daten bestehen und wo Schutzmaßnahmen am dringendsten sind.',
    abschnitte: [
      { h: 'Vorgehen', liste: ['Werte erfassen: Geräte, Daten, Prozesse (Kasse, Bestellungen, Kundendaten)', 'Bedrohungen ermitteln: Schadsoftware, Diebstahl, Defekt, Stromausfall, Fehlbedienung, Brand', 'Risiko bewerten: Eintrittswahrscheinlichkeit × Schadenshöhe', 'Maßnahmen festlegen und Restrisiko akzeptieren oder versichern'] },
      { h: 'Schutzziele der Informationssicherheit', liste: ['Vertraulichkeit: nur Befugte sehen Daten', 'Integrität: Daten sind korrekt und unverändert', 'Verfügbarkeit: Systeme und Daten sind nutzbar, wenn man sie braucht'] },
      { h: 'Typische Maßnahmen', liste: ['Datensicherung nach der 3-2-1-Regel (3 Kopien, 2 Medien, 1 außer Haus/offline)', 'Updates und Virenschutz', 'Benutzerkonten, starke Passwörter, Bildschirmsperre', 'Mobile-Device-Management mit Fernlöschung', 'USV gegen Stromausfall', 'Schulung gegen Phishing'] }
    ],
    beispiel: 'Wahrscheinlichkeit 10 % pro Jahr × Schaden 15.000 € = Erwartungswert 1.500 € pro Jahr.',
    merke: 'Risiko = Wahrscheinlichkeit × Schaden.'
  },
  entsorgung: {
    title: 'Abfall- und Recyclinggesetze', kapitel: '2.10.4',
    kurz: 'Elektroaltgeräte enthalten Wertstoffe und Schadstoffe. Sie müssen getrennt gesammelt und fachgerecht verwertet werden.',
    abschnitte: [
      { h: 'Gesetze', liste: ['ElektroG: Elektro- und Elektronikgerätegesetz (Rücknahme, Kennzeichnung, Recycling)', 'BattDG: Batterierecht-Durchführungsgesetz (Batterien und Akkus getrennt entsorgen)', 'KrWG: Kreislaufwirtschaftsgesetz (Vermeiden → Wiederverwenden → Recyceln → Verwerten → Beseitigen)'] },
      { h: 'Rücknahme', liste: ['Kennzeichnung: durchgestrichene Mülltonne', 'Wertstoffhöfe nehmen Altgeräte kostenlos an', 'Händler mit mind. 400 m² Elektro-Verkaufsfläche (Lebensmittelhandel 800 m²) und Onlinehändler: 1:1-Rücknahme beim Neukauf, kleine Geräte bis 25 cm auch ohne Kauf', 'gewerbliche Altgeräte: Rücknahme über Hersteller oder zertifizierte Entsorger'] },
      { h: 'Datenschutz vor der Entsorgung', liste: ['Daten, die aufbewahrt werden müssen (Kassendaten 10 Jahre), vorher sichern', 'Datenträger sicher löschen (Überschreiben) oder physisch vernichten (DIN 66399)', 'Löschung bzw. Vernichtung protokollieren lassen'] }
    ],
    merke: 'Erst Daten sichern, dann sicher löschen, dann fachgerecht entsorgen.'
  },
  uebergabe: {
    title: 'Systemlieferung, -installation und -übergabe', kapitel: '2.10.5',
    kurz: 'Die Übergabe ist der letzte Eindruck im Projekt – und oft der Start für Folgeaufträge.',
    abschnitte: [
      { h: 'Ablauf', liste: ['Lieferung und Wareneingangsprüfung', 'Aufbau, Installation, Konfiguration', 'Funktionstest nach Prüfliste', 'Einweisung und Schulung der Nutzer', 'Übergabe der Dokumentation', 'Abnahme mit Protokoll', 'Rechnung und Nachbetreuung (Support, Wartungsvertrag)'] },
      { h: 'Präsentation beim Kunden', liste: ['zielgruppengerecht: einfache Sprache, Fachbegriffe erklären', 'Nutzen zeigen statt Technik aufzählen', 'Live-Vorführung, Kunde probiert selbst', 'Kurzanleitungen am Arbeitsplatz', 'klare Ansprechpartner und Supportzeiten'] },
      { h: 'Dokumentation', liste: ['Netzwerkplan und IP-Adressen', 'Zugangsdaten (sicher übergeben, z. B. versiegelt)', 'Geräteliste mit Seriennummern und Garantie', 'Anleitungen und Notfallplan'] }
    ],
    merke: 'Zufriedene Kunden nach der Übergabe sind die beste Werbung.'
  }

};

module.exports = { EPISODES, LEXIKON };

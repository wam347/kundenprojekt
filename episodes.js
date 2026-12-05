// Inhalte der Episoden. Lösungen bleiben auf dem Server.
'use strict';

const MARIO = 'Mario';

const ep1 = {
  id: 'ep1', nr: 1, kapitel: '2.5', ready: true, revenue: 2000,
  title: 'Der erste Anruf',
  teaser: 'Mario will eine zweite Filiale eröffnen. Gewinnt ihn als Kunden!',
  intro: [
    { who: 'Erzähler', text: 'Eure IT-Firma ist frisch gegründet. Das Telefon klingelt – auf dem Display steht „Marios Pizza“.' },
    { who: MARIO, text: 'Pronto! Hier ist Mario. Meine Pizzeria läuft super, ich will in sechs Wochen eine zweite Filiale aufmachen. Mit Kasse, Büro, Tablets für die Küche und die Fahrer. Mehrere IT-Firmen machen mir ein Angebot. Überzeugt mich!' }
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
        { text: 'Die Fahrer sehen live die beste Route mit Stauwarnung – daran hatte Mario nie gedacht.', answer: 'Begeisterungsanforderung' },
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
        const pc = x => Math.round(x / n * 1000) / 10; // Prozent mit einer Nachkommastelle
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
      scene: [{ who: 'Chefin eurer Firma', text: 'Wenn wir Mario gewinnen, soll er Stammkunde werden. Was machen wir dafür im Projekt?' }],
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
      scene: [{ who: 'Chefin eurer Firma', text: 'Die anderen IT-Firmen machen Werbung in ganz Memmingen. Wir brauchen auch einen Marketing-Mix!' }],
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
      scene: [{ who: 'Chefin eurer Firma', text: 'Unser Praktikant hat Sätze für einen Werbebrief geschrieben. Welcher gehört wohin?' }],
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
      sample: 'Beispiel: „Lieber Herr Mario, keine Lust auf verlorene Bons? Für Ihre neue Filiale richten wir ein Kassensystem ein, das Bestellungen direkt auf ein Küchen-Tablet schickt – und Ihre Fahrer sehen die beste Route. Weniger Stress, schnellere Lieferung, zufriedenere Gäste. Alles aus einer Hand, mit festem Ansprechpartner und 24-h-Störungshilfe. Rufen Sie uns bis Freitag unter 08331 123456 an – die Erstberatung ist kostenlos. Mit freundlichen Grüßen, Ihr Team …“'
    },
    {
      id: 'projekt', type: 'mc', multi: true, points: 4, lexikon: 'projekt',
      title: 'Ist das ein Projekt?',
      scene: [{ who: 'Chefin eurer Firma', text: 'Die Filiale wird ein richtiges Projekt. Aber was macht ein Projekt eigentlich aus?' }],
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
            { text: 'Mit Mario Prioritäten klären: Kasse und Küche zuerst, Fahrer-Tablets zwei Wochen später.', score: 1, effects: { zufriedenheit: 6 }, feedback: 'Stark! Ihr verändert den Umfang zum Termin hin – transparent und gemeinsam mit dem Kunden.' },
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
      scene: [{ who: MARIO, text: 'Die Eröffnung ist am Tag 17 nach Auftrag. Zeigt mir, wie ihr das schafft!' }],
      question: 'Plant die Vorgänge im Gantt-Diagramm: Setzt jeden Balken auf seinen Starttag. Ein Vorgang darf erst beginnen, wenn alle Vorgänger fertig sind. Schafft ihr Tag 17?',
      activities: [
        { id: 'A', name: 'Anforderungsgespräch', dur: 2, pred: [] },
        { id: 'B', name: 'Pflichtenheft erstellen', dur: 3, pred: ['A'] },
        { id: 'C', name: 'Hardware bestellen', dur: 2, pred: ['B'] },
        { id: 'D', name: 'Lieferzeit Hardware', dur: 5, pred: ['C'] },
        { id: 'E', name: 'Netzwerk verkabeln', dur: 3, pred: ['B'] },
        { id: 'F', name: 'Geräte installieren', dur: 3, pred: ['D', 'E'] },
        { id: 'G', name: 'Personal schulen', dur: 1, pred: ['F'] },
        { id: 'H', name: 'Abnahme und Übergabe', dur: 1, pred: ['G'] }
      ],
      solution: ['A: Tag 0–2', 'B: Tag 2–5', 'C: Tag 5–7', 'D: Tag 7–12', 'E: Tag 5–8 (4 Tage Puffer)', 'F: Tag 12–15', 'G: Tag 15–16', 'H: Tag 16–17'],
      explain: 'Der kritische Pfad A–B–C–D–F–G–H hat keinen Puffer.'
    },
    {
      id: 'kritisch', type: 'mc', multi: true, points: 4, lexikon: 'gantt',
      title: 'Der kritische Pfad',
      scene: [{ who: 'Chefin eurer Firma', text: 'Bei welchen Vorgängen dürfen wir uns keinen einzigen Tag Verspätung leisten?' }],
      question: 'Welche Vorgänge liegen auf dem kritischen Pfad? (A Anforderungsgespräch, B Pflichtenheft, C Bestellen, D Lieferzeit, E Verkabeln, F Installieren, G Schulen, H Abnahme)',
      options: [
        { text: 'A und B', correct: true },
        { text: 'C und D', correct: true },
        { text: 'E', feedback: 'E (Verkabeln) hat 4 Tage Puffer: Es ist nach Tag 8 fertig, F kann aber erst ab Tag 12 starten.' },
        { text: 'F, G und H', correct: true }
      ],
      explain: 'Kritischer Pfad = längste Kette abhängiger Vorgänge ohne Puffer. Jede Verzögerung dort verschiebt das Projektende.'
    }
  ]
};

const soon = (id, nr, kapitel, title, teaser) => ({ id, nr, kapitel, title, teaser, ready: false, revenue: 0, tasks: [] });

const EPISODES = [
  ep1,
  soon('ep2', 2, '2.6', 'Was braucht Mario wirklich?', 'Interviews mit Mario, Koch und Fahrer – Anforderungen formulieren und Systemvoraussetzungen prüfen.'),
  soon('ep3', 3, '2.7', 'Das Pflichtenheft', 'Desktop, Laptop, Tablet oder Thin Client? Kaufen, mieten, leasen oder DaaS?'),
  soon('ep4', 4, '2.8', 'Das Angebot', 'Kalkuliert euer Angebot – mit Stundensatz, TCO und Amortisation. Mario vergibt den Auftrag!'),
  soon('ep5', 5, '2.9', 'Einkauf beim Großhändler', 'Drei Lieferanten, drei Angebote: Angebotsvergleich, Nutzwertanalyse und AGB-Fallen.'),
  soon('ep6', 6, '2.10', 'Lieferung und Übergabe', 'Aufbau mit Arbeitsschutz, Risikoanalyse, Entsorgung der Altgeräte und Übergabe.')
];

const LEXIKON = {
  kundengespraech: { title: 'Kundengespräch', text: 'Ziel ist es, den Bedarf zu ermitteln. Offene Fragen (W-Fragen: Was? Wie? Wofür?) bringen Informationen, geschlossene Fragen (Ja/Nein) sichern Ergebnisse ab. Aktives Zuhören: nachfragen, zusammenfassen („Habe ich richtig verstanden, dass …?“).' },
  kano: { title: 'Kano-Modell', text: 'Basisanforderungen: selbstverständlich erwartet, ihr Fehlen führt zu Unzufriedenheit. Leistungsanforderungen: je besser erfüllt, desto zufriedener (linear). Begeisterungsanforderungen: nicht erwartet, begeistern, wenn sie da sind. Mit der Zeit werden Begeisterungs- zu Leistungs- und Basisanforderungen.' },
  nps: { title: 'Net Promoter Score (NPS)', text: 'Frage: „Wie wahrscheinlich ist es, dass Sie uns weiterempfehlen?“ (0–10). Promotoren 9–10, Passive 7–8, Kritiker 0–6. NPS = % Promotoren − % Kritiker. Wertebereich −100 bis +100.' },
  kundenzufriedenheit: { title: 'Kundenzufriedenheit', text: 'Zufriedenheit entsteht aus dem Vergleich von Erwartung (Soll) und erlebter Leistung (Ist). Wird die Erwartung übertroffen, ist der Kunde begeistert. Maßnahmen: Termintreue, feste Ansprechpartner, Transparenz, schnelle Reklamationsbearbeitung, Nachbetreuung (After-Sales).' },
  marketingmix: { title: 'Marketing-Mix (4 P)', text: 'Product (Produktpolitik): Leistungen, Service, Garantie. Price (Preispolitik): Preise, Rabatte, Skonto, Zahlungsbedingungen. Promotion (Kommunikationspolitik): Werbung, Verkaufsförderung, Öffentlichkeitsarbeit, Messen. Place (Distributionspolitik): Vertriebswege, Online-Shop, Außendienst.' },
  aida: { title: 'AIDA-Modell', text: 'Attention: Aufmerksamkeit erregen (Frage, Problem). Interest: Interesse wecken (Informationen, Fakten). Desire: Kaufwunsch auslösen (Nutzen, Vorstellung). Action: Handlung auslösen (Anruf, Termin, Frist).' },
  projekt: { title: 'Projekt', text: 'Ein Projekt ist ein einmaliges Vorhaben mit klarem Ziel, festem Anfang und Ende und begrenzten Ressourcen (DIN 69901). Projektphasen: Initialisierung, Definition, Planung, Durchführung, Abschluss.' },
  dreieck: { title: 'Magisches Dreieck', text: 'Die drei Zielgrößen Zeit, Kosten und Qualität (Leistungsumfang) beeinflussen sich gegenseitig. Soll das Projekt schneller fertig werden, steigen die Kosten oder der Umfang sinkt.' },
  gantt: { title: 'Gantt-Diagramm und kritischer Pfad', text: 'Im Gantt-Diagramm wird jeder Vorgang als Balken über der Zeitachse dargestellt. Abhängigkeiten: Ein Vorgang startet erst, wenn alle Vorgänger fertig sind (Ende-Anfang-Beziehung). Der kritische Pfad ist die längste Kette ohne Puffer. Puffer = spätester Start − frühester Start.' }
};

module.exports = { EPISODES, LEXIKON };

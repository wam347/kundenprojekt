# Kundenprojekt – Marios Pizzakette

Browsergame für FISI-Klassen zu Lernfeld 2, Kapitel 2.5–2.10. Schülerteams gründen IT-Firmen und konkurrieren in sechs Ausschreibungen um die Aufträge von Marios wachsender Pizzakette.

Stand: Episoden 1–4 (Kapitel 2.5–2.8) spielbar. Episoden 5 und 6 sind angekündigt.

## Starten mit Portainer

1. Stack → Add stack → **Repository**: `https://github.com/wam347/kundenprojekt`, Branch `main`, Compose-Pfad `docker-compose.yml`
2. Umgebungsvariable `ADMIN_PASSWORD` setzen (Lehrerpasswort)
3. Optional: GitOps-Updates / Webhook aktivieren (wie bei mainboard-3d)
4. Das Spiel läuft auf **Port 8095**, der Lehrerbereich unter `/admin`

Die Daten liegen im Volume `kundenprojekt-data` (`/data/db.json`) und bleiben bei „Pull and redeploy“ erhalten.

## Verknüpfung mit Mainboard 3D

Geräte, Preise, Finanzierungswerte (Episode 3 ff.) und der Auftrag „PC für Marios Pizza“ kommen aus dem Katalog von **Mainboard 3D**
(`MAINBOARD_URL`, Standard `https://mainboard-3d.walinski-it.de`, abgerufen über `/api/catalog`, alle 15 Minuten).
Preise ändert man nur in Mainboard 3D (Lehrer-Ansicht → Konfigurator → Katalog). Ist Mainboard 3D nicht erreichbar, gilt die zuletzt geladene Kopie
bzw. `vendor/catalog-fallback.json`. Wenn eine Firma eine Aufgabe öffnet, werden deren Preise für diese Firma eingefroren.
Die Prüfregeln des Konfigurators liegen als Kopie in `vendor/konfig-rules.js` (aus `mainboard-3d/site/js/konfig-rules.js`).

## Lehrkräfte

- Erste Anmeldung unter `/admin` mit Benutzername `admin` und dem Passwort aus `ADMIN_PASSWORD`. Danach das Passwort ändern.
- Administratoren legen weitere Lehrkräfte an (Reiter „Lehrkräfte“), setzen Passwörter zurück und vergeben Admin-Rechte.
- Jede Lehrkraft legt eigene Klassen an (Bezeichnung + Schuljahr, Doppelte werden abgelehnt) und kann unter „Einstellungen“ weitere Lehrkräfte berechtigen.
- Auswertung je Klasse: Punkte-Übersicht (Firmen × Aufgaben), Aufgaben-Analyse (Klassenschnitt, schwächste Aufgaben zuerst), Firmen-Details mit allen Antworten, Schüler mit Anzahl Abgaben und Gutachten, Rangliste.
- Freitexte kann die Lehrkraft selbst bewerten (überschreibt die Gutachten). Einzelne Abgaben lassen sich zum Wiederholen freigeben.
- CSV-Export (Excel): alle Ergebnisse und alle Freitexte.

## Ablauf im Unterricht

1. Lehrkraft legt unter `/admin` eine Klasse an und gibt den Klassencode weiter.
2. Schüler registrieren sich mit Klassencode, gründen eine Firma oder treten per Teamcode bei (1–4 Personen).
3. Jede Aufgabe kann ein Team nur einmal abgeben. Freitexte werden anonym von zwei anderen Teams per Checkliste begutachtet.
4. Unter `/admin` → Klasse lassen sich alle Freitexte als CSV für Excel exportieren.

## Lokal testen

```
ADMIN_PASSWORD=test PORT=8095 node server.js
```

Keine npm-Abhängigkeiten nötig (Node 18+).

## Aufbau

- `server.js` – API, Accounts, Teams, Bewertung, Peer-Review
- `episodes.js` – Inhalte der Episoden und Lexikon (Lösungen bleiben auf dem Server)
- `public/` – Oberfläche (Pixel-Art, für iPhone optimiert) und Lehrerbereich

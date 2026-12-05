# Kundenprojekt – Marios Pizzakette

Browsergame für FISI-Klassen zu Lernfeld 2, Kapitel 2.5–2.10. Schülerteams gründen IT-Firmen und konkurrieren in sechs Ausschreibungen um die Aufträge von Marios wachsender Pizzakette.

Stand: Prototyp mit Episode 1 (Kapitel 2.5). Episoden 2–6 sind angekündigt.

## Starten mit Portainer

1. Stack → Add stack → **Repository**: `https://github.com/wam347/kundenprojekt`, Branch `main`, Compose-Pfad `docker-compose.yml`
2. Umgebungsvariable `ADMIN_PASSWORD` setzen (Lehrerpasswort)
3. Optional: GitOps-Updates / Webhook aktivieren (wie bei mainboard-3d)
4. Das Spiel läuft auf **Port 8095**, der Lehrerbereich unter `/admin`

Die Daten liegen im Volume `kundenprojekt-data` (`/data/db.json`) und bleiben bei „Pull and redeploy“ erhalten.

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

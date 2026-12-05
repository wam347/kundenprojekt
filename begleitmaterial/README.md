# Begleitmaterial zu den Episoden

Erzeugt Arbeitsblätter (A4 hochkant) und Präsentationen im Stil der LF2-Unterlagen.
Vorlagen: `AB Pflichtenhefte erstellen 2026_11_28.pptx` und `PPT Pflichtenhefte erstellen 2026_11_28.pptx` (Ordner 2.7).

- `ep1.py` – Episode 1 (eigenes Skript): `python3 ep1.py <AB-Vorlage> <PPT-Vorlage> <Ausgabeordner>`
- `specs.py` – Inhalte der Episoden 2–6 (Texte, Aufgaben, Lösungen, Lösungswörter)
- `build.py`, `lib.py` – Baukasten; `run_all.py` baut Episode 2–6 (Pfade der Vorlagen dort anpassen)

Lösungen sind einzelne rote Textfelder („Lösung …“), in den Präsentationen erscheinen sie per Klick.
Benötigt: `pip install python-pptx lxml`

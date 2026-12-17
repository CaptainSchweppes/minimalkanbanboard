# Kanban v12.2.1: Fix nach Speicherortwechsel

Nach erfolgreichem Wechsel wird das Electron-Fenster vollständig neu erstellt. Dadurch werden Detailpanel, Fokus und Eingabezustand frisch initialisiert. Datenbank und Backups werden wie in 12.2 übertragen. Bei fehlgeschlagenem Wechsel wird das Fenster nicht neu gestartet.

## Test
1. Vorher Data und Backups sichern.
2. Projektdateien in GitHub aktualisieren, Workflow starten.
3. Speicherort in einen neuen leeren Ordner wechseln. Das Fenster sollte automatisch neu erscheinen.
4. Sofort danach Titel und Beschreibung einer Aufgabe bearbeiten und speichern.
5. EXE schließen, erneut starten und Datenerhalt sowie Backups prüfen.

Windows-Laufzeittest steht aus.

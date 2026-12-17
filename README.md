# Kanban v12.3: Native Datei- und Ordnerverknüpfungen

Auf Basis der bestätigten v12.2.2. Im Aufgaben-Detailpanel öffnen lokale Datei- und Ordnerverknüpfungen nun mit der zugeordneten Windows-Anwendung bzw. dem Explorer. Fehlende Pfade oder falsche Typen erzeugen eine Fehlermeldung. Weblinks bleiben unverändert.

## Test
1. Data und Backups sichern. Projektdateien in GitHub ersetzen und Windows-Workflow ausführen.
2. In einer Aufgabe eine vorhandene lokale Datei verknüpfen und Öffnen klicken.
3. Einen vorhandenen Ordner verknüpfen und öffnen.
4. Einen nicht vorhandenen Pfad testen: verständliche Fehlermeldung.
5. HTTPS-Weblink öffnen; anschließend Speicherortwechsel und SQLite-Backup prüfen.

Es werden absolute Windows-Pfade erwartet. Unternehmensrichtlinien können das Öffnen bestimmter Dateitypen verhindern. Windows-Laufzeittest steht aus.

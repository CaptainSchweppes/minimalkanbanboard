# Kanban v12 SQLite - erster Integrationstest

1. Vor dem Test JSON-Backup aus Version 11 exportieren.
2. Diese Dateien in das Kanban-GitHub-Repository hochladen und bestehende gleichnamige Dateien ersetzen.
3. Actions > Build Kanban SQLite > Run workflow.
4. Artifact entpacken, EXE **aus dem vollständig entpackten Ordner** starten.
5. `Data/kanban.db` wird neben der EXE angelegt. Neue Aufgabe erstellen, schließen, neu starten und Daten prüfen.

Wichtig: Das ist **Phase 1** der SQLite-Migration. Das bisherige `localStorage`-Schlüsselschema wird in einer SQLite-Tabelle `settings` persistiert. Bestehende Browserdaten werden nicht automatisch übernommen. JSON-Backup-Import bleibt nutzbar. Automatische versionierte SQLite-Backups, alternative Speicherortwahl und native lokale Dateiverknüpfungen folgen. Beim fehlenden Schreibrecht wird eine Fehlermeldung angezeigt, kein stiller Wechsel zu Browserdaten.

Hinweis: Node.js `node:sqlite` wird aus der mitgelieferten Electron-Laufzeit verwendet; kein natives npm-SQLite-Modul erforderlich. Ein echter Windows-Build muss in GitHub Actions getestet werden.

# Kanban v12.2: Speicherortverwaltung

- Standard: Data und Backups neben der EXE.
- Im Menü: **Einstellungen · Datenspeicherung** zum Auswählen eines anderen Datenordners.
- SQLite wird mit der Backup-API konsistent in den neuen Ordner übertragen; Backups werden kopiert.
- Vor dem Umschalten wird die neue Datenbank mit `PRAGMA integrity_check` geprüft.
- Der alte Ordner bleibt unverändert. Eine Konfiguration `storage-location.json` im Electron-Benutzerprofil merkt sich den gewählten Pfad.
- Falls der konfigurierte Ordner beim Start nicht beschreibbar ist, erscheint eine Ordnerauswahl. Ein stilles Anlegen einer leeren Datenbank an anderer Stelle wird bei vorhandener Quelldatenbank verhindert.
- Zielordner sollte leer sein; vorhandene Datenbank/Backups werden nicht überschrieben.

## Installation/Test
1. Vorher den kompletten alten Programmordner inklusive Data und Backups sichern.
2. Projektdateien im GitHub-Repository ersetzen, Workflow **Build Kanban SQLite** starten.
3. Artifact entpacken, EXE starten, Menü > Einstellungen · Datenspeicherung öffnen.
4. Leeren Zielordner auswählen. Neustart, Testaufgabe erstellen, erneut starten.
5. Prüfen, dass im neuen Ordner Data/kanban.db und Backups vorhanden sind und der alte Ordner erhalten blieb.

Hinweis: Ein echter Windows-Browsertest steht noch aus. Nicht während des Kopiervorgangs beenden.

# Kanban v12.1: SQLite Backups

- Beim ersten Start des Tages: konsistentes SQLite-Backup unter `Backups/kanban-daily-YYYY-MM-DD.db`.
- Die letzten 30 Tagesbackups bleiben erhalten.
- Im Menü: manuelles SQLite-Backup und Wiederherstellung mit Dateiauswahl.
- Vor Wiederherstellung wird ein zusätzliches Sicherheitsbackup erzeugt.
- Vor dem ersten Test den bisherigen Programmordner inklusive `Data/` vollständig kopieren.
- Dateien im GitHub-Repository ersetzen und Workflow starten.
- **Nicht** die bisherige `Data/kanban.db` löschen oder überschreiben.
- SQLite-Backups sind getrennt von JSON-Backups.
- Konfigurierbare Aufbewahrungsfrist und alternative Datenordner folgen später.

# Tim Kanban Electron Starter

1. Ersetze `index.html` durch deine getestete `Kanban_Prototyp_v11.html` (umbenennen zu `index.html`).
2. Lade die Dateien inklusive `.github/workflows/build.yml` in ein GitHub-Repository.
3. GitHub Actions > Build portable Kanban > Run workflow.
4. Nach erfolgreichem Build unter Artifacts die portable EXE herunterladen.

**Phase 1:** Electron-Huelle; die bestehende HTML-App speichert weiterhin in localStorage. SQLite, native Datei-/Ordneraktionen und portable Datenhaltung sind noch nicht umgesetzt. Bitte vor dem Wechsel JSON-Backup exportieren; Electron uebernimmt Browser-localStorage nicht automatisch.

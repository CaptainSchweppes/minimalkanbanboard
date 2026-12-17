# Kanban v12.2.2: Stabiler Fensterwechsel

Behebt den Absturz beim Speicherortwechsel aus v12.2.1: Das neue Electron-Fenster wird zuerst geöffnet; erst danach wird das alte geschlossen. So löst der Wechsel nicht versehentlich das Beenden der Anwendung aus.

Vor dem Test Data und Backups sichern. Im GitHub-Repository die sechs Dateien ersetzen, Build starten. Speicherort in einen neuen leeren Ordner wechseln; anschließend Titel und Beschreibung sofort bearbeiten und Neustart testen.

Syntax geprüft; Windows-Laufzeittest steht aus.

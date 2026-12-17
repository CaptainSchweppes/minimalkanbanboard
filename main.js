const {app,BrowserWindow,ipcMain,shell,dialog}=require('electron');
const path=require('node:path');const fs=require('node:fs');
const {DatabaseSync,backup}=require('node:sqlite');
let db=null,dbError='';let backupBusy=false;const dbPath=path.join(path.dirname(process.execPath),'Data','kanban.db');const backupsPath=path.join(path.dirname(process.execPath),'Backups');
const base=path.dirname(process.execPath);
function init(){try{const folder=path.join(base,'Data');fs.mkdirSync(folder,{recursive:true});const probe=path.join(folder,'.write-test');fs.writeFileSync(probe,'ok');fs.unlinkSync(probe);db=new DatabaseSync(dbPath);db.exec('PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)');}catch(e){dbError=e.message;db=null}}
ipcMain.on('kanban-db',(event,arg)=>{try{if(!db)throw Error(dbError||'Datenbank nicht verfügbar');let value=null;const key=String(arg.key||'');if(arg.op==='health'){event.returnValue={ok:true,value:true};return}if(!key||key.length>256)throw Error('Ungültiger Schlüssel');if(arg.op==='get')value=db.prepare('SELECT value FROM settings WHERE key=?').get(key)?.value??null;else if(arg.op==='set'){const text=String(arg.value);if(text.length>10_000_000)throw Error('Datensatz zu groß');db.prepare('INSERT INTO settings(key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(key,text)}else if(arg.op==='remove')db.prepare('DELETE FROM settings WHERE key=?').run(key);else throw Error('Unbekannte Operation');event.returnValue={ok:true,value}}catch(e){event.returnValue={ok:false,error:e.message}}});

function stamp(){return new Date().toISOString().replace(/[:.]/g,'-')}
async function createBackup(kind='manual'){
 if(!db||backupBusy)throw Error('Datenbank nicht bereit oder Sicherung läuft');backupBusy=true;
 try{fs.mkdirSync(backupsPath,{recursive:true});const dest=path.join(backupsPath,`kanban-${kind}-${stamp()}.db`);await backup(db,dest);if(!fs.statSync(dest).size)throw Error('Leere Sicherung');return dest}
 finally{backupBusy=false}
}
async function dailyBackup(){try{fs.mkdirSync(backupsPath,{recursive:true});const day=new Date().toISOString().slice(0,10);const files=fs.readdirSync(backupsPath).filter(x=>/^kanban-daily-.*\.db$/.test(x)).sort().reverse();if(!files.some(x=>x.startsWith('kanban-daily-'+day))) {const dest=path.join(backupsPath,`kanban-daily-${day}.db`);await backup(db,dest)}const all=fs.readdirSync(backupsPath).filter(x=>/^kanban-daily-.*\.db$/.test(x)).sort().reverse();for(const old of all.slice(30))fs.unlinkSync(path.join(backupsPath,old))}catch(e){dialog.showErrorBox('Backup fehlgeschlagen',e.message)}}
ipcMain.handle('kanban-backup',async(_event,op)=>{
 try{if(!db)throw Error('Datenbank nicht verfügbar');if(op==='create')return {ok:true,path:await createBackup()};
 if(op==='restore'){
 const choice=await dialog.showOpenDialog({title:'SQLite-Sicherung auswählen',defaultPath:backupsPath,properties:['openFile'],filters:[{name:'SQLite-Backup',extensions:['db']}]});if(choice.canceled)return {ok:false,canceled:true};
 const source=choice.filePaths[0];if(!fs.statSync(source).isFile())throw Error('Ungültige Datei');
 // Verify source before modifying the live database.
 const test=new DatabaseSync(source,{readOnly:true});try{if(test.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw Error('Integritätsprüfung fehlgeschlagen');test.prepare('SELECT key FROM settings LIMIT 1').all()}finally{test.close()}
 const safety=await createBackup('before-restore');db.exec('PRAGMA wal_checkpoint(TRUNCATE)');db.close();db=null;
 try{for(const suffix of ['-wal','-shm']){try{fs.unlinkSync(dbPath+suffix)}catch(e){if(e.code!=='ENOENT')throw e}}fs.copyFileSync(source,dbPath);db=new DatabaseSync(dbPath);db.exec('PRAGMA journal_mode=WAL');return {ok:true,reload:true}}
 catch(e){try{db?.close()}catch{};try{fs.copyFileSync(safety,dbPath);db=new DatabaseSync(dbPath);db.exec('PRAGMA journal_mode=WAL')}catch{}throw e}
 }
 throw Error('Unbekannte Aktion')
 }catch(e){return {ok:false,error:e.message}}
});
function createWindow(){const win=new BrowserWindow({width:1350,height:850,webPreferences:{preload:path.join(__dirname,'preload.js'),nodeIntegration:false,contextIsolation:true,sandbox:true}});win.loadFile('index.html');win.webContents.setWindowOpenHandler(({url})=>{if(/^https?:\/\//i.test(url))shell.openExternal(url);return {action:'deny'}});if(!db)dialog.showErrorBox('SQLite-Fehler',dbError+'\nBitte den Ordner an einen beschreibbaren Ort verschieben.');}
app.whenReady().then(()=>{init();createWindow();if(db)dailyBackup()});app.on('window-all-closed',()=>{db?.close();app.quit()});

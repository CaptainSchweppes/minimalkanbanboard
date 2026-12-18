const {app,BrowserWindow,ipcMain,shell,dialog}=require('electron');
const path=require('node:path');const fs=require('node:fs');
const {DatabaseSync,backup}=require('node:sqlite');
let db=null,dbError='',backupBusy=false,rootDir='',dbPath='',backupsPath='',configFile='';const defaultRoot=path.dirname(process.execPath);
const base=defaultRoot;
function paths(root){rootDir=path.resolve(root);dbPath=path.join(rootDir,'Data','kanban.db');backupsPath=path.join(rootDir,'Backups')}
function writable(root){fs.mkdirSync(root,{recursive:true});const file=path.join(root,'.kanban-write-'+process.pid);fs.writeFileSync(file,'ok',{flag:'wx'});fs.unlinkSync(file)}
function configWrite(root){fs.mkdirSync(path.dirname(configFile),{recursive:true});const tmp=configFile+'.tmp';fs.writeFileSync(tmp,JSON.stringify({dataRoot:root},null,2));fs.renameSync(tmp,configFile)}
function openDb(root){writable(root);paths(root);fs.mkdirSync(path.dirname(dbPath),{recursive:true});writable(path.dirname(dbPath));fs.mkdirSync(backupsPath,{recursive:true});writable(backupsPath);db=new DatabaseSync(dbPath);db.exec('PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)');dbError=''}

async function init(){configFile=path.join(app.getPath('userData'),'storage-location.json');let desired=defaultRoot;try{const c=JSON.parse(fs.readFileSync(configFile,'utf8'));if(typeof c.dataRoot==='string'&&c.dataRoot)desired=c.dataRoot}catch{}
 try{openDb(desired);return true}catch(e){dbError=e.message;try{db?.close()}catch{}db=null}
 const choice=await dialog.showOpenDialog({title:'Datenordner wählen (bisheriger Ordner nicht beschreibbar)',properties:['openDirectory','createDirectory']});if(choice.canceled)return false;
 try{const dest=choice.filePaths[0];if(path.resolve(dest)!==path.resolve(desired)&&fs.existsSync(path.join(desired,'Data','kanban.db')))throw Error('Der bisherige Datenordner enthält eine Datenbank. Bitte zuerst den alten Speicherort wieder zugänglich machen und die Daten über Einstellungen verschieben.');openDb(dest);configWrite(dest);return true}catch(e){dbError=e.message;dialog.showErrorBox('Speicherort nicht verfügbar',dbError);return false}}
ipcMain.on('kanban-db',(event,arg)=>{try{if(!db)throw Error(dbError||'Datenbank nicht verfügbar');let value=null;const key=String(arg.key||'');if(arg.op==='health'){event.returnValue={ok:true,value:true};return}if(!key||key.length>256)throw Error('Ungültiger Schlüssel');if(arg.op==='get')value=db.prepare('SELECT value FROM settings WHERE key=?').get(key)?.value??null;else if(arg.op==='set'){const text=String(arg.value);if(text.length>10_000_000)throw Error('Datensatz zu groß');db.prepare('INSERT INTO settings(key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(key,text)}else if(arg.op==='remove')db.prepare('DELETE FROM settings WHERE key=?').run(key);else throw Error('Unbekannte Operation');event.returnValue={ok:true,value}}catch(e){event.returnValue={ok:false,error:e.message}}});

function stamp(){return new Date().toISOString().replace(/[:.]/g,'-')}
async function createBackup(kind='manual'){
 if(!db||backupBusy)throw Error('Datenbank nicht bereit oder Sicherung läuft');backupBusy=true;
 try{fs.mkdirSync(backupsPath,{recursive:true});const dest=path.join(backupsPath,`kanban-${kind}-${stamp()}.db`);await backup(db,dest);if(!fs.statSync(dest).size)throw Error('Leere Sicherung');return dest}
 finally{backupBusy=false}
}
async function dailyBackup(){try{fs.mkdirSync(backupsPath,{recursive:true});const day=new Date().toISOString().slice(0,10);const files=fs.readdirSync(backupsPath).filter(x=>/^kanban-daily-.*\.db$/.test(x)).sort().reverse();if(!files.some(x=>x.startsWith('kanban-daily-'+day))) {const dest=path.join(backupsPath,`kanban-daily-${day}.db`);await backup(db,dest)}const all=fs.readdirSync(backupsPath).filter(x=>/^kanban-daily-.*\.db$/.test(x)).sort().reverse();for(const old of all.slice(30))fs.unlinkSync(path.join(backupsPath,old))}catch(e){dialog.showErrorBox('Backup fehlgeschlagen',e.message)}}
ipcMain.handle('kanban-location',async(_event,op)=>{
 if(op==='get')return {ok:true,path:rootDir,isDefault:path.resolve(rootDir)===path.resolve(defaultRoot)};
 if(op!=='change')return {ok:false,error:'Unbekannte Aktion'};
 if(!db||backupBusy)return {ok:false,error:'Datenbank nicht bereit'};
 const selected=await dialog.showOpenDialog({title:'Neuen Kanban-Datenordner wählen',properties:['openDirectory','createDirectory']});if(selected.canceled)return {ok:false,canceled:true};
 const dest=path.resolve(selected.filePaths[0]);if(dest===rootDir)return {ok:true,path:rootDir,unchanged:true};
 let staged='',targetDb=path.join(dest,'Data','kanban.db');
 try{
 writable(dest);fs.mkdirSync(path.join(dest,'Data'),{recursive:true});writable(path.join(dest,'Data'));fs.mkdirSync(path.join(dest,'Backups'),{recursive:true});writable(path.join(dest,'Backups'));
 if(fs.existsSync(targetDb))throw Error('Im Zielordner existiert bereits Data/kanban.db. Bitte einen anderen Ordner wählen.');
 const existing=fs.readdirSync(path.join(dest,'Backups'));if(existing.length)throw Error('Der Zielordner enthält bereits Backups. Bitte einen leeren Zielordner wählen.');
 await createBackup('before-move');staged=targetDb+'.transfer';await backup(db,staged);
 const check=new DatabaseSync(staged,{readOnly:true});try{if(check.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw Error('Integritätsprüfung fehlgeschlagen');check.prepare('SELECT key FROM settings LIMIT 1').all()}finally{check.close()}
 for(const file of fs.readdirSync(backupsPath)){const source=path.join(backupsPath,file);if(fs.statSync(source).isFile())fs.copyFileSync(source,path.join(dest,'Backups',file),fs.constants.COPYFILE_EXCL)}
 fs.renameSync(staged,targetDb);staged='';
 // Only switch the active connection after all files have been copied and checked.
 const next=new DatabaseSync(targetDb);next.exec('PRAGMA journal_mode=WAL');const old=db,oldRoot=rootDir,oldDb=dbPath,oldBackups=backupsPath;db=next;paths(dest);
 try{configWrite(dest)}catch(e){db=old;paths(oldRoot);next.close();throw e}
 old.close();return {ok:true,path:dest,reload:true}
 }catch(e){if(staged){try{fs.unlinkSync(staged)}catch{}}return {ok:false,error:e.message}}
});
ipcMain.handle('kanban-restart-after-move',async()=>{
 if(!db) return {ok:false,error:'Datenbank nicht bereit'};
 // A fresh BrowserWindow clears stale modal/focus state after switching storage.
 // Create the replacement before closing the old window, avoiding window-all-closed -> app.quit().
 // Defer disposal so the IPC response can reach the initiating renderer.
 const previous=BrowserWindow.getAllWindows();
 createWindow();
 setTimeout(()=>{for(const win of previous){if(!win.isDestroyed())win.destroy()}},300);
 return {ok:true};
});
ipcMain.handle('kanban-open-local',async(_event,link)=>{
 try{
  if(!link||!['file','folder'].includes(link.type)||typeof link.target!=='string')throw Error('Ungültige Verknüpfung');
  let target=link.target.trim();if(target.length>=2&&target.startsWith('\"')&&target.endsWith('\"'))target=target.slice(1,-1).trim();
  if(!target||target.length>4096||/[\x00-\x1f]/.test(target)||!path.win32.isAbsolute(target)||/^\\\\[.?]\\/.test(target))throw Error('Bitte einen absoluten Windows-Datei- oder Ordnerpfad angeben');
  const stat=fs.statSync(target,{throwIfNoEntry:false});
  if(!stat)throw Error('Datei oder Ordner nicht gefunden: '+target);
  if(link.type==='file'&&!stat.isFile()||link.type==='folder'&&!stat.isDirectory())throw Error('Der Pfad hat nicht den ausgewählten Typ');
  const error=await shell.openPath(target);
  if(error)throw Error(error);
  return {ok:true};
 }catch(e){return {ok:false,error:e.message}}
});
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
app.whenReady().then(async()=>{const ok=await init();if(!ok){app.quit();return}createWindow();if(db)dailyBackup()});app.on('window-all-closed',()=>{db?.close();app.quit()});

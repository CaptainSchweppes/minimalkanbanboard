const {contextBridge,ipcRenderer}=require('electron');
function call(op,key,value){const result=ipcRenderer.sendSync('kanban-db',{op,key,value});if(!result.ok)throw Error(result.error||'SQLite-Fehler');return result.value}
contextBridge.exposeInMainWorld('kanbanStore',{getItem:key=>call('get',String(key)),setItem:(key,value)=>call('set',String(key),String(value)),removeItem:key=>call('remove',String(key)),health:()=>ipcRenderer.sendSync('kanban-db',{op:'health'}),backup:()=>ipcRenderer.invoke('kanban-backup','create'),restoreBackup:()=>ipcRenderer.invoke('kanban-backup','restore')});

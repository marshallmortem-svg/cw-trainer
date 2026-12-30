// CW Trainer preload - exposes a tiny, safe API to the page
const { contextBridge, ipcRenderer } = require('electron');
const ver = (process.argv.find(a => a.startsWith('--cwt-version=')) || '').split('=')[1] || '';
contextBridge.exposeInMainWorld('cwt', {
  version: ver,
  installUpdate: () => ipcRenderer.invoke('cwt:pick-update'),
  setTheme: t => ipcRenderer.send('cwt:theme', String(t)),
  onUpdateResult: cb => { const h = (_e, r) => cb(r); ipcRenderer.on('cwt:update-result', h); return () => ipcRenderer.removeListener('cwt:update-result', h); }
});

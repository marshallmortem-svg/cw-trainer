// CW Trainer shell - Vibe coded by KR4PGU
const { app, BrowserWindow, shell, Menu } = require('electron');
const path = require('path');
app.setName('CW Trainer');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
if (process.platform === 'linux') app.commandLine.appendSwitch('class', 'cw-trainer');
const fs = require('fs');
const ROOT = fs.existsSync(path.join(__dirname, 'index.html')) ? __dirname : path.resolve(__dirname, '..', '..', '..');
if (!app.requestSingleInstanceLock()) app.quit();
let win;
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  win = new BrowserWindow({
    width: 1360, height: 880, minWidth: 980, minHeight: 640, title: 'CW Trainer',
    icon: path.join(ROOT, 'icons', process.platform === 'win32' ? 'cw-trainer.ico' : 'cw-trainer-256.png'), backgroundColor: '#07080c', autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, sandbox: true }
  });
  win.loadFile(path.join(ROOT, 'index.html'));
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (/^https?:/.test(url)) { e.preventDefault(); shell.openExternal(url); } });
});
app.on('window-all-closed', () => app.quit());

// CW Trainer shell (core) - Vibe coded by KR4PGU
const { app, BrowserWindow, shell, Menu, nativeTheme, screen, ipcMain, dialog } = require('electron');
const path = require('path');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
if (process.platform === 'linux') app.commandLine.appendSwitch('class', 'cw-trainer');
const fs = require('fs');
const ROOT = global.CWT_ROOT || (fs.existsSync(path.join(__dirname, 'index.html')) ? __dirname : path.resolve(__dirname, '..', '..', '..'));
const VERSION = global.CWT_VERSION || require('./package.json').version;
const BUNDLED = global.CWT_BUNDLED || { dir: __dirname, root: ROOT };
const updFile = argv => (argv || []).find(a => /\.cwtupdate$/i.test(a) && fs.existsSync(a));
let pendingUpdate = updFile(process.argv);
const PRIMARY = process.argv.includes('--uninstall') || app.requestSingleInstanceLock();
if (!PRIMARY) app.exit(0); // another copy is open: it receives our arguments (e.g. an update file) and we stop here
let win;
app.on('second-instance', (_e, argv) => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } const f = updFile(argv); if (f) applyUpdate(f); });
app.whenReady().then(async () => {
  if (!PRIMARY) return;
  if (process.platform === 'win32' && !(await winSetup())) return;
  Menu.setApplicationMenu(null);
  const stFile = path.join(app.getPath('userData'), 'window-state.json');
  let st = {}; try { st = JSON.parse(fs.readFileSync(stFile, 'utf8')); } catch (e) {}
  const onScreen = st.x != null && screen.getAllDisplays().some(d => { const a = d.workArea; return st.x >= a.x - 50 && st.y >= a.y - 50 && st.x < a.x + a.width - 100 && st.y < a.y + a.height - 100; });
  win = new BrowserWindow({
    width: st.width || 1360, height: st.height || 880, ...(onScreen ? { x: st.x, y: st.y } : {}), minWidth: 980, minHeight: 640, title: 'CW Trainer',
    icon: path.join(BUNDLED.root, 'icons', process.platform === 'win32' ? 'cw-trainer.ico' : 'cw-trainer-256.png'), backgroundColor: nativeTheme.shouldUseDarkColors ? '#0b0c10' : '#f5f5f7', autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, sandbox: true, preload: path.join(BUNDLED.dir, 'preload.js'), additionalArguments: ['--cwt-version=' + VERSION] }
  });
  if (st.maximized) win.maximize();
  const saveState = () => { try { const b = win.getNormalBounds(); fs.writeFileSync(stFile, JSON.stringify({ ...b, maximized: win.isMaximized() })); } catch (e) {} };
  let stT; const later = () => { clearTimeout(stT); stT = setTimeout(saveState, 400); };
  win.on('resize', later); win.on('move', later); win.on('close', saveState);
  win.loadFile(path.join(ROOT, 'index.html'));
  registerFileType();
  if (pendingUpdate) win.webContents.once('did-finish-load', () => { const f = pendingUpdate; pendingUpdate = null; applyUpdate(f); });
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (/^https?:/.test(url)) { e.preventDefault(); shell.openExternal(url); } });
});
app.on('window-all-closed', () => app.quit());

// ---- Windows self-install (no scripts) ----
const { spawn, execFileSync } = require('child_process');
const os = require('os');
function winInstallDir() { return path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'), 'Programs', 'CW Trainer'); }
function winPaths() {
  const appData = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
  return { desktop: path.join(app.getPath('desktop'), 'CW Trainer.lnk'),
           start: path.join(appData, 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'CW Trainer.lnk') };
}
const REG = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\CWTrainer';
function regAdd(name, type, value) { try { execFileSync('reg.exe', ['add', REG, '/v', name, '/t', type, '/d', String(value), '/f'], { windowsHide: true }); } catch (e) {} }
function makeShortcuts(exe) {
  const p = winPaths(); const o = { target: exe, cwd: path.dirname(exe), icon: exe, iconIndex: 0, description: 'CW Trainer - Morse code trainer. Vibe coded by KR4PGU' };
  try { shell.writeShortcutLink(p.desktop, 'replace', o); } catch (e) {}
  try { fs.mkdirSync(path.dirname(p.start), { recursive: true }); shell.writeShortcutLink(p.start, 'replace', o); } catch (e) {}
  regAdd('DisplayName', 'REG_SZ', 'CW Trainer'); regAdd('DisplayVersion', 'REG_SZ', VERSION); regAdd('Publisher', 'REG_SZ', 'KR4PGU');
  regAdd('Comments', 'REG_SZ', 'Morse code trainer. Vibe coded by KR4PGU'); regAdd('DisplayIcon', 'REG_SZ', exe + ',0');
  regAdd('InstallLocation', 'REG_SZ', path.dirname(exe)); regAdd('UninstallString', 'REG_SZ', '"' + exe + '" --uninstall');
  regAdd('NoModify', 'REG_DWORD', 1); regAdd('NoRepair', 'REG_DWORD', 1);
}
// returns true if the app should continue starting normally
async function winSetup() {
  const exe = process.execPath, here = path.dirname(exe), dest = winInstallDir();
  if (process.argv.includes('--uninstall')) {
    const r = await dialog.showMessageBox({ type: 'question', title: 'CW Trainer', buttons: ['Uninstall', 'Cancel'], defaultId: 1, cancelId: 1,
      message: 'Uninstall CW Trainer?', detail: 'Removes the program and its shortcuts. Your progress stays in %APPDATA%\\CW Trainer unless you delete it.' });
    if (r.response !== 0) { app.quit(); return false; }
    const p = winPaths(); for (const f of [p.desktop, p.start]) { try { fs.unlinkSync(f); } catch (e) {} }
    for (const k of [REG, 'HKCU\\Software\\Classes\\.cwtupdate', 'HKCU\\Software\\Classes\\CWTrainer.Update']) { try { execFileSync('reg.exe', ['delete', k, '/f'], { windowsHide: true }); } catch (e) {} }
    try { require('original-fs').rmSync(global.CWT_UPDATES || path.join(app.getPath('userData'), 'updates'), { recursive: true, force: true }); } catch (e) {}
    // remove the program folder a moment after we exit
    spawn('cmd.exe', ['/d', '/c', 'ping 127.0.0.1 -n 3 >nul & rmdir /s /q "' + here + '"'], { detached: true, stdio: 'ignore', windowsHide: true, cwd: os.tmpdir() }).unref();
    app.quit(); return false;
  }
  if (path.resolve(here).toLowerCase() === path.resolve(dest).toLowerCase()) {
    if (!fs.existsSync(winPaths().start)) makeShortcuts(exe); // repair missing shortcuts
    return true;
  }
  const r = await dialog.showMessageBox({ type: 'question', title: 'CW Trainer', buttons: ['Install', 'Just run it', 'Cancel'], defaultId: 0, cancelId: 2,
    message: 'Install CW Trainer?', detail: 'Copies CW Trainer to your user Programs folder and adds Desktop and Start menu shortcuts. No admin rights needed.\n\nVibe coded by KR4PGU' });
  if (r.response === 2) { app.quit(); return false; }
  if (r.response === 1) return true;
  try {
    // original-fs: Electron's fs treats .asar files as folders, which breaks copying the program folder ('Invalid package')
    const ofs = require('original-fs');
    await ofs.promises.rm(dest, { recursive: true, force: true });
    await ofs.promises.cp(here, dest, { recursive: true });
    const newExe = path.join(dest, path.basename(exe));
    makeShortcuts(newExe);
    await dialog.showMessageBox({ type: 'info', title: 'CW Trainer', buttons: ['Open CW Trainer'], message: 'CW Trainer is installed.',
      detail: 'Use the CW Trainer icon on your Desktop or in the Start menu from now on. You can delete the downloaded zip and folder.\n\nTo uninstall: Settings > Apps > Installed apps > CW Trainer.' });
    app.releaseSingleInstanceLock();
    spawn(newExe, [], { detached: true, stdio: 'ignore', cwd: dest }).unref();
    app.quit(); return false;
  } catch (e) {
    await dialog.showMessageBox({ type: 'error', title: 'CW Trainer', message: 'Install failed', detail: String(e && e.message || e) + '\n\nYou can still run CW Trainer from this folder.' });
    return true;
  }
}

// ---- Updates: signed .cwtupdate files ----
// Format: JSON { payload: "<JSON string>", sig: "<base64 Ed25519 signature of payload>" }
// payload: { format:"cwt-update-1", app:"CW Trainer", version:"x.y.z", notes:"...", files:{ "index.html": "<base64>", ... } }
const crypto = require('crypto');
const UPDATE_PUBLIC_KEY = `-----BEGIN PUBLIC KEY-----
MCowBQYDK2VwAyEAU8IjQPdvdfKh1pix6UDHHlT16/MgVaQZL0vNo6kgWec=
-----END PUBLIC KEY-----`;
const ALLOWED = /^(index\.html|core\.js|icons\/[a-z0-9-]+\.(png|ico|svg))$/;
const vcmp = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; } return 0; };
function readUpdate(file) {
  const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (typeof raw.payload !== 'string' || typeof raw.sig !== 'string') throw new Error('This is not a CW Trainer update file.');
  if (!crypto.verify(null, Buffer.from(raw.payload, 'utf8'), UPDATE_PUBLIC_KEY, Buffer.from(raw.sig, 'base64'))) throw new Error('The update file failed its safety check (signature does not match). It may be damaged or not from KR4PGU. Nothing was changed.');
  const p = JSON.parse(raw.payload);
  if (p.format !== 'cwt-update-1' || p.app !== 'CW Trainer' || !/^\d+\.\d+\.\d+$/.test(p.version) || !p.files || !p.files['index.html']) throw new Error('This update file is not in a format this version understands.');
  for (const n of Object.keys(p.files)) if (!ALLOWED.test(n)) throw new Error('The update contains an unexpected file: ' + n);
  return p;
}
let updating = false;
async function applyUpdate(file) {
  if (updating) return; updating = true;
  const tell = msg => { try { win && win.webContents.send('cwt:update-result', { msg }); } catch (e) {} };
  try {
    let p; try { p = readUpdate(file); } catch (e) { await dialog.showMessageBox(win, { type: 'error', title: 'CW Trainer', message: 'Update not installed', detail: String(e.message || e) }); return; }
    if (vcmp(p.version, VERSION) <= 0) { await dialog.showMessageBox(win, { type: 'info', title: 'CW Trainer', message: "You're already up to date.", detail: `This file is version ${p.version}. You have ${VERSION}.` }); return; }
    const auto = process.argv.includes('--yes');
    const r = auto ? { response: 0 } : await dialog.showMessageBox(win, { type: 'question', title: 'CW Trainer', buttons: ['Update now', 'Not now'], defaultId: 0, cancelId: 1,
      message: `Update CW Trainer to ${p.version}?`, detail: `You have ${VERSION}.` + (p.notes ? `\n\nWhat's new:\n${p.notes}` : '') + '\n\nYour progress and settings are kept. CW Trainer will restart.' });
    if (r.response !== 0) return;
    const base = global.CWT_UPDATES || path.join(app.getPath('userData'), 'updates');
    const dir = path.join(base, p.version), tmp = dir + '.tmp';
    fs.rmSync(tmp, { recursive: true, force: true });
    for (const [n, b64] of Object.entries(p.files)) { const f = path.join(tmp, n); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, Buffer.from(b64, 'base64')); }
    fs.rmSync(dir, { recursive: true, force: true }); fs.renameSync(tmp, dir);
    fs.writeFileSync(path.join(base, 'current.json'), JSON.stringify({ version: p.version, installed: new Date().toISOString() }));
    for (const d of fs.readdirSync(base)) if (/^\d+\.\d+\.\d+$/.test(d) && d !== p.version) { try { fs.rmSync(path.join(base, d), { recursive: true, force: true }); } catch (e) {} } // keep only the newest
    if (process.platform === 'win32') regAdd('DisplayVersion', 'REG_SZ', p.version);
    app.relaunch({ args: process.argv.slice(1).filter(a => !/\.cwtupdate$/i.test(a) && a !== '--yes') }); app.exit(0);
  } catch (e) { tell('Update failed: ' + (e.message || e)); }
  finally { updating = false; }
}
ipcMain.handle('cwt:pick-update', async () => {
  const r = await dialog.showOpenDialog(win, { title: 'Choose a CW Trainer update file', filters: [{ name: 'CW Trainer update', extensions: ['cwtupdate'] }], properties: ['openFile'] });
  if (!r.canceled && r.filePaths[0]) applyUpdate(r.filePaths[0]);
});
// Make double-clicking a .cwtupdate file open CW Trainer (per user, no admin).
function registerFileType() {
  try {
    const mark = path.join(app.getPath('userData'), 'filetype.json'), want = JSON.stringify({ exe: process.execPath, v: 1 });
    if (fs.existsSync(mark) && fs.readFileSync(mark, 'utf8') === want) return;
    if (process.platform === 'win32') {
      if (path.resolve(path.dirname(process.execPath)).toLowerCase() !== path.resolve(winInstallDir()).toLowerCase()) return; // only for the installed copy
      const reg = (k, v, d, t = 'REG_SZ') => { try { execFileSync('reg.exe', ['add', 'HKCU\\Software\\Classes\\' + k, ...(v ? ['/v', v] : ['/ve']), '/t', t, '/d', d, '/f'], { windowsHide: true }); } catch (e) {} };
      reg('.cwtupdate', null, 'CWTrainer.Update');
      reg('CWTrainer.Update', null, 'CW Trainer update');
      reg('CWTrainer.Update\\DefaultIcon', null, process.execPath + ',0');
      reg('CWTrainer.Update\\shell\\open\\command', null, `"${process.execPath}" "%1"`);
    } else if (process.platform === 'linux') {
      const home = os.homedir(), share = path.join(home, '.local', 'share');
      fs.mkdirSync(path.join(share, 'mime', 'packages'), { recursive: true });
      fs.writeFileSync(path.join(share, 'mime', 'packages', 'cw-trainer.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<mime-info xmlns="http://www.freedesktop.org/standards/shared-mime-info">
  <mime-type type="application/x-cwtupdate"><comment>CW Trainer update</comment><icon name="cw-trainer"/><glob pattern="*.cwtupdate"/></mime-type>
</mime-info>
`);
      const de = path.join(share, 'applications', 'cw-trainer.desktop');
      if (fs.existsSync(de)) { let t = fs.readFileSync(de, 'utf8');
        t = t.replace(/^Exec=(.*?)( %[fFuU])?$/m, (m, a) => `Exec=${a} %f`); if (!/^MimeType=/m.test(t)) t = t.replace(/^Categories=.*$/m, m => m + '\nMimeType=application/x-cwtupdate;'); fs.writeFileSync(de, t); }
      for (const [c, a] of [['update-mime-database', [path.join(share, 'mime')]], ['update-desktop-database', [path.join(share, 'applications')]], ['xdg-mime', ['default', 'cw-trainer.desktop', 'application/x-cwtupdate']]]) { try { execFileSync(c, a, { stdio: 'ignore' }); } catch (e) {} }
    } else return;
    fs.writeFileSync(mark, want);
  } catch (e) {}
}

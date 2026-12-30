// CW Trainer shell (core) - Vibe coded by KR4PGU
const { app, BrowserWindow, shell, Menu, nativeTheme, screen, ipcMain, dialog } = require('electron');
const path = require('path');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
if (process.platform === 'linux') {
  app.commandLine.appendSwitch('class', 'cw-trainer');
  app.commandLine.appendSwitch('enable-speech-dispatcher'); // otherwise speechSynthesis has no voices on Linux and 'Speak answers' is silent
}
const fs = require('fs');
const ROOT = global.CWT_ROOT || (fs.existsSync(path.join(__dirname, 'index.html')) ? __dirname : path.resolve(__dirname, '..', '..', '..'));
const VERSION = global.CWT_VERSION || require('./package.json').version;
const BUNDLED = global.CWT_BUNDLED || { dir: __dirname, root: ROOT };
const { fileURLToPath } = require('url');
// update files may arrive as plain paths, relative paths (resolved against the caller's folder) or file:// URLs (%U)
const updFile = (argv, cwd) => { for (let a of argv || []) { if (!/\.cwtupdate$/i.test(a)) continue; try { if (/^file:/i.test(a)) a = fileURLToPath(a); a = path.resolve(cwd || process.cwd(), a); if (fs.existsSync(a)) return a; } catch (e) {} } return null; };
let pendingUpdate = updFile(process.argv);
// uninstall also takes the lock: removing files while the app is open leaves a half-deleted folder
const UNINSTALL = process.argv.includes('--uninstall');
const PRIMARY = app.requestSingleInstanceLock();
if (!PRIMARY && UNINSTALL) { app.whenReady().then(() => { dialog.showErrorBox('CW Trainer', 'Close CW Trainer first, then run Uninstall again.'); app.exit(0); }); }
else if (!PRIMARY) app.exit(0); // another copy is open: it receives our arguments (e.g. an update file) and we stop here
let win;
app.on('second-instance', (_e, argv, workingDirectory) => { if (win && !win.isDestroyed()) { if (win.isMinimized()) win.restore(); win.focus(); } const f = updFile(argv, workingDirectory); if (f) applyUpdate(f); });
app.whenReady().then(async () => {
  if (!PRIMARY) return;
  if (process.platform === 'win32' && (app.isPackaged || UNINSTALL) && !(await winSetup())) return; // `electron .` during development never offers to install itself
  Menu.setApplicationMenu(null);
  const stFile = path.join(app.getPath('userData'), 'window-state.json');
  let st = {}; try { st = JSON.parse(fs.readFileSync(stFile, 'utf8')); } catch (e) {}
  // the in-app Light/Dark/Auto choice also drives title bars, menus and dialogs
  if (['system', 'light', 'dark'].includes(st.theme)) nativeTheme.themeSource = st.theme;
  const onScreen = Number.isFinite(st.x) && Number.isFinite(st.y) && screen.getAllDisplays().some(d => { const a = d.workArea; return st.x >= a.x - 50 && st.y >= a.y - 50 && st.x < a.x + a.width - 100 && st.y < a.y + a.height - 100; });
  const wa = screen.getPrimaryDisplay().workAreaSize, clampW = v => Math.min(Math.max(Number(v) || 1360, 980), Math.max(980, wa.width)), clampH = v => Math.min(Math.max(Number(v) || 880, 640), Math.max(640, wa.height));
  const winIcon = ['cw-trainer.ico', 'cw-trainer-256.png'].map(f => [path.join(ROOT, 'icons', f), path.join(BUNDLED.root, 'icons', f)]).filter((_, i) => i === (process.platform === 'win32' ? 0 : 1))[0].find(f => fs.existsSync(f));
  win = new BrowserWindow({
    width: clampW(st.width), height: clampH(st.height), ...(onScreen ? { x: st.x, y: st.y } : {}), minWidth: 980, minHeight: 640, title: 'CW Trainer',
    icon: winIcon, backgroundColor: nativeTheme.shouldUseDarkColors ? '#0c0d11' : '#f2f2f7', // same as the page's --bg, so no flash
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, sandbox: true, preload: path.join(BUNDLED.dir, 'preload.js'), additionalArguments: ['--cwt-version=' + VERSION] }
  });
  if (st.maximized) win.maximize();
  let stT;
  const saveState = () => { clearTimeout(stT); if (!win || win.isDestroyed()) return; try { const b = win.getNormalBounds(); fs.writeFileSync(stFile, JSON.stringify({ ...b, maximized: win.isMaximized(), theme: nativeTheme.themeSource })); } catch (e) {} };
  const later = () => { clearTimeout(stT); stT = setTimeout(saveState, 400); };
  win.on('resize', later); win.on('move', later); win.on('close', saveState); win.on('closed', () => { clearTimeout(stT); win = null; });
  // if an installed update fails to load, fall back to the bundled copy once instead of showing a blank window
  win.loadFile(path.join(ROOT, 'index.html')).catch(() => {
    if (!win || win.isDestroyed() || ROOT === BUNDLED.root) return;
    try { const base = global.CWT_UPDATES; fs.renameSync(path.join(base, 'current.json'), path.join(base, 'current.broken.json')); } catch (e) {}
    relaunch([...keepArgs(), '--bundled']); // keep the app path and flags; --bundled so a pointer we couldn't rename can't loop
  });
  registerFileType();
  if (pendingUpdate) win.webContents.once('did-finish-load', () => { const f = pendingUpdate; pendingUpdate = null; applyUpdate(f); });
  let crashes = [];
  win.webContents.on('render-process-gone', (_e, d) => {
    if (d.reason === 'clean-exit' || !win || win.isDestroyed()) return;
    const t = Date.now(); crashes = crashes.filter(x => t - x < 60000).concat(t);
    if (crashes.length > 3) { dialog.showErrorBox('CW Trainer', 'CW Trainer stopped working several times in a row. Please restart it.'); app.quit(); return; } // no endless reload loop
    win.reload();
  });
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  // the app is one page: never navigate away (dropping a file on the window used to replace the app with that file)
  win.webContents.on('will-navigate', (e, url) => { e.preventDefault(); if (/^https?:/.test(url)) shell.openExternal(url); });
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
  // 'replace' fails when the shortcut doesn't exist yet (Electron docs), so a fresh install got no shortcuts
  const link = f => { try { fs.mkdirSync(path.dirname(f), { recursive: true }); return shell.writeShortcutLink(f, fs.existsSync(f) ? 'replace' : 'create', o); } catch (e) { return false; } };
  const okD = link(p.desktop), okS = link(p.start);
  regAdd('DisplayName', 'REG_SZ', 'CW Trainer'); regAdd('DisplayVersion', 'REG_SZ', VERSION); regAdd('Publisher', 'REG_SZ', 'KR4PGU');
  regAdd('Comments', 'REG_SZ', 'Morse code trainer. Vibe coded by KR4PGU'); regAdd('DisplayIcon', 'REG_SZ', exe + ',0');
  regAdd('InstallLocation', 'REG_SZ', path.dirname(exe)); regAdd('UninstallString', 'REG_SZ', '"' + exe + '" --uninstall');
  regAdd('NoModify', 'REG_DWORD', 1); regAdd('NoRepair', 'REG_DWORD', 1);
  return okD && okS;
}
// returns true if the app should continue starting normally
async function winSetup() {
  const exe = process.execPath, here = path.dirname(exe), dest = winInstallDir();
  const isInstalled = path.resolve(here).toLowerCase() === path.resolve(dest).toLowerCase();
  if (process.argv.includes('--uninstall')) {
    const r = await dialog.showMessageBox({ type: 'question', title: 'CW Trainer', buttons: ['Uninstall', 'Cancel'], defaultId: 1, cancelId: 1,
      message: 'Uninstall CW Trainer?', detail: 'Removes the program and its shortcuts. Your progress stays in %APPDATA%\\CW Trainer unless you delete it.' });
    if (r.response !== 0) { app.quit(); return false; }
    const p = winPaths(); for (const f of [p.desktop, p.start]) { try { fs.unlinkSync(f); } catch (e) {} }
    for (const k of [REG, 'HKCU\\Software\\Classes\\.cwtupdate', 'HKCU\\Software\\Classes\\CWTrainer.Update']) { try { execFileSync('reg.exe', ['delete', k, '/f'], { windowsHide: true }); } catch (e) {} }
    try { require('original-fs').rmSync(global.CWT_UPDATES || path.join(app.getPath('userData'), 'updates'), { recursive: true, force: true }); } catch (e) {}
    // remove the program folder after we exit, but ONLY the managed install folder (a portable copy in Downloads must never
    // delete its parent). windowsVerbatimArguments keeps cmd's quoting intact (Node would escape the quotes and rmdir got a broken path).
    if (isInstalled) spawn(process.env.ComSpec || 'cmd.exe', ['/d', '/s', '/c', `"for /l %i in (1,1,10) do (ping 127.0.0.1 -n 2 >nul & rmdir /s /q "${dest}" 2>nul & if not exist "${dest}" exit /b 0)"`], { windowsVerbatimArguments: true, detached: true, stdio: 'ignore', windowsHide: true, cwd: os.tmpdir() }).unref();
    try { fs.unlinkSync(path.join(app.getPath('userData'), 'filetype.json')); } catch (e) {}
    app.quit(); return false;
  }
  if (isInstalled) {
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
    // copy to a staging folder first, then swap, so a failed copy never leaves you with no installation
    const stage = dest + '.new', old = dest + '.old';
    await ofs.promises.rm(stage, { recursive: true, force: true });
    await ofs.promises.cp(here, stage, { recursive: true });
    if (!ofs.existsSync(path.join(stage, path.basename(exe)))) throw new Error('The copied program is incomplete.');
    await ofs.promises.rm(old, { recursive: true, force: true });
    if (ofs.existsSync(dest)) await ofs.promises.rename(dest, old);
    try { await ofs.promises.rename(stage, dest); } catch (e) { if (ofs.existsSync(old)) await ofs.promises.rename(old, dest); throw e; }
    ofs.promises.rm(old, { recursive: true, force: true }).catch(() => {});
    const newExe = path.join(dest, path.basename(exe));
    const linked = makeShortcuts(newExe);
    if (!linked) await dialog.showMessageBox({ type: 'warning', title: 'CW Trainer', message: "Installed, but a shortcut couldn't be created.", detail: 'You can start CW Trainer from:\n' + newExe });
    await dialog.showMessageBox({ type: 'info', title: 'CW Trainer', buttons: ['Open CW Trainer'], message: 'CW Trainer is installed.',
      detail: 'Use the CW Trainer icon on your Desktop or in the Start menu from now on. You can delete the downloaded zip and folder.\n\nTo uninstall: Settings > Apps > Installed apps > CW Trainer.' });
    app.releaseSingleInstanceLock();
    const child = spawn(newExe, pendingUpdate ? [pendingUpdate] : [], { detached: true, stdio: 'ignore', cwd: dest }); child.on('error', () => {}); child.unref();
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
// Restart cleanly: app.quit() lets the page save progress first. AppImage runs from a temporary mount,
// so it must be restarted through $APPIMAGE rather than app.relaunch().
const keepArgs = () => process.argv.slice(1).filter(a => !/\.cwtupdate$/i.test(a) && a !== '--yes' && a !== '--bundled');
const syncBg = () => { if (win && !win.isDestroyed()) win.setBackgroundColor(nativeTheme.shouldUseDarkColors ? '#0c0d11' : '#f2f2f7'); };
nativeTheme.on('updated', syncBg); // resizing never flashes the old theme's colour
ipcMain.on('cwt:theme', (_e, t) => { if (['system', 'light', 'dark'].includes(t)) { nativeTheme.themeSource = t; syncBg(); } });
const parentWin = () => (win && !win.isDestroyed() ? win : undefined);
function relaunch(args) {
  if (process.platform === 'linux' && process.env.APPIMAGE) {
    app.releaseSingleInstanceLock();
    const c = spawn(process.env.APPIMAGE, args, { detached: true, stdio: 'ignore' }); c.on('error', () => {}); c.unref();
  } else app.relaunch({ args });
  app.quit();
}
let updating = false;
async function applyUpdate(file) {
  if (updating) return; updating = true;
  const tell = msg => { try { win && win.webContents.send('cwt:update-result', { msg }); } catch (e) {} };
  try {
    let p; try { p = readUpdate(file); } catch (e) { await dialog.showMessageBox(parentWin(), { type: 'error', title: 'CW Trainer', message: 'Update not installed', detail: String(e.message || e) }); return; }
    if (vcmp(p.version, VERSION) <= 0) { await dialog.showMessageBox(parentWin(), { type: 'info', title: 'CW Trainer', message: "You're already up to date.", detail: `This file is version ${p.version}. You have ${VERSION}.` }); return; }
    const auto = process.argv.includes('--yes');
    const r = auto ? { response: 0 } : await dialog.showMessageBox(parentWin(), { type: 'question', title: 'CW Trainer', buttons: ['Update now', 'Not now'], defaultId: 0, cancelId: 1,
      message: `Update CW Trainer to ${p.version}?`, detail: `You have ${VERSION}.` + (p.notes ? `\n\nWhat's new:\n${p.notes}` : '') + '\n\nYour progress and settings are kept. CW Trainer will restart.' });
    if (r.response !== 0) return;
    const base = global.CWT_UPDATES || path.join(app.getPath('userData'), 'updates');
    const dir = path.join(base, p.version), tmp = dir + '.tmp';
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.mkdirSync(tmp, { recursive: true }); fs.copyFileSync(file, path.join(tmp, 'update.cwtupdate')); // kept so every launch can re-verify the signature
    for (const [n, b64] of Object.entries(p.files)) { const f = path.join(tmp, n); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, Buffer.from(b64, 'base64')); }
    fs.rmSync(dir, { recursive: true, force: true }); fs.renameSync(tmp, dir);
    const ptr = path.join(base, 'current.json'), tmpPtr = ptr + '.tmp';
    fs.writeFileSync(tmpPtr, JSON.stringify({ version: p.version, installed: new Date().toISOString() })); fs.renameSync(tmpPtr, ptr);
    const keep = new Set([p.version, VERSION]); // keep the new copy and the one running now (fallback)
    for (const d of fs.readdirSync(base)) if (/^\d+\.\d+\.\d+$/.test(d) && !keep.has(d)) { try { fs.rmSync(path.join(base, d), { recursive: true, force: true }); } catch (e) {} }
    if (process.platform === 'win32') regAdd('DisplayVersion', 'REG_SZ', p.version);
    try { if (win && !win.isDestroyed()) await win.webContents.session.flushStorageData(); } catch (e) {}
    relaunch(keepArgs());
  } catch (e) { tell('Update failed: ' + (e.message || e)); }
  finally { updating = false; }
}
ipcMain.handle('cwt:pick-update', async () => {
  const r = await dialog.showOpenDialog(parentWin(), { title: 'Choose a CW Trainer update file', filters: [{ name: 'CW Trainer update', extensions: ['cwtupdate'] }], properties: ['openFile'] });
  if (!r.canceled && r.filePaths[0]) applyUpdate(r.filePaths[0]);
});
// Make double-clicking a .cwtupdate file open CW Trainer (per user, no admin).
function registerFileType() {
  try {
    const mark = path.join(app.getPath('userData'), 'filetype.json'), want = JSON.stringify({ exe: process.env.APPIMAGE || process.execPath, v: 3 });
    if (process.defaultApp) return; // `electron .` during development: don't register a dev copy
    if (fs.existsSync(mark) && fs.readFileSync(mark, 'utf8') === want) return;
    if (process.platform === 'win32') {
      if (path.resolve(path.dirname(process.execPath)).toLowerCase() !== path.resolve(winInstallDir()).toLowerCase()) return; // only for the installed copy
      const reg = (k, v, d, t = 'REG_SZ') => execFileSync('reg.exe', ['add', 'HKCU\\Software\\Classes\\' + k, ...(v ? ['/v', v] : ['/ve']), '/t', t, '/d', d, '/f'], { windowsHide: true }); // a failure skips the "done" mark so it retries
      reg('.cwtupdate', null, 'CWTrainer.Update');
      reg('CWTrainer.Update', null, 'CW Trainer update');
      reg('CWTrainer.Update\\DefaultIcon', null, process.execPath + ',0');
      reg('CWTrainer.Update\\shell\\open\\command', null, `"${process.execPath}" "%1"`);
    } else if (process.platform === 'linux') {
      const home = os.homedir(), share = process.env.XDG_DATA_HOME || path.join(home, '.local', 'share');
      // packaged installs (Flatpak/Snap/AUR) declare the file type in their own metadata
      if (process.env.FLATPAK_ID || process.env.SNAP) return;
      fs.mkdirSync(path.join(share, 'mime', 'packages'), { recursive: true });
      fs.writeFileSync(path.join(share, 'mime', 'packages', 'cw-trainer.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<mime-info xmlns="http://www.freedesktop.org/standards/shared-mime-info">
  <mime-type type="application/x-cwtupdate"><comment>CW Trainer update</comment><icon name="cw-trainer"/><glob pattern="*.cwtupdate"/></mime-type>
</mime-info>
`);
      const ids = ['cw-trainer.desktop', 'com.jaxham.CWTrainer.desktop'];
      const de = ids.map(i => path.join(share, 'applications', i)).find(f => fs.existsSync(f));
      const deskId = de ? path.basename(de) : (fs.existsSync('/usr/share/applications/com.jaxham.CWTrainer.desktop') ? 'com.jaxham.CWTrainer.desktop' : 'cw-trainer.desktop');
      if (!de && !fs.existsSync(path.join('/usr/share/applications', deskId))) return; // no launcher yet (e.g. a bare AppImage): try again next start
      if (de) { let t = fs.readFileSync(de, 'utf8');
        t = t.replace(/^Exec=(.*?)( %[fFuU])?$/m, (m, a) => `Exec=${a} %f`); if (!/^MimeType=/m.test(t)) t = t.replace(/^Categories=.*$/m, m => m + '\nMimeType=application/x-cwtupdate;'); fs.writeFileSync(de, t); }
      for (const [c, a] of [['update-mime-database', [path.join(share, 'mime')]], ['update-desktop-database', [path.join(share, 'applications')]], ['xdg-mime', ['default', deskId, 'application/x-cwtupdate']]]) { try { execFileSync(c, a, { stdio: 'ignore', timeout: 4000 }); } catch (e) { if (c === 'update-mime-database') return; } }
    } else return;
    fs.writeFileSync(mark, want);
  } catch (e) {}
}

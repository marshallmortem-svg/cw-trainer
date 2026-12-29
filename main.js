// CW Trainer loader - Vibe coded by KR4PGU
// Picks the newest installed copy of the app: the one bundled with the program,
// or a newer one installed from a signed .cwtupdate file. Falls back safely.
const { app } = require('electron');
const path = require('path'), fs = require('fs');
app.setName('CW Trainer');
const cmp = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; } return 0; };
const BUNDLED_VER = require('./package.json').version;
const BUNDLED_ROOT = fs.existsSync(path.join(__dirname, 'index.html')) ? __dirname : path.resolve(__dirname, '..', '..', '..');
const UPD = path.join(app.getPath('userData'), 'updates');
let root = BUNDLED_ROOT, core = path.join(__dirname, 'core.js'), ver = BUNDLED_VER;
// The update folder lives in user-writable storage, so its signature is re-checked on every launch:
// if any file differs from what KR4PGU signed, the bundled copy is used instead.
const UPDATE_PUBLIC_KEY = `-----BEGIN PUBLIC KEY-----
MCowBQYDK2VwAyEAU8IjQPdvdfKh1pix6UDHHlT16/MgVaQZL0vNo6kgWec=
-----END PUBLIC KEY-----`;
function verifiedUpdate(dir, version) {
  try {
    const raw = JSON.parse(fs.readFileSync(path.join(dir, 'update.cwtupdate'), 'utf8'));
    if (!require('crypto').verify(null, Buffer.from(raw.payload, 'utf8'), UPDATE_PUBLIC_KEY, Buffer.from(raw.sig, 'base64'))) return false;
    const p = JSON.parse(raw.payload); if (p.version !== version) return false;
    for (const [n, b64] of Object.entries(p.files)) if (!fs.readFileSync(path.join(dir, n)).equals(Buffer.from(b64, 'base64'))) return false;
    return true;
  } catch (e) { return false; }
}
try {
  const cur = JSON.parse(fs.readFileSync(path.join(UPD, 'current.json'), 'utf8'));
  if (!/^\d+\.\d+\.\d+$/.test(String(cur.version))) throw new Error('bad version');
  const dir = path.join(UPD, cur.version);
  if (cmp(cur.version, BUNDLED_VER) > 0 && fs.existsSync(path.join(dir, 'index.html')) && !process.argv.includes('--bundled') && verifiedUpdate(dir, cur.version)) {
    root = dir; ver = cur.version; if (fs.existsSync(path.join(dir, 'core.js'))) core = path.join(dir, 'core.js');
  }
} catch (e) {}
Object.assign(global, { CWT_ROOT: root, CWT_VERSION: ver, CWT_BUNDLED: { root: BUNDLED_ROOT, version: BUNDLED_VER, dir: __dirname }, CWT_UPDATES: UPD });
try { require(core); }
catch (e) { // a broken update must never stop the app: go back to the bundled copy
  try { fs.renameSync(path.join(UPD, 'current.json'), path.join(UPD, 'current.broken.json')); } catch (_) {}
  Object.assign(global, { CWT_ROOT: BUNDLED_ROOT, CWT_VERSION: BUNDLED_VER });
  if (core !== path.join(__dirname, 'core.js')) require('./core.js'); else throw e;
}

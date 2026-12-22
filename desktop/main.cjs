// The desktop window for Door to Door. Steam runs this program.
const { app, BrowserWindow, protocol, net, ipcMain, Menu } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const DIST = path.join(__dirname, '..', 'dist');
protocol.registerSchemesAsPrivileged([{ scheme: 'game', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
if (!app.requestSingleInstanceLock()) app.quit();

let win = null;
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.whenReady().then(() => {
  protocol.handle('game', request => {
    const file = path.normalize(path.join(DIST, decodeURIComponent(new URL(request.url).pathname)));
    if (file !== DIST && !file.startsWith(DIST + path.sep)) return new Response('Not found', { status: 404 });
    return net.fetch(pathToFileURL(file).toString());
  });
  Menu.setApplicationMenu(null);
  win = new BrowserWindow({
    width: 1600, height: 900, minWidth: 960, minHeight: 540, title: 'Door to Door', backgroundColor: '#0f1033', show: false, autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  win.once('ready-to-show', () => { if (!process.argv.includes('--windowed')) win.maximize(); win.show(); });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', e => e.preventDefault());
  win.webContents.on('before-input-event', (_, i) => { if (i.type === 'keyDown' && i.key === 'F11') win.setFullScreen(!win.isFullScreen()); });
  if (process.argv.includes('--smoke')) win.webContents.once('did-finish-load', () => setTimeout(async () => { const t = await win.webContents.executeJavaScript('document.querySelector("h1")?.textContent + " / " + [...document.images].every(i => i.naturalWidth > 0)'); console.log('SMOKE', t); app.quit(); }, 2500));
  win.loadURL('game://last-mile/index.html');
});
ipcMain.on('quit', () => app.quit());
app.on('window-all-closed', () => app.quit());

// Steam achievements: install steamworks.js, set your App ID here, and the ids in src/core/meta.ts match one to one.
ipcMain.on('achieve', (_, id) => { try { const client = require('steamworks.js').init(+process.env.STEAM_APP_ID || undefined); client.achievement.activate(String(id)); } catch { /* The game also runs outside Steam. */ } });

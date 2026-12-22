const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('path');
const { KeyFlowDatabase } = require('./database.cjs');

let mainWindow = null;
let database = null;

function getTitleBarColors(theme) {
  if (theme === 'light') {
    return { color: '#F8FAFC', symbolColor: '#0F172A', height: 38 };
  }
  return { color: '#0B0D12', symbolColor: '#E2E8F0', height: 38 };
}

async function createWindow() {
  const settings = database.getSettings();
  const isLight = settings.theme === 'light';

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 940,
    minHeight: 640,
    backgroundColor: isLight ? '#F8FAFC' : '#0B0D12',
    titleBarStyle: process.platform === 'win32' ? 'hidden' : 'default',
    titleBarOverlay: process.platform === 'win32' ? getTitleBarColors(settings.theme) : false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
    show: false,
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    await mainWindow.loadURL(devUrl);
  } else {
    await mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function registerIpcHandlers() {
  ipcMain.handle('db:info', () => ({
    engine: 'SQLite (sql.js WASM)',
    path: database.getDbPath(),
  }));

  ipcMain.handle('db:showInFolder', () => {
    shell.showItemInFolder(database.getDbPath());
    return { ok: true };
  });

  ipcMain.handle('sessions:list', (_event, filter) => database.listSessions(filter));
  ipcMain.handle('sessions:save', (_event, session) => database.saveSession(session));
  ipcMain.handle('sessions:delete', (_event, id) => database.deleteSession(id));
  ipcMain.handle('sessions:clear', () => database.clearSessions());

  ipcMain.handle('pages:list', () => database.listCustomPages());
  ipcMain.handle('pages:save', (_event, page) => database.saveCustomPage(page));
  ipcMain.handle('pages:delete', (_event, dbId) => database.deleteCustomPage(dbId));

  ipcMain.handle('settings:get', () => database.getSettings());
  ipcMain.handle('settings:save', (_event, partial) => {
    const next = database.saveSettings(partial);
    if (mainWindow && process.platform === 'win32' && partial && partial.theme) {
      mainWindow.setTitleBarOverlay(getTitleBarColors(next.theme));
      mainWindow.setBackgroundColor(next.theme === 'light' ? '#F8FAFC' : '#0B0D12');
    }
    return next;
  });

  ipcMain.handle('window:setTitleBarTheme', (_event, theme) => {
    if (mainWindow && process.platform === 'win32') {
      mainWindow.setTitleBarOverlay(getTitleBarColors(theme));
      mainWindow.setBackgroundColor(theme === 'light' ? '#F8FAFC' : '#0B0D12');
    }
    return { ok: true };
  });
}

app.whenReady().then(async () => {
  const dbPath = path.join(app.getPath('userData'), 'keyflow.db');
  database = new KeyFlowDatabase(dbPath);
  await database.init();

  registerIpcHandlers();
  await createWindow();

  app.on('activate', async () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      await createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

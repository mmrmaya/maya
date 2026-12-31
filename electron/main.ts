import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'path';
import fs from 'fs';

let mainWindow: BrowserWindow | null = null;

function getDbFilePath(): string {
  return path.join(app.getPath('userData'), 'mayanin_odasi.sqlite');
}

function getMediaDirPath(): string {
  const dir = path.join(app.getPath('userData'), 'media');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

function createWindow(): void {
  const iconPath = path.join(__dirname, '..', 'dist', 'icon.png');
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1100,
    minHeight: 700,
    frame: false,
    title: "Mim'in Odası",
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    backgroundColor: '#FFF6F9',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: true,
    },
  });

  mainWindow.setMenuBarVisibility(false);

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    mainWindow.loadURL(devUrl);
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// SQLite ikili dosyasını diskten oku
ipcMain.handle('db:load', () => {
  const dbPath = getDbFilePath();
  if (!fs.existsSync(dbPath)) {
    return null;
  }
  const buf = fs.readFileSync(dbPath);
  return Array.from(buf);
});

// SQLite ikili dosyasını diske atomik olarak yaz
ipcMain.handle('db:save', (_event, data: number[]) => {
  const dbPath = getDbFilePath();
  const tmpPath = `${dbPath}.tmp`;
  fs.writeFileSync(tmpPath, Buffer.from(data));
  fs.renameSync(tmpPath, dbPath);
  return true;
});

// Medya dosyasını uygulama veri klasörüne kaydet (Hayal Panosu için)
ipcMain.handle('media:save', (_event, fileName: string, base64Data: string) => {
  const safeName = path.basename(fileName);
  const fullPath = path.join(getMediaDirPath(), safeName);
  fs.writeFileSync(fullPath, Buffer.from(base64Data, 'base64'));
  return safeName;
});

ipcMain.handle('media:load', (_event, fileName: string) => {
  const safeName = path.basename(fileName);
  const fullPath = path.join(getMediaDirPath(), safeName);
  if (!fs.existsSync(fullPath)) return null;
  return fs.readFileSync(fullPath).toString('base64');
});

// Özel sol pencere kontrolleri (kapat, küçült, büyüt/eski boyut)
ipcMain.handle('window:close', () => {
  mainWindow?.close();
});

ipcMain.handle('window:minimize', () => {
  mainWindow?.minimize();
});

ipcMain.handle('window:toggleMaximize', () => {
  if (!mainWindow) return false;
  if (mainWindow.isMaximized()) {
    mainWindow.unmaximize();
    return false;
  }
  mainWindow.maximize();
  return true;
});

// Mini Mod (Her zaman üstte küçük köşe penceresi)
ipcMain.handle('window:setMiniMode', (_event, enabled: boolean) => {
  if (!mainWindow) return false;
  if (enabled) {
    mainWindow.setMinimumSize(280, 320);
    mainWindow.setSize(310, 380);
    mainWindow.setAlwaysOnTop(true, 'floating');
  } else {
    mainWindow.setAlwaysOnTop(false);
    mainWindow.setMinimumSize(1100, 700);
    mainWindow.setSize(1280, 800);
  }
  return enabled;
});

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

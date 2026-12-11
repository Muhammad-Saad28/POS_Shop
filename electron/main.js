const { app, BrowserWindow } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const http = require('http');

let mainWindow = null;
let nextServerProcess = null;

const PORT = process.env.PORT || 3000;
const APP_URL = `http://localhost:${PORT}`;

function waitForServer(url, retries = 40) {
  return new Promise((resolve, reject) => {
    const attempt = (n) => {
      http
        .get(url, () => resolve())
        .on('error', () => {
          if (n <= 0) return reject(new Error('Next.js server did not start in time'));
          setTimeout(() => attempt(n - 1), 300);
        });
    };
    attempt(retries);
  });
}

function startNextServer() {
  const isPackaged = app.isPackaged;
  const appDir = isPackaged ? app.getAppPath() : path.join(__dirname, '..');
  const nextBin = path.join(appDir, 'node_modules', 'next', 'dist', 'bin', 'next');

  nextServerProcess = spawn(process.execPath, [nextBin, 'start', '-p', String(PORT)], {
    cwd: appDir,
    env: { ...process.env, ELECTRON_RUN_AS_NODE: '1', NODE_ENV: 'production' },
    stdio: 'ignore',
  });
}

async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 840,
    minWidth: 960,
    minHeight: 640,
    title: 'ShopPOS',
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  if (app.isPackaged) {
    startNextServer();
    await waitForServer(APP_URL);
  }

  await mainWindow.loadURL(APP_URL);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (nextServerProcess) {
    nextServerProcess.kill();
    nextServerProcess = null;
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

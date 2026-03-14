const { app, BrowserWindow, ipcMain, dialog, shell } = require("electron");
const path = require("path");
const { fork } = require("child_process");
const Store = require("electron-store");

const store = new Store({
  name: "browser-automation-config",
  defaults: {
    license: {
      activated: false,
      key: null,
      expiresAt: null,
      tier: null,
    },
    windowBounds: { width: 1440, height: 900 },
  },
});

let mainWindow = null;
let serverProcess = null;
let serverPort = 3001;

function createWindow() {
  const { width, height } = store.get("windowBounds");

  mainWindow = new BrowserWindow({
    width,
    height,
    minWidth: 1024,
    minHeight: 700,
    title: "Browser Automation Tool",
    icon: path.join(__dirname, "..", "build", "icon.png"),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, "preload.js"),
    },
    frame: true,
    backgroundColor: "#0a0e1a",
    show: false,
  });

  mainWindow.once("ready-to-show", () => {
    mainWindow.show();
  });

  mainWindow.on("resize", () => {
    const [w, h] = mainWindow.getSize();
    store.set("windowBounds", { width: w, height: h });
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });

  // Load the frontend: dev URL (Vite dev server) or backend server (serves built SPA + API)
  const loadUrl = process.env.FRONTEND_DEV_URL || `http://localhost:${serverPort}`;
  mainWindow.loadURL(loadUrl);
  if (process.env.NODE_ENV === "development" || process.env.FRONTEND_DEV_URL) {
    mainWindow.webContents.openDevTools();
  }
}

function getFrontendPath() {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, "frontend");
  }
  return path.join(__dirname, "..", "..", "artifacts", "browser-automation", "dist", "public");
}

function startBackendServer() {
  return new Promise((resolve, reject) => {
    const serverPath = path.join(__dirname, "..", "server", "index.js");
    const frontendPath = getFrontendPath();
    const playwrightPath = app.isPackaged
      ? path.join(process.resourcesPath, "ms-playwright")
      : undefined;
    serverProcess = fork(serverPath, [], {
      env: {
        ...process.env,
        PORT: serverPort,
        FRONTEND_PATH: frontendPath,
        ...(playwrightPath && { PLAYWRIGHT_BROWSERS_PATH: playwrightPath }),
        NODE_ENV: "production",
        ELECTRON_DATA_PATH: app.getPath("userData"),
      },
      stdio: "inherit",
    });

    serverProcess.on("message", (msg) => {
      if (msg && (msg.ready === true || msg === "ready")) {
        if (typeof msg.port === "number") serverPort = msg.port;
        resolve();
      }
    });

    serverProcess.on("error", reject);

    // Fallback: assume default port if no message within 5s
    setTimeout(() => resolve(), 5000);
  });
}

app.whenReady().then(async () => {
  try {
    await startBackendServer();
  } catch (err) {
    console.error("Failed to start backend server:", err);
  }
  createWindow();
});

app.on("window-all-closed", () => {
  if (serverProcess) {
    serverProcess.kill();
  }
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// IPC handlers
ipcMain.handle("get-license", () => {
  return store.get("license");
});

ipcMain.handle("set-license", (_event, licenseData) => {
  store.set("license", licenseData);
  return true;
});

ipcMain.handle("save-logs-dialog", async (_event, content) => {
  const { filePath } = await dialog.showSaveDialog(mainWindow, {
    title: "Save Automation Logs",
    defaultPath: `automation-logs-${Date.now()}.txt`,
    filters: [{ name: "Text Files", extensions: ["txt"] }, { name: "All Files", extensions: ["*"] }],
  });
  if (filePath) {
    const fs = require("fs");
    fs.writeFileSync(filePath, content, "utf-8");
    return { success: true, filePath };
  }
  return { success: false, filePath: null };
});

ipcMain.handle("open-file", (_event, filePath) => {
  shell.openPath(filePath);
});

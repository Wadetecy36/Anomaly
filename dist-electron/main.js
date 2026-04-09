import { app, ipcMain, dialog, shell, BrowserWindow } from "electron";
import path from "path";
import fs from "fs";
import Database from "better-sqlite3";
import os from "os";
import chokidar from "chokidar";
import QRCode from "qrcode";
let db = null;
function initDatabase() {
  const userData = app.getPath("userData");
  const dbPath = path.join(userData, "anomaly.db");
  db = new Database(dbPath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.exec(`
    CREATE TABLE IF NOT EXISTS media_items (
      id             TEXT PRIMARY KEY,
      title          TEXT NOT NULL,
      file_path      TEXT NOT NULL UNIQUE,
      type           TEXT NOT NULL DEFAULT 'video',
      duration       REAL DEFAULT 0,
      thumbnail      TEXT,
      added_at       TEXT NOT NULL,
      last_played    TEXT,
      last_position  REAL DEFAULT 0,
      play_count     INTEGER DEFAULT 0,
      size           INTEGER DEFAULT 0,
      subtitle_tracks TEXT DEFAULT '[]',
      audio_tracks    TEXT DEFAULT '[]',
      chapters        TEXT DEFAULT '[]',
      metadata        TEXT DEFAULT '{}'
    );

    CREATE TABLE IF NOT EXISTS playlists (
      id         TEXT PRIMARY KEY,
      name       TEXT NOT NULL,
      created_at TEXT NOT NULL,
      thumbnail  TEXT
    );

    CREATE TABLE IF NOT EXISTS playlist_items (
      playlist_id TEXT NOT NULL REFERENCES playlists(id),
      media_id    TEXT NOT NULL REFERENCES media_items(id),
      position    INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (playlist_id, media_id)
    );

    CREATE TABLE IF NOT EXISTS playback_history (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      media_id   TEXT NOT NULL,
      played_at  TEXT NOT NULL,
      position   REAL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS settings (
      key   TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_media_type       ON media_items(type);
    CREATE INDEX IF NOT EXISTS idx_media_last_played ON media_items(last_played);
    CREATE INDEX IF NOT EXISTS idx_history_media    ON playback_history(media_id);
  `);
  const defaults = {
    ftp_port: 2121,
    ftp_enabled: true,
    ftp_password: "",
    ftp_upload_dir: "",
    theme: "dark",
    volume: 80,
    speed: 1,
    subtitle_font_size: 22,
    subtitle_color: "#ffffff",
    subtitle_offset: 0,
    hardware_accel: true,
    eq_preset: "flat",
    eq_bands: JSON.stringify([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
    keybinds: JSON.stringify({})
  };
  const insert = db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)");
  const insertMany = db.transaction(() => {
    for (const [k, v] of Object.entries(defaults)) {
      insert.run(k, JSON.stringify(v));
    }
  });
  insertMany();
}
function getDb() {
  if (!db) throw new Error("Database not initialised");
  return db;
}
let ftpServer = null;
let watcher = null;
let serverStatus = { running: false, port: 2121, ip: "", qrData: "", uploadDir: "" };
const MEDIA_EXTENSIONS = /* @__PURE__ */ new Set([
  "mp4",
  "mkv",
  "avi",
  "mov",
  "webm",
  "mp3",
  "flac",
  "aac",
  "ogg",
  "wav",
  "opus",
  "m4v",
  "m4a",
  "ts",
  "wmv",
  "3gp",
  "m2ts"
]);
function getLocalIP() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name] ?? []) {
      if (iface.family === "IPv4" && !iface.internal) {
        return iface.address;
      }
    }
  }
  return "127.0.0.1";
}
function isMediaFile(filename) {
  var _a;
  const ext = ((_a = filename.split(".").pop()) == null ? void 0 : _a.toLowerCase()) ?? "";
  return MEDIA_EXTENSIONS.has(ext);
}
async function generateQR(text) {
  try {
    return await QRCode.toDataURL(text, {
      width: 200,
      margin: 2,
      color: { dark: "#ffffff", light: "#0d0d14" }
    });
  } catch {
    return "";
  }
}
async function startFTPServer(port, mainWindow2) {
  const uploadDir = path.join(app.getPath("userData"), "FTP Uploads");
  if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
  const ip = getLocalIP();
  const ftpUrl = `ftp://${ip}:${port}`;
  const qrData = await generateQR(ftpUrl);
  serverStatus = { running: false, port, ip, qrData, uploadDir };
  try {
    const { createServer } = await import("ftpd").catch(() => ({ createServer: null }));
    if (!createServer) {
      console.warn("[FTP] ftpd not available, using mock mode");
      serverStatus.running = false;
      startWatcher(uploadDir, mainWindow2);
      return;
    }
    ftpServer = createServer({
      host: "0.0.0.0",
      port,
      pasv_range: "60000-61000",
      anon_root: uploadDir
    });
    ftpServer.on("error", (err) => {
      console.error("[FTP] Server error:", err.message);
      serverStatus.running = false;
    });
    ftpServer.listen(port, () => {
      console.log(`[FTP] Server running on ftp://${ip}:${port}`);
      serverStatus.running = true;
      mainWindow2 == null ? void 0 : mainWindow2.webContents.send("ftp:status", serverStatus);
    });
  } catch (err) {
    console.warn("[FTP] Failed to start server:", err.message);
  }
  serverStatus = { running: true, port, ip, qrData, uploadDir };
  startWatcher(uploadDir, mainWindow2);
}
function startWatcher(uploadDir, mainWindow2) {
  if (watcher) watcher.close();
  watcher = chokidar.watch(uploadDir, {
    ignored: /(^|[/\\])\../,
    persistent: true,
    ignoreInitial: true,
    awaitWriteFinish: { stabilityThreshold: 2e3, pollInterval: 500 }
  });
  watcher.on("add", (filePath) => {
    const filename = path.basename(filePath);
    if (isMediaFile(filename)) {
      console.log("[FTP] New media file received:", filename);
      mainWindow2 == null ? void 0 : mainWindow2.webContents.send("ftp:newFile", filePath);
    }
  });
}
function stopFTPServer() {
  if (ftpServer) {
    try {
      ftpServer.close();
    } catch {
    }
    ftpServer = null;
  }
  if (watcher) {
    watcher.close();
    watcher = null;
  }
  serverStatus.running = false;
}
function getFTPStatus() {
  return serverStatus;
}
const isDev = process.env.NODE_ENV === "development" || !app.isPackaged;
let mainWindow = null;
app.commandLine.appendSwitch("enable-gpu-rasterization");
app.commandLine.appendSwitch("enable-zero-copy");
app.commandLine.appendSwitch("ignore-gpu-blacklist");
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    frame: false,
    titleBarStyle: process.platform === "darwin" ? "hiddenInset" : "hidden",
    trafficLightPosition: { x: 16, y: 16 },
    backgroundColor: "#0d0d14",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: false,
      // allow local file access for media
      allowRunningInsecureContent: false
    },
    icon: path.join(__dirname, "../public/icon.png"),
    show: false
  });
  if (isDev) {
    mainWindow.loadURL("http://localhost:5173");
    mainWindow.webContents.openDevTools({ mode: "detach" });
  } else {
    mainWindow.loadFile(path.join(__dirname, "../dist/index.html"));
  }
  mainWindow.once("ready-to-show", () => {
    mainWindow == null ? void 0 : mainWindow.show();
  });
  mainWindow.on("closed", () => {
    mainWindow = null;
  });
  ipcMain.handle("window:minimize", () => mainWindow == null ? void 0 : mainWindow.minimize());
  ipcMain.handle("window:maximize", () => (mainWindow == null ? void 0 : mainWindow.isMaximized()) ? mainWindow == null ? void 0 : mainWindow.unmaximize() : mainWindow == null ? void 0 : mainWindow.maximize());
  ipcMain.handle("window:close", () => mainWindow == null ? void 0 : mainWindow.close());
  ipcMain.handle("window:isMaximized", () => mainWindow == null ? void 0 : mainWindow.isMaximized());
  ipcMain.handle("window:setAlwaysOnTop", (_e, flag) => mainWindow == null ? void 0 : mainWindow.setAlwaysOnTop(flag));
  mainWindow.on("maximize", () => mainWindow == null ? void 0 : mainWindow.webContents.send("window:maximized", true));
  mainWindow.on("unmaximize", () => mainWindow == null ? void 0 : mainWindow.webContents.send("window:maximized", false));
}
ipcMain.handle("dialog:openFile", async () => {
  const { filePaths, canceled } = await dialog.showOpenDialog({
    properties: ["openFile", "multiSelections"],
    filters: [
      { name: "Media Files", extensions: ["mp4", "mkv", "avi", "mov", "webm", "mp3", "flac", "aac", "ogg", "wav", "opus", "m4v", "m4a", "ts", "wmv", "3gp"] },
      { name: "All Files", extensions: ["*"] }
    ]
  });
  return canceled ? [] : filePaths;
});
ipcMain.handle("dialog:openFolder", async () => {
  const { filePaths, canceled } = await dialog.showOpenDialog({ properties: ["openDirectory"] });
  return canceled ? null : filePaths[0];
});
ipcMain.handle("fs:readDir", async (_e, dirPath) => {
  try {
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    return entries.map((e) => ({
      name: e.name,
      path: path.join(dirPath, e.name),
      isDirectory: e.isDirectory()
    }));
  } catch {
    return [];
  }
});
ipcMain.handle("fs:fileExists", (_e, filePath) => {
  return fs.existsSync(filePath);
});
ipcMain.handle("fs:getAppDataPath", () => app.getPath("userData"));
ipcMain.handle("shell:openExternal", (_e, url) => shell.openExternal(url));
ipcMain.handle("shell:showItemInFolder", (_e, filePath) => shell.showItemInFolder(filePath));
ipcMain.handle("db:getLibrary", (_e, filters) => {
  const db2 = getDb();
  let query = "SELECT * FROM media_items WHERE 1=1";
  const params = [];
  if ((filters == null ? void 0 : filters.type) && filters.type !== "all") {
    query += " AND type = ?";
    params.push(filters.type);
  }
  if (filters == null ? void 0 : filters.search) {
    query += " AND (title LIKE ? OR file_path LIKE ?)";
    params.push(`%${filters.search}%`, `%${filters.search}%`);
  }
  const sortMap = {
    date: "added_at DESC",
    name: "title ASC",
    duration: "duration DESC",
    "last-played": "last_played DESC"
  };
  query += ` ORDER BY ${sortMap[(filters == null ? void 0 : filters.sort) ?? "date"] ?? "added_at DESC"}`;
  return db2.prepare(query).all(...params);
});
ipcMain.handle("db:addMediaItem", (_e, item) => {
  const db2 = getDb();
  const stmt = db2.prepare(`
    INSERT OR REPLACE INTO media_items (id, title, file_path, type, duration, thumbnail, added_at, last_played, play_count, size, subtitle_tracks, audio_tracks, chapters, metadata)
    VALUES (@id, @title, @file_path, @type, @duration, @thumbnail, @added_at, @last_played, @play_count, @size, @subtitle_tracks, @audio_tracks, @chapters, @metadata)
  `);
  return stmt.run(item);
});
ipcMain.handle("db:updatePlayback", (_e, filePath, position) => {
  const db2 = getDb();
  db2.prepare("UPDATE media_items SET last_position = ?, last_played = ?, play_count = play_count + 1 WHERE file_path = ?").run(position, (/* @__PURE__ */ new Date()).toISOString(), filePath);
});
ipcMain.handle("db:getHistory", (_e, limit = 20) => {
  return getDb().prepare("SELECT * FROM media_items WHERE last_played IS NOT NULL ORDER BY last_played DESC LIMIT ?").all(limit);
});
ipcMain.handle("db:getPlaylists", () => {
  const db2 = getDb();
  const playlists = db2.prepare("SELECT * FROM playlists ORDER BY created_at DESC").all();
  return playlists.map((pl) => ({
    ...pl,
    items: db2.prepare("SELECT mi.* FROM playlist_items pi JOIN media_items mi ON pi.media_id = mi.id WHERE pi.playlist_id = ? ORDER BY pi.position").all(pl.id)
  }));
});
ipcMain.handle("db:createPlaylist", (_e, name) => {
  const db2 = getDb();
  const id = `pl_${Date.now()}`;
  db2.prepare("INSERT INTO playlists (id, name, created_at) VALUES (?, ?, ?)").run(id, name, (/* @__PURE__ */ new Date()).toISOString());
  return id;
});
ipcMain.handle("db:addToPlaylist", (_e, playlistId, mediaId) => {
  const db2 = getDb();
  const pos = db2.prepare("SELECT COUNT(*) as c FROM playlist_items WHERE playlist_id = ?").get(playlistId).c;
  db2.prepare("INSERT OR IGNORE INTO playlist_items (playlist_id, media_id, position) VALUES (?, ?, ?)").run(playlistId, mediaId, pos);
});
ipcMain.handle("db:deletePlaylist", (_e, id) => {
  const db2 = getDb();
  db2.prepare("DELETE FROM playlist_items WHERE playlist_id = ?").run(id);
  db2.prepare("DELETE FROM playlists WHERE id = ?").run(id);
});
ipcMain.handle("db:getSetting", (_e, key) => {
  const row = getDb().prepare("SELECT value FROM settings WHERE key = ?").get(key);
  return row ? JSON.parse(row.value) : null;
});
ipcMain.handle("db:setSetting", (_e, key, value) => {
  getDb().prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)").run(key, JSON.stringify(value));
});
ipcMain.handle("db:removeMediaItem", (_e, id) => {
  getDb().prepare("DELETE FROM media_items WHERE id = ?").run(id);
});
ipcMain.handle("ftp:getStatus", () => getFTPStatus());
ipcMain.handle("ftp:restart", async (_e, port) => {
  stopFTPServer();
  await startFTPServer(port, mainWindow);
  return getFTPStatus();
});
ipcMain.handle("ftp:stop", () => {
  stopFTPServer();
  return getFTPStatus();
});
app.whenReady().then(async () => {
  const userData = app.getPath("userData");
  const ftpDir = path.join(userData, "FTP Uploads");
  const thumbDir = path.join(userData, "thumbnails");
  for (const d of [ftpDir, thumbDir]) {
    if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true });
  }
  initDatabase();
  createWindow();
  const db2 = getDb();
  const portRow = db2.prepare("SELECT value FROM settings WHERE key='ftp_port'").get();
  const port = portRow ? JSON.parse(portRow.value) : 2121;
  await startFTPServer(port, mainWindow);
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});
app.on("window-all-closed", () => {
  stopFTPServer();
  if (process.platform !== "darwin") app.quit();
});

import { app, BrowserWindow, ipcMain, dialog, shell, Tray, Menu, nativeImage } from 'electron'
import path from 'path'
import fs from 'fs'
import { initDatabase, getDb } from './db'
import { startFTPServer, stopFTPServer, getFTPStatus } from './ftpServer'

const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged

let mainWindow: BrowserWindow | null = null
let tray: Tray | null = null

// Hardware acceleration
app.commandLine.appendSwitch('enable-gpu-rasterization')
app.commandLine.appendSwitch('enable-zero-copy')
app.commandLine.appendSwitch('ignore-gpu-blacklist')

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    frame: false,
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'hidden',
    trafficLightPosition: { x: 16, y: 16 },
    backgroundColor: '#0d0d14',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: false, // allow local file access for media
      allowRunningInsecureContent: false,
    },
    icon: path.join(__dirname, '../public/icon.png'),
    show: false,
  })

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173')
    mainWindow.webContents.openDevTools({ mode: 'detach' })
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'))
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show()
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })

  // Custom titlebar events
  ipcMain.handle('window:minimize',    () => mainWindow?.minimize())
  ipcMain.handle('window:maximize',    () => mainWindow?.isMaximized() ? mainWindow?.unmaximize() : mainWindow?.maximize())
  ipcMain.handle('window:close',       () => mainWindow?.close())
  ipcMain.handle('window:isMaximized', () => mainWindow?.isMaximized())
  ipcMain.handle('window:setAlwaysOnTop', (_e, flag: boolean) => mainWindow?.setAlwaysOnTop(flag))

  mainWindow.on('maximize', () => mainWindow?.webContents.send('window:maximized', true))
  mainWindow.on('unmaximize', () => mainWindow?.webContents.send('window:maximized', false))
}

// ─── File Dialog ─────────────────────────────────────────────────────────────
ipcMain.handle('dialog:openFile', async () => {
  const { filePaths, canceled } = await dialog.showOpenDialog({
    properties: ['openFile', 'multiSelections'],
    filters: [
      { name: 'Media Files', extensions: ['mp4','mkv','avi','mov','webm','mp3','flac','aac','ogg','wav','opus','m4v','m4a','ts','wmv','3gp'] },
      { name: 'All Files', extensions: ['*'] },
    ],
  })
  return canceled ? [] : filePaths
})

ipcMain.handle('dialog:openFolder', async () => {
  const { filePaths, canceled } = await dialog.showOpenDialog({ properties: ['openDirectory'] })
  return canceled ? null : filePaths[0]
})

// ─── File System ──────────────────────────────────────────────────────────────
ipcMain.handle('fs:readDir', async (_e, dirPath: string) => {
  try {
    const entries = fs.readdirSync(dirPath, { withFileTypes: true })
    return entries.map(e => ({
      name: e.name,
      path: path.join(dirPath, e.name),
      isDirectory: e.isDirectory(),
    }))
  } catch {
    return []
  }
})

ipcMain.handle('fs:fileExists', (_e, filePath: string) => {
  return fs.existsSync(filePath)
})

ipcMain.handle('fs:getAppDataPath', () => app.getPath('userData'))

ipcMain.handle('shell:openExternal', (_e, url: string) => shell.openExternal(url))
ipcMain.handle('shell:showItemInFolder', (_e, filePath: string) => shell.showItemInFolder(filePath))

// ─── Database IPC ─────────────────────────────────────────────────────────────
ipcMain.handle('db:getLibrary', (_e, filters?: { type?: string; search?: string; sort?: string }) => {
  const db = getDb()
  let query = 'SELECT * FROM media_items WHERE 1=1'
  const params: string[] = []
  if (filters?.type && filters.type !== 'all') {
    query += ' AND type = ?'
    params.push(filters.type)
  }
  if (filters?.search) {
    query += ' AND (title LIKE ? OR file_path LIKE ?)'
    params.push(`%${filters.search}%`, `%${filters.search}%`)
  }
  const sortMap: Record<string, string> = {
    date: 'added_at DESC',
    name: 'title ASC',
    duration: 'duration DESC',
    'last-played': 'last_played DESC',
  }
  query += ` ORDER BY ${sortMap[filters?.sort ?? 'date'] ?? 'added_at DESC'}`
  return db.prepare(query).all(...params)
})

ipcMain.handle('db:addMediaItem', (_e, item: Record<string, unknown>) => {
  const db = getDb()
  const stmt = db.prepare(`
    INSERT OR REPLACE INTO media_items (id, title, file_path, type, duration, thumbnail, added_at, last_played, play_count, size, subtitle_tracks, audio_tracks, chapters, metadata)
    VALUES (@id, @title, @file_path, @type, @duration, @thumbnail, @added_at, @last_played, @play_count, @size, @subtitle_tracks, @audio_tracks, @chapters, @metadata)
  `)
  return stmt.run(item)
})

ipcMain.handle('db:updatePlayback', (_e, filePath: string, position: number) => {
  const db = getDb()
  db.prepare('UPDATE media_items SET last_position = ?, last_played = ?, play_count = play_count + 1 WHERE file_path = ?')
    .run(position, new Date().toISOString(), filePath)
})

ipcMain.handle('db:getHistory', (_e, limit = 20) => {
  return getDb().prepare('SELECT * FROM media_items WHERE last_played IS NOT NULL ORDER BY last_played DESC LIMIT ?').all(limit)
})

ipcMain.handle('db:getPlaylists', () => {
  const db = getDb()
  const playlists = db.prepare('SELECT * FROM playlists ORDER BY created_at DESC').all() as Array<Record<string, unknown>>
  return playlists.map((pl) => ({
    ...pl,
    items: db.prepare('SELECT mi.* FROM playlist_items pi JOIN media_items mi ON pi.media_id = mi.id WHERE pi.playlist_id = ? ORDER BY pi.position').all(pl.id),
  }))
})

ipcMain.handle('db:createPlaylist', (_e, name: string) => {
  const db = getDb()
  const id = `pl_${Date.now()}`
  db.prepare('INSERT INTO playlists (id, name, created_at) VALUES (?, ?, ?)').run(id, name, new Date().toISOString())
  return id
})

ipcMain.handle('db:addToPlaylist', (_e, playlistId: string, mediaId: string) => {
  const db = getDb()
  const pos = (db.prepare('SELECT COUNT(*) as c FROM playlist_items WHERE playlist_id = ?').get(playlistId) as { c: number }).c
  db.prepare('INSERT OR IGNORE INTO playlist_items (playlist_id, media_id, position) VALUES (?, ?, ?)').run(playlistId, mediaId, pos)
})

ipcMain.handle('db:deletePlaylist', (_e, id: string) => {
  const db = getDb()
  db.prepare('DELETE FROM playlist_items WHERE playlist_id = ?').run(id)
  db.prepare('DELETE FROM playlists WHERE id = ?').run(id)
})

ipcMain.handle('db:getSetting', (_e, key: string) => {
  const row = getDb().prepare('SELECT value FROM settings WHERE key = ?').get(key) as { value: string } | undefined
  return row ? JSON.parse(row.value) : null
})

ipcMain.handle('db:setSetting', (_e, key: string, value: unknown) => {
  getDb().prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(key, JSON.stringify(value))
})

ipcMain.handle('db:removeMediaItem', (_e, id: string) => {
  getDb().prepare('DELETE FROM media_items WHERE id = ?').run(id)
})

// ─── FTP IPC ──────────────────────────────────────────────────────────────────
ipcMain.handle('ftp:getStatus', () => getFTPStatus())

ipcMain.handle('ftp:restart', async (_e, port: number) => {
  stopFTPServer()
  await startFTPServer(port, mainWindow)
  return getFTPStatus()
})

ipcMain.handle('ftp:stop', () => {
  stopFTPServer()
  return getFTPStatus()
})

// ─── App Lifecycle ────────────────────────────────────────────────────────────
app.whenReady().then(async () => {
  // Ensure app data directories exist
  const userData = app.getPath('userData')
  const ftpDir = path.join(userData, 'FTP Uploads')
  const thumbDir = path.join(userData, 'thumbnails')
  for (const d of [ftpDir, thumbDir]) {
    if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true })
  }

  initDatabase()
  createWindow()

  // Start FTP server
  const db = getDb()
  const portRow = db.prepare("SELECT value FROM settings WHERE key='ftp_port'").get() as { value: string } | undefined
  const port = portRow ? JSON.parse(portRow.value) : 2121
  await startFTPServer(port, mainWindow)

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  stopFTPServer()
  if (process.platform !== 'darwin') app.quit()
})

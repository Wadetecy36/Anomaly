import { app } from 'electron'
import path from 'path'
import fs from 'fs'
import os from 'os'
import net from 'net'
import chokidar from 'chokidar'
import QRCode from 'qrcode'
import type { BrowserWindow } from 'electron'

// ─── Type declarations for ftpd ────────────────────────────────────────────
let ftpServer: any = null
let watcher: chokidar.FSWatcher | null = null
let serverStatus = { running: false, port: 2121, ip: '', qrData: '', uploadDir: '' }

const MEDIA_EXTENSIONS = new Set([
  'mp4','mkv','avi','mov','webm','mp3','flac','aac','ogg','wav','opus','m4v','m4a','ts','wmv','3gp','m2ts'
])

function getLocalIP(): string {
  const interfaces = os.networkInterfaces()
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name] ?? []) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address
      }
    }
  }
  return '127.0.0.1'
}

function isMediaFile(filename: string): boolean {
  const ext = filename.split('.').pop()?.toLowerCase() ?? ''
  return MEDIA_EXTENSIONS.has(ext)
}

async function generateQR(text: string): Promise<string> {
  try {
    return await QRCode.toDataURL(text, {
      width: 200,
      margin: 2,
      color: { dark: '#ffffff', light: '#0d0d14' },
    })
  } catch {
    return ''
  }
}

export async function startFTPServer(port: number, mainWindow: BrowserWindow | null): Promise<void> {
  const uploadDir = path.join(app.getPath('userData'), 'FTP Uploads')
  if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true })

  const ip = getLocalIP()
  const ftpUrl = `ftp://${ip}:${port}`
  const qrData = await generateQR(ftpUrl)

  serverStatus = { running: false, port, ip, qrData, uploadDir }

  try {
    // Dynamically require ftpd to handle potential module issues
    const { createServer } = await import('ftpd' as any).catch(() => ({ createServer: null }))

    if (!createServer) {
      // Fallback: use a simpler TCP-based approach or just report error
      console.warn('[FTP] ftpd not available, using mock mode')
      serverStatus.running = false
      startWatcher(uploadDir, mainWindow)
      return
    }

    ftpServer = createServer({
      host: '0.0.0.0',
      port,
      pasv_range: '60000-61000',
      anon_root: uploadDir,
    })

    ftpServer.on('error', (err: Error) => {
      console.error('[FTP] Server error:', err.message)
      serverStatus.running = false
    })

    ftpServer.listen(port, () => {
      console.log(`[FTP] Server running on ftp://${ip}:${port}`)
      serverStatus.running = true
      mainWindow?.webContents.send('ftp:status', serverStatus)
    })
  } catch (err) {
    console.warn('[FTP] Failed to start server:', (err as Error).message)
    // Still watch the directory
  }

  serverStatus = { running: true, port, ip, qrData, uploadDir }
  startWatcher(uploadDir, mainWindow)
}

function startWatcher(uploadDir: string, mainWindow: BrowserWindow | null): void {
  if (watcher) watcher.close()

  watcher = chokidar.watch(uploadDir, {
    ignored: /(^|[/\\])\../,
    persistent: true,
    ignoreInitial: true,
    awaitWriteFinish: { stabilityThreshold: 2000, pollInterval: 500 },
  })

  watcher.on('add', (filePath) => {
    const filename = path.basename(filePath)
    if (isMediaFile(filename)) {
      console.log('[FTP] New media file received:', filename)
      mainWindow?.webContents.send('ftp:newFile', filePath)
    }
  })
}

export function stopFTPServer(): void {
  if (ftpServer) {
    try { ftpServer.close() } catch { /* ignore */ }
    ftpServer = null
  }
  if (watcher) {
    watcher.close()
    watcher = null
  }
  serverStatus.running = false
}

export function getFTPStatus() {
  return serverStatus
}

import { useEffect, useState, useCallback } from 'react'
import type { FTPStatus } from '../types/global'
import { useToastStore } from '../store'
import { usePlayerStore } from '../store'
import { useLibrary } from './useLibrary'

const DEFAULT_STATUS: FTPStatus = {
  running: false,
  port: 2121,
  ip: '',
  qrData: '',
  uploadDir: '',
}

export function useFTP() {
  const [status, setStatus] = useState<FTPStatus>(DEFAULT_STATUS)
  const { addToast } = useToastStore()
  const store = usePlayerStore()
  const { addFilesToLibrary } = useLibrary()

  const refresh = useCallback(async () => {
    try {
      const s = await window.electron.ftp.getStatus()
      setStatus(s)
    } catch { /* ignore */ }
  }, [])

  const restart = useCallback(async (port: number) => {
    const s = await window.electron.ftp.restart(port)
    setStatus(s)
    addToast({ message: `FTP server restarted on port ${port}`, type: 'success' })
  }, [])

  const stop = useCallback(async () => {
    const s = await window.electron.ftp.stop()
    setStatus(s)
    addToast({ message: 'FTP server stopped', type: 'info' })
  }, [])

  useEffect(() => {
    refresh()
    const cleanup = window.electron.ftp.onNewFile(async (filePath: string) => {
      const filename = filePath.replace(/\\/g, '/').split('/').pop() ?? filePath
      // Auto-add to library
      await addFilesToLibrary([filePath])
      addToast({
        message: `New file received: ${filename}`,
        type: 'success',
        action: {
          label: 'Play now',
          onClick: () => {
            store.setCurrentFile(filePath)
            store.setIsPlaying(true)
          },
        },
      })
    })
    return cleanup
  }, [])

  return { status, refresh, restart, stop }
}

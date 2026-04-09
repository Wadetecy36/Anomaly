import { useEffect, useCallback } from 'react'
import { useLibraryStore } from '../store'
import { useToastStore } from '../store'
import type { MediaItem } from '../types/global'

const MEDIA_EXTS = new Set(['mp4','mkv','avi','mov','webm','mp3','flac','aac','ogg','wav','opus','m4v','m4a','ts','wmv','3gp'])
const AUDIO_EXTS = new Set(['mp3','flac','aac','ogg','wav','opus','m4a'])

function getMediaType(path: string): 'video' | 'audio' {
  const ext = path.split('.').pop()?.toLowerCase() ?? ''
  return AUDIO_EXTS.has(ext) ? 'audio' : 'video'
}

function getTitle(filePath: string): string {
  const parts = filePath.replace(/\\/g, '/').split('/')
  const filename = parts[parts.length - 1]
  return filename.replace(/\.[^.]+$/, '')
}

export function useLibrary() {
  const lib      = useLibraryStore()
  const { addToast } = useToastStore()

  const loadLibrary = useCallback(async () => {
    lib.setLoading(true)
    try {
      const items = await window.electron.db.getLibrary(lib.filter)
      lib.setItems(items)
    } catch (err) {
      addToast({ message: 'Failed to load library', type: 'error' })
    } finally {
      lib.setLoading(false)
    }
  }, [lib.filter])

  const loadPlaylists = useCallback(async () => {
    const pl = await window.electron.db.getPlaylists()
    lib.setPlaylists(pl)
  }, [])

  const addFilesToLibrary = useCallback(async (filePaths: string[]) => {
    let added = 0
    for (const fp of filePaths) {
      const ext = fp.split('.').pop()?.toLowerCase() ?? ''
      if (!MEDIA_EXTS.has(ext)) continue

      const id = `mi_${Date.now()}_${Math.random().toString(36).slice(2)}`
      const item: Record<string, unknown> = {
        id,
        title:           getTitle(fp),
        file_path:       fp,
        type:            getMediaType(fp),
        duration:        0,
        thumbnail:       null,
        added_at:        new Date().toISOString(),
        last_played:     null,
        last_position:   0,
        play_count:      0,
        size:            0,
        subtitle_tracks: '[]',
        audio_tracks:    '[]',
        chapters:        '[]',
        metadata:        '{}',
      }
      await window.electron.db.addMediaItem(item)
      added++
    }
    if (added > 0) {
      await loadLibrary()
      addToast({ message: `Added ${added} file${added > 1 ? 's' : ''} to library`, type: 'success' })
    }
  }, [loadLibrary])

  const removeItem = useCallback(async (id: string) => {
    await window.electron.db.removeMediaItem(id)
    await loadLibrary()
    addToast({ message: 'Removed from library', type: 'info' })
  }, [loadLibrary])

  useEffect(() => {
    loadLibrary()
    loadPlaylists()
  }, [lib.filter])

  return { loadLibrary, loadPlaylists, addFilesToLibrary, removeItem }
}

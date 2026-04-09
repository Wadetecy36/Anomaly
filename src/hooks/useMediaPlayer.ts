import { useEffect, useRef, useCallback } from 'react'
import { usePlayerStore } from '../store'
import type { MediaItem } from '../types/global'

const MEDIA_EXTS = ['mp4','mkv','avi','mov','webm','mp3','flac','aac','ogg','wav','opus','m4v','m4a','ts','wmv','3gp']

function isMediaFile(path: string): boolean {
  const ext = path.split('.').pop()?.toLowerCase() ?? ''
  return MEDIA_EXTS.includes(ext)
}

function formatDuration(secs: number): string {
  const h = Math.floor(secs / 3600)
  const m = Math.floor((secs % 3600) / 60)
  const s = Math.floor(secs % 60)
  return h > 0
    ? `${h}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`
    : `${m}:${String(s).padStart(2,'0')}`
}

export function useMediaPlayer(videoRef: React.RefObject<HTMLVideoElement | null>) {
  const store = usePlayerStore()
  const saveTimerRef = useRef<NodeJS.Timeout>()

  const playFile = useCallback(async (filePath: string, item?: MediaItem) => {
    store.setCurrentFile(filePath, item)
    store.setIsPlaying(true)
  }, [store])

  // Sync video element with store state
  useEffect(() => {
    const v = videoRef.current
    if (!v) return

    if (store.isPlaying) {
      v.play().catch(() => store.setIsPlaying(false))
    } else {
      v.pause()
    }
  }, [store.isPlaying, videoRef])

  useEffect(() => {
    const v = videoRef.current
    if (!v) return
    v.volume = store.volume / 100
  }, [store.volume, videoRef])

  useEffect(() => {
    const v = videoRef.current
    if (!v) return
    v.muted = store.muted
  }, [store.muted, videoRef])

  useEffect(() => {
    const v = videoRef.current
    if (!v) return
    v.playbackRate = store.speed
  }, [store.speed, videoRef])

  // A-B Loop enforcement
  useEffect(() => {
    const v = videoRef.current
    const { abLoop } = store
    if (!v || !abLoop.a || !abLoop.b) return

    const check = () => {
      if (v.currentTime >= abLoop.b!) v.currentTime = abLoop.a!
    }
    v.addEventListener('timeupdate', check)
    return () => v.removeEventListener('timeupdate', check)
  }, [store.abLoop, videoRef])

  // Periodically save playback position
  useEffect(() => {
    if (!store.currentFile || !store.isPlaying) return
    saveTimerRef.current = setInterval(() => {
      if (store.currentFile && store.currentTime > 5) {
        window.electron?.db.updatePlayback(store.currentFile, store.currentTime)
      }
    }, 10000)
    return () => clearInterval(saveTimerRef.current)
  }, [store.currentFile, store.isPlaying, store.currentTime])

  return { playFile, formatDuration, isMediaFile }
}

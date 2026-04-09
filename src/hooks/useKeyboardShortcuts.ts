import { useEffect, useRef, useCallback } from 'react'
import { usePlayerStore } from '../store'
import { useNavigate } from 'react-router-dom'

export function useKeyboardShortcuts(videoRef: React.RefObject<HTMLVideoElement | null>) {
  const store       = usePlayerStore()
  const navigate    = useNavigate()
  const abPressRef  = useRef(0) // 0=clear, 1=A set, 2=B set

  const handleKey = useCallback((e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement).tagName
    if (tag === 'INPUT' || tag === 'TEXTAREA') return

    const v = videoRef.current

    switch (e.code) {
      case 'Space':
        e.preventDefault()
        store.setIsPlaying(!store.isPlaying)
        break
      case 'ArrowLeft':
        e.preventDefault()
        if (v) v.currentTime = Math.max(0, v.currentTime - 10)
        break
      case 'ArrowRight':
        e.preventDefault()
        if (v) v.currentTime = Math.min(v.duration, v.currentTime + 10)
        break
      case 'ArrowUp':
        e.preventDefault()
        store.setVolume(store.volume + 5)
        break
      case 'ArrowDown':
        e.preventDefault()
        store.setVolume(store.volume - 5)
        break
      case 'KeyF':
        e.preventDefault()
        store.setFullscreen(!store.isFullscreen)
        break
      case 'KeyM':
        e.preventDefault()
        store.setMuted(!store.muted)
        break
      case 'KeyS':
        e.preventDefault()
        // cycle subtitle tracks
        break
      case 'KeyA':
        e.preventDefault()
        // cycle audio tracks
        break
      case 'BracketLeft':
        e.preventDefault()
        store.setSpeed(Math.max(0.25, store.speed - 0.25))
        break
      case 'BracketRight':
        e.preventDefault()
        store.setSpeed(Math.min(4, store.speed + 0.25))
        break
      case 'KeyL':
        e.preventDefault()
        if (abPressRef.current === 0) {
          store.setABLoop(store.currentTime, null)
          abPressRef.current = 1
        } else if (abPressRef.current === 1) {
          store.setABLoop(store.abLoop.a, store.currentTime)
          abPressRef.current = 2
        } else {
          store.setABLoop(null, null)
          abPressRef.current = 0
        }
        break
      case 'Period': // frame forward
        if (e.altKey && v) { e.preventDefault(); v.currentTime += 1/30 }
        break
      case 'KeyO':
        if (e.ctrlKey || e.metaKey) {
          e.preventDefault()
          window.electron?.dialog.openFile()
        }
        break
    }
  }, [store, videoRef])

  useEffect(() => {
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [handleKey])
}

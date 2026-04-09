import React, { useRef, useEffect, useCallback, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { usePlayerStore } from '../store'
import { useMediaPlayer } from '../hooks/useMediaPlayer'
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts'
import { PlayerControls } from '../components/PlayerControls'
import { SubtitleOverlay } from '../components/SubtitleOverlay'
import { Equalizer } from '../components/Equalizer'
import { MiniPlayer } from '../components/MiniPlayer'
import { Film, Music2, FolderOpen } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

export const Player: React.FC = () => {
  const videoRef   = useRef<HTMLVideoElement>(null)
  const playerRef  = useRef<HTMLDivElement>(null)
  const hideTimer  = useRef<NodeJS.Timeout>()
  const store      = usePlayerStore()
  const navigate   = useNavigate()
  const [showEq,    setShowEq]    = useState(false)
  const [showQueue, setShowQueue] = useState(false)
  const [controlsVisible, setControlsVisible] = useState(true)

  const { playFile } = useMediaPlayer(videoRef)
  useKeyboardShortcuts(videoRef)

  // Video event handlers
  const handleTimeUpdate  = () => store.setCurrentTime(videoRef.current?.currentTime ?? 0)
  const handleDurationChange = () => store.setDuration(videoRef.current?.duration ?? 0)
  const handleEnded = () => {
    if (store.loopMode === 'one') {
      videoRef.current!.currentTime = 0
      videoRef.current!.play()
    } else store.nextTrack()
  }
  const handlePlay  = () => store.setIsPlaying(true)
  const handlePause = () => store.setIsPlaying(false)

  // Auto-hide controls in fullscreen
  const showControls = useCallback(() => {
    setControlsVisible(true)
    clearTimeout(hideTimer.current)
    if (store.isFullscreen) {
      hideTimer.current = setTimeout(() => setControlsVisible(false), 3000)
    }
  }, [store.isFullscreen])

  useEffect(() => {
    if (!store.isFullscreen) {
      setControlsVisible(true)
      clearTimeout(hideTimer.current)
    }
  }, [store.isFullscreen])

  // Fullscreen management
  useEffect(() => {
    if (store.isFullscreen) {
      playerRef.current?.requestFullscreen().catch(() => {})
    } else if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {})
    }
  }, [store.isFullscreen])

  useEffect(() => {
    const handler = () => {
      if (!document.fullscreenElement) store.setFullscreen(false)
    }
    document.addEventListener('fullscreenchange', handler)
    return () => document.removeEventListener('fullscreenchange', handler)
  }, [store])

  // Open file
  const openFile = async () => {
    const paths = await window.electron?.dialog.openFile()
    if (paths?.length) {
      store.setCurrentFile(paths[0])
      store.setIsPlaying(true)
    }
  }

  const isAudio = store.currentItem?.type === 'audio'

  if (store.isMiniPlayer) return <MiniPlayer />

  return (
    <div
      ref={playerRef}
      className="flex-1 flex flex-col bg-black relative overflow-hidden"
      onMouseMove={showControls}
    >
      {/* ── Video / Audio area ─────────────────── */}
      {store.currentFile ? (
        <>
          {isAudio ? (
            /* Audio visualizer / art */
            <div className="flex-1 flex flex-col items-center justify-center gap-6 select-none"
              style={{ background: 'radial-gradient(ellipse at center, #1a1a2e 0%, #0d0d14 100%)' }}>
              <div className="w-48 h-48 rounded-3xl bg-gradient-anomaly shadow-glow-lg flex items-center justify-center animate-pulse-soft">
                <Music2 size={60} className="text-white/80" />
              </div>
              <div className="text-center">
                <h2 className="text-xl font-bold text-white">{store.currentItem?.title}</h2>
                <p className="text-sm text-white/40 mt-1">Audio</p>
              </div>
            </div>
          ) : (
            <video
              ref={videoRef}
              src={`file://${store.currentFile}`}
              className="flex-1 w-full object-contain bg-black"
              onTimeUpdate={handleTimeUpdate}
              onDurationChange={handleDurationChange}
              onEnded={handleEnded}
              onPlay={handlePlay}
              onPause={handlePause}
              crossOrigin="anonymous"
              style={{ cursor: store.isFullscreen && !controlsVisible ? 'none' : 'default' }}
            />
          )}

          {/* Hidden audio element for audio files */}
          {isAudio && (
            <audio
              ref={videoRef as unknown as React.RefObject<HTMLAudioElement>}
              src={`file://${store.currentFile}`}
              onTimeUpdate={handleTimeUpdate}
              onDurationChange={handleDurationChange}
              onEnded={handleEnded}
              onPlay={handlePlay}
              onPause={handlePause}
            />
          )}

          <SubtitleOverlay />

          {/* Equalizer panel */}
          <AnimatePresence>
            {showEq && (
              <div className="absolute bottom-28 right-4 z-30">
                <Equalizer onClose={() => setShowEq(false)} />
              </div>
            )}
          </AnimatePresence>

          {/* Controls overlay */}
          <div className={`controls-overlay ${store.isFullscreen && !controlsVisible ? 'hidden' : ''}`}>
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent pt-12">
              <PlayerControls
                videoRef={videoRef}
                onToggleEq={() => setShowEq(v => !v)}
                onToggleQueue={() => setShowQueue(v => !v)}
              />
            </div>
          </div>
        </>
      ) : (
        /* Empty state */
        <div className="flex-1 flex flex-col items-center justify-center gap-6 select-none bg-gradient-dark">
          {/* Animated logo */}
          <motion.div
            className="w-24 h-24 rounded-3xl bg-gradient-anomaly shadow-glow-lg flex items-center justify-center"
            animate={{ scale: [1, 1.04, 1], rotate: [0, 1, -1, 0] }}
            transition={{ repeat: Infinity, duration: 4, ease: 'easeInOut' }}
          >
            <Film size={44} className="text-white/90" />
          </motion.div>
          <div className="text-center">
            <h2 className="text-xl font-bold text-white">Ready to Play</h2>
            <p className="text-sm text-white/40 mt-1">Open a file or drop media here</p>
          </div>
          <button onClick={openFile} className="btn-primary" aria-label="Open media file">
            <FolderOpen size={18} />
            Open Media
          </button>
          <p className="text-xs text-white/25">
            Or press <kbd className="px-1.5 py-0.5 bg-white/10 rounded text-[10px] font-mono">Ctrl+O</kbd>
          </p>
        </div>
      )}

      <MiniPlayer />
    </div>
  )
}

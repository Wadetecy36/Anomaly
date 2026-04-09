import React, { useRef, useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { usePlayerStore } from '../store'
import {
  Play, Pause, SkipBack, SkipForward, Volume2, VolumeX, Volume1,
  Maximize, Minimize, Settings2, Repeat, Shuffle, Gauge,
  Subtitles, Music2, PictureInPicture2, List
} from 'lucide-react'
import { Scrubber } from './Scrubber'
import { VolumeKnob } from './VolumeKnob'

function formatTime(s: number): string {
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const ss = Math.floor(s % 60)
  return h > 0
    ? `${h}:${String(m).padStart(2,'0')}:${String(ss).padStart(2,'0')}`
    : `${m}:${String(ss).padStart(2,'0')}`
}

const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 3, 4]

interface PlayerControlsProps {
  videoRef: React.RefObject<HTMLVideoElement | null>
  onToggleEq: () => void
  onToggleQueue: () => void
}

export const PlayerControls: React.FC<PlayerControlsProps> = ({ videoRef, onToggleEq, onToggleQueue }) => {
  const store = usePlayerStore()
  const [showSpeedMenu, setShowSpeedMenu] = useState(false)
  const hideTimer = useRef<NodeJS.Timeout>()

  const seek = useCallback((time: number) => {
    if (videoRef.current) videoRef.current.currentTime = time
  }, [videoRef])

  const VolumeIcon = store.muted || store.volume === 0 ? VolumeX
    : store.volume < 40 ? Volume1 : Volume2

  const loopIcon = store.loopMode === 'one' ? '1' : null

  return (
    <div className="relative">
      {/* Scrubber */}
      <Scrubber
        currentTime={store.currentTime}
        duration={store.duration}
        onSeek={seek}
        videoRef={videoRef}
      />

      {/* Controls row */}
      <div className="flex items-center gap-2 px-4 py-2">
        {/* Left group */}
        <div className="flex items-center gap-1 flex-1">
          <button
            className="control-btn"
            onClick={store.prevTrack}
            aria-label="Previous track"
            data-tooltip="Previous"
          >
            <SkipBack size={18} />
          </button>

          <button
            className="control-btn w-10 h-10 bg-white/10 rounded-full"
            onClick={() => store.setIsPlaying(!store.isPlaying)}
            aria-label={store.isPlaying ? 'Pause' : 'Play'}
            data-tooltip={store.isPlaying ? 'Pause (Space)' : 'Play (Space)'}
          >
            {store.isPlaying ? <Pause size={20} /> : <Play size={20} />}
          </button>

          <button
            className="control-btn"
            onClick={store.nextTrack}
            aria-label="Next track"
            data-tooltip="Next"
          >
            <SkipForward size={18} />
          </button>

          {/* Volume */}
          <button
            className="control-btn"
            onClick={() => store.setMuted(!store.muted)}
            aria-label={store.muted ? 'Unmute (M)' : 'Mute (M)'}
            data-tooltip={store.muted ? 'Unmute (M)' : 'Mute (M)'}
          >
            <VolumeIcon size={18} />
          </button>
          <VolumeKnob />

          {/* Time */}
          <span className="text-xs text-white/50 ml-2 font-mono tabular-nums">
            {formatTime(store.currentTime)} / {formatTime(store.duration)}
          </span>
        </div>

        {/* Center: title */}
        <div className="flex-1 text-center">
          <p className="text-sm font-medium text-white/80 truncate px-4">
            {store.currentItem?.title ?? '—'}
          </p>
        </div>

        {/* Right group */}
        <div className="flex items-center gap-1 flex-1 justify-end">
          {/* Shuffle */}
          <button
            className={`control-btn ${store.shuffleMode ? 'text-anomaly-400' : ''}`}
            onClick={store.toggleShuffle}
            aria-label="Shuffle"
            data-tooltip="Shuffle"
          >
            <Shuffle size={16} />
          </button>

          {/* Repeat */}
          <button
            className={`control-btn relative ${store.loopMode !== 'none' ? 'text-anomaly-400' : ''}`}
            onClick={() => store.setLoopMode(
              store.loopMode === 'none' ? 'all' : store.loopMode === 'all' ? 'one' : 'none'
            )}
            aria-label="Loop mode"
            data-tooltip="Loop"
          >
            <Repeat size={16} />
            {loopIcon && (
              <span className="absolute -top-1 -right-1 text-[9px] font-bold text-anomaly-400 bg-[#0d0d14] rounded-full w-3 h-3 flex items-center justify-center">
                {loopIcon}
              </span>
            )}
          </button>

          {/* Speed */}
          <div className="relative">
            <button
              className="control-btn text-xs font-mono font-bold"
              onClick={() => setShowSpeedMenu(v => !v)}
              aria-label="Playback speed"
              data-tooltip={`Speed (${store.speed}×)`}
            >
              <Gauge size={16} />
              <span className="ml-1 text-[11px]">{store.speed}×</span>
            </button>
            <AnimatePresence>
              {showSpeedMenu && (
                <motion.div
                  className="absolute bottom-10 right-0 glass rounded-xl p-1 z-50 w-24"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                >
                  {SPEEDS.map(sp => (
                    <button
                      key={sp}
                      className={`w-full text-left px-3 py-1.5 text-xs rounded-lg transition-colors ${
                        store.speed === sp ? 'bg-anomaly-500/30 text-anomaly-300' : 'hover:bg-white/10'
                      }`}
                      onClick={() => { store.setSpeed(sp); setShowSpeedMenu(false) }}
                    >
                      {sp}×
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Subtitles */}
          <button className="control-btn" aria-label="Subtitles (S)" data-tooltip="Subtitles (S)">
            <Subtitles size={16} />
          </button>

          {/* Audio track */}
          <button className="control-btn" aria-label="Audio track (A)" data-tooltip="Audio Track (A)">
            <Music2 size={16} />
          </button>

          {/* EQ */}
          <button className="control-btn" onClick={onToggleEq} aria-label="Equalizer" data-tooltip="Equalizer">
            <Settings2 size={16} />
          </button>

          {/* Queue */}
          <button className="control-btn" onClick={onToggleQueue} aria-label="Queue" data-tooltip="Queue">
            <List size={16} />
          </button>

          {/* Mini player */}
          <button
            className="control-btn"
            onClick={() => store.setMiniPlayer(true)}
            aria-label="Mini player"
            data-tooltip="Mini Player"
          >
            <PictureInPicture2 size={16} />
          </button>

          {/* Fullscreen */}
          <button
            className="control-btn"
            onClick={() => store.setFullscreen(!store.isFullscreen)}
            aria-label={store.isFullscreen ? 'Exit fullscreen (F)' : 'Fullscreen (F)'}
            data-tooltip={store.isFullscreen ? 'Exit Fullscreen (F)' : 'Fullscreen (F)'}
          >
            {store.isFullscreen ? <Minimize size={16} /> : <Maximize size={16} />}
          </button>
        </div>
      </div>
    </div>
  )
}

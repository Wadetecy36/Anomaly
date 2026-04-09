import React, { useRef, useState, useCallback, useEffect } from 'react'
import { usePlayerStore } from '../store'

interface ScrubberProps {
  currentTime: number
  duration:    number
  onSeek:      (time: number) => void
  videoRef:    React.RefObject<HTMLVideoElement | null>
}

export const Scrubber: React.FC<ScrubberProps> = ({ currentTime, duration, onSeek, videoRef }) => {
  const store   = usePlayerStore()
  const barRef  = useRef<HTMLDivElement>(null)
  const [hoverPos, setHoverPos] = useState<number | null>(null)
  const [hoverTime, setHoverTime] = useState(0)
  const [dragging, setDragging] = useState(false)

  const posToTime = useCallback((clientX: number): number => {
    const bar = barRef.current
    if (!bar || !duration) return 0
    const rect = bar.getBoundingClientRect()
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
    return ratio * duration
  }, [duration])

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    const bar = barRef.current
    if (!bar) return
    const rect = bar.getBoundingClientRect()
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
    setHoverPos(ratio * 100)
    setHoverTime(posToTime(e.clientX))
  }, [posToTime])

  const handleMouseLeave = () => {
    if (!dragging) setHoverPos(null)
  }

  const handleClick = useCallback((e: React.MouseEvent) => {
    onSeek(posToTime(e.clientX))
  }, [onSeek, posToTime])

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    setDragging(true)
    onSeek(posToTime(e.clientX))

    const onMove = (ev: MouseEvent) => {
      onSeek(posToTime(ev.clientX))
    }
    const onUp = () => {
      setDragging(false)
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }, [onSeek, posToTime])

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0
  const { abLoop } = store
  const aPos = abLoop.a && duration > 0 ? (abLoop.a / duration) * 100 : null
  const bPos = abLoop.b && duration > 0 ? (abLoop.b / duration) * 100 : null

  function formatTime(s: number) {
    const m = Math.floor(s / 60)
    const ss = Math.floor(s % 60)
    return `${m}:${String(ss).padStart(2, '0')}`
  }

  return (
    <div className="px-4 pt-2 pb-1 select-none">
      <div
        ref={barRef}
        className="relative h-5 flex items-center cursor-pointer group"
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onMouseDown={handleMouseDown}
        onClick={handleClick}
        role="slider"
        aria-label="Seek"
        aria-valuemin={0}
        aria-valuemax={duration}
        aria-valuenow={currentTime}
      >
        {/* Track */}
        <div className="absolute inset-x-0 h-1 rounded-full bg-white/10 group-hover:h-1.5 transition-all">
          {/* Played */}
          <div
            className="absolute left-0 top-0 h-full rounded-full"
            style={{
              width: `${progress}%`,
              background: 'linear-gradient(90deg, #4a5fff, #8B5CF6)',
            }}
          />
          {/* Buffered (estimated) */}
          <div
            className="absolute left-0 top-0 h-full rounded-full bg-white/20"
            style={{ width: `${Math.min(progress + 15, 100)}%` }}
          />

          {/* A-B markers */}
          {aPos !== null && (
            <div className="absolute top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-green-400 border border-black/50 z-10"
              style={{ left: `${aPos}%` }} title="Loop start (A)" />
          )}
          {bPos !== null && (
            <div className="absolute top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-red-400 border border-black/50 z-10"
              style={{ left: `${bPos}%` }} title="Loop end (B)" />
          )}

          {/* Hover thumb */}
          {(hoverPos !== null) && (
            <div
              className="absolute top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-white shadow-glow z-20 opacity-0 group-hover:opacity-100 transition-opacity"
              style={{ left: `${hoverPos}%`, transform: 'translate(-50%, -50%)' }}
            />
          )}
        </div>

        {/* Hover tooltip */}
        {hoverPos !== null && (
          <div
            className="absolute -top-7 text-xs bg-black/80 text-white px-2 py-0.5 rounded pointer-events-none z-30 font-mono"
            style={{ left: `${hoverPos}%`, transform: 'translateX(-50%)' }}
          >
            {formatTime(hoverTime)}
          </div>
        )}
      </div>
    </div>
  )
}

import React from 'react'
import { usePlayerStore } from '../store'

export const VolumeKnob: React.FC = () => {
  const store = usePlayerStore()

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault()
    const delta = e.deltaY < 0 ? 5 : -5
    store.setVolume(store.volume + delta)
  }

  return (
    <div className="flex items-center gap-1.5" onWheel={handleWheel}>
      <input
        type="range"
        className="volume-slider titlebar-no-drag"
        min={0}
        max={100}
        value={store.muted ? 0 : store.volume}
        onChange={e => {
          store.setVolume(Number(e.target.value))
          if (store.muted && Number(e.target.value) > 0) store.setMuted(false)
        }}
        aria-label="Volume"
        style={{
          background: `linear-gradient(to right, #4a5fff ${store.muted ? 0 : store.volume}%, rgba(255,255,255,0.15) ${store.muted ? 0 : store.volume}%)`
        }}
      />
      <span className="text-[11px] text-white/40 font-mono w-7 text-right tabular-nums">
        {store.muted ? 0 : store.volume}
      </span>
    </div>
  )
}

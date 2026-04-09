import React, { useEffect, useRef } from 'react'
import { usePlayerStore } from '../store'

interface SubtitleOverlayProps {
  trackSrc?: string
}

export const SubtitleOverlay: React.FC<SubtitleOverlayProps> = ({ trackSrc }) => {
  const store = usePlayerStore()
  const ref   = useRef<HTMLDivElement>(null)

  // This component renders subtitles via the HTML5 track element in Player.tsx
  // This overlay provides custom styling on top
  if (store.activeSubtitle === -1) return null

  return (
    <div
      ref={ref}
      className="absolute bottom-24 left-0 right-0 flex justify-center px-8 pointer-events-none z-20"
      aria-live="polite"
    >
      <div
        className="text-center px-4 py-2 rounded-lg"
        style={{
          fontSize: `${22}px`,
          color: '#ffffff',
          textShadow: '0 2px 8px rgba(0,0,0,0.9), 0 0 2px rgba(0,0,0,1)',
          background: 'rgba(0,0,0,0.3)',
        }}
      >
        {/* Subtitles are rendered by the browser via <track> element */}
      </div>
    </div>
  )
}

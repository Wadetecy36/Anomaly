import React from 'react'
import { motion } from 'framer-motion'
import { usePlayerStore } from '../store'
import { Play, Pause, SkipForward, X } from 'lucide-react'

export const MiniPlayer: React.FC = () => {
  const store = usePlayerStore()

  if (!store.isMiniPlayer || !store.currentFile) return null

  const title = store.currentItem?.title ?? 'Unknown'
  const thumbnail = store.currentItem?.thumbnail

  return (
    <motion.div
      className="fixed bottom-4 right-4 z-[9998] glass rounded-2xl overflow-hidden shadow-card-hover"
      style={{ width: 320, height: 80 }}
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20, scale: 0.95 }}
      drag
      dragMomentum={false}
    >
      <div className="flex items-center h-full gap-3 px-4">
        {/* Thumbnail */}
        <div className="w-12 h-12 rounded-lg overflow-hidden flex-shrink-0 bg-white/10">
          {thumbnail ? (
            <img src={`file://${thumbnail}`} alt={title} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <div className="w-4 h-4 rounded-full bg-anomaly-400/50 animate-pulse" />
            </div>
          )}
        </div>

        {/* Title */}
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-white truncate">{title}</p>
          <p className="text-xs text-white/40">
            {store.currentItem?.type === 'audio' ? 'Audio' : 'Video'}
          </p>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-1">
          <button
            className="control-btn w-8 h-8"
            onClick={() => store.setIsPlaying(!store.isPlaying)}
            aria-label={store.isPlaying ? 'Pause' : 'Play'}
          >
            {store.isPlaying ? <Pause size={16} /> : <Play size={16} />}
          </button>
          <button
            className="control-btn w-8 h-8"
            onClick={store.nextTrack}
            aria-label="Next"
          >
            <SkipForward size={14} />
          </button>
          <button
            className="control-btn w-8 h-8"
            onClick={() => store.setMiniPlayer(false)}
            aria-label="Close mini player"
          >
            <X size={14} />
          </button>
        </div>
      </div>
    </motion.div>
  )
}

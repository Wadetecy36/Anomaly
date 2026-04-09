import React, { useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { usePlayerStore } from '../store'
import { Clock, Play, Music2, Film, Folder, Plus, Upload } from 'lucide-react'
import { useLibrary } from '../hooks/useLibrary'
import { useLibraryStore } from '../store'
import type { MediaItem } from '../types/global'

function formatDuration(s: number): string {
  if (!s) return '--:--'
  const m = Math.floor(s / 60)
  const ss = Math.floor(s % 60)
  return `${m}:${String(ss).padStart(2,'0')}`
}

const RecentCard: React.FC<{ item: MediaItem; onPlay: (item: MediaItem) => void }> = ({ item, onPlay }) => (
  <motion.div
    className="media-card group cursor-pointer"
    whileHover={{ scale: 1.03 }}
    onClick={() => onPlay(item)}
  >
    <div className="aspect-video bg-gradient-to-br from-white/5 to-white/10 rounded-xl overflow-hidden relative">
      {item.thumbnail ? (
        <img src={`file://${item.thumbnail}`} alt={item.title} className="w-full h-full object-cover" />
      ) : (
        <div className="w-full h-full flex items-center justify-center">
          {item.type === 'audio'
            ? <Music2 size={28} className="text-white/20" />
            : <Film size={28} className="text-white/20" />
          }
        </div>
      )}
      {/* Hover overlay */}
      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
        <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
          <Play size={20} fill="white" className="text-white ml-1" />
        </div>
      </div>
      {/* Duration badge */}
      {item.duration > 0 && (
        <div className="absolute bottom-2 right-2 text-[10px] font-mono bg-black/70 px-1.5 py-0.5 rounded text-white">
          {formatDuration(item.duration)}
        </div>
      )}
      {/* Progress bar */}
      {item.last_position > 5 && item.duration > 0 && (
        <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-white/10">
          <div
            className="h-full bg-anomaly-400"
            style={{ width: `${(item.last_position / item.duration) * 100}%` }}
          />
        </div>
      )}
    </div>
    <div className="pt-2 pb-1 px-0.5">
      <p className="text-xs font-medium text-white/85 truncate">{item.title}</p>
      <p className="text-[10px] text-white/35 mt-0.5">
        {item.play_count > 0 ? `Played ${item.play_count}×` : 'Not played yet'}
      </p>
    </div>
  </motion.div>
)

const QuickStat: React.FC<{ icon: React.ReactNode; label: string; value: string | number }> = ({ icon, label, value }) => (
  <div className="glass-card p-4 flex items-center gap-3">
    <div className="w-9 h-9 rounded-xl bg-anomaly-500/15 flex items-center justify-center text-anomaly-400 flex-shrink-0">
      {icon}
    </div>
    <div>
      <p className="text-xs text-white/40">{label}</p>
      <p className="font-semibold text-white text-sm">{value}</p>
    </div>
  </div>
)

export const Home: React.FC = () => {
  const navigate = useNavigate()
  const store    = usePlayerStore()
  const lib      = useLibraryStore()
  const { addFilesToLibrary } = useLibrary()

  const history  = lib.items.filter(i => i.last_played).slice(0, 12)
  const videos   = lib.items.filter(i => i.type === 'video').length
  const audios   = lib.items.filter(i => i.type === 'audio').length

  const handlePlay = useCallback((item: MediaItem) => {
    store.setCurrentFile(item.file_path, item)
    store.setIsPlaying(true)
    store.setQueue(lib.items, lib.items.indexOf(item))
    navigate('/player')
  }, [store, lib.items, navigate])

  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault()
    const paths = Array.from(e.dataTransfer.files).map(f => f.path)
    await addFilesToLibrary(paths)
  }, [addFilesToLibrary])

  const openFile = async () => {
    const paths = await window.electron?.dialog.openFile()
    if (paths?.length) {
      await addFilesToLibrary(paths)
      store.setCurrentFile(paths[0])
      store.setIsPlaying(true)
      navigate('/player')
    }
  }

  return (
    <div
      className="flex-1 overflow-y-auto p-6 space-y-6"
      onDragOver={e => e.preventDefault()}
      onDrop={handleDrop}
    >
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Good {new Date().getHours() < 12 ? 'Morning' : new Date().getHours() < 18 ? 'Afternoon' : 'Evening'}</h1>
          <p className="text-sm text-white/40 mt-0.5">Your media hub, ready to play</p>
        </div>
        <button onClick={openFile} className="btn-primary text-sm" aria-label="Open media file">
          <Plus size={16} />
          Open Media
        </button>
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-3 gap-3">
        <QuickStat icon={<Film size={18} />}   label="Videos"       value={videos} />
        <QuickStat icon={<Music2 size={18} />} label="Audio files"  value={audios} />
        <QuickStat icon={<Clock size={18} />}  label="Total items"  value={lib.items.length} />
      </div>

      {/* Drag & Drop zone (shown when library is empty) */}
      {lib.items.length === 0 && (
        <div className="border-2 border-dashed border-white/10 rounded-2xl p-12 text-center hover:border-anomaly-500/40 hover:bg-anomaly-500/5 transition-all cursor-pointer" onClick={openFile}>
          <Upload size={40} className="text-white/20 mx-auto mb-3" />
          <p className="text-white/50 font-medium">Drop media files here or click to open</p>
          <p className="text-white/25 text-sm mt-1">Supports MKV, MP4, AVI, MOV, MP3, FLAC, and more</p>
        </div>
      )}

      {/* Recently played */}
      {history.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-white flex items-center gap-2">
              <Clock size={16} className="text-anomaly-400" />
              Recently Played
            </h2>
            <button
              className="text-xs text-white/40 hover:text-white transition-colors"
              onClick={() => navigate('/library')}
            >
              View all
            </button>
          </div>
          <div className="media-grid">
            {history.map(item => (
              <RecentCard key={item.id} item={item} onPlay={handlePlay} />
            ))}
          </div>
        </section>
      )}

      {/* All items if no history */}
      {history.length === 0 && lib.items.length > 0 && (
        <section>
          <h2 className="font-semibold text-white mb-3 flex items-center gap-2">
            <Film size={16} className="text-anomaly-400" />
            Your Library
          </h2>
          <div className="media-grid">
            {lib.items.slice(0, 12).map(item => (
              <RecentCard key={item.id} item={item} onPlay={handlePlay} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

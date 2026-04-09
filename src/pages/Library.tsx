import React, { useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { usePlayerStore, useLibraryStore } from '../store'
import { useLibrary } from '../hooks/useLibrary'
import type { MediaItem } from '../types/global'
import {
  Search, Grid3X3, List, Film, Music2, Play, Trash2,
  SlidersHorizontal, Upload, FolderOpen, Clock, Hash
} from 'lucide-react'

const SORT_OPTIONS = [
  { value: 'date',        label: 'Date Added',   icon: Clock },
  { value: 'name',        label: 'Name',         icon: Hash  },
  { value: 'duration',    label: 'Duration',     icon: Clock },
  { value: 'last-played', label: 'Last Played',  icon: Clock },
]

function formatDuration(s: number) {
  if (!s) return '--:--'
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const ss = Math.floor(s % 60)
  return h > 0 ? `${h}:${String(m).padStart(2,'0')}:${String(ss).padStart(2,'0')}`
               : `${m}:${String(ss).padStart(2,'0')}`
}

function formatSize(bytes: number) {
  if (!bytes) return ''
  if (bytes > 1_073_741_824) return `${(bytes / 1_073_741_824).toFixed(1)} GB`
  if (bytes > 1_048_576)     return `${(bytes / 1_048_576).toFixed(1)} MB`
  return `${(bytes / 1_024).toFixed(0)} KB`
}

interface MediaCardProps {
  item: MediaItem
  onPlay: () => void
  onRemove: () => void
}

const GridCard: React.FC<MediaCardProps> = ({ item, onPlay, onRemove }) => (
  <motion.div layout className="media-card group" whileHover={{ scale: 1.02 }}>
    <div className="aspect-video bg-gradient-to-br from-white/5 to-white/10 rounded-xl overflow-hidden relative">
      {item.thumbnail
        ? <img src={`file://${item.thumbnail}`} alt={item.title} className="w-full h-full object-cover" />
        : <div className="w-full h-full flex items-center justify-center">
            {item.type === 'audio' ? <Music2 size={28} className="text-white/20" /> : <Film size={28} className="text-white/20" />}
          </div>
      }
      <div className="media-card-overlay">
        <button onClick={onPlay} className="absolute inset-0 w-full h-full flex items-center justify-center" aria-label={`Play ${item.title}`}>
          <div className="w-11 h-11 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
            <Play size={18} fill="white" className="text-white ml-1" />
          </div>
        </button>
        <div className="flex items-end justify-between z-10">
          <p className="text-xs text-white/80 truncate mr-2">{item.title}</p>
          <button
            onClick={e => { e.stopPropagation(); onRemove() }}
            className="w-6 h-6 flex items-center justify-center rounded-lg bg-red-500/20 hover:bg-red-500/50 text-red-400 transition-colors flex-shrink-0"
            aria-label={`Remove ${item.title}`}
          >
            <Trash2 size={11} />
          </button>
        </div>
      </div>
      {item.duration > 0 && (
        <div className="absolute bottom-2 right-2 text-[10px] font-mono bg-black/70 px-1.5 py-0.5 rounded text-white">
          {formatDuration(item.duration)}
        </div>
      )}
    </div>
    <div className="pt-2 px-0.5">
      <p className="text-xs font-medium text-white/85 truncate">{item.title}</p>
      <p className="text-[10px] text-white/35 mt-0.5">{formatSize(item.size)}</p>
    </div>
  </motion.div>
)

const ListRow: React.FC<MediaCardProps> = ({ item, onPlay, onRemove }) => (
  <motion.div
    layout
    className="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-white/5 group transition-colors cursor-pointer"
    onClick={onPlay}
  >
    <div className="w-10 h-10 rounded-lg bg-black/30 flex items-center justify-center flex-shrink-0 overflow-hidden">
      {item.thumbnail
        ? <img src={`file://${item.thumbnail}`} alt="" className="w-full h-full object-cover" />
        : item.type === 'audio' ? <Music2 size={16} className="text-white/30" /> : <Film size={16} className="text-white/30" />
      }
    </div>
    <div className="flex-1 min-w-0">
      <p className="text-sm font-medium text-white/85 truncate">{item.title}</p>
      <p className="text-xs text-white/40">
        {item.type} · {formatDuration(item.duration)} · {formatSize(item.size)}
      </p>
    </div>
    <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
      <button
        onClick={e => { e.stopPropagation(); onRemove() }}
        className="btn-icon w-7 h-7 text-red-400/70 hover:text-red-400"
        aria-label={`Remove ${item.title}`}
      >
        <Trash2 size={14} />
      </button>
    </div>
    <span className="text-xs text-white/30 font-mono flex-shrink-0">{formatDuration(item.duration)}</span>
  </motion.div>
)

export const Library: React.FC = () => {
  const navigate = useNavigate()
  const store    = usePlayerStore()
  const lib      = useLibraryStore()
  const { addFilesToLibrary, removeItem } = useLibrary()
  const [showFilters, setShowFilters] = useState(false)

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
    if (paths?.length) await addFilesToLibrary(paths)
  }

  return (
    <div
      className="flex-1 overflow-hidden flex flex-col"
      onDragOver={e => e.preventDefault()}
      onDrop={handleDrop}
    >
      {/* Toolbar */}
      <div className="flex items-center gap-3 p-4 border-b border-white/5 flex-shrink-0">
        <h1 className="font-bold text-white text-lg">Library</h1>
        <span className="text-xs text-white/30 bg-white/5 px-2 py-0.5 rounded-full">{lib.items.length}</span>

        <div className="flex-1" />

        {/* Search */}
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
          <input
            className="input pl-8 w-48 text-sm h-8"
            placeholder="Search..."
            value={lib.filter.search}
            onChange={e => lib.setFilter({ search: e.target.value })}
            aria-label="Search library"
          />
        </div>

        {/* Type filter */}
        <div className="flex gap-1 bg-white/5 rounded-lg p-0.5">
          {['all','video','audio'].map(t => (
            <button
              key={t}
              onClick={() => lib.setFilter({ type: t })}
              className={`px-3 py-1 text-xs rounded-md capitalize transition-colors ${
                lib.filter.type === t ? 'bg-anomaly-500/30 text-anomaly-300' : 'text-white/50 hover:text-white'
              }`}
              aria-label={`Filter by ${t}`}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Sort */}
        <div className="relative">
          <button
            className="btn-icon"
            onClick={() => setShowFilters(v => !v)}
            aria-label="Sort options"
          >
            <SlidersHorizontal size={16} />
          </button>
          <AnimatePresence>
            {showFilters && (
              <motion.div
                className="absolute right-0 top-10 glass rounded-xl p-1 z-50 w-40 shadow-card-hover"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
              >
                {SORT_OPTIONS.map(o => (
                  <button
                    key={o.value}
                    className={`w-full text-left px-3 py-2 text-xs rounded-lg flex items-center gap-2 transition-colors ${
                      lib.filter.sort === o.value ? 'bg-anomaly-500/20 text-anomaly-300' : 'hover:bg-white/8 text-white/70'
                    }`}
                    onClick={() => { lib.setFilter({ sort: o.value }); setShowFilters(false) }}
                  >
                    {o.label}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* View mode */}
        <div className="flex gap-0.5 bg-white/5 rounded-lg p-0.5">
          <button
            onClick={() => lib.setViewMode('grid')}
            className={`btn-icon w-7 h-7 ${lib.viewMode === 'grid' ? 'active' : ''}`}
            aria-label="Grid view"
          >
            <Grid3X3 size={14} />
          </button>
          <button
            onClick={() => lib.setViewMode('list')}
            className={`btn-icon w-7 h-7 ${lib.viewMode === 'list' ? 'active' : ''}`}
            aria-label="List view"
          >
            <List size={14} />
          </button>
        </div>

        <button onClick={openFile} className="btn-primary text-xs h-8 px-3" aria-label="Add files">
          <Upload size={14} />
          Add
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {lib.loading ? (
          <div className="flex items-center justify-center h-40">
            <div className="w-8 h-8 rounded-full border-2 border-anomaly-400 border-t-transparent animate-spin" />
          </div>
        ) : lib.items.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 gap-4 text-center">
            <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center">
              <FolderOpen size={28} className="text-white/20" />
            </div>
            <div>
              <p className="text-white/50 font-medium">Your library is empty</p>
              <p className="text-white/25 text-sm mt-1">Drop files here or use the Add button</p>
            </div>
            <button onClick={openFile} className="btn-primary text-sm">
              <Upload size={16} />
              Add Media Files
            </button>
          </div>
        ) : lib.viewMode === 'grid' ? (
          <div className="media-grid">
            <AnimatePresence>
              {lib.items.map(item => (
                <GridCard
                  key={item.id}
                  item={item}
                  onPlay={() => handlePlay(item)}
                  onRemove={() => removeItem(item.id)}
                />
              ))}
            </AnimatePresence>
          </div>
        ) : (
          <div className="space-y-1">
            <AnimatePresence>
              {lib.items.map(item => (
                <ListRow
                  key={item.id}
                  item={item}
                  onPlay={() => handlePlay(item)}
                  onRemove={() => removeItem(item.id)}
                />
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  )
}

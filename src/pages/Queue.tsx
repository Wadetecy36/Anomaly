import React, { useState, useCallback } from 'react'
import { motion, Reorder, AnimatePresence } from 'framer-motion'
import { usePlayerStore, useLibraryStore } from '../store'
import { useNavigate } from 'react-router-dom'
import type { MediaItem } from '../types/global'
import { Play, Trash2, Plus, Save, GripVertical, Shuffle, Music2, Film, ListMusic } from 'lucide-react'

function formatDuration(s: number) {
  if (!s) return '--:--'
  const m = Math.floor(s / 60)
  const ss = Math.floor(s % 60)
  return `${m}:${String(ss).padStart(2,'0')}`
}

export const Queue: React.FC = () => {
  const store    = usePlayerStore()
  const lib      = useLibraryStore()
  const navigate = useNavigate()
  const [tab, setTab]     = useState<'queue'|'playlists'>('queue')
  const [newName, setNewName] = useState('')
  const [creating, setCreating] = useState(false)
  const [items, setItems] = useState<MediaItem[]>(store.queue)

  const handlePlay = useCallback((item: MediaItem, idx: number) => {
    store.setQueue(items, idx)
    store.setCurrentFile(item.file_path, item)
    store.setIsPlaying(true)
    navigate('/player')
  }, [items, store, navigate])

  const handleRemove = (idx: number) => {
    const next = items.filter((_, i) => i !== idx)
    setItems(next)
    store.setQueue(next, store.queueIndex > idx ? store.queueIndex - 1 : store.queueIndex)
  }

  const createPlaylist = async () => {
    if (!newName.trim()) return
    await window.electron.db.createPlaylist(newName.trim())
    setNewName('')
    setCreating(false)
  }

  return (
    <div className="flex-1 overflow-hidden flex flex-col">
      {/* Header */}
      <div className="flex items-center gap-4 px-5 py-4 border-b border-white/5 flex-shrink-0">
        <h1 className="font-bold text-white text-lg">Queue & Playlists</h1>
        <div className="flex bg-white/5 rounded-lg p-0.5 gap-0.5">
          <button
            className={`px-3 py-1 text-xs rounded-md transition-colors ${tab === 'queue' ? 'bg-anomaly-500/30 text-anomaly-300' : 'text-white/50 hover:text-white'}`}
            onClick={() => setTab('queue')}
          >Queue ({items.length})</button>
          <button
            className={`px-3 py-1 text-xs rounded-md transition-colors ${tab === 'playlists' ? 'bg-anomaly-500/30 text-anomaly-300' : 'text-white/50 hover:text-white'}`}
            onClick={() => setTab('playlists')}
          >Playlists ({lib.playlists.length})</button>
        </div>
        <div className="flex-1" />
        {tab === 'queue' && items.length > 0 && (
          <button
            className="btn-icon"
            onClick={store.toggleShuffle}
            aria-label="Shuffle queue"
            title="Shuffle"
          >
            <Shuffle size={16} className={store.shuffleMode ? 'text-anomaly-400' : ''} />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {tab === 'queue' ? (
          items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 gap-3 text-center">
              <ListMusic size={32} className="text-white/15" />
              <p className="text-white/40 text-sm">Queue is empty</p>
              <p className="text-white/25 text-xs">Open files or add them from the Library</p>
            </div>
          ) : (
            <Reorder.Group values={items} onReorder={(newItems) => {
              setItems(newItems)
              store.setQueue(newItems, store.queueIndex)
            }} className="space-y-1">
              {items.map((item, idx) => (
                <Reorder.Item key={item.id} value={item}>
                  <motion.div
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-xl group transition-colors cursor-pointer ${
                      idx === store.queueIndex ? 'bg-anomaly-500/15 border border-anomaly-500/20' : 'hover:bg-white/5'
                    }`}
                    onClick={() => handlePlay(item, idx)}
                  >
                    <GripVertical size={14} className="text-white/15 cursor-grab active:cursor-grabbing flex-shrink-0" />
                    <div className="w-8 h-8 rounded-lg bg-black/30 flex items-center justify-center flex-shrink-0 overflow-hidden">
                      {item.thumbnail
                        ? <img src={`file://${item.thumbnail}`} alt="" className="w-full h-full object-cover" />
                        : item.type === 'audio' ? <Music2 size={14} className="text-white/30" /> : <Film size={14} className="text-white/30" />
                      }
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm truncate ${idx === store.queueIndex ? 'text-anomaly-300 font-medium' : 'text-white/80'}`}>
                        {item.title}
                      </p>
                    </div>
                    <span className="text-xs text-white/30 font-mono">{formatDuration(item.duration)}</span>
                    <button
                      onClick={e => { e.stopPropagation(); handleRemove(idx) }}
                      className="btn-icon w-7 h-7 opacity-0 group-hover:opacity-100 text-red-400/70 hover:text-red-400"
                      aria-label={`Remove ${item.title} from queue`}
                    >
                      <Trash2 size={13} />
                    </button>
                  </motion.div>
                </Reorder.Item>
              ))}
            </Reorder.Group>
          )
        ) : (
          /* Playlists tab */
          <div className="space-y-3">
            {/* Create playlist */}
            <div>
              {creating ? (
                <div className="flex gap-2">
                  <input
                    type="text"
                    className="input text-sm"
                    placeholder="Playlist name..."
                    value={newName}
                    onChange={e => setNewName(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && createPlaylist()}
                    autoFocus
                    aria-label="New playlist name"
                  />
                  <button className="btn-primary text-xs px-3" onClick={createPlaylist} aria-label="Save playlist">
                    <Save size={14} />
                    Save
                  </button>
                  <button className="btn-secondary text-xs px-3" onClick={() => setCreating(false)}>
                    Cancel
                  </button>
                </div>
              ) : (
                <button className="btn-secondary text-xs gap-2" onClick={() => setCreating(true)} aria-label="Create playlist">
                  <Plus size={14} />
                  New Playlist
                </button>
              )}
            </div>

            {lib.playlists.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-40 gap-3 text-center">
                <ListMusic size={28} className="text-white/15" />
                <p className="text-white/40 text-sm">No playlists yet</p>
              </div>
            ) : (
              lib.playlists.map(pl => (
                <div key={pl.id} className="glass-card p-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-white">{pl.name}</p>
                      <p className="text-xs text-white/40">{pl.items.length} tracks</p>
                    </div>
                    <div className="flex gap-1">
                      <button
                        className="btn-icon w-7 h-7"
                        onClick={() => {
                          if (!pl.items.length) return
                          store.setQueue(pl.items, 0)
                          store.setCurrentFile(pl.items[0].file_path, pl.items[0])
                          store.setIsPlaying(true)
                          navigate('/player')
                        }}
                        aria-label={`Play ${pl.name}`}
                      >
                        <Play size={14} />
                      </button>
                      <button
                        className="btn-icon w-7 h-7 text-red-400/70 hover:text-red-400"
                        onClick={() => window.electron.db.deletePlaylist(pl.id)}
                        aria-label={`Delete ${pl.name}`}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  )
}

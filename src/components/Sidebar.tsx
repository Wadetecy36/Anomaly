import React from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Home, Library, Play, ListMusic, Settings, FolderOpen, Wifi
} from 'lucide-react'
import { usePlayerStore } from '../store'
import { FTPPanel } from './FTPPanel'

const NAV = [
  { to: '/',         icon: Home,      label: 'Home'     },
  { to: '/library',  icon: Library,   label: 'Library'  },
  { to: '/player',   icon: Play,      label: 'Player'   },
  { to: '/queue',    icon: ListMusic, label: 'Queue'    },
  { to: '/settings', icon: Settings,  label: 'Settings' },
]

export const Sidebar: React.FC = () => {
  const store    = usePlayerStore()
  const navigate = useNavigate()

  const openFile = async () => {
    const paths = await window.electron?.dialog.openFile()
    if (paths?.length) {
      store.setCurrentFile(paths[0])
      store.setIsPlaying(true)
      navigate('/player')
    }
  }

  return (
    <aside className="flex flex-col w-60 flex-shrink-0 bg-[#09090f] border-r border-white/5 overflow-hidden">
      {/* Logo */}
      <div className="px-5 py-4 flex items-center gap-3">
        <div className="w-8 h-8 rounded-xl bg-gradient-anomaly flex items-center justify-center shadow-glow flex-shrink-0">
          <Play size={14} fill="white" className="text-white ml-0.5" />
        </div>
        <span className="font-bold text-lg tracking-tight bg-gradient-to-r from-anomaly-300 to-purple-400 bg-clip-text text-transparent">
          Anomaly
        </span>
      </div>

      {/* Open file button */}
      <div className="px-3 pb-2">
        <button
          onClick={openFile}
          className="w-full btn-secondary text-xs justify-center gap-2"
          aria-label="Open media file"
        >
          <FolderOpen size={14} />
          Open File
        </button>
      </div>

      {/* Navigation */}
      <nav className="px-2 flex-1 overflow-y-auto space-y-0.5">
        {NAV.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `sidebar-item ${isActive ? 'active' : ''}`
            }
          >
            <Icon size={17} />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Currently playing mini-display */}
      {store.currentItem && (
        <motion.div
          className="mx-3 mb-2 p-3 glass-card cursor-pointer"
          onClick={() => navigate('/player')}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-black/30 flex items-center justify-center flex-shrink-0 overflow-hidden">
              {store.currentItem.thumbnail ? (
                <img src={`file://${store.currentItem.thumbnail}`} alt="" className="w-full h-full object-cover" />
              ) : (
                <Play size={12} className="text-anomaly-400" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-white truncate">{store.currentItem.title}</p>
              <div className="flex items-center gap-1 mt-0.5">
                {store.isPlaying && (
                  <div className="flex gap-0.5 items-end h-3">
                    {[1,2,3].map(i => (
                      <div key={i} className="w-0.5 bg-anomaly-400 animate-bounce-sm rounded-full"
                        style={{ height: `${6 + i*3}px`, animationDelay: `${i*0.1}s` }} />
                    ))}
                  </div>
                )}
                <span className="text-[10px] text-white/40">{store.isPlaying ? 'Playing' : 'Paused'}</span>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* FTP Panel */}
      <div className="mx-3 mb-3">
        <FTPPanel />
      </div>
    </aside>
  )
}

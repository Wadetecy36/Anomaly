import React from 'react'
import { usePlayerStore } from '../store'
import { Minus, Square, X, Maximize2, Minimize2 } from 'lucide-react'
import { motion } from 'framer-motion'

interface TitleBarProps {
  isMaximized: boolean
  setIsMaximized: (v: boolean) => void
  title?: string
}

export const TitleBar: React.FC<TitleBarProps> = ({ isMaximized, setIsMaximized, title }) => {
  const isMac = navigator.platform.toLowerCase().includes('mac')

  return (
    <div className="flex items-center h-9 bg-[#0a0a12] border-b border-white/5 titlebar-drag select-none flex-shrink-0 z-50">
      {isMac ? (
        /*  macOS traffic lights handled by Electron's hiddenInset */
        <div className="w-20 flex-shrink-0 titlebar-no-drag" />
      ) : (
        /* Windows custom controls */
        <div className="flex items-center px-3 gap-1 flex-shrink-0">
          <div className="w-3 h-3 rounded-full bg-gradient-to-br from-anomaly-400 to-anomaly-600 opacity-70" />
        </div>
      )}

      <div className="flex-1 flex items-center justify-center">
        <span className="text-xs font-medium text-white/30 tracking-widest uppercase">
          {title ?? 'Anomaly'}
        </span>
      </div>

      {!isMac && (
        <div className="flex items-center titlebar-no-drag">
          <button
            onClick={() => window.electron?.window.minimize()}
            className="h-9 w-11 flex items-center justify-center text-white/40 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Minimize"
          >
            <Minus size={14} />
          </button>
          <button
            onClick={() => { window.electron?.window.maximize(); setIsMaximized(!isMaximized) }}
            className="h-9 w-11 flex items-center justify-center text-white/40 hover:text-white hover:bg-white/10 transition-colors"
            aria-label={isMaximized ? 'Restore' : 'Maximize'}
          >
            {isMaximized ? <Minimize2 size={12} /> : <Square size={11} />}
          </button>
          <button
            onClick={() => window.electron?.window.close()}
            className="h-9 w-11 flex items-center justify-center text-white/40 hover:text-white hover:bg-red-600 transition-colors"
            aria-label="Close"
          >
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  )
}

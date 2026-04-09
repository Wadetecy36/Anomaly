import React, { useState, useEffect, useCallback, useRef } from 'react'
import { MemoryRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Sidebar }   from './components/Sidebar'
import { TitleBar }  from './components/TitleBar'
import { Toast }     from './components/Toast'
import { MiniPlayer } from './components/MiniPlayer'
import { Home }      from './pages/Home'
import { Library }   from './pages/Library'
import { Player }    from './pages/Player'
import { Queue }     from './pages/Queue'
import { Settings }  from './pages/Settings'
import { useSettingsStore } from './store'

function App() {
  const settings        = useSettingsStore()
  const [isMaximized, setIsMaximized] = useState(false)

  // Apply theme to document
  useEffect(() => {
    const root = document.documentElement
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    const isDark = settings.theme === 'dark' || (settings.theme === 'system' && prefersDark)
    root.classList.toggle('dark', isDark)
    root.classList.toggle('light', !isDark)
  }, [settings.theme])

  // Listen for window maximize state
  useEffect(() => {
    window.electron?.window.onMaximized(setIsMaximized)
    window.electron?.window.isMaximized().then(setIsMaximized).catch(() => {})
  }, [])

  // Drag-and-drop global handler
  const handleDragOver = (e: React.DragEvent) => e.preventDefault()

  return (
    <Router>
      <div
        className="flex flex-col h-screen bg-[var(--bg-primary)] overflow-hidden"
        onDragOver={handleDragOver}
      >
        {/* Custom titlebar */}
        <TitleBar isMaximized={isMaximized} setIsMaximized={setIsMaximized} />

        {/* Main layout */}
        <div className="flex flex-1 overflow-hidden">
          <Sidebar />

          {/* Page content */}
          <main className="flex-1 flex overflow-hidden">
            <Routes>
              <Route path="/"         element={<Home />}     />
              <Route path="/library"  element={<Library />}  />
              <Route path="/player"   element={<Player />}   />
              <Route path="/queue"    element={<Queue />}    />
              <Route path="/settings" element={<Settings />} />
              <Route path="*"         element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>

        {/* Global overlays */}
        <Toast />
        <MiniPlayer />
      </div>
    </Router>
  )
}

export default App

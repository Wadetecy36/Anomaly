import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { useFTP } from '../hooks/useFTP'
import { Wifi, WifiOff, RefreshCw, Square, Copy, Smartphone, ChevronDown, ChevronUp } from 'lucide-react'
import { useToastStore } from '../store'

export const FTPPanel: React.FC = () => {
  const { status, restart, stop } = useFTP()
  const { addToast } = useToastStore()
  const [expanded, setExpanded] = useState(false)

  const ftpUrl = `ftp://${status.ip}:${status.port}`

  const copyUrl = () => {
    navigator.clipboard.writeText(ftpUrl)
    addToast({ message: 'FTP address copied!', type: 'success' })
  }

  return (
    <div className="glass-card p-4">
      {/* Header */}
      <div
        className="flex items-center justify-between cursor-pointer"
        onClick={() => setExpanded(v => !v)}
      >
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${status.running ? 'bg-green-400 animate-pulse' : 'bg-red-400'}`} />
          <span className="text-sm font-semibold text-white">
            FTP Streaming {status.running ? 'Active' : 'Inactive'}
          </span>
        </div>
        {expanded ? <ChevronUp size={16} className="text-white/40" /> : <ChevronDown size={16} className="text-white/40" />}
      </div>

      {expanded && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="mt-4 space-y-4"
        >
          {/* FTP URL */}
          {status.running && (
            <div>
              <p className="text-xs text-white/40 mb-1">Connect from your phone:</p>
              <div className="flex items-center gap-2">
                <code className="flex-1 text-xs bg-black/30 px-3 py-2 rounded-lg text-anomaly-300 font-mono">
                  {ftpUrl}
                </code>
                <button
                  onClick={copyUrl}
                  className="btn-icon w-8 h-8"
                  aria-label="Copy FTP URL"
                >
                  <Copy size={14} />
                </button>
              </div>
            </div>
          )}

          {/* QR Code */}
          {status.running && status.qrData && (
            <div className="flex flex-col items-center gap-2">
              <img src={status.qrData} alt="QR code for FTP connection" className="w-32 h-32 rounded-lg" />
              <p className="text-xs text-white/40 text-center">Scan with your phone to connect</p>
            </div>
          )}

          {/* Phone instructions */}
          <div className="bg-black/20 rounded-xl p-3 space-y-2">
            <div className="flex items-center gap-2 mb-2">
              <Smartphone size={14} className="text-anomaly-400" />
              <span className="text-xs font-semibold text-white/70">How to connect</span>
            </div>
            <p className="text-xs text-white/50 leading-relaxed">
              <span className="text-white/70 font-medium">Android:</span> Use ES File Explorer or Total Commander → Network → FTP → New Server
            </p>
            <p className="text-xs text-white/50 leading-relaxed">
              <span className="text-white/70 font-medium">iPhone:</span> Use FTPManager or Filezilla Mobile → Add connection
            </p>
            <p className="text-xs text-white/40 leading-relaxed">
              Upload any media file and it will automatically appear in your library.
            </p>
          </div>

          {/* Controls */}
          <div className="flex gap-2">
            <button
              className="btn-secondary text-xs flex-1"
              onClick={() => restart(status.port)}
              aria-label="Restart FTP server"
            >
              <RefreshCw size={12} />
              Restart
            </button>
            <button
              className="btn-secondary text-xs flex-1"
              onClick={stop}
              aria-label="Stop FTP server"
            >
              <Square size={12} />
              Stop
            </button>
          </div>
        </motion.div>
      )}
    </div>
  )
}

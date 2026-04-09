import React from 'react'
import { motion } from 'framer-motion'
import { usePlayerStore } from '../store'
import { X } from 'lucide-react'

const EQ_PRESETS: Record<string, number[]> = {
  flat:        [0,0,0,0,0,0,0,0,0,0],
  'Bass Boost':[-2,4,6,4,2,0,0,0,0,0],
  Classical:   [4,3,2,1,0,-1,-1,-1,-1,0],
  Rock:        [4,3,1,0,-1,1,3,4,3,2],
  Pop:         [-1,2,3,3,1,-1,-1,0,1,1],
  Jazz:        [2,2,1,2,0,0,-1,-1,0,1],
  Electronic:  [5,4,2,0,-2,0,2,3,4,4],
  Vocal:       [-2,0,2,3,3,2,2,1,0,-1],
  Dance:       [6,5,2,0,-2,0,2,4,5,6],
}

const BAND_LABELS = ['32','64','125','250','500','1k','2k','4k','8k','16k']

interface EqualizerProps {
  onClose: () => void
}

export const Equalizer: React.FC<EqualizerProps> = ({ onClose }) => {
  const store = usePlayerStore()

  const applyPreset = (name: string) => {
    store.setEqPreset(name)
    store.setEqBands([...EQ_PRESETS[name]])
  }

  return (
    <motion.div
      className="glass rounded-2xl p-5 w-96 shadow-card-hover"
      initial={{ opacity: 0, y: 10, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 10, scale: 0.97 }}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-sm text-white">Equalizer</h3>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-white/60 cursor-pointer">
            <input
              type="checkbox"
              checked={store.eqEnabled}
              onChange={e => store.setEqEnabled(e.target.checked)}
              className="accent-anomaly-400"
            />
            Enable
          </label>
          <button onClick={onClose} className="btn-icon w-7 h-7" aria-label="Close equalizer">
            <X size={14} />
          </button>
        </div>
      </div>

      {/* Preset buttons */}
      <div className="flex flex-wrap gap-1.5 mb-4">
        {Object.keys(EQ_PRESETS).map(name => (
          <button
            key={name}
            onClick={() => applyPreset(name)}
            className={`px-2.5 py-1 text-xs rounded-lg transition-colors ${
              store.eqPreset === name
                ? 'bg-anomaly-500/30 text-anomaly-300 border border-anomaly-500/40'
                : 'bg-white/6 text-white/60 hover:bg-white/10 hover:text-white'
            }`}
          >
            {name}
          </button>
        ))}
      </div>

      {/* Bands */}
      <div className="flex items-end justify-between gap-2 h-[120px]">
        {store.eqBands.map((gain, i) => (
          <div key={i} className="flex flex-col items-center gap-1 flex-1">
            <input
              type="range"
              className="eq-bar"
              min={-12}
              max={12}
              step={0.5}
              value={gain}
              onChange={e => {
                const bands = [...store.eqBands]
                bands[i] = Number(e.target.value)
                store.setEqBands(bands)
                store.setEqPreset('custom')
              }}
              aria-label={`${BAND_LABELS[i]}Hz band`}
              disabled={!store.eqEnabled}
            />
            <span className="text-[9px] text-white/40">{BAND_LABELS[i]}</span>
          </div>
        ))}
      </div>

      <div className="flex justify-between text-[10px] text-white/30 mt-2 px-1">
        <span>-12 dB</span>
        <span>0</span>
        <span>+12 dB</span>
      </div>
    </motion.div>
  )
}

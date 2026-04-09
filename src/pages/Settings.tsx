import React, { useState, useEffect } from 'react'
import { useSettingsStore } from '../store'
import { useFTP } from '../hooks/useFTP'
import { motion } from 'framer-motion'
import {
  Sun, Moon, Monitor, Wifi, WifiOff, Key, Palette, HardDrive,
  Volume2, Subtitles, Cpu, RefreshCw, ChevronRight
} from 'lucide-react'

const Section: React.FC<{ icon: React.ReactNode; title: string; children: React.ReactNode }> = ({ icon, title, children }) => (
  <div className="glass-card p-5 space-y-4">
    <div className="flex items-center gap-2 pb-2 border-b border-white/5">
      <div className="text-anomaly-400">{icon}</div>
      <h2 className="font-semibold text-sm text-white">{title}</h2>
    </div>
    {children}
  </div>
)

const Row: React.FC<{ label: string; description?: string; children: React.ReactNode }> = ({ label, description, children }) => (
  <div className="flex items-center justify-between gap-4">
    <div className="flex-1 min-w-0">
      <p className="text-sm text-white/80">{label}</p>
      {description && <p className="text-xs text-white/40 mt-0.5">{description}</p>}
    </div>
    <div className="flex-shrink-0">{children}</div>
  </div>
)

const Toggle: React.FC<{ checked: boolean; onChange: (v: boolean) => void; id: string }> = ({ checked, onChange, id }) => (
  <button
    id={id}
    role="switch"
    aria-checked={checked}
    onClick={() => onChange(!checked)}
    className={`relative w-10 h-5 rounded-full transition-colors ${checked ? 'bg-anomaly-500' : 'bg-white/15'}`}
  >
    <div className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${checked ? 'translate-x-5' : ''}`} />
  </button>
)

const SHORTCUT_LABELS: Record<string, string> = {
  'Space':        'Play / Pause',
  'ArrowLeft':    'Seek −10s',
  'ArrowRight':   'Seek +10s',
  'ArrowUp':      'Volume +5%',
  'ArrowDown':    'Volume −5%',
  'KeyF':         'Fullscreen',
  'KeyM':         'Mute',
  'KeyS':         'Cycle subtitles',
  'KeyA':         'Cycle audio tracks',
  'BracketLeft':  'Speed down',
  'BracketRight': 'Speed up',
  'KeyL':         'A-B loop',
  'KeyO':         'Open file (Ctrl)',
}

export const Settings: React.FC = () => {
  const settings = useSettingsStore()
  const { status, restart, stop } = useFTP()
  const [ftpPort, setFtpPort] = useState(String(settings.ftpPort))
  const [activeTab, setActiveTab] = useState<'general'|'subtitles'|'network'|'keybinds'>('general')

  const tabs = [
    { id: 'general',   label: 'General'    },
    { id: 'subtitles', label: 'Subtitles'  },
    { id: 'network',   label: 'Network'    },
    { id: 'keybinds',  label: 'Keybinds'  },
  ] as const

  return (
    <div className="flex-1 overflow-hidden flex flex-col">
      <div className="px-6 py-4 border-b border-white/5 flex-shrink-0">
        <h1 className="font-bold text-xl text-white">Settings</h1>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Tabs */}
        <div className="w-44 flex-shrink-0 p-3 border-r border-white/5 space-y-0.5">
          {tabs.map(t => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                activeTab === t.id ? 'bg-anomaly-500/20 text-anomaly-300 font-medium' : 'text-white/50 hover:text-white hover:bg-white/5'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {activeTab === 'general' && (
            <>
              <Section icon={<Palette size={16} />} title="Appearance">
                <Row label="Theme" description="Controls the application color scheme">
                  <div className="flex gap-1 bg-white/5 rounded-lg p-0.5">
                    {(['dark','light','system'] as const).map(t => (
                      <button
                        key={t}
                        onClick={() => settings.setSetting('theme', t)}
                        className={`px-3 py-1 text-xs rounded-md capitalize transition-colors ${
                          settings.theme === t ? 'bg-anomaly-500/30 text-anomaly-300' : 'text-white/50 hover:text-white'
                        }`}
                        aria-label={`Set ${t} theme`}
                      >
                        {t === 'dark' ? <Moon size={12} /> : t === 'light' ? <Sun size={12} /> : <Monitor size={12} />}
                      </button>
                    ))}
                  </div>
                </Row>
              </Section>

              <Section icon={<Cpu size={16} />} title="Performance">
                <Row label="Hardware Acceleration" description="Use GPU for video decoding (requires restart)">
                  <Toggle id="hw-accel" checked={settings.hardwareAccel} onChange={v => settings.setSetting('hardwareAccel', v)} />
                </Row>
                <Row label="Default Volume" description="Starting volume for new playback sessions">
                  <input
                    type="range" min={0} max={100}
                    value={settings.volume}
                    onChange={e => settings.setSetting('volume', Number(e.target.value))}
                    className="w-28 scrubber"
                    aria-label="Default volume"
                  />
                  <span className="ml-2 text-xs text-white/40 font-mono">{settings.volume}%</span>
                </Row>
              </Section>
            </>
          )}

          {activeTab === 'subtitles' && (
            <Section icon={<Subtitles size={16} />} title="Subtitles">
              <Row label="Font Size" description="Size of subtitle text">
                <div className="flex items-center gap-3">
                  <input
                    type="range" min={12} max={48}
                    value={settings.subtitleFontSize}
                    onChange={e => settings.setSetting('subtitleFontSize', Number(e.target.value))}
                    className="w-28 scrubber"
                    aria-label="Subtitle font size"
                  />
                  <span className="text-xs text-white/40 font-mono">{settings.subtitleFontSize}px</span>
                </div>
              </Row>
              <Row label="Color" description="Subtitle text color">
                <input
                  type="color"
                  value={settings.subtitleColor}
                  onChange={e => settings.setSetting('subtitleColor', e.target.value)}
                  className="w-8 h-8 rounded cursor-pointer bg-transparent border border-white/10"
                  aria-label="Subtitle color"
                />
              </Row>
              <Row label="Offset (seconds)" description="Delay or advance subtitle timing">
                <div className="flex items-center gap-2">
                  <input
                    type="number" step={0.1}
                    value={settings.subtitleOffset}
                    onChange={e => settings.setSetting('subtitleOffset', Number(e.target.value))}
                    className="input text-xs w-20 h-8 text-center"
                    aria-label="Subtitle time offset"
                  />
                </div>
              </Row>
            </Section>
          )}

          {activeTab === 'network' && (
            <Section icon={<Wifi size={16} />} title="FTP Streaming">
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${status.running ? 'bg-green-400 animate-pulse' : 'bg-red-400'}`} />
                <span className="text-sm text-white/60">{status.running ? `Running on port ${status.port}` : 'Stopped'}</span>
              </div>
              {status.running && (
                <Row label="Server Address" description="Connect from your phone">
                  <code className="text-xs bg-black/30 px-2 py-1 rounded font-mono text-anomaly-300">
                    ftp://{status.ip}:{status.port}
                  </code>
                </Row>
              )}
              <Row label="FTP Port" description="TCP port for the FTP server (default: 2121)">
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={ftpPort}
                    onChange={e => setFtpPort(e.target.value)}
                    className="input text-sm w-24 h-8 text-center"
                    min={1024} max={65535}
                    aria-label="FTP port"
                  />
                  <button
                    className="btn-secondary text-xs px-3 h-8 gap-1"
                    onClick={() => restart(Number(ftpPort))}
                    aria-label="Apply FTP port"
                  >
                    <RefreshCw size={12} />
                    Apply
                  </button>
                </div>
              </Row>
              <Row label="Enable FTP" description="Toggle the wireless streaming server">
                <Toggle
                  id="ftp-enabled"
                  checked={status.running}
                  onChange={v => v ? restart(Number(ftpPort)) : stop()}
                />
              </Row>
              {status.running && (
                <Row label="Upload Directory" description="Where received files are stored">
                  <code className="text-xs bg-black/30 px-2 py-1 rounded font-mono text-white/50 max-w-48 truncate block">
                    {status.uploadDir}
                  </code>
                </Row>
              )}
            </Section>
          )}

          {activeTab === 'keybinds' && (
            <Section icon={<Key size={16} />} title="Keyboard Shortcuts">
              <div className="space-y-2">
                {Object.entries(SHORTCUT_LABELS).map(([key, label]) => (
                  <div key={key} className="flex items-center justify-between py-1.5 border-b border-white/5">
                    <span className="text-sm text-white/70">{label}</span>
                    <kbd className="px-2 py-0.5 bg-white/8 border border-white/12 rounded-md text-xs font-mono text-white/60">
                      {key.replace('Key','').replace('Arrow','↑↓ ')}
                    </kbd>
                  </div>
                ))}
              </div>
            </Section>
          )}
        </div>
      </div>
    </div>
  )
}

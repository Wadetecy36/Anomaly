import { create } from 'zustand'
import type { MediaItem, Playlist } from '../types/global'

// ─── Player State ─────────────────────────────────────────────────────────────
export interface PlayerState {
  currentFile:    string | null
  currentItem:    MediaItem | null
  isPlaying:      boolean
  duration:       number
  currentTime:    number
  volume:         number
  muted:          boolean
  speed:          number
  isFullscreen:   boolean
  isMiniPlayer:   boolean
  loopMode:       'none' | 'one' | 'all'
  shuffleMode:    boolean
  abLoop:         { a: number | null; b: number | null }
  activeSubtitle: number  // -1 = off
  activeAudio:    number
  queue:          MediaItem[]
  queueIndex:     number
  // EQ
  eqEnabled:      boolean
  eqBands:        number[]
  eqPreset:       string
  // UI
  showControls:   boolean
}

interface PlayerActions {
  setCurrentFile:    (file: string | null, item?: MediaItem | null) => void
  setIsPlaying:      (v: boolean) => void
  setDuration:       (v: number) => void
  setCurrentTime:    (v: number) => void
  setVolume:         (v: number) => void
  setMuted:          (v: boolean) => void
  setSpeed:          (v: number) => void
  setFullscreen:     (v: boolean) => void
  setMiniPlayer:     (v: boolean) => void
  setLoopMode:       (v: 'none' | 'one' | 'all') => void
  toggleShuffle:     () => void
  setABLoop:         (a: number | null, b: number | null) => void
  setActiveSubtitle: (v: number) => void
  setActiveAudio:    (v: number) => void
  setQueue:          (items: MediaItem[], index?: number) => void
  nextTrack:         () => void
  prevTrack:         () => void
  setEqEnabled:      (v: boolean) => void
  setEqBands:        (bands: number[]) => void
  setEqPreset:       (preset: string) => void
  setShowControls:   (v: boolean) => void
}

export const usePlayerStore = create<PlayerState & PlayerActions>((set, get) => ({
  currentFile:    null,
  currentItem:    null,
  isPlaying:      false,
  duration:       0,
  currentTime:    0,
  volume:         80,
  muted:          false,
  speed:          1,
  isFullscreen:   false,
  isMiniPlayer:   false,
  loopMode:       'none',
  shuffleMode:    false,
  abLoop:         { a: null, b: null },
  activeSubtitle: -1,
  activeAudio:    0,
  queue:          [],
  queueIndex:     0,
  eqEnabled:      false,
  eqBands:        [0,0,0,0,0,0,0,0,0,0],
  eqPreset:       'flat',
  showControls:   true,

  setCurrentFile:    (file, item) => set({ currentFile: file, currentItem: item ?? null, currentTime: 0 }),
  setIsPlaying:      (v) => set({ isPlaying: v }),
  setDuration:       (v) => set({ duration: v }),
  setCurrentTime:    (v) => set({ currentTime: v }),
  setVolume:         (v) => set({ volume: Math.max(0, Math.min(100, v)) }),
  setMuted:          (v) => set({ muted: v }),
  setSpeed:          (v) => set({ speed: v }),
  setFullscreen:     (v) => set({ isFullscreen: v }),
  setMiniPlayer:     (v) => set({ isMiniPlayer: v }),
  setLoopMode:       (v) => set({ loopMode: v }),
  toggleShuffle:     ()  => set(s => ({ shuffleMode: !s.shuffleMode })),
  setABLoop:         (a, b) => set({ abLoop: { a, b } }),
  setActiveSubtitle: (v) => set({ activeSubtitle: v }),
  setActiveAudio:    (v) => set({ activeAudio: v }),
  setQueue: (items, index = 0) => set({ queue: items, queueIndex: index }),
  nextTrack: () => {
    const { queue, queueIndex, shuffleMode, loopMode } = get()
    if (!queue.length) return
    let next = queueIndex + 1
    if (shuffleMode) next = Math.floor(Math.random() * queue.length)
    else if (next >= queue.length) next = loopMode === 'all' ? 0 : queueIndex
    const item = queue[next]
    set({ queueIndex: next, currentFile: item.file_path, currentItem: item, currentTime: 0 })
  },
  prevTrack: () => {
    const { queue, queueIndex } = get()
    if (!queue.length) return
    const prev = Math.max(0, queueIndex - 1)
    const item = queue[prev]
    set({ queueIndex: prev, currentFile: item.file_path, currentItem: item, currentTime: 0 })
  },
  setEqEnabled:  (v) => set({ eqEnabled: v }),
  setEqBands:    (bands) => set({ eqBands: bands }),
  setEqPreset:   (preset) => set({ eqPreset: preset }),
  setShowControls: (v) => set({ showControls: v }),
}))

// ─── Library State ────────────────────────────────────────────────────────────
interface LibraryState {
  items:      MediaItem[]
  playlists:  Playlist[]
  loading:    boolean
  filter:     { type: string; search: string; sort: string }
  viewMode:   'grid' | 'list'
}
interface LibraryActions {
  setItems:     (items: MediaItem[]) => void
  setPlaylists: (pl: Playlist[])    => void
  setLoading:   (v: boolean)        => void
  setFilter:    (f: Partial<LibraryState['filter']>) => void
  setViewMode:  (m: 'grid' | 'list') => void
}

export const useLibraryStore = create<LibraryState & LibraryActions>((set) => ({
  items:     [],
  playlists: [],
  loading:   false,
  filter:    { type: 'all', search: '', sort: 'date' },
  viewMode:  'grid',

  setItems:     (items) => set({ items }),
  setPlaylists: (pl)    => set({ playlists: pl }),
  setLoading:   (v)     => set({ loading: v }),
  setFilter:    (f)     => set(s => ({ filter: { ...s.filter, ...f } })),
  setViewMode:  (m)     => set({ viewMode: m }),
}))

// ─── Settings State ───────────────────────────────────────────────────────────
interface SettingsState {
  theme:           'dark' | 'light' | 'system'
  ftpPort:         number
  ftpEnabled:      boolean
  ftpPassword:     string
  subtitleFontSize: number
  subtitleColor:   string
  subtitleOffset:  number
  hardwareAccel:   boolean
  volume:          number
  keybinds:        Record<string, string>
}
interface SettingsActions {
  setSetting: <K extends keyof SettingsState>(key: K, value: SettingsState[K]) => void
}

export const useSettingsStore = create<SettingsState & SettingsActions>((set) => ({
  theme:           'dark',
  ftpPort:         2121,
  ftpEnabled:      true,
  ftpPassword:     '',
  subtitleFontSize: 22,
  subtitleColor:   '#ffffff',
  subtitleOffset:  0,
  hardwareAccel:   true,
  volume:          80,
  keybinds:        {},
  setSetting: (key, value) => set(s => ({ ...s, [key]: value })),
}))

// ─── Toast State ──────────────────────────────────────────────────────────────
export interface Toast {
  id:      string
  message: string
  type:    'info' | 'success' | 'error' | 'warning'
  action?: { label: string; onClick: () => void }
}
interface ToastState {
  toasts: Toast[]
}
interface ToastActions {
  addToast:    (t: Omit<Toast, 'id'>) => void
  removeToast: (id: string) => void
}

export const useToastStore = create<ToastState & ToastActions>((set) => ({
  toasts: [],
  addToast: (t) => {
    const id = `toast_${Date.now()}_${Math.random()}`
    set(s => ({ toasts: [...s.toasts, { ...t, id }] }))
    setTimeout(() => {
      set(s => ({ toasts: s.toasts.filter(x => x.id !== id) }))
    }, 5000)
  },
  removeToast: (id) => set(s => ({ toasts: s.toasts.filter(t => t.id !== id) })),
}))

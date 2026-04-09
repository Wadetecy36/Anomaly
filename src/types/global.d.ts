// Global type declarations for the Electron contextBridge API
export interface MediaItem {
  id: string
  title: string
  file_path: string
  type: 'video' | 'audio'
  duration: number
  thumbnail: string | null
  added_at: string
  last_played: string | null
  last_position: number
  play_count: number
  size: number
  subtitle_tracks: string // JSON array
  audio_tracks: string    // JSON array
  chapters: string        // JSON array
  metadata: string        // JSON object
}

export interface Playlist {
  id: string
  name: string
  created_at: string
  thumbnail: string | null
  items: MediaItem[]
}

export interface FTPStatus {
  running: boolean
  port: number
  ip: string
  qrData: string
  uploadDir: string
}

export interface SubtitleTrack {
  index: number
  language: string
  title: string
}

export interface AudioTrack {
  index: number
  language: string
  title: string
  codec: string
}

export interface Chapter {
  title: string
  start: number
  end: number
}

declare global {
  interface Window {
    electron: {
      window: {
        minimize:       () => Promise<void>
        maximize:       () => Promise<void>
        close:          () => Promise<void>
        isMaximized:    () => Promise<boolean>
        setAlwaysOnTop: (flag: boolean) => Promise<void>
        onMaximized:    (cb: (val: boolean) => void) => void
      }
      dialog: {
        openFile:   () => Promise<string[]>
        openFolder: () => Promise<string | null>
      }
      fs: {
        readDir:        (p: string) => Promise<Array<{ name: string; path: string; isDirectory: boolean }>>
        fileExists:     (p: string) => Promise<boolean>
        getAppDataPath: () => Promise<string>
      }
      shell: {
        openExternal:     (url: string)  => Promise<void>
        showItemInFolder: (path: string) => Promise<void>
      }
      db: {
        getLibrary:      (filters?: { type?: string; search?: string; sort?: string }) => Promise<MediaItem[]>
        addMediaItem:    (item: Record<string, unknown>) => Promise<void>
        updatePlayback:  (filePath: string, position: number) => Promise<void>
        getHistory:      (limit?: number) => Promise<MediaItem[]>
        getPlaylists:    () => Promise<Playlist[]>
        createPlaylist:  (name: string)   => Promise<string>
        addToPlaylist:   (playlistId: string, mediaId: string) => Promise<void>
        deletePlaylist:  (id: string)     => Promise<void>
        getSetting:      (key: string)    => Promise<unknown>
        setSetting:      (key: string, value: unknown) => Promise<void>
        removeMediaItem: (id: string)     => Promise<void>
      }
      ftp: {
        getStatus: ()                   => Promise<FTPStatus>
        restart:   (port: number)       => Promise<FTPStatus>
        stop:      ()                   => Promise<FTPStatus>
        onNewFile: (cb: (filename: string) => void) => () => void
      }
    }
  }
}

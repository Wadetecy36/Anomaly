import { contextBridge, ipcRenderer } from 'electron'

const api = {
  // Window controls
  window: {
    minimize:       () => ipcRenderer.invoke('window:minimize'),
    maximize:       () => ipcRenderer.invoke('window:maximize'),
    close:          () => ipcRenderer.invoke('window:close'),
    isMaximized:    () => ipcRenderer.invoke('window:isMaximized'),
    setAlwaysOnTop: (flag: boolean) => ipcRenderer.invoke('window:setAlwaysOnTop', flag),
    onMaximized:    (cb: (val: boolean) => void) => {
      ipcRenderer.on('window:maximized', (_e, val) => cb(val))
    },
  },

  // File dialogs
  dialog: {
    openFile:   () => ipcRenderer.invoke('dialog:openFile'),
    openFolder: () => ipcRenderer.invoke('dialog:openFolder'),
  },

  // File system
  fs: {
    readDir:        (p: string) => ipcRenderer.invoke('fs:readDir', p),
    fileExists:     (p: string) => ipcRenderer.invoke('fs:fileExists', p),
    getAppDataPath: ()          => ipcRenderer.invoke('fs:getAppDataPath'),
  },

  shell: {
    openExternal:      (url: string)  => ipcRenderer.invoke('shell:openExternal', url),
    showItemInFolder:  (path: string) => ipcRenderer.invoke('shell:showItemInFolder', path),
  },

  // Database
  db: {
    getLibrary:      (filters?: { type?: string; search?: string; sort?: string }) =>
                       ipcRenderer.invoke('db:getLibrary', filters),
    addMediaItem:    (item: Record<string, unknown>) => ipcRenderer.invoke('db:addMediaItem', item),
    updatePlayback:  (filePath: string, position: number) => ipcRenderer.invoke('db:updatePlayback', filePath, position),
    getHistory:      (limit?: number) => ipcRenderer.invoke('db:getHistory', limit),
    getPlaylists:    () => ipcRenderer.invoke('db:getPlaylists'),
    createPlaylist:  (name: string)   => ipcRenderer.invoke('db:createPlaylist', name),
    addToPlaylist:   (playlistId: string, mediaId: string) => ipcRenderer.invoke('db:addToPlaylist', playlistId, mediaId),
    deletePlaylist:  (id: string)     => ipcRenderer.invoke('db:deletePlaylist', id),
    getSetting:      (key: string)    => ipcRenderer.invoke('db:getSetting', key),
    setSetting:      (key: string, value: unknown) => ipcRenderer.invoke('db:setSetting', key, value),
    removeMediaItem: (id: string)     => ipcRenderer.invoke('db:removeMediaItem', id),
  },

  // FTP
  ftp: {
    getStatus: ()                    => ipcRenderer.invoke('ftp:getStatus'),
    restart:   (port: number)        => ipcRenderer.invoke('ftp:restart', port),
    stop:      ()                    => ipcRenderer.invoke('ftp:stop'),
    // FTP events from main
    onNewFile: (cb: (filename: string) => void) => {
      ipcRenderer.on('ftp:newFile', (_e, filename) => cb(filename))
      return () => ipcRenderer.removeAllListeners('ftp:newFile')
    },
  },
}

contextBridge.exposeInMainWorld('electron', api)

export type ElectronAPI = typeof api

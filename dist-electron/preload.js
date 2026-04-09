import { contextBridge, ipcRenderer } from "electron";
const api = {
  // Window controls
  window: {
    minimize: () => ipcRenderer.invoke("window:minimize"),
    maximize: () => ipcRenderer.invoke("window:maximize"),
    close: () => ipcRenderer.invoke("window:close"),
    isMaximized: () => ipcRenderer.invoke("window:isMaximized"),
    setAlwaysOnTop: (flag) => ipcRenderer.invoke("window:setAlwaysOnTop", flag),
    onMaximized: (cb) => {
      ipcRenderer.on("window:maximized", (_e, val) => cb(val));
    }
  },
  // File dialogs
  dialog: {
    openFile: () => ipcRenderer.invoke("dialog:openFile"),
    openFolder: () => ipcRenderer.invoke("dialog:openFolder")
  },
  // File system
  fs: {
    readDir: (p) => ipcRenderer.invoke("fs:readDir", p),
    fileExists: (p) => ipcRenderer.invoke("fs:fileExists", p),
    getAppDataPath: () => ipcRenderer.invoke("fs:getAppDataPath")
  },
  shell: {
    openExternal: (url) => ipcRenderer.invoke("shell:openExternal", url),
    showItemInFolder: (path) => ipcRenderer.invoke("shell:showItemInFolder", path)
  },
  // Database
  db: {
    getLibrary: (filters) => ipcRenderer.invoke("db:getLibrary", filters),
    addMediaItem: (item) => ipcRenderer.invoke("db:addMediaItem", item),
    updatePlayback: (filePath, position) => ipcRenderer.invoke("db:updatePlayback", filePath, position),
    getHistory: (limit) => ipcRenderer.invoke("db:getHistory", limit),
    getPlaylists: () => ipcRenderer.invoke("db:getPlaylists"),
    createPlaylist: (name) => ipcRenderer.invoke("db:createPlaylist", name),
    addToPlaylist: (playlistId, mediaId) => ipcRenderer.invoke("db:addToPlaylist", playlistId, mediaId),
    deletePlaylist: (id) => ipcRenderer.invoke("db:deletePlaylist", id),
    getSetting: (key) => ipcRenderer.invoke("db:getSetting", key),
    setSetting: (key, value) => ipcRenderer.invoke("db:setSetting", key, value),
    removeMediaItem: (id) => ipcRenderer.invoke("db:removeMediaItem", id)
  },
  // FTP
  ftp: {
    getStatus: () => ipcRenderer.invoke("ftp:getStatus"),
    restart: (port) => ipcRenderer.invoke("ftp:restart", port),
    stop: () => ipcRenderer.invoke("ftp:stop"),
    // FTP events from main
    onNewFile: (cb) => {
      ipcRenderer.on("ftp:newFile", (_e, filename) => cb(filename));
      return () => ipcRenderer.removeAllListeners("ftp:newFile");
    }
  }
};
contextBridge.exposeInMainWorld("electron", api);

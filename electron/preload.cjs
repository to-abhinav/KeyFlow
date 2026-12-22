const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('keyflowAPI', {
  isElectron: true,
  getDbInfo: () => ipcRenderer.invoke('db:info'),
  listSessions: (filter) => ipcRenderer.invoke('sessions:list', filter),
  saveSession: (session) => ipcRenderer.invoke('sessions:save', session),
  deleteSession: (id) => ipcRenderer.invoke('sessions:delete', id),
  clearSessions: () => ipcRenderer.invoke('sessions:clear'),
  listCustomPages: () => ipcRenderer.invoke('pages:list'),
  saveCustomPage: (page) => ipcRenderer.invoke('pages:save', page),
  deleteCustomPage: (dbId) => ipcRenderer.invoke('pages:delete', dbId),
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (partial) => ipcRenderer.invoke('settings:save', partial),
  setTitleBarTheme: (theme) => ipcRenderer.invoke('window:setTitleBarTheme', theme),
  showDbInFolder: () => ipcRenderer.invoke('db:showInFolder'),
});

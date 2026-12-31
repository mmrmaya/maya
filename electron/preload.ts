import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  isElectron: true,
  loadDb: (): Promise<number[] | null> => ipcRenderer.invoke('db:load'),
  saveDb: (data: number[]): Promise<boolean> => ipcRenderer.invoke('db:save', data),
  saveMedia: (fileName: string, base64Data: string): Promise<string> =>
    ipcRenderer.invoke('media:save', fileName, base64Data),
  loadMedia: (fileName: string): Promise<string | null> =>
    ipcRenderer.invoke('media:load', fileName),
  setMiniMode: (enabled: boolean): Promise<boolean> =>
    ipcRenderer.invoke('window:setMiniMode', enabled),
  windowClose: (): Promise<void> => ipcRenderer.invoke('window:close'),
  windowMinimize: (): Promise<void> => ipcRenderer.invoke('window:minimize'),
  windowToggleMaximize: (): Promise<boolean> => ipcRenderer.invoke('window:toggleMaximize'),
});

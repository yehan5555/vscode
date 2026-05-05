import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('electronAPI', {
  readFile: (filePath: string) => ipcRenderer.invoke('read-file', filePath),
  writeFile: (filePath: string, content: string) => ipcRenderer.invoke('write-file', filePath, content),
  readDir: (dirPath: string) => ipcRenderer.invoke('read-dir', dirPath),
  createFile: (dirPath: string, name: string) => ipcRenderer.invoke('create-file', dirPath, name),
  createFolder: (dirPath: string, name: string) => ipcRenderer.invoke('create-folder', dirPath, name),
  deleteItem: (itemPath: string) => ipcRenderer.invoke('delete-item', itemPath),
  renameItem: (oldPath: string, newName: string) => ipcRenderer.invoke('rename-item', oldPath, newName),
  moveItem: (srcPath: string, destDir: string) => ipcRenderer.invoke('move-item', srcPath, destDir),
  openFolderDialog: () => ipcRenderer.invoke('open-folder-dialog'),
  getFileInfo: (filePath: string) => ipcRenderer.invoke('get-file-info', filePath),
  onMenuAction: (callback: (action: string) => void) => {
    const handler = (_event: any, action: string) => callback(action)
    ipcRenderer.on('menu-action', handler)
    return () => ipcRenderer.removeListener('menu-action', handler)
  },
  // Terminal APIs
  terminalCreate: (cwd?: string) => ipcRenderer.invoke('terminal:create', cwd),
  terminalInput: (id: number, data: string) => ipcRenderer.send('terminal:input', id, data),
  terminalResize: (id: number, cols: number, rows: number) => ipcRenderer.send('terminal:resize', id, cols, rows),
  terminalKill: (id: number) => ipcRenderer.send('terminal:kill', id),
  onTerminalOutput: (callback: (id: number, data: string) => void) => {
    const handler = (_event: any, id: number, data: string) => callback(id, data)
    ipcRenderer.on('terminal:output', handler)
    return () => ipcRenderer.removeListener('terminal:output', handler)
  },
  onTerminalExit: (callback: (id: number) => void) => {
    const handler = (_event: any, id: number) => callback(id)
    ipcRenderer.on('terminal:exit', handler)
    return () => ipcRenderer.removeListener('terminal:exit', handler)
  },
})

export interface FileEntry {
  name: string
  path: string
  isDirectory: boolean
  children?: FileEntry[]
}

export interface Tab {
  id: string
  filePath: string
  fileName: string
  content: string
  originalContent: string
  language: string
  isDirty: boolean
}

export interface CursorPosition {
  line: number
  column: number
}

export interface TerminalInstance {
  id: number
  name: string
}

declare global {
  interface Window {
    electronAPI: {
      readFile: (filePath: string) => Promise<{ success: boolean; content?: string; error?: string }>
      writeFile: (filePath: string, content: string) => Promise<{ success: boolean; error?: string }>
      readDir: (dirPath: string) => Promise<{ success: boolean; entries?: FileEntry[]; error?: string }>
      createFile: (dirPath: string, name: string) => Promise<{ success: boolean; path?: string; error?: string }>
      createFolder: (dirPath: string, name: string) => Promise<{ success: boolean; error?: string }>
      deleteItem: (itemPath: string) => Promise<{ success: boolean; error?: string }>
      renameItem: (oldPath: string, newName: string) => Promise<{ success: boolean; newPath?: string; error?: string }>
      moveItem: (srcPath: string, destDir: string) => Promise<{ success: boolean; newPath?: string; error?: string }>
      openFolderDialog: () => Promise<{ success: boolean; path?: string; error?: string }>
      getFileInfo: (filePath: string) => Promise<{ success: boolean; size?: number; modified?: string; error?: string }>
      onMenuAction: (callback: (action: string) => void) => () => void
      // Terminal APIs
      terminalCreate: (cwd?: string) => Promise<number>
      terminalInput: (id: number, data: string) => void
      terminalResize: (id: number, cols: number, rows: number) => void
      terminalKill: (id: number) => void
      onTerminalOutput: (callback: (id: number, data: string) => void) => () => void
      onTerminalExit: (callback: (id: number) => void) => () => void
    }
  }
}

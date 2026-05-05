import { create } from 'zustand'
import type { FileEntry, Tab, CursorPosition, TerminalInstance } from '../types'

const getLanguageFromExtension = (filename: string): string => {
  const ext = filename.split('.').pop()?.toLowerCase() || ''
  const map: Record<string, string> = {
    js: 'javascript', jsx: 'javascript', ts: 'typescript', tsx: 'typescript',
    py: 'python', html: 'html', htm: 'html', css: 'css', scss: 'scss',
    json: 'json', md: 'markdown', yaml: 'yaml', yml: 'yaml',
    xml: 'xml', sql: 'sql', sh: 'shell', bash: 'shell',
    go: 'go', rs: 'rust', java: 'java', c: 'c', cpp: 'cpp',
    h: 'c', hpp: 'cpp', rb: 'ruby', php: 'php', swift: 'swift',
    kt: 'kotlin', r: 'r', lua: 'lua', dart: 'dart', vue: 'vue',
  }
  return map[ext] || 'plaintext'
}

interface EditorStore {
  rootPath: string | null
  fileTree: FileEntry[]
  tabs: Tab[]
  activeTabId: string | null
  cursorPosition: CursorPosition
  fileTreeVisible: boolean
  expandedDirs: Set<string>
  // Terminal state
  terminalVisible: boolean
  terminalPanelHeight: number
  terminals: TerminalInstance[]
  activeTerminalId: number | null
  terminalActiveTab: 'terminal' | 'problems' | 'output'

  setRootPath: (path: string | null) => void
  setFileTree: (tree: FileEntry[]) => void
  openFile: (filePath: string, fileName: string, content: string) => void
  closeTab: (tabId: string) => void
  setActiveTab: (tabId: string) => void
  updateTabContent: (tabId: string, content: string) => void
  saveTab: (tabId: string) => void
  setCursorPosition: (pos: CursorPosition) => void
  toggleFileTree: () => void
  toggleDir: (path: string) => void
  refreshFileTree: () => void
  // Terminal actions
  toggleTerminal: () => void
  setTerminalPanelHeight: (height: number) => void
  addTerminal: (terminal: TerminalInstance) => void
  removeTerminal: (id: number) => void
  setActiveTerminal: (id: number) => void
  setTerminalActiveTab: (tab: 'terminal' | 'problems' | 'output') => void
}

export const useStore = create<EditorStore>((set, get) => ({
  rootPath: null,
  fileTree: [],
  tabs: [],
  activeTabId: null,
  cursorPosition: { line: 1, column: 1 },
  fileTreeVisible: true,
  expandedDirs: new Set<string>(),
  // Terminal state
  terminalVisible: false,
  terminalPanelHeight: 200,
  terminals: [],
  activeTerminalId: null,
  terminalActiveTab: 'terminal',

  setRootPath: (path) => set({ rootPath: path }),

  setFileTree: (tree) => set({ fileTree: tree }),

  openFile: (filePath, fileName, content) => {
    const { tabs } = get()
    const existingTab = tabs.find(t => t.filePath === filePath)
    if (existingTab) {
      set({ activeTabId: existingTab.id })
      return
    }
    const tab: Tab = {
      id: `${filePath}-${Date.now()}`,
      filePath,
      fileName,
      content,
      originalContent: content,
      language: getLanguageFromExtension(fileName),
      isDirty: false,
    }
    set({ tabs: [...tabs, tab], activeTabId: tab.id })
  },

  closeTab: (tabId) => {
    const { tabs, activeTabId } = get()
    const newTabs = tabs.filter(t => t.id !== tabId)
    let newActiveId = activeTabId
    if (activeTabId === tabId) {
      const idx = tabs.findIndex(t => t.id === tabId)
      newActiveId = newTabs.length > 0
        ? newTabs[Math.min(idx, newTabs.length - 1)].id
        : null
    }
    set({ tabs: newTabs, activeTabId: newActiveId })
  },

  setActiveTab: (tabId) => set({ activeTabId: tabId }),

  updateTabContent: (tabId, content) => {
    const { tabs } = get()
    set({
      tabs: tabs.map(t =>
        t.id === tabId ? { ...t, content, isDirty: content !== t.originalContent } : t
      ),
    })
  },

  saveTab: (tabId) => {
    const { tabs } = get()
    set({
      tabs: tabs.map(t =>
        t.id === tabId ? { ...t, originalContent: t.content, isDirty: false } : t
      ),
    })
  },

  setCursorPosition: (pos) => set({ cursorPosition: pos }),

  toggleFileTree: () => set(s => ({ fileTreeVisible: !s.fileTreeVisible })),

  toggleDir: (path) => {
    const { expandedDirs } = get()
    const next = new Set(expandedDirs)
    if (next.has(path)) next.delete(path)
    else next.add(path)
    set({ expandedDirs: next })
  },

  refreshFileTree: () => {
    const { rootPath } = get()
    if (rootPath) {
      window.electronAPI.readDir(rootPath).then(result => {
        if (result.success && result.entries) {
          set({ fileTree: result.entries })
        }
      })
    }
  },
  // Terminal actions
  toggleTerminal: () => set(s => ({ terminalVisible: !s.terminalVisible })),
  setTerminalPanelHeight: (height) => set({ terminalPanelHeight: height }),
  addTerminal: (terminal) => set(s => ({
    terminals: [...s.terminals, terminal],
    activeTerminalId: terminal.id,
  })),
  removeTerminal: (id) => set(s => {
    const newTerminals = s.terminals.filter(t => t.id !== id)
    const newActiveId = s.activeTerminalId === id
      ? (newTerminals.length > 0 ? newTerminals[newTerminals.length - 1].id : null)
      : s.activeTerminalId
    return { terminals: newTerminals, activeTerminalId: newActiveId }
  }),
  setActiveTerminal: (id) => set({ activeTerminalId: id }),
  setTerminalActiveTab: (tab) => set({ terminalActiveTab: tab }),
}))

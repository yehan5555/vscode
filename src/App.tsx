import React, { useEffect } from 'react'
import { MenuBar } from './components/MenuBar'
import { FileTree } from './components/FileTree'
import { TabBar } from './components/TabBar'
import { Editor } from './components/Editor'
import { StatusBar } from './components/StatusBar'
import { TerminalPanel } from './components/Terminal'
import { useStore } from './store/useStore'

const App: React.FC = () => {
  const { fileTreeVisible, tabs, activeTabId, saveTab, terminalVisible, terminalPanelHeight } = useStore()

  useEffect(() => {
    const cleanup = window.electronAPI.onMenuAction((action: string) => {
      switch (action) {
        case 'open-folder':
          window.electronAPI.openFolderDialog().then(result => {
            if (result.success && result.path) {
              useStore.getState().setRootPath(result.path)
              window.electronAPI.readDir(result.path).then(dirResult => {
                if (dirResult.success && dirResult.entries) {
                  useStore.getState().setFileTree(dirResult.entries)
                }
              })
            }
          })
          break
        case 'save': {
          const state = useStore.getState()
          const tab = state.tabs.find(t => t.id === state.activeTabId)
          if (tab?.isDirty) {
            window.electronAPI.writeFile(tab.filePath, tab.content).then(result => {
              if (result.success) state.saveTab(tab.id)
            })
          }
          break
        }
        case 'save-all': {
          const state = useStore.getState()
          state.tabs.filter(t => t.isDirty).forEach(tab => {
            window.electronAPI.writeFile(tab.filePath, tab.content).then(result => {
              if (result.success) state.saveTab(tab.id)
            })
          })
          break
        }
        case 'toggle-file-tree':
          useStore.getState().toggleFileTree()
          break
        case 'toggle-terminal':
          useStore.getState().toggleTerminal()
          break
      }
    })
    return cleanup
  }, [])

  return (
    <div style={styles.app}>
      <MenuBar />
      <div style={styles.main}>
        {fileTreeVisible && <FileTree />}
        <div style={styles.editorArea}>
          <TabBar />
          <div style={styles.editorAndTerminal}>
            <div style={{
              ...styles.editorContainer,
              ...(terminalVisible ? { flex: `1 1 calc(100% - ${terminalPanelHeight}px)` } : { flex: 1 }),
            }}>
              <Editor />
            </div>
            {terminalVisible && (
              <div style={{ height: terminalPanelHeight, flexShrink: 0 }}>
                <TerminalPanel />
              </div>
            )}
          </div>
        </div>
      </div>
      <StatusBar />
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  app: {
    display: 'flex',
    flexDirection: 'column',
    height: '100vh',
    background: '#1e1e1e',
    color: '#cccccc',
    fontFamily: "'Segoe UI', system-ui, -apple-system, sans-serif",
  },
  main: {
    display: 'flex',
    flex: 1,
    overflow: 'hidden',
  },
  editorArea: {
    display: 'flex',
    flexDirection: 'column',
    flex: 1,
    overflow: 'hidden',
  },
  editorAndTerminal: {
    display: 'flex',
    flexDirection: 'column',
    flex: 1,
    overflow: 'hidden',
  },
  editorContainer: {
    overflow: 'hidden',
    background: '#1e1e1e',
  },
}

export default App

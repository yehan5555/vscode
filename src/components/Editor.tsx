import React, { useRef, useEffect } from 'react'
import MonacoEditor from '@monaco-editor/react'
import { useStore } from '../store/useStore'

export const Editor: React.FC = () => {
  const { tabs, activeTabId, updateTabContent, saveTab, setCursorPosition } = useStore()
  const activeTab = tabs.find(t => t.id === activeTabId)
  const editorRef = useRef<any>(null)

  const handleEditorDidMount = (editor: any, monaco: any) => {
    editorRef.current = editor
    editor.onDidChangeCursorPosition((e: any) => {
      setCursorPosition({
        line: e.position.lineNumber,
        column: e.position.column,
      })
    })

    // Define custom theme with exact VS Code Dark+ colors
    monaco.editor.defineTheme('vscode-dark-plus', {
      base: 'vs-dark',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': '#1e1e1e',
        'editor.foreground': '#d4d4d4',
        'editor.lineHighlightBackground': '#2a2d2e',
        'editorLineNumber.foreground': '#858585',
        'editorLineNumber.activeForeground': '#c6c6c6',
        'editorCursor.foreground': '#aeafad',
        'editor.selectionBackground': '#264f78',
        'editor.inactiveSelectionBackground': '#3a3d41',
        'editorIndentGuide.background': '#404040',
        'editorIndentGuide.activeBackground': '#707070',
        'editorWidget.background': '#252526',
        'editorSuggestWidget.background': '#252526',
        'editorSuggestWidget.border': '#454545',
        'editorSuggestWidget.selectedBackground': '#094771',
        'minimap.background': '#1e1e1e',
        'scrollbar.shadow': '#00000000',
        'scrollbarSlider.background': '#79797966',
        'scrollbarSlider.hoverBackground': '#646464b3',
        'scrollbarSlider.activeBackground': '#bfbfbf66',
      },
    })
    monaco.editor.setTheme('vscode-dark-plus')
  }

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault()
        if (activeTabId && activeTab?.isDirty) {
          window.electronAPI.writeFile(activeTab.filePath, activeTab.content).then(result => {
            if (result.success) saveTab(activeTabId)
          })
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [activeTabId, activeTab])

  if (!activeTab) {
    return (
      <div style={styles.empty}>
        <div style={styles.emptyContent}>
          <h2 style={styles.emptyTitle}>Code Editor</h2>
          <p style={styles.emptyText}>Open a file from the explorer to start editing</p>
          <p style={styles.emptyHint}>Ctrl+O to open a folder</p>
        </div>
      </div>
    )
  }

  return (
    <MonacoEditor
      height="100%"
      language={activeTab.language}
      value={activeTab.content}
      onChange={(value) => {
        if (activeTabId && value !== undefined) {
          updateTabContent(activeTabId, value)
        }
      }}
      onMount={handleEditorDidMount}
      theme="vscode-dark-plus"
      options={{
        fontSize: 14,
        fontFamily: "'Cascadia Code', 'Fira Code', 'Consolas', monospace",
        minimap: { enabled: false },
        lineNumbers: 'on',
        wordWrap: 'off',
        automaticLayout: true,
        scrollBeyondLastLine: false,
        renderWhitespace: 'selection',
        tabSize: 2,
        insertSpaces: true,
        bracketPairColorization: { enabled: true },
        padding: { top: 8 },
        smoothScrolling: true,
        cursorBlinking: 'smooth',
        cursorSmoothCaretAnimation: 'on',
        renderLineHighlight: 'all',
      }}
    />
  )
}

const styles: Record<string, React.CSSProperties> = {
  empty: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'var(--bg-editor)',
  },
  emptyContent: {
    textAlign: 'center',
    color: '#888',
  },
  emptyTitle: {
    fontSize: 28,
    fontWeight: 300,
    color: '#666',
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 14,
    marginBottom: 8,
  },
  emptyHint: {
    fontSize: 12,
    color: '#666',
  },
}

import React, { useRef, useEffect, useCallback, useState } from 'react'
import { Terminal as XTerm } from '@xterm/xterm'
import { FitAddon } from '@xterm/addon-fit'
import '@xterm/xterm/css/xterm.css'
import { useStore } from '../store/useStore'

const TERMINAL_THEME = {
  background: '#1e1e1e',
  foreground: '#cccccc',
  cursor: '#ffffff',
  black: '#1e1e1e',
  brightBlack: '#808080',
  blue: '#569cd6',
  green: '#4ec9b0',
  yellow: '#dcdcaa',
  red: '#f44747',
}

export const TerminalPanel: React.FC = () => {
  const {
    terminalVisible, terminalPanelHeight, terminals, activeTerminalId,
    terminalActiveTab, toggleTerminal, setTerminalPanelHeight,
    addTerminal, removeTerminal, setActiveTerminal, setTerminalActiveTab, rootPath,
  } = useStore()

  const termInstancesRef = useRef<Map<number, { term: XTerm; fitAddon: FitAddon }>>(new Map())
  const containerRefsMap = useRef<Map<number, HTMLDivElement>>(new Map())
  const dragRef = useRef<{ startY: number; startHeight: number } | null>(null)
  const [nextTermId, setNextTermId] = useState(1)
  const creatingRef = useRef(false)

  // Sync terminal size to shell process
  const syncSize = useCallback((id: number, term: XTerm) => {
    window.electronAPI.terminalResize(id, term.cols, term.rows)
  }, [])

  // Create terminal: spawn process, create xterm, register output listener immediately
  const createTerminal = useCallback(async () => {
    if (creatingRef.current) return
    creatingRef.current = true
    try {
      const cwd = rootPath || undefined
      const id = await window.electronAPI.terminalCreate(cwd)
      const name = `Terminal ${nextTermId}`
      setNextTermId(prev => prev + 1)

      // Create xterm with explicit initial size
      const term = new XTerm({
        cols: 120,
        rows: 30,
        theme: TERMINAL_THEME,
        fontFamily: "'Cascadia Code', 'Consolas', monospace",
        fontSize: 13,
        cursorBlink: true,
        scrollback: 5000,
        convertEol: true,
      })
      const fitAddon = new FitAddon()
      term.loadAddon(fitAddon)

      termInstancesRef.current.set(id, { term, fitAddon })

      // Handle copy and paste
      term.attachCustomKeyEventHandler((e) => {
        const isMac = navigator.userAgent.includes('Mac')
        const modifier = isMac ? e.metaKey : e.ctrlKey

        if (modifier && e.type === 'keydown') {
          if (e.code === 'KeyC') {
            const selection = term.getSelection()
            if (selection) {
              navigator.clipboard.writeText(selection)
              return false // Prevent default to avoid sending ^C to terminal
            }
          } else if (e.code === 'KeyV') {
            navigator.clipboard.readText().then((text) => {
              window.electronAPI.terminalInput(id, text)
            })
            return false
          }
        }
        return true
      })

      // Route user input to shell
      term.onData((data) => {
        window.electronAPI.terminalInput(id, data)
      })

      // Add to store (triggers re-render, container div will appear)
      addTerminal({ id, name })

      console.log('[Terminal] Created terminal', id, 'cwd:', cwd)
    } finally {
      creatingRef.current = false
    }
  }, [rootPath, nextTermId, addTerminal])

  // Mount xterm into its container div when the container becomes available
  const setContainerRef = useCallback((id: number, el: HTMLDivElement | null) => {
    if (!el) {
      containerRefsMap.current.delete(id)
      return
    }
    containerRefsMap.current.set(id, el)
    const instance = termInstancesRef.current.get(id)
    if (instance && !instance.term.element) {
      instance.term.open(el)
      
      // Handle right click to copy/paste
      el.addEventListener('contextmenu', async (e) => {
        e.preventDefault()
        const selection = instance.term.getSelection()
        if (selection) {
          await navigator.clipboard.writeText(selection)
          instance.term.clearSelection()
        } else {
          try {
            const text = await navigator.clipboard.readText()
            if (text) {
              window.electronAPI.terminalInput(id, text)
            }
          } catch (err) {
            console.error('Failed to read clipboard', err)
          }
        }
      })

      // Fit to container, then sync size to shell
      setTimeout(() => {
        try {
          instance.fitAddon.fit()
          syncSize(id, instance.term)
        } catch {}
      }, 100)
    }
  }, [syncSize])

  // Register output/exit listeners once
  useEffect(() => {
    const cleanupOutput = window.electronAPI.onTerminalOutput((id, data) => {
      const instance = termInstancesRef.current.get(id)
      if (instance) {
        instance.term.write(data)
      }
    })
    const cleanupExit = window.electronAPI.onTerminalExit((id) => {
      const instance = termInstancesRef.current.get(id)
      if (instance) {
        instance.term.write('\r\n\x1b[31m[Process exited]\x1b[0m\r\n')
      }
      termInstancesRef.current.delete(id)
      removeTerminal(id)
    })
    return () => {
      cleanupOutput()
      cleanupExit()
    }
  }, [removeTerminal])

  // Keyboard shortcut: Ctrl+` to toggle
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === '`') {
        e.preventDefault()
        toggleTerminal()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [toggleTerminal])

  // Auto-create first terminal when panel opens
  useEffect(() => {
    if (terminalVisible && terminals.length === 0) {
      createTerminal()
    }
  }, [terminalVisible]) // intentionally omit terminals.length to avoid StrictMode double-create

  // Fit active terminal on window resize and sync size
  useEffect(() => {
    if (!terminalVisible || activeTerminalId === null) return
    const handleResize = () => {
      const instance = termInstancesRef.current.get(activeTerminalId)
      if (instance) {
        try {
          instance.fitAddon.fit()
          syncSize(activeTerminalId, instance.term)
        } catch {}
      }
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [terminalVisible, activeTerminalId, syncSize])

  // Fit when panel height changes and sync size
  useEffect(() => {
    if (activeTerminalId !== null) {
      setTimeout(() => {
        const instance = termInstancesRef.current.get(activeTerminalId)
        if (instance) {
          try {
            instance.fitAddon.fit()
            syncSize(activeTerminalId, instance.term)
          } catch {}
        }
      }, 100)
    }
  }, [terminalPanelHeight, activeTerminalId, syncSize])

  const handleDragStart = (e: React.MouseEvent) => {
    e.preventDefault()
    dragRef.current = { startY: e.clientY, startHeight: terminalPanelHeight }
    const handleDragMove = (ev: MouseEvent) => {
      if (!dragRef.current) return
      const delta = dragRef.current.startY - ev.clientY
      const newHeight = Math.max(100, Math.min(dragRef.current.startHeight + delta, window.innerHeight * 0.6))
      setTerminalPanelHeight(newHeight)
    }
    const handleDragEnd = () => {
      dragRef.current = null
      document.removeEventListener('mousemove', handleDragMove)
      document.removeEventListener('mouseup', handleDragEnd)
      document.body.style.userSelect = ''
      document.body.style.cursor = ''
    }
    document.body.style.userSelect = 'none'
    document.body.style.cursor = 'ns-resize'
    document.addEventListener('mousemove', handleDragMove)
    document.addEventListener('mouseup', handleDragEnd)
  }

  const handleCloseTerminal = () => {
    if (activeTerminalId !== null) {
      window.electronAPI.terminalKill(activeTerminalId)
      const instance = termInstancesRef.current.get(activeTerminalId)
      if (instance) instance.term.dispose()
      termInstancesRef.current.delete(activeTerminalId)
      removeTerminal(activeTerminalId)
    }
  }

  if (!terminalVisible) return null

  return (
    <div style={{ ...styles.panel, height: terminalPanelHeight }}>
      <div style={styles.dragHandle} onMouseDown={handleDragStart} />
      <div style={styles.tabBar}>
        <div style={styles.tabs}>
          {(['terminal', 'problems', 'output'] as const).map(tab => (
            <div
              key={tab}
              style={{
                ...styles.tab,
                ...(terminalActiveTab === tab ? styles.tabActive : {}),
              }}
              onClick={() => setTerminalActiveTab(tab)}
            >
              {tab.toUpperCase()}
            </div>
          ))}
        </div>
        <div style={styles.tabActions}>
          <button style={styles.actionBtn} onClick={createTerminal} title="New Terminal">+</button>
          <button style={styles.actionBtn} onClick={handleCloseTerminal} title="Kill Terminal">🗑</button>
          <button style={styles.actionBtn} onClick={toggleTerminal} title="Close Panel">⬇</button>
        </div>
      </div>
      {terminals.length > 1 && (
        <div style={styles.instanceTabs}>
          {terminals.map(t => (
            <div
              key={t.id}
              style={{
                ...styles.instanceTab,
                ...(t.id === activeTerminalId ? styles.instanceTabActive : {}),
              }}
              onClick={() => setActiveTerminal(t.id)}
            >
              {t.name}
            </div>
          ))}
        </div>
      )}
      <div style={styles.content}>
        {terminalActiveTab === 'terminal' ? (
          terminals.map(t => (
            <div
              key={t.id}
              ref={(el) => setContainerRef(t.id, el)}
              style={{
                width: '100%',
                height: '100%',
                position: 'absolute',
                top: 0,
                left: 0,
                display: t.id === activeTerminalId ? 'block' : 'none',
              }}
            />
          ))
        ) : terminalActiveTab === 'problems' ? (
          <div style={styles.placeholder}>No problems detected.</div>
        ) : (
          <div style={styles.placeholder}>No output.</div>
        )}
      </div>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  panel: {
    display: 'flex',
    flexDirection: 'column',
    borderTop: '1px solid #3c3c3c',
    background: '#1e1e1e',
  },
  dragHandle: {
    height: 4,
    background: '#3c3c3c',
    cursor: 'ns-resize',
    flexShrink: 0,
  },
  tabBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    height: 30,
    background: '#1e1e1e',
    borderBottom: '1px solid #3c3c3c',
    paddingLeft: 8,
    flexShrink: 0,
  },
  tabs: {
    display: 'flex',
    gap: 0,
    height: '100%',
  },
  tab: {
    padding: '0 12px',
    fontSize: 12,
    color: '#858585',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    height: '100%',
    borderBottom: '2px solid transparent',
    userSelect: 'none',
  },
  tabActive: {
    color: '#ffffff',
    borderBottomColor: '#007acc',
  },
  tabActions: {
    display: 'flex',
    gap: 4,
    paddingRight: 8,
  },
  actionBtn: {
    background: 'transparent',
    border: 'none',
    color: '#cccccc',
    cursor: 'pointer',
    fontSize: 13,
    padding: '2px 6px',
    borderRadius: 3,
    lineHeight: 1,
  },
  instanceTabs: {
    display: 'flex',
    gap: 0,
    background: '#252526',
    borderBottom: '1px solid #3c3c3c',
    paddingLeft: 8,
    flexShrink: 0,
  },
  instanceTab: {
    padding: '4px 12px',
    fontSize: 12,
    color: '#969696',
    cursor: 'pointer',
    borderBottom: '2px solid transparent',
    userSelect: 'none',
  },
  instanceTabActive: {
    color: '#ffffff',
    borderBottomColor: '#007acc',
  },
  content: {
    flex: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  placeholder: {
    padding: 16,
    color: '#858585',
    fontSize: 13,
  },
}

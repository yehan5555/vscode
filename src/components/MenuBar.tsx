import React, { useState, useRef, useEffect } from 'react'
import { useStore } from '../store/useStore'

interface MenuItem {
  label: string
  accelerator?: string
  action?: () => void
  separator?: boolean
}

interface MenuGroup {
  label: string
  items: MenuItem[]
}

export const MenuBar: React.FC = () => {
  const [openMenu, setOpenMenu] = useState<number | null>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const { toggleFileTree, toggleTerminal, tabs, activeTabId, saveTab, refreshFileTree } = useStore()

  const handleOpenFolder = async () => {
    const result = await window.electronAPI.openFolderDialog()
    if (result.success && result.path) {
      useStore.getState().setRootPath(result.path)
      const dirResult = await window.electronAPI.readDir(result.path)
      if (dirResult.success && dirResult.entries) {
        useStore.getState().setFileTree(dirResult.entries)
      }
    }
    setOpenMenu(null)
  }

  const handleSave = () => {
    if (activeTabId) {
      const tab = tabs.find(t => t.id === activeTabId)
      if (tab) {
        window.electronAPI.writeFile(tab.filePath, tab.content).then(result => {
          if (result.success) saveTab(activeTabId)
        })
      }
    }
    setOpenMenu(null)
  }

  const handleSaveAll = () => {
    tabs.filter(t => t.isDirty).forEach(tab => {
      window.electronAPI.writeFile(tab.filePath, tab.content).then(result => {
        if (result.success) saveTab(tab.id)
      })
    })
    setOpenMenu(null)
  }

  const menus: MenuGroup[] = [
    {
      label: 'File',
      items: [
        { label: 'Open Folder...', accelerator: 'Ctrl+O', action: handleOpenFolder },
        { separator: true, label: '' },
        { label: 'Save', accelerator: 'Ctrl+S', action: handleSave },
        { label: 'Save All', accelerator: 'Ctrl+Shift+S', action: handleSaveAll },
      ],
    },
    {
      label: 'Edit',
      items: [
        { label: 'Undo', accelerator: 'Ctrl+Z', action: () => document.execCommand('undo') },
        { label: 'Redo', accelerator: 'Ctrl+Y', action: () => document.execCommand('redo') },
      ],
    },
    {
      label: 'View',
      items: [
        { label: 'Toggle File Tree', accelerator: 'Ctrl+B', action: () => { toggleFileTree(); setOpenMenu(null) } },
        { label: 'Toggle Terminal', accelerator: 'Ctrl+`', action: () => { toggleTerminal(); setOpenMenu(null) } },
      ],
    },
  ]

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenu(null)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <div ref={menuRef} style={styles.bar}>
      {menus.map((menu, idx) => (
        <div key={menu.label} style={styles.menuItem}>
          <div
            className={`menu-label${openMenu === idx ? ' active' : ''}`}
            onClick={() => setOpenMenu(openMenu === idx ? null : idx)}
            onMouseEnter={() => openMenu !== null && setOpenMenu(idx)}
          >
            {menu.label}
          </div>
          {openMenu === idx && (
            <div style={styles.dropdown}>
              {menu.items.map((item, i) =>
                item.separator ? (
                  <div key={i} style={styles.separator} />
                ) : (
                  <div
                    key={item.label}
                    className="menu-dropdown-item"
                    onClick={() => {
                      item.action?.()
                      setOpenMenu(null)
                    }}
                  >
                    <span>{item.label}</span>
                    {item.accelerator && (
                      <span style={styles.accelerator}>{item.accelerator}</span>
                    )}
                  </div>
                )
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  bar: {
    display: 'flex',
    alignItems: 'center',
    height: 30,
    background: 'var(--bg-titlebar)',
    borderBottom: '1px solid var(--separator)',
    paddingLeft: 8,
    WebkitAppRegion: 'drag',
    userSelect: 'none',
  },
  menuItem: {
    position: 'relative',
    WebkitAppRegion: 'no-drag',
  },
  dropdown: {
    position: 'absolute',
    top: '100%',
    left: 0,
    background: '#252526',
    border: '1px solid #454545',
    borderRadius: 3,
    minWidth: 220,
    padding: '4px 0',
    zIndex: 1000,
    boxShadow: '0 2px 8px rgba(0,0,0,0.5)',
  },
  accelerator: {
    color: '#888',
    fontSize: 12,
    marginLeft: 32,
  },
  separator: {
    height: 1,
    background: '#454545',
    margin: '4px 0',
  },
}

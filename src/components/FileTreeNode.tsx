import React, { useState, useRef, useEffect } from 'react'
import type { FileEntry } from '../types'
import { useStore } from '../store/useStore'

const getFileIcon = (name: string, isDir: boolean, isExpanded?: boolean): { char: string; color: string } => {
  if (isDir) {
    return { char: isExpanded ? '📂' : '📁', color: '#dcb67a' }
  }
  const ext = name.split('.').pop()?.toLowerCase() || ''
  const iconMap: Record<string, { char: string; color: string }> = {
    ts:  { char: 'TS', color: '#3178c6' },
    tsx: { char: 'TX', color: '#3178c6' },
    js:  { char: 'JS', color: '#f7df1e' },
    jsx: { char: 'JX', color: '#61dafb' },
    py:  { char: 'PY', color: '#3776ab' },
    go:  { char: 'GO', color: '#00add8' },
    rs:  { char: 'RS', color: '#dea584' },
    java:{ char: 'JV', color: '#b07219' },
    html:{ char: 'HT', color: '#e44d26' },
    css: { char: 'CS', color: '#1572b6' },
    scss:{ char: 'SC', color: '#cd6799' },
    json:{ char: '{}', color: '#f5a623' },
    md:  { char: 'MD', color: '#519aba' },
    yaml:{ char: 'YM', color: '#cb171e' },
    yml: { char: 'YM', color: '#cb171e' },
    xml: { char: 'XM', color: '#e44d26' },
    sql: { char: 'SQ', color: '#e38c00' },
    sh:  { char: 'SH', color: '#89e051' },
    bash:{ char: 'SH', color: '#89e051' },
    c:   { char: 'C ', color: '#555555' },
    cpp: { char: 'C+', color: '#f34b7d' },
    h:   { char: 'H ', color: '#555555' },
    hpp: { char: 'H+', color: '#f34b7d' },
    rb:  { char: 'RB', color: '#cc342d' },
    php: { char: 'PH', color: '#4f5d95' },
    vue: { char: 'VU', color: '#41b883' },
    svg: { char: 'SV', color: '#ffb13b' },
    png: { char: 'IM', color: '#a0703c' },
    jpg: { char: 'IM', color: '#a0703c' },
    jpeg:{ char: 'IM', color: '#a0703c' },
    gif: { char: 'IM', color: '#a0703c' },
    toml:{ char: 'TM', color: '#9c4221' },
    lock:{ char: 'LK', color: '#888' },
  }
  return iconMap[ext] || { char: '📄', color: '#888' }
}

interface Props {
  entry: FileEntry
  depth: number
}

export const FileTreeNode: React.FC<Props> = ({ entry, depth }) => {
  const { expandedDirs, toggleDir, openFile, refreshFileTree, activeTabId, tabs } = useStore()
  const isExpanded = expandedDirs.has(entry.path)
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null)
  const [isRenaming, setIsRenaming] = useState(false)
  const [newName, setNewName] = useState(entry.name)
  const [isCreating, setIsCreating] = useState<'file' | 'folder' | null>(null)
  const [createName, setCreateName] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  const activeTab = tabs.find(t => t.id === activeTabId)
  const isSelected = !entry.isDirectory && activeTab?.filePath === entry.path
  const icon = getFileIcon(entry.name, entry.isDirectory, isExpanded)

  const handleClick = async () => {
    if (entry.isDirectory) {
      toggleDir(entry.path)
    } else {
      const result = await window.electronAPI.readFile(entry.path)
      if (result.success && result.content !== undefined) {
        openFile(entry.path, entry.name, result.content)
      }
    }
  }

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setContextMenu({ x: e.clientX, y: e.clientY })
  }

  useEffect(() => {
    if (isRenaming && inputRef.current) inputRef.current.focus()
  }, [isRenaming])

  useEffect(() => {
    if (isCreating && inputRef.current) inputRef.current.focus()
  }, [isCreating])

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setContextMenu(null)
      }
    }
    if (contextMenu) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [contextMenu])

  const handleRename = async () => {
    if (newName && newName !== entry.name) {
      const result = await window.electronAPI.renameItem(entry.path, newName)
      if (result.success) refreshFileTree()
    }
    setIsRenaming(false)
  }

  const handleCreate = async () => {
    if (createName && isCreating) {
      const parentDir = entry.isDirectory ? entry.path : entry.path.substring(0, entry.path.lastIndexOf('/'))
      const fn = isCreating === 'file' ? window.electronAPI.createFile : window.electronAPI.createFolder
      const result = await fn(parentDir, createName)
      if (result.success) refreshFileTree()
    }
    setIsCreating(null)
    setCreateName('')
  }

  const handleDelete = async () => {
    const confirmed = window.confirm(`Delete "${entry.name}"?`)
    if (confirmed) {
      const result = await window.electronAPI.deleteItem(entry.path)
      if (result.success) refreshFileTree()
    }
    setContextMenu(null)
  }

  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData('text/plain', entry.path)
    e.dataTransfer.effectAllowed = 'move'
  }

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    if (!entry.isDirectory) return
    const srcPath = e.dataTransfer.getData('text/plain')
    if (srcPath && srcPath !== entry.path) {
      const result = await window.electronAPI.moveItem(srcPath, entry.path)
      if (result.success) refreshFileTree()
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    if (entry.isDirectory) e.preventDefault()
  }

  const rowClassName = `tree-row${isSelected ? ' selected' : ''}`

  return (
    <div>
      <div
        className={rowClassName}
        style={{ paddingLeft: 8 + depth * 16 }}
        onClick={handleClick}
        onContextMenu={handleContextMenu}
        draggable
        onDragStart={handleDragStart}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
      >
        {entry.isDirectory ? (
          <span style={{ width: 16, fontSize: 10, color: '#888', textAlign: 'center', flexShrink: 0 }}>
            {isExpanded ? '▼' : '▶'}
          </span>
        ) : (
          <span style={{ width: 16 }} />
        )}
        <span style={{
          marginRight: 6,
          fontSize: entry.isDirectory ? 14 : 11,
          flexShrink: 0,
          color: icon.color,
          fontWeight: entry.isDirectory ? 'normal' : 600,
          fontFamily: entry.isDirectory ? 'inherit' : "'Segoe UI', system-ui, sans-serif",
          letterSpacing: entry.isDirectory ? 0 : 0.5,
        }}>
          {icon.char}
        </span>
        {isRenaming ? (
          <input
            ref={inputRef}
            style={{
              background: '#3c3c3c',
              border: '1px solid #007fd4',
              color: '#cccccc',
              fontSize: 13,
              padding: '0 4px',
              height: 18,
              outline: 'none',
              flex: 1,
              minWidth: 0,
            }}
            value={newName}
            onChange={e => setNewName(e.target.value)}
            onBlur={handleRename}
            onKeyDown={e => {
              if (e.key === 'Enter') handleRename()
              if (e.key === 'Escape') setIsRenaming(false)
            }}
            onClick={e => e.stopPropagation()}
          />
        ) : (
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{entry.name}</span>
        )}
      </div>

      {contextMenu && (
        <div
          ref={menuRef}
          style={{
            position: 'fixed',
            left: contextMenu.x,
            top: contextMenu.y,
            background: '#252526',
            border: '1px solid #454545',
            borderRadius: 3,
            padding: '4px 0',
            zIndex: 2000,
            minWidth: 160,
            boxShadow: '0 2px 8px rgba(0,0,0,0.5)',
          }}
        >
          {entry.isDirectory && (
            <>
              <div className="menu-dropdown-item" onClick={() => { setIsCreating('file'); setContextMenu(null) }}>New File</div>
              <div className="menu-dropdown-item" onClick={() => { setIsCreating('folder'); setContextMenu(null) }}>New Folder</div>
              <div style={{ height: 1, background: '#454545', margin: '4px 0' }} />
            </>
          )}
          <div className="menu-dropdown-item" onClick={() => { setIsRenaming(true); setContextMenu(null) }}>Rename</div>
          <div className="menu-dropdown-item" onClick={handleDelete}>Delete</div>
        </div>
      )}

      {isCreating && (
        <div className="tree-row" style={{ paddingLeft: 8 + (depth + 1) * 16 }}>
          <span style={{ width: 16 }} />
          <span style={{ marginRight: 6, fontSize: 14, color: isCreating === 'file' ? '#888' : '#dcb67a' }}>
            {isCreating === 'file' ? '📄' : '📁'}
          </span>
          <input
            ref={inputRef}
            style={{
              background: '#3c3c3c',
              border: '1px solid #007fd4',
              color: '#cccccc',
              fontSize: 13,
              padding: '0 4px',
              height: 18,
              outline: 'none',
              flex: 1,
              minWidth: 0,
            }}
            value={createName}
            onChange={e => setCreateName(e.target.value)}
            onBlur={handleCreate}
            onKeyDown={e => {
              if (e.key === 'Enter') handleCreate()
              if (e.key === 'Escape') { setIsCreating(null); setCreateName('') }
            }}
            placeholder={isCreating === 'file' ? 'filename.ts' : 'folder-name'}
          />
        </div>
      )}

      {entry.isDirectory && isExpanded && entry.children && (
        <div>
          {entry.children.map(child => (
            <FileTreeNode key={child.path} entry={child} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  )
}

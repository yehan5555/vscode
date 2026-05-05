import React from 'react'
import { useStore } from '../store/useStore'
import { FileTreeNode } from './FileTreeNode'

export const FileTree: React.FC = () => {
  const { fileTree, rootPath, fileTreeVisible } = useStore()

  if (!fileTreeVisible) return null

  const handleOpenFolder = async () => {
    const result = await window.electronAPI.openFolderDialog()
    if (result.success && result.path) {
      useStore.getState().setRootPath(result.path)
      const dirResult = await window.electronAPI.readDir(result.path)
      if (dirResult.success && dirResult.entries) {
        useStore.getState().setFileTree(dirResult.entries)
      }
    }
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <span style={styles.title}>EXPLORER</span>
      </div>
      {rootPath ? (
        <div style={styles.treeContainer}>
          <div style={styles.rootLabel}>
            {rootPath.split(/[/\\]/).pop()}
          </div>
          {fileTree.map(entry => (
            <FileTreeNode key={entry.path} entry={entry} depth={0} />
          ))}
        </div>
      ) : (
        <div style={styles.empty}>
          <p style={styles.emptyText}>No folder opened</p>
          <button style={styles.openBtn} onClick={handleOpenFolder}>
            Open Folder
          </button>
        </div>
      )}
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    width: 260,
    minWidth: 200,
    maxWidth: 400,
    background: 'var(--bg-sidebar)',
    borderRight: '1px solid var(--separator)',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '10px 12px',
    borderBottom: '1px solid var(--separator)',
  },
  title: {
    color: 'var(--text-muted)',
    fontSize: 11,
    fontWeight: 600,
    letterSpacing: 1,
  },
  treeContainer: {
    flex: 1,
    overflow: 'auto',
    paddingTop: 4,
  },
  rootLabel: {
    padding: '4px 12px',
    color: 'var(--text-primary)',
    fontSize: 13,
    fontWeight: 600,
    textTransform: 'uppercase',
  },
  empty: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    padding: 24,
  },
  emptyText: {
    color: '#888',
    fontSize: 13,
  },
  openBtn: {
    background: '#0e639c',
    color: '#fff',
    border: 'none',
    padding: '8px 16px',
    borderRadius: 4,
    cursor: 'pointer',
    fontSize: 13,
  },
}

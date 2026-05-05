import React from 'react'
import { useStore } from '../store/useStore'

export const StatusBar: React.FC = () => {
  const { tabs, activeTabId, cursorPosition, rootPath } = useStore()
  const activeTab = tabs.find(t => t.id === activeTabId)

  const branchName = rootPath ? rootPath.split(/[/\\]/).pop() || 'main' : 'main'

  return (
    <div style={styles.bar}>
      <div style={styles.left}>
        <span className="status-item">
          <span style={styles.icon}>⎇</span>
          <span>{branchName}</span>
        </span>
        {activeTab?.isDirty && (
          <span className="status-item" style={{ gap: 4 }}>
            <span style={{ color: '#fff', fontSize: 10 }}>●</span>
            <span>Modified</span>
          </span>
        )}
      </div>
      <div style={styles.right}>
        {activeTab && (
          <>
            <span className="status-item">
              Ln {cursorPosition.line}, Col {cursorPosition.column}
            </span>
            <span className="status-item">Spaces: 2</span>
            <span className="status-item">UTF-8</span>
            <span className="status-item">LF</span>
            <span className="status-item">{activeTab.language}</span>
          </>
        )}
      </div>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  bar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    height: 24,
    background: 'var(--bg-statusbar)',
    paddingLeft: 0,
    paddingRight: 0,
    fontSize: 12,
    color: '#ffffff',
  },
  left: {
    display: 'flex',
    alignItems: 'center',
    height: '100%',
  },
  right: {
    display: 'flex',
    alignItems: 'center',
    height: '100%',
  },
  icon: {
    marginRight: 4,
    fontSize: 13,
  },
}

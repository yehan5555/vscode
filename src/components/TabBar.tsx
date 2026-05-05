import React from 'react'
import { useStore } from '../store/useStore'

export const TabBar: React.FC = () => {
  const { tabs, activeTabId, setActiveTab, closeTab } = useStore()

  const handleClose = (e: React.MouseEvent, tabId: string) => {
    e.stopPropagation()
    const tab = tabs.find(t => t.id === tabId)
    if (tab?.isDirty) {
      const confirmed = window.confirm(`"${tab.fileName}" has unsaved changes. Close anyway?`)
      if (!confirmed) return
    }
    closeTab(tabId)
  }

  if (tabs.length === 0) return null

  return (
    <div style={styles.bar}>
      {tabs.map(tab => (
        <div
          key={tab.id}
          className={`tab-item${tab.id === activeTabId ? ' active' : ''}`}
          onClick={() => setActiveTab(tab.id)}
        >
          <span style={styles.tabName}>{tab.fileName}</span>
          {tab.isDirty ? (
            <span style={styles.dirtyDot}>●</span>
          ) : (
            <span
              className="tab-close"
              onClick={e => handleClose(e, tab.id)}
            >
              ×
            </span>
          )}
        </div>
      ))}
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  bar: {
    display: 'flex',
    background: '#252526',
    borderBottom: '1px solid #3c3c3c',
    borderTop: 'none',
    marginTop: 0,
    overflow: 'auto',
    minHeight: 35,
  },
  tabName: {
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  dirtyDot: {
    color: 'var(--text-primary)',
    fontSize: 10,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 20,
    height: 20,
  },
}

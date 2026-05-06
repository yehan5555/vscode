import { app, BrowserWindow, ipcMain, dialog, Menu } from 'electron'
import * as path from 'path'
import * as fs from 'fs'
import { spawn, ChildProcess } from 'child_process'

let mainWindow: BrowserWindow | null = null

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 800,
    minHeight: 600,
    backgroundColor: '#1e1e1e',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    title: 'Code Editor',
    icon: path.join(__dirname, '../build/icon.png'),
  })

  if (process.env.NODE_ENV === 'development' || !app.isPackaged) {
    mainWindow.loadURL('http://localhost:5173')
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'))
  }

  buildMenu()
}

function buildMenu() {
  const template: Electron.MenuItemConstructorOptions[] = [
    {
      label: 'File',
      submenu: [
        {
          label: 'Open Folder...',
          accelerator: 'CmdOrCtrl+O',
          click: () => mainWindow?.webContents.send('menu-action', 'open-folder'),
        },
        {
          label: 'Save',
          accelerator: 'CmdOrCtrl+S',
          click: () => mainWindow?.webContents.send('menu-action', 'save'),
        },
        {
          label: 'Save All',
          accelerator: 'CmdOrCtrl+Shift+S',
          click: () => mainWindow?.webContents.send('menu-action', 'save-all'),
        },
        { type: 'separator' },
        { role: 'quit' },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' },
      ],
    },
    {
      label: 'View',
      submenu: [
        {
          label: 'Toggle File Tree',
          accelerator: 'CmdOrCtrl+B',
          click: () => mainWindow?.webContents.send('menu-action', 'toggle-file-tree'),
        },
        {
          label: 'Toggle Terminal',
          accelerator: 'CmdOrCtrl+`',
          click: () => mainWindow?.webContents.send('menu-action', 'toggle-terminal'),
        },
        { type: 'separator' },
        { role: 'reload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { role: 'resetZoom' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
  ]
  Menu.setApplicationMenu(Menu.buildFromTemplate(template))
}

function walkDir(dirPath: string): any[] {
  const entries = fs.readdirSync(dirPath, { withFileTypes: true })
  return entries
    .filter(e => !e.name.startsWith('.'))
    .sort((a, b) => {
      if (a.isDirectory() !== b.isDirectory()) return a.isDirectory() ? -1 : 1
      return a.name.localeCompare(b.name)
    })
    .map(entry => {
      const fullPath = path.join(dirPath, entry.name)
      const item: any = {
        name: entry.name,
        path: fullPath,
        isDirectory: entry.isDirectory(),
      }
      if (entry.isDirectory()) {
        try {
          item.children = walkDir(fullPath)
        } catch {
          item.children = []
        }
      }
      return item
    })
}

// IPC Handlers
ipcMain.handle('read-file', async (_event, filePath: string) => {
  try {
    const content = fs.readFileSync(filePath, 'utf-8')
    return { success: true, content }
  } catch (err: any) {
    return { success: false, error: err.message }
  }
})

ipcMain.handle('write-file', async (_event, filePath: string, content: string) => {
  try {
    fs.writeFileSync(filePath, content, 'utf-8')
    return { success: true }
  } catch (err: any) {
    return { success: false, error: err.message }
  }
})

ipcMain.handle('read-dir', async (_event, dirPath: string) => {
  try {
    const entries = walkDir(dirPath)
    return { success: true, entries }
  } catch (err: any) {
    return { success: false, error: err.message }
  }
})

ipcMain.handle('create-file', async (_event, dirPath: string, name: string) => {
  try {
    const filePath = path.join(dirPath, name)
    if (fs.existsSync(filePath)) return { success: false, error: 'File already exists' }
    fs.writeFileSync(filePath, '', 'utf-8')
    return { success: true, path: filePath }
  } catch (err: any) {
    return { success: false, error: err.message }
  }
})

ipcMain.handle('create-folder', async (_event, dirPath: string, name: string) => {
  try {
    const folderPath = path.join(dirPath, name)
    if (fs.existsSync(folderPath)) return { success: false, error: 'Folder already exists' }
    fs.mkdirSync(folderPath)
    return { success: true, path: folderPath }
  } catch (err: any) {
    return { success: false, error: err.message }
  }
})

ipcMain.handle('delete-item', async (_event, itemPath: string) => {
  try {
    const stat = fs.statSync(itemPath)
    if (stat.isDirectory()) {
      fs.rmSync(itemPath, { recursive: true })
    } else {
      fs.unlinkSync(itemPath)
    }
    return { success: true }
  } catch (err: any) {
    return { success: false, error: err.message }
  }
})

ipcMain.handle('rename-item', async (_event, oldPath: string, newName: string) => {
  try {
    const dir = path.dirname(oldPath)
    const newPath = path.join(dir, newName)
    if (fs.existsSync(newPath)) return { success: false, error: 'Name already exists' }
    fs.renameSync(oldPath, newPath)
    return { success: true, newPath }
  } catch (err: any) {
    return { success: false, error: err.message }
  }
})

ipcMain.handle('move-item', async (_event, srcPath: string, destDir: string) => {
  try {
    const name = path.basename(srcPath)
    const newPath = path.join(destDir, name)
    if (fs.existsSync(newPath)) return { success: false, error: 'Destination already exists' }
    fs.renameSync(srcPath, newPath)
    return { success: true, newPath }
  } catch (err: any) {
    return { success: false, error: err.message }
  }
})

ipcMain.handle('open-folder-dialog', async () => {
  const result = await dialog.showOpenDialog(mainWindow!, {
    properties: ['openDirectory'],
  })
  if (result.canceled || result.filePaths.length === 0) {
    return { success: false, error: 'Cancelled' }
  }
  return { success: true, path: result.filePaths[0] }
})

ipcMain.handle('get-file-info', async (_event, filePath: string) => {
  try {
    const stat = fs.statSync(filePath)
    return {
      success: true,
      size: stat.size,
      modified: stat.mtime.toISOString(),
    }
  } catch (err: any) {
    return { success: false, error: err.message }
  }
})

// Terminal management
const terminals = new Map<number, { process: ChildProcess; id: number }>()
let nextTerminalId = 1

function getShell(): string {
  if (process.platform === 'win32') return 'powershell.exe'
  return process.env.SHELL || '/bin/bash'
}

ipcMain.handle('terminal:create', async (_event, cwd?: string) => {
  const id = nextTerminalId++
  const shell = getShell()
  const isWin = process.platform === 'win32'
  console.log(`[Terminal] Creating terminal ${id}, shell: ${shell}, cwd: ${cwd || process.cwd()}`)
  
  // Launch bash in interactive mode (-i) to get a prompt, but skip rc/profiles 
  // to prevent ~/.bashrc from overwriting our colorful PS1 or causing stty errors.
  const proc = spawn(shell, isWin ? [] : ['--norc', '--noprofile', '-i'], {
    cwd: cwd || process.cwd(),
    env: { 
      ...process.env, 
      TERM: 'xterm-256color',
      // Simple prompt without colors
      PS1: '\\W $ ' 
    }, 
    stdio: ['pipe', 'pipe', 'pipe']
  })

  terminals.set(id, { process: proc, id })

  proc.stdout?.on('data', (data: Buffer) => {
    mainWindow?.webContents.send('terminal:output', id, data.toString())
  })

  proc.stderr?.on('data', (data: Buffer) => {
    const errStr = data.toString()
    // Suppress job control and ioctl warnings that occur when running -i over pipes
    if (!errStr.includes('stty') && 
        !errStr.includes('ioctl') && 
        !errStr.includes('no job control')) {
      mainWindow?.webContents.send('terminal:output', id, errStr)
    }
  })

  proc.on('error', (err) => {
    console.error(`[Terminal ${id}] spawn error:`, err.message)
  })

  proc.on('close', (code) => {
    console.log(`[Terminal ${id}] process closed, code: ${code}`)
    terminals.delete(id)
    mainWindow?.webContents.send('terminal:exit', id)
  })

  // Send shell initialization commands (non-interactive, no warnings)
  if (!isWin) {
    const init = [
      'stty cols 120 rows 30\n',
      'export PS1="\\W $ "\n',
      'alias ls="ls --color=auto -1"\n',
      'clear\n',
    ].join('')
    proc.stdin?.write(init)
  }

  return id
})

ipcMain.on('terminal:input', (_event, id: number, data: string) => {
  const terminal = terminals.get(id)
  if (terminal?.process.stdin) {
    terminal.process.stdin.write(data)
  } else {
    console.warn(`[Terminal ${id}] stdin not available, terminals map has:`, [...terminals.keys()])
  }
})

ipcMain.on('terminal:resize', (_event, id: number, cols: number, rows: number) => {
  const terminal = terminals.get(id)
  if (terminal?.process.stdin) {
    terminal.process.stdin.write(`stty cols ${cols} rows ${rows}\n`)
  }
})

ipcMain.on('terminal:kill', (_event, id: number) => {
  const terminal = terminals.get(id)
  if (terminal) {
    terminal.process.kill()
    terminals.delete(id)
  }
})

app.whenReady().then(createWindow)

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow()
})

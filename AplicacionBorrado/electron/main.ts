import { app, BrowserWindow, ipcMain, dialog } from 'electron'
import path from 'path'
import { scanFolder } from './services/scanner'
import { moveToTrash } from './services/trash'

let mainWindow: BrowserWindow | null = null

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    titleBarStyle: 'hiddenInset',
    frame: process.platform === 'darwin' ? true : false,
    backgroundColor: '#0f172a',
  })

  // En desarrollo, cargar desde el servidor de Vite
  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:5173')
    mainWindow.webContents.openDevTools()
  } else {
    // En producción, cargar el archivo compilado
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'))
  }

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

// IPC Handlers
ipcMain.handle('select-folder', async () => {
  const result = await dialog.showOpenDialog(mainWindow!, {
    properties: ['openDirectory', 'createDirectory'],
    title: 'Seleccionar carpeta para analizar',
  })

  if (result.canceled || result.filePaths.length === 0) {
    return null
  }

  return result.filePaths[0]
})

ipcMain.handle('scan-folder', async (_event, folderPath: string) => {
  const sendProgress = (progress: { phase: string; current: number; total: number; currentFile?: string }) => {
    mainWindow?.webContents.send('scan-progress', progress)
  }

  try {
    const result = await scanFolder(folderPath, sendProgress)
    return { success: true, data: result }
  } catch (error) {
    return { success: false, error: (error as Error).message }
  }
})

ipcMain.handle('move-to-trash', async (_event, filePaths: string[]) => {
  try {
    const results = await moveToTrash(filePaths)
    return { success: true, results }
  } catch (error) {
    return { success: false, error: (error as Error).message }
  }
})

// App lifecycle
app.whenReady().then(createWindow)

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow()
  }
})
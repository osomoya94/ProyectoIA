import { contextBridge, ipcRenderer } from 'electron'

// API segura expuesta al renderer
const api = {
  // Seleccionar carpeta
  selectFolder: () => ipcRenderer.invoke('select-folder'),

  // Escanear carpeta
  scanFolder: (folderPath: string) => ipcRenderer.invoke('scan-folder', folderPath),

  // Recibir progreso del escaneo
  onScanProgress: (callback: (progress: ScanProgress) => void) => {
    const listener = (_event: unknown, progress: ScanProgress) => callback(progress)
    ipcRenderer.on('scan-progress', listener)
    return () => ipcRenderer.removeListener('scan-progress', listener)
  },

  // Mover archivos a papelera
  moveToTrash: (filePaths: string[]) => ipcRenderer.invoke('move-to-trash', filePaths),
}

// Tipos para el renderer
interface ScanProgress {
  phase: 'scanning' | 'hashing' | 'analyzing' | 'complete'
  current: number
  total: number
  currentFile?: string
}

// Exponer API de forma segura
contextBridge.exposeInMainWorld('cleanavi', api)
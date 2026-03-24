import { useState, useCallback, useEffect } from 'react'
import type { ScanResult, ScanProgress, FileInfo } from '../types/file'
import { analyzeScanResult } from '@/lib/scanAnalysis'

interface CleanaviAPI {
  selectFolder: () => Promise<string | null>
  scanFolder: (folderPath: string) => Promise<{ success: boolean; data?: ScanResult; error?: string }>
  onScanProgress: (callback: (progress: ScanProgress) => void) => () => void
  moveToTrash: (filePaths: string[]) => Promise<{ success: boolean; results?: TrashResult[]; error?: string }>
}

interface TrashResult {
  success: boolean
  path: string
  error?: string
}

declare global {
  interface Window {
    cleanavi: CleanaviAPI
  }
}

export function useScanner() {
  const [isScanning, setIsScanning] = useState(false)
  const [progress, setProgress] = useState<ScanProgress | null>(null)
  const [result, setResult] = useState<ScanResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [selectedFolder, setSelectedFolder] = useState<string | null>(null)

  // Limpiar listener de progreso
  useEffect(() => {
    if (!window.cleanavi) return

    const unsubscribe = window.cleanavi.onScanProgress((prog) => {
      setProgress(prog)
    })

    return () => {
      unsubscribe()
    }
  }, [])

  const selectFolder = useCallback(async () => {
    if (!window.cleanavi) {
      setError('API no disponible')
      return null
    }

    try {
      const folderPath = await window.cleanavi.selectFolder()
      if (folderPath) {
        setSelectedFolder(folderPath)
        setResult(null)
        setError(null)
      }
      return folderPath
    } catch (err) {
      setError((err as Error).message)
      return null
    }
  }, [])

  const scan = useCallback(async () => {
    if (!selectedFolder || !window.cleanavi) {
      setError('No hay carpeta seleccionada')
      return
    }

    setIsScanning(true)
    setError(null)
    setResult(null)

    try {
      const response = await window.cleanavi.scanFolder(selectedFolder)

      if (response.success && response.data) {
        setResult(response.data)
      } else {
        setError(response.error || 'Error desconocido')
      }
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setIsScanning(false)
    }
  }, [selectedFolder])

  const moveToTrash = useCallback(async (files: FileInfo[]) => {
    if (!window.cleanavi) {
      setError('API no disponible')
      return false
    }

    try {
      const filePaths = files.map((f) => f.path)
      const response = await window.cleanavi.moveToTrash(filePaths)

      if (response.success && response.results) {
        const removedPaths = new Set(
          response.results.filter((entry) => entry.success).map((entry) => entry.path)
        )
        const failedResults = response.results.filter((entry) => !entry.success)

        if (removedPaths.size === 0) {
          setError(failedResults[0]?.error || 'No se pudo mover ningun archivo a la papelera')
          return false
        }

        if (result && selectedFolder) {
          const remainingFiles = result.files.filter((file) => !removedPaths.has(file.path))
          setResult(analyzeScanResult(remainingFiles, selectedFolder))
        }

        if (failedResults.length > 0) {
          setError(
            `Se enviaron ${removedPaths.size} archivo(s) a la papelera, pero ${failedResults.length} no se pudieron mover`
          )
        } else {
          setError(null)
        }

        return true
      } else {
        setError(response.error || 'Error al mover a papelera')
        return false
      }
    } catch (err) {
      setError((err as Error).message)
      return false
    }
  }, [result, selectedFolder])

  return {
    isScanning,
    progress,
    result,
    error,
    selectedFolder,
    selectFolder,
    scan,
    moveToTrash,
    clearError: () => setError(null),
  }
}

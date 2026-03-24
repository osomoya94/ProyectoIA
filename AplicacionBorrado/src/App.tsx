import { useState, useMemo } from 'react'
import { Trash2, RefreshCw, FolderOpen } from 'lucide-react'
import { useScanner } from './hooks/useScanner'
import { FolderSelector } from './components/FolderSelector'
import { StatsPanel } from './components/StatsPanel'
import { Filters } from './components/Filters'
import { FileTable } from './components/FileTable'
import { FolderTree } from './components/FolderTree'
import { ConfirmDialog } from './components/ConfirmDialog'
import { ScanProgressIndicator } from './components/ScanProgressIndicator'
import { Button } from './components/ui/button'
import { Card, CardContent } from './components/ui/card'
import type { FileInfo, ScanStats } from './types/file'

type FilterType = 'all' | 'duplicates' | 'temporals' | 'large' | 'old'

function App() {
  const {
    isScanning,
    progress,
    result,
    error,
    selectedFolder,
    selectFolder,
    scan,
    moveToTrash,
    clearError,
  } = useScanner()

  const [activeFilter, setActiveFilter] = useState<FilterType>('all')
  const [selectedFiles, setSelectedFiles] = useState<Set<string>>(new Set())
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false)

  // Calcular duplicados únicos (sin repeticiones)
  const duplicateFiles = useMemo(() => {
    if (!result) return []
    const seen = new Set<string>()
    const files: FileInfo[] = []
    for (const group of result.duplicates) {
      for (const file of group.files) {
        if (!seen.has(file.path)) {
          seen.add(file.path)
          files.push(file)
        }
      }
    }
    return files
  }, [result])

  // Conteos para filtros
  const filterCounts = useMemo(() => {
    if (!result) {
      return { all: 0, duplicates: 0, temporals: 0, large: 0, old: 0 }
    }
    return {
      all: result.files.length,
      duplicates: duplicateFiles.length,
      temporals: result.temporals.length,
      large: result.largeFiles.length,
      old: result.oldFiles.length,
    }
  }, [result, duplicateFiles])

  // Archivos seleccionados como objetos FileInfo
  const selectedFileObjects = useMemo(() => {
    if (!result) return []
    const allFiles = [
      ...result.files,
      ...duplicateFiles,
      ...result.temporals,
      ...result.largeFiles,
      ...result.oldFiles,
    ]
    const uniqueFiles = new Map<string, FileInfo>()
    for (const file of allFiles) {
      uniqueFiles.set(file.path, file)
    }
    return Array.from(selectedFiles)
      .map((path) => uniqueFiles.get(path))
      .filter((f): f is FileInfo => f !== undefined)
  }, [result, selectedFiles, duplicateFiles])

  // Estadísticas combinadas
  const stats: ScanStats = result?.stats || {
    totalFiles: 0,
    totalSize: 0,
    duplicateCount: 0,
    duplicateSize: 0,
    temporalCount: 0,
    temporalSize: 0,
    largeFileCount: 0,
    largeFileSize: 0,
    oldFileCount: 0,
    oldFileSize: 0,
  }

  const handleConfirmDelete = async () => {
    const success = await moveToTrash(selectedFileObjects)
    if (success) {
      setSelectedFiles(new Set())
      setConfirmDialogOpen(false)
    }
  }

  const handleRescan = () => {
    setSelectedFiles(new Set())
    scan()
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Trash2 className="h-8 w-8 text-primary" />
              <div>
                <h1 className="text-2xl font-bold">Cleanavi</h1>
                <p className="text-sm text-muted-foreground">
                  Limpiador inteligente de archivos
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {result && (
                <Button variant="outline" onClick={selectFolder} disabled={isScanning}>
                  <FolderOpen className="h-4 w-4 mr-2" />
                  Cambiar carpeta
                </Button>
              )}
              {result && (
                <Button variant="outline" onClick={handleRescan} disabled={isScanning}>
                  <RefreshCw className={`h-4 w-4 mr-2 ${isScanning ? 'animate-spin' : ''}`} />
                  Re-escanear
                </Button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6">
        {/* Error Banner */}
        {error && (
          <div className="mb-4 p-4 bg-destructive/10 border border-destructive rounded-lg flex justify-between items-center">
            <span className="text-destructive">{error}</span>
            <Button variant="ghost" size="sm" onClick={clearError}>
              Descartar
            </Button>
          </div>
        )}

        {/* Folder Selector */}
        {!result && !isScanning && (
          <FolderSelector
            selectedFolder={selectedFolder}
            isScanning={isScanning}
            onSelect={selectFolder}
            onScan={scan}
          />
        )}

        {/* Scanning Progress */}
        {isScanning && progress && (
          <Card className="mb-6">
            <CardContent className="pt-6">
              <ScanProgressIndicator progress={progress} />
            </CardContent>
          </Card>
        )}

        {/* Results */}
        {result && !isScanning && (
          <>
            {/* Stats Panel */}
            {selectedFolder && (
              <p className="mb-4 text-sm text-muted-foreground break-all">
                Analizando: {selectedFolder}
              </p>
            )}
            <div className="mb-6">
              <StatsPanel stats={stats} totalRecoverable={result.totalRecoverable} />
            </div>

            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
              <Filters
                activeFilter={activeFilter}
                onFilterChange={setActiveFilter}
                counts={filterCounts}
              />
              {selectedFiles.size > 0 && (
                <Button
                  variant="destructive"
                  onClick={() => setConfirmDialogOpen(true)}
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Enviar a papelera ({selectedFiles.size})
                </Button>
              )}
            </div>

            {/* Main Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* File Table */}
              <Card className="lg:col-span-2 h-[600px]">
                <CardContent className="p-0 h-full">
                  <FileTable
                    files={result.files}
                    duplicates={duplicateFiles}
                    temporals={result.temporals}
                    largeFiles={result.largeFiles}
                    oldFiles={result.oldFiles}
                    activeFilter={activeFilter}
                    selectedFiles={selectedFiles}
                    onSelectionChange={setSelectedFiles}
                  />
                </CardContent>
              </Card>

              {/* Folder Tree */}
              <Card className="h-[600px]">
                <CardContent className="p-0 h-full">
                  <FolderTree folders={result.folders} />
                </CardContent>
              </Card>
            </div>
          </>
        )}
      </main>

      {/* Confirm Dialog */}
      <ConfirmDialog
        open={confirmDialogOpen}
        files={selectedFileObjects}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDialogOpen(false)}
      />
    </div>
  )
}

export default App

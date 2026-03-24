import { FolderOpen } from 'lucide-react'
import { Button } from './ui/button'

interface FolderSelectorProps {
  selectedFolder: string | null
  isScanning: boolean
  onSelect: () => void
  onScan: () => void
}

export function FolderSelector({ selectedFolder, isScanning, onSelect, onScan }: FolderSelectorProps) {
  return (
    <div className="flex flex-col items-center justify-center p-8 border-2 border-dashed rounded-lg bg-muted/50">
      <FolderOpen className="w-16 h-16 text-muted-foreground mb-4" />

      {selectedFolder ? (
        <div className="text-center">
          <p className="text-sm text-muted-foreground mb-2">Carpeta seleccionada:</p>
          <p className="font-medium text-foreground mb-4 break-all max-w-md">{selectedFolder}</p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onSelect} disabled={isScanning}>
              Cambiar carpeta
            </Button>
            <Button onClick={onScan} disabled={isScanning}>
              {isScanning ? 'Escaneando...' : 'Escanear'}
            </Button>
          </div>
        </div>
      ) : (
        <div className="text-center">
          <p className="text-lg font-medium mb-2">Selecciona una carpeta para analizar</p>
          <p className="text-sm text-muted-foreground mb-4">
            Cleanavi buscará archivos duplicados, temporales y espacios recuperables
          </p>
          <Button onClick={onSelect} disabled={isScanning}>
            <FolderOpen className="w-4 h-4 mr-2" />
            Seleccionar carpeta
          </Button>
        </div>
      )}
    </div>
  )
}
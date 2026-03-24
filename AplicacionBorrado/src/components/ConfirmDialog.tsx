import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog'
import { Button } from './ui/button'
import { formatBytes } from '@/lib/utils'
import type { FileInfo } from '@/types/file'

interface ConfirmDialogProps {
  open: boolean
  files: FileInfo[]
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDialog({ open, files, onConfirm, onCancel }: ConfirmDialogProps) {
  const totalSize = files.reduce((sum, f) => sum + f.size, 0)
  const [isDeleting, setIsDeleting] = useState(false)

  const handleConfirm = async () => {
    setIsDeleting(true)
    try {
      await onConfirm()
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(open) => !open && onCancel()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Confirmar eliminación</DialogTitle>
          <DialogDescription>
            ¿Estás seguro de que quieres enviar {files.length} archivo
            {files.length !== 1 ? 's' : ''} a la papelera?
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-60 overflow-auto border rounded-md">
          <table className="w-full text-sm">
            <thead className="bg-muted sticky top-0">
              <tr>
                <th className="text-left p-2">Archivo</th>
                <th className="text-right p-2">Tamaño</th>
              </tr>
            </thead>
            <tbody>
              {files.slice(0, 50).map((file) => (
                <tr key={file.path} className="border-t">
                  <td className="p-2 truncate max-w-[300px]" title={file.path}>
                    {file.name}
                  </td>
                  <td className="p-2 text-right">{formatBytes(file.size)}</td>
                </tr>
              ))}
              {files.length > 50 && (
                <tr className="border-t">
                  <td className="p-2 text-muted-foreground" colSpan={2}>
                    ...y {files.length - 50} archivos más
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex justify-between items-center text-sm">
          <span className="text-muted-foreground">Total: {formatBytes(totalSize)}</span>
          <span className="text-muted-foreground">
            {files.length} archivo{files.length !== 1 ? 's' : ''}
          </span>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onCancel} disabled={isDeleting}>
            Cancelar
          </Button>
          <Button variant="destructive" onClick={handleConfirm} disabled={isDeleting}>
            {isDeleting ? 'Eliminando...' : 'Enviar a papelera'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
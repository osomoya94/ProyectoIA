import { Progress } from './ui/progress'
import type { ScanProgress } from '@/types/file'

interface ScanProgressIndicatorProps {
  progress: ScanProgress
}

export function ScanProgressIndicator({ progress }: ScanProgressIndicatorProps) {
  const percentage = progress.total > 0 ? Math.round((progress.current / progress.total) * 100) : 0

  const phaseLabels = {
    scanning: 'Escaneando archivos...',
    hashing: 'Calculando hashes para duplicados...',
    analyzing: 'Analizando resultados...',
    complete: 'Completado',
  }

  return (
    <div className="space-y-2">
      <div className="flex justify-between text-sm">
        <span>{phaseLabels[progress.phase]}</span>
        <span>{percentage}%</span>
      </div>
      <Progress value={percentage} />
      {progress.currentFile && (
        <p className="text-xs text-muted-foreground truncate">
          {progress.currentFile}
        </p>
      )}
    </div>
  )
}
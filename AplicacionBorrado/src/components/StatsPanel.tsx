import { FileX, Files, HardDrive, Clock, Trash2 } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { formatBytes } from '@/lib/utils'
import type { ScanStats } from '@/types/file'

interface StatsPanelProps {
  stats: ScanStats
  totalRecoverable: number
}

export function StatsPanel({ stats, totalRecoverable }: StatsPanelProps) {
  const statCards = [
    {
      title: 'Archivos totales',
      value: stats.totalFiles.toLocaleString(),
      subValue: formatBytes(stats.totalSize),
      icon: Files,
      color: 'text-blue-500',
    },
    {
      title: 'Duplicados',
      value: `${stats.duplicateCount.toLocaleString()} archivos`,
      subValue: `${formatBytes(stats.duplicateSize)} desperdiciados`,
      icon: HardDrive,
      color: 'text-orange-500',
    },
    {
      title: 'Temporales',
      value: `${stats.temporalCount.toLocaleString()} archivos`,
      subValue: formatBytes(stats.temporalSize),
      icon: Trash2,
      color: 'text-red-500',
    },
    {
      title: 'Archivos antiguos',
      value: `${stats.oldFileCount.toLocaleString()} archivos`,
      subValue: formatBytes(stats.oldFileSize),
      icon: Clock,
      color: 'text-purple-500',
    },
    {
      title: 'Espacio recuperable',
      value: formatBytes(totalRecoverable),
      subValue: 'Potencial a liberar',
      icon: FileX,
      color: 'text-green-500',
    },
  ]

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
      {statCards.map((stat) => (
        <Card key={stat.title}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
            <stat.icon className={`h-4 w-4 ${stat.color}`} />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stat.value}</div>
            <p className="text-xs text-muted-foreground">{stat.subValue}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
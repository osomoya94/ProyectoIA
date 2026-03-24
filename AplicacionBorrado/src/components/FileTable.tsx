import { useMemo } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import { useRef } from 'react'
import { Checkbox } from './ui/checkbox'
import { formatBytes, formatRelativeTime } from '@/lib/utils'
import { getLastRelevantActivity } from '@/lib/scanAnalysis'
import type { FileInfo } from '@/types/file'
import { HardDrive, Copy, FileX, Clock, File } from 'lucide-react'

type FilterType = 'all' | 'duplicates' | 'temporals' | 'large' | 'old'

interface FileTableProps {
  files: FileInfo[]
  duplicates: FileInfo[]
  temporals: FileInfo[]
  largeFiles: FileInfo[]
  oldFiles: FileInfo[]
  activeFilter: FilterType
  selectedFiles: Set<string>
  onSelectionChange: (files: Set<string>) => void
}

export function FileTable({
  files,
  duplicates,
  temporals,
  largeFiles,
  oldFiles,
  activeFilter,
  selectedFiles,
  onSelectionChange,
}: FileTableProps) {
  const parentRef = useRef<HTMLDivElement>(null)

  const displayFiles = useMemo(() => {
    switch (activeFilter) {
      case 'duplicates':
        return duplicates
      case 'temporals':
        return temporals
      case 'large':
        return largeFiles
      case 'old':
        return oldFiles
      default:
        return files
    }
  }, [files, duplicates, temporals, largeFiles, oldFiles, activeFilter])

  const rowVirtualizer = useVirtualizer({
    count: displayFiles.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 48,
    overscan: 10,
  })

  const allSelected = displayFiles.length > 0 && displayFiles.every((f) => selectedFiles.has(f.path))
  const someSelected = displayFiles.some((f) => selectedFiles.has(f.path)) && !allSelected
  const selectedInView = displayFiles.filter((file) => selectedFiles.has(file.path)).length

  const toggleAll = () => {
    const newSelection = new Set(selectedFiles)
    if (allSelected) {
      displayFiles.forEach((f) => newSelection.delete(f.path))
    } else {
      displayFiles.forEach((f) => newSelection.add(f.path))
    }
    onSelectionChange(newSelection)
  }

  const toggleFile = (file: FileInfo) => {
    const newSelection = new Set(selectedFiles)
    if (newSelection.has(file.path)) {
      newSelection.delete(file.path)
    } else {
      newSelection.add(file.path)
    }
    onSelectionChange(newSelection)
  }

  const getFilterIcon = () => {
    switch (activeFilter) {
      case 'duplicates':
        return <Copy className="h-4 w-4 text-orange-500" />
      case 'temporals':
        return <FileX className="h-4 w-4 text-red-500" />
      case 'large':
        return <HardDrive className="h-4 w-4 text-blue-500" />
      case 'old':
        return <Clock className="h-4 w-4 text-purple-500" />
      default:
        return <File className="h-4 w-4 text-gray-500" />
    }
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-2 p-2 border-b bg-muted/30">
        <Checkbox
          checked={someSelected ? 'indeterminate' : allSelected}
          onCheckedChange={toggleAll}
        />
        <span className="text-sm text-muted-foreground">
          {selectedInView} de {displayFiles.length} seleccionados en esta vista
        </span>
        {getFilterIcon()}
      </div>

      <div ref={parentRef} className="flex-1 overflow-auto">
        <div
          style={{
            height: `${rowVirtualizer.getTotalSize()}px`,
            width: '100%',
            position: 'relative',
          }}
        >
          {rowVirtualizer.getVirtualItems().map((virtualRow) => {
            const file = displayFiles[virtualRow.index]
            const isSelected = selectedFiles.has(file.path)

            return (
              <div
                key={file.path}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: `${virtualRow.size}px`,
                  transform: `translateY(${virtualRow.start}px)`,
                }}
                className="flex items-center border-b hover:bg-muted/50 px-2"
              >
                <Checkbox
                  checked={isSelected}
                  onCheckedChange={() => toggleFile(file)}
                />
                <div className="flex-1 ml-4 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium truncate">{file.name}</span>
                    <span className="text-xs text-muted-foreground">{file.extension}</span>
                  </div>
                  <div className="text-xs text-muted-foreground truncate" title={file.path}>
                    {file.path}
                  </div>
                </div>
                <div className="flex items-center gap-4 text-sm">
                  <div className="text-right">
                    <div className="font-medium">{formatBytes(file.size)}</div>
                    <div className="text-xs text-muted-foreground">
                      {formatRelativeTime(getLastRelevantActivity(file))}
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

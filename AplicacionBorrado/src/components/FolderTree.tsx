import { useState, useMemo } from 'react'
import { FolderOpen, ChevronRight, ChevronDown } from 'lucide-react'
import { formatBytes } from '@/lib/utils'
import type { FolderInfo } from '@/types/file'

interface FolderTreeProps {
  folders: FolderInfo[]
}

export function FolderTree({ folders }: FolderTreeProps) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set())
  const [sortBy, setSortBy] = useState<'size' | 'count'>('size')

  const sortedFolders = useMemo(() => {
    return [...folders]
      .sort((a, b) => {
        if (sortBy === 'size') return b.size - a.size
        return b.fileCount - a.fileCount
      })
      .slice(0, 20)
  }, [folders, sortBy])

  const toggleExpand = (folderPath: string) => {
    const newExpanded = new Set(expanded)
    if (newExpanded.has(folderPath)) {
      newExpanded.delete(folderPath)
    } else {
      newExpanded.add(folderPath)
    }
    setExpanded(newExpanded)
  }

  const maxFiles = Math.max(...sortedFolders.map((folder) => folder.fileCount), 1)
  const maxSize = Math.max(...sortedFolders.map((folder) => folder.size), 1)

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center justify-between p-2 border-b">
        <h3 className="font-medium">Carpetas mÃ¡s grandes</h3>
        <select
          className="text-sm border rounded px-2 py-1"
          value={sortBy}
          onChange={(event) => setSortBy(event.target.value as 'size' | 'count')}
        >
          <option value="size">Por tamaÃ±o</option>
          <option value="count">Por archivos</option>
        </select>
      </div>

      <div className="flex-1 overflow-auto">
        {sortedFolders.map((folder) => {
          const isExpanded = expanded.has(folder.path)
          const barWidth = sortBy === 'size'
            ? (folder.size / maxSize) * 100
            : (folder.fileCount / maxFiles) * 100

          return (
            <div key={folder.path} className="border-b">
              <div
                className="flex items-center gap-2 p-2 hover:bg-muted/50 cursor-pointer"
                onClick={() => toggleExpand(folder.path)}
              >
                {isExpanded ? (
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                )}
                <FolderOpen className="h-4 w-4 text-yellow-500" />
                <div className="flex-1 min-w-0">
                  <div className="font-medium truncate" title={folder.path}>
                    {folder.name}
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full transition-all"
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                    <span className="text-xs text-muted-foreground whitespace-nowrap">
                      {folder.fileCount} archivos
                    </span>
                  </div>
                </div>
                <div className="text-sm font-medium whitespace-nowrap">
                  {formatBytes(folder.size)}
                </div>
              </div>
              {isExpanded && (
                <div className="px-8 pb-3 text-xs text-muted-foreground space-y-1">
                  <div>{folder.path}</div>
                  <div>
                    {folder.subfolders} subcarpeta{folder.subfolders !== 1 ? 's' : ''} detectadas
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

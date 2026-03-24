import type {
  FileInfo,
  FolderInfo,
  DuplicateGroup,
  ScanResult,
  ScanStats,
} from '@/types/file'
import {
  TEMPORAL_EXTENSIONS,
  TEMPORAL_PATTERNS,
  LARGE_FILE_THRESHOLD,
  OLD_FILE_DAYS,
} from '@/types/file'

export function analyzeScanResult(files: FileInfo[], basePath: string): ScanResult {
  const now = Date.now()
  const oldThreshold = now - OLD_FILE_DAYS * 24 * 60 * 60 * 1000
  const hashMap = new Map<string, FileInfo[]>()

  for (const file of files) {
    if (!file.hash) {
      continue
    }

    const existing = hashMap.get(file.hash) || []
    existing.push(file)
    hashMap.set(file.hash, existing)
  }

  const duplicates: DuplicateGroup[] = []
  let duplicateSize = 0

  for (const [hash, groupFiles] of hashMap.entries()) {
    if (groupFiles.length < 2) {
      continue
    }

    const wastedSpace = groupFiles[0].size * (groupFiles.length - 1)
    duplicates.push({
      hash,
      size: groupFiles[0].size,
      files: [...groupFiles].sort((a, b) => a.path.localeCompare(b.path)),
      wastedSpace,
    })
    duplicateSize += wastedSpace
  }

  const temporals = files.filter((file) => isTemporalFile(file))
  const largeFiles = files.filter((file) => file.size >= LARGE_FILE_THRESHOLD)
  const oldFiles = files.filter((file) => getLastRelevantActivity(file) < oldThreshold)
  const folders = buildFolderSummaries(files, basePath)

  const stats: ScanStats = {
    totalFiles: files.length,
    totalSize: files.reduce((sum, file) => sum + file.size, 0),
    duplicateCount: duplicates.reduce((sum, group) => sum + group.files.length, 0),
    duplicateSize,
    temporalCount: temporals.length,
    temporalSize: temporals.reduce((sum, file) => sum + file.size, 0),
    largeFileCount: largeFiles.length,
    largeFileSize: largeFiles.reduce((sum, file) => sum + file.size, 0),
    oldFileCount: oldFiles.length,
    oldFileSize: oldFiles.reduce((sum, file) => sum + file.size, 0),
  }

  const recoverablePaths = new Map<string, number>()

  for (const group of duplicates) {
    for (const file of group.files.slice(1)) {
      recoverablePaths.set(file.path, file.size)
    }
  }

  for (const file of [...temporals, ...largeFiles, ...oldFiles]) {
    recoverablePaths.set(file.path, file.size)
  }

  return {
    files: [...files].sort((a, b) => b.size - a.size),
    duplicates: duplicates.sort((a, b) => b.wastedSpace - a.wastedSpace),
    temporals: [...temporals].sort((a, b) => b.size - a.size),
    largeFiles: [...largeFiles].sort((a, b) => b.size - a.size),
    oldFiles: [...oldFiles].sort((a, b) => b.size - a.size),
    folders,
    totalRecoverable: Array.from(recoverablePaths.values()).reduce((sum, size) => sum + size, 0),
    stats,
  }
}

export function getLastRelevantActivity(file: FileInfo): number {
  return file.lastModified || file.lastAccessed || 0
}

function isTemporalFile(file: FileInfo): boolean {
  if (TEMPORAL_EXTENSIONS.includes(file.extension) || TEMPORAL_EXTENSIONS.includes(file.name)) {
    return true
  }

  const normalizedPath = file.path.replace(/\\/g, '/').toLowerCase()
  return TEMPORAL_PATTERNS.some((pattern) => pattern.test(file.name) || pattern.test(normalizedPath))
}

function buildFolderSummaries(files: FileInfo[], basePath: string): FolderInfo[] {
  const folderMap = new Map<string, { size: number; count: number; subfolders: Set<string> }>()

  for (const file of files) {
    let currentFolder = dirnameOf(file.path)
    let childFolder: string | null = null

    while (isWithinBasePath(currentFolder, basePath)) {
      const existing = folderMap.get(currentFolder) || {
        size: 0,
        count: 0,
        subfolders: new Set<string>(),
      }

      existing.size += file.size
      existing.count += 1

      if (childFolder) {
        existing.subfolders.add(childFolder)
      }

      folderMap.set(currentFolder, existing)

      if (currentFolder === basePath) {
        break
      }

      childFolder = currentFolder
      const parentFolder = dirnameOf(currentFolder)
      if (parentFolder === currentFolder) {
        break
      }
      currentFolder = parentFolder
    }
  }

  return Array.from(folderMap.entries())
    .map(([folderPath, data]) => ({
      path: folderPath,
      name: basenameOf(folderPath) || folderPath,
      size: data.size,
      fileCount: data.count,
      subfolders: data.subfolders.size,
    }))
    .sort((a, b) => b.size - a.size)
    .slice(0, 50)
}

function isWithinBasePath(folderPath: string, basePath: string): boolean {
  const normalizedFolder = normalizePath(folderPath).toLowerCase()
  const normalizedBase = normalizePath(basePath).toLowerCase()
  return normalizedFolder === normalizedBase || normalizedFolder.startsWith(`${normalizedBase}/`)
}

function normalizePath(filePath: string): string {
  return filePath.replace(/\\/g, '/').replace(/\/+$/g, '')
}

function dirnameOf(filePath: string): string {
  const lastSeparatorIndex = Math.max(filePath.lastIndexOf('/'), filePath.lastIndexOf('\\'))

  if (lastSeparatorIndex <= 0) {
    return filePath
  }

  return filePath.slice(0, lastSeparatorIndex)
}

function basenameOf(filePath: string): string {
  const lastSeparatorIndex = Math.max(filePath.lastIndexOf('/'), filePath.lastIndexOf('\\'))

  if (lastSeparatorIndex === -1) {
    return filePath
  }

  return filePath.slice(lastSeparatorIndex + 1)
}

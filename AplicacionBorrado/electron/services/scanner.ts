import os from 'os'
import path from 'path'
import fg from 'fast-glob'
import { calculateHash } from './hash'
import {
  FileInfo,
  FolderInfo,
  DuplicateGroup,
  ScanResult,
  ScanStats,
  TEMPORAL_EXTENSIONS,
  TEMPORAL_PATTERNS,
  LARGE_FILE_THRESHOLD,
  OLD_FILE_DAYS,
} from '../types'

interface ProgressCallback {
  (progress: { phase: string; current: number; total: number; currentFile?: string }): void
}

function pLimit(concurrency: number) {
  let activeCount = 0
  const queue: (() => void)[] = []

  const next = () => {
    if (queue.length > 0 && activeCount < concurrency) {
      activeCount++
      const task = queue.shift()!
      task()
    }
  }

  const run = async <T>(fn: () => Promise<T>): Promise<T> => {
    return new Promise((resolve, reject) => {
      const execute = async () => {
        try {
          const result = await fn()
          resolve(result)
        } catch (err) {
          reject(err)
        } finally {
          activeCount--
          next()
        }
      }

      if (activeCount < concurrency) {
        activeCount++
        execute()
      } else {
        queue.push(execute)
      }
    })
  }

  return run
}

export async function scanFolder(
  folderPath: string,
  onProgress: ProgressCallback
): Promise<ScanResult> {
  onProgress({ phase: 'scanning', current: 0, total: 100 })

  const files = await scanFiles(folderPath, onProgress)

  onProgress({ phase: 'hashing', current: 0, total: files.length })
  const filesWithHash = await computeHashes(files, onProgress)

  onProgress({ phase: 'analyzing', current: 0, total: 1 })
  const result = analyzeFiles(filesWithHash, folderPath)
  onProgress({ phase: 'complete', current: 1, total: 1 })

  return result
}

async function scanFiles(
  folderPath: string,
  onProgress: ProgressCallback
): Promise<FileInfo[]> {
  const entries = await fg(['**/*'], {
    cwd: folderPath,
    followSymbolicLinks: false,
    onlyFiles: true,
    stats: true,
    ignore: ['**/node_modules/**', '**/.git/**', '**/dist/**', '**/build/**'],
  })

  const files: FileInfo[] = []
  const total = entries.length

  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i]
    const fullPath = path.join(folderPath, entry.path)

    if (entry.stats) {
      files.push({
        path: fullPath,
        name: path.basename(entry.path),
        size: entry.stats.size,
        extension: path.extname(entry.path).toLowerCase(),
        lastAccessed: entry.stats.atimeMs,
        lastModified: entry.stats.mtimeMs,
        created: entry.stats.birthtimeMs,
        isDirectory: false,
      })
    }

    if (i % 100 === 0) {
      onProgress({
        phase: 'scanning',
        current: i,
        total,
        currentFile: entry.path,
      })
    }
  }

  onProgress({
    phase: 'scanning',
    current: total,
    total,
    currentFile: total > 0 ? entries[total - 1].path : undefined,
  })

  return files
}

async function computeHashes(
  files: FileInfo[],
  onProgress: ProgressCallback
): Promise<FileInfo[]> {
  const sizeGroups = new Map<number, FileInfo[]>()
  for (const file of files) {
    const group = sizeGroups.get(file.size) || []
    group.push(file)
    sizeGroups.set(file.size, group)
  }

  const candidates = Array.from(sizeGroups.values())
    .filter((group) => group.length > 1)
    .flat()

  if (candidates.length === 0) {
    onProgress({ phase: 'hashing', current: 0, total: 0 })
    return files
  }

  const concurrency = Math.min(Math.max(os.cpus().length, 2), 8)
  const limit = pLimit(concurrency)
  const hashes = new Map<string, string>()
  let completed = 0

  const hashPromises = candidates.map((file) =>
    limit(async () => {
      try {
        hashes.set(file.path, await calculateHash(file.path))
      } catch {
        // Si no se puede leer el archivo, se omite del anÃ¡lisis de duplicados.
      } finally {
        completed++
        if (completed === 1 || completed % 10 === 0 || completed === candidates.length) {
          onProgress({
            phase: 'hashing',
            current: completed,
            total: candidates.length,
            currentFile: file.name,
          })
        }
      }
    })
  )

  await Promise.all(hashPromises)

  return files.map((file) => {
    const hash = hashes.get(file.path)
    return hash ? { ...file, hash } : file
  })
}

function analyzeFiles(files: FileInfo[], basePath: string): ScanResult {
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

  const temporals = files.filter((file) => isTemporal(file))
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

function isTemporal(file: FileInfo): boolean {
  if (TEMPORAL_EXTENSIONS.includes(file.extension) || TEMPORAL_EXTENSIONS.includes(file.name)) {
    return true
  }

  const normalizedPath = file.path.replace(/\\/g, '/').toLowerCase()
  return TEMPORAL_PATTERNS.some((pattern) => pattern.test(file.name) || pattern.test(normalizedPath))
}

function getLastRelevantActivity(file: FileInfo): number {
  return file.lastModified || file.lastAccessed || 0
}

function buildFolderSummaries(files: FileInfo[], basePath: string): FolderInfo[] {
  const folderMap = new Map<string, { size: number; count: number; subfolders: Set<string> }>()

  for (const file of files) {
    let currentFolder = path.dirname(file.path)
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
      const parentFolder = path.dirname(currentFolder)
      if (parentFolder === currentFolder) {
        break
      }
      currentFolder = parentFolder
    }
  }

  return Array.from(folderMap.entries())
    .map(([folderPath, data]) => ({
      path: folderPath,
      name: path.basename(folderPath) || folderPath,
      size: data.size,
      fileCount: data.count,
      subfolders: data.subfolders.size,
    }))
    .sort((a, b) => b.size - a.size)
    .slice(0, 50)
}

function isWithinBasePath(folderPath: string, basePath: string): boolean {
  const relative = path.relative(basePath, folderPath)
  return relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative))
}

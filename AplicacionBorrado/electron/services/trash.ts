import { shell } from 'electron'
import path from 'path'

interface TrashResult {
  success: boolean
  path: string
  error?: string
}

export async function moveToTrash(filePaths: string[]): Promise<TrashResult[]> {
  const results: TrashResult[] = []

  for (const filePath of filePaths) {
    try {
      // Use Electron's shell.trashItem API
      await shell.trashItem(filePath)
      results.push({
        success: true,
        path: filePath,
      })
    } catch (error) {
      results.push({
        success: false,
        path: filePath,
        error: (error as Error).message,
      })
    }
  }

  return results
}
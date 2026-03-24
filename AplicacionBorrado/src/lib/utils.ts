import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatBytes(bytes: number, decimals = 2): string {
  if (bytes === 0) return '0 Bytes'

  const k = 1024
  const dm = decimals < 0 ? 0 : decimals
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB', 'PB']

  const i = Math.floor(Math.log(bytes) / Math.log(k))

  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i]
}

export function formatDate(timestamp: number): string {
  const date = new Date(timestamp)
  return date.toLocaleDateString('es-ES', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export function formatRelativeTime(timestamp: number): string {
  const now = Date.now()
  const diff = now - timestamp

  const seconds = Math.floor(diff / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)
  const months = Math.floor(days / 30)
  const years = Math.floor(days / 365)

  if (years > 0) return `hace ${years} ${years === 1 ? 'año' : 'años'}`
  if (months > 0) return `hace ${months} ${months === 1 ? 'mes' : 'meses'}`
  if (days > 0) return `hace ${days} ${days === 1 ? 'día' : 'días'}`
  if (hours > 0) return `hace ${hours} ${hours === 1 ? 'hora' : 'horas'}`
  if (minutes > 0) return `hace ${minutes} ${minutes === 1 ? 'minuto' : 'minutos'}`
  return 'hace poco'
}

export function getFileExtension(filename: string): string {
  const ext = filename.slice((filename.lastIndexOf('.') - 1 >>> 0) + 2)
  return ext ? '.' + ext.toLowerCase() : ''
}

export function getFileIcon(extension: string): string {
  const icons: Record<string, string> = {
    '.pdf': 'file-text',
    '.doc': 'file-text',
    '.docx': 'file-text',
    '.xls': 'file-spreadsheet',
    '.xlsx': 'file-spreadsheet',
    '.ppt': 'presentation',
    '.pptx': 'presentation',
    '.jpg': 'image',
    '.jpeg': 'image',
    '.png': 'image',
    '.gif': 'image',
    '.mp4': 'video',
    '.avi': 'video',
    '.mkv': 'video',
    '.mp3': 'music',
    '.wav': 'music',
    '.zip': 'archive',
    '.rar': 'archive',
    '.7z': 'archive',
    '.exe': 'application',
    '.msi': 'application',
    '.tmp': 'file-x',
    '.log': 'file-x',
    '.cache': 'file-x',
  }
  return icons[extension.toLowerCase()] || 'file'
}
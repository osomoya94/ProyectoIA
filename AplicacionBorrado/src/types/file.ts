export interface FileInfo {
  path: string;
  name: string;
  size: number;
  extension: string;
  lastAccessed: number;
  lastModified: number;
  created: number;
  isDirectory: boolean;
  hash?: string;
}

export interface DuplicateGroup {
  hash: string;
  size: number;
  files: FileInfo[];
  wastedSpace: number;
}

export interface FolderInfo {
  path: string;
  name: string;
  size: number;
  fileCount: number;
  subfolders: number;
}

export interface ScanProgress {
  phase: 'scanning' | 'hashing' | 'analyzing' | 'complete';
  current: number;
  total: number;
  currentFile?: string;
}

export interface ScanResult {
  files: FileInfo[];
  duplicates: DuplicateGroup[];
  temporals: FileInfo[];
  largeFiles: FileInfo[];
  oldFiles: FileInfo[];
  folders: FolderInfo[];
  totalRecoverable: number;
  stats: ScanStats;
}

export interface ScanStats {
  totalFiles: number;
  totalSize: number;
  duplicateCount: number;
  duplicateSize: number;
  temporalCount: number;
  temporalSize: number;
  largeFileCount: number;
  largeFileSize: number;
  oldFileCount: number;
  oldFileSize: number;
}

export interface FileFilter {
  type: 'all' | 'duplicates' | 'temporals' | 'large' | 'old';
  minSize?: number;
  maxSize?: number;
  extensions?: string[];
}

export interface TrashResult {
  success: boolean;
  path: string;
  error?: string;
}

// Constantes
export const TEMPORAL_EXTENSIONS = [
  '.tmp', '.temp', '.log', '.cache', '.bak', '.old',
  '.swp', '.swo', '.DS_Store', 'Thumbs.db', '.pid',
  '.lock', '.part', '.crdownload', '.download'
];

export const TEMPORAL_PATTERNS = [
  /^~\$/,            // Archivos temporales de Office
  /^\.~lock\./,      // Archivos de bloqueo
  /cache/i,          // Carpetas de cache
  /temp/i,           // Carpetas temporales
  /tmp/i,            // Archivos temporales
];

export const LARGE_FILE_THRESHOLD = 100 * 1024 * 1024; // 100 MB
export const OLD_FILE_DAYS = 90; // 90 días
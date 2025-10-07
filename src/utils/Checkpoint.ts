import type { FileNode, CheckpointList, CheckpointFileData } from '@interfaces/index'
import { MerkleTreeUtils } from '@utils/index'
import crypto from 'node:crypto'
import path from 'node:path'
import fs from 'node:fs'

/** System directories that should never be touched */
const systemDirectories: string[] = ['.git', 'node_modules', 'dist', 'build']

/**
 * Utility class for managing project checkpoints with Merkle tree verification.
 * @description Provides methods to create, manage, and restore project checkpoints with file integrity verification.
 */
export class CheckpointUtils {
  /** Checkpoints directory name */
  private static readonly checkpointDir: string = '.checkpoints'
  /** Storage directory path for checkpoint files */
  private readonly storageDir: string
  /** Merkle tree instance for file integrity verification */
  private merkleTree: MerkleTreeUtils
  /** Array of checkpoint metadata */
  private checkpoints: CheckpointList[] = []

  /**
   * Creates a new CheckpointUtils instance.
   * @description Initializes checkpoint management for the specified project path.
   * @param projectPath - Root path of the project to manage
   */
  constructor(projectPath: string) {
    this.storageDir = path.join(projectPath, CheckpointUtils.checkpointDir)
    this.merkleTree = new MerkleTreeUtils()
    this.loadCheckpoints()
  }

  /**
   * Creates a new checkpoint with current project state.
   * @description Generates a checkpoint containing all current files and their Merkle tree.
   * @param description - Human-readable description of the checkpoint
   * @returns Checkpoint metadata object
   */
  createCheckpoint(description: string): CheckpointList {
    this.ensureStorageDir()
    const checkpoint: CheckpointList = {
      id: crypto.randomUUID(),
      timestamp: Date.now(),
      description,
      rootHash: this.merkleTree.getRootHash(),
      fileCount: this.merkleTree.getFiles().length,
      totalSize: this.merkleTree
        .getFiles()
        .reduce((sum: number, file: FileNode) => sum + file.size, 0)
    }
    this.checkpoints.push(checkpoint)
    this.saveCheckpoints()
    const checkpointFile: string = path.join(this.storageDir, `${checkpoint.id}.json`)
    fs.writeFileSync(
      checkpointFile,
      JSON.stringify(
        {
          ...checkpoint,
          files: this.merkleTree.getFiles(),
          merkleTree: this.merkleTree.getRoot()
        },
        null,
        2
      )
    )
    return checkpoint
  }

  /**
   * Deletes a checkpoint and its associated files.
   * @description Removes checkpoint metadata and deletes the checkpoint file from storage.
   * @param checkpointId - Unique identifier of the checkpoint to delete
   * @returns True if checkpoint was deleted, false if not found
   */
  deleteCheckpoint(checkpointId: string): boolean {
    const index: number = this.checkpoints.findIndex((c: CheckpointList) => c.id === checkpointId)
    if (index === -1) {
      return false
    }
    this.checkpoints.splice(index, 1)
    this.saveCheckpoints()
    const checkpointFile: string = path.join(this.storageDir, `${checkpointId}.json`)
    if (fs.existsSync(checkpointFile)) {
      fs.unlinkSync(checkpointFile)
    }
    return true
  }

  /**
   * Lists all available checkpoints.
   * @description Returns a copy of all checkpoint metadata.
   * @returns Array of checkpoint metadata objects
   */
  listCheckpoints(): CheckpointList[] {
    return [...this.checkpoints]
  }

  /**
   * Restores project files to a specific checkpoint state.
   * @description Recreates all files from the checkpoint and updates the Merkle tree.
   * @param checkpointId - Unique identifier of the checkpoint to restore
   * @param projectPath - Root path where files should be restored
   * @returns True if restoration was successful, false otherwise
   */
  restoreToCheckpoint(checkpointId: string, projectPath: string): boolean {
    const checkpoint: CheckpointList | undefined = this.checkpoints.find(
      (c: CheckpointList) => c.id === checkpointId
    )
    if (!checkpoint) {
      return false
    }
    const checkpointFile: string = path.join(this.storageDir, `${checkpointId}.json`)
    if (!fs.existsSync(checkpointFile)) {
      return false
    }
    const checkpointData: CheckpointFileData = JSON.parse(
      fs.readFileSync(checkpointFile, 'utf8')
    ) as CheckpointFileData
    const { files }: { files: FileNode[] } = checkpointData
    const checkpointFilePaths: Set<string> = new Set(files.map((f: FileNode) => f.path))
    const removeExtraFiles: (dir: string, basePath?: string) => void = (
      dir: string,
      basePath: string = ''
    ): void => {
      const items: string[] = fs.readdirSync(dir)
      for (const item of items) {
        const fullPath: string = path.join(dir, item)
        const relativePath: string = path.join(basePath, item)
        const stats: fs.Stats = fs.statSync(fullPath)
        if (item === CheckpointUtils.checkpointDir || systemDirectories.includes(item)) {
          continue
        }
        if (stats.isDirectory()) {
          const shouldExist: boolean = Array.from(checkpointFilePaths).some((filePath: string) =>
            filePath.startsWith(`${relativePath}/`)
          )
          if (!shouldExist) {
            fs.rmSync(fullPath, { recursive: true, force: true })
          } else {
            removeExtraFiles(fullPath, relativePath)
          }
        } else if (stats.isFile() && !checkpointFilePaths.has(relativePath)) {
          fs.unlinkSync(fullPath)
        }
      }
    }
    removeExtraFiles(projectPath)
    for (const file of files) {
      const filePath: string = path.join(projectPath, file.path)
      const dir: string = path.dirname(filePath)
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true })
      }
      fs.writeFileSync(filePath, file.content)
    }
    this.merkleTree = new MerkleTreeUtils(files)
    return true
  }

  /**
   * Scans project directory and builds Merkle tree.
   * @description Recursively scans the project directory, excluding common build/cache directories.
   * @param projectPath - Root path of the project to scan
   * @throws Error if project directory doesn't exist or can't be accessed
   */
  scanProject(projectPath: string): void {
    if (!fs.existsSync(projectPath)) {
      throw new Error(`Project directory does not exist: ${projectPath}`)
    }
    const stats: fs.Stats = fs.statSync(projectPath)
    if (!stats.isDirectory()) {
      throw new Error(`Project path is not a directory: ${projectPath}`)
    }
    const files: FileNode[] = []
    const scanDir: (dir: string, basePath?: string) => void = (
      dir: string,
      basePath: string = ''
    ): void => {
      const items: string[] = fs.readdirSync(dir)
      for (const item of items) {
        const fullPath: string = path.join(dir, item)
        const relativePath: string = path.join(basePath, item)
        const stats: fs.Stats = fs.statSync(fullPath)
        if (
          stats.isDirectory() &&
          !systemDirectories.includes(item) &&
          item !== CheckpointUtils.checkpointDir
        ) {
          scanDir(fullPath, relativePath)
        } else if (
          stats.isFile() &&
          !['.DS_Store', '*.log', '*.tmp'].some((pattern: string) =>
            item.includes(pattern.replace('*', ''))
          )
        ) {
          const content: string = fs.readFileSync(fullPath, 'utf8')
          const hash: string = crypto.createHash('sha256').update(content).digest('hex')
          files.push({
            path: relativePath,
            content,
            hash,
            size: stats.size,
            mtime: stats.mtime.getTime()
          })
        }
      }
    }
    scanDir(projectPath)
    this.merkleTree = new MerkleTreeUtils(files)
  }

  /**
   * Ensures storage directory exists.
   * @description Creates the checkpoint storage directory if it doesn't exist.
   */
  private ensureStorageDir(): void {
    if (!fs.existsSync(this.storageDir)) {
      fs.mkdirSync(this.storageDir, { recursive: true })
    }
  }

  /**
   * Loads checkpoint metadata from storage.
   * @description Reads and parses checkpoint entries from the storage file.
   */
  private loadCheckpoints(): void {
    const entriesFile: string = path.join(this.storageDir, 'entries.json')
    if (fs.existsSync(entriesFile)) {
      const data: unknown = JSON.parse(fs.readFileSync(entriesFile, 'utf8'))
      if (Array.isArray(data)) {
        this.checkpoints = data as CheckpointList[]
      } else if (data !== null && typeof data === 'object' && 'checkpoints' in data) {
        this.checkpoints = (data as { checkpoints: CheckpointList[] }).checkpoints ?? []
      } else {
        this.checkpoints = []
      }
    }
  }

  /**
   * Saves checkpoint metadata to storage.
   * @description Writes current checkpoint entries to the storage file.
   */
  private saveCheckpoints(): void {
    this.ensureStorageDir()
    const entriesFile: string = path.join(this.storageDir, 'entries.json')
    fs.writeFileSync(entriesFile, JSON.stringify(this.checkpoints, null, 2))
  }
}

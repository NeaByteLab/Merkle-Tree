/**
 * Data structure for storing checkpoint file information.
 */
export interface CheckpointFileData {
  /** Array of file nodes stored in the checkpoint */
  files: FileNode[]
}

/**
 * Metadata for a project checkpoint.
 */
export interface CheckpointList {
  /** Unique identifier for the checkpoint */
  id: string
  /** Human-readable description of the checkpoint */
  description: string
  /** Number of files included in the checkpoint */
  fileCount: number
  /** Root hash of the Merkle tree at checkpoint creation */
  rootHash: string
  /** Timestamp when the checkpoint was created */
  timestamp: number
  /** Total size in bytes of all files in the checkpoint */
  totalSize: number
}

/**
 * Representation of a file with its content and metadata.
 */
export interface FileNode {
  /** SHA-256 hash of the file content */
  hash: string
  /** Complete file content as string */
  content: string
  /** Last modification time in milliseconds */
  mtime: number
  /** Relative file path from project root */
  path: string
  /** File size in bytes */
  size: number
}

/**
 * Node structure for Merkle tree implementation.
 */
export interface MerkleNode {
  /** Hash value of this node */
  hash: string
  /** File data if this is a leaf node */
  data?: FileNode
  /** Left child node */
  left?: MerkleNode | undefined
  /** Right child node */
  right?: MerkleNode | undefined
}

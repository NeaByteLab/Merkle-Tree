import type { FileNode, MerkleNode } from '@interfaces/index'
import crypto from 'node:crypto'

/**
 * Utility class for managing Merkle trees with file integrity verification.
 * @description Provides methods to build, maintain, and verify Merkle trees for file collections.
 */
export class MerkleTreeUtils {
  /** Root node of the Merkle tree */
  private root: MerkleNode | null = null
  /** Array of files managed by this Merkle tree */
  private readonly files: FileNode[] = []

  /**
   * Creates a new MerkleTreeUtils instance.
   * @description Initializes the Merkle tree with the provided files and builds the tree structure.
   * @param files - Array of files to include in the Merkle tree
   */
  constructor(files: FileNode[] = []) {
    this.files = files
    this.buildTree()
  }

  /**
   * Retrieves all files in the Merkle tree.
   * @description Returns a copy of the files array to prevent external modification.
   * @returns Array of file nodes
   */
  getFiles(): FileNode[] {
    return [...this.files]
  }

  /**
   * Retrieves the root node of the Merkle tree.
   * @description Returns the root node which contains the complete tree structure.
   * @returns Root node or null if tree is empty
   */
  getRoot(): MerkleNode | null {
    return this.root
  }

  /**
   * Retrieves the root hash of the Merkle tree.
   * @description Returns the hash value of the root node, representing the entire tree.
   * @returns Root hash string or empty string if tree is empty
   */
  getRootHash(): string {
    return this.root?.hash ?? ''
  }

  /**
   * Builds the Merkle tree structure from the current files.
   * @description Creates leaf nodes from files and builds parent nodes up to the root.
   */
  private buildTree(): void {
    if (this.files.length === 0) {
      this.root = null
      return
    }
    const leaves: MerkleNode[] = this.files.map((file: FileNode) => ({
      hash: file.hash,
      data: file
    }))
    let currentLevel: MerkleNode[] = leaves
    while (currentLevel.length > 1) {
      const nextLevel: MerkleNode[] = []
      for (let i: number = 0; i < currentLevel.length; i += 2) {
        const left: MerkleNode = currentLevel[i] as MerkleNode
        const right: MerkleNode = currentLevel[i + 1] ?? left
        const combinedHash: string = this.hash((left?.hash ?? '') + (right?.hash ?? ''))
        nextLevel.push({
          hash: combinedHash,
          left,
          right
        })
      }
      currentLevel = nextLevel
    }
    this.root = currentLevel[0] ?? null
  }

  /**
   * Generates SHA-256 hash for the given content.
   * @description Creates a cryptographic hash using SHA-256 algorithm.
   * @param content - String content to hash
   * @returns Hexadecimal hash string
   */
  private hash(content: string): string {
    return crypto.createHash('sha256').update(content).digest('hex')
  }
}

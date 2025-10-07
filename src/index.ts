import type { CheckpointList } from '@interfaces/index'
import { CheckpointUtils } from '@utils/index'

/**
 * Static class for checkpoint management operations.
 * @description Provides simple static methods for checkpoint operations.
 */
export default class Checkpoint {
  /**
   * Creates a new checkpoint for the project.
   * @param projectPath - Root path of the project
   * @param description - Description for the checkpoint
   * @returns Checkpoint metadata
   */
  static create(projectPath: string, description: string): CheckpointList {
    const manager: CheckpointUtils = new CheckpointUtils(projectPath)
    manager.scanProject(projectPath)
    return manager.createCheckpoint(description)
  }

  /**
   * Gets all checkpoints for a project.
   * @param projectPath - Root path of the project
   * @returns Array of checkpoint metadata
   */
  static get(projectPath: string): CheckpointList[] {
    const manager: CheckpointUtils = new CheckpointUtils(projectPath)
    return manager.listCheckpoints()
  }

  /**
   * Restores the project to a specific checkpoint.
   * @param projectPath - Root path of the project
   * @param checkpointId - ID of the checkpoint to restore
   * @returns True if restore was successful
   */
  static restore(projectPath: string, checkpointId: string): boolean {
    const manager: CheckpointUtils = new CheckpointUtils(projectPath)
    return manager.restoreToCheckpoint(checkpointId, projectPath)
  }

  /**
   * Deletes a specific checkpoint.
   * @param projectPath - Root path of the project
   * @param checkpointId - ID of the checkpoint to delete
   * @returns True if deletion was successful
   */
  static delete(projectPath: string, checkpointId: string): boolean {
    const manager: CheckpointUtils = new CheckpointUtils(projectPath)
    return manager.deleteCheckpoint(checkpointId)
  }
}

/**
 * Export all interfaces and utils
 * @description Re-exports all interfaces and utils for convenient importing.
 */
export * from '@interfaces/index'

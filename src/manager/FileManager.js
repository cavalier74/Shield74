import fs from 'fs';
import path from 'path';
import { promisify } from 'util';
import crypto from 'crypto';

const readFile = promisify(fs.readFile);
const writeFile = promisify(fs.writeFile);
const mkdir = promisify(fs.mkdir);
const copyFile = promisify(fs.copyFile);
const rename = promisify(fs.rename);
const unlink = promisify(fs.unlink);
const rmdir = promisify(fs.rmdir);
const stat = promisify(fs.stat);

/**
 * FileManager - Handles file and directory replacement, updates, and backups
 */
export class FileManager {
  constructor(options = {}) {
    this.options = {
      backupDir: options.backupDir || '.backup',
      createBackups: options.createBackups !== false,
      verifyChecksums: options.verifyChecksums || false,
      dryRun: options.dryRun || false,
      overwriteExisting: options.overwriteExisting !== false,
      preserveTimestamps: options.preserveTimestamps || true
    };

    this.operations = [];
    this.backups = [];
  }

  /**
   * Replace a file with a new version
   */
  async replaceFile(sourcePath, targetPath, options = {}) {
    const operation = {
      type: 'replace',
      source: sourcePath,
      target: targetPath,
      timestamp: new Date().toISOString(),
      status: 'pending'
    };

    this.operations.push(operation);

    try {
      // Verify source exists
      await stat(sourcePath);

      // Check if target exists
      let targetExists = false;
      try {
        await stat(targetPath);
        targetExists = true;
      } catch {
        targetExists = false;
      }

      if (targetExists && !this.options.overwriteExisting && !options.force) {
        throw new Error(`Target file already exists: ${targetPath}`);
      }

      // Create backup if needed
      if (targetExists && this.options.createBackups) {
        await this.createBackup(targetPath);
      }

      // Verify checksum if enabled
      if (this.options.verifyChecksums && options.expectedChecksum) {
        const actualChecksum = await this.calculateChecksum(sourcePath);
        if (actualChecksum !== options.expectedChecksum) {
          throw new Error('Checksum verification failed');
        }
      }

      // Perform the replacement
      if (!this.options.dryRun) {
        // Ensure target directory exists
        const targetDir = path.dirname(targetPath);
        await this.ensureDirectory(targetDir);

        // Copy file
        await copyFile(sourcePath, targetPath);

        // Preserve timestamps if enabled
        if (this.options.preserveTimestamps) {
          const sourceStats = await stat(sourcePath);
          await fs.promises.utimes(targetPath, sourceStats.atime, sourceStats.mtime);
        }
      }

      operation.status = 'completed';
      return {
        success: true,
        operation,
        dryRun: this.options.dryRun
      };
    } catch (error) {
      operation.status = 'failed';
      operation.error = error.message;
      throw error;
    }
  }

  /**
   * Update a file only if it has changed
   */
  async updateFile(sourcePath, targetPath, options = {}) {
    try {
      // Check if target exists
      let targetExists = false;
      try {
        await stat(targetPath);
        targetExists = true;
      } catch {
        targetExists = false;
      }

      if (!targetExists) {
        // Target doesn't exist, perform replace
        return await this.replaceFile(sourcePath, targetPath, options);
      }

      // Compare files
      const sourceChecksum = await this.calculateChecksum(sourcePath);
      const targetChecksum = await this.calculateChecksum(targetPath);

      if (sourceChecksum === targetChecksum) {
        return {
          success: true,
          skipped: true,
          reason: 'Files are identical'
        };
      }

      // Files are different, perform replacement
      return await this.replaceFile(sourcePath, targetPath, options);
    } catch (error) {
      throw new Error(`Failed to update file: ${error.message}`);
    }
  }

  /**
   * Batch replace multiple files
   */
  async batchReplace(fileMap, options = {}) {
    const results = [];

    for (const [sourcePath, targetPath] of Object.entries(fileMap)) {
      try {
        const result = await this.replaceFile(sourcePath, targetPath, options);
        results.push({ sourcePath, targetPath, ...result });
      } catch (error) {
        results.push({
          sourcePath,
          targetPath,
          success: false,
          error: error.message
        });

        if (options.stopOnError) {
          break;
        }
      }
    }

    return {
      total: Object.keys(fileMap).length,
      succeeded: results.filter(r => r.success).length,
      failed: results.filter(r => !r.success).length,
      results
    };
  }

  /**
   * Batch update multiple files
   */
  async batchUpdate(fileMap, options = {}) {
    const results = [];

    for (const [sourcePath, targetPath] of Object.entries(fileMap)) {
      try {
        const result = await this.updateFile(sourcePath, targetPath, options);
        results.push({ sourcePath, targetPath, ...result });
      } catch (error) {
        results.push({
          sourcePath,
          targetPath,
          success: false,
          error: error.message
        });

        if (options.stopOnError) {
          break;
        }
      }
    }

    return {
      total: Object.keys(fileMap).length,
      succeeded: results.filter(r => r.success && !r.skipped).length,
      failed: results.filter(r => !r.success).length,
      skipped: results.filter(r => r.skipped).length,
      results
    };
  }

  /**
   * Create a backup of a file
   */
  async createBackup(filePath) {
    const timestamp = new Date().toISOString().replace(/:/g, '-');
    const fileName = path.basename(filePath);
    const backupFileName = `${fileName}.${timestamp}.backup`;
    const backupPath = path.join(this.options.backupDir, backupFileName);

    // Ensure backup directory exists
    await this.ensureDirectory(this.options.backupDir);

    // Copy file to backup
    await copyFile(filePath, backupPath);

    const backup = {
      original: filePath,
      backup: backupPath,
      timestamp,
      size: (await stat(backupPath)).size
    };

    this.backups.push(backup);

    return backup;
  }

  /**
   * Restore a file from backup
   */
  async restoreFromBackup(backupPath, targetPath) {
    try {
      await copyFile(backupPath, targetPath);
      return { success: true, restored: targetPath };
    } catch (error) {
      throw new Error(`Failed to restore from backup: ${error.message}`);
    }
  }

  /**
   * Rollback recent operations
   */
  async rollback(count = 1) {
    const toRollback = this.backups.slice(-count);
    const results = [];

    for (const backup of toRollback) {
      try {
        await this.restoreFromBackup(backup.backup, backup.original);
        results.push({
          success: true,
          file: backup.original
        });
      } catch (error) {
        results.push({
          success: false,
          file: backup.original,
          error: error.message
        });
      }
    }

    return {
      rolledBack: results.filter(r => r.success).length,
      failed: results.filter(r => !r.success).length,
      results
    };
  }

  /**
   * Synchronize directories based on schematic
   */
  async syncFromSchematic(schematic, targetRoot, options = {}) {
    const operations = [];

    const traverse = async (node, currentPath) => {
      const targetPath = path.join(targetRoot, currentPath);

      if (node.type === 'directory') {
        // Ensure directory exists
        await this.ensureDirectory(targetPath);

        if (node.children) {
          for (const child of node.children) {
            const childPath = path.join(currentPath, child.name);
            await traverse(child, childPath);
          }
        }
      } else if (node.type === 'file') {
        // Handle file based on options
        if (options.updateOnly) {
          operations.push({
            type: 'update',
            source: node.path,
            target: targetPath
          });
        } else {
          operations.push({
            type: 'replace',
            source: node.path,
            target: targetPath
          });
        }
      }
    };

    await traverse(schematic.root, '');

    // Execute operations
    const results = [];
    for (const op of operations) {
      try {
        let result;
        if (op.type === 'update') {
          result = await this.updateFile(op.source, op.target, options);
        } else {
          result = await this.replaceFile(op.source, op.target, options);
        }
        results.push({ ...op, ...result });
      } catch (error) {
        results.push({
          ...op,
          success: false,
          error: error.message
        });
      }
    }

    return {
      total: operations.length,
      succeeded: results.filter(r => r.success).length,
      failed: results.filter(r => !r.success).length,
      results
    };
  }

  /**
   * Calculate checksum of a file
   */
  async calculateChecksum(filePath, algorithm = 'sha256') {
    const content = await readFile(filePath);
    return crypto.createHash(algorithm).update(content).digest('hex');
  }

  /**
   * Ensure directory exists, create if not
   */
  async ensureDirectory(dirPath) {
    try {
      await stat(dirPath);
    } catch {
      await mkdir(dirPath, { recursive: true });
    }
  }

  /**
   * Get operation history
   */
  getOperationHistory() {
    return this.operations;
  }

  /**
   * Get backup history
   */
  getBackupHistory() {
    return this.backups;
  }

  /**
   * Clear operation history
   */
  clearHistory() {
    this.operations = [];
  }

  /**
   * Generate operation report
   */
  generateReport() {
    return {
      totalOperations: this.operations.length,
      completed: this.operations.filter(op => op.status === 'completed').length,
      failed: this.operations.filter(op => op.status === 'failed').length,
      pending: this.operations.filter(op => op.status === 'pending').length,
      backups: this.backups.length,
      operations: this.operations
    };
  }
}

export default FileManager;

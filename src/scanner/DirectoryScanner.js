import fs from 'fs';
import path from 'path';
import { promisify } from 'util';

const stat = promisify(fs.stat);
const readdir = promisify(fs.readdir);
const readFile = promisify(fs.readFile);

/**
 * DirectoryScanner - Recursively scans directories and catalogs all contents
 */
export class DirectoryScanner {
  constructor(options = {}) {
    this.options = {
      maxDepth: options.maxDepth || Infinity,
      followSymlinks: options.followSymlinks || false,
      includeHidden: options.includeHidden || false,
      excludePatterns: options.excludePatterns || [
        /node_modules/,
        /\.git$/,
        /\.DS_Store$/,
        /\.backup$/
      ]
    };
  }

  /**
   * Scan a directory and return complete structure
   * @param {string} dirPath - Path to directory to scan
   * @param {number} currentDepth - Current recursion depth
   * @returns {Promise<Object>} Directory structure object
   */
  async scan(dirPath, currentDepth = 0) {
    const absolutePath = path.resolve(dirPath);

    try {
      const stats = await stat(absolutePath);

      if (!stats.isDirectory()) {
        return await this.scanFile(absolutePath);
      }

      if (currentDepth >= this.options.maxDepth) {
        return this.createDirEntry(absolutePath, [], stats);
      }

      const entries = await readdir(absolutePath);
      const children = [];

      for (const entry of entries) {
        const entryPath = path.join(absolutePath, entry);

        // Skip hidden files if not included
        if (!this.options.includeHidden && entry.startsWith('.')) {
          continue;
        }

        // Skip excluded patterns
        if (this.shouldExclude(entryPath)) {
          continue;
        }

        try {
          const entryStats = await stat(entryPath);

          if (entryStats.isSymbolicLink() && !this.options.followSymlinks) {
            continue;
          }

          if (entryStats.isDirectory()) {
            const childDir = await this.scan(entryPath, currentDepth + 1);
            children.push(childDir);
          } else {
            const childFile = await this.scanFile(entryPath);
            children.push(childFile);
          }
        } catch (error) {
          // Skip entries that can't be accessed
          console.warn(`Warning: Could not access ${entryPath}: ${error.message}`);
        }
      }

      return this.createDirEntry(absolutePath, children, stats);
    } catch (error) {
      throw new Error(`Failed to scan directory ${dirPath}: ${error.message}`);
    }
  }

  /**
   * Scan a single file
   * @param {string} filePath - Path to file
   * @returns {Promise<Object>} File entry object
   */
  async scanFile(filePath) {
    const stats = await stat(filePath);
    const name = path.basename(filePath);
    const ext = path.extname(filePath);

    return {
      type: 'file',
      name,
      path: filePath,
      extension: ext,
      size: stats.size,
      created: stats.birthtime,
      modified: stats.mtime,
      accessed: stats.atime,
      mode: stats.mode,
      isReadable: this.checkReadable(filePath),
      isWritable: this.checkWritable(filePath),
      isExecutable: this.checkExecutable(stats.mode)
    };
  }

  /**
   * Create directory entry object
   */
  createDirEntry(dirPath, children, stats) {
    const name = path.basename(dirPath);

    return {
      type: 'directory',
      name,
      path: dirPath,
      created: stats.birthtime,
      modified: stats.mtime,
      accessed: stats.atime,
      children,
      fileCount: this.countFiles(children),
      dirCount: this.countDirs(children),
      totalSize: this.calculateTotalSize(children)
    };
  }

  /**
   * Check if path should be excluded
   */
  shouldExclude(filePath) {
    return this.options.excludePatterns.some(pattern => {
      if (pattern instanceof RegExp) {
        return pattern.test(filePath);
      }
      return filePath.includes(pattern);
    });
  }

  /**
   * Check if file is readable
   */
  checkReadable(filePath) {
    try {
      fs.accessSync(filePath, fs.constants.R_OK);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Check if file is writable
   */
  checkWritable(filePath) {
    try {
      fs.accessSync(filePath, fs.constants.W_OK);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Check if file is executable
   */
  checkExecutable(mode) {
    return (mode & 0o111) !== 0;
  }

  /**
   * Count files in children array
   */
  countFiles(children) {
    return children.filter(child => child.type === 'file').length;
  }

  /**
   * Count directories in children array
   */
  countDirs(children) {
    return children.filter(child => child.type === 'directory').length;
  }

  /**
   * Calculate total size of all children
   */
  calculateTotalSize(children) {
    return children.reduce((total, child) => {
      if (child.type === 'file') {
        return total + child.size;
      } else if (child.type === 'directory') {
        return total + (child.totalSize || 0);
      }
      return total;
    }, 0);
  }

  /**
   * Generate a flat list of all files
   */
  flattenFiles(scanResult) {
    const files = [];

    const traverse = (node) => {
      if (node.type === 'file') {
        files.push(node);
      } else if (node.type === 'directory' && node.children) {
        node.children.forEach(traverse);
      }
    };

    traverse(scanResult);
    return files;
  }

  /**
   * Generate a flat list of all directories
   */
  flattenDirs(scanResult) {
    const dirs = [];

    const traverse = (node) => {
      if (node.type === 'directory') {
        dirs.push(node);
        if (node.children) {
          node.children.forEach(traverse);
        }
      }
    };

    traverse(scanResult);
    return dirs;
  }
}

export default DirectoryScanner;

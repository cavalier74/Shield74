import fs from 'fs';
import path from 'path';
import { promisify } from 'util';

const writeFile = promisify(fs.writeFile);
const readFile = promisify(fs.readFile);

/**
 * SchematicGenerator - Creates and manages directory structure schematics
 */
export class SchematicGenerator {
  constructor() {
    this.version = '1.0.0';
  }

  /**
   * Generate a schematic from a scan result and classifications
   * @param {Object} scanResult - Result from DirectoryScanner
   * @param {Array} classifications - Classifications from FileClassifier
   * @returns {Object} Schematic object
   */
  generate(scanResult, classifications) {
    const classificationMap = new Map();
    classifications.forEach(c => {
      classificationMap.set(c.path, c);
    });

    const schematic = {
      version: this.version,
      generated: new Date().toISOString(),
      root: this.processNode(scanResult, classificationMap)
    };

    return schematic;
  }

  /**
   * Process a single node (file or directory) recursively
   */
  processNode(node, classificationMap) {
    if (node.type === 'file') {
      const classification = classificationMap.get(node.path);

      return {
        type: 'file',
        name: node.name,
        path: node.path,
        extension: node.extension,
        size: node.size,
        purpose: classification ? classification.primaryPurpose : 'unknown',
        confidence: classification ? classification.confidence : 0,
        classifications: classification ? classification.classifications : [],
        checksum: null, // Can be added later
        metadata: {
          created: node.created,
          modified: node.modified,
          isReadable: node.isReadable,
          isWritable: node.isWritable,
          isExecutable: node.isExecutable
        }
      };
    } else if (node.type === 'directory') {
      return {
        type: 'directory',
        name: node.name,
        path: node.path,
        fileCount: node.fileCount,
        dirCount: node.dirCount,
        totalSize: node.totalSize,
        metadata: {
          created: node.created,
          modified: node.modified
        },
        children: node.children ? node.children.map(child =>
          this.processNode(child, classificationMap)
        ) : []
      };
    }
  }

  /**
   * Generate a simplified schematic with only essential information
   */
  generateSimplified(scanResult, classifications) {
    const fullSchematic = this.generate(scanResult, classifications);
    return this.simplify(fullSchematic.root);
  }

  /**
   * Simplify a schematic node
   */
  simplify(node) {
    if (node.type === 'file') {
      return {
        type: 'file',
        name: node.name,
        purpose: node.purpose,
        size: node.size
      };
    } else if (node.type === 'directory') {
      return {
        type: 'directory',
        name: node.name,
        fileCount: node.fileCount,
        children: node.children ? node.children.map(child => this.simplify(child)) : []
      };
    }
  }

  /**
   * Save schematic to a JSON file
   */
  async save(schematic, outputPath) {
    try {
      const json = JSON.stringify(schematic, null, 2);
      await writeFile(outputPath, json, 'utf-8');
      return true;
    } catch (error) {
      throw new Error(`Failed to save schematic: ${error.message}`);
    }
  }

  /**
   * Load schematic from a JSON file
   */
  async load(schematicPath) {
    try {
      const content = await readFile(schematicPath, 'utf-8');
      const schematic = JSON.parse(content);

      // Validate schematic format
      if (!schematic.version || !schematic.root) {
        throw new Error('Invalid schematic format');
      }

      return schematic;
    } catch (error) {
      throw new Error(`Failed to load schematic: ${error.message}`);
    }
  }

  /**
   * Compare two schematics and detect differences
   */
  compare(schematic1, schematic2) {
    const differences = {
      added: [],
      removed: [],
      modified: [],
      unchanged: []
    };

    this.compareNodes(schematic1.root, schematic2.root, differences);

    return differences;
  }

  /**
   * Compare two nodes recursively
   */
  compareNodes(node1, node2, differences, parentPath = '') {
    const path1 = path.join(parentPath, node1.name);
    const path2 = path.join(parentPath, node2 ? node2.name : '');

    if (!node2) {
      differences.removed.push({ path: path1, node: node1 });
      return;
    }

    if (node1.type === 'file' && node2.type === 'file') {
      if (node1.size !== node2.size ||
          node1.metadata.modified !== node2.metadata.modified) {
        differences.modified.push({
          path: path1,
          old: node1,
          new: node2
        });
      } else {
        differences.unchanged.push({ path: path1, node: node1 });
      }
    } else if (node1.type === 'directory' && node2.type === 'directory') {
      // Compare children
      const children1Map = new Map();
      const children2Map = new Map();

      if (node1.children) {
        node1.children.forEach(child => {
          children1Map.set(child.name, child);
        });
      }

      if (node2.children) {
        node2.children.forEach(child => {
          children2Map.set(child.name, child);
        });
      }

      // Check for removed and modified
      for (const [name, child1] of children1Map) {
        const child2 = children2Map.get(name);
        this.compareNodes(child1, child2, differences, path1);
      }

      // Check for added
      for (const [name, child2] of children2Map) {
        if (!children1Map.has(name)) {
          differences.added.push({
            path: path.join(path1, name),
            node: child2
          });
        }
      }
    }
  }

  /**
   * Generate a visual tree representation of the schematic
   */
  generateTree(schematic, options = {}) {
    const maxDepth = options.maxDepth || Infinity;
    const showPurpose = options.showPurpose !== false;
    const showSize = options.showSize || false;

    const lines = [];

    const traverse = (node, depth, prefix, isLast) => {
      if (depth > maxDepth) return;

      const connector = isLast ? '└── ' : '├── ';
      const extension = prefix + connector;

      let line = extension + node.name;

      if (showPurpose && node.purpose) {
        line += ` [${node.purpose}]`;
      }

      if (showSize && node.size) {
        line += ` (${this.formatSize(node.size)})`;
      }

      lines.push(line);

      if (node.type === 'directory' && node.children) {
        const newPrefix = prefix + (isLast ? '    ' : '│   ');

        node.children.forEach((child, index) => {
          const isLastChild = index === node.children.length - 1;
          traverse(child, depth + 1, newPrefix, isLastChild);
        });
      }
    };

    lines.push(schematic.root.name + '/');
    if (schematic.root.children) {
      schematic.root.children.forEach((child, index) => {
        const isLast = index === schematic.root.children.length - 1;
        traverse(child, 1, '', isLast);
      });
    }

    return lines.join('\n');
  }

  /**
   * Format file size in human-readable format
   */
  formatSize(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  /**
   * Generate statistics from schematic
   */
  generateStats(schematic) {
    const stats = {
      totalFiles: 0,
      totalDirs: 0,
      totalSize: 0,
      byPurpose: {},
      byExtension: {},
      avgFileSize: 0,
      largestFile: null,
      smallestFile: null
    };

    const traverse = (node) => {
      if (node.type === 'file') {
        stats.totalFiles++;
        stats.totalSize += node.size;

        // Track by purpose
        if (node.purpose) {
          stats.byPurpose[node.purpose] = (stats.byPurpose[node.purpose] || 0) + 1;
        }

        // Track by extension
        if (node.extension) {
          stats.byExtension[node.extension] = (stats.byExtension[node.extension] || 0) + 1;
        }

        // Track largest/smallest
        if (!stats.largestFile || node.size > stats.largestFile.size) {
          stats.largestFile = { name: node.name, size: node.size };
        }

        if (!stats.smallestFile || node.size < stats.smallestFile.size) {
          stats.smallestFile = { name: node.name, size: node.size };
        }
      } else if (node.type === 'directory') {
        stats.totalDirs++;
        if (node.children) {
          node.children.forEach(traverse);
        }
      }
    };

    traverse(schematic.root);

    stats.avgFileSize = stats.totalFiles > 0 ? stats.totalSize / stats.totalFiles : 0;

    return stats;
  }
}

export default SchematicGenerator;

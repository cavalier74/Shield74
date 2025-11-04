import { DirectoryScanner } from './scanner/DirectoryScanner.js';
import { FileClassifier } from './classifier/FileClassifier.js';
import { SchematicGenerator } from './schematic/SchematicGenerator.js';
import { FileManager } from './manager/FileManager.js';

/**
 * Shield74 - Main application class
 */
export class Shield74 {
  constructor(options = {}) {
    this.scanner = new DirectoryScanner(options.scanner || {});
    this.classifier = new FileClassifier();
    this.schematicGen = new SchematicGenerator();
    this.fileManager = new FileManager(options.fileManager || {});
  }

  /**
   * Scan and analyze a directory
   */
  async analyze(directoryPath, options = {}) {
    console.log(`Scanning directory: ${directoryPath}`);

    // Scan the directory
    const scanResult = await this.scanner.scan(directoryPath);
    console.log(`Scan complete. Found ${scanResult.fileCount} files in ${scanResult.dirCount} directories`);

    // Classify files
    console.log('Classifying files...');
    const classifications = this.classifier.classifyAll(scanResult);
    console.log(`Classification complete. Analyzed ${classifications.length} files`);

    // Generate schematic
    console.log('Generating schematic...');
    const schematic = this.schematicGen.generate(scanResult, classifications);

    // Generate report if requested
    let report = null;
    if (options.generateReport) {
      report = this.classifier.generateReport(classifications);
    }

    return {
      scanResult,
      classifications,
      schematic,
      report
    };
  }

  /**
   * Analyze and save schematic to file
   */
  async analyzeAndSave(directoryPath, outputPath, options = {}) {
    const analysis = await this.analyze(directoryPath, options);

    console.log(`Saving schematic to: ${outputPath}`);
    await this.schematicGen.save(analysis.schematic, outputPath);

    return analysis;
  }

  /**
   * Load and display schematic
   */
  async loadSchematic(schematicPath, options = {}) {
    const schematic = await this.schematicGen.load(schematicPath);

    if (options.showTree) {
      const tree = this.schematicGen.generateTree(schematic, options.treeOptions || {});
      console.log(tree);
    }

    if (options.showStats) {
      const stats = this.schematicGen.generateStats(schematic);
      console.log('\nStatistics:');
      console.log(`Total Files: ${stats.totalFiles}`);
      console.log(`Total Directories: ${stats.totalDirs}`);
      console.log(`Total Size: ${this.formatSize(stats.totalSize)}`);
      console.log(`Average File Size: ${this.formatSize(stats.avgFileSize)}`);
      console.log('\nFiles by Purpose:');
      Object.entries(stats.byPurpose).forEach(([purpose, count]) => {
        console.log(`  ${purpose}: ${count}`);
      });
    }

    return schematic;
  }

  /**
   * Compare two directories
   */
  async compareDirectories(dir1Path, dir2Path) {
    console.log(`Comparing directories:\n  ${dir1Path}\n  ${dir2Path}`);

    const analysis1 = await this.analyze(dir1Path);
    const analysis2 = await this.analyze(dir2Path);

    const differences = this.schematicGen.compare(
      analysis1.schematic,
      analysis2.schematic
    );

    console.log('\nDifferences:');
    console.log(`  Added: ${differences.added.length}`);
    console.log(`  Removed: ${differences.removed.length}`);
    console.log(`  Modified: ${differences.modified.length}`);
    console.log(`  Unchanged: ${differences.unchanged.length}`);

    return differences;
  }

  /**
   * Replace files based on mapping
   */
  async replaceFiles(fileMap, options = {}) {
    return await this.fileManager.batchReplace(fileMap, options);
  }

  /**
   * Update files based on mapping
   */
  async updateFiles(fileMap, options = {}) {
    return await this.fileManager.batchUpdate(fileMap, options);
  }

  /**
   * Sync directory from schematic
   */
  async syncFromSchematic(schematicPath, targetDir, options = {}) {
    const schematic = await this.schematicGen.load(schematicPath);
    return await this.fileManager.syncFromSchematic(schematic, targetDir, options);
  }

  /**
   * Get file manager for advanced operations
   */
  getFileManager() {
    return this.fileManager;
  }

  /**
   * Get scanner for advanced operations
   */
  getScanner() {
    return this.scanner;
  }

  /**
   * Get classifier for advanced operations
   */
  getClassifier() {
    return this.classifier;
  }

  /**
   * Get schematic generator for advanced operations
   */
  getSchematicGenerator() {
    return this.schematicGen;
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
}

// Export individual modules
export { DirectoryScanner } from './scanner/DirectoryScanner.js';
export { FileClassifier } from './classifier/FileClassifier.js';
export { SchematicGenerator } from './schematic/SchematicGenerator.js';
export { FileManager } from './manager/FileManager.js';

// Default export
export default Shield74;

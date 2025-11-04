# Quick Start Guide

Get up and running with Shield74 in minutes!

## Installation

```bash
git clone <repository-url>
cd Shield74
npm install
```

## Basic Usage

### 1. Scan a Directory

```javascript
import Shield74 from './src/index.js';

const shield = new Shield74();
const analysis = await shield.analyze('./my-project');

console.log(`Found ${analysis.scanResult.fileCount} files`);
```

### 2. Classify Files

```javascript
// Classifications are included in the analysis
console.log('Files by purpose:');
Object.entries(analysis.report.purposeCounts).forEach(([purpose, count]) => {
  console.log(`  ${purpose}: ${count}`);
});
```

### 3. Generate and Save Schematic

```javascript
// Save schematic for later use
await shield.analyzeAndSave('./my-project', './project-schematic.json');
```

### 4. Visualize Directory Structure

```javascript
// Load and display as a tree
await shield.loadSchematic('./project-schematic.json', {
  showTree: true,
  showStats: true
});
```

### 5. Replace Files

```javascript
import { FileManager } from './src/manager/FileManager.js';

const manager = new FileManager({
  createBackups: true,
  dryRun: false
});

// Replace a single file
await manager.replaceFile('./source.txt', './destination.txt');

// Batch replace
await manager.batchReplace({
  './src/file1.js': './dest/file1.js',
  './src/file2.js': './dest/file2.js'
});
```

### 6. Update Files (Only if Changed)

```javascript
// Only updates files that have changed
const result = await manager.updateFile('./source.txt', './dest.txt');

if (result.skipped) {
  console.log('Files are identical, skipped update');
}
```

## Run Examples

### Basic Example
```bash
npm run example
```

### Advanced Examples
```bash
node examples/advanced-usage.js
node examples/file-operations.js
```

### Run Tests
```bash
npm test
```

## Common Use Cases

### Use Case 1: Project Structure Documentation

```javascript
// Generate a schematic and view statistics
const shield = new Shield74();
await shield.analyzeAndSave('./my-project', './docs/structure.json', {
  generateReport: true
});

// Display tree view
await shield.loadSchematic('./docs/structure.json', {
  showTree: true,
  treeOptions: { maxDepth: 3, showPurpose: true }
});
```

### Use Case 2: Compare Two Directories

```javascript
const differences = await shield.compareDirectories('./v1', './v2');

console.log(`Added: ${differences.added.length}`);
console.log(`Removed: ${differences.removed.length}`);
console.log(`Modified: ${differences.modified.length}`);
```

### Use Case 3: Sync Directories from Schematic

```javascript
// Create schematic from source
await shield.analyzeAndSave('./source', './sync-schema.json');

// Sync to target directory
await shield.syncFromSchematic(
  './sync-schema.json',
  './target',
  { updateOnly: true }
);
```

### Use Case 4: Backup and Rollback

```javascript
const manager = new FileManager({ createBackups: true });

// Operations automatically create backups
await manager.replaceFile('./important.txt', './dest/important.txt');

// Rollback if needed
await manager.rollback(1); // Rollback last operation
```

## Configuration Options

### Scanner Options

```javascript
const shield = new Shield74({
  scanner: {
    maxDepth: 10,           // Maximum directory depth
    followSymlinks: false,  // Follow symbolic links
    includeHidden: false,   // Include hidden files
    excludePatterns: [      // Patterns to exclude
      /node_modules/,
      /\.git/
    ]
  }
});
```

### File Manager Options

```javascript
const shield = new Shield74({
  fileManager: {
    backupDir: '.backup',        // Backup directory
    createBackups: true,          // Create backups before replacing
    verifyChecksums: false,       // Verify checksums
    dryRun: false,                // Dry run mode (no actual changes)
    overwriteExisting: true,      // Allow overwriting
    preserveTimestamps: true      // Preserve file timestamps
  }
});
```

## Tips and Best Practices

1. **Always test with dry run first**: Set `dryRun: true` to preview operations

2. **Use backups**: Keep `createBackups: true` for important operations

3. **Check the report**: Review classification reports to ensure accuracy

4. **Version control schematics**: Track directory structure changes over time

5. **Customize classifications**: Extend FileClassifier for project-specific file types

## Troubleshooting

### Permission Errors
Ensure you have read/write permissions for the directories you're scanning or modifying.

### Large Directories
For very large directories, consider:
- Reducing `maxDepth`
- Adding exclude patterns
- Processing in batches

### Memory Issues
For memory-intensive operations:
- Process directories in smaller chunks
- Use simplified schematics
- Increase Node.js heap size: `node --max-old-space-size=4096`

## Next Steps

- Read the full [README.md](./README.md)
- Learn about [Schematic Format](./SCHEMATIC.md)
- Explore [examples/](./examples/) directory
- Run the test suite: `npm test`

## Support

For issues or questions, please check the documentation or open an issue on the repository.

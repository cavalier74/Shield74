import Shield74 from '../src/index.js';
import { FileManager } from '../src/manager/FileManager.js';
import path from 'path';

/**
 * File operations and management examples
 */
async function main() {
  console.log('=== File Operations Examples ===\n');

  // Create a file manager instance
  const fileManager = new FileManager({
    backupDir: '.backup',
    createBackups: true,
    verifyChecksums: false,
    dryRun: true, // Set to true to test without making actual changes
    overwriteExisting: true,
    preserveTimestamps: true
  });

  console.log('Note: Running in DRY RUN mode (no actual changes will be made)\n');

  // Example 1: Single File Replacement
  console.log('Example 1: Replace a Single File\n');
  try {
    const result = await fileManager.replaceFile(
      './src/index.js',
      './test-output/index-copy.js'
    );
    console.log('Replace operation:', result.success ? 'SUCCESS' : 'FAILED');
    console.log('Dry run:', result.dryRun);
    console.log('');
  } catch (error) {
    console.log('Replace failed (expected in dry run):', error.message, '\n');
  }

  // Example 2: Update File (only if changed)
  console.log('Example 2: Update File (only if different)\n');
  try {
    const result = await fileManager.updateFile(
      './package.json',
      './test-output/package.json'
    );
    console.log('Update operation:', result.success ? 'SUCCESS' : 'FAILED');
    if (result.skipped) {
      console.log('Reason:', result.reason);
    }
    console.log('');
  } catch (error) {
    console.log('Update attempt:', error.message, '\n');
  }

  // Example 3: Batch Replace Multiple Files
  console.log('Example 3: Batch Replace Multiple Files\n');
  const filesToReplace = {
    './src/index.js': './test-output/src/index.js',
    './package.json': './test-output/package.json',
    './README.md': './test-output/README.md'
  };

  try {
    const batchResults = await fileManager.batchReplace(filesToReplace, {
      stopOnError: false
    });

    console.log(`Total operations: ${batchResults.total}`);
    console.log(`Succeeded: ${batchResults.succeeded}`);
    console.log(`Failed: ${batchResults.failed}`);
    console.log('');
  } catch (error) {
    console.log('Batch replace error:', error.message, '\n');
  }

  // Example 4: Batch Update with Checksum Verification
  console.log('Example 4: Batch Update Files\n');
  const filesToUpdate = {
    './src/scanner/DirectoryScanner.js': './test-output/DirectoryScanner.js',
    './src/classifier/FileClassifier.js': './test-output/FileClassifier.js'
  };

  try {
    const updateResults = await fileManager.batchUpdate(filesToUpdate, {
      stopOnError: false
    });

    console.log(`Total: ${updateResults.total}`);
    console.log(`Updated: ${updateResults.succeeded}`);
    console.log(`Skipped: ${updateResults.skipped} (files unchanged)`);
    console.log(`Failed: ${updateResults.failed}`);
    console.log('');
  } catch (error) {
    console.log('Batch update error:', error.message, '\n');
  }

  // Example 5: Working with Backups
  console.log('Example 5: Backup Management\n');
  console.log('Backup history:');
  const backups = fileManager.getBackupHistory();
  console.log(`Total backups created: ${backups.length}`);

  if (backups.length > 0) {
    backups.slice(0, 3).forEach(backup => {
      console.log(`  ${backup.original} -> ${backup.backup}`);
      console.log(`    Timestamp: ${backup.timestamp}`);
      console.log(`    Size: ${formatSize(backup.size)}`);
    });
  }
  console.log('');

  // Example 6: Operation History and Reporting
  console.log('Example 6: Operation History and Report\n');
  const report = fileManager.generateReport();

  console.log(`Total operations: ${report.totalOperations}`);
  console.log(`Completed: ${report.completed}`);
  console.log(`Failed: ${report.failed}`);
  console.log(`Pending: ${report.pending}`);
  console.log(`Backups created: ${report.backups}`);
  console.log('');

  // Example 7: Sync from Schematic (commented out)
  /*
  console.log('Example 7: Sync Directory from Schematic\n');
  const shield = new Shield74();

  // First, create a schematic
  await shield.analyzeAndSave('./src', './src-schematic.json');

  // Then sync to a target directory
  const syncResults = await shield.syncFromSchematic(
    './src-schematic.json',
    './target-directory',
    {
      updateOnly: true,
      stopOnError: false
    }
  );

  console.log(`Synced ${syncResults.succeeded} files`);
  console.log(`Failed: ${syncResults.failed}`);
  console.log('');
  */

  // Example 8: Rollback Operations
  /*
  console.log('Example 8: Rollback Recent Operations\n');

  // Rollback the last 2 operations
  const rollbackResults = await fileManager.rollback(2);

  console.log(`Rolled back: ${rollbackResults.rolledBack} files`);
  console.log(`Failed: ${rollbackResults.failed}`);
  console.log('');
  */

  console.log('\n=== File Operations Examples Complete ===');
  console.log('Set dryRun to false to perform actual file operations');
}

function formatSize(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

main().catch(error => {
  console.error('Error:', error);
  process.exit(1);
});

import Shield74 from '../src/index.js';

/**
 * Basic usage example of Shield74
 */
async function main() {
  // Create a new Shield74 instance
  const shield = new Shield74({
    scanner: {
      maxDepth: 10,
      includeHidden: false
    },
    fileManager: {
      createBackups: true,
      backupDir: '.backup'
    }
  });

  try {
    // Example 1: Scan and analyze a directory
    console.log('=== Example 1: Scan and Analyze ===\n');
    const analysis = await shield.analyze('./src', {
      generateReport: true
    });

    console.log('\nClassification Report:');
    console.log(`Total Files: ${analysis.report.totalFiles}`);
    console.log(`High Confidence: ${analysis.report.highConfidence}`);
    console.log(`Low Confidence: ${analysis.report.lowConfidence}`);
    console.log('\nFiles by Purpose:');
    Object.entries(analysis.report.purposeCounts).forEach(([purpose, count]) => {
      console.log(`  ${purpose}: ${count}`);
    });

    // Example 2: Save schematic to file
    console.log('\n\n=== Example 2: Save Schematic ===\n');
    await shield.analyzeAndSave('./src', './schematic.json', {
      generateReport: false
    });
    console.log('Schematic saved to schematic.json');

    // Example 3: Load and display schematic
    console.log('\n\n=== Example 3: Load and Display Schematic ===\n');
    await shield.loadSchematic('./schematic.json', {
      showTree: true,
      showStats: true,
      treeOptions: {
        maxDepth: 3,
        showPurpose: true,
        showSize: false
      }
    });

    // Example 4: File operations (commented out to prevent accidental execution)
    /*
    console.log('\n\n=== Example 4: File Operations ===\n');

    // Replace files
    const replaceResults = await shield.replaceFiles({
      './source/file1.txt': './target/file1.txt',
      './source/file2.txt': './target/file2.txt'
    });
    console.log(`Replaced ${replaceResults.succeeded} files`);

    // Update files (only if changed)
    const updateResults = await shield.updateFiles({
      './source/config.json': './target/config.json'
    });
    console.log(`Updated ${updateResults.succeeded} files, skipped ${updateResults.skipped}`);

    // Get file manager for advanced operations
    const fileManager = shield.getFileManager();

    // View operation history
    const history = fileManager.getOperationHistory();
    console.log(`\nTotal operations: ${history.length}`);

    // Rollback if needed
    // await fileManager.rollback(1);
    */

    console.log('\n\nAll examples completed successfully!');
  } catch (error) {
    console.error('Error:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

// Run the examples
main();

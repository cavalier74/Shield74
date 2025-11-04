import Shield74 from '../src/index.js';
import { DirectoryScanner } from '../src/scanner/DirectoryScanner.js';
import { FileClassifier } from '../src/classifier/FileClassifier.js';

/**
 * Advanced usage examples
 */
async function main() {
  console.log('=== Advanced Shield74 Usage Examples ===\n');

  // Example 1: Custom Scanner Configuration
  console.log('Example 1: Custom Scanner with Exclusions\n');
  const customScanner = new DirectoryScanner({
    maxDepth: 5,
    includeHidden: true,
    followSymlinks: false,
    excludePatterns: [
      /node_modules/,
      /\.git/,
      /dist/,
      /build/,
      /coverage/,
      /\.cache/
    ]
  });

  const scanResult = await customScanner.scan('./src');
  console.log(`Scanned ${scanResult.fileCount} files in ${scanResult.dirCount} directories`);
  console.log(`Total size: ${formatSize(scanResult.totalSize)}\n`);

  // Example 2: Advanced File Classification
  console.log('Example 2: Detailed File Classification\n');
  const classifier = new FileClassifier();
  const files = customScanner.flattenFiles(scanResult);

  for (const file of files.slice(0, 5)) { // Show first 5 files
    const classification = classifier.classify(file);
    console.log(`File: ${file.name}`);
    console.log(`  Primary Purpose: ${classification.primaryPurpose}`);
    console.log(`  Confidence: ${(classification.confidence * 100).toFixed(0)}%`);

    if (classification.classifications.length > 1) {
      console.log('  Alternative Classifications:');
      classification.classifications.slice(1).forEach(c => {
        console.log(`    - ${c.purpose} (${(c.confidence * 100).toFixed(0)}%)`);
      });
    }
    console.log('');
  }

  // Example 3: Directory Comparison
  console.log('Example 3: Compare Directory Structures\n');
  const shield = new Shield74();

  // Scan the same directory twice to demonstrate comparison
  // In real use, you'd compare different directories
  const analysis1 = await shield.analyze('./src');
  const analysis2 = await shield.analyze('./examples');

  const schematicGen = shield.getSchematicGenerator();
  const differences = schematicGen.compare(
    analysis1.schematic,
    analysis2.schematic
  );

  console.log('Comparison Results:');
  console.log(`  Files in first only: ${differences.removed.length}`);
  console.log(`  Files in second only: ${differences.added.length}`);
  console.log(`  Modified files: ${differences.modified.length}`);
  console.log(`  Unchanged files: ${differences.unchanged.length}\n`);

  // Example 4: Generate Detailed Statistics
  console.log('Example 4: Detailed Statistics\n');
  const stats = schematicGen.generateStats(analysis1.schematic);

  console.log(`Total Files: ${stats.totalFiles}`);
  console.log(`Total Directories: ${stats.totalDirs}`);
  console.log(`Total Size: ${formatSize(stats.totalSize)}`);
  console.log(`Average File Size: ${formatSize(stats.avgFileSize)}`);

  if (stats.largestFile) {
    console.log(`Largest File: ${stats.largestFile.name} (${formatSize(stats.largestFile.size)})`);
  }
  if (stats.smallestFile) {
    console.log(`Smallest File: ${stats.smallestFile.name} (${formatSize(stats.smallestFile.size)})`);
  }

  console.log('\nTop File Extensions:');
  const sortedExtensions = Object.entries(stats.byExtension)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);

  sortedExtensions.forEach(([ext, count]) => {
    console.log(`  ${ext || '(no extension)'}: ${count}`);
  });

  // Example 5: Content Analysis
  console.log('\n\nExample 5: Content Analysis\n');
  for (const file of files.slice(0, 3)) {
    if (file.extension === '.js' && file.size < 10000) {
      const contentAnalysis = await classifier.analyzeContent(file.path);
      if (contentAnalysis) {
        console.log(`File: ${file.name}`);
        console.log(`  Has Shebang: ${contentAnalysis.hasShebang}`);
        if (contentAnalysis.language) {
          console.log(`  Detected Language: ${contentAnalysis.language}`);
        }
        if (contentAnalysis.keywords.length > 0) {
          console.log('  Keywords Found:');
          contentAnalysis.keywords.slice(0, 5).forEach(kw => {
            console.log(`    ${kw.keyword}: ${kw.count} times`);
          });
        }
        console.log('');
      }
    }
  }

  console.log('\nAll advanced examples completed!');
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

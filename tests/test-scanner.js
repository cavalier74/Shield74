import Shield74 from '../src/index.js';
import { DirectoryScanner } from '../src/scanner/DirectoryScanner.js';
import { FileClassifier } from '../src/classifier/FileClassifier.js';

/**
 * Test suite for Shield74
 */
async function runTests() {
  console.log('=== Shield74 Test Suite ===\n');

  let passed = 0;
  let failed = 0;

  // Test 1: DirectoryScanner initialization
  try {
    console.log('Test 1: DirectoryScanner initialization...');
    const scanner = new DirectoryScanner();
    if (scanner && scanner.options) {
      console.log('✓ PASSED\n');
      passed++;
    } else {
      throw new Error('Scanner not initialized properly');
    }
  } catch (error) {
    console.log('✗ FAILED:', error.message, '\n');
    failed++;
  }

  // Test 2: Scan current directory
  try {
    console.log('Test 2: Scanning current directory...');
    const scanner = new DirectoryScanner({
      maxDepth: 3,
      includeHidden: false
    });
    const result = await scanner.scan('./src');

    if (result && result.type === 'directory' && result.children) {
      console.log(`  Found ${result.fileCount} files in ${result.dirCount} directories`);
      console.log('✓ PASSED\n');
      passed++;
    } else {
      throw new Error('Invalid scan result');
    }
  } catch (error) {
    console.log('✗ FAILED:', error.message, '\n');
    failed++;
  }

  // Test 3: FileClassifier
  try {
    console.log('Test 3: File classification...');
    const classifier = new FileClassifier();
    const testFile = {
      name: 'test.js',
      path: '/src/test.js',
      extension: '.js',
      size: 1024,
      type: 'file'
    };

    const classification = classifier.classify(testFile);

    if (classification && classification.primaryPurpose === 'source_code') {
      console.log(`  Classified as: ${classification.primaryPurpose}`);
      console.log(`  Confidence: ${(classification.confidence * 100).toFixed(0)}%`);
      console.log('✓ PASSED\n');
      passed++;
    } else {
      throw new Error('Classification failed');
    }
  } catch (error) {
    console.log('✗ FAILED:', error.message, '\n');
    failed++;
  }

  // Test 4: Full analysis
  try {
    console.log('Test 4: Full directory analysis...');
    const shield = new Shield74();
    const analysis = await shield.analyze('./src', {
      generateReport: true
    });

    if (analysis && analysis.schematic && analysis.report) {
      console.log(`  Analyzed ${analysis.report.totalFiles} files`);
      console.log(`  High confidence: ${analysis.report.highConfidence}`);
      console.log('✓ PASSED\n');
      passed++;
    } else {
      throw new Error('Analysis incomplete');
    }
  } catch (error) {
    console.log('✗ FAILED:', error.message, '\n');
    failed++;
  }

  // Test 5: Schematic generation
  try {
    console.log('Test 5: Schematic generation and tree display...');
    const shield = new Shield74();
    const analysis = await shield.analyze('./src');
    const tree = shield.getSchematicGenerator().generateTree(analysis.schematic, {
      maxDepth: 2,
      showPurpose: true
    });

    if (tree && tree.length > 0) {
      console.log('  Tree generated successfully');
      console.log('✓ PASSED\n');
      passed++;
    } else {
      throw new Error('Tree generation failed');
    }
  } catch (error) {
    console.log('✗ FAILED:', error.message, '\n');
    failed++;
  }

  // Test 6: Statistics generation
  try {
    console.log('Test 6: Statistics generation...');
    const shield = new Shield74();
    const analysis = await shield.analyze('./src');
    const stats = shield.getSchematicGenerator().generateStats(analysis.schematic);

    if (stats && stats.totalFiles > 0) {
      console.log(`  Total files: ${stats.totalFiles}`);
      console.log(`  Total size: ${formatSize(stats.totalSize)}`);
      console.log(`  Average file size: ${formatSize(stats.avgFileSize)}`);
      console.log('✓ PASSED\n');
      passed++;
    } else {
      throw new Error('Statistics generation failed');
    }
  } catch (error) {
    console.log('✗ FAILED:', error.message, '\n');
    failed++;
  }

  // Test 7: Flatten operations
  try {
    console.log('Test 7: Flatten files operation...');
    const scanner = new DirectoryScanner();
    const result = await scanner.scan('./src');
    const files = scanner.flattenFiles(result);
    const dirs = scanner.flattenDirs(result);

    if (files.length > 0 && dirs.length > 0) {
      console.log(`  Flattened ${files.length} files and ${dirs.length} directories`);
      console.log('✓ PASSED\n');
      passed++;
    } else {
      throw new Error('Flatten operation failed');
    }
  } catch (error) {
    console.log('✗ FAILED:', error.message, '\n');
    failed++;
  }

  // Test 8: Classification rules
  try {
    console.log('Test 8: Various file type classifications...');
    const classifier = new FileClassifier();

    const testCases = [
      { name: 'package.json', extension: '.json', path: '/package.json', expected: 'configuration' },
      { name: 'README.md', extension: '.md', path: '/README.md', expected: 'documentation' },
      { name: 'test.spec.js', extension: '.spec.js', path: '/test.spec.js', expected: 'test' },
      { name: 'style.css', extension: '.css', path: '/styles/style.css', expected: 'stylesheet' },
      { name: 'image.png', extension: '.png', path: '/images/image.png', expected: 'image' }
    ];

    let allPassed = true;
    for (const testCase of testCases) {
      const classification = classifier.classify({
        name: testCase.name,
        path: testCase.path,
        extension: testCase.extension,
        size: 100,
        type: 'file'
      });

      if (classification.primaryPurpose !== testCase.expected) {
        console.log(`  ✗ ${testCase.name}: expected ${testCase.expected}, got ${classification.primaryPurpose}`);
        allPassed = false;
      }
    }

    if (allPassed) {
      console.log('  All file types classified correctly');
      console.log('✓ PASSED\n');
      passed++;
    } else {
      throw new Error('Some classifications incorrect');
    }
  } catch (error) {
    console.log('✗ FAILED:', error.message, '\n');
    failed++;
  }

  // Summary
  console.log('=== Test Summary ===');
  console.log(`Total tests: ${passed + failed}`);
  console.log(`Passed: ${passed}`);
  console.log(`Failed: ${failed}`);
  console.log(`Success rate: ${((passed / (passed + failed)) * 100).toFixed(1)}%`);

  return failed === 0;
}

function formatSize(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// Run tests
runTests()
  .then(success => {
    process.exit(success ? 0 : 1);
  })
  .catch(error => {
    console.error('Test suite error:', error);
    process.exit(1);
  });

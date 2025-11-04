import fs from 'fs';
import path from 'path';
import { promisify } from 'util';

const readFile = promisify(fs.readFile);

/**
 * FileClassifier - Identifies file purposes based on various heuristics
 */
export class FileClassifier {
  constructor() {
    this.classificationRules = this.initializeRules();
  }

  /**
   * Initialize classification rules
   */
  initializeRules() {
    return {
      // Source code files
      sourceCode: {
        extensions: ['.js', '.ts', '.jsx', '.tsx', '.py', '.java', '.cpp', '.c', '.cs', '.go', '.rs', '.rb', '.php', '.swift', '.kt'],
        patterns: [/src\//, /lib\//],
        purpose: 'source_code'
      },

      // Configuration files
      config: {
        extensions: ['.json', '.yaml', '.yml', '.toml', '.ini', '.conf', '.cfg'],
        names: ['package.json', 'tsconfig.json', 'webpack.config.js', '.eslintrc', '.prettierrc', 'babel.config.js', 'jest.config.js'],
        patterns: [/config/, /\.config\./],
        purpose: 'configuration'
      },

      // Documentation
      documentation: {
        extensions: ['.md', '.txt', '.rst', '.adoc'],
        names: ['README.md', 'CHANGELOG.md', 'LICENSE', 'CONTRIBUTING.md', 'TODO.md'],
        patterns: [/docs?\//, /documentation\//],
        purpose: 'documentation'
      },

      // Tests
      test: {
        extensions: ['.test.js', '.spec.js', '.test.ts', '.spec.ts'],
        patterns: [/test/, /__tests__/, /spec\//],
        purpose: 'test'
      },

      // Build artifacts
      build: {
        extensions: ['.o', '.pyc', '.class', '.exe', '.dll', '.so'],
        patterns: [/build\//, /dist\//, /target\//],
        purpose: 'build_artifact'
      },

      // Images
      image: {
        extensions: ['.jpg', '.jpeg', '.png', '.gif', '.svg', '.bmp', '.webp', '.ico'],
        patterns: [/images?\//, /assets\/img/],
        purpose: 'image'
      },

      // Media
      media: {
        extensions: ['.mp4', '.avi', '.mov', '.mp3', '.wav', '.ogg', '.flac'],
        patterns: [/media\//, /videos?\//, /audio\//],
        purpose: 'media'
      },

      // Data files
      data: {
        extensions: ['.csv', '.xml', '.sql', '.db', '.sqlite'],
        patterns: [/data\//, /database\//],
        purpose: 'data'
      },

      // Stylesheets
      style: {
        extensions: ['.css', '.scss', '.sass', '.less', '.styl'],
        patterns: [/styles?\//, /css\//],
        purpose: 'stylesheet'
      },

      // Templates
      template: {
        extensions: ['.html', '.ejs', '.pug', '.handlebars', '.hbs', '.mustache'],
        patterns: [/templates?\//, /views\//],
        purpose: 'template'
      },

      // Scripts
      script: {
        extensions: ['.sh', '.bash', '.zsh', '.ps1', '.bat', '.cmd'],
        patterns: [/scripts?\//, /bin\//],
        purpose: 'script'
      },

      // Dependencies
      dependency: {
        patterns: [/node_modules\//, /vendor\//, /lib\/third-party\//],
        purpose: 'dependency'
      },

      // Version control
      versionControl: {
        patterns: [/\.git\//, /\.svn\//, /\.hg\//],
        purpose: 'version_control'
      }
    };
  }

  /**
   * Classify a file based on its properties
   * @param {Object} fileEntry - File entry from scanner
   * @returns {Object} Classification result
   */
  classify(fileEntry) {
    const classifications = [];
    const fileName = fileEntry.name;
    const filePath = fileEntry.path;
    const extension = fileEntry.extension;

    // Check each rule
    for (const [ruleName, rule] of Object.entries(this.classificationRules)) {
      let matches = 0;
      const reasons = [];

      // Check extensions
      if (rule.extensions && extension) {
        const extensionMatch = rule.extensions.some(ext => {
          return fileName.endsWith(ext);
        });
        if (extensionMatch) {
          matches++;
          reasons.push(`extension: ${extension}`);
        }
      }

      // Check specific file names
      if (rule.names) {
        const nameMatch = rule.names.some(name => {
          return fileName === name || fileName.toLowerCase() === name.toLowerCase();
        });
        if (nameMatch) {
          matches += 2; // Name match is stronger
          reasons.push(`filename: ${fileName}`);
        }
      }

      // Check path patterns
      if (rule.patterns) {
        const pathMatch = rule.patterns.some(pattern => {
          return pattern.test(filePath);
        });
        if (pathMatch) {
          matches++;
          reasons.push('path pattern match');
        }
      }

      if (matches > 0) {
        classifications.push({
          category: ruleName,
          purpose: rule.purpose,
          confidence: this.calculateConfidence(matches),
          reasons
        });
      }
    }

    // Sort by confidence
    classifications.sort((a, b) => b.confidence - a.confidence);

    return {
      file: fileName,
      path: filePath,
      classifications,
      primaryPurpose: classifications.length > 0 ? classifications[0].purpose : 'unknown',
      confidence: classifications.length > 0 ? classifications[0].confidence : 0
    };
  }

  /**
   * Calculate confidence score based on number of matches
   */
  calculateConfidence(matches) {
    if (matches >= 3) return 0.95;
    if (matches === 2) return 0.80;
    if (matches === 1) return 0.60;
    return 0.30;
  }

  /**
   * Classify all files in a scan result
   */
  classifyAll(scanResult) {
    const classifications = [];

    const traverse = (node) => {
      if (node.type === 'file') {
        const classification = this.classify(node);
        classifications.push(classification);
      } else if (node.type === 'directory' && node.children) {
        node.children.forEach(traverse);
      }
    };

    traverse(scanResult);
    return classifications;
  }

  /**
   * Classify a directory based on its contents
   */
  classifyDirectory(dirEntry) {
    if (dirEntry.type !== 'directory') {
      throw new Error('Entry is not a directory');
    }

    const purposes = {};

    const countPurposes = (node) => {
      if (node.type === 'file') {
        const classification = this.classify(node);
        const purpose = classification.primaryPurpose;
        purposes[purpose] = (purposes[purpose] || 0) + 1;
      } else if (node.type === 'directory' && node.children) {
        node.children.forEach(countPurposes);
      }
    };

    if (dirEntry.children) {
      dirEntry.children.forEach(countPurposes);
    }

    // Determine primary purpose of directory
    let primaryPurpose = 'mixed';
    let maxCount = 0;

    for (const [purpose, count] of Object.entries(purposes)) {
      if (count > maxCount) {
        maxCount = count;
        primaryPurpose = purpose;
      }
    }

    return {
      directory: dirEntry.name,
      path: dirEntry.path,
      primaryPurpose,
      contentBreakdown: purposes,
      totalFiles: dirEntry.fileCount
    };
  }

  /**
   * Analyze content of text files for better classification
   */
  async analyzeContent(filePath, maxBytes = 1024) {
    try {
      const buffer = await readFile(filePath);
      const content = buffer.toString('utf-8', 0, Math.min(buffer.length, maxBytes));

      const analysis = {
        hasShebang: content.startsWith('#!'),
        shebang: null,
        language: null,
        keywords: []
      };

      if (analysis.hasShebang) {
        analysis.shebang = content.split('\n')[0];

        if (analysis.shebang.includes('python')) {
          analysis.language = 'python';
        } else if (analysis.shebang.includes('node') || analysis.shebang.includes('nodejs')) {
          analysis.language = 'javascript';
        } else if (analysis.shebang.includes('bash') || analysis.shebang.includes('sh')) {
          analysis.language = 'shell';
        }
      }

      // Detect common keywords
      const keywordPatterns = {
        import: /import\s+/g,
        require: /require\(/g,
        function: /function\s+/g,
        class: /class\s+/g,
        const: /const\s+/g,
        let: /let\s+/g,
        var: /var\s+/g
      };

      for (const [keyword, pattern] of Object.entries(keywordPatterns)) {
        const matches = content.match(pattern);
        if (matches) {
          analysis.keywords.push({
            keyword,
            count: matches.length
          });
        }
      }

      return analysis;
    } catch (error) {
      return null;
    }
  }

  /**
   * Generate a summary report of classifications
   */
  generateReport(classifications) {
    const purposeCounts = {};
    const byPurpose = {};

    classifications.forEach(classification => {
      const purpose = classification.primaryPurpose;
      purposeCounts[purpose] = (purposeCounts[purpose] || 0) + 1;

      if (!byPurpose[purpose]) {
        byPurpose[purpose] = [];
      }
      byPurpose[purpose].push(classification.file);
    });

    return {
      totalFiles: classifications.length,
      purposeCounts,
      byPurpose,
      highConfidence: classifications.filter(c => c.confidence >= 0.8).length,
      lowConfidence: classifications.filter(c => c.confidence < 0.6).length
    };
  }
}

export default FileClassifier;

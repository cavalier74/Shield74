# Schematic Format Documentation

## Overview

Shield74 uses a JSON-based schematic format to represent directory structures, file classifications, and metadata. This format enables efficient file management, comparison, and synchronization operations.

## Schematic Structure

### Root Schema

```json
{
  "version": "1.0.0",
  "generated": "2024-01-01T00:00:00.000Z",
  "root": { ... }
}
```

**Fields:**
- `version` (string): Schematic format version
- `generated` (ISO 8601 string): Timestamp when schematic was created
- `root` (object): Root directory node

## Node Types

### Directory Node

Represents a directory in the file system.

```json
{
  "type": "directory",
  "name": "src",
  "path": "/home/user/project/src",
  "fileCount": 10,
  "dirCount": 3,
  "totalSize": 524288,
  "metadata": {
    "created": "2024-01-01T00:00:00.000Z",
    "modified": "2024-01-02T00:00:00.000Z"
  },
  "children": [ ... ]
}
```

**Fields:**
- `type` (string): Always "directory"
- `name` (string): Directory name
- `path` (string): Absolute path to directory
- `fileCount` (number): Number of files in this directory (direct children only)
- `dirCount` (number): Number of subdirectories (direct children only)
- `totalSize` (number): Total size in bytes (including all descendants)
- `metadata` (object): Directory metadata
  - `created` (ISO 8601 string): Creation timestamp
  - `modified` (ISO 8601 string): Last modification timestamp
- `children` (array): Array of child nodes (files and directories)

### File Node

Represents a file in the file system.

```json
{
  "type": "file",
  "name": "index.js",
  "path": "/home/user/project/src/index.js",
  "extension": ".js",
  "size": 4096,
  "purpose": "source_code",
  "confidence": 0.95,
  "classifications": [
    {
      "category": "sourceCode",
      "purpose": "source_code",
      "confidence": 0.95,
      "reasons": ["extension: .js", "path pattern match"]
    }
  ],
  "checksum": null,
  "metadata": {
    "created": "2024-01-01T00:00:00.000Z",
    "modified": "2024-01-02T00:00:00.000Z",
    "isReadable": true,
    "isWritable": true,
    "isExecutable": false
  }
}
```

**Fields:**
- `type` (string): Always "file"
- `name` (string): File name including extension
- `path` (string): Absolute path to file
- `extension` (string): File extension (including dot)
- `size` (number): File size in bytes
- `purpose` (string): Primary classified purpose (see Purpose Types below)
- `confidence` (number): Confidence score (0.0 to 1.0) for primary classification
- `classifications` (array): All matching classifications ordered by confidence
- `checksum` (string|null): File checksum (optional, can be calculated on demand)
- `metadata` (object): File metadata
  - `created` (ISO 8601 string): Creation timestamp
  - `modified` (ISO 8601 string): Last modification timestamp
  - `isReadable` (boolean): File is readable
  - `isWritable` (boolean): File is writable
  - `isExecutable` (boolean): File is executable

## Purpose Types

Files are classified into the following purpose categories:

- `source_code`: Source code files (.js, .py, .java, etc.)
- `configuration`: Configuration files (.json, .yaml, .env, etc.)
- `documentation`: Documentation files (.md, .txt, README, etc.)
- `test`: Test files (.test.js, .spec.ts, etc.)
- `build_artifact`: Build output files (.o, .pyc, .class, etc.)
- `image`: Image files (.jpg, .png, .svg, etc.)
- `media`: Audio/video files (.mp4, .mp3, etc.)
- `data`: Data files (.csv, .xml, .db, etc.)
- `stylesheet`: CSS and style files (.css, .scss, etc.)
- `template`: Template files (.html, .ejs, .pug, etc.)
- `script`: Shell scripts (.sh, .bash, .ps1, etc.)
- `dependency`: Third-party dependencies (node_modules/, vendor/)
- `version_control`: Version control files (.git/, .svn/)
- `unknown`: Files that don't match any classification rules

## Confidence Scores

Confidence scores indicate how certain the classifier is about a file's purpose:

- **0.95** (Very High): 3+ matching criteria
- **0.80** (High): 2 matching criteria
- **0.60** (Medium): 1 matching criterion
- **0.30** (Low): Default for uncertain classifications

## Usage Examples

### Creating a Schematic

```javascript
import Shield74 from './src/index.js';

const shield = new Shield74();
await shield.analyzeAndSave('./my-project', './schematic.json');
```

### Loading and Using a Schematic

```javascript
const schematic = await shield.loadSchematic('./schematic.json', {
  showTree: true,
  showStats: true
});
```

### Comparing Schematics

```javascript
const differences = shield.schematicGen.compare(schematic1, schematic2);

console.log('Added files:', differences.added);
console.log('Removed files:', differences.removed);
console.log('Modified files:', differences.modified);
```

### Syncing from Schematic

```javascript
await shield.syncFromSchematic(
  './schematic.json',
  './target-directory',
  { updateOnly: true }
);
```

## Simplified Schematic Format

For cases where full metadata is not needed, Shield74 can generate simplified schematics:

```json
{
  "type": "directory",
  "name": "src",
  "fileCount": 10,
  "children": [
    {
      "type": "file",
      "name": "index.js",
      "purpose": "source_code",
      "size": 4096
    }
  ]
}
```

## Best Practices

1. **Version Control**: Store schematics in version control to track directory structure changes over time

2. **Regular Updates**: Regenerate schematics periodically to keep them current

3. **Comparison Before Sync**: Always compare schematics before performing sync operations

4. **Backup Strategy**: Use schematics as part of your backup documentation strategy

5. **Custom Classifications**: Extend the FileClassifier with custom rules for project-specific file types

## Integration

Schematics can be integrated into:

- CI/CD pipelines for deployment validation
- Build processes for structure verification
- Documentation generation
- Automated testing
- File migration tools
- Backup and restore systems

## Format Evolution

The schematic format version follows semantic versioning:

- **Major**: Breaking changes to structure
- **Minor**: New optional fields
- **Patch**: Bug fixes and clarifications

Current version: **1.0.0**

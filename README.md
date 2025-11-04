# Shield74 - Directory Scanner & File Management System

A powerful application for scanning directories, identifying file purposes, and managing file replacements and updates efficiently.

## Features

- **Directory Scanning**: Recursively scan directories and catalog all contents
- **Intelligent File Classification**: Automatically identify file purposes based on:
  - File extensions
  - Naming patterns
  - Content analysis
  - Directory context
- **Schematic System**: JSON-based schema for describing directory structures
- **File Management**: Replace and update files/folders efficiently with:
  - Backup management
  - Conflict detection
  - Rollback capabilities
  - Batch operations

## Architecture

```
Shield74/
├── src/
│   ├── scanner/         # Directory scanning engine
│   ├── classifier/      # File purpose identification
│   ├── schematic/       # Schema management
│   └── manager/         # File replacement & update system
├── examples/            # Usage examples
└── tests/              # Test suite
```

## Installation

```bash
npm install
```

## Usage

See `examples/` directory for detailed usage examples.

## License

MIT

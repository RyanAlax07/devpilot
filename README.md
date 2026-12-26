# devpilot

**devpilot** is a lightweight, cross-project workspace manager for Node.js developers. Register projects once, find them quickly, and run commands from anywhere.

## Features

- Register projects by directory or name
- List and locate registered workspaces
- Run commands inside a registered project
- Remove stale project registrations
- Inspect common project environment files
- Store configuration outside your repositories

## Requirements

- Node.js 20 or newer
- npm 10 or newer

## Installation

```bash
npm install --global devpilot
```

For a local development build:

```bash
npm install
npm run build
npm link
```

## Usage

```bash
# Register the project in your current directory
devpilot init

# Register another project with a custom name
devpilot add ../my-api api

# List registered projects
devpilot list

# Run a command in a project
devpilot run api npm test

# Check project environment health
devpilot doctor api

# Print a project's absolute path
devpilot which api

# Remove a registration
devpilot remove api
```

## Configuration

devpilot stores project registrations in `~/.config/devpilot/projects.json`.
Set `DEVPILOT_CONFIG_DIR` or pass `--config-dir <path>` to isolate configuration for tests or alternate environments.

## Development

```bash
npm install
npm run check
npm run dev -- list
```

## License

MIT

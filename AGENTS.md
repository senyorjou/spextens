# AGENTS.md

## Purpose

This repository contains a Chrome extension scaffold based on the Chrome Extensions getting started documentation.

## Minimum Instructions

1. Keep the extension compatible with Manifest V3.
2. Treat `manifest.json` as the source of truth for extension entry points, permissions, and metadata.
3. Prefer small, direct changes over introducing frameworks or build tooling unless explicitly requested.
4. Keep popup assets in `popup/` and background logic in `src/` unless the user asks for a different structure.
5. Do not add permissions, host permissions, or remote code unless they are required for the requested feature.
6. Preserve a loadable unpacked extension at all times.
7. When adding features, update `README.md` if the setup or usage changes.
8. If icons are required, use local files committed in the repository.

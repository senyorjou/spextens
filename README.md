# Chrome Extension Scaffold

Minimal Chrome Extension Manifest V3 scaffold based on the Chrome Extensions getting started documentation:

- `manifest.json` in the extension root
- background service worker in `src/background.js`
- GitHub pull request content script in `src/github-pr.js`
- popup UI in `popup/`

## Files

- `manifest.json`: extension metadata and entry points
- `src/background.js`: background service worker
- `src/github-pr.js`: GitHub pull request OpenSpec preview integration
- `src/github-pr.css`: GitHub-aligned OpenSpec preview styling
- `popup/popup.html`: popup markup
- `popup/popup.css`: popup styles
- `popup/popup.js`: popup behavior

## GitHub OpenSpec Preview

When the extension is loaded, it automatically runs on GitHub pull request pages and looks for changed files under `openspec/changes/<change-name>/`.

Supported files:

- `proposal.md`
- `design.md`
- `tasks.md`
- `specs/**/*.md`

If matching files are present in the pull request, the extension inserts an `OpenSpec Preview` panel into the page and renders those artifacts as markdown with GitHub-aligned styling.

## Permissions

- `https://github.com/*`: used to scan pull request files and load matching OpenSpec markdown artifacts from GitHub

## Load in Chrome

1. Open `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked**
4. Select this project folder

## Next steps

1. Add local icons and reference them in `manifest.json` if needed
2. Expand the GitHub pull request preview behavior for your specific review workflow
3. Expand the service worker and popup behavior for your use case

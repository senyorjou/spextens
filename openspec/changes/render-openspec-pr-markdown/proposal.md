## Why

OpenSpec changes are stored as Markdown files, but reviewing them inside a GitHub pull request currently requires opening raw files one by one in the PR file list. The extension should make these artifacts easier to read by surfacing them directly in the pull request experience with the same GitHub markdown presentation users already expect.

## What Changes

- Add GitHub pull request page integration that detects OpenSpec change artifacts under `openspec/changes/<change-name>/`.
- Collect matching change documents such as `proposal.md`, `design.md`, `tasks.md`, and spec files under `specs/` for the change being viewed in the PR.
- Render the detected files in a dedicated extension UI using GitHub-style markdown presentation that matches the host page.
- Keep the feature scoped to pull requests and OpenSpec change artifacts without altering unrelated files in the PR.

## Capabilities

### New Capabilities
- `github-pr-openspec-preview`: Detect OpenSpec change artifacts in GitHub pull requests and present them in a rendered markdown view that follows GitHub page styling.

### Modified Capabilities

None.

## Impact

- Affected code: extension manifest, GitHub page integration, markdown rendering UI, and file discovery logic.
- Affected systems: GitHub pull request pages and local extension assets needed for rendering.
- Dependencies: likely markdown parsing/rendering support and CSS strategy compatible with GitHub page styles.

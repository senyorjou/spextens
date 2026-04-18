## Context

The current extension scaffold has only a popup and a background service worker. The requested feature adds behavior on GitHub pull request pages so reviewers can read OpenSpec artifacts without navigating through each changed file separately. The main constraints are keeping the extension Manifest V3 compatible, limiting the scope to GitHub pull requests, and matching GitHub's own markdown presentation closely enough that the preview feels native to the page.

## Goals / Non-Goals

**Goals:**
- Detect OpenSpec change artifacts in a GitHub pull request.
- Provide a dedicated rendered view for `proposal.md`, `design.md`, `tasks.md`, and spec files under `openspec/changes/<change-name>/specs/`.
- Reuse GitHub page styling for markdown presentation so the rendered result visually aligns with the host page.
- Keep the implementation small and compatible with an unpacked MV3 extension.

**Non-Goals:**
- Editing OpenSpec files from the extension.
- Supporting non-GitHub hosts.
- Rendering arbitrary Markdown files outside the OpenSpec change path.
- Replacing GitHub's native file diff view.

## Decisions

### Add a GitHub content script that runs only on pull request pages
The extension should inject a content script on `github.com` pull request URLs and attach UI only when the page matches a PR route. This keeps GitHub-specific DOM logic out of the popup and avoids requiring the user to manually copy a PR URL into the extension.

Alternative considered: Keep all interaction inside the popup. Rejected because the popup would need to rediscover page state indirectly and would feel disconnected from the PR review flow.

### Discover candidate OpenSpec artifacts from the PR file list DOM
The first detection pass should inspect the PR page for changed file paths and filter paths matching `openspec/changes/<change-name>/proposal.md`, `design.md`, `tasks.md`, and `openspec/changes/<change-name>/specs/**/*.md`. This avoids extra API integration for the initial version and naturally scopes the feature to files that are part of the current pull request.

Alternative considered: Use the GitHub REST API to enumerate changed files. Rejected for the first version because it introduces authentication and more complex request handling.

### Fetch file content from same-origin GitHub file endpoints
Once a matching file path is found, the content script should fetch the file content from GitHub using the current repository and pull request context. The implementation can use same-origin requests available on the GitHub page rather than introducing a separate backend. This keeps the extension self-contained.

Alternative considered: Parse file contents directly out of the diff DOM. Rejected because diffs may be collapsed, truncated, or line-oriented rather than full-document content.

### Render markdown inside an extension-owned container using GitHub page classes
The extension should render markdown into a dedicated container and apply GitHub markdown classes already present on the page, such as the page's markdown body styling, so the preview matches GitHub's visual language. If GitHub does not expose sufficient classes globally, the extension can ship a minimal fallback stylesheet that mirrors the required markdown rules.

Alternative considered: Render raw HTML from a third-party markdown service. Rejected because it adds remote dependency risk and breaks the requirement to use GitHub page styling.

### Show a grouped OpenSpec panel with clear empty and error states
The UI should group files by OpenSpec change name and let the reviewer switch between discovered artifacts. If no matching files are present, the extension should stay hidden or show a lightweight empty state. If a file cannot be loaded or rendered, the panel should show the failure for that file without blocking other artifacts.

Alternative considered: Auto-insert rendered content inline next to each diff. Rejected for the first version because it increases DOM coupling and may interfere with GitHub's review layout.

## Risks / Trade-offs

- [GitHub DOM structure changes] -> Keep selectors narrow, centralize DOM queries, and favor stable attributes or path links when available.
- [GitHub markdown styles may not be globally reusable] -> Prefer existing GitHub classes first, and ship a small fallback stylesheet only for essential markdown presentation.
- [Fetching file content may fail for private repos or unusual PR states] -> Detect request failure and show per-file error states rather than failing the entire panel.
- [Large spec files could make the panel noisy] -> Use a tabbed or selectable artifact list instead of rendering every document at once.

## Migration Plan

Implement as an additive change to the extension manifest and runtime code. No persisted data migration is needed. Rollback is straightforward: remove the GitHub content script and related rendering assets if the feature causes issues.

## Open Questions

- Whether GitHub's existing markdown CSS is consistently available enough across PR views to avoid bundling any fallback markdown rules.
- Whether the initial panel should appear on the Conversation tab, Files changed tab, or both.

## ADDED Requirements

### Requirement: Detect OpenSpec change artifacts in pull requests
The extension SHALL detect OpenSpec change artifacts on GitHub pull request pages by identifying changed files under `openspec/changes/<change-name>/` that match `proposal.md`, `design.md`, `tasks.md`, or files under `specs/`.

#### Scenario: Matching OpenSpec artifacts are present in a pull request
- **WHEN** a user opens a GitHub pull request page whose changed files include OpenSpec change artifacts
- **THEN** the extension identifies the matching artifact paths and associates them with the corresponding change name

#### Scenario: No matching OpenSpec artifacts are present in a pull request
- **WHEN** a user opens a GitHub pull request page whose changed files do not include any supported OpenSpec artifact paths
- **THEN** the extension does not show an OpenSpec artifact preview panel for that pull request

### Requirement: Render supported artifacts as formatted markdown
The extension SHALL present each detected OpenSpec artifact as rendered markdown rather than raw file text.

#### Scenario: A supported artifact is selected
- **WHEN** a user selects a detected `proposal.md`, `design.md`, `tasks.md`, or spec markdown file from the extension UI
- **THEN** the extension displays the file contents as rendered markdown in the preview area

#### Scenario: Multiple artifacts are detected for one change
- **WHEN** a pull request contains multiple supported artifacts for the same OpenSpec change
- **THEN** the extension provides a way to switch between those artifacts without leaving the pull request page

### Requirement: Use GitHub-aligned markdown styling
The extension SHALL render OpenSpec artifact previews using GitHub-aligned markdown styling so the preview visually matches the surrounding pull request page.

#### Scenario: GitHub markdown styling is available on the page
- **WHEN** the extension renders an OpenSpec artifact on a GitHub pull request page where GitHub markdown styles are available
- **THEN** the preview uses those page styles for headings, lists, code blocks, tables, and spacing

#### Scenario: GitHub markdown styling is not sufficient for the preview container
- **WHEN** the extension cannot rely solely on page-provided markdown styles for readable rendering
- **THEN** the extension applies a bundled fallback stylesheet that preserves GitHub-like markdown presentation

### Requirement: Isolate failures to individual artifacts
The extension SHALL handle file loading and rendering failures per artifact so one broken file does not prevent previewing others.

#### Scenario: A single artifact cannot be loaded
- **WHEN** the extension fails to retrieve the content of one detected OpenSpec artifact
- **THEN** the extension shows an error state for that artifact and keeps other detected artifacts available

#### Scenario: Markdown rendering fails for one artifact
- **WHEN** the extension encounters an error while rendering one artifact
- **THEN** the extension reports the rendering issue for that artifact and continues to allow selection of other artifacts

## 1. GitHub Pull Request Integration

- [x] 1.1 Update `manifest.json` to register the minimum GitHub pull request content script and required host access for `github.com`.
- [x] 1.2 Implement PR page detection and changed-file discovery for OpenSpec artifact paths under `openspec/changes/<change-name>/`.
- [x] 1.3 Group detected artifact paths by OpenSpec change name and suppress the UI when no supported artifacts are present.

## 2. Artifact Loading And Rendering

- [x] 2.1 Implement same-origin file retrieval for detected OpenSpec artifacts from the current GitHub pull request context.
- [x] 2.2 Add markdown rendering for `proposal.md`, `design.md`, `tasks.md`, and spec files into an extension-owned preview container.
- [x] 2.3 Add per-artifact error handling so failed loads or render errors do not block the rest of the detected files.

## 3. GitHub-Aligned Presentation

- [x] 3.1 Build a pull request panel that lists available OpenSpec artifacts and lets the user switch between them.
- [x] 3.2 Apply GitHub markdown classes where available and add a minimal fallback stylesheet for missing markdown presentation rules.
- [x] 3.3 Verify the panel remains readable and unobtrusive on GitHub PR pages with multiple artifacts and longer spec files.

## 4. Documentation And Verification

- [x] 4.1 Update `README.md` with the GitHub pull request OpenSpec preview workflow and any added extension permissions.
- [x] 4.2 Manually verify the extension on a GitHub pull request containing OpenSpec artifacts and on a PR without matching files.

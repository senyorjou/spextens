const OPENSPEC_PREVIEW_ID = "openspec-pr-preview";
const OPENSPEC_ROUTE_RE = /^\/[^/]+\/[^/]+\/pull\/\d+(?:\/.*)?$/;
const OPENSPEC_ARTIFACT_RE = /^openspec\/changes\/(archive\/)?([^/]+)\/(proposal\.md|design\.md|tasks\.md|specs\/.+\.md)$/;
const OPENSPEC_ORDER = {
  "proposal.md": 0,
  "design.md": 1,
  "tasks.md": 2,
};

let openspecRenderVersion = 0;
let openspecRenderTimer;

scheduleOpenSpecPreview();
document.addEventListener("turbo:load", scheduleOpenSpecPreview);
document.addEventListener("turbo:render", scheduleOpenSpecPreview);

function scheduleOpenSpecPreview() {
  window.clearTimeout(openspecRenderTimer);
  openspecRenderTimer = window.setTimeout(() => {
    renderOpenSpecPreview().catch((error) => {
      const panel = ensureOpenSpecPanel();
      if (!panel) {
        return;
      }

      renderFatalState(panel, error);
    });
  }, 50);
}

async function renderOpenSpecPreview() {
  const version = ++openspecRenderVersion;

  if (!isPullRequestPage()) {
    removeOpenSpecPanel();
    return;
  }

  const panel = ensureOpenSpecPanel();
  if (!panel) {
    return;
  }

  renderLoadingState(panel);

  const groups = await loadOpenSpecGroups();
  if (version !== openspecRenderVersion) {
    return;
  }

  if (groups.length === 0) {
    removeOpenSpecPanel();
    return;
  }

  renderOpenSpecGroups(panel, groups);
}

function isPullRequestPage() {
  return OPENSPEC_ROUTE_RE.test(window.location.pathname);
}

function ensureOpenSpecPanel() {
  const main = document.querySelector("main");
  if (!main) {
    return null;
  }

  let panel = document.getElementById(OPENSPEC_PREVIEW_ID);
  if (panel) {
    return panel;
  }

  panel = document.createElement("section");
  panel.id = OPENSPEC_PREVIEW_ID;
  panel.className = "openspec-pr-preview Box color-shadow-medium";

  const anchor = main.firstElementChild;
  if (anchor) {
    anchor.insertAdjacentElement("afterend", panel);
  } else {
    main.prepend(panel);
  }

  return panel;
}

function removeOpenSpecPanel() {
  document.getElementById(OPENSPEC_PREVIEW_ID)?.remove();
}

function renderLoadingState(panel) {
  panel.innerHTML = [
    '<div class="Box-header">',
    '  <div class="openspec-pr-preview__header">',
    '    <div>',
    '      <h2 class="openspec-pr-preview__title">OpenSpec Preview</h2>',
    '      <p class="openspec-pr-preview__subtitle">Scanning this pull request for OpenSpec artifacts.</p>',
    "    </div>",
    "  </div>",
    "</div>",
    '<div class="openspec-pr-preview__loading">Loading changed files...</div>',
  ].join("");
}

function renderFatalState(panel, error) {
  panel.innerHTML = [
    '<div class="Box-header">',
    '  <div class="openspec-pr-preview__header">',
    '    <div>',
    '      <h2 class="openspec-pr-preview__title">OpenSpec Preview</h2>',
    '      <p class="openspec-pr-preview__subtitle">The extension could not load OpenSpec data for this pull request.</p>',
    "    </div>",
    "  </div>",
    "</div>",
    `<div class="openspec-pr-preview__error">${escapeHtml(getErrorMessage(error))}</div>`,
  ].join("");
}

async function loadOpenSpecGroups() {
  const filesUrl = getPullRequestFilesUrl();
  const response = await fetch(filesUrl, { credentials: "include" });
  if (!response.ok) {
    throw new Error(`Failed to load PR files (${response.status})`);
  }

  const html = await response.text();
  const documentFromFiles = new DOMParser().parseFromString(html, "text/html");
  const discoveredArtifacts = discoverOpenSpecArtifacts(documentFromFiles);
  if (discoveredArtifacts.length === 0) {
    return [];
  }

  const loadedArtifacts = await Promise.all(
    discoveredArtifacts.map(async (artifact) => {
      try {
        const markdown = await fetchArtifactMarkdown(artifact.blobUrl);
        return {
          ...artifact,
          state: "ready",
          markdown,
          renderedHtml: renderMarkdown(markdown),
        };
      } catch (error) {
        return {
          ...artifact,
          state: "error",
          errorMessage: getErrorMessage(error),
          renderedHtml: "",
        };
      }
    })
  );

  const grouped = new Map();
  for (const artifact of loadedArtifacts) {
    if (!grouped.has(artifact.changePath)) {
      grouped.set(artifact.changePath, {
        changeName: artifact.changeName,
        changePath: artifact.changePath,
        artifacts: [],
      });
    }

    grouped.get(artifact.changePath).artifacts.push(artifact);
  }

  return Array.from(grouped.values())
    .map((group) => ({
      ...group,
      artifacts: group.artifacts.sort(compareArtifacts),
    }))
    .sort((left, right) => left.changePath.localeCompare(right.changePath));
}

function getPullRequestFilesUrl() {
  const match = window.location.pathname.match(/^(\/[^/]+\/[^/]+\/pull\/\d+)/);
  if (!match) {
    throw new Error("This page is not a pull request");
  }

  return `${window.location.origin}${match[1]}/files`;
}

function discoverOpenSpecArtifacts(documentFromFiles) {
  const artifacts = new Map();

  for (const link of documentFromFiles.querySelectorAll('[data-path] a[href*="/blob/"]')) {
    const container = link.closest("[data-path]");
    const path = container?.getAttribute("data-path");
    const href = link.getAttribute("href");
    if (!path || !href || artifacts.has(path)) {
      continue;
    }

    artifacts.set(path, new URL(href, window.location.origin).toString());
  }

  if (artifacts.size === 0) {
    for (const link of documentFromFiles.querySelectorAll('a[href*="/blob/"]')) {
      const href = link.getAttribute("href");
      if (!href) {
        continue;
      }

      const path = extractOpenSpecPathFromHref(href);
      if (!path || artifacts.has(path)) {
        continue;
      }

      artifacts.set(path, new URL(href, window.location.origin).toString());
    }
  }

  return Array.from(artifacts.entries())
    .map(([path, blobUrl]) => createArtifactDescriptor(path, blobUrl))
    .filter(Boolean);
}

function extractOpenSpecPathFromHref(href) {
  const marker = href.indexOf("/openspec/changes/");
  if (marker === -1) {
    return null;
  }

  return decodeURIComponent(href.slice(marker + 1).split("?")[0].split("#")[0]);
}

function createArtifactDescriptor(path, blobUrl) {
  const match = path.match(OPENSPEC_ARTIFACT_RE);
  if (!match) {
    return null;
  }

  const [, archivePrefix = "", changeName, relativePath] = match;
  const changePath = `${archivePrefix}${changeName}`;

  return {
    id: `${changePath}:${relativePath}`,
    changeName,
    changePath,
    path,
    relativePath,
    label: formatArtifactLabel(relativePath),
    blobUrl,
  };
}

function compareArtifacts(left, right) {
  return getArtifactOrder(left.relativePath) - getArtifactOrder(right.relativePath)
    || left.relativePath.localeCompare(right.relativePath);
}

function getArtifactOrder(relativePath) {
  if (Object.hasOwn(OPENSPEC_ORDER, relativePath)) {
    return OPENSPEC_ORDER[relativePath];
  }

  return 100;
}

function formatArtifactLabel(relativePath) {
  if (!relativePath.startsWith("specs/")) {
    return relativePath;
  }

  const specPath = relativePath.slice("specs/".length);
  return `specs/${specPath.replace(/\/spec\.md$/, "")}`;
}

async function fetchArtifactMarkdown(blobUrl) {
  const candidates = [
    blobUrl.replace("/blob/", "/raw/"),
    `${blobUrl}${blobUrl.includes("?") ? "&" : "?"}raw=1`,
  ];

  let lastError = new Error("Unable to load artifact content");

  for (const candidate of candidates) {
    try {
      const response = await fetch(candidate, { credentials: "include" });
      const text = await response.text();

      if (!response.ok) {
        lastError = new Error(`Failed to load artifact (${response.status})`);
        continue;
      }

      if (looksLikeHtmlDocument(text)) {
        lastError = new Error("GitHub returned HTML instead of raw markdown");
        continue;
      }

      return text;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error("Artifact request failed");
    }
  }

  throw lastError;
}

function looksLikeHtmlDocument(text) {
  const trimmed = text.trimStart();
  return trimmed.startsWith("<!DOCTYPE html") || trimmed.startsWith("<html") || trimmed.startsWith("<body");
}

function renderOpenSpecGroups(panel, groups) {
  const artifacts = groups.flatMap((group) => group.artifacts);
  const selectedArtifact = pickSelectedArtifact(panel, artifacts);
  if (!selectedArtifact) {
    removeOpenSpecPanel();
    return;
  }

  panel.dataset.selectedArtifactId = selectedArtifact.id;
  panel.innerHTML = "";

  const header = document.createElement("div");
  header.className = "Box-header";
  header.innerHTML = [
    '<div class="openspec-pr-preview__header">',
    '  <div>',
    '    <h2 class="openspec-pr-preview__title">OpenSpec Preview</h2>',
    '    <p class="openspec-pr-preview__subtitle">Rendered OpenSpec change artifacts detected in this pull request.</p>',
    "  </div>",
    `  <span class="Counter">${artifacts.length}</span>`,
    "</div>",
  ].join("");
  panel.append(header);

  const body = document.createElement("div");
  body.className = "openspec-pr-preview__body";

  const sidebar = document.createElement("aside");
  sidebar.className = "openspec-pr-preview__sidebar";

  for (const group of groups) {
    const groupSection = document.createElement("section");
    groupSection.className = "openspec-pr-preview__group";

    const groupTitle = document.createElement("h3");
    groupTitle.className = "openspec-pr-preview__group-title";
    groupTitle.textContent = group.changePath;
    groupSection.append(groupTitle);

    const artifactList = document.createElement("div");
    artifactList.className = "openspec-pr-preview__artifact-list";

    for (const artifact of group.artifacts) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "openspec-pr-preview__artifact-button";
      button.dataset.selected = String(artifact.id === selectedArtifact.id);
      button.textContent = artifact.label;
      button.title = artifact.path;

      const indicator = document.createElement("span");
      indicator.className = "openspec-pr-preview__artifact-status";
      indicator.textContent = artifact.state === "error" ? "Error" : "Ready";
      button.append(indicator);

      button.addEventListener("click", () => {
        panel.dataset.selectedArtifactId = artifact.id;
        renderOpenSpecGroups(panel, groups);
      });

      artifactList.append(button);
    }

    groupSection.append(artifactList);
    sidebar.append(groupSection);
  }

  const content = document.createElement("section");
  content.className = "openspec-pr-preview__content";

  const contentHeader = document.createElement("div");
  contentHeader.className = "openspec-pr-preview__content-header";
  contentHeader.innerHTML = [
    `  <div class="openspec-pr-preview__content-meta">`,
    `    <strong>${escapeHtml(selectedArtifact.changeName)}</strong>`,
    `    <span>${escapeHtml(selectedArtifact.relativePath)}</span>`,
    "  </div>",
    `  <a class="Link--primary" href="${escapeHtml(selectedArtifact.blobUrl)}" target="_blank" rel="noreferrer">Open file</a>`,
  ].join("");
  content.append(contentHeader);

  const markdown = document.createElement("div");
  markdown.className = "openspec-pr-preview__markdown markdown-body";

  if (selectedArtifact.state === "error") {
    markdown.innerHTML = `<div class="openspec-pr-preview__error">${escapeHtml(selectedArtifact.errorMessage)}</div>`;
  } else {
    markdown.innerHTML = selectedArtifact.renderedHtml;
  }

  content.append(markdown);
  body.append(sidebar, content);
  panel.append(body);
}

function pickSelectedArtifact(panel, artifacts) {
  const selectedId = panel.dataset.selectedArtifactId;
  return artifacts.find((artifact) => artifact.id === selectedId)
    || artifacts.find((artifact) => artifact.state === "ready")
    || artifacts[0]
    || null;
}

function renderMarkdown(markdown) {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks = [];

  let index = 0;
  while (index < lines.length) {
    const line = lines[index];

    if (!line.trim()) {
      index += 1;
      continue;
    }

    const codeFence = line.match(/^```\s*([^`]*)$/);
    if (codeFence) {
      const language = codeFence[1].trim();
      const codeLines = [];
      index += 1;

      while (index < lines.length && !/^```\s*$/.test(lines[index])) {
        codeLines.push(lines[index]);
        index += 1;
      }

      if (index < lines.length) {
        index += 1;
      }

      const languageClass = language ? ` class="language-${escapeHtml(language)}"` : "";
      blocks.push(`<pre><code${languageClass}>${escapeHtml(codeLines.join("\n"))}</code></pre>`);
      continue;
    }

    const table = consumeTable(lines, index);
    if (table) {
      blocks.push(table.html);
      index = table.nextIndex;
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      const level = heading[1].length;
      blocks.push(`<h${level}>${renderInline(heading[2])}</h${level}>`);
      index += 1;
      continue;
    }

    if (/^(-{3,}|\*{3,})\s*$/.test(line.trim())) {
      blocks.push("<hr>");
      index += 1;
      continue;
    }

    if (/^>\s?/.test(line)) {
      const quoteLines = [];
      while (index < lines.length && /^>\s?/.test(lines[index])) {
        quoteLines.push(lines[index].replace(/^>\s?/, ""));
        index += 1;
      }

      blocks.push(`<blockquote><p>${renderInline(quoteLines.join(" "))}</p></blockquote>`);
      continue;
    }

    const orderedList = consumeList(lines, index, /^\d+\.\s+/, "ol");
    if (orderedList) {
      blocks.push(orderedList.html);
      index = orderedList.nextIndex;
      continue;
    }

    const unorderedList = consumeList(lines, index, /^[-*+]\s+/, "ul");
    if (unorderedList) {
      blocks.push(unorderedList.html);
      index = unorderedList.nextIndex;
      continue;
    }

    const paragraph = [];
    while (index < lines.length && lines[index].trim()) {
      if (/^(#{1,6})\s+/.test(lines[index]) || /^```/.test(lines[index]) || /^>\s?/.test(lines[index])) {
        break;
      }

      if (/^\d+\.\s+/.test(lines[index]) || /^[-*+]\s+/.test(lines[index])) {
        break;
      }

      if (consumeTable(lines, index)) {
        break;
      }

      paragraph.push(lines[index].trim());
      index += 1;
    }

    blocks.push(`<p>${renderInline(paragraph.join(" "))}</p>`);
  }

  return blocks.join("\n");
}

function consumeList(lines, startIndex, itemPattern, tagName) {
  if (!itemPattern.test(lines[startIndex])) {
    return null;
  }

  const items = [];
  let index = startIndex;
  while (index < lines.length && itemPattern.test(lines[index])) {
    items.push(lines[index].replace(itemPattern, ""));
    index += 1;
  }

  const html = `<${tagName}>${items.map((item) => `<li>${renderInline(item.trim())}</li>`).join("")}</${tagName}>`;
  return { html, nextIndex: index };
}

function consumeTable(lines, startIndex) {
  if (startIndex + 1 >= lines.length) {
    return null;
  }

  if (!lines[startIndex].includes("|") || !/^\s*\|?(\s*:?-{3,}:?\s*\|)+\s*:?-{3,}:?\s*\|?\s*$/.test(lines[startIndex + 1])) {
    return null;
  }

  const rows = [];
  let index = startIndex;
  while (index < lines.length && lines[index].includes("|")) {
    rows.push(lines[index]);
    index += 1;
  }

  const [headerRow, , ...bodyRows] = rows;
  const headers = splitTableRow(headerRow);
  const body = bodyRows.map(splitTableRow);
  const html = [
    "<table>",
    `  <thead><tr>${headers.map((cell) => `<th>${renderInline(cell)}</th>`).join("")}</tr></thead>`,
    `  <tbody>${body.map((row) => `<tr>${row.map((cell) => `<td>${renderInline(cell)}</td>`).join("")}</tr>`).join("")}</tbody>`,
    "</table>",
  ].join("");

  return { html, nextIndex: index };
}

function splitTableRow(row) {
  return row.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((cell) => cell.trim());
}

function renderInline(text) {
  const placeholders = [];
  let html = escapeHtml(text);

  html = html.replace(/`([^`]+)`/g, (_match, code) => {
    const token = `__OPENSPEC_TOKEN_${placeholders.length}__`;
    placeholders.push(`<code>${code}</code>`);
    return token;
  });

  html = html.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_match, label, url) => {
    const token = `__OPENSPEC_TOKEN_${placeholders.length}__`;
    placeholders.push(`<a href="${escapeHtml(url)}" target="_blank" rel="noreferrer">${label}</a>`);
    return token;
  });

  html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/\*([^*]+)\*/g, "<em>$1</em>");

  return placeholders.reduce((current, value, index) => current.replace(`__OPENSPEC_TOKEN_${index}__`, value), html);
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function getErrorMessage(error) {
  return error instanceof Error ? error.message : "Unknown error";
}

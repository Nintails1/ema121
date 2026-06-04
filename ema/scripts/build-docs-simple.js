#!/usr/bin/env node

const fsp = require('fs/promises');
const path = require('path');
const { marked } = require('marked');

const ROOT_DIR = path.resolve(__dirname, '..');
const OUTPUT_DIR = path.join(ROOT_DIR, 'docs-html');
const API_DOCS_DIR = path.join(ROOT_DIR, 'api', 'docs');
const RN_DOCS_DIR = path.join(ROOT_DIR, 'reactnative', 'docs');
const LOCAL_DOCS_DIR = path.join(ROOT_DIR, 'docs');

function toPosixPath(filePath) {
  return filePath.split(path.sep).join('/');
}

function escapeHtml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

async function pathExists(filePath) {
  try {
    await fsp.access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function ensureDir(dirPath) {
  await fsp.mkdir(dirPath, { recursive: true });
}

async function removeDir(dirPath) {
  await fsp.rm(dirPath, { recursive: true, force: true });
}

async function copyDir(sourceDir, targetDir) {
  await ensureDir(targetDir);
  const entries = await fsp.readdir(sourceDir, { withFileTypes: true });

  for (const entry of entries) {
    const sourcePath = path.join(sourceDir, entry.name);
    const targetPath = path.join(targetDir, entry.name);

    if (entry.isDirectory()) {
      await copyDir(sourcePath, targetPath);
    } else if (entry.isFile()) {
      await ensureDir(path.dirname(targetPath));
      await fsp.copyFile(sourcePath, targetPath);
    }
  }
}

async function getMarkdownFiles(dirPath) {
  const files = [];

  async function walk(currentDir) {
    const entries = await fsp.readdir(currentDir, { withFileTypes: true });
    for (const entry of entries) {
      const entryPath = path.join(currentDir, entry.name);
      if (entry.isDirectory()) {
        await walk(entryPath);
      } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.md')) {
        files.push(entryPath);
      }
    }
  }

  if (await pathExists(dirPath)) {
    await walk(dirPath);
  }

  files.sort((a, b) => a.localeCompare(b));
  return files;
}

function convertMarkdownLinks(content) {
  return content.replace(/\[([^\]]+)\]\(([^)]+\.md)(#[^)]+)?\)/gi, (match, text, link, hash = '') => {
    if (/^https?:\/\//i.test(link)) {
      return match;
    }
    return `[${text}](${link.replace(/\.md$/i, '.html')}${hash || ''})`;
  });
}

function pageTemplate(title, bodyHtml, navigationHtml) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: Arial, Helvetica, sans-serif; background: #f7f7f9; color: #222; }
    .layout { display: flex; min-height: 100vh; }
    .sidebar { width: 280px; background: #1f2937; color: #fff; padding: 1rem; overflow-y: auto; position: sticky; top: 0; height: 100vh; }
    .sidebar h2 { margin-top: 0; font-size: 1.1rem; border-bottom: 1px solid #374151; padding-bottom: .6rem; }
    .sidebar h3 { font-size: .9rem; margin: 1rem 0 .4rem; color: #d1d5db; }
    .sidebar ul { list-style: none; margin: 0; padding: 0; }
    .sidebar li { margin: .25rem 0; }
    .sidebar a { color: #bfdbfe; text-decoration: none; font-size: .9rem; }
    .sidebar a:hover { text-decoration: underline; }
    .content { flex: 1; padding: 2rem; max-width: 1100px; }
    .content h1, .content h2, .content h3 { color: #111827; }
    .content pre { background: #111827; color: #e5e7eb; padding: .8rem; border-radius: 6px; overflow-x: auto; }
    .content code { background: #e5e7eb; padding: 0 .25rem; border-radius: 4px; }
    .content pre code { background: transparent; padding: 0; }
    .meta { color: #6b7280; margin-bottom: 1rem; font-size: .9rem; }
    .card { border: 1px solid #d1d5db; border-radius: 8px; background: #fff; padding: 1rem; margin-bottom: 1rem; }
  </style>
</head>
<body>
  <div class="layout">
    <aside class="sidebar">
      <h2>Documentation</h2>
      ${navigationHtml}
    </aside>
    <main class="content">
      ${bodyHtml}
    </main>
  </div>
</body>
</html>`;
}

function navSection(title, items, root="") {
  if (!items.length) {
    return '';
  }

  const listHtml = items
    .map((item) => `<li><a href="${escapeHtml(path.join(root, item.href))}">${escapeHtml(item.label)}</a></li>`)
    .join('');

  return `<h3>${escapeHtml(title)}</h3><ul>${listHtml}</ul>`;
}

async function buildDocs() {
  console.log('Building combined docs...');

  await removeDir(OUTPUT_DIR);
  await ensureDir(OUTPUT_DIR);

  const copiedSections = [];

  if (await pathExists(API_DOCS_DIR)) {
    const targetDir = path.join(OUTPUT_DIR, 'api');
    await copyDir(API_DOCS_DIR, targetDir);
    copiedSections.push({ label: 'API Docs', href: 'api/index.html' });
    console.log(`Copied API docs: ${API_DOCS_DIR} -> ${targetDir}`);
  } else {
    console.warn(`API docs not found: ${API_DOCS_DIR}`);
  }

  if (await pathExists(RN_DOCS_DIR)) {
    const targetDir = path.join(OUTPUT_DIR, 'reactnative');
    await copyDir(RN_DOCS_DIR, targetDir);
    copiedSections.push({ label: 'React Native Docs', href: 'reactnative/index.html' });
    console.log(`Copied React Native docs: ${RN_DOCS_DIR} -> ${targetDir}`);
  } else {
    console.warn(`React Native docs not found: ${RN_DOCS_DIR}`);
  }

  const markdownFiles = await getMarkdownFiles(LOCAL_DOCS_DIR);
  const localLinks = markdownFiles.map((filePath) => {
    const relMd = path.relative(LOCAL_DOCS_DIR, filePath);
    const relHtml = toPosixPath(path.join('docs', relMd.replace(/\.md$/i, '.html')));
    return { label: relMd, href: relHtml };
  });

  for (const markdownFile of markdownFiles) {
    const relativeMd = path.relative(LOCAL_DOCS_DIR, markdownFile);
    const relativeHtml = relativeMd.replace(/\.md$/i, '.html');
    const outputPath = path.join(OUTPUT_DIR, 'docs', relativeHtml);

    const markdownContent = await fsp.readFile(markdownFile, 'utf8');
    const convertedLinks = convertMarkdownLinks(markdownContent);
    const renderedHtml = marked.parse(convertedLinks);

    const title = path.basename(markdownFile, '.md');
    const navHtml = [
      navSection('Combined Docs', copiedSections, "../"),
      navSection('Local Markdown Docs', localLinks, "../")
    ].join('');

    const body = `<h1>${escapeHtml(title)}</h1><p class="meta">Source: docs/${escapeHtml(toPosixPath(relativeMd))}</p>${renderedHtml}`;
    const finalHtml = pageTemplate(title, body, navHtml);

    await ensureDir(path.dirname(outputPath));
    await fsp.writeFile(outputPath, finalHtml, 'utf8');

    console.log(`Compiled markdown: docs/${toPosixPath(relativeMd)} -> ${toPosixPath(path.relative(ROOT_DIR, outputPath))}`);
  }

  const indexBody = [
    '<h1>Combined Documentation</h1>',
    '<div class="card"><p>This site combines generated docs from <strong>api</strong> and <strong>reactnative</strong>, plus HTML compiled from local markdown files in <strong>docs/</strong>.</p></div>',
    `<div class="card"><h2>Available Sections</h2><ul>${copiedSections
      .map((item) => `<li><a href="${escapeHtml(item.href)}">${escapeHtml(item.label)}</a></li>`)
      .join('')}</ul></div>`,
    `<div class="card"><h2>Local Docs</h2><ul>${localLinks
      .map((item) => `<li><a href="${escapeHtml(item.href)}">${escapeHtml(item.label)}</a></li>`)
      .join('')}</ul></div>`
  ].join('');

  const indexNav = [
    navSection('Combined Docs', copiedSections),
    navSection('Local Markdown Docs', localLinks)
  ].join('');

  const indexHtml = pageTemplate('Combined Documentation', indexBody, indexNav);
  await fsp.writeFile(path.join(OUTPUT_DIR, 'index.html'), indexHtml, 'utf8');

  console.log(`Done. Combined docs written to: ${OUTPUT_DIR}`);
}

if (require.main === module) {
  buildDocs().catch((error) => {
    console.error('Documentation build failed:', error && error.message ? error.message : error);
    process.exit(1);
  });
}

module.exports = { buildDocs };

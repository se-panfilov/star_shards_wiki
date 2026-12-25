// Check article names in content/ and the production build in public/.
// The build must have no broken internal link, wrong public address, or file that must stay out of the site.
// Usage: npm run build && node scripts/check-site.mjs
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, extname, join, posix } from 'node:path';
import { pathToFileURL } from 'node:url';

import { main, root, safe } from './ci/lib.mjs';

function listFiles(directory, prefix = '') {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = posix.join(prefix, entry.name);
    return entry.isDirectory() ? listFiles(join(directory, entry.name), path) : [path];
  });
}

const isHidden = (path) => path.split('/').some((part) => part.startsWith('.'));

// Two files with one name make a short link ambiguous in Quartz and in Obsidian. Each directory can have its own index.md.
export function contentProblems(files, read) {
  const problems = [];
  const names = new Map();
  for (const path of files.filter((file) => !isHidden(file))) {
    // macOS can write a letter such as U+0439 as two characters. A link with one character then has no target on Linux.
    if (path !== path.normalize('NFC')) problems.push(`content/${safe(path)}: the file name is not in Unicode NFC form. Rename the file.`);
    const article = extname(path) === '.md';
    const name = basename(path, article ? '.md' : '')
      .normalize('NFC')
      .toLowerCase();
    if (name !== 'index') {
      if (names.has(name)) problems.push(`content/${safe(path)}: the name is the same as in content/${safe(names.get(name))}. Links to it are ambiguous.`);
      else names.set(name, path);
    }
    if (!article) continue;
    const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---(\r?\n|$)/.exec(read(path))?.[1] ?? '';
    for (const field of ['title', 'description']) {
      if (!new RegExp(`^${field}:[ \\t]*\\S`, 'm').test(frontmatter)) problems.push(`content/${safe(path)}: the ${field} property is missing.`);
    }
  }
  return problems;
}

const decodeEntities = (text) =>
  text
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
const isRedirect = (html) => /<meta http-equiv="refresh"/.test(html);

// Find the file that GitHub Pages serves for a path: the file, the .html file, or index.html of a directory.
export function servedFile(path, files) {
  if (path === '' || path.endsWith('/')) return files.has(`${path}index.html`) ? `${path}index.html` : undefined;
  return [path, `${path}.html`, `${path}/index.html`].find((candidate) => files.has(candidate));
}

// `base` is the public address without the protocol, for example owner.github.io/repository.
export function outputProblems(paths, read, base) {
  const files = new Set(paths);
  const problems = [];
  const site = new URL(`https://${base}/`);
  const anchors = new Map();
  const anchorsOf = (path) => {
    if (!anchors.has(path)) anchors.set(path, new Set([...read(path).matchAll(/\sid="([^"]*)"/g)].map((match) => decodeEntities(match[1]))));
    return anchors.get(path);
  };
  const checkUrl = (page, value, address) => {
    let url;
    let path;
    let hash;
    try {
      url = new URL(decodeEntities(value), address);
      path = decodeURIComponent(url.pathname);
      hash = decodeURIComponent(url.hash.slice(1));
    } catch {
      problems.push(`${safe(page)}: the address ${safe(value)} is not valid.`);
      return;
    }
    if (!/^https?:$/.test(url.protocol) || url.host !== site.host) return;
    if (`${path}/` === site.pathname) return; // GitHub Pages redirects this address to the main page.
    const target = path.startsWith(site.pathname) ? servedFile(path.slice(site.pathname.length), files) : undefined;
    if (target === undefined) problems.push(`${safe(page)}: the link ${safe(decodeURI(url.pathname))} has no target.`);
    else if (hash !== '' && target.endsWith('.html') && !anchorsOf(target).has(hash)) problems.push(`${safe(page)}: the link to ${safe(target)} has no heading #${safe(hash)}.`);
  };

  if (!files.has('index.html')) problems.push('index.html: file not found.');
  for (const path of paths) {
    if (isHidden(path) || /(^|\/)private\//i.test(path) || path.endsWith('.md')) problems.push(`${safe(path)}: this file must not be in the public build.`);
    if (!/\.(html|xml|json)$/.test(path)) continue;
    const text = read(path);
    if (/\b(localhost|127\.0\.0\.1)\b/.test(text)) problems.push(`${safe(path)}: contains a local address.`);
    if (path.endsWith('sitemap.xml')) {
      const addresses = [...text.matchAll(/<loc>([^<]*)<\/loc>/g)].map((match) => match[1]);
      if (addresses.length === 0) problems.push(`${safe(path)}: has no addresses.`);
      for (const address of addresses) {
        if (!address.startsWith(site.href)) problems.push(`${safe(path)}: ${safe(address)} is not an address of this site.`);
        else checkUrl(path, address, site);
      }
    }
    if (!path.endsWith('.html')) continue;
    // Browsers resolve relative links from the public address, which has no .html extension.
    const address = new URL(encodeURI(path.replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, '')), site);
    for (const [, value] of text.replace(/<template[\s\S]*?<\/template>/g, '').matchAll(/<(?:a|audio|img|link|script|source|use|video)\b[^>]*?\s(?:href|src)="([^"]*)"/g))
      checkUrl(path, value, address);
    if (isRedirect(text) || path === '404.html') continue;
    for (const [name, pattern] of [
      ['title', /<title>[^<]+<\/title>/],
      ['description', /<meta name="description" content="[^"]+"/],
      ['canonical address', /<link rel="canonical" href="https:[^"]+"/]
    ]) {
      // Quartz makes the tag pages, and gives them no description.
      if (name === 'description' && path.startsWith('tags/')) continue;
      if (!pattern.test(text)) problems.push(`${safe(path)}: the ${name} is missing.`);
    }
    if (/<meta name="robots" content="[^"]*noindex/.test(text)) problems.push(`${safe(path)}: noindex hides the page from search engines.`);
  }
  return problems;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  await main(() => {
    const content = join(root, 'content');
    const output = join(root, 'public');
    if (!existsSync(output) || !statSync(output).isDirectory()) throw new Error('public/ not found. Run npm run build first.');
    const base = /^ {2}baseUrl:\s*["']?([^\s"']+)/m.exec(readFileSync(join(root, 'quartz.config.yaml'), 'utf8'))?.[1];
    if (!base) throw new Error('quartz.config.yaml: baseUrl not found.');
    const paths = listFiles(output);
    const problems = [...contentProblems(listFiles(content), (path) => readFileSync(join(content, path), 'utf8')), ...outputProblems(paths, (path) => readFileSync(join(output, path), 'utf8'), base)];
    if (problems.length) throw new Error(`The site has problems:\n${problems.join('\n')}`);
    console.log(`Checked ${paths.filter((path) => path.endsWith('.html')).length} HTML pages. Article names, links, headings, metadata, and the sitemap are correct.`);
  });
}

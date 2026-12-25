import assert from 'node:assert/strict';
import { test } from 'node:test';

import { contentProblems, outputProblems, servedFile } from '../../scripts/check-site.mjs';

const article = '---\ntitle: Name\ndescription: Text.\n---\nBody\n';
// Build Cyrillic text at run time, so that this source file stays in English.
const letter = String.fromCodePoint(0x0439);

test('article names are unique, in NFC form, and have a title and a description', () => {
  assert.deepEqual(
    contentProblems(['index.md', 'a/index.md', `a/${letter}.md`, 'media/map.webp', '.obsidian/app.json'], () => article),
    []
  );
  assert.match(contentProblems(['a/Name.md', 'b/name.md'], () => article).join(), /ambiguous/);
  assert.match(contentProblems([`${letter.normalize('NFD')}.md`], () => article).join(), /NFC/);
  assert.equal(contentProblems(['a.md'], () => '---\ntitle:\n---\ndescription: in the body\n').length, 2);
});

const base = 'owner.example/wiki';
const page = (body, head = '') => `<html><head><title>T</title><meta name="description" content="D"/><link rel="canonical" href="https://${base}/"/>${head}</head><body>${body}</body></html>`;
const problems = (site) => outputProblems(Object.keys(site), (path) => site[path], base).join('\n');

test('internal links resolve as on GitHub Pages in a subdirectory', () => {
  assert.equal(servedFile('a/b', new Set(['a/b.html'])), 'a/b.html');
  assert.equal(servedFile('a/', new Set(['a/index.html'])), 'a/index.html');
  const site = {
    'index.html': page(`<a href="./a/${letter}#part">x</a><a href="https://other.example/none">x</a>`),
    [`a/${letter}.html`]: page('<h2 id="part">x</h2><a href="..">x</a><img src="../media/i.webp"/>'),
    'media/i.webp': ''
  };
  assert.equal(problems(site), '');
  assert.match(problems({ 'index.html': page('<a href="/a">x</a>') }), /\/a has no target/);
  assert.equal(problems({ 'index.html': page('<span src="none.webp"></span>') }), '');
  assert.match(problems({ 'index.html': page('<img src="none.webp"/>') }), /none\.webp has no target/);
  assert.match(problems({ 'index.html': page('<a href="#none">x</a>') }), /no heading #none/);
});

test('wrong metadata, local addresses, and private files are reported', () => {
  assert.match(problems({ 'index.html': '<html></html>' }), /title is missing[\s\S]*description is missing[\s\S]*canonical address is missing/);
  assert.match(problems({ 'index.html': page('', '<meta name="robots" content="noindex"/>') }), /noindex/);
  assert.match(problems({ 'index.html': page('http://localhost:8080') }), /local address/);
  assert.match(problems({ 'index.html': page(''), '.obsidian/app.json': '', 'private/a.html': page(''), 'a.md': '' }), /\.obsidian[\s\S]*private[\s\S]*a\.md/);
  assert.match(problems({ 'index.html': page(''), 'sitemap.xml': `<loc>https://${base}/none</loc><loc>https://other.example/</loc>` }), /none has no target[\s\S]*not an address/);
});

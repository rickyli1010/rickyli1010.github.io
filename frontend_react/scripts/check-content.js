// Run with `npm run check:content`. Exits 1 if site.json has mistakes,
// unfinished text, or pictures and sample pages that are missing.
import { readFileSync, realpathSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  findBrokenShowcase,
  findErrors,
  findMissingImages,
  findTodos
} from '../src/content/checkContent.js';

const file = new URL('../src/content/site.json', import.meta.url);
const publicFolder = realpathSync.native(
  fileURLToPath(new URL('../public/', import.meta.url))
);

// Compares the real spelling too: macOS ignores case, but GitHub Pages does not.
const exists = (path) => {
  try {
    const real = realpathSync.native(join(publicFolder, path));
    return (
      statSync(real).isFile() &&
      relative(publicFolder, real).split(sep).join('/') === path
    );
  } catch {
    return false;
  }
};

let site;
try {
  site = JSON.parse(readFileSync(file, 'utf8'));
} catch (error) {
  console.error(`site.json is not valid JSON: ${error.message}`);
  process.exit(1);
}

const errors = [
  ...findErrors(site),
  ...findMissingImages(site, exists),
  ...findBrokenShowcase(site, exists)
];
const todos = findTodos(site);

if (errors.length) {
  console.error(`Mistakes in site.json:\n  ${errors.join('\n  ')}`);
}
if (todos.length) {
  console.error(`Unfinished text in site.json:\n  ${todos.join('\n  ')}`);
}
if (errors.length || todos.length) process.exit(1);

console.log('site.json is complete.');

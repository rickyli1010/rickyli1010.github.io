// @vitest-environment node
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, test } from 'vitest';

import site from '../src/content/site.json';
import { fillHtml, findFolderPage } from './siteHtml';

describe('fillHtml', () => {
  test('fills index.html completely', () => {
    const html = fillHtml(
      readFileSync(new URL('../index.html', import.meta.url), 'utf8'),
      site
    );
    expect(html).toContain(`<title>${site.meta.title}</title>`);
    expect(html).toContain('content="https://rickyli1010.github.io/social.jpg"');
    expect(html).not.toMatch(/%[A-Z_]+%/);
  });

  test('escapes text', () => {
    const copy = structuredClone(site);
    copy.meta.title = 'A "B" & <C>';
    expect(fillHtml('%TITLE%', copy)).toBe('A &quot;B&quot; &amp; &lt;C&gt;');
  });

  test('rejects a name it does not know', () => {
    expect(() => fillHtml('%TITEL%', site)).toThrow('unknown %TITEL%');
  });
});

describe('findFolderPage', () => {
  const folder = mkdtempSync(join(tmpdir(), 'public-'));
  mkdirSync(join(folder, 'samples/cafe'), { recursive: true });
  writeFileSync(join(folder, 'samples/cafe/index.html'), 'cafe');
  afterAll(() => rmSync(folder, { recursive: true }));

  test.each([
    ['/samples/cafe/', '/samples/cafe/index.html'],
    ['/samples/cafe/?a=1', '/samples/cafe/index.html'],
    ['/samples/none/', null],
    ['/samples/cafe', null],
    ['/samples/../samples/cafe/', null],
    ['/', null]
  ])('%s', (url, page) => {
    expect(findFolderPage(folder, url)).toBe(page);
  });
});

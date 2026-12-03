import { describe, expect, test } from 'vitest';

import {
  findBrokenShowcase,
  findErrors,
  findMissingImages,
  findTodos
} from './checkContent';
import site from './site.json';

const edit = (change) => {
  const copy = structuredClone(site);
  change(copy);
  return copy;
};

test('site.json is valid', () => {
  expect(findErrors(site)).toEqual([]);
});

test('nav links point at page sections', () => {
  expect(site.header.nav.map(({ id }) => id)).toEqual([
    'services',
    'showcase',
    'experience',
    'process',
    'about',
    'contact'
  ]);
});

describe('findErrors', () => {
  test.each([
    ['a missing field', (s) => delete s.hero.headline, 'hero.headline: is missing'],
    ['empty text', (s) => (s.hero.summary = '  '), 'hero.summary: is empty'],
    ['a misspelled field', (s) => (s.hero.headlin = 'x'), 'hero.headlin: unknown field'],
    ['a wrong type', (s) => (s.about.earlier = 5), 'about.earlier: expected text'],
    ['HTML', (s) => (s.hero.summary = 'a <b>b</b>'), 'hero.summary: contains HTML; use plain text'],
    ['an empty list', (s) => (s.services.items = []), 'services.items: expected a list with at least one entry'],
    ['a missing section', (s) => delete s.contact, 'contact: is missing'],
    [
      'a duplicate id',
      (s) => (s.services.items[1].id = s.services.items[0].id),
      `services.items: duplicate id "${site.services.items[0].id}"`
    ],
    [
      'a problem inside a list',
      (s) => delete s.experience.items[2].role,
      'experience.items[2].role: is missing'
    ],
    [
      'a highlight that is not in the headline',
      (s) => (s.hero.highlight = 'something else'),
      'hero.highlight: must match words in hero.headline exactly'
    ]
  ])('reports %s', (_, change, message) => {
    expect(findErrors(edit(change))).toEqual([message]);
  });

  test('reports a file that is not an object', () => {
    expect(findErrors(null)).toEqual(['site.json: expected an object']);
  });

  test('allows an empty photo and symbols that are not HTML', () => {
    const copy = edit((s) => {
      s.about.photo.src = '';
      s.hero.summary = 'Under < 3 seconds & > 2';
    });
    expect(findErrors(copy)).toEqual([]);
  });
});

describe('showcase', () => {
  const cafe = {
    id: 'cafe',
    title: 'Corner Cafe',
    business: 'Restaurant',
    label: 'Sample project',
    description: 'A menu that is easy to read on a phone.',
    image: '/showcase/cafe.webp',
    alt: 'Home page of the Corner Cafe sample site',
    href: '/samples/cafe/'
  };
  const withItems = (...items) =>
    edit((s) => {
      s.showcase.items = items;
    });
  const files = ['showcase/cafe.webp', 'samples/cafe/index.html'];
  const exists = (path) => files.includes(path);

  test('may be empty', () => {
    expect(findErrors(withItems())).toEqual([]);
    expect(findBrokenShowcase(withItems(), exists)).toEqual([]);
  });

  test('accepts a complete entry', () => {
    expect(findErrors(withItems(cafe))).toEqual([]);
    expect(findBrokenShowcase(withItems(cafe), exists)).toEqual([]);
  });

  const makeover = {
    ...cafe,
    label: 'Makeover',
    before: { image: '/showcase/cafe.webp', alt: 'The old Corner Cafe site', href: 'https://example.com/old/' },
    result: 'Loads in 2 seconds instead of 9.'
  };

  test('accepts a makeover with its old site and a result', () => {
    expect(findErrors(withItems(makeover))).toEqual([]);
    expect(findBrokenShowcase(withItems(makeover), exists)).toEqual([]);
  });

  test.each(['image', 'alt', 'href'])("requires the old site's %s", (field) => {
    const entry = structuredClone(makeover);
    delete entry.before[field];
    expect(findErrors(withItems(entry))).toEqual([
      `showcase.items[0].before.${field}: is missing`
    ]);
  });

  test('checks the old site like the new one', () => {
    const entry = structuredClone(makeover);
    entry.before.image = '/showcase/old.webp';
    entry.before.href = 'ftp://example.com';
    expect(findBrokenShowcase(withItems(entry), exists)).toEqual([
      'showcase.items[0].before.image: public/showcase/old.webp does not exist',
      'showcase.items[0].before.href: must start with "/" or "https://"'
    ]);
    expect(findErrors(withItems({ ...makeover, result: '' }))).toEqual([
      'showcase.items[0].result: is empty'
    ]);
  });

  test.each(['label', 'alt', 'href', 'image'])('requires %s', (field) => {
    const entry = { ...cafe };
    delete entry[field];
    expect(findErrors(withItems(entry))).toEqual([
      `showcase.items[0].${field}: is missing`
    ]);
  });

  test('must be a list', () => {
    const copy = edit((s) => {
      s.showcase.items = 'none';
    });
    expect(findErrors(copy)).toEqual(['showcase.items: expected a list']);
  });

  test.each([
    [{ image: '/showcase/x.webp' }, 'image: public/showcase/x.webp does not exist'],
    [{ image: 'cafe.webp' }, 'image: must start with "/"'],
    [{ href: '/samples/x/' }, 'href: public/samples/x/index.html does not exist'],
    [{ href: '/samples/x.html' }, 'href: public/samples/x.html does not exist'],
    [{ href: 'javascript:alert(1)' }, 'href: must start with "/" or "https://"'],
    [{ href: '//example.com' }, 'href: must start with "/" or "https://"']
  ])('reports %o', (change, message) => {
    const copy = withItems({ ...cafe, ...change });
    expect(findBrokenShowcase(copy, exists)).toEqual([
      `showcase.items[0].${message}`
    ]);
  });

  test('accepts an outside https link', () => {
    const copy = withItems({ ...cafe, href: 'https://example.com' });
    expect(findBrokenShowcase(copy, exists)).toEqual([]);
  });

  test('survives a malformed file', () => {
    expect(findBrokenShowcase(null, exists)).toEqual([]);
    expect(findBrokenShowcase({ showcase: { items: [null] } }, exists)).toEqual([]);
  });
});

describe('findMissingImages', () => {
  test('accepts pictures that exist, and no photo', () => {
    expect(findMissingImages(site, () => true)).toEqual([]);
  });

  test('reports pictures that do not exist', () => {
    const copy = edit((s) => {
      s.about.photo.src = '/images/me.webp';
      s.hero.badges = ['a', 'b'].map((id) => ({
        id,
        label: id,
        image: `/images/${id}.webp`
      }));
    });
    const exists = (path) => !['images/me.webp', 'images/b.webp'].includes(path);
    expect(findMissingImages(copy, exists)).toEqual([
      'about.photo.src: public/images/me.webp does not exist',
      'hero.badges[1].image: public/images/b.webp does not exist'
    ]);
  });

  test('reports a path that does not start with a slash', () => {
    const copy = edit((s) => (s.hero.portrait.src = 'portrait.webp'));
    expect(findMissingImages(copy, () => true)).toEqual([
      'hero.portrait.src: must start with "/"'
    ]);
  });

  test('survives a malformed file', () => {
    expect(findMissingImages(null, () => true)).toEqual([]);
  });
});

test('findTodos lists unfinished text with its location', () => {
  const copy = { a: { b: [{ c: 'done' }, { c: '[[TODO: write this]]' }] } };
  expect(findTodos(copy)).toEqual(['a.b[1].c: [[TODO: write this]]']);
});

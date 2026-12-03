// Checks site.json so that a typo or missing field is caught before it reaches
// the page. Used by the tests and by `npm run check:content`.

const text = 'text'; // must be a non-empty string
const optional = 'optional'; // must be a string, may be empty
const list = (item) => ({ list: item });
const optionalList = (item) => ({ list: item, optional: true });
const maybe = (shape) => ({ maybe: shape }); // may be left out; checked when present

const item = { id: text, title: text, description: text };

const SHAPE = {
  meta: {
    title: text,
    description: text,
    url: text, // where the site is published, ending in "/"
    image: text, // link preview picture, stored in public/
    imageAlt: text,
    noscript: text // shown before the email address
  },
  header: {
    name: text,
    home: text, // read after the name, for screen readers
    skip: text,
    menu: text,
    navLabel: text,
    nav: list({ id: text, label: text })
  },
  hero: {
    greeting: text,
    headline: text,
    highlight: text, // must be part of the headline
    summary: text,
    location: text,
    cta: { label: text, href: text },
    portrait: { src: text, alt: text },
    badges: list({ id: text, label: text, image: text })
  },
  services: { title: text, items: list(item) },
  // The page hides this section, and its nav link, while the list is empty.
  showcase: {
    title: text,
    intro: text,
    linkLabel: text,
    rowLabel: text,
    browse: text,
    previous: text,
    next: text,
    of: text, // as in "1–3 of 6"
    // For a makeover: the switch between the two screenshots, and the old site's link.
    view: text, // names the switch for screen readers, as in "Show: Hannah's"
    afterLabel: text,
    beforeLabel: text,
    beforeLinkLabel: text,
    items: optionalList({
      id: text,
      title: text,
      business: text, // for example "Restaurant"
      label: text, // for example "Sample project"
      description: text,
      image: text, // for example "/showcase/cafe.webp", stored in public/
      alt: text,
      href: text, // "/samples/cafe/", stored in public/, or "https://..."
      // A makeover: the old site, which the card can switch to.
      before: maybe({ image: text, alt: text, href: text }),
      result: maybe(text) // one measured difference, for example load time
    })
  },
  experience: {
    title: text,
    intro: text,
    items: list({ id: text, employer: text, role: text, description: text })
  },
  process: { title: text, steps: list(item) },
  about: {
    title: text,
    paragraph: text,
    skillsTitle: text,
    skills: list(text),
    educationTitle: text,
    education: list(text),
    earlier: text,
    photo: { src: optional, alt: text, initials: text }
  },
  contact: {
    title: text,
    intro: text,
    email: text,
    emailButton: text, // shown instead of the form when it has nowhere to send
    form: {
      name: text,
      email: text,
      message: text,
      submit: text,
      sending: text,
      success: text,
      error: text
    }
  },
  links: list({ id: text, label: text, href: text })
};

const isObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const walk = (value, shape, path, errors) => {
  if (shape.maybe) {
    walk(value, shape.maybe, path, errors);
    return;
  }

  if (shape === text || shape === optional) {
    if (typeof value !== 'string') {
      errors.push(`${path}: expected text`);
    } else if (shape === text && !value.trim()) {
      errors.push(`${path}: is empty`);
    } else if (/<\/?[a-z][^>]*>/i.test(value)) {
      errors.push(`${path}: contains HTML; use plain text`);
    }
    return;
  }

  if (shape.list) {
    if (!Array.isArray(value) || (!value.length && !shape.optional)) {
      const entry = shape.optional ? '' : ' with at least one entry';
      errors.push(`${path}: expected a list${entry}`);
      return;
    }
    value.forEach((entry, i) =>
      walk(entry, shape.list, `${path}[${i}]`, errors)
    );
    const ids = value.filter(isObject).map((entry) => entry.id);
    ids
      .filter((id, i) => id && ids.indexOf(id) !== i)
      .forEach((id) => errors.push(`${path}: duplicate id "${id}"`));
    return;
  }

  if (!isObject(value)) {
    errors.push(`${path || 'site.json'}: expected an object`);
    return;
  }
  const at = (key) => (path ? `${path}.${key}` : key);
  for (const key of Object.keys(value)) {
    if (!(key in shape)) errors.push(`${at(key)}: unknown field`);
  }
  for (const key of Object.keys(shape)) {
    if (key in value) walk(value[key], shape[key], at(key), errors);
    else if (!shape[key].maybe) errors.push(`${at(key)}: is missing`);
  }
};

// Mistakes in the file's structure. These should never be committed.
export const findErrors = (site) => {
  const errors = [];
  walk(site, SHAPE, '', errors);

  const { headline, highlight } = site?.hero ?? {};
  if (
    typeof headline === 'string' &&
    typeof highlight === 'string' &&
    !headline.includes(highlight)
  ) {
    errors.push('hero.highlight: must match words in hero.headline exactly');
  }
  return errors;
};

// Showcase screenshots and sample pages that do not exist. `exists` receives a
// path inside public/, such as "samples/cafe/index.html".
export const findBrokenShowcase = (site, exists) => {
  const items = site?.showcase?.items;
  if (!Array.isArray(items)) return [];

  const pairs = items.filter(isObject).flatMap((entry, i) => {
    const pair = [[`showcase.items[${i}]`, entry]];
    if (isObject(entry.before)) pair.push([`showcase.items[${i}].before`, entry.before]);
    return pair;
  });

  return pairs.flatMap(([at, { image, href }]) => {
    const problems = [];

    if (typeof image === 'string') {
      if (!image.startsWith('/')) {
        problems.push(`${at}.image: must start with "/"`);
      } else if (!exists(image.slice(1))) {
        problems.push(`${at}.image: public${image} does not exist`);
      }
    }

    if (typeof href === 'string') {
      if (href.startsWith('/') && !href.startsWith('//')) {
        const file = href.endsWith('/') ? `${href}index.html` : href;
        if (!exists(file.slice(1))) {
          problems.push(`${at}.href: public${file} does not exist`);
        }
      } else if (!href.startsWith('https://')) {
        problems.push(`${at}.href: must start with "/" or "https://"`);
      }
    }
    return problems;
  });
};

// Pictures outside the showcase that do not exist in public/.
export const findMissingImages = (site, exists) => {
  const images = [
    ['meta.image', site?.meta?.image],
    ['hero.portrait.src', site?.hero?.portrait?.src],
    ['about.photo.src', site?.about?.photo?.src],
    ...(Array.isArray(site?.hero?.badges) ? site.hero.badges : []).map(
      (badge, i) => [`hero.badges[${i}].image`, badge?.image]
    )
  ];

  return images.flatMap(([path, src]) => {
    if (typeof src !== 'string' || !src) return [];
    if (!src.startsWith('/')) return [`${path}: must start with "/"`];
    return exists(src.slice(1)) ? [] : [`${path}: public${src} does not exist`];
  });
};

// Copy that is still to be written. Fine while working, not when launching.
export const findTodos = (value, path = '') => {
  if (typeof value === 'string') {
    return value.includes('[[TODO') ? [`${path}: ${value}`] : [];
  }
  if (Array.isArray(value)) {
    return value.flatMap((entry, i) => findTodos(entry, `${path}[${i}]`));
  }
  if (isObject(value)) {
    return Object.entries(value).flatMap(([key, entry]) =>
      findTodos(entry, path ? `${path}.${key}` : key)
    );
  }
  return [];
};

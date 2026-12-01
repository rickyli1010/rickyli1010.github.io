import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const escape = (text) =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');

// Replaces the %NAMES% in index.html with text from site.json.
export const fillHtml = (html, { meta, contact }) => {
  const values = {
    TITLE: meta.title,
    DESCRIPTION: meta.description,
    URL: meta.url,
    IMAGE: new URL(meta.image, meta.url).href,
    IMAGE_ALT: meta.imageAlt,
    NOSCRIPT: meta.noscript,
    EMAIL: contact.email
  };
  return html.replace(/%([A-Z_]+)%/g, (name, key) => {
    if (!(key in values)) throw new Error(`index.html: unknown ${name}`);
    return escape(values[key]);
  });
};

// The file in public/ that a folder address such as "/samples/cafe/" opens.
export const findFolderPage = (publicDir, url) => {
  const [path] = url.split('?');
  if (path === '/' || !path.endsWith('/') || path.includes('..')) return null;
  const page = `${path}index.html`;
  return existsSync(join(publicDir, page)) ? page : null;
};

export const siteHtml = () => {
  const file = new URL('../src/content/site.json', import.meta.url);

  return {
    name: 'site-html',
    transformIndexHtml: {
      order: 'pre',
      handler: (html) => fillHtml(html, JSON.parse(readFileSync(file, 'utf8')))
    },
    // Without this, the dev server opens the portfolio instead of a sample site.
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        req.url = findFolderPage(server.config.publicDir, req.url) ?? req.url;
        next();
      });
    }
  };
};

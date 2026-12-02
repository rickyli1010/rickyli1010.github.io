# Portfolio

The site at https://rickyli1010.github.io, built with React and Vite. Needs the Node
version in `../.nvmrc`.

| Command | What it does |
| --- | --- |
| `npm start` | Development server at http://localhost:3000 |
| `npm test` | Tests |
| `npm run lint` | ESLint |
| `npm run check:content` | Checks the text, pictures and sample pages |
| `npm run build` | Builds into `build/` |
| `npm run deploy` | Checks the content, builds, and publishes to GitHub Pages |

## Text

All text is in `src/content/site.json`. To add or rename a field, also change `SHAPE`
in `src/content/checkContent.js`.

## Showcase

The section and its nav link are hidden while `showcase.items` is empty. To add a sample:

1. Put the page in `public/samples/<name>/index.html`. A sample with its own
   repository, such as Calloway Ridge, is published first and uses its full address as `href`.
2. Put a screenshot in `public/showcase/<name>.webp`, about 1600 x 1000.
3. Add an entry to `showcase.items`, best project first:

   ```json
   {
     "id": "cafe",
     "title": "Corner Cafe",
     "business": "Restaurant",
     "label": "Sample project",
     "description": "A menu that is easy to read on a phone.",
     "image": "/showcase/cafe.webp",
     "alt": "Home page of the Corner Cafe sample site",
     "href": "/samples/cafe/"
   }
   ```

4. Run `npm run check:content`.

## Contact form

The page shows an email button until `VITE_CONTACT_API_URL` is set in `.env`. See
`.env.example`, and `../contact_api` for the function that receives the messages.

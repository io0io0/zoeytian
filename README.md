# zoeytian.com

Zoey Tian's portfolio, rebuilt from the original WordPress/Elementor site as an
Obsidian vault published with Quartz on GitHub Pages.

## Where things are
- `content/` — the Obsidian vault. One note per page (`index.md` is the home page,
  `projects.md`, `services.md`, `contact.md`, and one note per project, named like its
  web address, e.g. `tfs-packaging.md` → zoeytian.com/tfs-packaging).
- `content/images/` — every image from the old site (lowercase file names).
- `quartz/static/wp/` — the original site's styles (`site.css`, `post-*.css`, `page-*.css`),
  fonts (Montserrat via Google Fonts, Sacramento locally) and `zt.js`, which runs the
  menu, animations, counters, footer Lottie, galleries, project filter and contact form.
- `quartz.config.yaml` — site settings; the shared header + footer HTML is in the
  `@quartz-community/footer` plugin's `message`.
- `_tools/convert.py` — the script that turned the downloaded WordPress pages into notes.

## Editing
Notes hold the original page layout as HTML, so edit text right inside the note.
To add a project, duplicate a project note, rename it, and swap the text and image paths.

## Publishing
Every push to `main` builds and deploys automatically (`.github/workflows/deploy.yml`).
Preview locally: `npx quartz build --serve`, then open http://localhost:8080

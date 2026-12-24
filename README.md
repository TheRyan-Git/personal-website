# personal-website
Ryan Ke's personal website: a scroll-driven walk through a room.

## Performance budget

The site has no build step, so it stays fast by staying small. Measured in the performance pass (gzipped, as GitHub Pages serves them):

| What | Now | Keep under |
| --- | --- | --- |
| `js/main.js` | ~7 KB (21 KB raw) | 15 KB gzipped, no frameworks |
| `css/style.css` | ~7 KB (26 KB raw) | 15 KB gzipped |
| Web fonts | 3 files, ~65 KB | 3 files |
| Each project photo | none yet | ~150 KB, about 800 px wide |

- Photos on the projects shelf load lazily (`loading="lazy"`); keep them small anyway (see `data/README.md`).
- Fonts are preloaded in `index.html` and declared in `css/style.css`; changing a font means changing both.
- The scroll engine only moves the room with `transform`. Avoid changing CSS custom properties on `<html>` or `<body>` while scrolling: that restyles the whole page every frame.

## Search and sharing

- Page title, description and the link-preview (Open Graph) tags are at the top of `index.html`. Fill in `[NAME]` and `[ONE-LINE DESCRIPTION]` everywhere they appear there.
- The address used in those tags and in `sitemap.xml` is the default GitHub Pages one, `https://theryan-git.github.io/personal-website/`. Change it in both places if the site moves to its own domain (and then a `robots.txt` in the root folder becomes useful too; on a `github.io/personal-website/` address search engines don't read one).
- The share image and the icons are explained in `images/README.md`.
- Once the site is live, adding it to Google Search Console and submitting `sitemap.xml` there gets it indexed sooner.

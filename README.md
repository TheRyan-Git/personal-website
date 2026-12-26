# personal-website
Ryan Ke's personal website: a scroll-driven walk through a room.

## Deploying with GitHub Pages

The site is plain files (HTML, CSS, JS) with no build step, so GitHub Pages serves the `main` branch exactly as it is.

### Turn it on (once)

1. On GitHub, open this repository and go to **Settings > Pages**.
2. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
3. Set **Branch** to `main` and the folder to `/ (root)`, then click **Save**.
4. Wait a minute or two. The **Actions** tab shows a run called "pages build and deployment"; when it has a green tick, the site is live at <https://theryan-git.github.io/personal-website/>, and the same address appears at the top of **Settings > Pages**.

### Updating the site

- Every change that lands on `main` (a merged pull request or a direct commit) redeploys the site automatically. Nothing else needs doing.
- Work that is still in a pull request does not appear on the live site until it is merged.
- Claude's pull requests are often stacked: each one builds on the one before it. Merge them oldest first, starting with the one that targets `main`. When you merge one and delete its branch, GitHub moves the next one onto `main`.
- GitHub Pages lets browsers cache files for up to 10 minutes, so a change can take that long to show. A hard refresh (Ctrl+Shift+R, or Cmd+Shift+R on a Mac) usually shows it sooner.

### Things that keep it working

- `.nojekyll` (an empty file in the root folder) tells GitHub Pages to serve the files as they are instead of running them through Jekyll. Keep it.
- The site lives in a subfolder of the address (`/personal-website/`), so every link to a file inside the site is relative, such as `css/style.css` or `images/uav.jpg`. Don't start one with `/`: on this address that points outside the site and gives a 404.
- File and folder names on GitHub Pages are case-sensitive: `images/UAV.jpg` and `images/uav.jpg` are different files.

### Previewing on your computer

From this folder, run `python3 -m http.server 8000` and open <http://localhost:8000>. Opening `index.html` straight from disk mostly works, but browsers won't let a page read `data/projects.json` from disk, so the projects shelf then shows only its link to GitHub.

### If something looks wrong

- **The address shows this README instead of the site:** `index.html` isn't on `main` yet. Merge the pull request that adds it (the site skeleton) and wait for the deploy.
- **404 right after turning Pages on:** the first deploy can take a few minutes. Check the **Actions** tab.
- **A photo or file is missing on the live site but works locally:** check the capital letters in its name and that the path doesn't start with `/`.

### Using your own domain (optional)

In **Settings > Pages > Custom domain**, enter the domain and follow GitHub's DNS instructions, then tick **Enforce HTTPS** once it's offered. GitHub adds a `CNAME` file to `main` for you. After that, change the site address in the places listed under "Search and sharing" below.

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

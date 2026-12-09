# Instructions for Claude in this repo

- This is Ryan Ke's personal website: a static site (HTML, CSS, vanilla JS) served by GitHub Pages from `main`. No build step, no npm dependencies; libraries load from cdnjs or jsDelivr only.
- Work from `ROADMAP.md`: take the first unchecked item, one item per run (two if both are small and related).
- Always work on a new branch named `claude/<short-item-name>` and open a pull request against `main`. Never push to `main` directly and never merge.
- In the PR, tick the item's checkbox in `ROADMAP.md`, describe what changed, and list anything Ryan must supply (photos, copy, links).
- Never invent facts about Ryan. Use clearly marked placeholders such as `[ABOUT TEXT]` where real content is needed.
- Check before opening the PR: every HTML file parses, no console errors when served (`python3 -m http.server` plus a headless check if available), and the reduced-motion / mobile fallback still works.
- If an earlier Claude PR is still open, branch from the newest open `claude/` branch and open the new PR against that branch (a stacked PR), so unmerged work is never redone. Say in the PR which PR it builds on. Items already ticked on an open branch count as done.

# Roadmap

The scheduled Claude task takes the first unchecked item, does it on a new branch, and opens a pull request. Ryan can reorder, add or delete items at any time; the task always follows this file as it stands on `main`.

Concept: scrolling walks the visitor through a room. Each part of the room is a section about Ryan, and one area is stacked with engineering projects.

## Foundation
- [x] Static site skeleton: `index.html`, `css/`, `js/`, no build step, works when opened from GitHub Pages. Add a `.nojekyll` file.
- [x] Scroll engine: a fixed "camera" view whose position through the room is driven by scroll progress (vanilla JS or GSAP ScrollTrigger from a CDN). Placeholder boxes for each stop.
- [x] Room layout with 5 stops: entrance (name + one-line intro), desk (about / story), wall of awards and roles (TJHSST UAV, Team Tiny House, football captain, Frando's), engineering shelf (projects), door out (contact).
- [ ] Reduced-motion and mobile fallback: with `prefers-reduced-motion` or a narrow screen, show the same sections as a normal vertical page.

## Content and sections
- [ ] Entrance section with placeholder name, tagline and a "scroll to enter" cue.
- [ ] About section at the desk (placeholder copy; list in the worklog what Ryan needs to write).
- [ ] Roles and activities wall: cards for UAV Mechanical Design Lead, Team Tiny House, Frando's Catering, football captain, Grounded and Global.
- [ ] Engineering projects shelf: a project card component plus a `data/projects.json` file the cards render from. Seed it with tj-planner (https://github.com/TheRyan-Git/tj-planner) and placeholders for UAV and Tiny House.
- [ ] Contact section: email and GitHub/LinkedIn link placeholders.

## Polish
- [ ] Visual style pass: one type pairing, one accent color, consistent spacing.
- [ ] Performance pass: lazy-load images, keep total JS small, Lighthouse score noted in the PR.
- [ ] SEO and sharing: title, description, Open Graph tags, favicon.
- [ ] Accessibility pass: headings in order, alt text, keyboard focus, color contrast.
- [ ] GitHub Pages deploy notes in README (Settings > Pages > Deploy from branch `main`, root).

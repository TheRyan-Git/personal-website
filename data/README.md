# data/projects.json

The engineering shelf renders one card per entry in `projects`, in order. Cards appear on the site as soon as the file changes; no build step.

| Field | Required | What it is |
| --- | --- | --- |
| `title` | yes | Project name, shown as the card heading. |
| `role` | no | Your role, e.g. "Mechanical Design Lead". |
| `years` | no | e.g. "2025" or "2024–2026". |
| `summary` | no | One short sentence, about 15 words, so three cards fit on one screen in the room. |
| `tags` | no | A few tools or skills, e.g. `["CAD", "3D printing"]`. Keep it to two or three. |
| `image` | no | `null`, or `{ "src": "images/uav.jpg", "alt": "What the photo shows" }`. Put photos in an `images/` folder and keep them small: about 800 px wide, saved as JPEG or WebP at around 100–150 KB each. Photos load lazily (only when the shelf is near). Every image needs `alt` text. |
| `links` | no | A list of `{ "label": "Code", "url": "https://..." }`. Only `https://`, `http://` and relative links are used; anything else is skipped. |

Leave out a field, or set it to `""`, `null` or `[]`, and that line is simply not shown.

Three projects fill one plank in the room. Four to six projects make a second row. Longer text or photos still work: on smaller windows where the shelf no longer fits on one screen, the site switches to the normal vertical page.

The file must be valid JSON (double quotes, no trailing commas, no comments). If it can't be read, the shelf shows a link to GitHub instead.

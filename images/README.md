# Images

## Share image: `og-image.png`

The picture that shows up when someone shares the site's link (in Messages, Slack, LinkedIn, X and so on). It must be **1200 × 630 px**, PNG or JPEG, ideally under 300 KB. Keep anything important in the middle 630 × 630, because some apps crop it to a square.

The current one is the room, drawn from `src/og-image.html` with the site's own shapes and colours. It has no text on purpose: link previews already show the page title and description from `index.html`.

To change it, either:
- edit `src/og-image.html` and take a 1200 × 630 screenshot of it (the steps are at the top of that file), or
- save any 1200 × 630 picture over `og-image.png` (a photo of you, say). If it is a JPEG, name it `og-image.jpg`, change the `og:image` URL in `index.html` to match and set `og:image:type` to `image/jpeg`. Update `og:image:alt` to describe the new picture.

Apps cache previews for a while. After changing it, LinkedIn's Post Inspector (linkedin.com/post-inspector) and the Facebook Sharing Debugger (developers.facebook.com/tools/debug) can refresh their copy.

## Site icons

`favicon.svg` (in the site's root folder) is the icon in browser tabs: an open door in the accent colour. Two PNG copies sit next to it, made from the same drawing:
- `favicon-32.png` (32 × 32) for browsers without SVG icons;
- `apple-touch-icon.png` (180 × 180, square corners, no transparency) for the iPhone and iPad home screen.

If you change `favicon.svg`, export both PNGs again at those sizes (any SVG editor, or realfavicongenerator.net, can do it).

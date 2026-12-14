# Xavier's Christmas tree

[Open the interactive Christmas tree](https://christmas.zhangxiaxu.com/)

Drag to rotate, pinch to zoom, and tap the star for fireworks. Explore four colour palettes, open a gift, make a wish, or save a snapshot. Wishes stay in the current browser.

## Music

The player shuffles three tracks with no consecutive repeats between rounds. Playback starts on page load where the browser permits audio. Only if the browser blocks initial playback, a hand-lettered Christmas card appears. Opening it requests playback in the same click and lights the tree. Subsequent pauses are respected. To preview the card on a browser that already allows sound, use [the optional card link](https://christmas.zhangxiaxu.com/?card=1). The player uses AAC files from `public/music/` and loads one track at a time. Edit the track list in `public/player.js` to change the selection.

## Development

Run `python3 -m http.server 8000 --directory public` from the repository root and open <http://localhost:8000>. The site is static and has no build dependencies.

## Deployment

Cloudflare Pages publishes the `public` directory from `main`. The production hostname is `christmas.zhangxiaxu.com`.

A Pages Function in `functions/music/` serves byte ranges for audio seeking. Only `/music/*` goes through the function. For local playback tests with range support, use `npx wrangler pages dev public` from the project root.

# Xavier's Christmas tree

[Open the interactive Christmas tree](https://christmas.zhangxiaxu.com/)

Drag to rotate, pinch to zoom, and tap the star for fireworks. Explore four colour palettes, open a gift, make a wish, or save a snapshot. Wishes stay in the current browser.

## Music

The player shuffles three tracks with no consecutive repeats between rounds. Playback starts on page load where the browser permits audio. If autoplay is blocked, the player stays paused until a playback control is used. Interacting with the tree does not start the music. The player uses AAC files from `public/music/` and loads one track at a time. Edit the track list in `public/player.js` to change the selection.

## Development

Run `python3 -m http.server 8000 --directory public` from the repository root and open <http://localhost:8000>. The site is static and has no build dependencies.

## Deployment

Cloudflare Pages publishes the `public` directory from `main`. The production hostname is `christmas.zhangxiaxu.com`.

A Pages Function in `functions/music/` serves byte ranges for audio seeking. Only `/music/*` goes through the function. For local playback tests with range support, use `npx wrangler pages dev public` from the project root.

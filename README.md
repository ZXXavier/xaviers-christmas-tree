# Xavier's Christmas tree

[Open the interactive Christmas tree](https://christmas.zhangxiaxu.com/)

Drag to rotate, pinch to zoom, and tap the star for fireworks. Explore four colour palettes, open a gift, make a wish, or save a snapshot. Wishes stay in the current browser.

## Development

Run `python3 -m http.server 8000 --directory public` from the repository root and open <http://localhost:8000>. The site is static and has no build dependencies.

## Deployment

Cloudflare Pages publishes the `public` directory from `main`. The production hostname is `christmas.zhangxiaxu.com`.

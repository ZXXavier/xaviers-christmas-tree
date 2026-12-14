# Xavier's Christmas tree

[Open the interactive Christmas tree](https://christmas.zhangxiaxu.com/)

Drag to rotate, pinch to zoom, and tap the star for fireworks. Explore four colour palettes, open a gift, make a wish, or save a snapshot.

## Wishes

- **Private** keeps one heart in the current browser. Older private wishes stay local.
- **Share** starts with an independent blank form. Posting publishes the text and optional nickname immediately. Reopen Share in the same browser to withdraw. Clearing site data removes the withdrawal key.
- **Read wishes** opens public letters. The branches cycle through groups of twelve when the tree is visible. Tap a sealed envelope to read it, or browse older letters from the dialog.

The Pages Function at `/api/wishes` uses a production D1 binding called `WISHES`. Its first request creates the tables and index in an empty database. Use a separate database for testing. Public changes are limited to the production origin. The static server below supports only the local features.

The service limits publication per network address to one submission every 30 seconds and five per ten-minute window. It checks size, basic contact and link patterns, and a hidden form field. Rate counters use a keyed digest and are pruned on later submissions. Public listings return only ID, nickname and message. Only a hash of the browser's withdrawal key is stored in D1. To moderate a post, the owner can use Cloudflare D1 Studio to locate its ID in the wishes table and remove that row.

## Site management

Open `/admin` on the production hostname with the owner account. There is no public sign-up. The browser stretches the password with PBKDF2-SHA256 and a random salt before sending a password-equivalent value over HTTPS. D1 stores a separate HMAC verifier. Never log request bodies or commit credentials. Failed attempts are throttled. Sessions expire in one hour. Signing out revokes the current session. Changing the password requires the current password and ends all sessions. The original file-based login is disabled.

The private dashboard lists recent visits separately from public wishes. An owner can search and delete public wishes after confirmation. Each new public wish has a separate moderation record for its posting IP and estimated city. Only the authenticated owner receives those fields. Withdrawal or deletion cascades to that record. Older posts without such a record stay unattributed. This does not use the visit log or depend on its settings. A visible page load sends one first-party visit request unless local preferences, Do Not Track or Global Privacy Control disable it. No full URLs or device identifiers are stored. The visit endpoint ignores common bots and accepts at most 30 visits per IP per minute.

IP and approximate location are provided by Cloudflare. The last seven days of visit details are available. Older rows are removed on the next logged visit or dashboard query. The anonymous total survives visit log expiry. Device-local midnight defines the dashboard's daily totals.

## Scene and language

The card and tree open in English. Select 中文 to switch to Simplified Chinese or EN to switch back. The page remembers the choice in this browser. Interface text lives in `public/locale.js`.

The spruce is drawn in real time with WebGL or a Canvas fallback. Its branches, lights, glass baubles and hanging ornaments share one texture atlas. Wide and portrait snow scenes are selected by aspect ratio. The parcels and branches draw in depth order. Tap the visible wrapping to open a gift. Photos include all three canvas layers.

## Music

Hover over the music note or tap it on a touch screen to show the controls. Keyboard users can press Enter to open the panel and Escape to close it. Hiding the controls leaves playback running.

The player shuffles three tracks with no consecutive repeats between rounds. Playback starts on page load where the browser permits audio. Only if the browser blocks initial playback, a hand-lettered Christmas card appears. Opening it requests playback in the same click and lights the tree. Subsequent pauses are respected. To preview the card on a browser that already allows sound, use [the optional card link](https://christmas.zhangxiaxu.com/?card=1). The player uses AAC files from `public/music/` and loads one track at a time. Edit the track list in `public/player.js` to change the selection.

## Development

Run `python3 -m http.server 8000 --directory public` from the repository root and open <http://localhost:8000>. The site is static and has no build dependencies.

## Deployment

Cloudflare Pages publishes the `public` directory from `main`. The production hostname is `christmas.zhangxiaxu.com`.

A Pages Function in `functions/music/` serves byte ranges for audio seeking. The routes file sends only music and public wish requests to functions. For local playback tests with range support, use `npx wrangler pages dev public` from the project root.

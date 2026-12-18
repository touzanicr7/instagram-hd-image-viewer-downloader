# Instagram Full Size HD Image Viewer & Downloader

A lightweight Tampermonkey / userscript for **opening, viewing, and downloading Instagram images in full-size HD (original maximum resolution)** with a single click.

Instead of saving compressed thumbnails from Instagram's web UI, clicking any photo opens the highest-resolution original image URL directly in a new tab so you can inspect it at full size or save it (`Ctrl+S` / right-click → **Save image as...**).

## One-Click Install

[![Install with Tampermonkey](https://img.shields.io/badge/Install%20Script-Tampermonkey-00485B?style=for-the-badge&logo=tampermonkey&logoColor=white)](https://raw.githubusercontent.com/touzanicr7/instagram-hd-image-viewer-downloader/main/instagram-hd-image-viewer-downloader.user.js)

Direct raw link:
https://raw.githubusercontent.com/touzanicr7/instagram-hd-image-viewer-downloader/main/instagram-hd-image-viewer-downloader.user.js

## Features

- **One-click full-resolution viewing & downloading**: Click any Instagram photo in your feed, post page, or modal dialog to open the highest-resolution image in a new tab for viewing or saving at original quality.
- **Zoom-in cursor indicator**: Automatically applies a `zoom-in` cursor to Instagram image containers (including Instagram's transparent overlay layer) using a `MutationObserver` as you scroll.
- **Instagram Media API lookup**: Extracts the post shortcode from `/p/`, `/reel/`, or `/tv/` links (or the current URL), converts it to a numeric media ID via `BigInt` base-64 decoding, and queries `https://www.instagram.com/api/v1/media/{mediaId}/info/` to select the largest candidate in `image_versions2.candidates`.
- **Smart carousel slide detection**: Matches the exact image you clicked inside multi-photo carousel posts by comparing `ig_cache_key`, with a fallback to the active carousel pagination dot.
- **HQ cookie hints**: Sets `wd=1920x1080` and `dpr=2` cookies on `.instagram.com` to encourage Instagram to serve higher-resolution image candidates.
- **Full-resolution API caching**: Caches API responses in memory when every slide candidate meets or exceeds its original dimensions (`original_width` × `original_height`), avoiding redundant requests.
- **Automatic `srcset` fallback**: If the API request fails or no media ID can be extracted, falls back to the widest image URL found in the `<img>` element's `srcset` (or `currentSrc`/`src`).
- **Non-intrusive click handling**: Skips videos and ignores clicks on links and buttons (next/previous carousel arrows, tags, and audio controls) so normal navigation keeps working.
- **Popup-blocker friendly**: Opens a blank tab synchronously during the click event and updates its URL once the full-size image resolves.
- **Resolution toast notification**: Shows a subtle on-screen notification with the opened dimensions vs. original dimensions (or the `srcset` fallback width).

## Quick Installation

1. Install a userscript manager extension for your browser:
   - [Tampermonkey](https://www.tampermonkey.net/) (Chrome, Edge, Firefox, Safari, Opera)
   - [Violentmonkey](https://violentmonkey.github.io/) (Chrome, Edge, Firefox)
2. Click the **[Install Script](https://raw.githubusercontent.com/touzanicr7/instagram-hd-image-viewer-downloader/main/instagram-hd-image-viewer-downloader.user.js)** button above (or open the raw `.user.js` URL).
3. Confirm installation when your userscript manager prompts you.
4. Visit `https://www.instagram.com/`, hover over any photo (you will see a magnifying glass `zoom-in` cursor), and click it to open the full-resolution HD image in a new tab.
5. To download the image, press `Ctrl+S` (or `Cmd+S` on macOS) or right-click → **Save image as...**.

## Automatic Updates

This script includes `@updateURL` and `@downloadURL` headers pointing directly to the `main` branch on GitHub. Tampermonkey and compatible managers will automatically check for and install new versions from this repository.

## How It Works

1. Observes Instagram's DOM for image containers (`div._aagu`) that contain an `<img>` and no `<video>`, marking them with a `zoom-in` cursor.
2. On click (outside buttons/links), opens a new tab immediately and extracts the post shortcode.
3. Decodes the shortcode to a media ID and fetches metadata from Instagram's internal API using your active browser session.
4. Picks the highest-resolution candidate (by `width × height`) for the active carousel slide and loads it in the new tab.
5. If the API lookup is unavailable, selects the widest URL from the image's `srcset`.

## Privacy & Permissions

- Runs only on `https://www.instagram.com/*`.
- Uses only `GM_addStyle` for the zoom cursor and toast notification styles.
- Uses your existing Instagram browser session directly (`credentials: 'include'`) — **no data is sent to any third-party server**.
- Note: The in-page toast messages and inline source comments are currently in Spanish, while public documentation and userscript headers are in English.

## Version

- **1.0.0** — Initial public release.

## License

Licensed under the [MIT License](LICENSE) © 2026 [touzanicr7](https://github.com/touzanicr7).

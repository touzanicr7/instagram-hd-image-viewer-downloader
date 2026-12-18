# Instagram HD-HQ Image Downloader-Viewer

A lightweight Tampermonkey / userscript (also known as **Instagram Full Size HD Image Viewer & Downloader**) for **opening, viewing, and downloading Instagram images in full-size HD / HQ (original maximum resolution)** with a single click.

Instead of saving compressed thumbnails from Instagram's web UI, clicking any photo opens the highest-resolution original image URL directly in a new tab so you can inspect it at full size or save it (`Ctrl+S` / right-click → **Save image as...**).

## One-Click Install

[![Install on Greasy Fork](https://img.shields.io/badge/Install%20from-Greasy%20Fork%20(Recommended)-670000?style=for-the-badge&logo=greasyfork&logoColor=white)](https://greasyfork.org/en/scripts/611672-instagram-hd-hq-image-downloader-viewer)
[![Install via GitHub Raw](https://img.shields.io/badge/Install%20via-GitHub%20Raw-00485B?style=for-the-badge&logo=tampermonkey&logoColor=white)](https://raw.githubusercontent.com/touzanicr7/instagram-hd-image-viewer-downloader/main/instagram-hd-image-viewer-downloader.user.js)

- **Recommended for new users (Greasy Fork):** https://greasyfork.org/en/scripts/611672-instagram-hd-hq-image-downloader-viewer
- **Direct GitHub raw alternative:** https://raw.githubusercontent.com/touzanicr7/instagram-hd-image-viewer-downloader/main/instagram-hd-image-viewer-downloader.user.js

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
- **Resolution toast notification**: Shows a subtle on-screen notification in English with the opened dimensions vs. original dimensions (or the `srcset` fallback width).

## Quick Installation

Follow these steps to get started in under 2 minutes:

1. **Install a userscript manager extension** for your browser:
   - [Tampermonkey](https://www.tampermonkey.net/) (Chrome, Brave, Edge, Firefox, Safari, Opera)
   - [Violentmonkey](https://violentmonkey.github.io/) (Chrome, Brave, Edge, Firefox)

2. **Required setup for Chrome, Brave, and Edge (Manifest V3):**
   Chromium browsers block userscripts until you explicitly allow them. Open your extensions page:
   - Chrome: `chrome://extensions`
   - Brave: `brave://extensions`
   - Edge: `edge://extensions`

   Then:
   - Enable **Developer Mode** (toggle in the top-right corner or left sidebar in Edge), **and/or**
   - Click **Details** on the **Tampermonkey** extension and turn on **Allow User Scripts**.

   *(Without this step, Tampermonkey will install the script but it will not run on Instagram.)*

3. **Install the script:**
   - Click **[Install from Greasy Fork](https://greasyfork.org/en/scripts/611672-instagram-hd-hq-image-downloader-viewer)** *(recommended for beginners)*, or use the **[GitHub Raw](https://raw.githubusercontent.com/touzanicr7/instagram-hd-image-viewer-downloader/main/instagram-hd-image-viewer-downloader.user.js)** link.
   - Click **Install** when the Tampermonkey confirmation tab opens.

4. **Confirm it is enabled & reload Instagram:**
   - Open the Tampermonkey icon in your browser toolbar → **Dashboard**, and make sure the script toggle is **green / ON**.
   - Go to `https://www.instagram.com/` and perform a hard reload: press `Ctrl+F5` (`Cmd+Shift+R` on macOS).

5. **Use it in 2 steps:**
   - **Step 1:** Hover over any photo on Instagram (your cursor will turn into a `zoom-in` magnifying glass) and **click** to open the full-resolution HD image in a new tab.
   - **Step 2:** Press `Ctrl+S` (`Cmd+S` on macOS) or right-click → **Save image as...** to download the original file.

## Troubleshooting

- **Nothing happens when clicking / no magnifying glass cursor:**
  Make sure **Allow User Scripts** and/or **Developer Mode** is enabled for Tampermonkey in your browser's extension settings (see Step 2 above), confirm the script is toggled **ON** in the Tampermonkey Dashboard, and hard-reload Instagram (`Ctrl+F5` / `Cmd+Shift+R`).
- **The new tab does not open:**
  Your browser's pop-up blocker may be intercepting it. Allow **pop-ups and redirects** for `https://www.instagram.com` in your browser's site settings, then click the photo again.
- **Works on photos, but not on videos or Reels:**
  This is intentional — the script skips containers with `<video>` elements so normal video playback and controls are never broken.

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
- All userscript headers, code identifiers, comments, console logs, toast notifications, and documentation are in English.

## Version History

- **1.0.1** — Updated script name to match Greasy Fork (`Instagram HD-HQ Image Downloader-Viewer`), synced English code/comments/toast messages from the updated source script, added Greasy Fork install option, expanded beginner installation guide (including Manifest V3 setup), and added Troubleshooting section.
- **1.0.0** — Initial public release.

## License

Licensed under the [MIT License](LICENSE) © 2026 [touzanicr7](https://github.com/touzanicr7).

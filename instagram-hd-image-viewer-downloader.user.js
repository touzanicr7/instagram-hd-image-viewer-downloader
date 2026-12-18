// ==UserScript==
// @name         Instagram HD-HQ Image Downloader-Viewer
// @namespace    https://github.com/touzanicr7
// @version      1.0.1
// @description  Shows a zoom-in cursor and opens Instagram images in full resolution (HD / HQ / original quality) with a single click for easy viewing and downloading. Works on feeds, posts, dialogs, and carousels via Instagram API with automatic srcset fallback.
// @author       touzanicr7
// @license      MIT
// @match        https://www.instagram.com/*
// @homepageURL  https://github.com/touzanicr7/instagram-hd-image-viewer-downloader
// @supportURL   https://github.com/touzanicr7/instagram-hd-image-viewer-downloader/issues
// @updateURL    https://raw.githubusercontent.com/touzanicr7/instagram-hd-image-viewer-downloader/main/instagram-hd-image-viewer-downloader.user.js
// @downloadURL  https://raw.githubusercontent.com/touzanicr7/instagram-hd-image-viewer-downloader/main/instagram-hd-image-viewer-downloader.user.js
// @grant        GM_addStyle
// ==/UserScript==

(function() {
    'use strict';

    const IG_APP_ID = '936619743392459';
    const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
    const mediaCache = new Map();

    GM_addStyle(`
        .ig-zoomable,
        .ig-zoomable * {
            cursor: zoom-in !important;
        }
        #ig-hq-toast {
            position: fixed;
            bottom: 20px;
            right: 20px;
            z-index: 999999;
            background: rgba(20, 20, 20, 0.92);
            color: #fff;
            padding: 10px 14px;
            border-radius: 8px;
            font-family: system-ui, -apple-system, sans-serif;
            font-size: 13px;
            box-shadow: 0 4px 14px rgba(0,0,0,0.35);
            pointer-events: none;
            opacity: 0;
            transition: opacity 0.2s ease;
        }
        #ig-hq-toast.show {
            opacity: 1;
        }
    `);

    function showToast(message, duration = 2200) {
        let el = document.getElementById('ig-hq-toast');
        if (!el) {
            el = document.createElement('div');
            el.id = 'ig-hq-toast';
            document.body.appendChild(el);
        }
        el.textContent = message;
        el.classList.add('show');
        clearTimeout(el._timer);
        el._timer = setTimeout(() => el.classList.remove('show'), duration);
    }

    function forceHQCookies() {
        document.cookie = 'wd=1920x1080; path=/; domain=.instagram.com';
        document.cookie = 'dpr=2; path=/; domain=.instagram.com';
    }

    function shortcodeToMediaId(shortcode) {
        let id = 0n;
        for (const ch of shortcode) {
            const idx = ALPHABET.indexOf(ch);
            if (idx === -1) return null;
            id = id * 64n + BigInt(idx);
        }
        return id.toString();
    }

    function extractShortcode(element) {
        const article = element.closest('article') || element.closest('div[role="dialog"]') || document;
        const link = article.querySelector('a[href*="/p/"], a[href*="/reel/"], a[href*="/tv/"]');
        if (link) {
            const m = link.getAttribute('href').match(/\/(?:p|reel|tv)\/([A-Za-z0-9_-]+)/);
            if (m) return m[1];
        }
        const mUrl = location.pathname.match(/\/(?:p|reel|tv)\/([A-Za-z0-9_-]+)/);
        return mUrl ? mUrl[1] : null;
    }

    function extractCacheKey(url) {
        if (!url) return null;
        const m = url.match(/ig_cache_key=([^&]+)/);
        return m ? decodeURIComponent(m[1]).split('.')[0] : null;
    }

    function getBestFromSrcset(img) {
        if (img.srcset) {
            let bestUrl = img.currentSrc || img.src;
            let maxWidth = 0;
            for (const entry of img.srcset.split(',')) {
                const parts = entry.trim().split(/\s+/);
                if (parts.length >= 2) {
                    const url = parts[0];
                    const match = parts[1].match(/^(\d+)w$/);
                    const width = match ? parseInt(match[1], 10) : 0;
                    if (width > maxWidth) {
                        maxWidth = width;
                        bestUrl = url;
                    }
                }
            }
            if (bestUrl) return { url: bestUrl, w: maxWidth, h: 0 };
        }
        return { url: img.currentSrc || img.src, w: img.naturalWidth || 0, h: img.naturalHeight || 0 };
    }

    function getBestSlideCandidate(slide) {
        const candidates = slide?.image_versions2?.candidates || [];
        if (!candidates.length) return null;
        const best = candidates.reduce((a, b) =>
            (a.width * a.height) >= (b.width * b.height) ? a : b
        );
        return {
            url: best.url,
            w: best.width,
            h: best.height,
            ow: slide.original_width || 0,
            oh: slide.original_height || 0
        };
    }

    async function fetchMediaInfo(mediaId) {
        if (mediaCache.has(mediaId)) return mediaCache.get(mediaId);

        forceHQCookies();

        const resp = await fetch(`https://www.instagram.com/api/v1/media/${mediaId}/info/`, {
            headers: { 'x-ig-app-id': IG_APP_ID },
            credentials: 'include'
        });

        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const data = await resp.json();
        const item = data.items?.[0];
        if (!item) throw new Error('Response contains no items');

        const slides = item.carousel_media || [item];
        const isComplete = slides.every(s => {
            const m = getBestSlideCandidate(s);
            if (!m) return false;
            return m.w >= (s.original_width || 0) && m.h >= (s.original_height || 0);
        });

        if (isComplete) {
            mediaCache.set(mediaId, item);
        }
        return item;
    }

    function findCurrentSlide(item, img) {
        const slides = item.carousel_media || [item];
        if (slides.length === 1) return slides[0];

        const imgKey = extractCacheKey(img.currentSrc || img.src);
        if (imgKey) {
            for (const s of slides) {
                const candidates = s?.image_versions2?.candidates || [];
                if (candidates.some(c => extractCacheKey(c.url) === imgKey)) {
                    return s;
                }
            }
        }

        const container = img.closest('article') || img.closest('div[role="dialog"]') || document;
        const dots = container.querySelectorAll('div._acnb');
        if (dots.length === slides.length) {
            for (let i = 0; i < dots.length; i++) {
                if (dots[i].classList.contains('_acnf')) return slides[i];
            }
        }
        return slides[0];
    }

    // Direct click on the image container (without interfering with arrows or buttons)
    document.addEventListener('click', async (e) => {
        // Ignore clicks on navigation buttons (next/previous/tags/audio)
        if (e.target.closest('button, a')) return;

        const container = e.target.closest('div._aagu, article div[role="button"], div[role="dialog"] div[role="button"]');
        if (!container) return;

        const img = container.querySelector('img');
        if (!img || container.querySelector('video')) return;

        e.preventDefault();
        e.stopPropagation();

        const win = window.open('about:blank', '_blank');

        const shortcode = extractShortcode(container);
        const mediaId = shortcode ? shortcodeToMediaId(shortcode) : null;

        if (mediaId) {
            try {
                showToast('Fetching maximum resolution...');
                const item = await fetchMediaInfo(mediaId);
                const slide = findCurrentSlide(item, img);
                const best = getBestSlideCandidate(slide);

                if (best?.url) {
                    if (win) win.location.href = best.url;
                    else window.open(best.url, '_blank', 'noopener,noreferrer');

                    showToast(`Opened: ${best.w}x${best.h} (original: ${best.ow}x${best.oh})`, 2800);
                    return;
                }
            } catch (err) {
                console.warn('IG Fullsize v3.1: Falling back to srcset:', err);
            }
        }

        const fallback = getBestFromSrcset(img);
        if (fallback?.url) {
            if (win) win.location.href = fallback.url;
            else window.open(fallback.url, '_blank', 'noopener,noreferrer');

            showToast(`Srcset fallback: ${fallback.w ? fallback.w + 'w' : 'current'}`, 2500);
        } else if (win) {
            win.close();
        }
    }, true);

    // Apply the zoom-in cursor to the parent container (including Instagram's transparent overlay)
    function markContainers() {
        document.querySelectorAll('div._aagu').forEach(box => {
            if (!box.dataset.igZoomMarked && box.querySelector('img') && !box.querySelector('video')) {
                box.dataset.igZoomMarked = 'true';
                box.classList.add('ig-zoomable');
                box.style.cursor = 'zoom-in';
            }
        });
    }

    const observer = new MutationObserver(markContainers);
    observer.observe(document.body, { childList: true, subtree: true });
    markContainers();
    forceHQCookies();

    console.log('IG Fullsize v3.1 active (Direct click with zoom-in cursor)');
})();

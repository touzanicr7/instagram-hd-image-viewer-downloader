// ==UserScript==
// @name         Instagram Full Size HD Image Viewer & Downloader
// @namespace    https://github.com/touzanicr7
// @version      1.0.0
// @description  Open, view, and download Instagram images in full resolution (HD / original quality) with a single click. Works on feeds, posts, dialogs, and carousels via Instagram API with automatic srcset fallback.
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

    function mostrarToast(texto, duracion = 2200) {
        let el = document.getElementById('ig-hq-toast');
        if (!el) {
            el = document.createElement('div');
            el.id = 'ig-hq-toast';
            document.body.appendChild(el);
        }
        el.textContent = texto;
        el.classList.add('show');
        clearTimeout(el._timer);
        el._timer = setTimeout(() => el.classList.remove('show'), duracion);
    }

    function forzarCookiesHQ() {
        document.cookie = 'wd=1920x1080; path=/; domain=.instagram.com';
        document.cookie = 'dpr=2; path=/; domain=.instagram.com';
    }

    function shortcodeAMediaId(shortcode) {
        let id = 0n;
        for (const ch of shortcode) {
            const idx = ALPHABET.indexOf(ch);
            if (idx === -1) return null;
            id = id * 64n + BigInt(idx);
        }
        return id.toString();
    }

    function extraerShortcode(elemento) {
        const article = elemento.closest('article') || elemento.closest('div[role="dialog"]') || document;
        const link = article.querySelector('a[href*="/p/"], a[href*="/reel/"], a[href*="/tv/"]');
        if (link) {
            const m = link.getAttribute('href').match(/\/(?:p|reel|tv)\/([A-Za-z0-9_-]+)/);
            if (m) return m[1];
        }
        const mUrl = location.pathname.match(/\/(?:p|reel|tv)\/([A-Za-z0-9_-]+)/);
        return mUrl ? mUrl[1] : null;
    }

    function extraerCacheKey(url) {
        if (!url) return null;
        const m = url.match(/ig_cache_key=([^&]+)/);
        return m ? decodeURIComponent(m[1]).split('.')[0] : null;
    }

    function obtenerMejorDeSrcset(img) {
        if (img.srcset) {
            let mejorUrl = img.currentSrc || img.src;
            let maxAncho = 0;
            for (const entrada of img.srcset.split(',')) {
                const partes = entrada.trim().split(/\s+/);
                if (partes.length >= 2) {
                    const url = partes[0];
                    const match = partes[1].match(/^(\d+)w$/);
                    const ancho = match ? parseInt(match[1], 10) : 0;
                    if (ancho > maxAncho) {
                        maxAncho = ancho;
                        mejorUrl = url;
                    }
                }
            }
            if (mejorUrl) return { url: mejorUrl, w: maxAncho, h: 0 };
        }
        return { url: img.currentSrc || img.src, w: img.naturalWidth || 0, h: img.naturalHeight || 0 };
    }

    function obtenerMejorCandidatoDeSlide(slide) {
        const cands = slide?.image_versions2?.candidates || [];
        if (!cands.length) return null;
        const mejor = cands.reduce((a, b) =>
            (a.width * a.height) >= (b.width * b.height) ? a : b
        );
        return {
            url: mejor.url,
            w: mejor.width,
            h: mejor.height,
            ow: slide.original_width || 0,
            oh: slide.original_height || 0
        };
    }

    async function consultarMediaInfo(mediaId) {
        if (mediaCache.has(mediaId)) return mediaCache.get(mediaId);

        forzarCookiesHQ();

        const resp = await fetch(`https://www.instagram.com/api/v1/media/${mediaId}/info/`, {
            headers: { 'x-ig-app-id': IG_APP_ID },
            credentials: 'include'
        });

        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const data = await resp.json();
        const item = data.items?.[0];
        if (!item) throw new Error('Respuesta sin items');

        const slides = item.carousel_media || [item];
        const completo = slides.every(s => {
            const m = obtenerMejorCandidatoDeSlide(s);
            if (!m) return false;
            return m.w >= (s.original_width || 0) && m.h >= (s.original_height || 0);
        });
        if (completo) {
            mediaCache.set(mediaId, item);
        }
        return item;
    }

    function encontrarSlideActual(item, img) {
        const slides = item.carousel_media || [item];
        if (slides.length === 1) return slides[0];

        const imgKey = extraerCacheKey(img.currentSrc || img.src);
        if (imgKey) {
            for (const s of slides) {
                const cands = s?.image_versions2?.candidates || [];
                if (cands.some(c => extraerCacheKey(c.url) === imgKey)) {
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

    // Clic directo sobre el contenedor de la imagen (sin interferir con flechas ni botones)
    document.addEventListener('click', async (e) => {
        // Ignorar clics en botones de navegación (siguiente/anterior/etiquetas/sonido)
        if (e.target.closest('button, a')) return;

        const container = e.target.closest('div._aagu, article div[role="button"], div[role="dialog"] div[role="button"]');
        if (!container) return;

        const img = container.querySelector('img');
        if (!img || container.querySelector('video')) return;

        e.preventDefault();
        e.stopPropagation();

        const win = window.open('about:blank', '_blank');

        const shortcode = extraerShortcode(container);
        const mediaId = shortcode ? shortcodeAMediaId(shortcode) : null;

        if (mediaId) {
            try {
                mostrarToast('Buscando máxima resolución...');
                const item = await consultarMediaInfo(mediaId);
                const slide = encontrarSlideActual(item, img);
                const mejor = obtenerMejorCandidatoDeSlide(slide);

                if (mejor?.url) {
                    if (win) win.location.href = mejor.url;
                    else window.open(mejor.url, '_blank', 'noopener,noreferrer');

                    mostrarToast(`Abierto: ${mejor.w}x${mejor.h} (orig: ${mejor.ow}x${mejor.oh})`, 2800);
                    return;
                }
            } catch (err) {
                console.warn('IG Fullsize v3.1 fallback a srcset:', err);
            }
        }

        const fb = obtenerMejorDeSrcset(img);
        if (fb?.url) {
            if (win) win.location.href = fb.url;
            else window.open(fb.url, '_blank', 'noopener,noreferrer');
            mostrarToast(`Fallback srcset: ${fb.w ? fb.w + 'w' : 'actual'}`, 2500);
        } else if (win) {
            win.close();
        }
    }, true);

    // Aplicar cursor zoom-in al contenedor superior (incluyendo la capa transparente de Instagram)
    function marcarContenedores() {
        document.querySelectorAll('div._aagu').forEach(box => {
            if (!box.dataset.igZoomMarked && box.querySelector('img') && !box.querySelector('video')) {
                box.dataset.igZoomMarked = 'true';
                box.classList.add('ig-zoomable');
                box.style.cursor = 'zoom-in';
            }
        });
    }

    const observer = new MutationObserver(marcarContenedores);
    observer.observe(document.body, { childList: true, subtree: true });
    marcarContenedores();
    forzarCookiesHQ();

    console.log('IG Fullsize v3.1 activo (Clic directo con cursor zoom-in)');
})();

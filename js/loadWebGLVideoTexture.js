/**
 * loadWebGLVideoTexture.js — Loads a local video into a THREE.VideoTexture
 * and falls back cleanly to Cloudflare R2 /live/<filename> via /api/media/catalog.
 */
(function (global) {
  let catalogPromise = null;

  async function fetchR2Catalog() {
    if (!catalogPromise) {
      catalogPromise = fetch('/api/media/catalog')
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null);
    }
    return catalogPromise;
  }

  async function resolveR2ClipUrl(filename) {
    if (!filename) return null;
    const cat = await fetchR2Catalog();
    if (!cat || !cat.ok) return null;
    const hit = Array.isArray(cat.clips) ? cat.clips.find((c) => c.name === filename) : null;
    return hit ? hit.url : `${cat.r2_public_url}/live/${encodeURIComponent(filename)}`;
  }

  function loadWebGLVideoTexture(THREE, localUrl, fallbackFilename, options) {
    const opts = options || {};
    const video = document.createElement('video');
    video.crossOrigin = 'anonymous';
    video.loop = opts.loop !== false;
    video.muted = opts.muted !== false;
    video.playsInline = true;
    video.preload = opts.preload || 'metadata';

    let fallbackTried = false;
    video.addEventListener('error', async () => {
      if (fallbackTried) return;
      fallbackTried = true;
      const name = fallbackFilename || (localUrl ? localUrl.split('/').pop() : '');
      const r2Url = await resolveR2ClipUrl(name);
      if (r2Url && video.src !== r2Url) {
        video.src = r2Url;
        video.load();
      }
    });

    video.src = localUrl || '';
    const texture = THREE ? new THREE.VideoTexture(video) : null;
    if (texture && THREE.SRGBColorSpace) {
      texture.colorSpace = THREE.SRGBColorSpace;
    }
    return { video, texture };
  }

  global.fetchR2MediaCatalog = fetchR2Catalog;
  global.resolveR2ClipUrl = resolveR2ClipUrl;
  global.loadWebGLVideoTexture = loadWebGLVideoTexture;
})(typeof window !== 'undefined' ? window : globalThis);

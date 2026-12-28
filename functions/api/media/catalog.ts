export interface PagesContext {
  request: Request;
  env: Record<string, unknown>;
}

const KNOWN_LIVE_CLIPS = [
  { name: 'DragonAvatar_Render.mp4', size: 2907766, mime: 'video/mp4' },
  { name: 'dragon9-act1-highlight.webm', size: 7389184, mime: 'video/webm' },
  { name: 'fmtv-creative-suite-trailer.webm', size: 1172432, mime: 'video/webm' },
  { name: 'he-01-deep-ocean.webm', size: 8638062, mime: 'video/webm' },
  { name: 'he-06-ice.webm', size: 7755412, mime: 'video/webm' },
  { name: 'he-08-aurora.webm', size: 6205809, mime: 'video/webm' },
  { name: 'he-10-storm.webm', size: 8015340, mime: 'video/webm' },
  { name: 'superpuff-act3-jikan-gire.webm', size: 2028795, mime: 'video/webm' },
  { name: 'synchronise-time-master.webm', size: 824658, mime: 'video/webm' },
];

export async function onRequestGet({ env }: PagesContext): Promise<Response> {
  const rawBase = typeof env?.CLOUDFLARE_R2_PUBLIC_URL === 'string' ? env.CLOUDFLARE_R2_PUBLIC_URL.trim() : '';
  const r2Base = rawBase.replace(/\/+$/, '');
  if (!r2Base) {
    return new Response(JSON.stringify({ ok: false, error: 'r2_public_url_not_configured' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'private, no-store' },
    });
  }

  const manifestUrl = `${r2Base}/live/manifest.json`;
  let rawClips = KNOWN_LIVE_CLIPS;
  try {
    const res = await fetch(manifestUrl);
    if (res.ok) {
      const parsed = await res.json();
      if (Array.isArray(parsed) && parsed.length > 0) {
        rawClips = parsed;
      }
    }
  } catch {
    // Fall back to KNOWN_LIVE_CLIPS if manifest fetch fails transiently
  }

  const clips = rawClips.map((c) => ({
    ...c,
    url: `${r2Base}/live/${encodeURIComponent(c.name)}`,
  }));

  return new Response(
    JSON.stringify({
      ok: true,
      r2_public_url: r2Base,
      manifest_url: manifestUrl,
      still_form_05_url: `${r2Base}/audio/still_forms/05_still_form_.mp3`,
      clips,
    }),
    {
      status: 200,
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=300' },
    },
  );
}

export async function onRequestHead(context: PagesContext): Promise<Response> {
  const res = await onRequestGet(context);
  return new Response(null, { status: res.status, headers: res.headers });
}

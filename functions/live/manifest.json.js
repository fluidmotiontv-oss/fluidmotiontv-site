const DEFAULT_R2_PUBLIC_URL = 'https://pub-ff6ae78f2bb84596b84aa1f2217d7e43.r2.dev';

function buildManifestUrl(env) {
  const rawBase =
    typeof env?.CLOUDFLARE_R2_PUBLIC_URL === 'string' && env.CLOUDFLARE_R2_PUBLIC_URL.trim()
      ? env.CLOUDFLARE_R2_PUBLIC_URL.trim()
      : DEFAULT_R2_PUBLIC_URL;
  return `${rawBase.replace(/\/+$/, '')}/live/manifest.json`;
}

export async function onRequestGet({ env }) {
  const manifestUrl = buildManifestUrl(env);
  try {
    const upstream = await fetch(manifestUrl);
    if (!upstream.ok) {
      return new Response(JSON.stringify({ ok: false, error: 'manifest_upstream_error', status: upstream.status }), {
        status: upstream.status,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'private, no-store',
          'Access-Control-Allow-Origin': '*',
        },
      });
    }
    const body = await upstream.text();
    return new Response(body, {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=30',
        'Access-Control-Allow-Origin': '*',
      },
    });
  } catch {
    return new Response(JSON.stringify({ ok: false, error: 'manifest_fetch_failed' }), {
      status: 502,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'private, no-store',
        'Access-Control-Allow-Origin': '*',
      },
    });
  }
}

export async function onRequestHead(context) {
  const res = await onRequestGet(context);
  return new Response(null, { status: res.status, headers: res.headers });
}

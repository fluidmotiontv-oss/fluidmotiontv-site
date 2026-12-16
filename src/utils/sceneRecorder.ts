export interface RecordedClip {
  blob: Blob;
  url: string;
  fileName: string;
  mimeType: string;
  durationSec: number;
}
export interface SceneRecorderHandle { stop: () => Promise<RecordedClip | null>; }

function pickSupportedMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'];
  for (const mime of candidates) if (MediaRecorder.isTypeSupported(mime)) return mime;
  return '';
}

/** Records the canvas and optional audio locally; no upload or telemetry. */
export function startWebGLVideoRecording(canvas: HTMLCanvasElement, audioStream: MediaStream | null): SceneRecorderHandle | null {
  if (typeof MediaRecorder === 'undefined' || typeof canvas.captureStream !== 'function') return null;
  const videoStream = canvas.captureStream(30);
  const tracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];
  audioStream?.getAudioTracks().forEach((t) => tracks.push(t));
  const combinedStream = new MediaStream(tracks);
  const mimeType = pickSupportedMimeType();
  const options: MediaRecorderOptions = { videoBitsPerSecond: 4_500_000, ...(mimeType ? { mimeType } : {}) };
  let recorder: MediaRecorder;
  try { recorder = new MediaRecorder(combinedStream, options); }
  catch {
    try { recorder = new MediaRecorder(videoStream); }
    catch { return null; }
  }
  const chunks: Blob[] = [];
  const startedAt = performance.now();
  recorder.ondataavailable = (ev) => { if (ev.data?.size > 0) chunks.push(ev.data); };
  recorder.start(250);
  const stop = (): Promise<RecordedClip | null> => new Promise((resolve) => {
    if (recorder.state === 'inactive') { resolve(null); return; }
    recorder.onstop = () => {
      videoStream.getTracks().forEach((t) => t.stop());
      if (chunks.length === 0) { resolve(null); return; }
      const finalType = recorder.mimeType || mimeType || 'video/webm';
      const ext = finalType.includes('mp4') ? 'mp4' : 'webm';
      const blob = new Blob(chunks, { type: finalType });
      const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      resolve({
        blob,
        url: URL.createObjectURL(blob),
        fileName: `flowtouch-3d-tauranganui-${stamp}.${ext}`,
        mimeType: finalType,
        durationSec: Math.max(1, Math.round((performance.now() - startedAt) / 1000)),
      });
    };
    recorder.stop();
  });
  return { stop };
}

export function triggerBlobDownload(url: string, fileName: string): void {
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

export async function shareFlowTouchExperience(clip: RecordedClip | null, locale: 'en' | 'ja'): Promise<'shared' | 'copied' | 'downloaded'> {
  const shareUrl = typeof window !== 'undefined' ? window.location.href : 'https://fluidmotiontv.site';
  const title = locale === 'ja' ? 'FlowTouch 3Dモール — Fluid Motion TV' : 'FlowTouch 3D Mall — Fluid Motion TV';
  const text = locale === 'ja'
    ? '3Dビーチフロント、ウォーターパーク、山間シネマ、Wave Pool Labを体験。'
    : 'Explore the 3D beachfront, water park, mountain cinema and Wave Pool Lab.';
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      if (clip) {
        const file = new File([clip.blob], clip.fileName, { type: clip.mimeType });
        if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
          await navigator.share({ title, text, files: [file] });
          return 'shared';
        }
      }
      await navigator.share({ title, text, url: shareUrl });
      return 'shared';
    } catch { /* Use the clipboard fallback. */ }
  }
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try { await navigator.clipboard.writeText(`${title} — ${shareUrl}`); return 'copied'; }
    catch { /* Use the clip download fallback. */ }
  }
  if (clip) { triggerBlobDownload(clip.url, clip.fileName); return 'downloaded'; }
  return 'copied';
}

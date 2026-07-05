import type { ProjectFull, Language } from '../types';
import { getLocalizedField } from '../types';
import { collectHighlightMedia } from './highlightMedia';
import { resolveMediaUrl } from './mediaUrl';

export type ReelOrientation = 'portrait' | 'landscape';

export const REEL_MAX_DURATION_MS = 60_000;
export const REEL_MAX_SLIDES = 12;
const FPS = 30;

export const REEL_DIMENSIONS: Record<ReelOrientation, { width: number; height: number }> = {
  portrait: { width: 1080, height: 1920 },
  landscape: { width: 1920, height: 1080 },
};

interface ReelSlide {
  image: HTMLImageElement | null;
  title: string;
  subtitle: string;
}

export interface ReelExportOptions {
  orientation?: ReelOrientation;
  accentColor?: string;
  onProgress?: (percent: number) => void;
}

async function loadImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => {
      const retry = new Image();
      retry.onload = () => resolve(retry);
      retry.onerror = () => resolve(null);
      retry.src = url;
    };
    img.src = url;
  });
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
): number {
  const words = text.split(/\s+/);
  let line = '';
  let cy = y;

  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = word;
      cy += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, x, cy);
    cy += lineHeight;
  }
  return cy;
}

/** Scale to fill frame — used only for soft background ambiance. */
function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const scale = Math.max(w / img.width, h / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  const dx = x + (w - dw) / 2;
  const dy = y + (h - dh) / 2;
  ctx.drawImage(img, dx, dy, dw, dh);
}

/** Scale to fit inside frame — entire photo visible, no cropping. */
function drawContainedImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const scale = Math.min(w / img.width, h / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  const dx = x + (w - dw) / 2;
  const dy = y + (h - dh) / 2;
  ctx.drawImage(img, dx, dy, dw, dh);
}

function drawSlidePhoto(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  width: number,
  height: number,
  orientation: ReelOrientation
) {
  const textBand = orientation === 'landscape' ? 200 : 320;
  const photoH = height - textBand;
  const pad = orientation === 'landscape' ? 24 : 16;
  const areaX = pad;
  const areaY = pad;
  const areaW = width - pad * 2;
  const areaH = Math.max(photoH - pad * 2, height * 0.45);

  ctx.save();
  ctx.globalAlpha = 0.28;
  drawCoverImage(ctx, img, areaX, areaY, areaW, areaH);
  ctx.restore();

  drawContainedImage(ctx, img, areaX, areaY, areaW, areaH);
}

function drawSlide(
  ctx: CanvasRenderingContext2D,
  slide: ReelSlide,
  accent: string,
  companyName: string,
  width: number,
  height: number,
  orientation: ReelOrientation
) {
  ctx.fillStyle = '#0a0a0f';
  ctx.fillRect(0, 0, width, height);

  if (slide.image) {
    drawSlidePhoto(ctx, slide.image, width, height, orientation);
  }

  if (orientation === 'landscape') {
    const bandTop = height - 200;
    const grad = ctx.createLinearGradient(0, bandTop - 48, 0, height);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.35, 'rgba(0,0,0,0.55)');
    grad.addColorStop(1, 'rgba(0,0,0,0.94)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, bandTop - 48, width, height - bandTop + 48);

    const topGrad = ctx.createLinearGradient(0, 0, 0, 88);
    topGrad.addColorStop(0, 'rgba(0,0,0,0.5)');
    topGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, width, 88);
  } else {
    const grad = ctx.createLinearGradient(0, height * 0.45, 0, height);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.4, 'rgba(0,0,0,0.35)');
    grad.addColorStop(1, 'rgba(0,0,0,0.92)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    const topGrad = ctx.createLinearGradient(0, 0, 0, height * 0.15);
    topGrad.addColorStop(0, 'rgba(0,0,0,0.45)');
    topGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, width, height * 0.15);
  }

  const pad = orientation === 'landscape' ? 72 : 56;
  const titleSize = orientation === 'landscape' ? 52 : 64;
  const subtitleSize = orientation === 'landscape' ? 32 : 36;
  const titleLineH = orientation === 'landscape' ? 60 : 72;
  const subtitleLineH = orientation === 'landscape' ? 40 : 44;
  const textBottom = orientation === 'landscape' ? height - 140 : height - 420;
  const subtitleY = orientation === 'landscape' ? height - 72 : height - 180;

  if (companyName) {
    ctx.fillStyle = accent;
    ctx.font = `bold ${orientation === 'landscape' ? 36 : 40}px Helvetica, Arial, sans-serif`;
    ctx.fillText(companyName.slice(0, 40), pad, orientation === 'landscape' ? 72 : 96);
  }

  ctx.fillStyle = '#ffffff';
  ctx.font = `bold ${titleSize}px Helvetica, Arial, sans-serif`;
  wrapText(ctx, slide.title, pad, textBottom, width - pad * 2, titleLineH);

  if (slide.subtitle) {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = `${subtitleSize}px Helvetica, Arial, sans-serif`;
    wrapText(ctx, slide.subtitle, pad, subtitleY, width - pad * 2, subtitleLineH);
  }

  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.font = `${orientation === 'landscape' ? 24 : 28}px Helvetica, Arial, sans-serif`;
  ctx.fillText('Shutter Studio', pad, height - (orientation === 'landscape' ? 36 : 72));
}

function pickMimeType(): string {
  const types = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
  for (const type of types) {
    if (MediaRecorder.isTypeSupported(type)) return type;
  }
  return 'video/webm';
}

export function computeSlideDurationMs(slideCount: number): number {
  if (slideCount <= 0) return REEL_MAX_DURATION_MS;
  return Math.max(2500, Math.floor(REEL_MAX_DURATION_MS / slideCount));
}

async function buildSlides(project: ProjectFull, language: Language): Promise<ReelSlide[]> {
  const highlights = collectHighlightMedia(project).filter((item) => item.type === 'image');
  const seen = new Set<string>();
  const slides: ReelSlide[] = [];

  const addSlide = async (url: string, title: string, subtitle: string) => {
    if (slides.length >= REEL_MAX_SLIDES || seen.has(url)) return;
    seen.add(url);
    const image = await loadImage(resolveMediaUrl(url));
    slides.push({ image, title, subtitle });
  };

  const featured = (project.events || []).filter((e) => e.is_featured);
  const events = featured.length ? featured : (project.events || []).slice(0, REEL_MAX_SLIDES);

  for (const event of events) {
    const img = event.images?.[0];
    if (img) {
      await addSlide(
        img.file_url,
        getLocalizedField(event, 'title', language),
        event.year ? String(event.year) : ''
      );
    }
  }

  for (const item of highlights) {
    if (slides.length >= REEL_MAX_SLIDES) break;
    await addSlide(item.url, item.alt, '');
  }

  if (!slides.length && project.cover_image_url) {
    await addSlide(
      project.cover_image_url,
      getLocalizedField(project, 'title', language),
      project.company_name || ''
    );
  }

  return slides;
}

export interface ReelPlayback {
  stop: () => void;
  canvas: HTMLCanvasElement;
}

export async function createReelPlayback(
  project: ProjectFull,
  language: Language,
  options: ReelExportOptions = {}
): Promise<ReelPlayback> {
  const orientation = options.orientation ?? 'portrait';
  const accentColor = options.accentColor ?? '#6B3FA0';
  const { width, height } = REEL_DIMENSIONS[orientation];

  const slides = await buildSlides(project, language);
  if (!slides.length) {
    throw new Error('No images found to build a reel. Add event or department photos first.');
  }

  const slideMs = computeSlideDurationMs(slides.length);
  const totalMs = slides.length * slideMs;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas not available.');

  let frameId = 0;
  let stopped = false;
  const start = performance.now();

  const draw = (now: number) => {
    if (stopped) return;
    const elapsed = now - start;
    if (elapsed >= totalMs) {
      const slideIndex = slides.length - 1;
      drawSlide(ctx, slides[slideIndex], accentColor, project.company_name || '', width, height, orientation);
      return;
    }
    const slideIndex = Math.min(slides.length - 1, Math.floor(elapsed / slideMs));
    drawSlide(ctx, slides[slideIndex], accentColor, project.company_name || '', width, height, orientation);
    frameId = requestAnimationFrame(draw);
  };

  frameId = requestAnimationFrame(draw);

  return {
    canvas,
    stop: () => {
      stopped = true;
      cancelAnimationFrame(frameId);
    },
  };
}

export async function exportSocialReel(
  project: ProjectFull,
  language: Language,
  accentColorOrOptions: string | ReelExportOptions = '#6B3FA0',
  onProgressLegacy?: (percent: number) => void
): Promise<Blob> {
  const options: ReelExportOptions =
    typeof accentColorOrOptions === 'string'
      ? { accentColor: accentColorOrOptions, onProgress: onProgressLegacy }
      : accentColorOrOptions;

  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Video export is not supported in this browser.');
  }

  const orientation = options.orientation ?? 'portrait';
  const accentColor = options.accentColor ?? '#6B3FA0';
  const onProgress = options.onProgress ?? onProgressLegacy;
  const { width, height } = REEL_DIMENSIONS[orientation];

  onProgress?.(5);
  const slides = await buildSlides(project, language);
  if (!slides.length) {
    throw new Error('No images found to build a social reel. Add event or department photos first.');
  }

  const slideMs = computeSlideDurationMs(slides.length);
  const totalMs = slides.length * slideMs;

  onProgress?.(15);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas not available.');

  const stream = canvas.captureStream(FPS);
  const mimeType = pickMimeType();
  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 6_000_000 });
  const chunks: Blob[] = [];

  return new Promise((resolve, reject) => {
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };
    recorder.onerror = () => reject(new Error('Recording failed.'));
    recorder.onstop = () => {
      onProgress?.(100);
      resolve(new Blob(chunks, { type: mimeType }));
    };

    recorder.start(200);
    const start = performance.now();
    let frameId = 0;

    const draw = (now: number) => {
      const elapsed = now - start;
      if (elapsed >= totalMs) {
        cancelAnimationFrame(frameId);
        recorder.stop();
        return;
      }

      const slideIndex = Math.min(slides.length - 1, Math.floor(elapsed / slideMs));
      drawSlide(ctx, slides[slideIndex], accentColor, project.company_name || '', width, height, orientation);
      onProgress?.(15 + Math.round((elapsed / totalMs) * 80));
      frameId = requestAnimationFrame(draw);
    };

    frameId = requestAnimationFrame(draw);
  });
}

export function downloadSocialReel(blob: Blob, slug: string, orientation: ReelOrientation = 'portrait') {
  const suffix = orientation === 'landscape' ? 'landscape' : 'portrait';
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${slug}-reel-${suffix}.webm`;
  a.click();
  URL.revokeObjectURL(url);
}

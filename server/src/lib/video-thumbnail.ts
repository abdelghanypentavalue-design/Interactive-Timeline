import { execFile } from 'child_process';
import { promisify } from 'util';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import sharp from 'sharp';

const execFileAsync = promisify(execFile);

let ffmpegPath: string | null = null;

async function getFfmpegPath(): Promise<string | null> {
  if (ffmpegPath !== null) return ffmpegPath || null;
  try {
    const mod = await import('ffmpeg-static');
    const p = (mod.default as unknown as string | null) ?? null;
    ffmpegPath = p && fs.existsSync(p) ? p : '';
    return ffmpegPath || null;
  } catch {
    ffmpegPath = '';
    return null;
  }
}

/** Extract a poster frame from a video buffer and return a WebP thumbnail buffer. */
export async function extractVideoThumbnail(videoBuffer: Buffer): Promise<Buffer | null> {
  const bin = await getFfmpegPath();
  if (!bin) return null;

  const tmpDir = os.tmpdir();
  const inputPath = path.join(tmpDir, `vid_${uuidv4()}`);
  const framePath = path.join(tmpDir, `frame_${uuidv4()}.jpg`);

  try {
    fs.writeFileSync(inputPath, videoBuffer);
    await execFileAsync(bin, [
      '-hide_banner',
      '-loglevel',
      'error',
      '-ss',
      '00:00:01',
      '-i',
      inputPath,
      '-vframes',
      '1',
      '-q:v',
      '2',
      '-y',
      framePath,
    ]);

    if (!fs.existsSync(framePath)) return null;

    const frame = fs.readFileSync(framePath);
    return await sharp(frame, { failOn: 'none' })
      .resize(400, 400, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 75 })
      .toBuffer();
  } catch {
    return null;
  } finally {
    for (const p of [inputPath, framePath]) {
      try {
        if (fs.existsSync(p)) fs.unlinkSync(p);
      } catch {
        /* ignore */
      }
    }
  }
}

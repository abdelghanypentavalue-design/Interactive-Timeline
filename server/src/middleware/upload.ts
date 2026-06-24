import multer from 'multer';
import path from 'path';
import { config } from '../config.js';
import type { MediaType } from '../lib/supabase.js';

const allMimeTypes: string[] = [
  ...config.allowedMimeTypes.image,
  ...config.allowedMimeTypes.video,
  ...config.allowedMimeTypes.document,
  ...config.allowedMimeTypes.audio,
];

const allowedExtensions = new Set([
  'jpg', 'jpeg', 'jpe', 'jfif', 'png', 'gif', 'webp', 'bmp', 'tif', 'tiff',
  'heic', 'heif', 'avif', 'svg', 'ico', 'apng',
  'mp4', 'm4v', 'mov', 'qt', 'avi', 'mkv', 'webm', 'mpeg', 'mpg', '3gp', '3g2',
  'ogv', 'wmv', 'flv', 'ts', 'mts',
  'pdf', 'mp3', 'wav', 'ogg', 'm4a', 'aac', 'flac', 'wma',
]);

function isAllowedUpload(file: Express.Multer.File): boolean {
  const mime = (file.mimetype || '').toLowerCase();

  if (mime.startsWith('image/') || mime.startsWith('video/') || mime.startsWith('audio/')) {
    return true;
  }
  if (allMimeTypes.includes(mime)) return true;

  const ext = path.extname(file.originalname).slice(1).toLowerCase();
  if (ext && allowedExtensions.has(ext)) return true;

  return false;
}

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.storage.maxFileSize },
  fileFilter: (_req, file, cb) => {
    if (isAllowedUpload(file)) {
      cb(null, true);
    } else {
      cb(new Error(`File type not supported: ${file.originalname} (${file.mimetype})`));
    }
  },
});

export function getMediaType(mimeType: string): MediaType {
  const mime = mimeType.toLowerCase();
  if (mime.startsWith('image/')) return 'image';
  if (mime.startsWith('video/')) return 'video';
  if (mime.startsWith('audio/')) return 'audio';
  if ((config.allowedMimeTypes.document as readonly string[]).includes(mime)) return 'document';
  if ((config.allowedMimeTypes.image as readonly string[]).includes(mime)) return 'image';
  if ((config.allowedMimeTypes.video as readonly string[]).includes(mime)) return 'video';
  if ((config.allowedMimeTypes.audio as readonly string[]).includes(mime)) return 'audio';

  const extMime: Record<string, MediaType> = {
    pdf: 'document',
    mp3: 'audio', wav: 'audio', ogg: 'audio', m4a: 'audio', aac: 'audio', flac: 'audio',
    mp4: 'video', mov: 'video', avi: 'video', mkv: 'video', webm: 'video', mpeg: 'video',
    jpg: 'image', jpeg: 'image', png: 'image', gif: 'image', webp: 'image', bmp: 'image',
  };

  throw new Error(`Unknown media type: ${mimeType}`);
}

export function getMediaTypeFromFile(file: Express.Multer.File): MediaType {
  try {
    return getMediaType(file.mimetype);
  } catch {
    const ext = path.extname(file.originalname).slice(1).toLowerCase();
    if (['mp4', 'mov', 'avi', 'mkv', 'webm', 'mpeg', 'mpg', '3gp', 'm4v', 'ogv', 'wmv'].includes(ext)) {
      return 'video';
    }
    if (['mp3', 'wav', 'ogg', 'm4a', 'aac', 'flac', 'wma'].includes(ext)) return 'audio';
    if (ext === 'pdf') return 'document';
    return 'image';
  }
}

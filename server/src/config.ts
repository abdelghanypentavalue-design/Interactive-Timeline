import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootEnv = path.resolve(__dirname, '../../../.env');
const localEnv = path.resolve(__dirname, '../../.env');

dotenv.config({ path: rootEnv });
dotenv.config({ path: localEnv });

const hasSupabase =
  Boolean(process.env.SUPABASE_URL) &&
  Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);

export const config = {
  port: parseInt(process.env.PORT || '3001', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  useLocalDb: process.env.USE_LOCAL_DB === 'true' || (!hasSupabase && process.env.NODE_ENV !== 'production'),
  jwt: {
    secret: process.env.JWT_SECRET || 'dev-secret-change-me-in-production',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },
  supabase: {
    url: process.env.SUPABASE_URL || '',
    anonKey: process.env.SUPABASE_ANON_KEY || '',
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  },
  admin: {
    email: process.env.ADMIN_EMAIL || 'abdelghany@admin.com',
    password: process.env.ADMIN_PASSWORD || 'shutterstudio',
  },
  storage: {
    bucket: process.env.STORAGE_BUCKET || 'timeline-media',
    maxFileSize: parseInt(process.env.MAX_UPLOAD_SIZE_MB || '2048', 10) * 1024 * 1024,
    localPath: path.resolve(__dirname, '../../uploads'),
    publicUrl: process.env.UPLOAD_PUBLIC_URL || 'http://localhost:3001/uploads',
  },
  allowedMimeTypes: {
    image: [
      'image/jpeg', 'image/jpg', 'image/pjpeg', 'image/png', 'image/webp', 'image/svg+xml',
      'image/gif', 'image/bmp', 'image/tiff', 'image/x-tiff', 'image/heic', 'image/heif',
      'image/avif', 'image/x-icon', 'image/vnd.microsoft.icon', 'image/apng',
    ],
    video: [
      'video/mp4', 'video/quicktime', 'video/webm', 'video/x-msvideo', 'video/avi',
      'video/x-matroska', 'video/mpeg', 'video/mpg', 'video/3gpp', 'video/3gpp2',
      'video/ogg', 'video/x-ms-wmv', 'video/x-flv', 'video/ts', 'video/mts',
    ],
    document: ['application/pdf'],
    audio: [
      'audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/x-wav', 'audio/ogg', 'audio/mp4',
      'audio/aac', 'audio/flac', 'audio/x-ms-wma', 'audio/webm',
    ],
  },
} as const;

export function validateConfig(): void {
  if (config.nodeEnv === 'production') {
    if (!hasSupabase) {
      throw new Error('Production requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');
    }
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET === 'dev-secret-change-me-in-production') {
      throw new Error('Production requires a strong JWT_SECRET');
    }
  }
}

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { v4 as uuidv4 } from 'uuid';
import { config } from '../config.js';
import { normalizeMediaUrl } from './media-url.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../../data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

type TableName =
  | 'admins'
  | 'projects'
  | 'project_settings'
  | 'themes'
  | 'timeline_events'
  | 'categories'
  | 'tags'
  | 'event_tags'
  | 'media_files'
  | 'event_images'
  | 'event_videos'
  | 'event_documents'
  | 'event_audios'
  | 'project_analytics'
  | 'client_feedback'
  | 'visitor_photos'
  | 'favorite_recaps';

type DbSchema = Record<TableName, Record<string, unknown>[]>;

const emptyDb = (): DbSchema => ({
  admins: [],
  projects: [],
  project_settings: [],
  themes: [],
  timeline_events: [],
  categories: [],
  tags: [],
  event_tags: [],
  media_files: [],
  event_images: [],
  event_videos: [],
  event_documents: [],
  event_audios: [],
  project_analytics: [],
  client_feedback: [],
  visitor_photos: [],
  favorite_recaps: [],
});

let cache: DbSchema | null = null;

/** Clear in-memory cache so the next read reloads db.json from disk. */
export function reloadLocalDb(): void {
  cache = null;
}

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(config.storage.localPath)) fs.mkdirSync(config.storage.localPath, { recursive: true });
}

function repairStoredUrls(db: DbSchema): boolean {
  let changed = false;
  for (const row of db.media_files) {
    const fileUrl = row.file_url as string | undefined;
    const thumbUrl = row.thumbnail_url as string | undefined;
    if (fileUrl) {
      const fixed = normalizeMediaUrl(fileUrl);
      if (fixed !== fileUrl) {
        row.file_url = fixed;
        changed = true;
      }
    }
    if (thumbUrl) {
      const fixed = normalizeMediaUrl(thumbUrl);
      if (fixed !== thumbUrl) {
        row.thumbnail_url = fixed;
        changed = true;
      }
    }
  }
  for (const row of db.projects) {
    for (const key of ['cover_image_url', 'company_logo_url'] as const) {
      const val = row[key] as string | undefined;
      if (val) {
        const fixed = normalizeMediaUrl(val);
        if (fixed !== val) {
          row[key] = fixed;
          changed = true;
        }
      }
    }
  }
  return changed;
}

function normalizeDb(parsed: Partial<DbSchema>): DbSchema {
  const base = emptyDb();
  for (const key of Object.keys(base) as TableName[]) {
    base[key] = Array.isArray(parsed[key])
      ? (parsed[key] as Record<string, unknown>[])
      : [];
  }
  return base;
}

function repairProjectRecords(db: DbSchema): boolean {
  let changed = false;
  for (const project of db.projects) {
    const projectId = project.id as string;
    if (!projectId) continue;

    if (!db.project_settings.some((s) => s.project_id === projectId)) {
      db.project_settings.push({
        id: uuidv4(),
        project_id: projectId,
        autoplay_enabled: true,
        autoplay_interval_ms: 8000,
        default_language: 'en',
        orientation_preference: 'auto',
        show_shutter_branding: true,
        splash_enabled: false,
        cta_enabled: false,
        preview_token: uuidv4().replace(/-/g, ''),
        created_at: now(),
        updated_at: now(),
      });
      changed = true;
    } else {
      const settings = db.project_settings.find((s) => s.project_id === projectId);
      if (settings && !settings.preview_token) {
        settings.preview_token = uuidv4().replace(/-/g, '');
        settings.updated_at = now();
        changed = true;
      }
    }

    if (!db.project_analytics.some((a) => a.project_id === projectId)) {
      db.project_analytics.push({
        id: uuidv4(),
        project_id: projectId,
        page_views: 0,
        splash_starts: 0,
        cta_clicks: 0,
        language_en: 0,
        language_ar: 0,
        event_views: {},
        lead_clicks: 0,
        share_clicks: 0,
        event_dwell_seconds: {},
        favorite_recap_count: 0,
        created_at: now(),
        updated_at: now(),
      });
      changed = true;
    }
  }
  return changed;
}

function repairDb(db: DbSchema): boolean {
  return repairStoredUrls(db) || repairProjectRecords(db);
}

function load(): DbSchema {
  ensureDataDir();
  if (cache) return cache;
  if (fs.existsSync(DB_FILE)) {
    const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8')) as Partial<DbSchema>;
    cache = normalizeDb(parsed);
    if (repairDb(cache)) persist();
    return cache;
  }
  cache = emptyDb();
  persist();
  return cache;
}

function persist() {
  ensureDataDir();
  if (!cache) return;
  cache = normalizeDb(cache);
  fs.writeFileSync(DB_FILE, JSON.stringify(cache, null, 2), 'utf-8');
}

function now() {
  return new Date().toISOString();
}

class QueryResult {
  constructor(
    public data: unknown,
    public error: { message: string } | null = null,
    public count: number | null = null
  ) {}
}

class QueryBuilder {
  private filters: Record<string, unknown> = {};
  private excludeId: string | null = null;
  private inFilter: { col: string; values: unknown[] } | null = null;
  private orExpr: string | null = null;
  private orderCol: string | null = null;
  private orderAsc = true;
  private limitN: number | null = null;
  private singleRow = false;
  private countOnly = false;
  private selectCols: string | null = null;
  private insertRows: Record<string, unknown>[] | null = null;
  private updateData: Record<string, unknown> | null = null;
  private isDelete = false;

  constructor(private table: TableName) {}

  select(cols = '*', opts?: { count?: string; head?: boolean }) {
    this.selectCols = cols;
    if (opts?.count === 'exact' && opts?.head) this.countOnly = true;
    return this;
  }

  eq(col: string, val: unknown) {
    this.filters[col] = val;
    return this;
  }

  neq(col: string, val: unknown) {
    this.excludeId = val as string;
    return this;
  }

  in(col: string, values: unknown[]) {
    this.inFilter = { col, values };
    return this;
  }

  or(expr: string) {
    this.orExpr = expr;
    return this;
  }

  order(col: string, opts?: { ascending?: boolean }) {
    this.orderCol = col;
    this.orderAsc = opts?.ascending !== false;
    return this;
  }

  limit(n: number) {
    this.limitN = n;
    return this;
  }

  single() {
    this.singleRow = true;
    this.limitN = 1;
    return this;
  }

  insert(row: Record<string, unknown> | Record<string, unknown>[]) {
    this.insertRows = Array.isArray(row) ? row : [row];
    return this;
  }

  update(data: Record<string, unknown>) {
    this.updateData = data;
    return this;
  }

  delete() {
    this.isDelete = true;
    return this;
  }

  private filterRows(rows: Record<string, unknown>[]) {
    let result = [...rows];

    if (Object.keys(this.filters).length) {
      result = result.filter((r) =>
        Object.entries(this.filters).every(([k, v]) => r[k] === v)
      );
    }
    if (this.excludeId) {
      result = result.filter((r) => r.id !== this.excludeId);
    }
    if (this.inFilter) {
      result = result.filter((r) => this.inFilter!.values.includes(r[this.inFilter!.col]));
    }
    if (this.orExpr) {
      const parts = this.orExpr.split(',');
      result = result.filter((r) =>
        parts.some((part) => {
          const m = part.trim().match(/(\w+)\.ilike\.%(.+)%/);
          if (!m) return false;
          const val = r[m[1]];
          return typeof val === 'string' && val.toLowerCase().includes(m[2].toLowerCase());
        })
      );
    }
    if (this.orderCol) {
      result.sort((a, b) => {
        const av = a[this.orderCol!];
        const bv = b[this.orderCol!];
        if (av === bv) return 0;
        if (av == null) return 1;
        if (bv == null) return -1;
        return this.orderAsc ? (av > bv ? 1 : -1) : (av < bv ? 1 : -1);
      });
    }
    if (this.limitN !== null) result = result.slice(0, this.limitN);
    return result;
  }

  then<TResult1 = QueryResult, TResult2 = never>(
    onfulfilled?: ((value: QueryResult) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
  ) {
    try {
      const result = this.execute();
      return Promise.resolve(result).then(onfulfilled, onrejected);
    } catch (err) {
      return Promise.reject(err).then(onfulfilled, onrejected);
    }
  }

  private execute(): QueryResult {
    const db = load();
    if (!db[this.table]) {
      db[this.table] = [];
    }
    const table = db[this.table];

    if (this.insertRows) {
      const inserted = this.insertRows.map((r) => ({
        ...r,
        id: (r.id as string) || uuidv4(),
        created_at: (r.created_at as string) || now(),
        updated_at: (r.updated_at as string) || now(),
      }));
      table.push(...inserted);
      persist();
      if (this.singleRow) {
        return new QueryResult(inserted[0], null);
      }
      if (this.selectCols !== null) {
        return new QueryResult(this.singleRow ? inserted[0] : inserted, null);
      }
      return new QueryResult(inserted, null);
    }

    if (this.updateData) {
      const matching = this.filterRows(table as Record<string, unknown>[]);
      if (!matching.length) return new QueryResult(null, { message: 'Not found' });
      matching.forEach((row) => {
        const idx = table.findIndex((r) => r.id === row.id);
        if (idx >= 0) {
          table[idx] = { ...table[idx], ...this.updateData, updated_at: now() };
        }
      });
      persist();
      return new QueryResult(this.singleRow ? table.find((r) => r.id === matching[0].id) : matching, null);
    }

    if (this.isDelete) {
      const before = table.length;
      const toDelete = new Set(this.filterRows(table as Record<string, unknown>[]).map((r) => r.id));
      db[this.table] = table.filter((r) => !toDelete.has(r.id as string));
      persist();
      return new QueryResult(null, before === db[this.table].length ? { message: 'Not found' } : null);
    }

    let rows = this.filterRows(table as Record<string, unknown>[]);

    if (this.countOnly) {
      return new QueryResult(null, null, rows.length);
    }

    if (this.table === 'projects' && this.selectCols?.includes('timeline_events')) {
      rows = rows.map((p) => ({
        ...p,
        timeline_events: [{ count: db.timeline_events.filter((e) => e.project_id === p.id).length }],
      }));
    }

    if (this.table === 'event_tags' && this.selectCols?.includes('tags')) {
      rows = rows.map((et) => ({
        ...et,
        tags: db.tags.find((t) => t.id === et.tag_id) || null,
      }));
    }

    if (this.singleRow) {
      const row = rows[0] || null;
      return new QueryResult(row, row ? null : { message: 'Not found' });
    }

    return new QueryResult(rows, null);
  }
}

export const localDb = {
  from(table: TableName) {
    return new QueryBuilder(table);
  },
  storage: {
    from(_bucket: string) {
      return {
        async upload(filePath: string, buffer: Buffer) {
          const fullPath = path.join(config.storage.localPath, filePath);
          fs.mkdirSync(path.dirname(fullPath), { recursive: true });
          fs.writeFileSync(fullPath, buffer);
          return { error: null };
        },
        getPublicUrl(filePath: string) {
          const url = `${config.storage.publicUrl}/${filePath.replace(/\\/g, '/')}`;
          return { data: { publicUrl: url } };
        },
        async remove(paths: string[]) {
          for (const p of paths) {
            const fullPath = path.join(config.storage.localPath, p);
            if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
          }
          return { error: null };
        },
      };
    },
  },
};

export type LocalDbClient = typeof localDb;

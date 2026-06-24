# Shutter Studio — Interactive Timeline Platform

A production-grade interactive timeline platform for corporate companies, exhibitions, museums, real estate projects, universities, government organizations, and brand experiences. Built and operated exclusively by **Shutter Studio**.

## Features

- **Admin Dashboard** — Create, edit, publish, and manage unlimited timeline projects
- **6 Timeline Layouts** — Horizontal, Vertical, Corporate, Exhibition, Museum, Story Journey
- **Multilingual** — Full English and Arabic support with RTL
- **Rich Media** — Images, videos, PDFs, audio with fullscreen viewers
- **Touch Optimized** — Swipe, tap, drag navigation for kiosks and tablets
- **Autoplay Mode** — Automatic presentation with configurable timing
- **Global Search** — Search across titles, descriptions, years, tags, categories
- **Theme System** — Customizable colors, fonts, and animations per project
- **Public URLs** — SEO-friendly `/timeline/company-name` URLs

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19, TypeScript, Vite, Framer Motion |
| Backend | Node.js, Express, TypeScript |
| Database | Supabase PostgreSQL |
| Storage | Supabase Storage |
| Auth | JWT (single admin) |

## Project Structure

```
├── client/                 # React frontend (admin + public viewer)
│   ├── src/
│   │   ├── components/     # UI, admin, timeline components
│   │   ├── pages/          # Admin and public pages
│   │   ├── hooks/          # Autoplay, touch navigation
│   │   ├── stores/         # Zustand state management
│   │   ├── lib/            # API client
│   │   └── types/          # TypeScript types
├── server/                 # Express API
│   ├── src/
│   │   ├── routes/         # API route handlers
│   │   ├── services/       # Business logic
│   │   ├── middleware/     # Auth, validation, upload
│   │   └── validators/     # Zod schemas
├── supabase/
│   ├── migrations/         # Database schema
│   └── storage_setup.sql   # Storage bucket config
└── package.json            # Monorepo root
```

## Quick Start

### Prerequisites

- Node.js 20+
- A [Supabase](https://supabase.com) project

### 1. Clone and Install

```bash
cd "Interactive Timeline"
npm install
```

### 2. Environment Setup

A `.env` file is included for local development with `USE_LOCAL_DB=true`.
This lets you run the platform **without Supabase** — data is stored in `server/data/db.json`
and uploads go to `server/uploads/`.

For production, set `USE_LOCAL_DB=false` and configure Supabase:

```bash
cp .env.example .env
```

Required variables:

| Variable | Description |
|----------|-------------|
| `SUPABASE_URL` | Your Supabase project URL |
| `SUPABASE_ANON_KEY` | Supabase anonymous key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key |
| `JWT_SECRET` | Strong random secret for JWT signing |
| `CLIENT_URL` | Frontend URL (http://localhost:5173 for dev) |

### 3. Supabase Setup

1. Create a new Supabase project at [supabase.com](https://supabase.com)
2. Go to **SQL Editor** and run the contents of:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/storage_setup.sql`
3. Verify the `timeline-media` storage bucket was created in **Storage**

### 4. Run Development

**Important:** Always start from the project root so both servers run together:

```bash
npm run dev
```

This starts both the API server (port 3001) and the React dev server (port 5173).

Do **not** run only `npm run dev` inside `client/` — the API must be running or login will fail with a proxy error.

- **Admin Dashboard**: http://localhost:5173/admin
- **API Health**: http://localhost:3001/api/health

### 5. Default Admin Login

| Field | Value |
|-------|-------|
| Email | `abdelghany@admin.com` |
| Password | `shutterstudio` |

The admin account is automatically seeded on first server start.

## Production Build

```bash
npm run build
npm start
```

In production, the Express server serves the built React app from `client/dist`.

## Deployment Guide

### Option A: VPS / Dedicated Server

1. Set `NODE_ENV=production` in `.env`
2. Set `CLIENT_URL` to your production domain
3. Build: `npm run build`
4. Use PM2 or systemd to run `npm start`
5. Put Nginx/Caddy in front for SSL termination

Example Nginx config:

```nginx
server {
    listen 443 ssl;
    server_name timelines.shutterstudio.com;

    location / {
        proxy_pass http://127.0.0.1:3001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

### Option B: Railway / Render

1. Connect your repository
2. Set build command: `npm run build`
3. Set start command: `npm start`
4. Add all environment variables from `.env.example`

### Option C: Vercel (Frontend) + Railway (Backend)

Deploy `client/` to Vercel and `server/` to Railway, setting `CLIENT_URL` to your Vercel domain.

## API Endpoints

### Authentication
- `POST /api/auth/login` — Admin login
- `POST /api/auth/logout` — Logout
- `GET /api/auth/me` — Current admin profile

### Projects (Admin)
- `GET /api/projects` — List all projects
- `POST /api/projects` — Create project
- `GET /api/projects/:id` — Get project with events
- `PUT /api/projects/:id` — Update project
- `DELETE /api/projects/:id` — Delete project
- `POST /api/projects/:id/duplicate` — Duplicate project
- `POST /api/projects/:id/publish` — Publish project
- `POST /api/projects/:id/unpublish` — Unpublish project
- `PUT /api/projects/:id/settings` — Update settings
- `PUT /api/projects/:id/theme` — Update theme

### Events (Admin)
- `POST /api/projects/:id/events` — Create event
- `PUT /api/projects/:id/events/:eventId` — Update event
- `DELETE /api/projects/:id/events/:eventId` — Delete event
- `PUT /api/projects/:id/events/reorder` — Reorder events

### Media (Admin)
- `POST /api/media/upload/:projectId` — Upload media
- `POST /api/media/upload/:projectId/:eventId` — Upload to event
- `DELETE /api/media/:mediaId` — Delete media

### Public
- `GET /api/timeline/:slug` — Get published timeline
- `GET /api/timeline/:slug/search?q=query&lang=en` — Search timeline

## Security

- JWT authentication with HTTP-only cookies
- Rate limiting (500 req/15min general, 20 req/15min login)
- Helmet security headers
- Input validation with Zod
- XSS sanitization
- Secure file upload with MIME type validation
- Row Level Security on Supabase for public read access

## Performance

- Code splitting (vendor, motion, query chunks)
- Image optimization via Sharp (WebP conversion, thumbnails)
- Lazy loading for images and route components
- API response caching headers for public timelines
- Virtual rendering support via react-virtuoso

## License

Proprietary — Shutter Studio. All rights reserved.

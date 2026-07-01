# Mess Meal Management System

Production-ready meal management system built with Next.js 16, replacing Google Sheets workflows with authentication, database persistence, reporting, and enterprise-grade security.

## Tech Stack

- **Next.js 16** (App Router) + React 19 + TypeScript
- **Tailwind CSS v4** + shadcn/ui
- **Prisma ORM** + PostgreSQL (Neon)
- **TanStack Query & Table** for data fetching and spreadsheet UI
- **JWT** auth with refresh token rotation + Argon2 password hashing

## Features

- Role-based access (Admin / Member)
- Spreadsheet-style meal grid with auto-save and optimistic updates
- **Bazaar purchase tracking** with pre-filled item rows and live totals
- Dashboard with statistics and charts
- Member management (admin)
- Reports with CSV, Excel, and PDF export
- Dark/light theme + command palette (Ctrl+K)
- Audit logging, rate limiting, security headers
- Docker + Nginx deployment ready

## Prerequisites

- Node.js 20+
- PostgreSQL database (Neon recommended)
- npm

## Local Setup

1. **Clone and install**

```bash
npm install
```

2. **Configure environment**

```bash
cp .env.example .env
```

Edit `.env` with your values:

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_ACCESS_SECRET` | Min 32 chars — `openssl rand -base64 32` |
| `JWT_REFRESH_SECRET` | Min 32 chars |
| `SEED_ADMIN_PASSWORD` | Initial admin password |

3. **Database setup**

```bash
npm run db:push
npm run db:seed
```

4. **Start development server**

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

**Default admin:** `admin@mess.local` / value of `SEED_ADMIN_PASSWORD` (default: `Admin@12345`)

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server |
| `npm run build` | Production build |
| `npm run db:migrate` | Run Prisma migrations |
| `npm run db:seed` | Seed admin + 8 members |
| `npm run db:studio` | Open Prisma Studio |
| `npm run lint` | Run ESLint |
| `npm run format` | Run Prettier |

## Project Structure

```
app/           # Next.js routes (auth, dashboard, API)
components/    # UI + layout components
features/      # Feature modules (meals, members, reports)
actions/       # Server Actions
server/        # Repositories, auth, audit services
lib/           # Utilities, JWT, RBAC, rate limiting
prisma/        # Schema + seed
docker/        # Dockerfile, Compose, Nginx
```

## Deployment (Ubuntu VPS)

1. Install Docker and Docker Compose on your VPS
2. Copy `.env.production` with production secrets
3. Configure SSL with Let's Encrypt:

```bash
sudo certbot certonly --webroot -w /var/www/certbot -d yourdomain.com
```

4. Update `docker/nginx.conf` with your domain
5. Build and run:

```bash
cd docker
docker compose up -d --build
```

## Security Notes

- Rotate database credentials if exposed
- Use strong JWT secrets in production
- Change default admin password immediately after first login
- Enable HTTPS via Nginx + Let's Encrypt

## License

Private — All rights reserved.

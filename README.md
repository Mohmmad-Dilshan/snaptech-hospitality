# SnapTech Digital — Hospitality & Business Management SaaS

Multi-tenant cloud SaaS platform for cafes, restaurants, and hotels.

## Quick Start

```bash
cp .env.example .env.local
npm install
npm run dev
```

Open `http://localhost:3000`.

## Scripts

- `npm run dev` — Start local development server.
- `npm run build` — Create production build.
- `npm run lint` — Run ESLint.
- `npm run typecheck` — Run TypeScript type checking (`tsc --noEmit`).

## Structure

See [docs/architecture.md](docs/architecture.md) for the modular monolith layout, security model, and database migration conventions.

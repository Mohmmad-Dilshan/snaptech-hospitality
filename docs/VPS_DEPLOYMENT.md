# VPS & Custom Domain Deployment Guide (SnapTech Hospitality)

This app is standard Next.js (App Router) with zero platform lock-in. You can deploy it on any Ubuntu VPS (Hostinger, DigitalOcean, Hetzner, AWS Lightsail, etc.) with your own domain and SSL.

## 1. Environment Variables (`.env.production`)

```bash
NEXT_PUBLIC_APP_URL=https://app.yourdomain.com
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Strong 32+ char random secret (used for AES-256-GCM encryption of QR tokens & client Razorpay keys)
QR_TOKEN_SECRET=replace-with-openssl-rand-base64-32

# Optional: Fast dish photo uploads via Cloudinary
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
```

> **Note on Client Payments (BYO Razorpay):** You do **not** need SnapTech's own Razorpay keys in `.env.production`. When you turn ON `online_payments` in Master Admin (`/admin/features`), each business plugs in **their own** Razorpay Key ID, Key Secret, and Webhook Secret inside `/dashboard/billing`. Funds settle **100% directly into each client's bank account**.

## 2. Database Migrations (Supabase SQL Editor)

Run these in order: `0001` through `0013` (`supabase/migrations/`).
Then bootstrap your first Master Admin using `supabase/bootstrap_first_admin.sql`.

## 3. Build & Run on VPS (Node 22 + PM2)

```bash
npm ci
npm run build
pm2 start "npm run start -- -p 3000" --name snaptech-hospitality
pm2 save
```

Health check endpoint for uptime monitoring: `https://app.yourdomain.com/api/health`.

## 4. Reverse Proxy & Free SSL (Caddy example)

```caddyfile
app.yourdomain.com {
    reverse_proxy 127.0.0.1:3000
}
```

Every QR code automatically uses `https://app.yourdomain.com` via `x-forwarded-host` / `NEXT_PUBLIC_APP_URL`.

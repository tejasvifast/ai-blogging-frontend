# Deployment

Production runs on a single **Oracle Cloud Always Free** VM, together with the API and worker
from `ai-blogging-backend` (see its `DEPLOYMENT.md` for the server, database and full operations
guide).

| | |
|---|---|
| Site | https://techsahi.com |
| API | https://api.techsahi.com |
| VM | VM.Standard.A1.Flex (ARM), 2 OCPU / 12 GB, Ubuntu 24.04, `ap-mumbai-1`, IP `80.225.238.85` |

The domain `techsahi.com` is registered at Hostinger. Its DNS has `A @` and `A api` pointing at the VM, and `CNAME www` pointing at the bare domain.
`www.techsahi.com` and the old address `80-225-238-85.sslip.io` (plus `api.` of it) 301-redirect to `techsahi.com`.
We self-host instead of using Vercel because Vercel Hobby forbids
commercial use (ads).

## How it runs

```
Browser ─▶ Nginx :443 ─▶ pm2 "web"  (next start -p 3000 -H 127.0.0.1)
                                     │  server components / SSR fetch
                                     └─▶ http://127.0.0.1:4000  (API on the same VM, no TLS hop)
Browser ─▶ https://api.techsahi.com   (client-side fetches, NEXT_PUBLIC_API_URL)
```

- **Code:** `/home/ubuntu/apps/ai-blogging-frontend`, a clone of `master`. Production env is in `.env.local` in the same directory, mode 600.
- **Build:** `next build` runs **on the VM**, followed by `next-sitemap` (postbuild). Pages are pre-rendered from the local API, so the API must be up during the build.
- **pm2:** the app is `web`, starts on boot, with logs in `~/.pm2/logs/web-*.log`.

## Deploy tooling (outside this repo)

The deploy scripts live in **`~/Desktop/Blog/oracle-deploy/`** next to the two repos, not in git,
because they hold Oracle account IDs. See `oracle-deploy/README.md` and the backend's
`DEPLOYMENT.md`. SSH: `ssh -i ~/.ssh/oracle_blog ubuntu@80.225.238.85`. The private key exists only on
the maintainer's Mac.

## Deploying a change

1. Merge your branch into `master` and push it. **The server always builds `origin/master`.**
2. Deploy. The build takes about 2 minutes on the VM:

   ```bash
   cd ~/Desktop/Blog/oracle-deploy
   ./server/deploy.sh frontend              # site only; also re-uploads .env.local
   ./server/deploy.sh frontend --keep-env   # code only
   ./server/deploy.sh                       # backend + frontend
   ```
3. Verify:

   ```bash
   curl -I https://techsahi.com/                  # 200
   curl -I https://techsahi.com/sitemap.xml       # 200
   ```

   Open a post page and check that the cover image loads.

`pm2 startOrReload` swaps in the new build. There's a brief restart, a second or two.

## Environment variables

`deploy.sh` builds the server's `.env.local` from **your local `.env.local`** and replaces these keys:

| Key | Production value | Notes |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | `https://api.techsahi.com` | Browser-side API calls. **Baked in at build time** |
| `API_INTERNAL_URL` | `http://127.0.0.1:4000` | Server-side fetches stay on the VM |
| `AUTH_URL` / `NEXTAUTH_URL` | `https://techsahi.com` | Auth.js base URL, which sets the OAuth callback |
| `AUTH_TRUST_HOST` | `true` | Behind the Nginx proxy |
| `NEXT_PUBLIC_SITE_URL` | `https://techsahi.com` | Canonical URLs, sitemap, robots |

Everything else is copied as-is from the local file, without printing values:
- `AUTH_SECRET`
- `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET`
- `REVALIDATE_SECRET`
- `NEXT_PUBLIC_SITE_NAME`, `NEXT_PUBLIC_GA_ID`, `NEXT_PUBLIC_ADSENSE_CLIENT`

Rules:
- **`NEXT_PUBLIC_*` values are compiled into the bundle.** Changing one requires a rebuild (`./server/deploy.sh frontend`), not just a restart.
- `REVALIDATE_SECRET` **must equal** the backend's. Otherwise published posts won't refresh on the site, and SSR requests lose the rate-limit bypass (`x-internal-key`).
- **Never commit `.env.local`.** This repo is public.

## Google sign-in

The Google OAuth client (the same client ID as the backend's `GOOGLE_CLIENT_ID`) must list:

- **Authorized JavaScript origin:** `https://techsahi.com`
- **Authorized redirect URI:** `https://techsahi.com/api/auth/callback/google`

Keep the `http://localhost:3000` entries for development. A `redirect_uri_mismatch` error from
Google means these are missing or still propagating, which can take a few minutes.

## Images

`next/image` optimizes on the VM. Any new remote image host must be added to `images.remotePatterns`
in `next.config.ts` and then redeployed. Otherwise `/_next/image` returns 400. The first request per
size is slower because it's resized and then cached.

## Operations

```bash
ssh -i ~/.ssh/oracle_blog ubuntu@80.225.238.85
pm2 status
pm2 logs web --lines 200
pm2 restart web
```

### Rollback

```bash
ssh -i ~/.ssh/oracle_blog ubuntu@80.225.238.85
cd ~/apps/ai-blogging-frontend
git log --oneline -10            # pick the last good commit
git checkout <sha>
npm ci && npm run build
pm2 reload web
```

The next `deploy.sh` returns to `origin/master`, so revert the bad commit on `master` too.

## Troubleshooting

| Symptom | Check |
|---|---|
| 502 Bad Gateway on the site | `pm2 status` / `pm2 logs web`. Did the build fail? Re-run `deploy.sh frontend` and read the build output |
| Build fails with fetch errors | The API must be up during the build: `curl localhost:4000/health` on the VM |
| Pages show old content after publishing | `REVALIDATE_SECRET` mismatch, or `FRONTEND_URL` in the backend env is wrong |
| Browser calls go to `localhost:4000` | `NEXT_PUBLIC_API_URL` wasn't set at build time. Redeploy the frontend |
| Google sign-in `redirect_uri_mismatch` | Add the origin and redirect URI above to the OAuth client |
| Google sign-in returns to login with an error | Backend `/auth/google` rejected the token. Check `pm2 logs api` and that the client IDs match |
| Image 400 from `/_next/image` | Host is missing from `images.remotePatterns` |

## Changing the domain

1. Point `@` and `api` A records at the VM's IP, and `www` as a CNAME to the bare domain. Reserve the IP in Oracle first.
2. In `oracle-deploy/server/deploy.sh`, set `DOMAIN` (and `LEGACY_DOMAIN` to the old one, so it redirects).
3. Run `./server/deploy.sh`. It rebuilds with the new URLs and requests a new certificate.
4. Replace the Google OAuth origin and redirect URI with the new domain.

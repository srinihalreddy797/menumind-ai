# Deploying MenuMind for free

Deploying puts the app on public HTTPS addresses, which phones need for the **camera** (QR scanning, dish photos) and **microphone** (voice), and so printed QR codes work from any phone.

| Part | Host (free tier) | Why |
| --- | --- | --- |
| Backend (FastAPI + embeddings) | **Hugging Face Spaces**, Docker SDK | Free CPU Space with 16 GB RAM: enough for PyTorch and the MiniLM model |
| Frontend (Next.js) | **Vercel** Hobby plan | First-class Next.js hosting, HTTPS, preview deploys |

> **Status:** these steps are prepared but have not been run. Docker wasn't available on the development machine, so the `backend/Dockerfile` build is untested. Expect to fix small issues on the first deploy.

## 1. Backend on Hugging Face Spaces

1. Create a free account at huggingface.co → **New Space** → SDK **Docker** → template **Blank** → hardware **CPU basic (free)**.
2. Add the backend files to the Space repository: everything inside `backend/` at the **root** of the Space, including `Dockerfile` and `.dockerignore`. Do **not** upload `backend/.env`; `.dockerignore` also excludes it as a safety net.
3. The Space's `README.md` must start with this front matter so Spaces knows the port:

   ```yaml
   ---
   title: MenuMind API
   sdk: docker
   app_port: 7860
   ---
   ```

4. **Settings → Variables and secrets.** Add as **secrets** (never commit them):
   - `GEMINI_API_KEY`: your key from Google AI Studio.

   Add as variables:
   - `CORS_ORIGINS`: `https://<your-app>.vercel.app` (add custom domains comma-separated).
   - Optional: `GEMINI_MODEL`, `GEMINI_THINKING_LEVEL`, `GEMINI_TIMEOUT_SECONDS`.
5. Wait for the build, then open `https://<user>-<space>.hf.space/health`. You should see `{"status":"ok",...}`.

**Free-tier behaviour to expect**
- The Space **sleeps after inactivity**; the first request afterwards takes a while to wake it.
- The disk is **ephemeral**: `data/orders.json` and the ChromaDB index reset on restart. The index rebuilds itself from `menu.json`; orders are lost. Use a database before relying on orders.

## 2. Frontend on Vercel

1. Push the repository to GitHub (keep `.env` files out; the root `.gitignore` already excludes them and `orders.json`).
2. vercel.com → **Add New Project** → import the repo.
3. **Root Directory:** `menumind-github/frontend-next`. Framework: Next.js (auto-detected). Vercel detects pnpm from `pnpm-lock.yaml`.
4. **Environment variables:**
   - `NEXT_PUBLIC_MENUMIND_API_URL` = `https://<user>-<space>.hf.space`
   - `NEXT_PUBLIC_SITE_URL` = `https://<your-app>.vercel.app` (used inside printed QR codes)
5. Deploy, then put the Vercel URL into the Space's `CORS_ORIGINS` (step 1.4) if you haven't already.

## 3. After deploying

- Open `https://<your-app>.vercel.app/qr`. The "points to localhost" warning should be gone. Print a code and scan it with a phone camera.
- On a phone: try voice on the **Ask** tab, the in-app scanner on `/scan`, and **Identify a dish by photo**.
- If the browser shows CORS errors, check that `CORS_ORIGINS` exactly matches the site origin (scheme + host, no trailing slash).

## Cost

Both tiers are free. The only metered dependency is Gemini; the free tier allows roughly 20 requests per day per Google Cloud project. Without billing enabled, going over the limit simply shows users a "usage limit reached" message.

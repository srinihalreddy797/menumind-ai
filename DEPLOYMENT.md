# Deploying MenuMind for free

Deploying puts the app on public HTTPS addresses, which phones need for the **camera** (QR scanning, dish photos) and **microphone** (voice), and so printed QR codes work from any phone. Everything below uses **free plans with no payment method**.

| Part | Host (free plan) | Notes |
| --- | --- | --- |
| Backend (FastAPI) | **Render**, free web service, via `render.yaml` | 512 MB RAM, 0.1 CPU. MenuMind uses ~250 MB because embeddings run on ONNX Runtime instead of PyTorch. Sleeps after 15 min without traffic; the next request wakes it in about a minute. |
| Frontend (Next.js) | **Vercel**, Hobby plan | HTTPS and automatic deploys from GitHub |

> Hugging Face Docker Spaces were the original plan, but running them on free CPU now requires a paid PRO subscription, so they're not used.

## 1. Backend on Render

1. Sign up at https://dashboard.render.com/register (signing in with GitHub is easiest). You don't need to add a payment method. Without one, Render **suspends** free services when a free limit runs out instead of charging.
2. **New → Blueprint** → connect GitHub → choose the `menumind-ai` repository. Render reads `render.yaml` and proposes one **free** web service, `menumind-api`.
3. When asked for `GEMINI_API_KEY`, paste your key from Google AI Studio. It's stored as a secret on Render and never in the repository.
4. **Apply / Deploy.** The first build installs dependencies and downloads the embedding model (a few minutes).
5. Open `https://<service>.onrender.com/health`. You should see `{"status":"ok",...}`.

`render.yaml` sets `CORS_ORIGINS` to `https://menumind-srinihal.vercel.app`. If Vercel gives your site a different address, update that variable in Render (**Environment** tab) to match exactly (scheme + host, no trailing slash).

**Free-plan behaviour**
- **Cold starts:** after 15 idle minutes, the first request takes about a minute while the service wakes.
- **Ephemeral disk:** `data/orders.json` and the search index reset on restarts, redeploys and spin-downs. The index rebuilds itself from `menu.json`; orders are lost. Use a database before relying on orders.
- **Monthly allowance:** 750 free instance hours per month, enough for one always-on service.

## 2. Frontend on Vercel

1. Sign up at https://vercel.com/signup with GitHub and choose the **Hobby** (free) plan.
2. **Add New → Project** → import `menumind-ai`.
3. **Root Directory:** `menumind-github/frontend-next`. Framework preset: Next.js (auto-detected).
4. **Environment variables:**
   - `NEXT_PUBLIC_MENUMIND_API_URL` = `https://<service>.onrender.com` (from step 1.5, no trailing slash)
   - `NEXT_PUBLIC_SITE_URL` = your Vercel address, e.g. `https://menumind-srinihal.vercel.app` (used inside printed QR codes)
5. **Deploy.** If the final address differs from what you entered, update `NEXT_PUBLIC_SITE_URL` (and Render's `CORS_ORIGINS`) and redeploy.

## 3. Check it on a phone

- `/qr`: the "points to localhost" warning should be gone. Print a code and scan it with the phone's camera app.
- **Ask** tab: tap the mic (Chrome, Edge or Safari).
- **Menu → Identify a dish by photo**: try a real food photo.

## Cost

Render Free, Vercel Hobby and GitHub are $0. Gemini stays on its free tier (about 20 requests/day per Google Cloud project). Without billing enabled, going over shows users a "usage limit reached" message; nothing is charged.

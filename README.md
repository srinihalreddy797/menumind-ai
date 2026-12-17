# MenuMind AI

An AI dining companion for restaurants. Guests scan the QR code on their table, browse the menu, ask questions by **text or voice**, identify a dish **from a photo**, and build an **order**. Every answer is grounded in that restaurant's real menu data, and MenuMind says so when the menu doesn't have the answer.

Built with **Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 · Framer Motion** on the front end and **FastAPI · Gemini · ChromaDB · MiniLM embeddings on ONNX Runtime (RAG)** on the back end. Runs entirely on free tiers (Render + Vercel).

### Live demo

**▶ [menumind-srinihal.vercel.app](https://menumind-srinihal.vercel.app)**: try *Explore restaurants*, open a menu, or ask "Which dishes are vegetarian under ₹300?"

- API: [menumind-api-m33s.onrender.com/health](https://menumind-api-m33s.onrender.com/health) ([interactive docs](https://menumind-api-m33s.onrender.com/docs))
- Hosted on free plans: the backend sleeps after 15 idle minutes, so the **first request can take up to a minute** while it wakes. AI answers use Gemini's free tier, which allows a limited number of requests per day.

---

## What it does

| Feature | How it works | Status |
| --- | --- | --- |
| **QR table check-in** | Each table's QR code is a link (`/r/<restaurant>?table=7`) that phone cameras open directly. An in-app scanner uses the browser's `BarcodeDetector`, falling back to `jsQR`. Every code is validated against the backend. Staff print codes at `/qr`. | Working |
| **Smart menu** | Search across names, descriptions and ingredients; filter by category, veg/non-veg, spice band and allergens to avoid. Filters live in the URL. Filter options are generated from the actual menu. | Working |
| **Dish pages** | Ingredients, allergens (with honest "none listed ≠ allergen-free" wording), spice, calories, and "you might also like" based on real shared ingredients/categories. | Working |
| **AI chat** | RAG over the restaurant's dishes with Gemini tool calling. Conversation history, follow-ups ("which one is cheapest?"), stop/retry, per-restaurant sessions. | Working |
| **Voice assistant** | Browser speech recognition → the same chat pipeline → spoken reply. Live mic waveform, barge-in, mute, clear errors, text fallback. | Working (browser speech) |
| **Dish lens** | Photo → Gemini vision, constrained by a JSON schema so the answer can only be one of *this restaurant's* dish IDs or `none`. Confidence levels and look-alike warnings. | Working; accuracy on real food photos not yet benchmarked |
| **Ordering** | Cart per restaurant, table number from the QR scan, notes. The backend re-prices every order from the menu and records it with an order number. | Records orders; **no kitchen display or payment** |

## Architecture

```text
 Phone / browser                         FastAPI backend (Python)
 ───────────────                         ────────────────────────
 Next.js app (React Server Components)
   /r/[restaurant]           ──GET──▶    /restaurants, /restaurants/{id}/menu, /dishes/{id}
   /r/[restaurant]/chat      ──POST─▶    /chat ──▶ deterministic menu filters ──(no match)──▶
     └ voice: Web Speech API                     ChromaDB + MiniLM retrieval ─▶ Gemini (tool calls:
       (recognition + synthesis)                 search_menu, filter_menu, get_dish_details,
                                                 recommend_dishes) ─▶ answer cache
   /r/[restaurant]/identify  ──POST─▶    /vision/identify ──▶ Gemini vision (JSON schema: dish ID ∈ menu ∪ {none})
   /r/[restaurant]/order     ──POST─▶    /orders ──▶ priced from menu.json ──▶ data/orders.json
   /scan, /qr (QR in-browser)

 API keys live only in backend/.env. The browser never sees them.
```

### Design decisions worth knowing

- **Grounding over fluency.** Structured questions (vegetarian, under ₹300, no dairy, mild, "tell me about X", follow-ups) are answered **deterministically** from menu data in ~0.3 s with no LLM call. Only open-ended questions reach Gemini, whose prompt forbids inventing dishes, prices, ingredients or allergens.
- **The model can't name a dish that doesn't exist.** Vision answers are constrained by a JSON-schema `enum` of the restaurant's dish IDs, then re-validated server-side.
- **The server owns prices.** Orders send only dish IDs and quantities; prices sent by a client are ignored.
- **Fits free hosting.** Embeddings run all-MiniLM-L6-v2 on ONNX Runtime (bundled with ChromaDB) instead of PyTorch: identical vectors (cosine 1.0), about half the memory (~250 MB vs ~505 MB), so the API fits Render's free 512 MB instance.
- **Bounded AI latency.** Gemini runs at minimal thinking level (a tool-using turn dropped from ~50 s to ~5 s), a 20 s per-attempt timeout, and one retry for 5xx only. Rate-limit (429) responses fail fast with a clear message instead of the SDK sleeping on `Retry-After` for minutes.
- **Free-tier aware.** Identical questions and photos are served from an in-memory cache (1 h TTL) so demos don't burn the daily Gemini quota.
- **Swappable voice.** `lib/voice/types.ts` defines `SpeechInput`/`SpeechOutput`; the browser implementation can be replaced by a streaming voice provider without UI changes.
- **Honest UI copy.** Allergen notes call out cross-contamination; orders say "recorded, not sent to the kitchen"; previews are labelled as previews.

## Repository layout

```text
backend/                 FastAPI app
  main.py, routes.py     app + HTTP routes
  rag.py                 retrieval, deterministic answers, Gemini tool calling, answer cache
  tools.py               menu data access and filters
  vision.py              dish photo identification
  orders.py              order validation, pricing, storage
  data/menu.json         menu data (flat list; restaurant_id + dish_id identify a dish)
  tests/                 pytest suite (no network, no real Gemini calls)
  Dockerfile             optional container image (Render uses render.yaml instead)
menumind-github/
  frontend-next/         Next.js app
    app/                 routes (App Router)
    components/          UI by feature: chat, voice, menu, order, scan, qr, vision, layout, ui
    hooks/               useChat, useVoiceAssistant, useMicLevel, useTableNumber
    lib/                 API client, domain logic (menu, filters, cart, qr, speech), types
    tests/               unit tests (Node's built-in test runner)
  _archive/              the original Vite chat UI, kept for reference only
render.yaml              Render Blueprint for the backend (free plan)
DEPLOYMENT.md            free hosting guide (Render + Vercel)
```

## Running locally

**Requirements:** Python 3.11+ (developed on 3.13), Node.js 22.18+ (developed on 24; the unit tests use Node's built-in TypeScript support), pnpm, and a [Gemini API key](https://aistudio.google.com/apikey) (the free tier is enough).

### Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate            # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
copy .env.example .env            # macOS/Linux: cp .env.example .env, then add GEMINI_API_KEY
uvicorn main:app --reload         # http://localhost:8000/docs
```

The first request that needs semantic search downloads the MiniLM embedding model (ONNX, ~80 MB) once. No PyTorch is needed; the API uses about 250 MB of RAM.

### Frontend

```bash
cd menumind-github/frontend-next
pnpm install
pnpm dev                          # http://localhost:3000
```

Optional `.env.local` (see `.env.example`): `NEXT_PUBLIC_MENUMIND_API_URL` (defaults to `http://localhost:8000`) and `NEXT_PUBLIC_SITE_URL` (the public address printed into table QR codes).

Voice needs Chrome, Edge or Safari. Camera and microphone need `localhost` or HTTPS.

### Configuration (`backend/.env`)

| Variable | Default | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | none | Required for open-ended chat and photo identification |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | Model for chat and vision |
| `GEMINI_THINKING_LEVEL` | `minimal` | `minimal` \| `low` \| `medium` \| `high`; higher is slower |
| `GEMINI_TIMEOUT_SECONDS` | `20` | Per-attempt timeout for each Gemini call |
| `GEMINI_MAX_RETRIES` | `1` | Extra attempts for transient 5xx errors (never for 429) |
| `CORS_ORIGINS` | localhost:3000/5173 | Comma-separated web app origins allowed to call the API |
| `MENU_PATH` | `data/menu.json` | Menu data file |
| `EMBEDDING_BACKEND` | `onnx` | `onnx` (no PyTorch) or `sentence-transformers` (install it separately) |
| `EMBEDDING_CACHE_DIR` | none | Where to store the downloaded ONNX model (relative to `backend/`) |

### Restaurant dish photos and portions

Guests judge quantity from a photo, so a restaurant can add **its own photo of each dish as served** and an optional portion note. Both are free: the photos are plain files deployed with the backend.

1. Put the photo (JPG, PNG, WebP or AVIF) in `backend/data/restaurants/<restaurant_id>/dishes/`, for example `restaurant_101/dishes/masala-dosa.jpg`.
2. In `backend/data/menu.json`, set that dish's fields:

   ```json
   "image_url": "/media/restaurant_101/dishes/masala-dosa.jpg",
   "portion": "Serves 1 · one large dosa with 2 chutneys and sambar"
   ```

3. Restart the backend. The dish now shows the photo labelled **Restaurant's photo** with "this is how the dish is actually served", and the portion appears on the dish page and in the assistant's answers.

Dishes without their own photo keep an **Illustrative photo** with a note that the real portion may look different, and "Portion: Not listed". SVG drawings are never treated as a real serving.

### Chat companion animation (Rive)

The full chat page (`/r/<restaurant>/chat`) has an optional animated companion slot beside the conversation, played with the official Rive runtime (`@rive-app/react-canvas`). No animation ships with the project: the slot renders nothing until you add a file.

1. Create your animation in the Rive editor and export it as `menumind-github/frontend-next/public/stormbreaker.riv`. You need the rights to whatever artwork you use.
2. In the file, name things exactly as follows (case-sensitive; also listed in `components/companion/riveContract.ts`):
   - State machine **`Companion`**
   - Boolean input **`hover`**: true while the pointer is over the companion
   - Boolean input **`listening`**: true while the chat's voice mode is listening
   - Trigger input **`respond`**: fired once each time an answer arrives
   Inputs you leave out are skipped. If the state machine is missing or misnamed, the file's default animation plays and the browser console says which state machines it found.
3. Restart the frontend (`pnpm start` only serves files that were in `public/` when it started).

It appears only on screens 1280 px and wider, in the margin beside the chat, and never covers the messages, the input or the voice controls; on smaller screens nothing is downloaded. It pauses off screen and in background tabs, and with reduced motion it shows a still frame with no entrance. The Rive engine (`rive.wasm`) is served from `public/rive/2.54.0/` rather than a CDN; re-copy it from `node_modules/@rive-app/canvas` when upgrading the runtime.

## Tests

```bash
cd backend && pip install -r requirements-dev.txt && python -m pytest       # 52 tests
cd menumind-github/frontend-next && pnpm test                               # 41 tests
cd menumind-github/frontend-next && pnpm build                              # type-check + production build
```

The backend suite blocks real Gemini calls (any attempt fails the test) and writes orders to a temp file. It covers spice/diet filtering, deterministic RAG answers and follow-ups, the answer cache, rate-limit messaging, order pricing/validation/concurrency, vision input validation and model-answer sanitisation, and the HTTP contract. Frontend tests cover menu filters and URL round-trips, cart logic, QR parsing, speech formatting and chat suggestions and which dish photos count as the restaurant's own, using the real `menu.json`.

The flows were also exercised end to end in headless Edge during development (chat, voice with a scripted speech engine, camera scanning with a synthetic video feed, printing, photo identification, ordering).

## API

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/health` | Liveness |
| GET | `/restaurants`, `/restaurants/{id}`, `/restaurants/{id}/menu`, `/restaurants/{id}/dishes/{dish_id}` | Menu data |
| POST | `/chat` | `{message, restaurant_id, history}` → `{reply}` |
| POST | `/vision/identify` | `{restaurant_id, image_base64}` (JPEG/PNG/WebP, ≤ 5 MB) → match or `null` with confidence and what was seen |
| POST | `/orders` | `{restaurant_id, items: [{dish_id, quantity}], table?, note?}` → recorded order (201) |
| GET | `/orders/{order_id}` | One recorded order |

Interactive docs at `/docs` when the backend is running.

## Known limitations

- **Gemini free tier:** about 20 requests/day per Google Cloud project. Each open-ended chat answer uses up to 2; each new photo uses 1. Deterministic answers and cached repeats use none. When the limit is hit, users see a clear message.
- **Orders are recorded, not fulfilled:** there is no staff/kitchen view, status updates or payment. On hosts with ephemeral disks (including Render's free plan), `orders.json` resets on restart.
- **Browser speech** quality and language support vary by browser and device; Chrome/Edge send audio to their vendor's speech service. Firefox has no speech recognition.
- **Dish images:** the bundled data has only placeholder illustrations, so the UI uses typographic artwork instead of photos.
- **Vision accuracy** on real photos of menu dishes hasn't been benchmarked (the off-menu and multi-dish cases behave correctly).
- **Sample data:** two restaurants, eight dishes. Restaurant records (name only) are derived from the menu file.

## Roadmap ideas

Staff order dashboard and status updates · streaming chat responses · a realtime voice provider behind the existing voice interface · per-restaurant FAQs and opening hours · real dish photography · a persistent database for orders.

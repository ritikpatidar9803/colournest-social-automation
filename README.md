# ColourNest Social Media Automation System

Fully automated content generation, branded creative rendering, IST scheduling, and official API publishing for **ColourNest** ([www.colournest.in](https://www.colournest.in)) — targeting Indian parents of children aged 2–6 years.

## Architecture

- **Backend**: Node.js + Express (`backend/`)
- **Database**: MongoDB Atlas via Mongoose (`backend/src/models/`)
- **Scheduler**: `node-cron` locked to `Asia/Kolkata` (IST) (`backend/src/services/schedulerService.js`)
- **AI Text**: Configurable via `AI_PROVIDER` (`gemini`, `groq`, `openrouter`, `openai`, `ollama`)
- **Image Generation + Branded Compositor**: Configurable via `IMAGE_PROVIDER` (`huggingface`, `gemini`, `together`, `openai`) + `sharp` SVG compositor for exact `1080x1350` (Instagram), `1200x1200` (Facebook), and `1000x1500` (Pinterest) creatives with `ColourNest` & `www.colournest.in` branding.
- **Official Publishing APIs**:
  - **Meta Graph API v21.0**: Facebook Page `/photos` + Instagram Business two-step `/media` & `/media_publish` (single & carousel)
  - **Pinterest API v5**: `/v5/pins` + `/v5/boards` + OAuth2 token refresh
- **Frontend**: React + Vite Admin Dashboard (`frontend/`)

---

## 1. Local Setup

### Backend
```bash
cd backend
cp .env.example .env
# Fill in MONGODB_URI, JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD, AI_API_KEY, IMAGE_API_KEY, Meta & Pinterest credentials
npm install
npm run dev
```

### Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
Open `http://localhost:5173` and sign in with your admin credentials (or create the initial admin account on the login screen if `ADMIN_EMAIL` wasn't bootstrapped).

---

## 2. Required Official API Credentials & Permissions

### A. Meta Graph API (Facebook Page + Instagram Business)
1. Convert your Instagram account to a **Business** or **Creator** account and link it to your **ColourNest Facebook Page**.
2. Create a Meta App at [developers.facebook.com](https://developers.facebook.com/) (App Type: **Business**).
3. Request / grant permissions:
   - `pages_show_list`
   - `pages_read_engagement`
   - `pages_manage_posts`
   - `instagram_basic`
   - `instagram_content_publish`
4. Generate a **Long-Lived Page Access Token** (60-day or System User never-expiring token in Meta Business Manager).
5. Set in `backend/.env`:
   - `META_PAGE_ID`
   - `META_PAGE_ACCESS_TOKEN`
   - `META_IG_USER_ID` (your Instagram Business Account ID)
   - `META_APP_ID` & `META_APP_SECRET` (optional, enables token expiry diagnostics in Settings)
6. **Important**: Meta Graph API requires a **public HTTPS image URL** (`PUBLIC_BASE_URL=https://...` or `IMGBB_API_KEY=...`). Publishing from `http://localhost` without `IMGBB_API_KEY` or an HTTPS tunnel will fail with `INVALID_MEDIA_URL`.

### B. Pinterest API v5
1. Create an app in the [Pinterest Developer Portal](https://developers.pinterest.com/).
2. Request OAuth 2.0 scopes: `pins:read`, `pins:write`, `boards:read`, `boards:write`, `user_accounts:read`.
3. Set in `backend/.env`:
   - `PINTEREST_ACCESS_TOKEN`
   - `PINTEREST_DEFAULT_BOARD_ID` (you can inspect your board IDs in **Schedule & APIs -> Test Meta & Pinterest APIs**)
   - Optional auto-refresh: `PINTEREST_REFRESH_TOKEN`, `PINTEREST_CLIENT_ID`, `PINTEREST_CLIENT_SECRET`

---

## 3. Cost Optimization (Free-Tier Friendly Stack)
- **Database**: MongoDB Atlas M0 Free Tier (512 MB).
- **Frontend Hosting**: Vercel Free Hobby Tier.
- **Backend Hosting**: Render Free Web Service / Railway / Fly.io (note: if using Render Free Tier with ephemeral disk, set `IMGBB_API_KEY` so generated images are hosted permanently on free ImgBB).
- **AI Text**: Google Gemini (`gemini-2.5-flash`) or Groq (`llama-3.3-70b-versatile`) offer free tiers with rate limits; switchable via `AI_PROVIDER`.
- **Image Generation**: Hugging Face Inference (`black-forest-labs/FLUX.1-schnell`) or Together AI (`FLUX.1-schnell-Free`); switchable via `IMAGE_PROVIDER`. Note that free-tier providers have daily/monthly rate limits and may require a paid plan as volume grows.

---

## 4. Deployment

### Frontend (Vercel)
1. Push repository to GitHub.
2. Import `frontend/` directory in Vercel.
3. Set environment variable: `VITE_API_BASE_URL=https://your-backend-domain.com`.
4. Deploy.

### Backend (Render / Railway / VPS)
1. Deploy `backend/` as a Node.js Web Service (`npm start`).
2. Set `PUBLIC_BASE_URL=https://your-backend-domain.com` and `FRONTEND_URL=https://your-vercel-app.vercel.app`.
3. Add all `.env` variables in the hosting dashboard.

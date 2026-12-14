# Deploying Food Reels

Frontend → **Vercel**. Backend → **Render** (or Railway). The backend is a long-running
Express server and uploads videos through itself, which doesn't fit Vercel's 4.5 MB
serverless request limit.

## 1. MongoDB Atlas
In **Network Access**, allow `0.0.0.0/0` (hosting platforms don't have fixed IPs).

## 2. Backend on Render
1. New → **Web Service** → connect this repo.
2. **Root Directory:** `backend` · **Build Command:** `npm install` · **Start Command:** `npm start`
3. Environment variables (see `backend/.env.example`):
   - `MONGODB_URI`, `JWT_TOKEN`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
   - `NODE_ENV=production`
   - `CLIENT_URL=https://<your-app>.vercel.app` (fill in after step 3; comma-separate several URLs)
4. Deploy and note the URL, e.g. `https://food-reels-api.onrender.com`.
   Opening it should show `hello world`.

## 3. Frontend on Vercel
1. New Project → import this repo.
2. **Root Directory:** `frontend` (Vercel detects Vite; build `npm run build`, output `dist`).
3. Environment variable: `VITE_API_URL=https://food-reels-api.onrender.com` (no trailing slash).
4. Deploy. Then put the Vercel URL into the backend's `CLIENT_URL` and redeploy the backend.

`frontend/vercel.json` sends every path to `index.html` so links like `/user/login` work on refresh.

## Notes
- **Safari / strict privacy modes** block cookies from a different site, so logins may not stick
  when the frontend (`*.vercel.app`) and backend (`*.onrender.com`) are on different domains.
  The reliable fix is a custom domain for both, e.g. `foodreels.com` (Vercel) and
  `api.foodreels.com` (Render): same site, so the cookie is first-party.
- Render's free tier sleeps after inactivity; the first request afterwards takes ~30–60 s.
- Changing `VITE_API_URL` requires a Vercel redeploy (it is baked in at build time).

## Local development (unchanged)
```bash
cd backend && npm install && npm start      # http://localhost:3000 (needs backend/.env)
cd frontend && npm install && npm run dev   # http://localhost:5173
```

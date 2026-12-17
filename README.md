# Keepsake Scrapbook — Couple Memory & Date Night App 💕

A cozy, interactive digital scrapbook, **Love Map**, **Photo Booth**, **Bucket List**, and **Date Roulette** built for couples to host privately for free.

## ✨ What's Included
- **Corkboard Scrapbook:** Pin Polaroid date cards with multiple photos, captions, hidden scratch-off love notes, Spotify song links, and custom wallpapers.
- **Interactive Love Map:** Plot every date spot (including multi-stop dates with connecting route lines!) on an interactive map.
- **Private Social Card Export:** Export any date card as a 1080p Instagram Story, Post, or Polaroid collage with zero website links included.
- **Photo Booth & Date Wrapped:** Create 3- or 4-photo vintage filmstrips and watch an animated movie recap of your memories.
- **Seasonal & Yearly Editions:** Automatic December winter/holiday accents and fresh yearly boards.

---

## 🚀 Host Your Own in 5 Minutes (Free)

**[✨ Try the Live Interactive Demo →](https://keepsakes-demo.vercel.app)**

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fkeepsake-scrapbook%2Fkeepsake-template)

### 1. Deploy the Website (Vercel or Netlify)
1. Click **Deploy with Vercel** above (or import this repo into [Vercel](https://vercel.com) / [Netlify](https://netlify.com) with framework preset **Vite**, build command `npm run build`, output directory `dist`).
2. Open your new site URL — the **First-Time Setup Wizard** will greet you!

### 2. Connect Free Cloud Sync (Required for Multi-Device Sync)
1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** → paste the contents of [`supabase_setup.sql`](./supabase_setup.sql) → click **Run**.
3. Copy your **Project URL** from **Project Settings → Data API** and your **Anon / Publishable Key** from **Project Settings → API Keys**.
4. Paste them into the **Setup Wizard** (or **Settings** inside the app), or set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in your hosting environment variables (see `.env.example`).

---

## 🛠️ Local Development

```bash
npm install
npm run dev
```

During first-time setup, you’ll create your own **8+ character secret passphrase** (stored as a SHA-256 hash) and can optionally enable **Private Mode** to lock viewing too. If you click **Explore Demo**, the board stays in read-only mode until setup is completed.

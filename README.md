# Shah's Client Portal

## Deploy to Vercel (Free) — Step by Step

### 1. Install Node.js
Download from https://nodejs.org (LTS version)

### 2. Install dependencies
```bash
npm install
```

### 3. Test locally (optional)
```bash
cp .env.example .env.local
# Edit .env.local and add your Anthropic API key
npm run dev
# Open http://localhost:5173
```

### 4. Push to GitHub
1. Go to https://github.com/new — create a new repo called `shah-portal`
2. In this folder, run:
```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/shah-portal.git
git push -u origin main
```

### 5. Deploy on Vercel
1. Go to https://vercel.com and sign up (free) with your GitHub account
2. Click **"Add New Project"**
3. Import your `shah-portal` repo
4. Click **"Deploy"** — Vercel auto-detects Vite ✅

### 6. Add your Anthropic API key (for AI transcript feature)
1. In Vercel dashboard → your project → **Settings → Environment Variables**
2. Add:
   - **Name:** `ANTHROPIC_API_KEY`
   - **Value:** your key from https://console.anthropic.com
3. Click **Save** then go to **Deployments → Redeploy**

### Done!
Your portal is live at `https://shah-portal.vercel.app` (or similar)

---

## Project Structure
```
shah-portal/
├── api/
│   └── extract-tasks.js   ← Secure serverless function (holds API key)
├── src/
│   ├── main.jsx            ← React entry point
│   └── App.jsx             ← Full portal app
├── public/
│   └── favicon.svg
├── index.html
├── vite.config.js
├── vercel.json
└── package.json
```

## Local dev with AI feature
Install Vercel CLI to run the serverless function locally:
```bash
npm i -g vercel
vercel dev   # instead of npm run dev
```

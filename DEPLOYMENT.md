# Deployment Guide

This game uses a split deployment architecture:
- **Frontend:** Vercel (static HTML/CSS/JS)
- **Backend:** Railway (WebSocket server)

---

## Prerequisites

1. Install the Railway CLI:
```bash
npm install -g @railway/cli
```

2. Install Vercel CLI:
```bash
npm install -g vercel
```

3. Create accounts:
   - Railway: https://railway.app/
   - Vercel: https://vercel.com/

---

## Part 1: Deploy Backend to Railway

### Step 1: Initialize Railway Project

```bash
cd /Users/kwanchanokroumsuk/murder-mystery
railway login
railway init
```

Select/create a Railway project when prompted.

### Step 2: Deploy

```bash
railway up
```

This will:
- Upload your code to Railway
- Install dependencies
- Start the server on Railway's infrastructure

### Step 3: Get Your Railway URL

```bash
railway domain
```

You'll see something like: `https://murder-mystery-server.up.railway.app`

**Copy this URL** — you'll need it for the frontend configuration.

### Step 4: Verify Deployment

Check your Railway logs:
```bash
railway logs
```

You should see:
```
Server running on port 3000
Production mode - Railway deployment
```

---

## Part 2: Configure Frontend

### Step 1: Update WebSocket URL

Edit `public/js/config.js`:

```javascript
const CONFIG = {
    // For local development
    WS_URL: 'ws://localhost:3001',

    // For production - replace with your Railway URL
    WS_URL: 'wss://YOUR_RAILWAY_URL.railway.app'
};
```

Replace `YOUR_RAILWAY_URL.railway.app` with your actual Railway domain.

**Important:** Change `https://` to `wss://` (WebSocket Secure).

### Step 2: Test Locally

```bash
npm start
```

Open http://localhost:8081 in multiple windows to verify the game works.

---

## Part 3: Deploy Frontend to Vercel

### Step 1: Deploy to Vercel

```bash
vercel login
vercel
```

Follow the prompts:
- Set the project name
- Link to existing project (or create new)
- Vercel will detect the `public/` directory automatically

### Step 2: Configure Production Domain

After deployment, Vercel will give you a URL like:
`https://murder-mystery.vercel.app`

You can also add a custom domain in Vercel settings.

### Step 3: Test Production

1. Open your Vercel URL
2. Open in multiple browser windows
3. Create/join a game
4. Verify WebSocket connection works

---

## Environment Variables Summary

### Railway (Backend)
No environment variables needed. The server automatically:
- Detects Railway via `process.env.PORT`
- Attaches WebSocket to HTTP server
- Uses Railway's built-in HTTPS/WSS

### Vercel (Frontend)
The WebSocket URL is hardcoded in `public/js/config.js`.

For better security, you could use Vercel environment variables:
1. Add to Vercel: `WS_URL=wss://your-app.railway.app`
2. Update `public/index.html` to inject it at build time

---

## Troubleshooting

### WebSocket Connection Fails

**Problem:** "Disconnected from server"

**Solutions:**
1. Check Railway logs: `railway logs`
2. Verify the URL in `config.js` uses `wss://` not `ws://` (production)
3. Check Railway is not in "suspended" state (free tier auto-suspends)
4. Verify CORS is enabled in server (already done)

### "Game not found" Error

**Problem:** Players can't join rooms

**Solutions:**
1. Check Railway logs to see if game state is being created
2. Verify all players use the same room code
3. Try refreshing all browser windows

### Messages Not Appearing

**Problem:** Chat messages don't show up

**Solutions:**
1. Open browser DevTools Console (F12) for errors
2. Check WebSocket connection is established
3. Verify Railway is not suspended

---

## File Structure for Deployment

```
murder-mystery/
├── public/              # Served by Vercel
│   ├── css/
│   ├── js/
│   │   ├── config.js    # UPDATE THIS with Railway URL
│   │   └── game.js
│   └── index.html
├── server/              # Deployed to Railway
│   └── index.js
├── data/                # Deployed to Railway
│   └── house-by-river.json
├── package.json         # Used by Railway
├── vercel.json         # Used by Vercel
└── railway.json        # Used by Railway
```

---

## Deployment Checklist

- [ ] Railway CLI installed
- [ ] Vercel CLI installed
- [ ] Backend deployed to Railway
- [ ] Railway URL copied
- [ ] `public/js/config.js` updated with Railway URL
- [ ] Local testing successful
- [ ] Frontend deployed to Vercel
- [ ] Production testing with multiple windows
- [ ] Railway monitors deployed (optional)
- [ ] Custom domain configured (optional)

---

## Updating After Deployment

### Backend Changes
```bash
railway up
```

### Frontend Changes
```bash
vercel --prod
```

---

## Cost Estimates

**Railway (Free Tier):**
- $5/month credit
- Sufficient for testing and light usage
- Auto-suspends after inactivity

**Vercel (Hobby Plan):**
- Free for personal projects
- 100GB bandwidth/month
- Sufficient for this game

---

## Monitoring (Optional)

### Railway Metrics
Add to `railway.json`:
```json
{
  "metrics": {
    "cpu": true,
    "memory": true
  }
}
```

View with: `railway metrics`

---

## Next Steps

After successful deployment:

1. **Playtest with friends** - Test real multiplayer behavior
2. **Add more scenarios** - Expand content in `data/`
3. **Set up monitoring** - Track usage and errors
4. **Custom domain** - Add professional domain name
5. **Analytics** - Track player engagement (optional)

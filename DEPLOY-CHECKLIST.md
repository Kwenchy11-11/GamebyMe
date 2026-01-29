# Deployment Checklist

Follow these steps to deploy your game to production.

## Pre-Deployment Checklist

- [ ] Have a Railway account (https://railway.app/)
- [ ] Have a Vercel account (https://vercel.com/)
- [ ] Railway CLI installed: `npm install -g @railway/cli`
- [ ] Vercel CLI installed: `npm install -g vercel`
- [ ] Game tested locally with 3+ players

---

## Phase 1: Deploy Backend to Railway

### Step 1: Login to Railway
```bash
cd /Users/kwanchanokroumsuk/murder-mystery
railway login
```
- [ ] Browser opens, login to Railway
- [ ] Terminal shows "Logged in as..."

### Step 2: Initialize Railway Project
```bash
railway init
```
- [ ] Select "Create new project" or choose existing
- [ ] Name your project (e.g., "murder-mystery-server")
- [ ] Confirm when asked

### Step 3: Deploy to Railway
```bash
railway up
```
- [ ] Code uploads to Railway
- [ ] Dependencies install
- [ ] Build completes successfully
- [ ] Service starts

### Step 4: Get Your Railway URL
```bash
railway domain
```
You'll see output like:
```
https://your-project-name.up.railway.app
```

- [ ] Copy your Railway URL (write it down): _________________________

### Step 5: Verify Backend is Running
```bash
railway logs
```

- [ ] You see: "Server running on port 3000"
- [ ] You see: "Production mode - Railway deployment"
- [ ] No error messages in logs

**Exit logs with Ctrl+C**

---

## Phase 2: Configure Frontend

### Step 1: Update WebSocket URL

Edit file: `public/js/config.js`

Find this line:
```javascript
CONFIG.WS_URL = 'wss://murder-mystery-server.up.railway.app';
```

Replace with your Railway URL:
```javascript
CONFIG.WS_URL = 'wss://YOUR_RAILWAY_URL.up.railway.app';
```

- [ ] File edited with your Railway URL
- [ ] URL uses `wss://` (not `ws://` or `https://`)

### Step 2: Test Locally (Optional but Recommended)
```bash
# Stop the local server if running (Ctrl+C)
npm start
```

- [ ] Open http://localhost:8081 in 3 browser windows
- [ ] Create/join a game
- [ ] Verify chat works
- [ ] Stop local server (Ctrl+C)

---

## Phase 3: Deploy Frontend to Vercel

### Step 1: Login to Vercel
```bash
vercel login
```
- [ ] Browser opens, login to Vercel
- [ ] Select your account/team

### Step 2: Deploy to Vercel
```bash
vercel
```

You'll be prompted:
- Set up and deploy? → **Y**
- Which scope? → Select your account
- Link to existing project? → **N**
- What's your project's name? → Enter name (e.g., "murder-mystery")
- In which directory is your code? → Press Enter (current directory)

- [ ] Vercel uploads files
- [ ] Build completes
- [ ] Preview URL shown

Copy your Vercel URL: _________________________

### Step 3: Deploy to Production
```bash
vercel --prod
```

- [ ] "Production" URL shown
- [ ] No errors during deployment

Your production URL: _________________________

---

## Phase 4: Test Production Deployment

### Step 1: Open Production Game
- [ ] Open your Vercel production URL in browser
- [ ] Game loads (join screen appears)

### Step 2: Multiplayer Test
- [ ] Open game in 3 separate browser windows (or use 3 devices)
- [ ] All 3 players can join successfully
- [ ] Roles are assigned (different for each player)
- [ ] Chat messages appear in all windows
- [ ] Voting works in both rounds
- [ ] Truth reveal shows correctly

### Step 3: Check for Errors
- [ ] Open browser DevTools (F12) in each window
- [ ] Console shows no red errors
- [ ] WebSocket connection established
- [ ] No "Disconnected" messages

---

## Phase 5: Final Configuration

### Step 1: Set Up Custom Domain (Optional)

**In Vercel Dashboard:**
1. Go to your project
2. Settings → Domains
3. Add your custom domain
4. Configure DNS per Vercel instructions

- [ ] Custom domain added
- [ ] DNS configured
- [ ] Game works on custom domain

### Step 2: Configure Railway Monitoring (Optional)

```bash
railway metrics
```

- [ ] Can view CPU/memory usage
- [ ] Set up alerts if needed

### Step 3: Document Your URLs

Save these somewhere safe:

- **Railway Backend:** _________________________
- **Vercel Frontend:** _________________________
- **Custom Domain** (if set up): _________________________

---

## Troubleshooting

### WebSocket Won't Connect

**Check:**
1. Railway service is not suspended (free tier auto-suspends)
   ```bash
   railway status
   ```
2. URL in `config.js` is correct
3. Using `wss://` not `ws://` for production

### Railway Service Suspended

**Fix:**
```bash
# Wake up your service
curl https://your-railway-url.up.railway.app
```

Or visit the URL in a browser.

### Can't Join Rooms

**Fix:**
1. Check Railway logs: `railway logs`
2. Refresh all browser windows
3. Create a new room with fresh code

---

## Maintenance

### Updating the Game

**Backend changes:**
```bash
railway up
```

**Frontend changes:**
```bash
vercel --prod
```

**Both:**
1. Run `railway up`
2. Run `vercel --prod`

### Monitoring Usage

**Railway:**
- Visit Railway dashboard
- Check metrics tab
- Monitor free tier usage ($5/month credit)

**Vercel:**
- Visit Vercel dashboard
- Check usage tab
- Monitor bandwidth (100GB/month free)

---

## Success Criteria

✅ **Deployment Complete When:**
- Railway backend is running
- Vercel frontend is accessible
- 3+ players can join a game
- All game features work (chat, voting, truth reveal)
- No errors in browser console
- WebSocket connection stable

---

## Next Steps After Deployment

1. **Share with friends** - Send the Vercel URL
2. **Collect feedback** - What works/doesn't work?
3. **Monitor Railway** - Check if service auto-suspends
4. **Add more scenarios** - Expand content in `data/`
5. **Consider analytics** - Track player engagement (optional)

---

## Emergency Rollback

If something breaks:

**Rollback frontend:**
```bash
vercel rollback
```

**Rollback backend:**
```bash
railway rollback
```

Or simply:
```bash
# Redeploy previous working version
railway up
vercel --prod
```

---

## Support

- **Railway Docs:** https://docs.railway.app/
- **Vercel Docs:** https://vercel.com/docs
- **WebSocket Issues:** Check browser DevTools Console

---

**Last Updated:** 2025-01-30
**Game Version:** 1.0.0

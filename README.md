# We Never Spoke of It Again

A text-based multiplayer murder mystery game about guilt, silence, and the things we don't speak of.

## Overview

3-5 players experience a 2-round narrative where one person is guilty, everyone has secrets, and no one is certain. Not a puzzle game — a story about psychological unease.

**Playtime:** 10-15 minutes per session

## Features

- **Asymmetric Roles:** Murderer, Witness, and Civilians with unique knowledge
- **Shared Narrative:** All players read story fragments together
- **Anonymous Whispers:** Send one private message per round
- **Silence Mechanics:** Speaking (or staying silent) is information itself
- **Tone Indicators:** Messages show hesitation and emotional state
- **Narrative Voting:** Vote for who feels unsafe, not who is guilty

## Quick Start

### Local Development

```bash
npm install
npm start
```

Open http://localhost:8081 in multiple browser windows to play.

### Deploy to Production

This game uses a split deployment:
- **Frontend → Vercel** (static files)
- **Backend → Railway** (WebSocket server)

See **[DEPLOYMENT.md](DEPLOYMENT.md)** for complete deployment instructions.

**Quick Deploy:**

```bash
# Deploy backend to Railway
railway up

# Copy your Railway URL, then update public/js/config.js

# Deploy frontend to Vercel
vercel
```

---
npm start
```

The server will start:
- HTTP server on http://localhost:8081
- WebSocket server on port 3001

### Play

1. Open http://localhost:8081 in multiple browser windows (one per player)
2. First player: Click "Create New Room"
3. Copy the room code
4. Other players: Enter the room code to join
5. When 3+ players have joined, click "Start Game"

## Game Flow

### Round Structure

Each round has 5 phases:

1. **Shared Story** (90 seconds)
   - All players read the same narrative
   - No typing allowed

2. **Silence** (30 seconds)
   - Players may speak or remain silent
   - The silence itself is meaningful

3. **Private Thoughts** (60 seconds)
   - Each player receives role-based information
   - No communication

4. **Discussion** (3 minutes)
   - Open conversation
   - Each player can send ONE anonymous whisper
   - Messages show hesitation/tone indicators

5. **Voting** (30 seconds)
   - Players vote for who feels most unsafe
   - NOT "who is guilty" — who feels unsafe

After 2 rounds, the truth is revealed.

### Roles

**The One Who Did It (Murderer)**
- Committed the crime
- Knows the truth
- Can send anonymous whispers
- Goal: Survive without being identified

**The Witness**
- Saw something suspicious (but incomplete)
- Can sense traces of guilt in whispers
- Goal: Identify the murderer

**Civilians**
- Each has a secret that makes them look guilty
- Goal: Help identify the murderer while hiding their secret

## Project Structure

```
murder-mystery/
├── data/
│   └── house-by-river.json    # Scenario content
├── public/
│   ├── css/
│   │   └── style.css          # Dark, atmospheric styling
│   ├── js/
│   │   └── game.js            # Client-side game logic
│   └── index.html             # All game screens
├── server/
│   └── index.js               # WebSocket + HTTP server
├── package.json
└── README.md
```

## Technical Details

- **Backend:** Node.js with WebSocket (ws library)
- **Frontend:** Vanilla JavaScript (no frameworks)
- **Communication:** Real-time WebSocket messages
- **State:** In-memory (no database required)
- **Players:** 3-5 per game instance

## Scenario: "The House by the River"

A weekend gathering at a riverside house. A body found in shallow water. Someone held them under. Everyone has secrets.

**Themes:** Complicity, silence, unreliable memory

## Testing Tips

### Solo Testing
Open 3+ browser windows to simulate multiple players:
- Window 1: Create game → get room code
- Window 2, 3, etc.: Join with room code

### What to Test
- ✓ All 3 players can join and see each other
- ✓ Roles are assigned secretly
- ✓ Round phases transition correctly
- ✓ Messages show with delay/tone indicators
- ✓ Whisper system works (once per round)
- ✓ Voting resolves correctly
- ✓ Truth reveal shows all roles
- ✓ Disconnection handling (player "stops replying")

## Development Status

**Current Implementation:**
- ✅ Complete game loop (2 rounds)
- ✅ All phases (Shared Story → Silence → Private Thoughts → Discussion → Voting → Truth Reveal)
- ✅ Role assignment and private information
- ✅ Anonymous whispers with trace system
- ✅ Tone indicators based on hesitation
- ✅ Voting and suspicion mechanics
- ✅ Disconnection handling
- ✅ 1 complete scenario ("The House by the River")

**Known Limitations:**
- Only 1 scenario (designed for MVP)
- Whisper UI needs improvement (currently shows alert)
- No persistent state (server restart = games lost)
- No player authentication
- Minimum 3 players required

## Philosophy

This is NOT:
- A logic puzzle
- Mafia/Werewolf
- A social deduction game with clear mechanics

This IS:
- A text-based story
- About guilt and silence
- About uncertainty and complicity
- A 10-15 minute narrative experience

Players should leave **wanting one more round** — not feeling like they "beat" the game.

## Credits

Developed as a multiplayer narrative experience focused on atmospheric tension rather than mechanical complexity.

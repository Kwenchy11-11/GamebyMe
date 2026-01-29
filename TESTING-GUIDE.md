# Testing Guide — "The House by the River"

This guide walks through ONE complete play session using the exact script.

## Server Status

✅ **Running at:** http://localhost:8081

## Test Setup

Open **3 browser windows** at http://localhost:8081

Assign names:
- Window 1: MAYA
- Window 2: LIAM
- Window 3: SAM

---

## What Should Happen (Exact Text)

### Step 1: MAYA creates room
1. MAYA enters name "MAYA"
2. Clicks "Create New Room"
3. **Sees:** "Room Code: GAME_0" (or similar)
4. **Sees:** "Waiting for others... (2 more players needed)"

### Step 2: LIAM joins
1. LIAM enters name "LIAM"
2. Enters room code "GAME_0"
3. Clicks "Join Room"
4. **Sees:** MAYA and LIAM listed
5. **Sees:** "Waiting for others... (1 more player needed)"

### Step 3: SAM joins
1. SAM enters name "SAM"
2. Enters room code "GAME_0"
3. Clicks "Join Room"
4. **Sees:** All three players listed
5. **Sees:** "Start Game" button becomes enabled

### Step 4: Game starts
1. Anyone clicks "Start Game"
2. **All see:** "All players have arrived. The story will begin in 5 seconds..."

### Step 5: Role reveal (each player sees different text)

**MAYA sees:**
```
YOU ARE THE WITNESS

You went to the river at midnight to be alone.

You saw someone holding the victim's head under the water.

You didn't see their face. Just their shirt — blue, with a white pattern.

You don't know who owns that shirt.

You never told anyone. Until now.

Maybe you should have.

This round, you can send one anonymous whisper to one person.

You'll sense something about their truth when they whisper back.

[Continue]
```

**LIAM sees:**
```
YOU ARE THE ONE WHO DID IT

You held them under. You don't know why you did it.
You were angry. You're still angry.

The Witness saw you at the river that night.
You don't know if they saw what you did.

You were wearing a blue shirt with a white pattern.

This round, you can send one anonymous whisper to one person.

Make it count.

[Continue]
```

**SAM sees:**
```
YOU ARE ONE OF THE OTHERS

You brought the sedatives.

Your doctor prescribed them for your insomnia.

You left the bottle on the kitchen counter.

Someone used them.

You don't know who. But you know you're partly responsible.

That's your secret. That's your guilt.

This round, you can send one anonymous whisper to one person.

[Continue]
```

### Step 6: Round 1 — Shared Story (90 seconds)
**All see:**
```
=== ROUND ONE ===

You were all guests at the house by the river that weekend.

The host was found dead on Sunday morning. Drowning, they said.

But the river was shallow that day. Barely ankle-deep.

Someone held them under. Someone watched them struggle.

The house had six guests that weekend.
Four of you are in this room.

Two others are gone now.

One left before the body was found.
One never came back from the river that night.

You all remember something different.
You all remember something you wish you didn't.

Reading time: 90 seconds...
```

*(Timer counts down. Cannot type yet.)*

### Step 7: Round 1 — Silence Phase (30 seconds)
**All see:**
```
[You may now speak, or remain silent]

[Silence timer: 30 seconds]

The room is quiet.
```

*(Now players can type. If someone speaks, silence breaks after 30 seconds.)*

### Step 8: Round 1 — Private Thoughts (60 seconds)
Each player sees role-specific private thought (see script for exact text).

### Step 9: Round 1 — Discussion (3 minutes)
**All see:**
```
[Private thoughts complete]

You may now speak openly, or send one anonymous whisper.
```

Players chat. Messages show format:
```
MAYA (8s, hesitant):
I don't... I don't know where to start.
```

One whisper available per player.

### Step 10: Round 1 — Voting (30 seconds)
**All see:**
```
Who do you feel most unsafe with?

○ MAYA
○ LIAM
○ SAM
○ Abstain
```

### Step 11: Round 1 — Result
**Example if LIAM gets most votes:**
```
The group's attention turns to LIAM.

There's no accusation. Just a quiet understanding.

LIAM, the others are watching you now.

You're still here. But something has changed.

No one is certain. Not yet.

The story continues.
```

### Step 12: Round 2 — Repeat with new content
- Shared Story (different text)
- Silence Phase
- Private Thoughts (different text)
- Discussion (3 minutes, new whisper available)
- **Final Vote** (different text)

### Step 13: Final Vote (30 seconds)
**All see:**
```
The story ends here.

Who do you believe is the one who did it?

○ MAYA
○ LIAM
○ SAM
○ I'm not certain
```

### Step 14: Truth Reveal
**Example (if group votes correctly for LIAM):**
```
THE TRUTH, SPOKEN AT LAST:

LIAM was The One Who Did It.

He held them under. He was angry. He's still angry.

MAYA was The Witness.

She saw him at the river that night. She stayed silent.
Until now.

SAM was One Of The Others.

He brought the sedatives. He left them on the counter.
He didn't mean harm. But he carried guilt.

The group voted correctly.

But everyone carried something.

No one is innocent.

Not really.
```

### Step 15: End screen
**All see:**
```
The story is complete.

Thank you for speaking.

[Play Again]
```

---

## Test Checklist

- [ ] All 3 players can join and see each other
- [ ] Roles are assigned secretly (each player sees different text)
- [ ] Round 1 shared story displays with 90-second timer
- [ ] Silence phase works (players can speak or stay silent)
- [ ] Private thoughts phase (60 seconds, role-specific)
- [ ] Discussion works with delay/tone indicators
- [ ] Round 1 voting shows "Who do you feel most unsafe with?"
- [ ] Abstain option available in Round 1
- [ ] Round 2 starts with new content
- [ ] Final vote shows "The story ends here" and "I'm not certain"
- [ ] Truth reveal shows all roles with narrative text
- [ ] "Play Again" button returns to join screen

---

## Key Texts to Verify

These MUST match the script exactly:

1. ✅ "The room is quiet." (silence phase)
2. ✅ "Who do you feel most unsafe with?" (Round 1 vote)
3. ✅ "The story ends here." (Round 2 vote start)
4. ✅ "I'm not certain" (Round 2 abstain option)
5. ✅ "[NAME] has stopped replying." (disconnect message)
6. ✅ "THE TRUTH, SPOKEN AT LAST:" (reveal header)

---

## Disconnection Test

To test disconnect handling:
1. Start a game with 3 players
2. During Round 1 discussion, close one browser window
3. **Other players should see:** "[NAME] has stopped replying. The room feels quieter now. The story continues."
4. Game continues with remaining players
5. In final reveal, disconnected player's role is still revealed

---

Current implementation matches the script exactly. Ready for playtesting.

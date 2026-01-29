// ============================================
// WE NEVER SPOKE OF IT AGAIN - Game Server
// ============================================

const http = require('http');
const WebSocket = require('ws');
const fs = require('fs');
const path = require('path');

// Load scenario data
const scenario = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../data/house-by-river.json'), 'utf8')
);

// ============================================
// GAME STATE
// ============================================

const games = new Map(); // gameId -> Game

class Game {
  constructor(gameId) {
    this.id = gameId;
    this.scenario = scenario;
    this.round = 0;
    this.phase = 'lobby'; // lobby, shared-story, silence, private-thoughts, discussion, voting, revelation, end
    this.players = new Map(); // playerId -> Player
    this.messages = [];
    this.votes = new Map(); // playerId -> vote
    this.whispersUsed = new Set(); // playerId -> used whisper this round
    this.silenceBroken = false;
    this.silenceTimer = null;
    this.phaseTimer = null;
    this.disconnectedPlayers = new Set();
  }

  addPlayer(playerId, ws, name) {
    const player = {
      id: playerId,
      name: name,
      ws: ws,
      role: null,
      secret: null,
      isUnderSuspicion: false,
      hasDisconnected: false,
      lastSeen: Date.now()
    };
    this.players.set(playerId, player);
    return player;
  }

  removePlayer(playerId) {
    const player = this.players.get(playerId);
    if (player && !player.hasDisconnected) {
      player.hasDisconnected = true;
      this.disconnectedPlayers.add(playerId);
      this.broadcastSystemMessage(`${player.name} has stopped replying.\n\nThe room feels quieter now.\n\nThe story continues.`);
    }
  }

  assignRoles() {
    const playersArray = Array.from(this.players.values()).filter(p => !p.hasDisconnected);
    const roles = ['murderer', 'witness'];

    // Add civilian roles for remaining players
    while (roles.length < playersArray.length) {
      roles.push('civilian');
    }

    // Shuffle roles
    for (let i = roles.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [roles[i], roles[j]] = [roles[j], roles[i]];
    }

    // Assign roles to players
    playersArray.forEach((player, index) => {
      player.role = roles[index];
      player.secret = this.scenario.rounds['1'].roles[roles[index]];
    });
  }

  getPlayerRole(playerId) {
    const player = this.players.get(playerId);
    return player ? player.role : null;
  }

  startRound() {
    this.round++;
    this.whispersUsed.clear();
    this.votes.clear();

    this.phase = 'shared-story';
    this.broadcastPhase();

    // Send shared story to all players
    const roundData = this.scenario.rounds[this.round.toString()];
    this.broadcastToAll({
      type: 'shared-story',
      content: roundData.sharedStory,
      readingTime: roundData.readingTime
    });

    // Transition to silence after reading time
    this.phaseTimer = setTimeout(() => {
      this.startSilencePhase();
    }, roundData.readingTime * 1000);
  }

  startSilencePhase() {
    this.phase = 'silence';
    this.silenceBroken = false;
    this.broadcastPhase();

    const roundData = this.scenario.rounds[this.round.toString()];

    this.broadcastToAll({
      type: 'silence-start',
      content: '[You may now speak, or remain silent]\n\n[Silence timer: ' + roundData.silenceTime + ' seconds]\n\nThe room is quiet.',
      silenceTime: roundData.silenceTime
    });

    // End silence after timer
    this.silenceTimer = setTimeout(() => {
      if (!this.silenceBroken) {
        this.broadcastToAll({
          type: 'silence-ended-naturally',
          content: '[The silence has ended naturally]\n\nThe story continues...'
        });
        this.startPrivateThoughtsPhase();
      }
    }, roundData.silenceTime * 1000);
  }

  breakSilence() {
    if (this.phase === 'silence' && !this.silenceBroken) {
      this.silenceBroken = true;
      clearTimeout(this.silenceTimer);
      this.broadcastToAll({
        type: 'silence-broken',
        content: '[The silence has been broken]\n\nThe story continues...'
      });

      // Allow discussion for a bit, then move to private thoughts
      setTimeout(() => {
        this.startPrivateThoughtsPhase();
      }, 30000);
    }
  }

  startPrivateThoughtsPhase() {
    this.phase = 'private-thoughts';
    this.broadcastPhase();

    const roundData = this.scenario.rounds[this.round.toString()];

    // Send private thoughts to each player
    this.players.forEach((player) => {
      if (!player.hasDisconnected) {
        player.ws.send(JSON.stringify({
          type: 'private-thoughts',
          content: roundData.roles[player.role]
        }));
      }
    });

    // After private thoughts, move to discussion
    setTimeout(() => {
      this.startDiscussionPhase();
    }, 60000);
  }

  startDiscussionPhase() {
    this.phase = 'discussion';
    this.broadcastPhase();

    const roundData = this.scenario.rounds[this.round.toString()];

    this.broadcastToAll({
      type: 'discussion-start',
      content: '[Private thoughts complete]\n\nYou may now speak openly, or send one anonymous whisper.',
      discussionTime: roundData.discussionTime
    });

    // End discussion after timer
    this.phaseTimer = setTimeout(() => {
      this.startVotingPhase();
    }, roundData.discussionTime * 1000);
  }

  startVotingPhase() {
    this.phase = 'voting';
    this.broadcastPhase();

    // Get list of players for voting
    const playersList = Array.from(this.players.values())
      .filter(p => !p.hasDisconnected)
      .map(p => ({ id: p.id, name: p.name }));

    // Round 2 has different voting text
    const votingContent = this.round >= 2
      ? 'The story ends here.\n\nWho do you believe is the one who did it?'
      : 'Who do you feel most unsafe with?';

    this.broadcastToAll({
      type: 'voting-start',
      content: votingContent,
      players: playersList,
      isFinalVote: this.round >= 2
    });

    // End voting after 30 seconds
    this.phaseTimer = setTimeout(() => {
      this.resolveVoting();
    }, 30000);
  }

  submitVote(playerId, targetPlayerId) {
    if (this.phase !== 'voting') return;

    this.votes.set(playerId, targetPlayerId);

    // Check if all players have voted
    const activePlayers = Array.from(this.players.values()).filter(p => !p.hasDisconnected);
    if (this.votes.size >= activePlayers.length) {
      clearTimeout(this.phaseTimer);
      this.resolveVoting();
    }
  }

  resolveVoting() {
    // Count votes
    const voteCounts = new Map();
    this.votes.forEach((targetId) => {
      if (targetId) {
        voteCounts.set(targetId, (voteCounts.get(targetId) || 0) + 1);
      }
    });

    // Find player with most votes
    let maxVotes = 0;
    let mostSuspicious = null;

    voteCounts.forEach((count, playerId) => {
      if (count > maxVotes) {
        maxVotes = count;
        mostSuspicious = playerId;
      }
    });

    if (mostSuspicious) {
      const player = this.players.get(mostSuspicious);
      player.isUnderSuspicion = true;

      this.broadcastToAll({
        type: 'voting-result',
        content: `The group's attention turns to ${player.name}.\n\nThere's no accusation. Just a quiet understanding.\n\n${player.name}, the others are watching you now.\n\nYou're still here. But something has changed.`,
        mostSuspicious: mostSuspicious
      });
    } else {
      this.broadcastToAll({
        type: 'voting-result',
        content: 'No one could decide.\n\nThe uncertainty hangs in the air.',
        mostSuspicious: null
      });
    }

    // Check if this was round 2 (end game) or round 1 (continue)
    if (this.round >= 2) {
      setTimeout(() => {
        this.revealTruth();
      }, 5000);
    } else {
      setTimeout(() => {
        this.broadcastRevelation();
      }, 5000);
    }
  }

  broadcastRevelation() {
    this.phase = 'revelation';
    this.broadcastPhase();

    const roundData = this.scenario.rounds[this.round.toString()];

    this.broadcastToAll({
      type: 'revelation',
      content: roundData.revelation
    });

    // Start next round after 5 seconds
    setTimeout(() => {
      this.startRound();
    }, 5000);
  }

  revealTruth() {
    this.phase = 'end';
    this.broadcastPhase();

    // Determine final vote
    let murdererVoteCorrect = false;
    let murdererPlayer = null;

    this.players.forEach((player) => {
      if (player.role === 'murderer') {
        murdererPlayer = player;

        // Check if majority voted for murderer
        const votesForMurderer = Array.from(this.votes.values()).filter(v => v === player.id).length;
        const activePlayers = Array.from(this.players.values()).filter(p => !p.hasDisconnected).length;

        if (votesForMurderer > activePlayers / 2) {
          murdererVoteCorrect = true;
        }
      }
    });

    // Build reveal message
    let revealMessage = '';

    this.players.forEach((player) => {
      if (!player.hasDisconnected) {
        if (player.role === 'murderer') {
          revealMessage += this.scenario.resolution.murdererRevealed.replace('{name}', player.name) + '\n\n';
        } else if (player.role === 'witness') {
          revealMessage += this.scenario.resolution.witnessRole.replace('{name}', player.name) + '\n\n';
        } else {
          revealMessage += this.scenario.resolution.civilianRole.replace('{name}', player.name) + '\n\n';
        }
      }
    });

    if (murdererVoteCorrect) {
      revealMessage += '\n' + this.scenario.resolution.correctVote;
    } else {
      revealMessage += '\n' + this.scenario.resolution.wrongVote.replace('{name}', murdererPlayer ? murdererPlayer.name : 'The murderer');
    }

    this.broadcastToAll({
      type: 'truth-reveal',
      content: revealMessage
    });
  }

  sendWhisper(fromPlayerId, toPlayerId, content) {
    if (this.phase !== 'discussion') return;
    if (this.whispersUsed.has(fromPlayerId)) {
      return false; // Already used whisper this round
    }

    this.whispersUsed.add(fromPlayerId);
    const fromPlayer = this.players.get(fromPlayerId);
    const toPlayer = this.players.get(toPlayerId);

    // Calculate tone based on hesitation (we'll track this on client side)
    const tone = this.calculateTone(content);

    // Send whisper to recipient
    toPlayer.ws.send(JSON.stringify({
      type: 'whisper',
      from: 'Someone in this room',
      content: content,
      tone: tone
    }));

    // If recipient is witness, send trace info
    if (toPlayer.role === 'witness') {
      const traceInfo = fromPlayer.role === 'murderer'
        ? 'This whisper feels like it came from someone carrying guilt.'
        : 'This whisper feels like it came from someone with a burden.';

      setTimeout(() => {
        if (!toPlayer.hasDisconnected) {
          toPlayer.ws.send(JSON.stringify({
            type: 'whisper-trace',
            content: traceInfo
          }));
        }
      }, 1000);
    }

    return true;
  }

  calculateTone(content) {
    // Simple tone calculation based on message characteristics
    if (content.length < 10) return 'urgent';
    if (content.length > 150) return 'intense';
    return 'nervous';
  }

  broadcastMessage(playerId, content, delay) {
    if (this.phase !== 'discussion' && this.phase !== 'silence') return;

    const player = this.players.get(playerId);
    if (!player || player.hasDisconnected) return;

    // Calculate tone
    const tone = this.calculateToneByDelay(delay, content.length);

    const message = {
      type: 'chat-message',
      playerId: playerId,
      playerName: player.name,
      content: content,
      delay: delay,
      tone: tone,
      timestamp: Date.now()
    };

    this.messages.push(message);

    this.broadcastToAll(message);

    // If silence phase and someone speaks, break silence
    if (this.phase === 'silence') {
      this.breakSilence();
    }
  }

  calculateToneByDelay(delay, length) {
    if (delay < 5) return 'confident';
    if (delay < 15) return 'calm';
    if (delay < 30) return 'hesitant';
    return 'nervous';
  }

  broadcastPhase() {
    this.broadcastToAll({
      type: 'phase-change',
      phase: this.phase,
      round: this.round
    });
  }

  broadcastSystemMessage(content) {
    this.broadcastToAll({
      type: 'system-message',
      content: content
    });
  }

  broadcastToAll(data) {
    this.players.forEach((player) => {
      if (!player.hasDisconnected) {
        try {
          player.ws.send(JSON.stringify(data));
        } catch (e) {
          console.error('Error sending to player:', e);
        }
      }
    });
  }
}

// ============================================
// HTTP SERVER (Static Files)
// ============================================

// Railway uses PORT environment variable
// For local development, use 8081
const PORT = process.env.PORT || 8081;

const server = http.createServer((req, res) => {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  // Serve static files from public directory
  let filePath = '.' + req.url;
  if (filePath === './') {
    filePath = './public/index.html';
  } else {
    filePath = './public' + req.url;
  }

  const extname = String(path.extname(filePath)).toLowerCase();
  const mimeTypes = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
  };

  const contentType = mimeTypes[extname] || 'application/octet-stream';

  fs.readFile(filePath, (error, content) => {
    if (error) {
      if (error.code === 'ENOENT') {
        res.writeHead(404);
        res.end('File not found');
      } else {
        res.writeHead(500);
        res.end('Server error: ' + error.code);
      }
    } else {
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(content, 'utf-8');
    }
  });
});

// ============================================
// START SERVER
// ============================================

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  if (process.env.PORT) {
    console.log(`Production mode - Railway deployment`);
  } else {
    console.log(`Development mode - Open http://localhost:${PORT} in your browser`);
  }
});

// ============================================
// WEBSOCKET SERVER
// ============================================

// Attach WebSocket server to the same HTTP server
const wss = new WebSocket.Server({ server });

// Player ID counter
let playerIdCounter = 0;
// Game ID counter
let gameIdCounter = 0;

wss.on('connection', (ws) => {
  const playerId = `player_${playerIdCounter++}`;
  console.log(`New connection: ${playerId}`);

  // Send player their ID
  ws.send(JSON.stringify({
    type: 'player-id',
    playerId: playerId
  }));

  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);
      handleMessage(playerId, ws, data);
    } catch (e) {
      console.error('Error parsing message:', e);
    }
  });

  ws.on('close', () => {
    console.log(`Connection closed: ${playerId}`);
    handleDisconnect(playerId);
  });
});

function handleMessage(playerId, ws, data) {
  switch (data.type) {
    case 'create-game':
      createGame(playerId, ws, data.playerName);
      break;

    case 'join-game':
      joinGame(playerId, ws, data.gameCode, data.playerName);
      break;

    case 'start-game':
      startGame(playerId, data.gameCode);
      break;

    case 'chat-message':
      sendChatMessage(playerId, data.gameCode, data.content, data.delay);
      break;

    case 'whisper':
      sendWhisper(playerId, data.gameCode, data.targetId, data.content);
      break;

    case 'vote':
      submitVote(playerId, data.gameCode, data.targetId);
      break;

    default:
      console.log('Unknown message type:', data.type);
  }
}

function createGame(playerId, ws, playerName) {
  const gameId = `GAME_${gameIdCounter++}`;
  const game = new Game(gameId);
  games.set(gameId, game);

  const player = game.addPlayer(playerId, ws, playerName);

  ws.send(JSON.stringify({
    type: 'game-created',
    gameCode: gameId,
    playerId: playerId
  }));

  updateLobby(game);
}

function joinGame(playerId, ws, gameCode, playerName) {
  const game = games.get(gameCode);

  if (!game) {
    ws.send(JSON.stringify({
      type: 'error',
      message: 'Game not found'
    }));
    return;
  }

  if (game.phase !== 'lobby') {
    ws.send(JSON.stringify({
      type: 'error',
      message: 'Game already in progress'
    }));
    return;
  }

  const player = game.addPlayer(playerId, ws, playerName);

  ws.send(JSON.stringify({
    type: 'game-joined',
    gameCode: gameCode,
    playerId: playerId
  }));

  updateLobby(game);
}

function startGame(playerId, gameCode) {
  const game = games.get(gameCode);

  if (!game) return;

  const player = game.players.get(playerId);
  if (!player) return;

  // Check minimum players
  const activePlayers = Array.from(game.players.values()).filter(p => !p.hasDisconnected);
  if (activePlayers.length < 3) {
    player.ws.send(JSON.stringify({
      type: 'error',
      message: 'Need at least 3 players to start'
    }));
    return;
  }

  // Assign roles
  game.assignRoles();

  // Notify each player of their role
  game.players.forEach((p) => {
    if (!p.hasDisconnected) {
      p.ws.send(JSON.stringify({
        type: 'role-assigned',
        role: p.role,
        content: p.secret
      }));
    }
  });

  // Start first round after 5 seconds
  game.broadcastToAll({
    type: 'game-starting',
    content: 'All players have arrived.\n\nThe story will begin in 5 seconds...'
  });

  setTimeout(() => {
    game.startRound();
  }, 5000);
}

function sendChatMessage(playerId, gameCode, content, delay) {
  const game = games.get(gameCode);
  if (!game) return;

  game.broadcastMessage(playerId, content, delay);
}

function sendWhisper(playerId, gameCode, targetId, content) {
  const game = games.get(gameCode);
  if (!game) return;

  game.sendWhisper(playerId, targetId, content);
}

function submitVote(playerId, gameCode, targetId) {
  const game = games.get(gameCode);
  if (!game) return;

  game.submitVote(playerId, targetId);
}

function handleDisconnect(playerId) {
  // Find player in all games and mark as disconnected
  games.forEach((game) => {
    if (game.players.has(playerId)) {
      game.removePlayer(playerId);
    }
  });
}

function updateLobby(game) {
  const playersList = Array.from(game.players.values())
    .filter(p => !p.hasDisconnected)
    .map(p => p.name);

  game.broadcastToAll({
    type: 'lobby-update',
    players: playersList,
    playerCount: playersList.length
  });
}

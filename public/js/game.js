// ============================================
// WE NEVER SPOKE OF IT AGAIN - Client
// ============================================

console.log('Game loaded');

// ============================================
// GAME STATE
// ============================================

const state = {
    playerId: null,
    playerName: null,
    gameCode: null,
    role: null,
    round: 0,
    phase: 'lobby',
    messageStartTime: null,
    hasSentWhisper: false,
    ws: null
};

// ============================================
// DOM ELEMENTS
// ============================================

const elements = {
    joinScreen: document.getElementById('join-screen'),
    lobbyScreen: document.getElementById('lobby-screen'),
    roleScreen: document.getElementById('role-screen'),
    gameScreen: document.getElementById('game-screen'),
    votingScreen: document.getElementById('voting-screen'),
    endScreen: document.getElementById('end-screen'),

    playerNameInput: document.getElementById('player-name'),
    gameCodeInput: document.getElementById('game-code-input'),
    createGameBtn: document.getElementById('create-game-btn'),
    joinGameBtn: document.getElementById('join-game-btn'),

    displayGameCode: document.getElementById('display-game-code'),
    playersList: document.getElementById('players-list'),
    playerCount: document.getElementById('player-count'),
    startGameBtn: document.getElementById('start-game-btn'),

    roleTitle: document.getElementById('role-title'),
    roleText: document.getElementById('role-text'),
    roleContinueBtn: document.getElementById('role-continue-btn'),

    roundIndicator: document.getElementById('round-indicator'),
    phaseIndicator: document.getElementById('phase-indicator'),
    gameContent: document.getElementById('game-content'),
    messages: document.getElementById('messages'),
    messageInput: document.getElementById('message-input'),
    sendMessageBtn: document.getElementById('send-message-btn'),
    sendWhisperBtn: document.getElementById('send-whisper-btn'),

    votingOptions: document.getElementById('voting-options'),
    truthText: document.getElementById('truth-text'),
    playAgainBtn: document.getElementById('play-again-btn')
};

// ============================================
// SCREEN MANAGEMENT
// ============================================

function showScreen(screenElement) {
    // Hide all screens
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.remove('active');
        screen.classList.add('hidden');
    });

    // Show target screen
    screenElement.classList.remove('hidden');
    screenElement.classList.add('active');
}

// ============================================
// WEBSOCKET CONNECTION
// ============================================

function connectToServer() {
    const wsUrl = CONFIG.WS_URL;

    console.log('Connecting to WebSocket server:', wsUrl);

    state.ws = new WebSocket(wsUrl);

    state.ws.onopen = () => {
        console.log('Connected to server');
    };

    state.ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        handleMessage(data);
    };

    state.ws.onclose = () => {
        console.log('Disconnected from server');
        addSystemMessage('Disconnected from server. Please refresh to reconnect.');
    };

    state.ws.onerror = (error) => {
        console.error('WebSocket error:', error);
    };
}

// ============================================
// MESSAGE HANDLING
// ============================================

function handleMessage(data) {
    console.log('Received:', data.type);

    switch (data.type) {
        case 'player-id':
            state.playerId = data.playerId;
            break;

        case 'game-created':
            state.gameCode = data.gameCode;
            state.playerName = elements.playerNameInput.value;
            showScreen(elements.lobbyScreen);
            elements.displayGameCode.textContent = data.gameCode;
            break;

        case 'game-joined':
            state.gameCode = data.gameCode;
            state.playerName = elements.playerNameInput.value;
            showScreen(elements.lobbyScreen);
            elements.displayGameCode.textContent = data.gameCode;
            break;

        case 'lobby-update':
            updateLobby(data.players, data.playerCount);
            break;

        case 'game-starting':
            addSystemMessage(data.content);
            break;

        case 'role-assigned':
            state.role = data.role;
            showRoleReveal(data.role, data.content);
            break;

        case 'phase-change':
            state.phase = data.phase;
            state.round = data.round;
            updatePhaseDisplay();
            break;

        case 'shared-story':
            showSharedStory(data.content, data.readingTime);
            break;

        case 'silence-start':
            startSilencePhase(data.content, data.silenceTime);
            break;

        case 'silence-broken':
        case 'silence-ended-naturally':
            addSystemMessage(data.content);
            enableChat();
            break;

        case 'private-thoughts':
            showPrivateThoughts(data.content);
            break;

        case 'discussion-start':
            addSystemMessage(data.content);
            enableChat();
            break;

        case 'chat-message':
            addChatMessage(data);
            break;

        case 'whisper':
            addWhisper(data);
            break;

        case 'whisper-trace':
            addSystemMessage('\n' + data.content);
            break;

        case 'voting-start':
            showVotingScreen(data);
            break;

        case 'voting-result':
            addSystemMessage(data.content);
            showScreen(elements.gameScreen);
            break;

        case 'revelation':
            addSystemMessage(data.content);
            break;

        case 'truth-reveal':
            showTruthReveal(data.content);
            break;

        case 'error':
            alert(data.message);
            break;

        default:
            console.log('Unknown message type:', data.type);
    }
}

// ============================================
// JOIN & LOBBY
// ============================================

function updateLobby(players, count) {
    elements.playersList.innerHTML = '';
    players.forEach(name => {
        const playerDiv = document.createElement('div');
        playerDiv.className = 'player-item';
        playerDiv.textContent = name;
        elements.playersList.appendChild(playerDiv);
    });

    elements.playerCount.textContent = count >= 3
        ? `${count} players ready`
        : `Waiting for players... (${count}/3 minimum)`;

    elements.startGameBtn.disabled = count < 3;
}

// ============================================
// ROLE REVEAL
// ============================================

function showRoleReveal(role, content) {
    const roleTitles = {
        'murderer': 'THE ONE WHO DID IT',
        'witness': 'THE WITNESS',
        'civilian': 'ONE OF THE OTHERS'
    };

    elements.roleTitle.textContent = roleTitles[role] || 'YOUR ROLE';
    elements.roleText.textContent = content;

    showScreen(elements.roleScreen);
}

// ============================================
// GAME PHASES
// ============================================

function updatePhaseDisplay() {
    const roundNames = ['', 'ONE', 'TWO'];
    const phaseNames = {
        'lobby': 'Lobby',
        'shared-story': 'Reading',
        'silence': 'Silence',
        'private-thoughts': 'Reflection',
        'discussion': 'Discussion',
        'voting': 'Voting',
        'revelation': 'Revelation',
        'end': 'End'
    };

    elements.roundIndicator.textContent = state.round > 0 ? `ROUND ${roundNames[state.round]}` : '';
    elements.phaseIndicator.textContent = phaseNames[state.phase] || '';
}

function showSharedStory(content, readingTime) {
    showScreen(elements.gameScreen);

    // Break content into paragraphs for better readability
    const paragraphs = content.split('\n\n').map(p => `<p>${p}</p>`).join('');

    elements.gameContent.innerHTML = `
        <div class="narrative-text">${paragraphs}</div>
        <div class="timer" id="reading-timer">Reading time: ${Math.floor(readingTime / 60)}:${(readingTime % 60).toString().padStart(2, '0')}</div>
        <div class="progress-bar" id="progress-bar">
            <div class="progress-fill" id="progress-fill"></div>
        </div>
    `;

    let timeLeft = readingTime;
    const timerEl = document.getElementById('reading-timer');
    const progressFill = document.getElementById('progress-fill');

    const timer = setInterval(() => {
        timeLeft--;
        if (timerEl) {
            const minutes = Math.floor(timeLeft / 60);
            const seconds = timeLeft % 60;
            timerEl.textContent = `Reading time: ${minutes}:${seconds.toString().padStart(2, '0')}`;
        }
        if (progressFill) {
            const progress = ((readingTime - timeLeft) / readingTime) * 100;
            progressFill.style.width = `${progress}%`;
        }
        if (timeLeft <= 0) {
            clearInterval(timer);
        }
    }, 1000);

    disableChat();
}

function startSilencePhase(content, silenceTime) {
    addSystemMessage(content);

    elements.gameContent.innerHTML += `
        <div class="timer" id="silence-timer">${silenceTime} seconds of silence...</div>
    `;

    let timeLeft = silenceTime;
    const timer = setInterval(() => {
        timeLeft--;
        const timerEl = document.getElementById('silence-timer');
        if (timerEl) {
            timerEl.textContent = `${timeLeft} seconds of silence...`;
        }
        if (timeLeft <= 0) {
            clearInterval(timer);
        }
    }, 1000);
}

function showPrivateThoughts(content) {
    disableChat();

    const thoughtsDiv = document.createElement('div');
    thoughtsDiv.className = 'narrative-text';
    thoughtsDiv.style.borderLeftColor = '#555';
    thoughtsDiv.textContent = content;

    elements.gameContent.innerHTML = '';
    elements.gameContent.appendChild(thoughtsDiv);

    // Auto-continue after 10 seconds
    setTimeout(() => {
        addSystemMessage('\n[Private thoughts complete]');
        enableChat();
    }, 10000);
}

function enableChat() {
    elements.messageInput.disabled = false;
    elements.sendMessageBtn.disabled = false;

    if (!state.hasSentWhisper && state.phase === 'discussion') {
        elements.sendWhisperBtn.classList.remove('hidden');
    }

    elements.messageInput.focus();
}

function disableChat() {
    elements.messageInput.disabled = true;
    elements.sendMessageBtn.disabled = true;
    elements.sendWhisperBtn.classList.add('hidden');
}

// ============================================
// MESSAGING
// ============================================

function addSystemMessage(content) {
    const messageDiv = document.createElement('div');
    messageDiv.className = 'message system';
    messageDiv.textContent = content;
    elements.messages.appendChild(messageDiv);
    scrollToBottom();
}

function addChatMessage(data) {
    const messageDiv = document.createElement('div');
    messageDiv.className = 'message chat';

    const headerDiv = document.createElement('div');
    headerDiv.className = 'message-header';
    headerDiv.innerHTML = `
        <span class="message-sender">${data.playerName}</span>
        <span class="message-delay">(${data.delay}s, ${data.tone})</span>
    `;

    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content';
    contentDiv.textContent = data.content;

    messageDiv.appendChild(headerDiv);
    messageDiv.appendChild(contentDiv);

    elements.messages.appendChild(messageDiv);
    scrollToBottom();
}

function addWhisper(data) {
    const messageDiv = document.createElement('div');
    messageDiv.className = 'message whisper';

    const headerDiv = document.createElement('div');
    headerDiv.className = 'message-header';
    headerDiv.innerHTML = `
        <span class="message-sender">${data.from}</span>
        <span class="message-tone">(${data.tone})</span>
    `;

    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content';
    contentDiv.textContent = data.content;

    messageDiv.appendChild(headerDiv);
    messageDiv.appendChild(contentDiv);

    elements.messages.appendChild(messageDiv);
    scrollToBottom();
}

function scrollToBottom() {
    elements.messages.scrollTop = elements.messages.scrollHeight;
}

function sendMessage() {
    const content = elements.messageInput.value.trim();
    if (!content) return;

    const delay = state.messageStartTime
        ? Math.round((Date.now() - state.messageStartTime) / 1000)
        : 0;

    state.ws.send(JSON.stringify({
        type: 'chat-message',
        gameCode: state.gameCode,
        content: content,
        delay: delay
    }));

    elements.messageInput.value = '';
    state.messageStartTime = Date.now();
}

function sendWhisper() {
    // For now, just a placeholder
    // In a full implementation, this would show a player selection modal
    alert('Whisper feature: Click on a player\'s name to whisper to them');
}

// ============================================
// VOTING
// ============================================

function showVotingScreen(data) {
    showScreen(elements.votingScreen);

    elements.votingOptions.innerHTML = '';

    data.players.forEach(player => {
        const optionBtn = document.createElement('button');
        optionBtn.className = 'voting-option';
        optionBtn.textContent = player.name;
        optionBtn.onclick = () => submitVote(player.id);

        elements.votingOptions.appendChild(optionBtn);
    });

    // Add abstain/uncertain option
    const uncertainBtn = document.createElement('button');
    uncertainBtn.className = 'voting-option';
    uncertainBtn.textContent = data.isFinalVote ? "I'm not certain" : 'Abstain';
    uncertainBtn.onclick = () => submitVote(null);
    elements.votingOptions.appendChild(uncertainBtn);
}

function submitVote(targetId) {
    state.ws.send(JSON.stringify({
        type: 'vote',
        gameCode: state.gameCode,
        targetId: targetId
    }));

    addSystemMessage('Your vote has been submitted.');
}

// ============================================
// END GAME
// ============================================

function showTruthReveal(content) {
    elements.truthText.textContent = content;
    showScreen(elements.endScreen);
}

function playAgain() {
    // Reset state
    state.playerId = null;
    state.playerName = null;
    state.gameCode = null;
    state.role = null;
    state.round = 0;
    state.phase = 'lobby';
    state.messageStartTime = null;
    state.hasSentWhisper = false;

    // Clear messages
    elements.messages.innerHTML = '';

    // Show join screen
    showScreen(elements.joinScreen);
}

// ============================================
// EVENT LISTENERS
// ============================================

function initEventListeners() {
    // Create game
    elements.createGameBtn.addEventListener('click', () => {
        const playerName = elements.playerNameInput.value.trim();
        if (!playerName) {
            alert('Please enter your name');
            return;
        }

        state.ws.send(JSON.stringify({
            type: 'create-game',
            playerName: playerName
        }));
    });

    // Join game
    elements.joinGameBtn.addEventListener('click', () => {
        const playerName = elements.playerNameInput.value.trim();
        const gameCode = elements.gameCodeInput.value.trim();

        if (!playerName || !gameCode) {
            alert('Please enter your name and room code');
            return;
        }

        state.ws.send(JSON.stringify({
            type: 'join-game',
            playerName: playerName,
            gameCode: gameCode
        }));
    });

    // Start game
    elements.startGameBtn.addEventListener('click', () => {
        state.ws.send(JSON.stringify({
            type: 'start-game',
            gameCode: state.gameCode
        }));
    });

    // Role continue
    elements.roleContinueBtn.addEventListener('click', () => {
        showScreen(elements.gameScreen);
    });

    // Send message
    elements.sendMessageBtn.addEventListener('click', sendMessage);

    elements.messageInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });

    // Track message start time
    elements.messageInput.addEventListener('focus', () => {
        if (!state.messageStartTime) {
            state.messageStartTime = Date.now();
        }
    });

    // Whisper button
    elements.sendWhisperBtn.addEventListener('click', sendWhisper);

    // Play again
    elements.playAgainBtn.addEventListener('click', playAgain);
}

// ============================================
// INITIALIZATION
// ============================================

function init() {
    console.log('Initializing game...');
    connectToServer();
    initEventListeners();
}

// Start when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}

// WebSocket server configuration
// This file will be replaced during deployment with the actual server URL

const CONFIG = {
    // For local development
    WS_URL: 'ws://localhost:3001',

    // For production (will be replaced during deployment)
    // WS_URL: 'wss://your-app.railway.app'
};

// Auto-detect environment
if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
    // Production environment - use Railway URL
    CONFIG.WS_URL = 'wss://murder-mystery-server.up.railway.app';
}

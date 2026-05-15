require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const callRoutes = require('./routes/call');
const ivrRoutes = require('./routes/ivr');

const app = express();
const port = process.env.PORT || 3000;

// ============================================================
// Live Log Streaming (SSE)
// ============================================================
const logClients = [];      // connected SSE clients
const logBuffer = [];       // last 100 log lines
const MAX_BUFFER = 100;

// Override console.log to also broadcast to browser clients
const originalLog = console.log.bind(console);
const originalError = console.error.bind(console);

function broadcast(message) {
    const timestamp = new Date().toISOString();
    const line = `[${timestamp}] ${message}`;
    logBuffer.push(line);
    if (logBuffer.length > MAX_BUFFER) logBuffer.shift();
    logClients.forEach(client => client.write(`data: ${JSON.stringify(line)}\n\n`));
}

console.log = (...args) => {
    originalLog(...args);
    broadcast(args.map(a => (typeof a === 'object' ? JSON.stringify(a) : a)).join(' '));
};

console.error = (...args) => {
    originalError(...args);
    broadcast('[ERROR] ' + args.map(a => (typeof a === 'object' ? JSON.stringify(a) : a)).join(' '));
};

app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Serve static files from public directory
app.use(express.static('public'));

// Log all incoming webhooks for debugging
app.use((req, res, next) => {
    // Skip logging for static assets and the log stream itself
    if (req.url === '/logs/stream' || req.url === '/favicon.ico') {
        return next();
    }
    console.log(`${req.method} ${req.url}`);
    if (req.body && Object.keys(req.body).length > 0) {
        console.log('Body: ' + JSON.stringify(req.body));
    }
    next();
});

// SSE endpoint for live logs
app.get('/logs/stream', (req, res) => {
    res.set({
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive'
    });
    res.flushHeaders();

    // Send buffered logs first
    logBuffer.forEach(line => {
        res.write(`data: ${JSON.stringify(line)}\n\n`);
    });

    logClients.push(res);
    req.on('close', () => {
        const idx = logClients.indexOf(res);
        if (idx !== -1) logClients.splice(idx, 1);
    });
});

// Routes
app.use('/call', callRoutes);
app.use('/ivr', ivrRoutes);

app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
    console.log(`Ensure ngrok is running and BASE_URL is set correctly in .env`);
});

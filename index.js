/**
 * iPhone AirPlay Receiver Server
 * 
 * Receives screen mirroring and audio streams from iOS devices via AirPlay protocol.
 * Provides a web UI to display the mirrored content and manage connected devices.
 * 
 * @author WorksaseItsgood
 * @version 1.0.0
 */

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const bonjour = require('bonjour')();
const path = require('path');
const { spawn } = require('child_process');
const fs = require('fs');

// Load environment variables
require('dotenv').config();

// =====================
// Configuration
// =====================
const CONFIG = {
    port: process.env.PORT || 5000,
    airplayPort: process.env.AIRPLAY_PORT || 7000,
    ffmpegPath: process.env.FFMPEG_PATH || 'ffmpeg',
    logFile: process.env.LOG_FILE || './airplay-receiver.log'
};

// =====================
// Logging System
// =====================
const LOG = {
    stream: null,
    
    init() {
        // Create log file stream
        this.stream = fs.createWriteStream(CONFIG.logFile, { flags: 'a' });
        this.info('Logger initialized');
    },
    
    formatMessage(level, message, data = null) {
        const timestamp = new Date().toISOString();
        let logEntry = `[${timestamp}] [${level}] ${message}`;
        if (data) {
            logEntry += ` | ${JSON.stringify(data)}`;
        }
        return logEntry;
    },
    
    write(level, message, data = null) {
        const formatted = this.formatMessage(level, message, data);
        console.log(formatted);
        if (this.stream) {
            this.stream.write(formatted + '\n');
        }
    },
    
    info(message, data) { this.write('INFO', message, data); },
    warn(message, data) { this.write('WARN', message, data); },
    error(message, data) { this.write('ERROR', message, data); },
    
    close() {
        if (this.stream) {
            this.stream.end();
        }
    }
};

// =====================
// State Management
// =====================
const STATE = {
    devices: new Map(),           // Connected iOS devices
    isStreaming: false,         // Current streaming status
    currentDevice: null,        // Currently streaming device
    ffmpegProcess: null,        // FFmpeg process
    clients: new Set()          // Web UI clients
};

// =====================
// Express App Setup
// =====================
const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Static files for web UI
app.use(express.static(path.join(__dirname, 'public')));

// API routes
app.get('/api/status', (req, res) => {
    res.json({
        status: 'running',
        streaming: STATE.isStreaming,
        device: STATE.currentDevice,
        devices: Array.from(STATE.devices.values()),
        clients: STATE.clients.size
    });
});

app.get('/api/devices', (req, res) => {
    res.json({
        devices: Array.from(STATE.devices.values())
    });
});

// =====================
// Socket.IO for Real-time Updates
// =====================
io.on('connection', (socket) => {
    LOG.info('Web UI client connected', { id: socket.id });
    STATE.clients.add(socket.id);
    
    // Send current state to new client
    socket.emit('state', {
        streaming: STATE.isStreaming,
        device: STATE.currentDevice,
        devices: Array.from(STATE.devices.values())
    });
    
    socket.on('disconnect', () => {
        LOG.info('Web UI client disconnected', { id: socket.id });
        STATE.clients.delete(socket.id);
    });
    
    // Handle stream requests from client
    socket.on('request-stream', (data) => {
        LOG.info('Stream request received', data);
    });
});

// =====================
// mDNS Service Advertisement (AirPlay)
// =====================
function publishAirPlayService() {
    LOG.info('Publishing AirPlay mDNS service', { port: CONFIG.airplayPort });
    
    const service = bonjour.publish({
        name: 'AirPlay Receiver',
        type: 'airplay',
        port: CONFIG.airplayPort,
        txt: {
            deviceid: 'AA:BB:CC:DD:EE:FF',
            features: '0x89',
            model: 'AirPlayReceiver',
            srcvers: '320.2'
        }
    });
    
    service.on('up', () => {
        LOG.info('AirPlay service published successfully');
    });
    
    service.on('error', (err) => {
        LOG.error('Failed to publish AirPlay service', { error: err.message });
    });
    
    return service;
}

// =====================
// Device Discovery
// =====================
function startDeviceDiscovery() {
    LOG.info('Starting device discovery via mDNS');
    
    // Browse for AirPlay devices on the network
    const browser = bonjour.find({ type: 'airplay' });
    
    browser.on('up', (service) => {
        LOG.info('AirPlay device found', { 
            name: service.name,
            addresses: service.addresses,
            port: service.port 
        });
        
        STATE.devices.set(service.name, {
            name: service.name,
            addresses: service.addresses,
            port: service.port,
            connected: false,
            lastSeen: new Date().toISOString()
        });
        
        broadcastDevices();
    });
    
    browser.on('down', (service) => {
        LOG.info('AirPlay device disconnected', { name: service.name });
        STATE.devices.delete(service.name);
        broadcastDevices();
    });
}

// =====================
// Broadcast Updates to Clients
// =====================
function broadcastState() {
    io.emit('state', {
        streaming: STATE.isStreaming,
        device: STATE.currentDevice,
        devices: Array.from(STATE.devices.values())
    });
}

function broadcastDevices() {
    io.emit('devices', {
        devices: Array.from(STATE.devices.values())
    });
}

// =====================
// FFmpeg Video Processing
// =====================
function startFFmpeg(input) {
    LOG.info('Starting FFmpeg process', input);
    
    const args = [
        '-f', 'mpegts',           // Input format
        '-i', 'tcp://0.0.0.0:7000',  // TCP input (AirPlay stream)
        '-c:v', 'libx264',      // Video codec
        '-preset', 'ultrafast',
        '-tune', 'zerolatency',
        '-c:a', 'aac',         // Audio codec
        '-f', 'mp4',            // Output format
        '-'                     // Output to stdout
    ];
    
    try {
        STATE.ffmpegProcess = spawn(CONFIG.ffmpegPath, args);
        
        STATE.ffmpegProcess.stderr.on('data', (data) => {
            // FFmpeg outputs to stderr
            LOG.info('FFmpeg', { output: data.toString() });
        });
        
        STATE.ffmpegProcess.on('error', (err) => {
            LOG.error('FFmpeg process error', { error: err.message });
            STATE.isStreaming = false;
            broadcastState();
        });
        
        STATE.ffmpegProcess.on('exit', (code) => {
            LOG.info('FFmpeg process exited', { code });
            STATE.isStreaming = false;
            STATE.ffmpegProcess = null;
            broadcastState();
        });
        
        // Pipe FFmpeg output to web clients via Socket.IO
        STATE.ffmpegProcess.stdout.on('data', (chunk) => {
            io.emit('video-frame', chunk);
        });
        
    } catch (err) {
        LOG.error('Failed to start FFmpeg', { error: err.message });
    }
}

function stopFFmpeg() {
    if (STATE.ffmpegProcess) {
        LOG.info('Stopping FFmpeg process');
        STATE.ffmpegProcess.kill('SIGTERM');
        STATE.ffmpegProcess = null;
    }
    STATE.isStreaming = false;
}

// =====================
// TCP Server for AirPlay Stream Reception
// =====================
let tcpServer = null;

function startTCPServer() {
    const net = require('net');
    
    tcpServer = net.createServer((socket) => {
        LOG.info('AirPlay client connected', { 
            remoteAddress: socket.remoteAddress 
        });
        
        STATE.isStreaming = true;
        STATE.currentDevice = socket.remoteAddress;
        broadcastState();
        
        socket.on('data', (data) => {
            // Process incoming AirPlay stream data
            // This is where the H.264 video frames arrive
            io.emit('video-frame', data);
        });
        
        socket.on('close', () => {
            LOG.info('AirPlay client disconnected');
            STATE.isStreaming = false;
            STATE.currentDevice = null;
            broadcastState();
        });
        
        socket.on('error', (err) => {
            LOG.error('Socket error', { error: err.message });
        });
    });
    
    tcpServer.listen(CONFIG.airplayPort, '0.0.0.0', () => {
        LOG.info('AirPlay TCP server listening', { 
            port: CONFIG.airplayPort 
        });
    });
    
    tcpServer.on('error', (err) => {
        LOG.error('TCP server error', { error: err.message });
    });
}

// =====================
// Graceful Shutdown
// =====================
function gracefulShutdown(signal) {
    LOG.info('Initiating graceful shutdown', { signal });
    
    // Stop FFmpeg
    stopFFmpeg();
    
    // Close TCP server
    if (tcpServer) {
        tcpServer.close();
    }
    
    // Stop mDNS
    bonjour.destroy();
    
    // Close log file
    LOG.close();
    
    // Exit
    process.exit(0);
}

// =====================
// Signal Handlers
// =====================
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// =====================
// Start Server
// =====================
async function start() {
    LOG.init();
    LOG.info('='.repeat(50));
    LOG.info('iPhone AirPlay Receiver Starting');
    LOG.info('='.repeat(50));
    LOG.info('Configuration', CONFIG);
    
    // Start Express server
    server.listen(CONFIG.port, () => {
        LOG.info('Express server running', { port: CONFIG.port });
        LOG.info('Web UI available', { url: `http://localhost:${CONFIG.port}` });
    });
    
    // Start TCP server for AirPlay streams
    startTCPServer();
    
    // Publish AirPlay service via mDNS
    publishAirPlayService();
    
    // Start device discovery
    startDeviceDiscovery();
    
    LOG.info('AirPlay receiver ready');
}

// Start the server
start().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
});
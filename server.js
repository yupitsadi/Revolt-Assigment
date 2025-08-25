// server.js — Enhanced Node 18+ (ESM) server for Gemini Live API
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { WebSocket } from 'ws';
import { createServer } from 'http';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;
const KEY = process.env.GOOGLE_API_KEY;
const MODEL = process.env.GEMINI_MODEL || 'gemini-live-2.5-flash-preview';
const DEBUG = process.env.DEBUG === 'true';

if (!KEY) {
  console.error('❌ Missing GOOGLE_API_KEY in .env file');
  console.error('Please visit https://aistudio.google.com/ to get your API key');
  process.exit(1);
}

console.log(`🚀 Starting Revolt Voice Assistant`);
console.log(`📡 Using model: ${MODEL}`);
console.log(`🔑 API Key: ${KEY.substring(0, 8)}...${KEY.substring(KEY.length - 4)}`);
console.log(`🌐 Server will run on port ${PORT}`);

// Gemini Live API WebSocket URL
const GEMINI_LIVE_URL = 
  'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent';

const app = express();
app.use(cors());
app.use(express.static(path.join(__dirname, 'public')));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    model: MODEL, 
    timestamp: new Date().toISOString() 
  });
});

const httpServer = createServer(app);

/* ---------- Browser WebSocket upgrade ---------- */
import { WebSocketServer } from 'ws';

httpServer.on('upgrade', (req, socket, head) => {
  if (req.url === '/live') {
    const wss = new WebSocketServer({ noServer: true });
    wss.handleUpgrade(req, socket, head, (clientWS) => {
      console.log('🔌 Client connected to /live endpoint');
      bridge(clientWS);
    });
  } else {
    console.log(`❌ Invalid upgrade request: ${req.url}`);
    socket.destroy();
  }
});

/* ---------- Enhanced Bridge: Browser ↔ Gemini Live API ---------- */
function bridge(browserWS) {
  let geminiWS = null;
  const earlyBuffer = [];
  let geminiReady = false;
  let sessionActive = false;
  let connectionStartTime = Date.now();

  function safeSend(socket, data) {
    if (socket && socket.readyState === WebSocket.OPEN) {
      try {
        socket.send(data);
        if (DEBUG) {
          console.log(`📤 Sent to ${socket === browserWS ? 'browser' : 'Gemini'}:`, 
            typeof data === 'string' ? data.substring(0, 100) + '...' : `Binary data (${data.byteLength} bytes)`);
        }
      } catch (error) {
        console.error('❌ Failed to send data:', error.message);
      }
    }
  }

  function log(message, type = 'info') {
    const timestamp = new Date().toISOString();
    const duration = Date.now() - connectionStartTime;
    const prefix = type === 'error' ? '❌' : type === 'warn' ? '⚠️' : 'ℹ️';
    console.log(`${prefix} [${timestamp}] [${duration}ms] ${message}`);
  }

  // Initialize Gemini WebSocket connection
  function connectToGemini() {
    try {
      geminiWS = new WebSocket(
        `${GEMINI_LIVE_URL}?key=${KEY}`,
        { 
          headers: { 
            'Content-Type': 'application/json',
            'User-Agent': 'Revolt-Voice-Assistant/1.0'
          } 
        }
      );

      geminiWS.on('open', () => {
        log('✅ Connected to Gemini Live API');
        geminiReady = true;
        sessionActive = true;
        
        // Send setup message with proper configuration
        // Note: The API expects a different message structure
        const setupMessage = {
          setup: {
            model: MODEL
          }
        };
        
        log(`📋 Sending setup message for model: ${MODEL}`);
        safeSend(geminiWS, JSON.stringify(setupMessage));
        
        // Process any buffered messages
        if (earlyBuffer.length > 0) {
          log(`📦 Processing ${earlyBuffer.length} buffered messages`);
          earlyBuffer.forEach((bufferedData) => {
            processAudioData(bufferedData);
          });
          earlyBuffer.length = 0;
        }
      });

      geminiWS.on('message', (data) => {
        try {
          const response = JSON.parse(data.toString());
          handleGeminiResponse(response);
        } catch (e) {
          // Handle binary audio data
          if (data.byteLength > 0) {
            log(`🎵 Received binary audio data: ${data.byteLength} bytes`);
            safeSend(browserWS, data);
          }
        }
      });

      geminiWS.on('error', (error) => {
        log(`Gemini WebSocket error: ${error.message}`, 'error');
        safeSend(browserWS, JSON.stringify({ 
          error: 'Connection to AI service failed',
          details: error.message 
        }));
      });

      geminiWS.on('close', (code, reason) => {
        log(`Gemini connection closed: ${code} - ${reason.toString()}`);
        geminiReady = false;
        sessionActive = false;
        
        // Attempt to reconnect if this was unexpected
        if (code !== 1000) {
          log('🔄 Attempting to reconnect to Gemini...');
          setTimeout(connectToGemini, 2000);
        }
      });

    } catch (error) {
      log(`Failed to create Gemini connection: ${error.message}`, 'error');
      safeSend(browserWS, JSON.stringify({ 
        error: 'Failed to connect to AI service',
        details: error.message 
      }));
    }
  }

  // Handle Gemini API responses
  function handleGeminiResponse(response) {
    if (DEBUG) {
      console.log('📥 Gemini response:', JSON.stringify(response, null, 2));
    }

    try {
      // Handle different response types
      if (response.serverContent?.modelTurn?.parts) {
        const parts = response.serverContent.modelTurn.parts;
        
        for (const part of parts) {
          if (part.inlineData?.mimeType?.startsWith('audio/')) {
            log(`🎵 Processing audio response: ${part.inlineData.mimeType}`);
            // Convert base64 audio data to binary
            const audioData = Buffer.from(part.inlineData.data, 'base64');
            safeSend(browserWS, audioData);
          }
        }
      }
      
      // Forward full response for debugging and client-side processing
      safeSend(browserWS, JSON.stringify(response));
      
    } catch (error) {
      log(`Error processing Gemini response: ${error.message}`, 'error');
    }
  }

  // Process audio data with proper formatting
  function processAudioData(audioData) {
    if (!geminiReady || !sessionActive) {
      earlyBuffer.push(audioData);
      return;
    }

    try {
      // Send audio data using the correct Gemini Live API format
      const message = {
        realtimeInput: {
          audio: {
            data: Buffer.from(audioData).toString('base64'),
            mimeType: 'audio/webm;codecs=opus'
          }
        }
      };
      
      safeSend(geminiWS, JSON.stringify(message));
      
    } catch (error) {
      log(`Error processing audio data: ${error.message}`, 'error');
    }
  }

  // Handle browser messages
  browserWS.on('message', (data) => {
    try {
      // Check if it's JSON (control message) or binary (audio)
      const message = JSON.parse(data.toString());
      
      if (message.type === 'session_update') {
        sessionActive = message.active !== false;
        log(`Session state: ${sessionActive ? 'Active' : 'Inactive'}`);
        return;
      }
      
      if (message.type === 'interrupt') {
        log('User interruption detected');
        return;
      }
      
      // Forward valid Gemini protocol messages
      if (geminiReady && (message.clientContent || message.setup)) {
        safeSend(geminiWS, data);
      } else if (!geminiReady) {
        earlyBuffer.push(data);
      }
    } catch (e) {
      // Binary audio data - process directly
      if (data.byteLength > 0) {
        processAudioData(data);
      } else if (!geminiReady) {
        earlyBuffer.push(data);
      }
    }
  });

  // Browser WebSocket event handlers
  browserWS.on('close', (code, reason) => {
    log(`Browser disconnected: ${code} - ${reason.toString()}`);
    if (geminiWS && geminiWS.readyState === WebSocket.OPEN) {
      geminiWS.close(1000, 'Browser disconnected');
    }
  });

  browserWS.on('error', (error) => {
    log(`Browser WebSocket error: ${error.message}`, 'error');
  });

  // Start the connection process
  connectToGemini();
}

// Start the server
httpServer.listen(PORT, () => {
  console.log(`\n🎉 Revolt Voice Assistant is running!`);
  console.log(`🌐 Open your browser and navigate to: http://localhost:${PORT}`);
  console.log(`📡 WebSocket endpoint: ws://localhost:${PORT}/live`);
  console.log(`🔑 Using Gemini model: ${MODEL}`);
  console.log(`\n💡 Make sure you have a valid GOOGLE_API_KEY in your .env file`);
  console.log(`📚 For help, visit: https://ai.google.dev/gemini-api/docs/live\n`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down gracefully...');
  httpServer.close(() => {
    console.log('✅ Server closed');
    process.exit(0);
  });
});

process.on('SIGTERM', () => {
  console.log('\n🛑 Received SIGTERM, shutting down...');
  httpServer.close(() => {
    console.log('✅ Server closed');
    process.exit(0);
  });
});
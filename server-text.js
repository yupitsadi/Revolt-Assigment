// server-text.js — Text-based Gemini API server (while waiting for Live API access)
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;
const KEY = process.env.GOOGLE_API_KEY;
const MODEL = process.env.GEMINI_MODEL || 'gemini-1.5-flash';
const DEBUG = process.env.DEBUG === 'true';

if (!KEY) {
  console.error('❌ Missing GOOGLE_API_KEY in .env file');
  console.error('Please visit https://aistudio.google.com/ to get your API key');
  process.exit(1);
}

console.log(`🚀 Starting Revolt Text Assistant (Text Mode)`);
console.log(`📡 Using model: ${MODEL}`);
console.log(`🔑 API Key: ${KEY.substring(0, 8)}...${KEY.substring(KEY.length - 4)}`);
console.log(`🌐 Server will run on port ${PORT}`);
console.log(`💡 Note: This is a text-based version while you wait for Live API access`);

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    model: MODEL, 
    mode: 'text',
    timestamp: new Date().toISOString() 
  });
});

// Text chat endpoint
app.post('/chat', async (req, res) => {
  try {
    const { message } = req.body;
    
    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    console.log(`📝 Received message: ${message.substring(0, 100)}...`);

    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${KEY}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: `You are Rev, the official voice assistant for Revolt Motors. Keep responses brief, conversational, and under 100 words. Only discuss Revolt electric motorcycles (RV400, RV400 BRZ), features, specifications, pricing, booking and service information, and electric mobility topics. Politely redirect non-Revolt topics back to Revolt Motors. Be friendly, helpful, and enthusiastic about electric mobility.

User message: ${message}`
          }]
        }]
      })
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error('❌ Gemini API error:', response.status, errorData);
      throw new Error(`Gemini API error: ${response.status}`);
    }

    const data = await response.json();
    const aiResponse = data.candidates?.[0]?.content?.parts?.[0]?.text || 'Sorry, I could not generate a response.';

    console.log(`🤖 AI Response: ${aiResponse.substring(0, 100)}...`);

    res.json({
      response: aiResponse,
      model: MODEL,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Chat error:', error.message);
    res.status(500).json({ 
      error: 'Failed to process message',
      details: error.message 
    });
  }
});

// Start the server
const httpServer = createServer(app);

httpServer.listen(PORT, () => {
  console.log(`\n🎉 Revolt Text Assistant is running!`);
  console.log(`🌐 Open your browser and navigate to: http://localhost:${PORT}`);
  console.log(`📝 Chat endpoint: POST http://localhost:${PORT}/chat`);
  console.log(`🔑 Using Gemini model: ${MODEL}`);
  console.log(`\n💡 This is a text-based version while you wait for Live API access`);
  console.log(`📚 For Live API access, visit: https://ai.google.dev/gemini-api/docs/live\n`);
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

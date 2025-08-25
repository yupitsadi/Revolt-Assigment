#!/usr/bin/env node

// test-gemini.js - Simple test script for Gemini Live API
import 'dotenv/config';
import { WebSocket } from 'ws';

const API_KEY = process.env.GOOGLE_API_KEY;
const MODEL = process.env.GEMINI_MODEL || 'gemini-2.0-flash-live-001';

if (!API_KEY) {
  console.error('❌ Missing GOOGLE_API_KEY in .env file');
  console.error('Please create a .env file with your Google Gemini API key');
  process.exit(1);
}

console.log('🧪 Testing Gemini Live API Connection');
console.log(`🔑 API Key: ${API_KEY.substring(0, 8)}...${API_KEY.substring(API_KEY.length - 4)}`);
console.log(`🤖 Model: ${MODEL}`);
console.log('');

// Try different WebSocket endpoints for Live API
const GEMINI_LIVE_URLS = [
  'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent',
  'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.GenerateContent',
  'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.StreamGenerateContent'
];

async function testConnection() {
  for (let i = 0; i < GEMINI_LIVE_URLS.length; i++) {
    const url = GEMINI_LIVE_URLS[i];
    console.log(`🔌 Testing endpoint ${i + 1}/${GEMINI_LIVE_URLS.length}: ${url}`);
    
    try {
      const result = await testEndpoint(url);
      if (result) {
        console.log(`✅ Success with endpoint: ${url}`);
        return result;
      }
    } catch (error) {
      console.log(`❌ Failed with endpoint ${i + 1}: ${error.message}`);
    }
  }
  
  throw new Error('All endpoints failed');
}

async function testEndpoint(url) {
  return new Promise((resolve, reject) => {
    console.log('🔌 Connecting to Gemini Live API...');
    
    const ws = new WebSocket(
      `${url}?key=${API_KEY}`,
      { 
        headers: { 
          'Content-Type': 'application/json',
          'User-Agent': 'Revolt-Voice-Assistant-Test/1.0'
        } 
      }
    );

    let connected = false;
    let setupSent = false;
    let responseReceived = false;

    const timeout = setTimeout(() => {
      if (!connected) {
        console.error('⏰ Connection timeout');
        ws.close();
        reject(new Error('Connection timeout'));
      }
    }, 10000);

    ws.on('open', () => {
      console.log('✅ WebSocket connection established');
      connected = true;
      clearTimeout(timeout);
      
      // Send setup message
      const setupMessage = {
        setup: {
          model: MODEL
        }
      };
      
      console.log('📋 Sending setup message...');
      ws.send(JSON.stringify(setupMessage));
      setupSent = true;
    });

    ws.on('message', (data) => {
      try {
        const response = JSON.parse(data.toString());
        console.log('📥 Received response:', JSON.stringify(response, null, 2));
        
        if (response.setupComplete) {
          console.log('✅ Setup completed successfully!');
          setupSent = true;
          
          // After setup, send a test audio input to get a response
          console.log('🎵 Sending test audio input...');
          const testAudioMessage = {
            realtimeInput: {
              audio: {
                data: Buffer.from('test-audio-data').toString('base64'),
                mimeType: 'audio/pcm;rate=16000'
              }
            }
          };
          ws.send(JSON.stringify(testAudioMessage));
        }
        
        if (response.serverContent?.modelTurn?.parts) {
          console.log('🎯 Model response received successfully!');
          responseReceived = true;
          
          // Close connection after successful response
          setTimeout(() => {
            ws.close(1000, 'Test completed successfully');
          }, 1000);
        }
      } catch (e) {
        console.log('📦 Received non-JSON data (likely audio):', data.byteLength, 'bytes');
      }
    });

    ws.on('error', (error) => {
      console.error('❌ WebSocket error:', error.message);
      clearTimeout(timeout);
      reject(error);
    });

    ws.on('close', (code, reason) => {
      console.log(`🔌 Connection closed: ${code} - ${reason.toString()}`);
      
      if (code === 1000 && responseReceived) {
        console.log('✅ Test completed successfully!');
        resolve(true);
      } else if (!connected) {
        reject(new Error(`Connection failed: ${reason}`));
      } else if (!setupSent) {
        reject(new Error('No response received from model'));
      } else if (!responseReceived) {
        reject(new Error('No response received from model'));
      }
    });
  });
}

// Run the test
testConnection()
  .then(() => {
    console.log('\n🎉 Gemini Live API test passed!');
    console.log('🚀 Your setup is working correctly.');
    console.log('\nNext steps:');
    console.log('1. Start the server: npm start');
    console.log('2. Open http://localhost:3000 in your browser');
    console.log('3. Click the microphone and start talking!');
  })
  .catch((error) => {
    console.error('\n❌ Test failed:', error.message);
    console.log('\nTroubleshooting tips:');
    console.log('1. Check your API key is valid at https://aistudio.google.com/');
    console.log('2. Ensure you have access to the Live API');
    console.log('3. Verify the model name is correct');
    console.log('4. Check your internet connection');
    console.log('5. Visit https://ai.google.dev/gemini-api/docs/live for help');
    process.exit(1);
  });

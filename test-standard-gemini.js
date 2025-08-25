#!/usr/bin/env node

// test-standard-gemini.js - Test standard Gemini API to check model availability
import 'dotenv/config';

const API_KEY = process.env.GOOGLE_API_KEY;

if (!API_KEY) {
  console.error('❌ Missing GOOGLE_API_KEY in .env file');
  process.exit(1);
}

console.log('🧪 Testing Standard Gemini API Model Availability');
console.log(`🔑 API Key: ${API_KEY.substring(0, 8)}...${API_KEY.substring(API_KEY.length - 4)}`);
console.log('');

async function testStandardAPI() {
  try {
    // Test with a simple text generation request
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${API_KEY}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: "Hello! Can you confirm you're working? Please respond with just 'Yes, I am working!'"
          }]
        }]
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    console.log('✅ Standard Gemini API is working!');
    console.log('📥 Response:', JSON.stringify(data, null, 2));
    
    // Now let's check what models are available
    console.log('\n🔍 Checking available models...');
    const modelsResponse = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${API_KEY}`);
    
    if (modelsResponse.ok) {
      const modelsData = await modelsResponse.json();
      console.log('📋 Available models:');
      modelsData.models?.forEach(model => {
        console.log(`  - ${model.name} (${model.displayName || 'No display name'})`);
      });
    }
    
    return true;
    
  } catch (error) {
    console.error('❌ Standard API test failed:', error.message);
    return false;
  }
}

// Run the test
testStandardAPI()
  .then((success) => {
    if (success) {
      console.log('\n🎉 Standard Gemini API test passed!');
      console.log('💡 This means your API key is valid, but the Live API models might need different access.');
      console.log('\nNext steps:');
      console.log('1. Check if you have Live API access enabled');
      console.log('2. Visit https://aistudio.google.com/ to verify Live API permissions');
      console.log('3. The models might be in preview or require special access');
    }
  })
  .catch((error) => {
    console.error('\n❌ Test failed:', error.message);
    console.log('\nTroubleshooting tips:');
    console.log('1. Check your API key is valid at https://aistudio.google.com/');
    console.log('2. Ensure you have basic Gemini API access');
    console.log('3. Check your internet connection');
  });

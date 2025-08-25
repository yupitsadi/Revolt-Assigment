# Quick Setup Guide - Revolt Voice Assistant

## 🚀 Get Started in 3 Steps

### 1. Get Your Google Gemini API Key
- Visit [Google AI Studio](https://aistudio.google.com/)
- Sign in with your Google account
- Create a new project or select existing one
- Click "Get API key" and copy the key

### 2. Create Environment File
Create a `.env` file in the project root:
```bash
GOOGLE_API_KEY=your_actual_api_key_here
GEMINI_MODEL=gemini-live-2.5-flash-preview
PORT=3000
DEBUG=false
```

### 3. Test & Run
```bash
# Install dependencies
npm install

# Test your API key
npm test

# Start the voice assistant
npm start

# Open http://localhost:3000 in your browser
```

## 🎯 What You'll Get

- **Real-time voice conversations** with AI about Revolt Motors
- **Low-latency responses** using Gemini Live API
- **Professional UI** designed for electric mobility enthusiasts
- **WebSocket-based** architecture for smooth streaming

## 🔧 Troubleshooting

### Common Issues:
- **"Missing API key"**: Check your `.env` file exists and has the correct key
- **Connection failed**: Verify your API key has Live API access
- **Microphone not working**: Check browser permissions and use HTTPS in production

### Need Help?
- Run `npm test` to diagnose connection issues
- Check the [README.md](README.md) for detailed documentation
- Visit [Gemini Live API docs](https://ai.google.dev/gemini-api/docs/live)

## 🎙️ Try It Out

1. Click the microphone button
2. Grant microphone permissions
3. Ask about Revolt electric motorcycles:
   - "Tell me about the RV400"
   - "What are the features of Revolt bikes?"
   - "How do I book a test ride?"

---

**Ready to revolutionize your electric mobility experience?** ⚡

# Revolt Voice Assistant - Gemini Live API

A real-time voice assistant built with Google's Gemini Live API, specifically designed for Revolt Motors electric vehicles. This application enables natural, low-latency voice conversations with AI assistance.

## Features

- 🎙️ **Real-time Voice Interaction**: Stream audio directly to Gemini Live API
- ⚡ **Low Latency**: WebSocket-based communication for instant responses
- 🎧 **High-Quality Audio**: Support for both native audio and half-cascade models
- 🔄 **Bidirectional Streaming**: Continuous audio input and output
- 🎯 **Revolt Motors Focus**: Specialized knowledge about electric motorcycles
- 📱 **Responsive UI**: Modern, mobile-friendly interface
- ⌨️ **Keyboard Shortcuts**: Space to toggle, Escape to stop

## Prerequisites

- Node.js 18+ (ESM support required)
- Google Gemini API key
- Microphone access in your browser
- Modern browser with WebRTC support

## Installation

1. **Clone and install dependencies:**
   ```bash
   npm install
   ```

2. **Set up environment variables:**
   Create a `.env` file in the root directory:
   ```bash
   # Google Gemini API Configuration
   GOOGLE_API_KEY=your_google_api_key_here
   
   # Gemini Model Selection
   # Choose one of these models:
   # - gemini-2.5-flash-preview-native-audio-dialog (Native audio - best quality)
   # - gemini-2.5-flash-exp-native-audio-thinking-dialog (Native audio with thinking)
   # - gemini-live-2.5-flash-preview (Half-cascade - production ready)
   # - gemini-2.0-flash-live-001 (Half-cascade - stable)
   GEMINI_MODEL=gemini-live-2.5-flash-preview
   
   # Server Configuration
   PORT=3000
   
   # Optional: Enable debug logging
   DEBUG=false
   ```

3. **Get your Google Gemini API key:**
   - Visit [Google AI Studio](https://aistudio.google.com/)
   - Create a new project or select existing one
   - Generate an API key
   - Add it to your `.env` file

## Usage

1. **Start the server:**
   ```bash
   npm start
   # or for development with auto-reload:
   npm run dev
   ```

2. **Open your browser:**
   Navigate to `http://localhost:3000`

3. **Start a conversation:**
   - Click the microphone button
   - Grant microphone permissions
   - Speak naturally about Revolt Motors topics

## Model Selection

### Native Audio Models (Best Quality)
- **`gemini-2.5-flash-preview-native-audio-dialog`**: Most natural speech, multilingual support
- **`gemini-2.5-flash-exp-native-audio-thinking-dialog`**: Includes "thinking" capabilities

### Half-Cascade Models (Production Ready)
- **`gemini-live-2.5-flash-preview`**: Balanced performance and reliability
- **`gemini-2.0-flash-live-001`**: Stable, production-ready option

## Architecture

```
Browser (WebRTC) ↔ WebSocket Server ↔ Gemini Live API
     ↑                    ↑                    ↑
  Audio I/O         Audio Processing    AI Response
```

- **Client-side**: Handles microphone input and audio playback
- **Server-side**: Bridges WebSocket connections and manages Gemini sessions
- **Gemini Live API**: Processes audio streams and generates responses

## API Endpoints

- `GET /` - Main application interface
- `WS /live` - WebSocket endpoint for real-time communication

## Audio Specifications

- **Input**: 16-bit PCM, 16kHz, mono (WebRTC Opus)
- **Output**: 24kHz sample rate
- **Format**: WebM with Opus codec

## Troubleshooting

### Common Issues

1. **"Missing GOOGLE_API_KEY" error:**
   - Ensure `.env` file exists and contains valid API key
   - Restart server after adding environment variables

2. **Microphone permission denied:**
   - Check browser permissions
   - Ensure HTTPS (required for WebRTC in production)

3. **Audio not playing:**
   - Check browser console for errors
   - Verify audio context is resumed
   - Ensure speakers/headphones are connected

4. **Connection failures:**
   - Verify API key is valid and has Live API access
   - Check network connectivity
   - Ensure model name is correct

### Debug Mode

Enable debug logging by setting `DEBUG=true` in your `.env` file to see detailed connection and audio processing information.

## Development

### Project Structure
```
├── server.js              # WebSocket server and Gemini bridge
├── public/
│   ├── index.html        # Main UI
│   └── script.js         # Client-side logic
├── package.json          # Dependencies and scripts
└── README.md            # This file
```

### Key Components

- **`RevoltVoiceAssistant` class**: Manages audio recording, playback, and WebSocket communication
- **WebSocket bridge**: Handles real-time data flow between client and Gemini
- **Audio processing**: Converts between different audio formats and sample rates

## Security Notes

- **Never expose API keys in client-side code**
- **Use ephemeral tokens for production client-to-server applications**
- **Implement proper authentication for production use**

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Support

For issues related to:
- **This application**: Check the troubleshooting section above
- **Gemini Live API**: Visit [Google AI Documentation](https://ai.google.dev/gemini-api/docs/live)
- **Revolt Motors**: Visit [revoltmotors.com](https://revoltmotors.com)

---

Built with ❤️ for the electric mobility revolution

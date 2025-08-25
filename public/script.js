// public/script.js — Enhanced browser client
class RevoltVoiceAssistant {
  constructor() {
    this.ws = null;
    this.audioContext = null;
    this.mediaRecorder = null;
    this.stream = null;
    this.isActive = false;
    this.isMuted = false;
    this.audioQueue = [];
    this.isPlaying = false;
    
    // DOM elements
    this.voiceBtn = document.getElementById('voiceBtn');
    this.status = document.getElementById('status');
    this.muteBtn = document.getElementById('muteBtn');
    this.stopBtn = document.getElementById('stopBtn');
    this.waves = document.querySelector('.waves');
    
    this.bindEvents();
  }
  
  bindEvents() {
    this.voiceBtn.addEventListener('click', () => this.toggleConversation());
    this.muteBtn.addEventListener('click', () => this.toggleMute());
    this.stopBtn.addEventListener('click', () => this.stopConversation());
    
    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        this.toggleConversation();
      }
      if (e.key === 'Escape') {
        this.stopConversation();
      }
    });
  }
  
  updateStatus(message, type = '') {
    this.status.textContent = message;
    this.status.className = `status ${type}`;
  }
  
  updateButton(state) {
    this.voiceBtn.className = `voice-button ${state}`;
    
    switch (state) {
      case 'active':
        this.voiceBtn.textContent = '🔴';
        this.voiceBtn.title = 'Stop conversation';
        break;
      case 'listening':
        this.voiceBtn.textContent = '👂';
        this.voiceBtn.title = 'Listening...';
        this.waves.classList.add('active');
        break;
      default:
        this.voiceBtn.textContent = '🎙️';
        this.voiceBtn.title = 'Start voice conversation';
        this.waves.classList.remove('active');
    }
  }
  
  async toggleConversation() {
    if (this.isActive) {
      // If currently active and AI is speaking, interrupt
      if (this.isPlaying) {
        this.interrupt();
        return;
      }
      // Otherwise stop the conversation
      this.stopConversation();
    } else {
      await this.startConversation();
    }
  }
  
  async startConversation() {
    if (this.isActive) return;
    
    try {
      this.updateStatus('Connecting...', 'connecting');
      this.updateButton('active');
      
      // Initialize audio context
      this.audioContext = new AudioContext({ 
        sampleRate: 24000,
        latencyHint: 'interactive'
      });
      
      // Resume audio context if suspended
      if (this.audioContext.state === 'suspended') {
        await this.audioContext.resume();
      }
      
      // Get microphone access
      this.stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          channelCount: 1,
          sampleRate: 16000,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });
      
      // Setup WebSocket connection
      const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${location.host}/live`;
      this.ws = new WebSocket(wsUrl);
      this.ws.binaryType = 'arraybuffer';
      
      this.ws.onopen = () => {
        this.updateStatus('Connected! You can speak now.', 'ready');
        this.isActive = true;
        
        // Send session start message to activate the conversation
        this.ws.send(JSON.stringify({
          type: 'session_update',
          action: 'start'
        }));
        
        this.setupRecording();
      };
      
      this.ws.onmessage = async (event) => {
        if (event.data instanceof ArrayBuffer) {
          // Audio data from Gemini
          await this.playAudio(event.data);
        } else {
          // JSON response
          try {
            const response = JSON.parse(event.data);
            this.handleServerResponse(response);
          } catch (e) {
            console.log('Non-JSON message:', event.data);
          }
        }
      };
      
      this.ws.onclose = (event) => {
        console.log('WebSocket closed:', event.code, event.reason);
        this.cleanup();
      };
      
      this.ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        this.updateStatus('Connection failed. Please try again.', 'error');
        this.cleanup();
      };
      
    } catch (error) {
      console.error('Failed to start conversation:', error);
      this.updateStatus('Failed to start. Check microphone permissions.', 'error');
      this.cleanup();
    }
  }
  
  setupRecording() {
    try {
      // Create MediaRecorder for audio streaming
      const options = {
        mimeType: 'audio/webm;codecs=opus',
        audioBitsPerSecond: 16000
      };
      
      this.mediaRecorder = new MediaRecorder(this.stream, options);
      
      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0 && this.ws && this.ws.readyState === WebSocket.OPEN && !this.isMuted) {
          // Send binary audio data directly - Gemini will handle it via realtimeInput
          this.ws.send(event.data);
          
          if (!this.isPlaying) { // Only update UI if not currently playing AI response
            this.updateStatus('Listening...', 'listening');
            this.updateButton('listening');
          }
        }
      };
      
      this.mediaRecorder.onerror = (error) => {
        console.error('MediaRecorder error:', error);
        this.updateStatus('Recording error occurred', 'error');
      };
      
      // Start recording with frequent data events for real-time streaming
      this.mediaRecorder.start(100); // Send data every 100ms
      
    } catch (error) {
      console.error('Failed to setup recording:', error);
      this.updateStatus('Failed to setup microphone', 'error');
    }
  }
  
  async playAudio(audioData) {
    try {
      if (this.isPlaying) {
        this.audioQueue.push(audioData);
        return;
      }
      
      this.isPlaying = true;
      this.updateStatus('Assistant speaking...', 'speaking');
      
      // Decode and play audio
      const audioBuffer = await this.audioContext.decodeAudioData(audioData.slice());
      const source = this.audioContext.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(this.audioContext.destination);
      
      source.onended = () => {
        this.isPlaying = false;
        
        // Play next audio in queue
        if (this.audioQueue.length > 0) {
          const nextAudio = this.audioQueue.shift();
          this.playAudio(nextAudio);
        } else if (this.isActive) {
          this.updateStatus('Listening...', 'listening');
          this.updateButton('listening');
        }
      };
      
      source.start(0);
      
    } catch (error) {
      console.error('Audio playback error:', error);
      this.isPlaying = false;
      
      // Try to play next in queue
      if (this.audioQueue.length > 0) {
        const nextAudio = this.audioQueue.shift();
        this.playAudio(nextAudio);
      }
    }
  }
  
  handleServerResponse(response) {
    // Handle different types of server responses
    if (response.error) {
      this.updateStatus(`Error: ${response.error}`, 'error');
      console.error('Server error:', response.error);
    } else if (response.serverContent) {
      // Handle Gemini server content
      if (response.serverContent.modelTurn && response.serverContent.modelTurn.parts) {
        // Process model response parts
        for (const part of response.serverContent.modelTurn.parts) {
          if (part.inlineData && part.inlineData.mimeType?.startsWith('audio/')) {
            // Convert base64 audio data to ArrayBuffer for playback
            const audioData = Uint8Array.from(atob(part.inlineData.data), c => c.charCodeAt(0));
            this.playAudio(audioData.buffer);
          }
        }
      }
    } else if (response.outputAudio) {
      // Handle direct audio output from Gemini
      if (response.outputAudio.data) {
        const audioData = Uint8Array.from(atob(response.outputAudio.data), c => c.charCodeAt(0));
        this.playAudio(audioData.buffer);
      }
    }
    
    // Log server responses for debugging
    console.log('Server response:', response);
  }
  
  toggleMute() {
    this.isMuted = !this.isMuted;
    this.muteBtn.textContent = this.isMuted ? '🔊 Unmute' : '🔇 Mute';
    
    if (this.isMuted) {
      this.updateStatus('Microphone muted', 'ready');
    } else if (this.isActive) {
      this.updateStatus('Listening...', 'listening');
    }
  }
  
  stopConversation() {
    if (!this.isActive) return;
    
    this.updateStatus('Stopping conversation...', '');
    this.cleanup();
  }
  
  cleanup() {
    this.isActive = false;
    this.isPlaying = false;
    this.isMuted = false;
    this.audioQueue = [];
    
    // Send session stop message
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({
        type: 'session_update',
        action: 'stop'
      }));
    }
    
    // Stop media recorder
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      this.mediaRecorder.stop();
    }
    this.mediaRecorder = null;
    
    // Close WebSocket
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    
    // Stop media stream
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = null;
    }
    
    // Close audio context
    if (this.audioContext && this.audioContext.state !== 'closed') {
      this.audioContext.close();
    }
    this.audioContext = null;
    
    // Reset UI
    this.updateStatus('Click the microphone to start', '');
    this.updateButton('');
    this.muteBtn.textContent = '🔇 Mute';
  }
  
  // Handle interruptions (user speaks while AI is talking)
  interrupt() {
    if (this.isPlaying) {
      // Stop current audio
      this.audioQueue = []; // Clear queue
      this.isPlaying = false;
      
      this.updateStatus('Listening...', 'listening');
      this.updateButton('listening');
    }
  }
}

// Initialize the application
const assistant = new RevoltVoiceAssistant();

// Handle page visibility changes
document.addEventListener('visibilitychange', () => {
  if (document.hidden && assistant.isActive) {
    console.log('Page hidden, maintaining connection');
  }
});

// Handle before page unload
window.addEventListener('beforeunload', () => {
  assistant.cleanup();
});

console.log('🚀 Revolt Voice Assistant initialized');
console.log('💡 Press Space to toggle conversation, Escape to stop');
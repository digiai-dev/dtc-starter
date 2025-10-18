# Frontend Voice Chat Component - Implementation Prompt

Copy and paste this prompt to your AI assistant (Claude, ChatGPT, etc.) to generate the frontend code:

---

I need a React voice chat component for an e-commerce AI assistant. The backend APIs are already implemented.

## Requirements:

### Features:
1. Voice recording with visual feedback
2. Speech-to-text transcription
3. Text-to-speech responses
4. Regular text chat (keyboard input)
5. Message history display
6. Audio playback controls

### Backend APIs (already implemented):

**1. Transcribe Audio:**
- POST http://localhost:9000/store/chat/transcribe
- Body: FormData with 'audio' field
- Returns: { text: string, cartId: string }

**2. Chat (with optional voice):**
- POST http://localhost:9000/store/chat?voice=true
- Body: { message: string }
- Returns: { response: string, cartId: string, audioUrl?: string }

**3. Audio Stream:**
- GET http://localhost:9000/store/chat/audio/{filename}
- Returns: MP3 audio stream

### Technical Requirements:

1. **Use MediaRecorder API** for voice recording
   - Support WebM/OGG formats
   - Max recording duration: 60 seconds
   - Show recording time

2. **UI Components needed:**
   - Record button with microphone icon
   - Stop recording button
   - Voice mode toggle
   - Message input field
   - Send button
   - Message bubbles (user/assistant)
   - Audio player in assistant messages
   - Loading states

3. **State Management:**
   - isRecording
   - isTranscribing
   - isProcessing
   - messages array
   - voiceMode (on/off)

4. **Styling:**
   - Modern, clean design
   - Mobile responsive
   - Recording animation/pulse effect
   - Waveform visualization (bonus)

5. **Error Handling:**
   - Microphone permission denied
   - Recording failed
   - Transcription failed
   - Network errors
   - Show user-friendly error messages

### Component Structure:

VoiceChatWidget/
  ├── RecordButton - Mic button with recording state
  ├── MessageList - Display chat history
  ├── MessageInput - Text input with send button
  ├── AudioPlayer - Play AI voice responses
  ├── VoiceToggle - Enable/disable voice mode
  └── LoadingIndicator - Show processing states

### Example Flow:

1. User clicks record button
2. Browser requests mic permission
3. Start recording, show visual feedback
4. User clicks stop or auto-stop at 60s
5. Upload audio to /store/chat/transcribe
6. Display transcribed text in chat
7. Send text to /store/chat?voice=true
8. Display AI response text
9. Auto-play audio response
10. Show replay button

### Fetch Configuration:

All requests must include:
```javascript
{
  credentials: 'include' // Required for cookies
}
```

### TypeScript Types:

```typescript
interface Message {
  role: 'user' | 'assistant';
  content: string;
  audioUrl?: string;
  timestamp: Date;
}

interface TranscribeResponse {
  text: string;
  cartId: string;
}

interface ChatResponse {
  response: string;
  cartId: string;
  audioUrl?: string;
}
```

Please generate:
1. Complete React component code (TypeScript)
2. All TypeScript types and interfaces
3. CSS/Tailwind styling
4. Error handling
5. Loading states
6. Audio recording utility
7. Usage example

Make it production-ready with proper error handling and user feedback.

---

## Additional Context:

- This is for a Medusa e-commerce store
- The AI assistant helps customers browse products and manage their cart
- Voice responses use ElevenLabs TTS (natural sounding)
- Speech recognition uses ElevenLabs STT (99 languages, 98%+ accuracy)
- The component should be embeddable in any page
- Should work on both desktop and mobile
- Prefer Tailwind CSS for styling

## Nice-to-have features:

- Keyboard shortcuts (spacebar to record)
- Voice activity detection (auto-stop when silent)
- Transcript editing before sending
- Voice selection (different AI voices)
- Download conversation transcript
- Dark mode support

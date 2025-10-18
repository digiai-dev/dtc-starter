# Voice Chat Integration Guide

## Overview

The AI chat now supports voice interactions powered by ElevenLabs:
- **Speech-to-Text (STT)**: Convert customer voice to text
- **Text-to-Speech (TTS)**: Convert AI responses to natural voice

## Architecture

### Backend Components

1. **ElevenLabs Service** (`src/services/elevenlabs.ts`)
   - `transcribeAudio()` - Convert audio to text
   - `textToSpeech()` - Convert text to audio
   - Uses Scribe v1 model for STT (98%+ accuracy across 99 languages)
   - Uses Flash v2.5 model for TTS (low latency)

2. **API Endpoints**
   - `POST /store/chat/transcribe` - Convert audio to text
   - `POST /store/chat?voice=true` - Get text + audio responses
   - `GET /store/chat/audio/:filename` - Stream audio files

### API Endpoints Detail

#### 1. POST `/store/chat/transcribe`

Convert voice to text.

**Request:**
- Method: `POST`
- Content-Type: `multipart/form-data`
- Body: FormData with `audio` field (audio file)
- Supported formats: MP3, WAV, WebM, OGG, M4A, MP4
- Max file size: 25MB

**Response:**
```json
{
  "text": "I want to buy a smartphone",
  "cartId": "cart_01JXXXXX"
}
```

**Example:**
```javascript
const formData = new FormData();
formData.append('audio', audioBlob, 'recording.webm');

const response = await fetch('http://localhost:9000/store/chat/transcribe', {
  method: 'POST',
  credentials: 'include',
  body: formData
});

const { text, cartId } = await response.json();
```

---

#### 2. POST `/store/chat?voice=true`

Send message and optionally get voice response.

**Request:**
- Method: `POST`
- Content-Type: `application/json`
- Query params: `?voice=true` (optional)
- Body:
```json
{
  "message": "Show me some smartphones"
}
```

**Response:**
```json
{
  "response": "I found some great smartphones for you...",
  "cartId": "cart_01JXXXXX",
  "audioFileName": "speech-1234567890.mp3"
}
```

**Example:**
```javascript
const response = await fetch('http://localhost:9000/store/chat?voice=true', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  credentials: 'include',
  body: JSON.stringify({ message: 'Show me smartphones' })
});

const { response: text, audioFileName } = await response.json();

// Play audio
if (audioFileName) {
  const audio = new Audio(`http://localhost:9000/store/chat/audio/${audioFileName}`);
  audio.play();
}
```

---

#### 3. GET `/store/chat/audio/:filename`

Stream generated audio file.

**Request:**
- Method: `GET`
- Path: `/store/chat/audio/speech-1234567890.mp3`

**Response:**
- Content-Type: `audio/mpeg`
- Audio stream

---

## Voice Chat Flow

```
User clicks "Record" button
  ↓
Start recording (MediaRecorder API)
  ↓
User clicks "Stop"
  ↓
POST /store/chat/transcribe (audio blob)
  ↓
Display transcribed text in chat
  ↓
POST /store/chat?voice=true (text message)
  ↓
Display AI response text + Play audio
```

---

## Frontend Integration

### Required Features

1. **Audio Recording**
   - Use MediaRecorder API
   - Record in WebM/OGG format
   - Show recording indicator

2. **Audio Playback**
   - Use HTML5 Audio element
   - Show playback controls
   - Auto-play AI responses (optional)

3. **UI States**
   - Idle (ready to record)
   - Recording (showing waveform/animation)
   - Transcribing (loading state)
   - Playing (audio playback)

---

## Frontend Implementation Prompt

Use this prompt to generate the frontend code:

```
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

Please generate:
1. Complete React component code
2. TypeScript types
3. CSS/Tailwind styling
4. Error handling
5. Loading states
6. Audio recording utility
7. Usage example

Make it production-ready with proper error handling and user feedback.
```

---

## Configuration

### Environment Variables

Add to `.env`:
```bash
ELEVENLABS_API_KEY=your_api_key_here
```

### Voice Settings

You can customize the voice by editing `src/services/elevenlabs.ts`:

```typescript
// Change voice
voice_id: "21m00Tcm4TlvDq8ikWAM", // Rachel (default)
// Other popular voices:
// "EXAVITQu4vr4xnSDxMaL" - Bella
// "ErXwobaYiN019PkySvjV" - Antoni
// "MF3mGyEYCl7XYWbV9V6O" - Elli

// Change model
model_id: "eleven_flash_v2_5", // Low latency (default)
// "eleven_multilingual_v2" - Higher quality, slower

// Change format
output_format: "mp3_44100_128", // 128kbps MP3 (default)
// "mp3_44100_192" - Higher quality
// "pcm_16000" - Raw PCM
```

### STT Language

Auto-detects by default. To specify language, edit `src/api/store/chat/transcribe/route.ts`:

```typescript
language_code: "en", // English (default)
// "es" - Spanish
// "fr" - French
// "de" - German
// etc. (supports 99 languages)
```

---

## File Structure

```
src/
├── services/
│   └── elevenlabs.ts          # ElevenLabs STT/TTS utilities
├── api/store/chat/
│   ├── route.ts               # Main chat (updated for voice)
│   ├── transcribe/
│   │   └── route.ts           # Speech-to-text endpoint
│   └── audio/[filename]/
│       └── route.ts           # Audio file serving
public/
├── audio/                     # Generated TTS files (auto-created)
└── temp/                      # Temporary transcription files
```

---

## Testing

### 1. Test Speech-to-Text

```bash
curl -X POST http://localhost:9000/store/chat/transcribe \
  -F "audio=@recording.webm" \
  --cookie "_medusa_cart_id=cart_01JXXXXX"
```

### 2. Test Text-to-Speech

```bash
curl -X POST "http://localhost:9000/store/chat?voice=true" \
  -H "Content-Type: application/json" \
  -d '{"message":"Hello"}' \
  --cookie "_medusa_cart_id=cart_01JXXXXX"
```

### 3. Test Audio Playback

Open in browser:
```
http://localhost:9000/store/chat/audio/speech-1234567890.mp3
```

---

## Limitations & Considerations

1. **File Size Limits**
   - Max upload: 25MB (configurable)
   - ElevenLabs supports up to 3GB
   - Recommend 30-60 second recordings

2. **Costs**
   - ElevenLabs charges per character (TTS) and per audio minute (STT)
   - Monitor usage in ElevenLabs dashboard
   - Consider caching common responses

3. **Storage**
   - TTS files stored in `public/audio/`
   - Implement cleanup cron job for old files
   - Consider cloud storage (S3) for production

4. **Performance**
   - TTS generation: ~1-3 seconds
   - STT transcription: ~2-5 seconds
   - Use loading indicators

5. **Browser Support**
   - MediaRecorder API: Chrome, Firefox, Edge, Safari 14+
   - WebM: Chrome, Firefox, Edge
   - OGG: Firefox, Chrome
   - Fallback to text chat if unsupported

---

## Production Checklist

- [ ] Set up ElevenLabs API key
- [ ] Configure file cleanup cron job
- [ ] Implement rate limiting
- [ ] Add audio file caching
- [ ] Set up error monitoring
- [ ] Test on mobile devices
- [ ] Add analytics tracking
- [ ] Configure CDN for audio files
- [ ] Implement voice selection UI
- [ ] Add transcription confidence scores
- [ ] Set up usage alerts

---

## Troubleshooting

### "No audio file uploaded"
- Check FormData has 'audio' field
- Verify file MIME type is audio/*
- Check file size < 25MB

### "Failed to transcribe audio"
- Verify ELEVENLABS_API_KEY is set
- Check audio file is not corrupted
- Ensure temp directory exists

### "Failed to generate speech"
- Verify ELEVENLABS_API_KEY is set
- Check public/audio directory exists
- Ensure sufficient disk space

### Audio not playing
- Check CORS settings
- Verify audio URL is correct
- Check browser console for errors
- Ensure cookies are sent

---

## Support

For issues:
1. Check ElevenLabs API status
2. Review server logs
3. Test with curl commands
4. Verify environment variables

ElevenLabs Docs: https://elevenlabs.io/docs

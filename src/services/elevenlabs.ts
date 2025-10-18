import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";
import * as fs from "fs";
import * as path from "path";

const client = new ElevenLabsClient({
  apiKey: process.env.ELEVENLABS_API_KEY,
});

/**
 * Convert audio file to text using ElevenLabs Speech-to-Text
 */
export async function transcribeAudio(
  audioBuffer: Buffer,
  _fileName: string
): Promise<string> {
  try {
    // Convert buffer to Blob (ElevenLabs SDK requires Blob)
    const audioBlob = new Blob([Uint8Array.from(audioBuffer)], {
      type: "audio/webm" // Will work for most audio formats
    });

    // Transcribe using ElevenLabs
    const response = await client.speechToText.convert({
      file: audioBlob,
      modelId: "scribe_v1",
      // languageCode: "eng", // Optional - auto-detects by default
      // diarize: true, // Optional - speaker identification
      // tagAudioEvents: true, // Optional - tag laughter, applause, etc.
    });

    // Extract text from response
    // Response can be either SpeechToTextResponseModel or MultichannelSpeechToTextResponseModel
    if ("text" in response && response.text) {
      return response.text;
    }

    // Handle multichannel response
    if ("channels" in response && response.channels && Array.isArray(response.channels) && response.channels.length > 0) {
      return response.channels[0].text || "";
    }

    throw new Error("No transcription returned from ElevenLabs");
  } catch (error) {
    console.error("ElevenLabs transcription error:", error);
    throw new Error(
      `Failed to transcribe audio: ${
        error instanceof Error ? error.message : "Unknown error"
      }`
    );
  }
}

/**
 * Convert text to speech using ElevenLabs Text-to-Speech
 * Returns the filename of the generated audio
 */
export async function textToSpeech(text: string): Promise<string> {
  try {
    // Generate unique filename
    const fileName = `speech-${Date.now()}.mp3`;
    const audioDir = path.join(process.cwd(), "public", "audio");

    // Ensure audio directory exists
    if (!fs.existsSync(audioDir)) {
      fs.mkdirSync(audioDir, { recursive: true });
    }

    const filePath = path.join(audioDir, fileName);

    // Generate speech using ElevenLabs (returns ReadableStream)
    const audioStream = await client.textToSpeech.convert(
      "21m00Tcm4TlvDq8ikWAM", // voiceId - Rachel voice (default)
      {
        text: text,
        modelId: "eleven_flash_v2_5", // Flash model for low latency
        outputFormat: "mp3_44100_128",
      }
    );

    // Write stream to file
    const writeStream = fs.createWriteStream(filePath);

    // Convert ReadableStream to Node stream and pipe to file
    const reader = audioStream.getReader();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      writeStream.write(Buffer.from(value));
    }

    writeStream.end();

    // Wait for write to complete
    await new Promise<void>((resolve, reject) => {
      writeStream.on("finish", () => resolve());
      writeStream.on("error", reject);
    });

    return fileName;
  } catch (error) {
    console.error("ElevenLabs TTS error:", error);
    throw new Error(
      `Failed to generate speech: ${
        error instanceof Error ? error.message : "Unknown error"
      }`
    );
  }
}

/**
 * Get available voices from ElevenLabs
 */
export async function getAvailableVoices() {
  try {
    const voices = await client.voices.getAll();
    return voices.voices.map((voice) => ({
      id: voice.voiceId,
      name: voice.name,
      category: voice.category,
    }));
  } catch (error) {
    console.error("Failed to fetch voices:", error);
    throw error;
  }
}

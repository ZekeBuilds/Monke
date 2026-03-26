"use node";
import { action } from "../_generated/server";
import { v } from "convex/values";

export const transcribeAudio = action({
  args: { base64: v.string() },
  handler: async (_ctx, { base64 }) => {
    const key = process.env.GROQ_API_KEY;
    if (!key) throw new Error('GROQ_API_KEY not configured in Convex');

    // Decode base64 to binary and send as multipart form
    const binary = Buffer.from(base64, 'base64');
    const boundary = '----MonkeBoundary';
    const body = Buffer.concat([
      Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="recording.m4a"\r\nContent-Type: audio/m4a\r\n\r\n`,
      ),
      binary,
      Buffer.from(`\r\n--${boundary}\r\nContent-Disposition: form-data; name="model"\r\n\r\nwhisper-large-v3-turbo\r\n`),
      Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="response_format"\r\n\r\ntext\r\n`),
      Buffer.from(`--${boundary}--\r\n`),
    ]);

    const res = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': `multipart/form-data; boundary=${boundary}`,
      },
      body,
    });

    if (!res.ok) throw new Error(`Whisper ${res.status}`);
    return (await res.text()).trim();
  },
});

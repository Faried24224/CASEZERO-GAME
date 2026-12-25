import { GEMINI_TTS_MODEL, formatGeminiError, getGeminiAudioClient } from '@/lib/gemini'
import type { EmotionTag, GeminiVoiceName } from '@/lib/audio/types'

export const maxDuration = 30

const VALID_VOICES = new Set<GeminiVoiceName>([
  'Kore',
  'Zephyr',
  'Aoede',
  'Leda',
  'Puck',
  'Charon',
  'Fenrir',
  'Orus',
])

const EMOTION_DELIVERY_HINTS: Record<EmotionTag, string> = {
  neutral: 'steady conversational realism',
  guarded: 'measured, restrained, guarded pacing',
  cold: 'cool, detached, controlled precision',
  nervous: 'tense, slightly hurried, guarded breath',
  analytical: 'clear, articulate, calm analytical cadence',
  grieving: 'soft, heavy sorrow beneath composed phrasing',
  defensive: 'tight, insistent, slightly defensive energy',
  weary: 'world-weary, gravelly, unhurried candor',
  sharp: 'crisp, incisive, alert delivery',
  cryptic: 'low, close-mic, calm cryptic understatement',
}

function cleanSpokenText(raw: string): string {
  return raw
    .replace(/\*[^*]+\*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 900)
}

export async function POST(req: Request) {
  let payload: unknown
  try {
    payload = await req.json()
  } catch {
    return Response.json({ error: 'Invalid JSON request body.' }, { status: 400 })
  }

  const { text, voice: rawVoice, style: rawStyle, emotion: rawEmotion } = (payload ?? {}) as {
    text?: unknown
    voice?: unknown
    style?: unknown
    emotion?: unknown
  }

  if (typeof text !== 'string') {
    return Response.json({ error: 'Speech text is required.' }, { status: 400 })
  }

  const spokenText = cleanSpokenText(text)
  if (!spokenText) {
    return Response.json({ error: 'Speech text is empty after removing stage directions.' }, { status: 400 })
  }

  const voice: GeminiVoiceName =
    typeof rawVoice === 'string' && VALID_VOICES.has(rawVoice as GeminiVoiceName)
      ? (rawVoice as GeminiVoiceName)
      : 'Kore'

  const baseStyle =
    typeof rawStyle === 'string' && rawStyle.trim()
      ? rawStyle.trim().slice(0, 220)
      : 'Natural, realistic adult human voice acting, conversational cyber-noir realism'

  const emotion =
    typeof rawEmotion === 'string' && rawEmotion in EMOTION_DELIVERY_HINTS
      ? (rawEmotion as EmotionTag)
      : 'neutral'

  const combinedStyle = `${baseStyle}; ${EMOTION_DELIVERY_HINTS[emotion]}`

  try {
    const audioAi = getGeminiAudioClient()
    const interaction = await audioAi.interactions.create(
      {
        model: GEMINI_TTS_MODEL,
        input: [
          {
            type: 'text',
            text: spokenText,
            annotations: [
              {
                type: 'speech_metadata',
                style: combinedStyle,
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [
            {
              language: 'en-US',
              voice,
            },
          ],
        },
        store: false,
      },
      {
        timeout_ms: 15_000,
        retries: { strategy: 'none' },
      },
    )

    const outputAudio = interaction.output_audio
    if (!outputAudio?.data) {
      return Response.json(
        { error: 'Voice synthesis completed without returning audio bytes.' },
        { status: 502 },
      )
    }

    const wavBuffer = Buffer.from(outputAudio.data, 'base64')
    if (wavBuffer.byteLength <= 44) {
      return Response.json(
        { error: 'Voice synthesis returned an empty audio clip.' },
        { status: 502 },
      )
    }

    return new Response(wavBuffer, {
      status: 200,
      headers: {
        'Content-Type': outputAudio.mime_type || 'audio/wav',
        'Cache-Control': 'no-store',
      },
    })
  } catch (err) {
    const { status, message } = formatGeminiError(err)
    console.error('[tts] Gemini TTS failed:', status, message)
    return Response.json({ error: message }, { status })
  }
}

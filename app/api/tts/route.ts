import {
  GEMINI_TTS_MODELS,
  GeminiConfigError,
  formatGeminiError,
  getGeminiAudioClient,
  shouldTryFallbackModel,
} from '@/lib/gemini'
import type { EmotionTag, GeminiVoiceName } from '@/lib/audio/types'

export const maxDuration = 30

type TtsModelName = (typeof GEMINI_TTS_MODELS)[number]

const VALID_VOICES = new Set<GeminiVoiceName>([
  'Zephyr',
  'Puck',
  'Charon',
  'Kore',
  'Fenrir',
  'Leda',
  'Orus',
  'Aoede',
  'Callirrhoe',
  'Autonoe',
  'Enceladus',
  'Iapetus',
  'Umbriel',
  'Algieba',
  'Despina',
  'Erinome',
  'Algenib',
  'Rasalgethi',
  'Laomedeia',
  'Achernar',
  'Alnilam',
  'Schedar',
  'Gacrux',
  'Pulcherrima',
  'Achird',
  'Zubenelgenubi',
  'Vindemiatrix',
  'Sadachbia',
  'Sadaltager',
  'Sulafat',
])

const EMOTION_DELIVERY_HINTS: Record<EmotionTag, string> = {
  neutral: 'steady natural pacing',
  guarded: 'measured, restrained conversational tone',
  cold: 'calm, detached poise',
  nervous: 'subtle nervous tension under natural breath',
  analytical: 'clear, articulate, calm cadence',
  grieving: 'soft, quiet sorrow beneath composed speech',
  defensive: 'tight, insistent conversational emphasis',
  weary: 'world-weary, unhurried candor',
  sharp: 'crisp, alert, direct delivery',
  cryptic: 'low, close-mic, calm understatement',
}

// Keep each character's voice locked to its working neural model & cache generated WAV clips
const MAX_SERVER_CACHE = 80
const serverAudioCache = new Map<string, { wav: Buffer; mimeType: string }>()
const stickyModelByVoice = new Map<GeminiVoiceName, TtsModelName>()

function cleanSpokenText(raw: string): string {
  return raw
    .replace(/\*[^*]+\*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 900)
}

function wrapL16PcmAsWav(pcm: Buffer, sampleRate = 24000, channels = 1, bitsPerSample = 16): Buffer {
  const byteRate = (sampleRate * channels * bitsPerSample) / 8
  const blockAlign = (channels * bitsPerSample) / 8
  const header = Buffer.alloc(44)
  header.write('RIFF', 0, 'ascii')
  header.writeUInt32LE(36 + pcm.byteLength, 4)
  header.write('WAVE', 8, 'ascii')
  header.write('fmt ', 12, 'ascii')
  header.writeUInt32LE(16, 16)
  header.writeUInt16LE(1, 20)
  header.writeUInt16LE(channels, 22)
  header.writeUInt32LE(sampleRate, 24)
  header.writeUInt32LE(byteRate, 28)
  header.writeUInt16LE(blockAlign, 32)
  header.writeUInt16LE(bitsPerSample, 34)
  header.write('data', 36, 'ascii')
  header.writeUInt32LE(pcm.byteLength, 40)
  return Buffer.concat([header, pcm])
}

function parseSampleRate(mimeType?: string): number {
  const match = mimeType?.match(/rate=(\d+)/i)
  const parsed = match ? Number(match[1]) : 24000
  return Number.isFinite(parsed) && parsed >= 8000 ? parsed : 24000
}

function cacheWav(key: string, wav: Buffer, mimeType: string) {
  if (serverAudioCache.has(key)) {
    serverAudioCache.delete(key)
  } else if (serverAudioCache.size >= MAX_SERVER_CACHE) {
    const oldest = serverAudioCache.keys().next().value
    if (typeof oldest === 'string') serverAudioCache.delete(oldest)
  }
  serverAudioCache.set(key, { wav, mimeType })
}

async function synthesizeWithModel(
  model: TtsModelName,
  voice: GeminiVoiceName,
  spokenText: string,
  combinedStyle: string,
): Promise<{ wav: Buffer; mimeType: string }> {
  const audioAi = getGeminiAudioClient()

  if (model === 'gemini-3.8-flash-lite-tts' || model === 'gemini-3.8-flash-tts') {
    const interaction = await audioAi.interactions.create(
      {
        model,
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
        timeout_ms: 14_000,
        retries: { strategy: 'none' },
      },
    )

    const outputAudio = interaction.output_audio
    if (!outputAudio?.data) {
      throw new Error(`Voice synthesis (${model}) completed without audio bytes.`)
    }
    const wav = Buffer.from(outputAudio.data, 'base64')
    if (wav.byteLength <= 44) {
      throw new Error(`Voice synthesis (${model}) returned an empty audio clip.`)
    }
    return { wav, mimeType: outputAudio.mime_type || 'audio/wav' }
  }

  // Fallback neural TTS tier (3.1-flash-tts-preview / 2.5-flash-preview-tts) via generateContent
  const res = await audioAi.models.generateContent({
    model,
    contents: spokenText,
    config: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: {
            voiceName: voice,
          },
        },
      },
    },
  })

  const part = res.candidates?.[0]?.content?.parts?.[0]?.inlineData
  if (!part?.data) {
    throw new Error(`Voice synthesis (${model}) completed without audio bytes.`)
  }
  const rawBytes = Buffer.from(part.data, 'base64')
  const isAlreadyWav = rawBytes.byteLength > 44 && rawBytes.subarray(0, 4).toString('ascii') === 'RIFF'
  const wav = isAlreadyWav ? rawBytes : wrapL16PcmAsWav(rawBytes, parseSampleRate(part.mimeType))
  if (wav.byteLength <= 44) {
    throw new Error(`Voice synthesis (${model}) returned an empty audio clip.`)
  }
  return { wav, mimeType: 'audio/wav' }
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
      : 'Gacrux'

  const baseStyle =
    typeof rawStyle === 'string' && rawStyle.trim()
      ? rawStyle.trim().slice(0, 220)
      : 'Natural, realistic adult human voice acting, conversational cyber-noir realism'

  const emotion =
    typeof rawEmotion === 'string' && rawEmotion in EMOTION_DELIVERY_HINTS
      ? (rawEmotion as EmotionTag)
      : 'neutral'

  const combinedStyle = `${baseStyle}; ${EMOTION_DELIVERY_HINTS[emotion]}`
  const cacheKey = `${voice}|${combinedStyle}|${spokenText}`

  const cached = serverAudioCache.get(cacheKey)
  if (cached) {
    serverAudioCache.delete(cacheKey)
    serverAudioCache.set(cacheKey, cached)
    return new Response(new Uint8Array(cached.wav), {
      status: 200,
      headers: {
        'Content-Type': cached.mimeType,
        'Cache-Control': 'no-store',
        'X-TTS-Cache': 'hit',
      },
    })
  }

  // Keep the voice locked to its sticky model first so vocal timbre stays consistent per character
  const preferred = stickyModelByVoice.get(voice)
  const modelOrder: TtsModelName[] = preferred
    ? [preferred, ...GEMINI_TTS_MODELS.filter((m) => m !== preferred)]
    : [...GEMINI_TTS_MODELS]

  let lastError: unknown = null
  for (let i = 0; i < modelOrder.length; i++) {
    const model = modelOrder[i]
    try {
      const { wav, mimeType } = await synthesizeWithModel(model, voice, spokenText, combinedStyle)
      stickyModelByVoice.set(voice, model)
      cacheWav(cacheKey, wav, mimeType)
      return new Response(new Uint8Array(wav), {
        status: 200,
        headers: {
          'Content-Type': mimeType,
          'Cache-Control': 'no-store',
          'X-TTS-Model': model,
          'X-TTS-Voice': voice,
        },
      })
    } catch (err) {
      lastError = err
      if (err instanceof GeminiConfigError) {
        return Response.json(
          { error: err.message },
          { status: 503, headers: { 'X-TTS-Unconfigured': '1' } },
        )
      }
      const hasNext = i + 1 < modelOrder.length
      if (hasNext && shouldTryFallbackModel(err)) {
        continue
      }
      break
    }
  }

  const { status, message } = formatGeminiError(lastError)
  console.error('[tts] Gemini TTS failed:', status, message)
  return Response.json({ error: message }, { status })
}

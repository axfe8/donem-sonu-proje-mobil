// Asistan yanitlarini insan sesine yakin Turkce sesle okuyan (TTS) servis.
// Birincil: Gemini Noral TTS (gemini-2.5-flash-preview-tts) + expo-audio oynatici.
// Yedek: Cihaz ici en kaliteli Turkce expo-speech sesi (internet yoksa veya API hata verirse).

import { AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { File, Paths } from 'expo-file-system';
import * as Speech from 'expo-speech';
import { Platform } from 'react-native';

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const DEFAULT_TTS_MODEL = 'gemini-2.5-flash-preview-tts';
const DEFAULT_VOICE_NAME = 'Kore';

// Aktif oynatici ve istek sayaci (ust uste ses binmesini engeller).
let activePlayer: AudioPlayer | null = null;
let activeRequestId = 0;
let cachedBestTurkishVoiceId: string | null | undefined;

// Base64 metnini React Native uyumlu saf JavaScript ile Uint8Array dizisine cevirir.
function base64ToUint8Array(base64: string): Uint8Array {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const clean = base64.replace(/[^A-Za-z0-9+/=]/g, '');
  const padding = clean.endsWith('==') ? 2 : clean.endsWith('=') ? 1 : 0;
  const byteLength = Math.floor((clean.length * 3) / 4) - padding;
  const bytes = new Uint8Array(byteLength);

  let byteIndex = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const c1 = chars.indexOf(clean[i]);
    const c2 = chars.indexOf(clean[i + 1]);
    const c3 = clean[i + 2] === '=' ? 0 : chars.indexOf(clean[i + 2]);
    const c4 = clean[i + 3] === '=' ? 0 : chars.indexOf(clean[i + 3]);

    const triplet = (c1 << 18) | (c2 << 12) | (c3 << 6) | c4;
    if (byteIndex < byteLength) bytes[byteIndex++] = (triplet >> 16) & 0xff;
    if (byteIndex < byteLength) bytes[byteIndex++] = (triplet >> 8) & 0xff;
    if (byteIndex < byteLength) bytes[byteIndex++] = triplet & 0xff;
  }
  return bytes;
}

// Gemini'nin dondurdugu 24kHz 16-bit mono ham PCM verisinin basina 44 baytlik WAV basligi ekler.
function wrapPcmAsWav(pcmBytes: Uint8Array, sampleRate = 24000): Uint8Array {
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcmBytes.length;

  const wav = new Uint8Array(44 + dataSize);
  const view = new DataView(wav.buffer);

  // RIFF / WAVE dosya imzalari
  const writeAscii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) {
      wav[offset + i] = text.charCodeAt(i);
    }
  };

  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM alt blok boyutu
  view.setUint16(20, 1, true); // PCM formati
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeAscii(36, 'data');
  view.setUint32(40, dataSize, true);

  wav.set(pcmBytes, 44);
  return wav;
}

// Gemini TTS API'den noral Turkce ses (WAV baytlari) uretir.
async function fetchGeminiTtsWav(text: string): Promise<Uint8Array> {
  const apiKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY?.trim();
  const model = process.env.EXPO_PUBLIC_GEMINI_TTS_MODEL?.trim() || DEFAULT_TTS_MODEL;

  if (!apiKey) {
    throw new Error('Gemini API anahtarı bulunamadı.');
  }

  const url = `${GEMINI_API_BASE}/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            {
              // Yasli kullanicilar icin sakin, sicak ve tane tane Turkce okuma yonergesi
              text: `Aşağıdaki Türkçe metni sıcak, sakin ve tane tane bir insan sesiyle oku:\n${text}`,
            },
          ],
        },
      ],
      generationConfig: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: DEFAULT_VOICE_NAME,
            },
          },
        },
      },
    }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error?.message || 'Gemini TTS yanıt vermedi.');
  }

  const base64Audio: string | undefined =
    data?.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!base64Audio) {
    throw new Error('Ses verisi alınamadı.');
  }

  const pcmBytes = base64ToUint8Array(base64Audio);
  return wrapPcmAsWav(pcmBytes, 24000);
}

// Telefondaki yerel sesler arasindan en yuksek kaliteli Turkce sesi secer (Enhanced/Network oncelikli).
async function getBestLocalTurkishVoice(): Promise<string | undefined> {
  if (cachedBestTurkishVoiceId !== undefined) {
    return cachedBestTurkishVoiceId ?? undefined;
  }

  try {
    const voices = await Speech.getAvailableVoicesAsync();
    const turkishVoices = voices.filter((voice) =>
      voice.language.toLowerCase().startsWith('tr')
    );

    if (turkishVoices.length === 0) {
      cachedBestTurkishVoiceId = null;
      return undefined;
    }

    // Kalite siralamasi: Enhanced > Network/Neural > standart tr-TR sesi.
    const best =
      turkishVoices.find((v) => v.quality === Speech.VoiceQuality.Enhanced) ||
      turkishVoices.find((v) => v.identifier.toLowerCase().includes('network')) ||
      turkishVoices.find((v) => v.identifier.toLowerCase().includes('neural')) ||
      turkishVoices[0];

    cachedBestTurkishVoiceId = best.identifier;
    return best.identifier;
  } catch {
    return undefined;
  }
}

// Yedek mekanizma: Cihaz ici iyilestirilmis expo-speech ile metni okur.
async function speakWithLocalFallback(text: string, requestId: number): Promise<void> {
  const bestVoiceId = await getBestLocalTurkishVoice();
  if (requestId !== activeRequestId) {
    return;
  }

  Speech.stop();
  Speech.speak(text, {
    language: 'tr-TR',
    voice: bestVoiceId,
    rate: 0.94, // Yasli kullanicilar icin sakin ve anlasilir hiz
    pitch: 1.0,
  });
}

// Aktif noral oynaticiyi guvenli sekilde durdurur ve bellekten temizler.
function releaseActivePlayer(): void {
  if (activePlayer) {
    try {
      activePlayer.pause();
      activePlayer.remove();
    } catch {
      // Oynatici zaten kapatildiysa yoksayilir.
    }
    activePlayer = null;
  }
}

// Devam eden tum sesli okumalari (hem Gemini TTS hem yerel expo-speech) durdurur.
export function stopSpeaking(): void {
  activeRequestId += 1;
  releaseActivePlayer();
  Speech.stop();
}

// Verilen Turkce metni once Gemini Noral TTS ile okumayi dener, basarisiz olursa yerel sese gecer.
export function speakTurkish(text: string): void {
  const cleanText = text.trim();
  if (!cleanText) {
    return;
  }

  stopSpeaking();
  const requestId = activeRequestId;

  (async () => {
    try {
      const wavBytes = await fetchGeminiTtsWav(cleanText);
      if (requestId !== activeRequestId) {
        return;
      }

      if (Platform.OS === 'web') {
        const blob = new Blob([wavBytes.slice().buffer], { type: 'audio/wav' });
        const objectUrl = URL.createObjectURL(blob);
        const player = createAudioPlayer(objectUrl);
        activePlayer = player;
        player.play();
        return;
      }

      // Kayit modundan cikarak hoparlor cikisini etkinlestirir.
      await setAudioModeAsync({
        allowsRecording: false,
        playsInSilentMode: true,
      });

      // WAV dosyasini onbellege yazip expo-audio ile oynatir.
      const ttsFile = new File(Paths.cache, `akrep-tts-${requestId}.wav`);
      ttsFile.write(wavBytes);

      if (requestId !== activeRequestId) {
        return;
      }

      const player = createAudioPlayer(ttsFile.uri);
      activePlayer = player;
      player.play();
    } catch {
      // Internet yoksa veya Gemini TTS kotasi/hatasi olursa iyilestirilmis yerel sese duser.
      if (requestId === activeRequestId) {
        await speakWithLocalFallback(cleanText, requestId);
      }
    }
  })();
}

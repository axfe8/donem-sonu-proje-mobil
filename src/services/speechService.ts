// Hibrit Turkce Sesli Okuma (TTS) servisi:
// 1. Kisa sistem bildirimleri icin gecikmesiz (0 ms) iyilestirilmis cihaz ici expo-speech (speakTurkishInstant).
// 2. Asistan sohbet yanitlari ve "Sesli Dinle" icin Gemini Noral TTS + onbellek + 4 sn zaman asimi (speakTurkish).
// Gemini TTS hazirlanirken ekran degistirmeyi engellemek icin yuklenme durumu aboneligi sunar.

import { AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { File, Paths } from 'expo-file-system';
import * as Speech from 'expo-speech';
import { Platform } from 'react-native';

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const DEFAULT_TTS_MODEL = 'gemini-2.5-flash-preview-tts';
const DEFAULT_VOICE_NAME = 'Kore';
const GEMINI_TTS_TIMEOUT_MS = 4000; // 4 saniye icinde yanit gelmezse yerel sese gecer

// Aktif oynatici, istek sayaci ve ayni metinler icin dosya onbellegi.
let activePlayer: AudioPlayer | null = null;
let activeRequestId = 0;
let cachedBestTurkishVoiceId: string | null | undefined;
const audioUriCache = new Map<string, string>();

// TTS hazirlanma durumunu dinleyen arayuz aboneleri (ekran kilidi icin).
type TtsLoadingListener = (isLoading: boolean) => void;
const loadingListeners = new Set<TtsLoadingListener>();
let isTtsPreparing = false;

// TTS hazirlanma durumunu gunceller ve tum dinleyicilere bildirir.
function setTtsPreparing(nextState: boolean): void {
  if (isTtsPreparing === nextState) {
    return;
  }
  isTtsPreparing = nextState;
  loadingListeners.forEach((listener) => listener(nextState));
}

// Bilesenlerin Gemini TTS hazirlanma durumunu dinlemesini saglar.
export function subscribeTtsLoading(listener: TtsLoadingListener): () => void {
  loadingListeners.add(listener);
  listener(isTtsPreparing);
  return () => {
    loadingListeners.delete(listener);
  };
}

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

  const writeAscii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) {
      wav[offset + i] = text.charCodeAt(i);
    }
  };

  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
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

// Gemini TTS API'den 4 saniye zaman asimi ile noral Turkce WAV verisi alir.
async function fetchGeminiTtsWav(text: string): Promise<Uint8Array> {
  const apiKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY?.trim();
  const model = process.env.EXPO_PUBLIC_GEMINI_TTS_MODEL?.trim() || DEFAULT_TTS_MODEL;

  if (!apiKey) {
    throw new Error('Gemini API anahtarı bulunamadı.');
  }

  const controller = new AbortController();
  const timeoutHandle = setTimeout(() => controller.abort(), GEMINI_TTS_TIMEOUT_MS);

  try {
    const url = `${GEMINI_API_BASE}/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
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
  } finally {
    clearTimeout(timeoutHandle);
  }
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

// Cihaz ici iyilestirilmis expo-speech ile metni hoparlorden okur.
async function playLocalSpeech(text: string, requestId: number): Promise<void> {
  if (Platform.OS !== 'web') {
    await setAudioModeAsync({
      allowsRecording: false,
      playsInSilentMode: true,
    }).catch(() => {});
  }

  const bestVoiceId = await getBestLocalTurkishVoice();
  if (requestId !== activeRequestId) {
    return;
  }

  Speech.stop();
  Speech.speak(text, {
    language: 'tr-TR',
    voice: bestVoiceId,
    rate: 0.94,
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

// Kaynak dosyasi gercekten yuklendikten (isLoaded) sonra sesi baslatir; yaris durumunu onler.
function playAudioUriSafely(uri: string, requestId: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const player = createAudioPlayer({ uri });
    activePlayer = player;

    let started = false;
    let settled = false;

    const cleanupSubscription = () => {
      try {
        subscription.remove();
      } catch {
        // Abonelik zaten temizlendiyse yoksayilir.
      }
    };

    // Oynatici 1.5 saniye icinde yuklenmezse yedek sese gecilmesi icin hata dondurur.
    const loadTimeout = setTimeout(() => {
      if (!settled && !started) {
        settled = true;
        cleanupSubscription();
        reject(new Error('Ses dosyası zamanında yüklenemedi.'));
      }
    }, 1500);

    const startPlayback = () => {
      if (started || requestId !== activeRequestId) {
        return;
      }
      started = true;
      settled = true;
      clearTimeout(loadTimeout);
      cleanupSubscription();
      player.volume = 1.0;
      player.play();
      resolve();
    };

    const subscription = player.addListener('playbackStatusUpdate', (status) => {
      if (status.isLoaded && !started) {
        startPlayback();
      }
    });

    // Eger dosya olusturuldugu anda zaten yuklendiyse hemen oynatir.
    if (player.isLoaded) {
      startPlayback();
    }
  });
}

// Devam eden tum sesli okumalari (Gemini TTS ve yerel expo-speech) durdurur.
export function stopSpeaking(): void {
  activeRequestId += 1;
  setTtsPreparing(false);
  releaseActivePlayer();
  Speech.stop();
}

// Kisa sistem bildirimleri icin gecikmesiz (0 ms) iyilestirilmis yerel Turkce okuma.
export function speakTurkishInstant(text: string): void {
  const cleanText = text.trim();
  if (!cleanText) {
    return;
  }

  stopSpeaking();
  const requestId = activeRequestId;
  void playLocalSpeech(cleanText, requestId);
}

// Asistan yanitlari icin Gemini Noral TTS (+ onbellek + 4 sn zaman asimi + yedek expo-speech).
export function speakTurkish(text: string): void {
  const cleanText = text.trim();
  if (!cleanText) {
    return;
  }

  stopSpeaking();
  const requestId = activeRequestId;

  (async () => {
    try {
      // Ayni metin daha once uretildiyse ag istegi atmadan aninda onbellekten oynatir.
      let playableUri = audioUriCache.get(cleanText);

      if (!playableUri) {
        // Gemini TTS beklenirken kullanicinin ekran degistirmesini engellemek icin kilidi acar.
        setTtsPreparing(true);
        const wavBytes = await fetchGeminiTtsWav(cleanText);

        if (requestId !== activeRequestId) {
          return;
        }

        if (Platform.OS === 'web') {
          const blob = new Blob([wavBytes.slice().buffer], { type: 'audio/wav' });
          playableUri = URL.createObjectURL(blob);
        } else {
          const ttsFile = new File(Paths.cache, `akrep-tts-${Date.now()}-${requestId}.wav`);
          ttsFile.write(wavBytes);
          playableUri = ttsFile.uri;
        }

        audioUriCache.set(cleanText, playableUri);
      }

      if (Platform.OS !== 'web') {
        await setAudioModeAsync({
          allowsRecording: false,
          playsInSilentMode: true,
        });
      }

      if (requestId !== activeRequestId) {
        return;
      }

      await playAudioUriSafely(playableUri, requestId);
    } catch {
      // 4 sn zaman asimi, internet yoklugu veya oynatici hatasinda aninda yerel sese gecer.
      if (requestId === activeRequestId) {
        releaseActivePlayer();
        await playLocalSpeech(cleanText, requestId);
      }
    } finally {
      // Cagri bittiginde (veya yedek sese gectiginde) ekran kilidini kaldirir.
      if (requestId === activeRequestId) {
        setTtsPreparing(false);
      }
    }
  })();
}

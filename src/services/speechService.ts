// Asistan yanitlarini ve bildirimleri tek tip, gecikmesiz (0 ms) Turkce sesle okuyan servis.
// Cihazdaki en yuksek kaliteli yerel Turkce sesi (Enhanced / Network / Neural) otomatik secer.

import { setAudioModeAsync } from 'expo-audio';
import * as Speech from 'expo-speech';
import { Platform } from 'react-native';

// Secilen en iyi yerel Turkce ses kimligini tekrar sorgulamamak icin onbellekte tutar.
let cachedBestTurkishVoiceId: string | null | undefined;
let activeRequestId = 0;

// Telefondaki yerel sesler arasindan en anlasilir Turkce sesi bulur.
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

    // Kalite onceligi: Enhanced > Network > Neural > varsayilan Turkce ses.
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

// Devam eden sesli okumayi durdurur.
export function stopSpeaking(): void {
  activeRequestId += 1;
  Speech.stop();
}

// Verilen Turkce metni hoparlorden sakin ve tane tane bir hizda okur.
export function speakTurkish(text: string): void {
  const cleanText = text.trim();
  if (!cleanText) {
    return;
  }

  stopSpeaking();
  const requestId = activeRequestId;

  (async () => {
    // Mikrofon kaydindan sonra sesin ahizede kalmamasi icin hoparlor modunu garanti eder.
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
    Speech.speak(cleanText, {
      language: 'tr-TR',
      voice: bestVoiceId,
      rate: 0.9, // Yasli kullanicilar icin sakin ve net anlasilir okuma hizi
      pitch: 1.0,
    });
  })();
}

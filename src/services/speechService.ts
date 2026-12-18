// Asistan yanitlarini yasli kullanicilar icin Turkce sesli okuyan (TTS) servis.
import * as Speech from 'expo-speech';

// Verilen Turkce metni sakin ve anlasilir bir hizda sesli olarak okur.
export function speakTurkish(text: string): void {
  const cleanText = text.trim();
  if (!cleanText) {
    return;
  }

  // Onceki okuma devam ediyorsa durdurup yenisine baslar.
  Speech.stop();
  Speech.speak(cleanText, {
    language: 'tr-TR',
    rate: 0.92, // Yasli kullanicilar icin biraz daha sakin konusma hizi
    pitch: 1.0,
  });
}

// Devam eden sesli okumayi durdurur.
export function stopSpeaking(): void {
  Speech.stop();
}

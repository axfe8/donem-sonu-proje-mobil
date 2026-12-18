// expo-audio ve expo-file-system kullanarak mikrofondan ses kaydeden ve base64 olarak donduren hook.
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
} from 'expo-audio';
import { File } from 'expo-file-system';
import { useState } from 'react';
import { Platform } from 'react-native';

export interface RecordedAudioPayload {
  base64: string;
  mimeType: string;
}

// Web ortaminda kayit URI'sini base64 metne donusturen yardimci fonksiyon.
async function webUriToBase64(uri: string): Promise<string> {
  const response = await fetch(uri);
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result || '');
      const base64Part = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64Part);
    };
    reader.onerror = () => reject(new Error('Ses dosyası okunamadı.'));
    reader.readAsDataURL(blob);
  });
}

export function useVoiceRecorder() {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [isRecording, setIsRecording] = useState(false);
  const [recordError, setRecordError] = useState<string | null>(null);

  // Mikrofon iznini kontrol edip ses kaydini baslatir.
  const startRecording = async (): Promise<boolean> => {
    try {
      setRecordError(null);
      const permission = await requestRecordingPermissionsAsync();
      if (!permission.granted) {
        setRecordError('Mikrofon izni verilmedi. Lütfen telefon ayarlarından izin verin.');
        return false;
      }

      // iOS ve Android'de kayit modunu etkinlestirir.
      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });

      await recorder.prepareToRecordAsync();
      recorder.record();
      setIsRecording(true);
      return true;
    } catch {
      setRecordError('Ses kaydı başlatılamadı. Lütfen tekrar deneyin.');
      setIsRecording(false);
      return false;
    }
  };

  // Ses kaydini durdurur, telefonu hoparlor moduna dondurur ve Gemini icin base64 verisini dondurur.
  const stopRecording = async (): Promise<RecordedAudioPayload | null> => {
    try {
      await recorder.stop();
      setIsRecording(false);

      // Kayit biter bitmez mikrofon/ahize modundan cikip hoparlor cikisina doner.
      await setAudioModeAsync({
        allowsRecording: false,
        playsInSilentMode: true,
      });

      const uri = recorder.uri;
      if (!uri) {
        setRecordError('Ses kaydı alınamadı. Lütfen düğmeye basıp tekrar konuşun.');
        return null;
      }

      if (Platform.OS === 'web') {
        const base64 = await webUriToBase64(uri);
        return { base64, mimeType: 'audio/webm' };
      }

      // Expo SDK 58 File API ile yerel ses dosyasini base64 olarak okur.
      const audioFile = new File(uri);
      const base64 = await audioFile.base64();
      return { base64, mimeType: 'audio/mp4' };
    } catch {
      setIsRecording(false);
      setRecordError('Ses kaydı okunamadı. Lütfen tekrar deneyin.');
      return null;
    }
  };

  return {
    isRecording,
    recordError,
    startRecording,
    stopRecording,
    clearRecordError: () => setRecordError(null),
  };
}

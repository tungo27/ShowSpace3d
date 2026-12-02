import * as Speech from 'expo-speech';
import type { VoiceId } from '../types';

/**
 * Tiếp tân ảo nói thật bằng TTS của thiết bị (expo-speech).
 * Web dùng SpeechSynthesis của trình duyệt; nếu máy không có giọng tiếng Việt
 * thì vẫn đọc được bằng giọng mặc định — không bao giờ làm app crash.
 */
const VOICE_CONFIG: Record<VoiceId, { rate: number; pitch: number }> = {
  'southern-warm': { rate: 0.94, pitch: 1.06 },
  'northern-pro': { rate: 0.98, pitch: 1.0 },
  neutral: { rate: 1.0, pitch: 1.02 },
  energetic: { rate: 1.12, pitch: 1.14 },
};

export interface SpeakCallbacks {
  onStart?: () => void;
  onDone?: () => void;
  onError?: () => void;
}

export const speakText = (text: string, voice: VoiceId = 'southern-warm', callbacks: SpeakCallbacks = {}): void => {
  const trimmed = (text ?? '').trim();
  if (!trimmed) {
    callbacks.onError?.();
    return;
  }
  try {
    void Speech.stop();
    const config = VOICE_CONFIG[voice] ?? VOICE_CONFIG.neutral;
    Speech.speak(trimmed, {
      language: 'vi-VN',
      rate: config.rate,
      pitch: config.pitch,
      onStart: callbacks.onStart,
      onDone: callbacks.onDone,
      onError: callbacks.onError,
    });
  } catch (error) {
    console.error('[speech] Không thể đọc to:', error);
    callbacks.onError?.();
  }
};

export const stopSpeaking = (): void => {
  try {
    void Speech.stop();
  } catch (error) {
    console.error('[speech] Không thể dừng đọc:', error);
  }
};

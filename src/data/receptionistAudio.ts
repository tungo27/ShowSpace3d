import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { isMaleVoice, speakText, stopSpeaking, type SpeakCallbacks } from './speech';
import { BUSINESS_NAME } from './mockData';
import type { AppLanguage } from '../store/languageStore';
import type { IntonationId, VoiceId } from '../types';

/**
 * Hệ thống âm thanh người thật cho tiếp tân ảo thuần Tiếng Việt:
 * - 6 bản thu studio giọng người thật (3 Nam trầm ấm + 3 Nữ truyền cảm) phát qua expo-audio,
 *   đọc đúng tên showroom doanh nghiệp (HosapiTech Đà Nẵng).
 * - 8 bản thu ngữ điệu (4 ngữ điệu × Nam/Nữ).
 * - Tiếp tân Nam luôn phát đúng giọng Nam; tiếp tân Nữ luôn phát đúng giọng Nữ.
 */
const chimePlayer = createAudioPlayer(require('../../assets/audio/receptionist_chime.wav'));
chimePlayer.volume = 0.35;

const VOICE_AUDIO_ASSETS: Record<VoiceId, unknown> = {
  'southern-warm': require('../../assets/audio/voice_nam_am_ap.mp3'),
  energetic: require('../../assets/audio/voice_nam_nhiet_huyet.mp3'),
  'male-luxury': require('../../assets/audio/voice_nam_lich_lam.mp3'),
  'northern-pro': require('../../assets/audio/voice_nu_sang_trong.mp3'),
  neutral: require('../../assets/audio/voice_nu_ngot_ngao.mp3'),
  'female-energetic': require('../../assets/audio/voice_nu_nang_dong.mp3'),
};

const INTONATION_AUDIO_ASSETS: Record<`${IntonationId}_${'male' | 'female'}`, unknown> = {
  inspiring_male: require('../../assets/audio/tone_inspiring_male.mp3'),
  inspiring_female: require('../../assets/audio/tone_inspiring_female.mp3'),
  energetic_male: require('../../assets/audio/tone_energetic_male.mp3'),
  energetic_female: require('../../assets/audio/tone_energetic_female.mp3'),
  luxury_male: require('../../assets/audio/tone_luxury_male.mp3'),
  luxury_female: require('../../assets/audio/tone_luxury_female.mp3'),
  warm_male: require('../../assets/audio/tone_warm_male.mp3'),
  warm_female: require('../../assets/audio/tone_warm_female.mp3'),
};

let activeVoicePlayer: AudioPlayer | null = null;
let activeEndTimer: ReturnType<typeof setTimeout> | null = null;
let audioEnabled = true;

export const isReceptionistAudioEnabled = (): boolean => audioEnabled;

export const setReceptionistAudioEnabled = (enabled: boolean): void => {
  audioEnabled = enabled;
  if (!enabled) {
    stopReceptionistAudio();
  }
};

const cleanupVoicePlayer = () => {
  if (activeEndTimer) {
    clearTimeout(activeEndTimer);
    activeEndTimer = null;
  }
  if (activeVoicePlayer) {
    try {
      activeVoicePlayer.pause();
      activeVoicePlayer.remove();
    } catch {
      // ignore release errors
    }
    activeVoicePlayer = null;
  }
};

export const playReceptionistChime = async (): Promise<void> => {
  if (!audioEnabled) return;
  try {
    await setAudioModeAsync({ playsInSilentMode: true });
    await chimePlayer.seekTo(0);
    chimePlayer.play();
  } catch (error) {
    console.error('[receptionistAudio] Không phát được tiếng chuông:', error);
  }
};

const INTONATION_PLAYBACK_RATE: Record<IntonationId, number> = {
  inspiring: 0.98,
  energetic: 1.14,
  luxury: 0.90,
  warm: 1.06,
};

const playStudioAsset = async (
  assetModule: unknown,
  callbacks: SpeakCallbacks = {},
  playbackRate = 1.0
): Promise<boolean> => {
  if (!audioEnabled) {
    callbacks.onDone?.();
    return true;
  }
  try {
    cleanupVoicePlayer();
    stopSpeaking();
    await setAudioModeAsync({ playsInSilentMode: true });
    const player = createAudioPlayer(assetModule as number);
    player.volume = 1.0;
    player.shouldCorrectPitch = true;
    if (Math.abs(playbackRate - 1.0) > 0.01) {
      player.setPlaybackRate(playbackRate, 'high');
    }
    activeVoicePlayer = player;
    callbacks.onStart?.();
    player.play();

    // Theo dõi kết thúc bản thu một cách an toàn trên cả Web & Native
    const checkEnd = () => {
      if (activeVoicePlayer !== player) return;
      if (player.duration > 0 && player.currentTime >= player.duration - 0.12 && !player.playing) {
        cleanupVoicePlayer();
        callbacks.onDone?.();
        return;
      }
      if (!player.playing && player.currentTime > 0.25) {
        cleanupVoicePlayer();
        callbacks.onDone?.();
        return;
      }
      activeEndTimer = setTimeout(checkEnd, 350);
    };
    activeEndTimer = setTimeout(checkEnd, 900);
    return true;
  } catch (error) {
    console.error('[receptionistAudio] Không phát được bản thu studio:', error);
    cleanupVoicePlayer();
    return false;
  }
};

/** Phát bản thu studio giọng người thật theo đúng VoiceId + Ngữ điệu đang chọn. */
export const playVoiceStudioSample = async (
  voice: VoiceId,
  fallbackText: string,
  callbacks: SpeakCallbacks = {},
  businessName: string = BUSINESS_NAME,
  intonation: IntonationId = 'inspiring'
): Promise<void> => {
  const isDefaultBusiness = businessName.trim().toLowerCase() === BUSINESS_NAME.trim().toLowerCase();
  const asset = VOICE_AUDIO_ASSETS[voice];
  if (isDefaultBusiness && asset) {
    const rate = INTONATION_PLAYBACK_RATE[intonation] ?? 1.0;
    const ok = await playStudioAsset(asset, callbacks, rate);
    if (ok) return;
  }
  await playReceptionistChime();
  speakText(fallbackText, voice, callbacks, 'vi', intonation);
};

/** Phát bản thu studio ngữ điệu người thật khớp đúng giới tính giọng đang chọn. */
export const playIntonationStudioSample = async (
  intonation: IntonationId,
  voice: VoiceId,
  fallbackText: string,
  callbacks: SpeakCallbacks = {},
  businessName: string = BUSINESS_NAME
): Promise<void> => {
  const isDefaultBusiness = businessName.trim().toLowerCase() === BUSINESS_NAME.trim().toLowerCase();
  const gender = isMaleVoice(voice) ? 'male' : 'female';
  const asset = INTONATION_AUDIO_ASSETS[`${intonation}_${gender}`];
  if (isDefaultBusiness && asset) {
    const ok = await playStudioAsset(asset, callbacks, 1.0);
    if (ok) return;
  }
  await playReceptionistChime();
  speakText(fallbackText, voice, callbacks, 'vi', intonation);
};

/**
 * Phát lời thoại tiếp tân:
 * - Nếu là lời chào chuẩn của showroom mặc định → phát bản thu studio giọng người thật + áp dụng ngữ điệu đã chọn.
 * - Nếu là lời thoại tùy chỉnh / tên showroom khác / thuyết minh xe cụ thể → phát TTS Tiếng Việt
 *   đọc chính xác tên showroom doanh nghiệp theo đúng ngữ điệu.
 */
export const speakReceptionist = async (
  text: string,
  language: AppLanguage = 'vi',
  voice: VoiceId = 'southern-warm',
  callbacks: SpeakCallbacks = {},
  intonation: IntonationId = 'inspiring',
  options?: { useStudioGreeting?: boolean; businessName?: string }
): Promise<void> => {
  const businessName = (options?.businessName || BUSINESS_NAME).trim();
  const isDefaultBusiness = businessName.toLowerCase() === BUSINESS_NAME.trim().toLowerCase();
  if (language === 'vi' && options?.useStudioGreeting && isDefaultBusiness) {
    const asset = VOICE_AUDIO_ASSETS[voice];
    if (asset) {
      const rate = INTONATION_PLAYBACK_RATE[intonation] ?? 1.0;
      const ok = await playStudioAsset(asset, callbacks, rate);
      if (ok) return;
    }
  }
  cleanupVoicePlayer();
  await playReceptionistChime();
  speakText(text, voice, callbacks, language, intonation);
};

export const stopReceptionistAudio = (): void => {
  cleanupVoicePlayer();
  chimePlayer.pause();
  stopSpeaking();
};

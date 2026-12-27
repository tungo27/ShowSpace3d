import * as Speech from 'expo-speech';
import type { AppLanguage } from '../store/languageStore';
import type { IntonationId, VoiceId } from '../types';

/**
 * Hệ thống giọng đọc thuần Tiếng Việt (vi-VN) cho tiếp tân ảo:
 * Hỗ trợ đầy đủ 6 chất giọng (3 Nam + 3 Nữ) và 4 ngữ điệu truyền đạt.
 */
export const VOICE_CONFIG: Record<
  VoiceId,
  { rate: number; pitch: number; gender: 'male' | 'female' }
> = {
  'southern-warm': { rate: 1.22, pitch: 0.88, gender: 'male' },
  energetic: { rate: 1.30, pitch: 0.94, gender: 'male' },
  'male-luxury': { rate: 1.16, pitch: 0.83, gender: 'male' },
  'northern-pro': { rate: 1.20, pitch: 1.05, gender: 'female' },
  neutral: { rate: 1.24, pitch: 1.11, gender: 'female' },
  'female-energetic': { rate: 1.31, pitch: 1.15, gender: 'female' },
};

export const isMaleVoice = (voice: VoiceId): boolean =>
  (VOICE_CONFIG[voice] ?? VOICE_CONFIG['southern-warm']).gender === 'male';

const INTONATION_MODIFIER: Record<
  IntonationId,
  { rateDelta: number; pitchDelta: number }
> = {
  inspiring: { rateDelta: -0.02, pitchDelta: 0.03 },
  energetic: { rateDelta: 0.07, pitchDelta: 0.06 },
  luxury: { rateDelta: -0.06, pitchDelta: -0.04 },
  warm: { rateDelta: 0.01, pitchDelta: 0.02 },
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

let preferredVoiceIdentifier: string | null = null;
let cachedVietnameseVoices: Speech.Voice[] | null = null;

export const setPreferredVoiceIdentifier = (identifier: string | null): void => {
  preferredVoiceIdentifier = identifier;
};

export const getPreferredVoiceIdentifier = (): string | null => preferredVoiceIdentifier;

const loadVietnameseVoices = async (): Promise<Speech.Voice[]> => {
  if (cachedVietnameseVoices) return cachedVietnameseVoices;
  try {
    const voices = await Speech.getAvailableVoicesAsync();
    cachedVietnameseVoices = voices.filter((voice) =>
      (voice.language || '').toLowerCase().startsWith('vi')
    );
    return cachedVietnameseVoices;
  } catch (error) {
    console.error('[speech] Không lấy được danh sách giọng Tiếng Việt:', error);
    return [];
  }
};

const pickVoiceForGender = (
  voices: Speech.Voice[],
  gender: 'male' | 'female'
): { voice?: Speech.Voice; exactGenderMatch: boolean } => {
  if (voices.length === 0) return { exactGenderMatch: false };
  const malePattern = /nam|minh|an\b|male|viet|trung|hoang|manh|hung/i;
  const femalePattern = /linh|mai|my|lan|chi|female|hoaimy|ngoc|thao|ha\b/i;
  const pattern = gender === 'male' ? malePattern : femalePattern;

  const genderMatches = voices.filter((voice) =>
    pattern.test(`${voice.name ?? ''} ${voice.identifier ?? ''}`)
  );
  if (genderMatches.length > 0) {
    const best =
      genderMatches.find(
        (voice) => String(voice.quality) === 'Enhanced' || /enhanced|premium/i.test(voice.identifier ?? '')
      ) ?? genderMatches[0];
    return { voice: best, exactGenderMatch: true };
  }
  const fallback =
    voices.find(
      (voice) => String(voice.quality) === 'Enhanced' || /enhanced|premium/i.test(voice.identifier ?? '')
    ) ?? voices[0];
  return { voice: fallback, exactGenderMatch: false };
};

export const pickBestDeviceVoice = async (_language?: AppLanguage): Promise<string | null> => {
  const matches = await loadVietnameseVoices();
  const best =
    matches.find((voice) => String(voice.quality) === 'Enhanced') ?? matches[0];
  preferredVoiceIdentifier = best?.identifier ?? null;
  return preferredVoiceIdentifier;
};

export interface SpeakCallbacks {
  onStart?: () => void;
  onDone?: () => void;
  onError?: () => void;
}

export const speechLanguageTag = (_language?: AppLanguage): string => 'vi-VN';

let cachedEnVoices: Speech.Voice[] | null = null;

const loadEnglishVoices = async (): Promise<Speech.Voice[]> => {
  if (cachedEnVoices) return cachedEnVoices;
  try {
    const all = await Speech.getAvailableVoicesAsync();
    cachedEnVoices = all.filter((v) => v.language?.toLowerCase().startsWith('en'));
    return cachedEnVoices;
  } catch {
    return [];
  }
};

const EN_TERM_REGEX =
  /\b(?:BMW\s+M8\s+Competition\s*\d*|BMW\s+X5\s+xDrive40i\s+M\s+Sport|Mercedes-Benz\s+C300\s+AMG\s*\d*|Porsche\s+Cayenne\s+GTS\s*\d*|VinFast\s+VF8\s+Plus|Mercedes-Benz|xDrive40i|Competition|HosapiTech|ShowSpace|Porsche|Cayenne|VinFast|VF8\s+Plus|C300\s+AMG|M\s+Sport|LiDAR|BMW|GTS|PBR|AR)\b/g;

interface SpeechSegment {
  text: string;
  lang: 'vi-VN' | 'en-US';
}

const splitBilingualSegments = (text: string, language: AppLanguage): SpeechSegment[] => {
  if (language === 'en') {
    return [{ text, lang: 'en-US' }];
  }
  const segments: SpeechSegment[] = [];
  let lastIndex = 0;
  EN_TERM_REGEX.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = EN_TERM_REGEX.exec(text)) !== null) {
    if (match.index > lastIndex) {
      const viChunk = text.slice(lastIndex, match.index).trim();
      if (viChunk) segments.push({ text: viChunk, lang: 'vi-VN' });
    }
    const enChunk = match[0].trim();
    if (enChunk) segments.push({ text: enChunk, lang: 'en-US' });
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < text.length) {
    const tail = text.slice(lastIndex).trim();
    if (tail) segments.push({ text: tail, lang: 'vi-VN' });
  }
  return segments.length > 0 ? segments : [{ text, lang: 'vi-VN' }];
};

let activeSpeakSession = 0;

const shapeProsody = (text: string, intonation: IntonationId): string => {
  const clean = text.replace(/\s+/g, ' ').replace(/\s*—\s*/g, ', ').trim();
  if (intonation === 'energetic') {
    return clean.replace(/\.\s+/g, '! ');
  }
  return clean;
};

export const speakText = (
  text: string,
  voice: VoiceId = 'southern-warm',
  callbacks: SpeakCallbacks = {},
  language: AppLanguage = 'vi',
  intonation: IntonationId = 'inspiring'
): void => {
  const trimmed = (text ?? '').trim();
  if (!trimmed) {
    callbacks.onError?.();
    return;
  }

  const sessionId = ++activeSpeakSession;

  const runSpeak = async () => {
    try {
      await Speech.stop();
      if (sessionId !== activeSpeakSession) return;

      const base = VOICE_CONFIG[voice] ?? VOICE_CONFIG['southern-warm'];
      const mod = INTONATION_MODIFIER[intonation] ?? INTONATION_MODIFIER.inspiring;
      const rate = Number(clamp(base.rate + mod.rateDelta, 0.95, 1.40).toFixed(2));

      const [viVoices, enVoices] = await Promise.all([loadVietnameseVoices(), loadEnglishVoices()]);
      if (sessionId !== activeSpeakSession) return;

      const viPick = pickVoiceForGender(viVoices, base.gender);
      const enPick = pickVoiceForGender(enVoices, base.gender);
      const viVoiceId = viPick.voice?.identifier ?? preferredVoiceIdentifier ?? undefined;
      const enVoiceId = enPick.voice?.identifier ?? undefined;

      const viPitchOffset = base.gender === 'male' && !viPick.exactGenderMatch ? -0.14 : 0;
      const enPitchOffset = base.gender === 'male' && !enPick.exactGenderMatch ? -0.14 : 0;
      const viPitch = Number(clamp(base.pitch + mod.pitchDelta + viPitchOffset, 0.65, 1.28).toFixed(2));
      const enPitch = Number(clamp(base.pitch + mod.pitchDelta + enPitchOffset, 0.65, 1.28).toFixed(2));

      const spoken = shapeProsody(trimmed, intonation);
      const segments = splitBilingualSegments(spoken, language);

      const speakSegmentAt = (index: number) => {
        if (sessionId !== activeSpeakSession) return;
        if (index >= segments.length) {
          callbacks.onDone?.();
          return;
        }
        const seg = segments[index];
        const isEn = seg.lang === 'en-US';
        const chosenVoiceId = isEn ? enVoiceId : viVoiceId;
        Speech.speak(seg.text, {
          language: seg.lang,
          rate,
          pitch: isEn ? enPitch : viPitch,
          ...(chosenVoiceId ? { voice: chosenVoiceId } : {}),
          onStart: index === 0 ? callbacks.onStart : undefined,
          onDone: () => speakSegmentAt(index + 1),
          onError: () => {
            if (sessionId === activeSpeakSession) callbacks.onError?.();
          },
        });
      };

      speakSegmentAt(0);
    } catch (error) {
      console.error('[speech] Không thể đọc to:', error);
      if (sessionId === activeSpeakSession) callbacks.onError?.();
    }
  };

  void runSpeak();
};

export const stopSpeaking = (): void => {
  activeSpeakSession += 1;
  try {
    void Speech.stop();
  } catch (error) {
    console.error('[speech] Không thể dừng đọc:', error);
  }
};

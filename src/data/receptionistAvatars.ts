import { COLORS } from '../theme';
import type {
  AvatarId,
  AvatarModelId,
  AvatarOutfit,
  CommunicationStyle,
  FAQItem,
  IntonationId,
  Receptionist,
  ScriptAction,
  VoiceId,
} from '../types';
import { BUSINESS_NAME } from './mockData';

export interface AvatarTemplate {
  id: AvatarId;
  name: string;
  role: string;
  gender: 'male' | 'female';
  modelId: AvatarModelId;
  outfit: AvatarOutfit;
  style: CommunicationStyle;
  voice: VoiceId;
  intonation: IntonationId;
  greeting: string;
  description: string;
  badge: string;
}

/**
 * 3 mẫu tiếp tân 3D điêu khắc trực tiếp từ ảnh người thật Việt Nam —
 * kèm lời chào đọc đúng tên showroom doanh nghiệp.
 */
export const AVATAR_TEMPLATES: AvatarTemplate[] = [
  {
    id: 'host',
    name: 'Minh Khang',
    role: 'MC Nam ấm áp',
    gender: 'male',
    modelId: 'host',
    outfit: {
      primary: COLORS.primary,
      accent: COLORS.accentLight,
      skin: '#E6B89A',
      hair: '#1A1614',
      brandLabel: BUSINESS_NAME,
    },
    style: 'friendly',
    voice: 'southern-warm',
    intonation: 'inspiring',
    greeting: `Xin chào quý khách thân mến! Chào mừng bạn đến với ${BUSINESS_NAME}. Tôi là Minh Khang, rất vui được đồng hành cùng bạn khám phá không gian trưng bày 3D đầy cảm hứng hôm nay!`,
    description: 'Duyên dáng, gần gũi và truyền cảm như MC chuyên nghiệp.',
    badge: 'Giọng Nam Studio',
  },
  {
    id: 'luma',
    name: 'Thanh Thảo',
    role: 'Nữ Tiếp tân cao cấp',
    gender: 'female',
    modelId: 'luma',
    outfit: {
      primary: COLORS.primaryDark,
      accent: COLORS.accentLight,
      skin: '#ECC1A5',
      hair: '#1E1816',
      brandLabel: BUSINESS_NAME,
    },
    style: 'luxury',
    voice: 'northern-pro',
    intonation: 'luxury',
    greeting: `Chào mừng quý khách đến với ${BUSINESS_NAME}! Tôi là Thanh Thảo. Hãy để tôi cùng bạn khám phá không gian trưng bày sang trọng và tìm ra chiếc xe hoàn hảo nhất dành riêng cho bạn.`,
    description: 'Thanh lịch, truyền cảm và sang trọng cho showroom xe cao cấp.',
    badge: 'Giọng Nữ Studio',
  },
  {
    id: 'guide',
    name: 'Hoàng Nam',
    role: 'Nam Tư vấn nhiệt huyết',
    gender: 'male',
    modelId: 'guide',
    outfit: {
      primary: COLORS.navySlate,
      accent: COLORS.teal,
      skin: '#DFAF8C',
      hair: '#141820',
      brandLabel: BUSINESS_NAME,
    },
    style: 'energetic',
    voice: 'energetic',
    intonation: 'energetic',
    greeting: `Chào mừng bạn đến với ${BUSINESS_NAME}! Mình là Hoàng Nam! Rất hào hứng được cùng bạn chiêm ngưỡng những tuyệt tác xe sang đỉnh cao và sẵn sàng chinh phục mọi cung đường!`,
    description: 'Sôi nổi, nhiệt huyết và truyền năng lượng tích cực tới khách hàng.',
    badge: 'Giọng Nam Studio',
  },
];

export interface VoiceOption {
  id: VoiceId;
  label: string;
  gender: 'male' | 'female';
  genderLabel: string;
  detail: string;
  badge?: string;
  sample: string;
}

/** 6 chất giọng người thật thuần Tiếng Việt (3 Nam + 3 Nữ) đọc đúng tên showroom. */
export const VOICE_OPTIONS: VoiceOption[] = [
  {
    id: 'southern-warm',
    label: 'Nam MC Ấm Áp',
    gender: 'male',
    genderLabel: 'Nam',
    detail: 'Duyên dáng, gần gũi, truyền cảm',
    badge: 'Studio',
    sample: `Xin chào quý khách thân mến! Chào mừng bạn đến với ${BUSINESS_NAME}. Tôi là Minh Khang, rất vui được đồng hành cùng bạn khám phá không gian trưng bày 3D đầy cảm hứng hôm nay!`,
  },
  {
    id: 'energetic',
    label: 'Nam Nhiệt Huyết',
    gender: 'male',
    genderLabel: 'Nam',
    detail: 'Sôi nổi, mạnh mẽ, giàu năng lượng',
    badge: 'Năng lượng',
    sample: `Chào mừng bạn đến với ${BUSINESS_NAME}! Mình là Hoàng Nam! Rất hào hứng được cùng bạn chiêm ngưỡng những tuyệt tác xe sang đỉnh cao và sẵn sàng chinh phục mọi cung đường!`,
  },
  {
    id: 'male-luxury',
    label: 'Nam Lịch Lãm',
    gender: 'male',
    genderLabel: 'Nam',
    detail: 'Trầm ấm, đĩnh đạc, xe sang',
    sample: `Kính chào quý khách đã đến với ${BUSINESS_NAME}. Hãy cùng tôi cảm nhận vẻ đẹp tinh xảo và đẳng cấp vượt thời gian trong từng đường nét của mỗi mẫu xe tại đây.`,
  },
  {
    id: 'northern-pro',
    label: 'Nữ Sang Trọng',
    gender: 'female',
    genderLabel: 'Nữ',
    detail: 'Thanh lịch, truyền cảm, đẳng cấp',
    badge: 'Studio',
    sample: `Chào mừng quý khách đến với ${BUSINESS_NAME}! Tôi là Thanh Thảo. Hãy để tôi cùng bạn khám phá không gian trưng bày sang trọng và tìm ra chiếc xe hoàn hảo nhất dành riêng cho bạn.`,
  },
  {
    id: 'neutral',
    label: 'Nữ Ngọt Ngào',
    gender: 'female',
    genderLabel: 'Nữ',
    detail: 'Dịu dàng, thân thiện, dễ mến',
    sample: `Dạ em chào anh chị đã ghé thăm ${BUSINESS_NAME} ạ! Anh chị cứ thoải mái dạo quanh không gian 3D, thích mẫu xe nào cứ chạm vào để em tư vấn tận tình ngay nhé!`,
  },
  {
    id: 'female-energetic',
    label: 'Nữ Năng Động',
    gender: 'female',
    genderLabel: 'Nữ',
    detail: 'Tươi vui, trẻ trung, cuốn hút',
    badge: 'Nổi bật',
    sample: `Xin chào bạn! Chào mừng đến với ${BUSINESS_NAME}! Rất nhiều mẫu xe ấn tượng cùng ưu đãi lái thử đặc biệt trong tháng này đang chờ bạn khám phá ngay bây giờ!`,
  },
];

/** 4 ngữ điệu giọng nói để chủ showroom chọn sắc thái truyền đạt. */
export const INTONATION_OPTIONS: {
  id: IntonationId;
  label: string;
  detail: string;
  sample: string;
}[] = [
  {
    id: 'inspiring',
    label: 'Truyền cảm hứng',
    detail: 'Ấm áp, sâu lắng, khơi gợi cảm xúc',
    sample: `Tại ${BUSINESS_NAME}, một chiếc xe tuyệt vời không chỉ đưa bạn đi xa hơn, mà còn khơi nguồn cảm hứng cho mỗi ngày mới tràn đầy năng lượng!`,
  },
  {
    id: 'energetic',
    label: 'Nhiệt huyết & Sôi nổi',
    detail: 'Nhanh nhẹn, hào hứng, khuấy động không khí',
    sample: `Cùng khám phá ${BUSINESS_NAME} ngay hôm nay nào! Rất nhiều ưu đãi đặc biệt và trải nghiệm lái thử đỉnh cao đang chờ đón bạn!`,
  },
  {
    id: 'luxury',
    label: 'Sang trọng & Đĩnh đạc',
    detail: 'Chậm rãi, trầm ấm, tôn vẻ đẳng cấp',
    sample: `Kính mời quý khách cảm nhận sự tinh tế và đẳng cấp vượt thời gian trong không gian trưng bày của ${BUSINESS_NAME}.`,
  },
  {
    id: 'warm',
    label: 'Thân thiện & Duyên dáng',
    detail: 'Gần gũi, vui vẻ như trò chuyện trực tiếp',
    sample: `Chào bạn nha! Cứ tự nhiên đi dạo một vòng ${BUSINESS_NAME}, cần xem xe nào hay đặt lịch lái thử cứ nhắn mình lo hết cho nhé!`,
  },
];

export const STYLE_OPTIONS: { id: CommunicationStyle; label: string; detail: string }[] = [
  { id: 'friendly', label: 'Thân thiện', detail: 'Gần gũi, dễ tạo thiện cảm' },
  { id: 'energetic', label: 'Nhiệt huyết', detail: 'Hào hứng, truyền cảm hứng' },
  { id: 'luxury', label: 'Sang trọng', detail: 'Tinh tế, đẳng cấp' },
  { id: 'professional', label: 'Chuyên nghiệp', detail: 'Rõ ràng, đáng tin cậy' },
];

export const ACTION_PRESETS: ScriptAction[] = [
  { id: 'tour', label: 'Giới thiệu các mẫu xe', type: 'tour', enabled: true },
  { id: 'booking', label: 'Mời khách đặt lịch xem xe', type: 'booking', enabled: true },
  { id: 'qr', label: 'Gửi mã QR showroom', type: 'qr', enabled: false },
  { id: 'promotion', label: 'Thông báo ưu đãi tháng này', type: 'promotion', enabled: true },
];

export const OUTFIT_SWATCHES = [
  COLORS.primary,
  COLORS.primaryDark,
  COLORS.accent,
  COLORS.tealDeep,
  COLORS.navySlate,
  COLORS.success,
];

export const getAvatarTemplate = (id?: AvatarId | null): AvatarTemplate =>
  AVATAR_TEMPLATES.find((item) => item.id === id) ?? AVATAR_TEMPLATES[0];

/** Ghép đúng tên showroom thực tế của doanh nghiệp (HosapiTech Đà Nẵng) vào lời thoại. */
export const applyBusinessName = (text: string, businessName: string = BUSINESS_NAME): string => {
  const target = (businessName || BUSINESS_NAME).trim();
  return text
    .replace(/ShowSpace Auto Gallery Hà Nội/gi, target)
    .replace(/ShowSpace 3D Atelier Hà Nội/gi, target)
    .replace(/ShowSpace Auto Gallery/gi, target)
    .replace(/ShowSpace Atelier/gi, target)
    .replace(/\bShowSpace\b/g, target)
    .split(BUSINESS_NAME)
    .join(target);
};

/** Đảm bảo tiếp tân Nam luôn dùng Giọng Nam và tiếp tân Nữ luôn dùng Giọng Nữ. */
export const ensureVoiceMatchesAvatar = (voice: VoiceId | undefined, avatarId?: AvatarId | null): VoiceId => {
  const template = getAvatarTemplate(avatarId);
  const found = VOICE_OPTIONS.find((item) => item.id === voice);
  if (found && found.gender === template.gender) return found.id;
  return template.voice;
};

export const getVoicesForGender = (gender: 'male' | 'female'): VoiceOption[] =>
  VOICE_OPTIONS.filter((item) => item.gender === gender);

export const getDoorPosition = (floorWidth = 6, floorDepth = 5): { x: number; z: number } => ({
  x: Math.max(0.5, floorWidth / 2),
  z: Math.min(0.4, Math.max(0, floorDepth * 0.08)),
});

export const DEFAULT_DOOR_POSITION = getDoorPosition();

const asString = (value: unknown, fallback: string): string =>
  typeof value === 'string' ? value : fallback;

const asBool = (value: unknown, fallback: boolean): boolean =>
  typeof value === 'boolean' ? value : fallback;

export const normalizeReceptionist = (value: unknown): Receptionist | null => {
  if (!value || typeof value !== 'object') return null;
  const source = value as Partial<Receptionist>;
  const id = asString(source.id, '');
  if (!id) return null;
  const template = getAvatarTemplate(source.avatarId as AvatarId);
  const outfitSource = (source.outfit ?? {}) as Partial<AvatarOutfit>;

  const faq: FAQItem[] = Array.isArray(source.faq)
    ? source.faq
        .filter((item): item is FAQItem => !!item && typeof item === 'object')
        .map((item) => ({
          id: asString(item.id, `faq-${Date.now()}`),
          question: applyBusinessName(asString(item.question, ''), BUSINESS_NAME),
          answer: applyBusinessName(asString(item.answer, ''), BUSINESS_NAME),
        }))
    : [];

  const actions: ScriptAction[] = Array.isArray(source.actions)
    ? source.actions.map((item) => ({
        id: asString(item?.id, 'action'),
        label: asString(item?.label, ''),
        type: (item?.type ?? 'tour') as ScriptAction['type'],
        enabled: asBool(item?.enabled, false),
      }))
    : ACTION_PRESETS.map((item) => ({ ...item }));

  const rawBrandLabel = asString(outfitSource.brandLabel, template.outfit.brandLabel);
  const rawGreeting = asString(source.greeting, template.greeting) || template.greeting;

  return {
    id,
    name: asString(source.name, template.name) || template.name,
    avatarId: template.id,
    outfit: {
      primary: asString(outfitSource.primary, template.outfit.primary),
      accent: asString(outfitSource.accent, template.outfit.accent),
      skin: asString(outfitSource.skin, template.outfit.skin),
      hair: asString(outfitSource.hair, template.outfit.hair),
      brandLabel: applyBusinessName(rawBrandLabel, BUSINESS_NAME),
    },
    voice: ensureVoiceMatchesAvatar(source.voice as VoiceId | undefined, template.id),
    intonation: (source.intonation ?? template.intonation) as IntonationId,
    style: (source.style ?? template.style) as CommunicationStyle,
    language: source.language === 'en' ? 'en' : 'vi',
    customPhotoUri: typeof source.customPhotoUri === 'string' ? source.customPhotoUri : undefined,
    greeting: applyBusinessName(rawGreeting, BUSINESS_NAME),
    faq,
    actions,
    position: {
      x: typeof source.position?.x === 'number' ? source.position.x : DEFAULT_DOOR_POSITION.x,
      z: typeof source.position?.z === 'number' ? source.position.z : DEFAULT_DOOR_POSITION.z,
    },
    attachedToShowroomId:
      typeof source.attachedToShowroomId === 'string' ? source.attachedToShowroomId : null,
    published: asBool(source.published, false),
    createdAt: asString(source.createdAt, new Date().toISOString()),
    updatedAt: asString(source.updatedAt, new Date().toISOString()),
  };
};

export const createReceptionist = (
  templateId: AvatarId = 'host',
  businessName: string = BUSINESS_NAME
): Receptionist => {
  const template = getAvatarTemplate(templateId);
  const now = new Date().toISOString();
  const realBusiness = (businessName || BUSINESS_NAME).trim();
  return {
    id: `receptionist-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: template.name,
    avatarId: template.id,
    outfit: { ...template.outfit, brandLabel: realBusiness },
    voice: template.voice,
    intonation: template.intonation,
    style: template.style,
    language: 'vi',
    greeting: applyBusinessName(template.greeting, realBusiness),
    faq: [
      {
        id: `faq-${Date.now()}-1`,
        question: `${realBusiness} hiện có ưu đãi gì nổi bật?`,
        answer: `Trong tháng này ${realBusiness} có ưu đãi đặc biệt và hỗ trợ lái thử miễn phí cho mọi khách đặt lịch trước!`,
      },
      {
        id: `faq-${Date.now()}-2`,
        question: 'Tôi có thể đặt lịch xem xe trực tiếp không?',
        answer: `Dạ hoàn toàn được! Bạn chỉ cần nhấn nút Đặt lịch, đội ngũ ${realBusiness} sẽ xác nhận ngay lập tức.`,
      },
    ],
    actions: ACTION_PRESETS.map((item) => ({ ...item })),
    position: { ...DEFAULT_DOOR_POSITION },
    attachedToShowroomId: null,
    published: false,
    createdAt: now,
    updatedAt: now,
  };
};

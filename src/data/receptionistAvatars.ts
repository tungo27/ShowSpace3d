import { COLORS } from '../theme';
import type {
  AvatarId,
  AvatarModelId,
  AvatarOutfit,
  CommunicationStyle,
  FAQItem,
  Receptionist,
  ReceptionistLanguage,
  ScriptAction,
  VoiceId,
} from '../types';
import { BUSINESS_NAME } from './mockData';

export interface AvatarTemplate {
  id: AvatarId;
  name: string;
  role: string;
  modelId: AvatarModelId;
  outfit: AvatarOutfit;
  style: CommunicationStyle;
  voice: VoiceId;
  greeting: string;
  description: string;
  badge: string;
}

export const AVATAR_TEMPLATES: AvatarTemplate[] = [
  {
    id: 'host',
    name: 'Amelia',
    role: 'Tiếp tân cao cấp',
    modelId: 'host',
    outfit: {
      primary: COLORS.primary,
      accent: COLORS.accentLight,
      skin: '#E8B89A',
      hair: '#2B1B18',
      brandLabel: 'SHOWSPACE',
    },
    style: 'luxury',
    voice: 'southern-warm',
    greeting: `Xin chào, tôi là Amelia — tiếp tân ảo của ${BUSINESS_NAME}. Mời bạn xem qua không gian trưng bày 3D và các mẫu xe nổi bật hôm nay.`,
    description: 'Phong thái sang trọng, phù hợp showroom xe cao cấp.',
    badge: 'Cao cấp',
  },
  {
    id: 'guide',
    name: 'Keller',
    role: 'Hướng dẫn viên kỹ thuật',
    modelId: 'guide',
    outfit: {
      primary: COLORS.tealDeep,
      accent: COLORS.teal,
      skin: '#D9A47E',
      hair: '#1D2433',
      brandLabel: 'SHOWSPACE',
    },
    style: 'professional',
    voice: 'northern-pro',
    greeting: `Chào bạn, tôi là Keller. Tôi sẽ dẫn bạn đi tham quan từng góc của showroom 3D và giải thích rõ thông số từng mẫu xe.`,
    description: 'Chuyên nghiệp, thiên về thông số và dẫn xem xe.',
    badge: 'Kỹ thuật',
  },
  {
    id: 'luma',
    name: 'Luma',
    role: 'Tư vấn thân thiện',
    modelId: 'host',
    outfit: {
      primary: COLORS.accent,
      accent: COLORS.warmCream,
      skin: '#F0C4A4',
      hair: '#3A221C',
      brandLabel: 'SHOWSPACE',
    },
    style: 'friendly',
    voice: 'southern-warm',
    greeting: `Chào bạn, mình là Luma. Bạn muốn mình giới thiệu mẫu xe nào trước? Mình có thể đặt lịch xem xe ngay cho bạn.`,
    description: 'Gần gũi, nhanh chóng, hợp showroom doanh nghiệp trẻ.',
    badge: 'Thân thiện',
  },
  {
    id: 'atlas',
    name: 'Atlas',
    role: 'Chuyên gia hiệu năng',
    modelId: 'guide',
    outfit: {
      primary: COLORS.navySlate,
      accent: COLORS.accent,
      skin: '#C98D68',
      hair: '#141820',
      brandLabel: 'SHOWSPACE',
    },
    style: 'professional',
    voice: 'neutral',
    greeting: `Xin chào, tôi là Atlas. Tôi sẵn sàng trình bày cấu hình, khả năng vận hành và khác biệt của từng mẫu xe trong showroom.`,
    description: 'Đậm chất kỹ thuật, giọng trung tính.',
    badge: 'Hiệu năng',
  },
  {
    id: 'nova',
    name: 'Nova',
    role: 'Đại sứ năng động',
    modelId: 'host',
    outfit: {
      primary: COLORS.primaryAccent,
      accent: COLORS.accentLight,
      skin: '#E3B08E',
      hair: '#241A2B',
      brandLabel: 'SHOWSPACE',
    },
    style: 'energetic',
    voice: 'energetic',
    greeting: `Xin chào! Mình là Nova. Cùng khám phá showroom 3D cực thực của ${BUSINESS_NAME} nhé — mình có ưu đãi đang chờ bạn!`,
    description: 'Trẻ trung, năng động, kể chuyện ưu đãi.',
    badge: 'Năng động',
  },
  {
    id: 'echo',
    name: 'Echo',
    role: 'Trợ lý song ngữ',
    modelId: 'guide',
    outfit: {
      primary: COLORS.teal,
      accent: COLORS.primary,
      skin: '#DDAF8C',
      hair: '#1A1F2E',
      brandLabel: 'SHOWSPACE',
    },
    style: 'friendly',
    voice: 'neutral',
    greeting: `Hello, I'm Echo — your bilingual showroom host. Xin chào, tôi là Echo, trợ lý song ngữ của showroom.`,
    description: 'Hỗ trợ tiếng Việt và tiếng Anh.',
    badge: 'Song ngữ',
  },
];

export const VOICE_OPTIONS: { id: VoiceId; label: string; detail: string; sample: string }[] = [
  {
    id: 'southern-warm',
    label: 'Miền Nam ấm',
    detail: 'Nghe tự nhiên, gần gũi',
    sample: 'Xin chào, mời bạn tham quan showroom 3D của chúng tôi.',
  },
  {
    id: 'northern-pro',
    label: 'Miền Bắc chuyên nghiệp',
    detail: 'Rõ ràng, trang trọng',
    sample: 'Chào bạn, tôi sẽ hỗ trợ bạn tìm hiểu các mẫu xe trưng bày.',
  },
  {
    id: 'neutral',
    label: 'Trung tính',
    detail: 'Dễ nghe, phù hợp song ngữ',
    sample: 'Welcome. Xin chào, tôi là trợ lý ảo của showroom.',
  },
  {
    id: 'energetic',
    label: 'Năng động',
    detail: 'Nhanh, hứng khởi',
    sample: 'Cùng khám phá showroom 3D tuyệt đẹp ngay nào!',
  },
];

export const STYLE_OPTIONS: { id: CommunicationStyle; label: string; detail: string }[] = [
  { id: 'professional', label: 'Chuyên nghiệp', detail: 'Ngắn gọn, đúng thông số' },
  { id: 'friendly', label: 'Thân thiện', detail: 'Gần gũi, kể chuyện' },
  { id: 'luxury', label: 'Sang trọng', detail: 'Tinh tế, cao cấp' },
  { id: 'energetic', label: 'Năng động', detail: 'Nhanh, tạo hứng thú' },
];

export const LANGUAGE_OPTIONS: { id: ReceptionistLanguage; label: string }[] = [
  { id: 'vi', label: 'Tiếng Việt' },
  { id: 'en', label: 'English' },
];

export const ACTION_PRESETS: ScriptAction[] = [
  { id: 'tour', label: 'Dẫn xem xe 3D', type: 'tour', enabled: true },
  { id: 'booking', label: 'Mở form đặt lịch', type: 'booking', enabled: true },
  { id: 'qr', label: 'Gửi mã QR showroom', type: 'qr', enabled: false },
  { id: 'promotion', label: 'Giới thiệu ưu đãi', type: 'promotion', enabled: false },
];

export const OUTFIT_SWATCHES = [
  COLORS.primary,
  COLORS.primaryDark,
  COLORS.accent,
  COLORS.tealDeep,
  COLORS.navySlate,
  COLORS.success,
  COLORS.warning,
  COLORS.creamSand,
];

export const getAvatarTemplate = (id?: AvatarId | null): AvatarTemplate =>
  AVATAR_TEMPLATES.find((item) => item.id === id) ?? AVATAR_TEMPLATES[0];

const asString = (value: unknown, fallback: string): string =>
  typeof value === 'string' ? value : fallback;

const asBool = (value: unknown, fallback: boolean): boolean =>
  typeof value === 'boolean' ? value : fallback;

/** Mục 13: dữ liệu lưu cũ có thể thiếu field → normalize mọi mảng/string. */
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
          question: asString(item.question, ''),
          answer: asString(item.answer, ''),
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

  return {
    id,
    name: asString(source.name, template.name) || template.name,
    avatarId: template.id,
    outfit: {
      primary: asString(outfitSource.primary, template.outfit.primary),
      accent: asString(outfitSource.accent, template.outfit.accent),
      skin: asString(outfitSource.skin, template.outfit.skin),
      hair: asString(outfitSource.hair, template.outfit.hair),
      brandLabel: asString(outfitSource.brandLabel, template.outfit.brandLabel),
    },
    voice: (source.voice ?? template.voice) as VoiceId,
    style: (source.style ?? template.style) as CommunicationStyle,
    language: (source.language ?? 'vi') as ReceptionistLanguage,
    greeting: asString(source.greeting, template.greeting) || template.greeting,
    faq,
    actions,
    position: {
      x: typeof source.position?.x === 'number' ? source.position.x : 2.4,
      z: typeof source.position?.z === 'number' ? source.position.z : 3.6,
    },
    attachedToShowroomId:
      typeof source.attachedToShowroomId === 'string' ? source.attachedToShowroomId : null,
    published: asBool(source.published, false),
    createdAt: asString(source.createdAt, new Date().toISOString()),
    updatedAt: asString(source.updatedAt, new Date().toISOString()),
  };
};

export const createReceptionist = (templateId: AvatarId = 'host'): Receptionist => {
  const template = getAvatarTemplate(templateId);
  const now = new Date().toISOString();
  return {
    id: `receptionist-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: template.name,
    avatarId: template.id,
    outfit: { ...template.outfit },
    voice: template.voice,
    style: template.style,
    language: template.id === 'echo' ? 'en' : 'vi',
    greeting: template.greeting,
    faq: [
      {
        id: `faq-${Date.now()}-1`,
        question: 'Showroom này có những mẫu xe nào?',
        answer: 'Chúng tôi đang trưng bày Mercedes-Benz C300 AMG, BMW X5 và VinFast VF8 Plus dưới dạng mô hình 3D tương tác.',
      },
      {
        id: `faq-${Date.now()}-2`,
        question: 'Tôi có thể đặt lịch xem xe trực tiếp không?',
        answer: 'Có. Chạm vào nút “Đặt lịch” trong showroom, đội ngũ của chúng tôi sẽ xác nhận ngay.',
      },
    ],
    actions: ACTION_PRESETS.map((item) => ({ ...item })),
    position: { x: 2.4, z: 3.6 },
    attachedToShowroomId: null,
    published: false,
    createdAt: now,
    updatedAt: now,
  };
};

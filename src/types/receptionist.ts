/** Tiếp tân ảo 3D — avatar, tính cách, kịch bản và vị trí trong showroom. */

export type AvatarId = 'host' | 'guide' | 'luma' | 'atlas' | 'nova' | 'echo';

/** modelId chỉ định file GLB nội bộ dùng để render 3D thật. */
export type AvatarModelId = 'host' | 'guide';

export type VoiceId = 'southern-warm' | 'northern-pro' | 'neutral' | 'energetic';

export type CommunicationStyle = 'professional' | 'friendly' | 'luxury' | 'energetic';

export type ReceptionistLanguage = 'vi' | 'en';

export type ScriptActionType = 'tour' | 'booking' | 'qr' | 'promotion';

export interface ScriptAction {
  id: string;
  label: string;
  type: ScriptActionType;
  enabled: boolean;
}

export interface FAQItem {
  id: string;
  question: string;
  answer: string;
}

export interface AvatarOutfit {
  primary: string;
  accent: string;
  skin: string;
  hair: string;
  brandLabel: string;
}

/** Một tiếp tân ảo do doanh nghiệp tạo và có thể gắn vào showroom. */
export interface Receptionist {
  id: string;
  name: string;
  avatarId: AvatarId;
  outfit: AvatarOutfit;
  voice: VoiceId;
  style: CommunicationStyle;
  language: ReceptionistLanguage;
  greeting: string;
  faq: FAQItem[];
  actions: ScriptAction[];
  /** Vị trí trên sàn showroom (mét), n products dùng trục x/z như PlacedProduct. */
  position: { x: number; z: number };
  /** null = chưa gắn vào showroom nào. */
  attachedToShowroomId: string | null;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Trạng thái một lịch đặt xem xe do khách gửi về. */
export type BookingStatus = 'pending' | 'confirmed' | 'rejected' | 'rescheduled';

export interface Booking {
  id: string;
  customerName: string;
  phone: string;
  carName: string;
  /** Ngày đặt dạng YYYY-MM-DD (giờ địa phương). */
  date: string;
  /** Giờ đặt dạng HH:mm. */
  time: string;
  status: BookingStatus;
  note: string;
  showroomName: string;
  createdAt: string;
}

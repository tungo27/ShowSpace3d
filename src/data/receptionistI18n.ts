import type { AppLanguage } from '../store/languageStore';
import type { AvatarId } from '../types/receptionist';
import { BUSINESS_NAME } from './mockData';
import { applyBusinessName } from './receptionistAvatars';

const pick = (lang: AppLanguage, vi: string, en: string): string => (lang === 'en' ? en : vi);

const EN_GREETING_BY_AVATAR: Record<AvatarId, (brand: string) => string> = {
  host: (brand) =>
    `Welcome to ${brand}. I am Minh Khang — tap any vehicle on display to inspect its 3D model and specs.`,
  guide: (brand) =>
    `Hello! I am Thanh Thao, your virtual receptionist at ${brand}. Would you like a guided 3D showroom tour today?`,
  luma: (brand) =>
    `Welcome to the luxury lounge at ${brand}. I am Khanh Linh — happy to introduce our flagship collection to you.`,
  atlas: (brand) =>
    `Hi there! I am Gia Huy from ${brand}. Ready to explore our newest 3D models and exclusive offers?`,
  nova: (brand) =>
    `Welcome to ${brand}! I am Ngoc Han — tap any car in the showroom and I will walk you through every detail.`,
  echo: (brand) =>
    `Good day! I am Quoc Bao, advisor at ${brand}. Let me guide you through our bespoke 3D exhibition.`,
};

export const getGreeting = (
  avatarId: AvatarId,
  lang: AppLanguage,
  customGreeting?: string,
  businessName: string = BUSINESS_NAME
): string => {
  const brand = businessName.trim() || BUSINESS_NAME;
  if (lang === 'en') {
    return EN_GREETING_BY_AVATAR[avatarId]?.(brand) ?? EN_GREETING_BY_AVATAR.host(brand);
  }
  if (customGreeting?.trim()) return applyBusinessName(customGreeting, brand);
  return `Xin chào! Chào mừng bạn đến showroom 3D của ${brand}. Hãy chạm vào mẫu xe bạn yêu thích nhé.`;
};

export const getProductSpeech = (
  item: { name: string; price: number; segment?: string },
  lang: AppLanguage,
  businessName: string = BUSINESS_NAME
): string => {
  const brand = businessName.trim() || BUSINESS_NAME;
  if (lang === 'en') {
    const usdK = Math.round(item.price / 25_000_000);
    return `${item.name}, ${item.segment ?? 'featured model'} at ${brand}, listed around ${usdK} thousand US dollars.`;
  }
  const billion = (item.price / 1_000_000_000).toFixed(2);
  return `Đây là ${item.name}, dòng ${item.segment ?? 'trưng bày'} tại ${brand}, giá niêm yết khoảng ${billion} tỷ đồng.`;
};

export const SUGGESTED_QUESTIONS: Record<AppLanguage, string[]> = {
  vi: [
    'Mở giờ mấy giờ?',
    'Ưu đãi tháng này?',
    'Có hỗ trợ trả góp không?',
    'Đặt lịch xem xe',
  ],
  en: [
    'Opening hours?',
    'Monthly offers?',
    'Financing options?',
    'Book a test drive',
  ],
};

export const getReceptionistAnswer = (
  question: string,
  lang: AppLanguage,
  businessName: string = BUSINESS_NAME
): string => {
  const brand = businessName.trim() || BUSINESS_NAME;
  const q = question.toLowerCase();
  if (q.includes('giá') || q.includes('ưu đãi') || q.includes('price') || q.includes('offer')) {
    return pick(
      lang,
      `Trong tháng này ${brand} hỗ trợ ưu đãi trực tiếp đến 100 triệu đồng và tặng gói bảo dưỡng khi đặt lịch qua showroom 3D.`,
      `This month ${brand} offers direct showroom privileges and complimentary maintenance when you book through our 3D experience.`
    );
  }
  if (q.includes('giờ') || q.includes('mở') || q.includes('hour') || q.includes('open')) {
    return pick(
      lang,
      `Showroom ${brand} mở cửa từ 8 giờ sáng đến 9 giờ tối tất cả các ngày trong tuần, còn showroom 3D hoạt động 24/7.`,
      `${brand} is open daily from 8:00 AM to 9:00 PM, while our interactive 3D showroom is open 24/7.`
    );
  }
  if (q.includes('trả góp') || q.includes('bank') || q.includes('financ')) {
    return pick(
      lang,
      `${brand} liên kết các ngân hàng lớn, hỗ trợ vay tối đa 80% giá trị xe với lãi suất ưu đãi chỉ từ 6.9% một năm.`,
      `${brand} partners with leading banks to finance up to 80% of the vehicle value with preferential rates starting from 6.9% per year.`
    );
  }
  if (q.includes('lịch') || q.includes('thử') || q.includes('book') || q.includes('test')) {
    return pick(
      lang,
      `Bạn chỉ cần nhấn nút Đặt lịch xem xe bên dưới, đội ngũ ${brand} sẽ giữ xe và liên hệ xác nhận trong 15 phút.`,
      `Simply tap Book a Visit below and our ${brand} concierge team will confirm your private viewing within 15 minutes.`
    );
  }
  return pick(
    lang,
    `Cảm ơn bạn đã hỏi về “${question}”. Bạn có thể xoay mô hình 3D hoặc nhấn vào từng điểm nóng để xem chi tiết tại ${brand}.`,
    `Thank you for asking about "${question}". You can orbit the 3D model or tap any hotspot pin to explore details at ${brand}.`
  );
};

export const getAskLabel = (lang: AppLanguage): string => pick(lang, 'Hỏi tiếp tân', 'Ask host');

export const getAskPlaceholder = (lang: AppLanguage): string =>
  pick(lang, 'Nhập câu hỏi cho tiếp tân…', 'Ask the receptionist…');

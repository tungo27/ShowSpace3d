import AsyncStorage from '@react-native-async-storage/async-storage';
import { BUSINESS_NAME, OWNER_NAME } from './mockData';
import { DEFAULT_RECONSTRUCT_URL } from './reconstruct3d';

/** Hồ sơ doanh nghiệp THẬT — lưu trên thiết bị, sửa được từ tab Hồ Sơ DN. */
export interface BusinessProfile {
  businessName: string;
  ownerName: string;
  taxCode: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  description: string;
  reconstructServerUrl: string;
}

const PROFILE_KEY = '@minhtu_showspace_business_profile';

export const DEFAULT_BUSINESS_PROFILE: BusinessProfile = {
  businessName: BUSINESS_NAME,
  ownerName: OWNER_NAME,
  taxCode: '0101234567',
  address: 'Số 18 Trần Duy Hưng, Cầu Giấy, Hà Nội',
  phone: '1900 6868',
  email: 'ngominhtu@gmail.com',
  website: 'showspace.minhtu.vn',
  description:
    'Showroom ô tô 3D cao cấp — quét LiDAR, dựng mô hình PBR 4K và chia sẻ trải nghiệm AR tỷ lệ 1:1 tới khách hàng.',
  reconstructServerUrl: DEFAULT_RECONSTRUCT_URL,
};

const asString = (value: unknown, fallback: string): string =>
  typeof value === 'string' && value.trim().length > 0 ? value : fallback;

const normalizeProfile = (value: unknown): BusinessProfile => {
  if (!value || typeof value !== 'object') return DEFAULT_BUSINESS_PROFILE;
  const source = value as Partial<BusinessProfile>;
  return {
    businessName: asString(source.businessName, DEFAULT_BUSINESS_PROFILE.businessName),
    ownerName: asString(source.ownerName, DEFAULT_BUSINESS_PROFILE.ownerName),
    taxCode: asString(source.taxCode, DEFAULT_BUSINESS_PROFILE.taxCode),
    address: asString(source.address, DEFAULT_BUSINESS_PROFILE.address),
    phone: asString(source.phone, DEFAULT_BUSINESS_PROFILE.phone),
    email: asString(source.email, DEFAULT_BUSINESS_PROFILE.email),
    website: asString(source.website, DEFAULT_BUSINESS_PROFILE.website),
    description: asString(source.description, DEFAULT_BUSINESS_PROFILE.description),
    reconstructServerUrl: asString(source.reconstructServerUrl, DEFAULT_BUSINESS_PROFILE.reconstructServerUrl),
  };
};

export const loadBusinessProfile = async (): Promise<BusinessProfile> => {
  try {
    const raw = await AsyncStorage.getItem(PROFILE_KEY);
    if (!raw) return DEFAULT_BUSINESS_PROFILE;
    return normalizeProfile(JSON.parse(raw) as unknown);
  } catch (error) {
    console.error('[loadBusinessProfile] Lỗi đọc hồ sơ doanh nghiệp:', error);
    return DEFAULT_BUSINESS_PROFILE;
  }
};

export const saveBusinessProfile = async (profile: BusinessProfile): Promise<boolean> => {
  try {
    await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(normalizeProfile(profile)));
    return true;
  } catch (error) {
    console.error('[saveBusinessProfile] Lỗi lưu hồ sơ doanh nghiệp:', error);
    return false;
  }
};

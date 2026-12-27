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
  taxCode: '0401986868',
  address: 'Số 128 Nguyễn Văn Linh, Quận Hải Châu, TP. Đà Nẵng',
  phone: '0236 388 6868',
  email: 'contact@hosapitech.vn',
  website: 'hosapitech.vn',
  description:
    'HosapiTech Đà Nẵng — Showroom ô tô 3D cao cấp tại Đà Nẵng, ứng dụng quét LiDAR, dựng mô hình PBR 4K và chia sẻ trải nghiệm AR tỷ lệ 1:1 tới khách hàng.',
  reconstructServerUrl: DEFAULT_RECONSTRUCT_URL,
};

const asString = (value: unknown, fallback: string): string =>
  typeof value === 'string' && value.trim().length > 0 ? value : fallback;

const isLegacyHanoiOrAppName = (value: string): boolean =>
  /showspace|hà nội|ha noi|trần duy hưng|cầu giấy|minhtu/i.test(value);

const normalizeProfile = (value: unknown): BusinessProfile => {
  if (!value || typeof value !== 'object') return DEFAULT_BUSINESS_PROFILE;
  const source = value as Partial<BusinessProfile>;
  const rawName = asString(source.businessName, DEFAULT_BUSINESS_PROFILE.businessName);
  const rawAddress = asString(source.address, DEFAULT_BUSINESS_PROFILE.address);
  const rawEmail = asString(source.email, DEFAULT_BUSINESS_PROFILE.email);
  const rawWebsite = asString(source.website, DEFAULT_BUSINESS_PROFILE.website);
  const rawTaxCode = asString(source.taxCode, DEFAULT_BUSINESS_PROFILE.taxCode);
  const rawPhone = asString(source.phone, DEFAULT_BUSINESS_PROFILE.phone);
  return {
    businessName: isLegacyHanoiOrAppName(rawName) ? DEFAULT_BUSINESS_PROFILE.businessName : rawName,
    ownerName: asString(source.ownerName, DEFAULT_BUSINESS_PROFILE.ownerName),
    taxCode: rawTaxCode === '0101234567' ? DEFAULT_BUSINESS_PROFILE.taxCode : rawTaxCode,
    address: isLegacyHanoiOrAppName(rawAddress) ? DEFAULT_BUSINESS_PROFILE.address : rawAddress,
    phone: rawPhone === '1900 6868' ? DEFAULT_BUSINESS_PROFILE.phone : rawPhone,
    email: isLegacyHanoiOrAppName(rawEmail) ? DEFAULT_BUSINESS_PROFILE.email : rawEmail,
    website: isLegacyHanoiOrAppName(rawWebsite) ? DEFAULT_BUSINESS_PROFILE.website : rawWebsite,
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

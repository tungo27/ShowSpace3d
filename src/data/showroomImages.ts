import type { ImageSourcePropType } from 'react-native';
import type { TemplateCategory } from '../types';

/**
 * Ảnh không gian showroom thực tế độ phân giải cao cho 4 template
 * (Luxury / Studio / Industrial / Cyber) — thay thế cảnh vẽ bằng View 2D.
 */
export const SHOWROOM_BACKDROP_IMAGES: Record<TemplateCategory, ImageSourcePropType> = {
  luxury: require('../../assets/images/showroom_luxury.jpg'),
  studio: require('../../assets/images/showroom_studio.jpg'),
  industrial: require('../../assets/images/showroom_industrial.jpg'),
  cyber: require('../../assets/images/showroom_cyber.jpg'),
};

export const getShowroomBackdropImage = (
  category?: TemplateCategory | string | null
): ImageSourcePropType => {
  if (category && category in SHOWROOM_BACKDROP_IMAGES) {
    return SHOWROOM_BACKDROP_IMAGES[category as TemplateCategory];
  }
  return SHOWROOM_BACKDROP_IMAGES.luxury;
};

/**
 * Ảnh chụp studio thực tế cho 5 mẫu xe — dùng làm poster tải nhanh cho
 * <model-viewer> và ảnh thu nhỏ sắc nét trong danh sách / sơ đồ sàn.
 */
export const CAR_STUDIO_IMAGES: Record<string, ImageSourcePropType> = {
  'mercedes-c300-amg': require('../../assets/images/car_mercedes_c300.jpg'),
  'bmw-x5-xdrive40i': require('../../assets/images/car_bmw_x5.jpg'),
  'vinfast-vf8-plus': require('../../assets/images/car_vinfast_vf8.jpg'),
  'bmw-m8-2020': require('../../assets/images/car_bmw_m8.jpg'),
  'porsche-cayenne-gts': require('../../assets/images/car_porsche_cayenne.jpg'),
  'mercedes-e300-amg': require('../../assets/images/car_mercedes_c300.jpg'),
  'porsche-911-carrera': require('../../assets/images/car_porsche_cayenne.jpg'),
  'vinfast-vf9-plus': require('../../assets/images/car_vinfast_vf8.jpg'),
};

export const getCarStudioImage = (carId?: string | null): ImageSourcePropType => {
  if (carId && carId in CAR_STUDIO_IMAGES) {
    return CAR_STUDIO_IMAGES[carId];
  }
  return CAR_STUDIO_IMAGES['bmw-m8-2020'];
};

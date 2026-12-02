/**
 * Database kích thước xe chuẩn (đơn vị: mét).
 * Dùng để tự động tính scale và vị trí trong Step 7.
 * Nguồn: thông số kỹ thuật chính thức từ nhà sản xuất.
 *
 * scale = (chiều dài thực / chiều dài mô hình mẫu) * 100
 * Mô hình mẫu toy_car.glb ≈ 4.0m, concept_car.glb ≈ 4.5m, milk_truck.glb ≈ 4.2m
 */

export interface VehicleDimensions {
  /** Tên xe hoặc model (dùng để match với productInfo.name) */
  name: string;
  /** Chiều dài tổng thể (mm) */
  lengthMm: number;
  /** Chiều rộng tổng thể (mm) */
  widthMm: number;
  /** Chiều cao tổng thể (mm) */
  heightMm: number;
  /** Chiều cao gầm xe (mm) */
  groundClearanceMm: number;
  /** Phân khúc xe */
  segment: string;
  /** Scale % so với mô hình mẫu (tính sẵn) */
  recommendedScale: number;
  /** Cao độ sàn gợi ý (cm) */
  recommendedFloorOffset: number;
}

/** Danh sách kích thước xe phổ biến tại Việt Nam */
export const VEHICLE_DIMENSIONS_DB: VehicleDimensions[] = [
  // === MERCEDES-BENZ ===
  {
    name: 'Mercedes-Benz C300',
    lengthMm: 4751,
    widthMm: 1820,
    heightMm: 1438,
    groundClearanceMm: 130,
    segment: 'Sedan',
    recommendedScale: 100,
    recommendedFloorOffset: 0,
  },
  {
    name: 'Mercedes-Benz E300',
    lengthMm: 4935,
    widthMm: 1852,
    heightMm: 1468,
    groundClearanceMm: 130,
    segment: 'Sedan',
    recommendedScale: 104,
    recommendedFloorOffset: 0,
  },
  {
    name: 'Mercedes-Benz S450',
    lengthMm: 5179,
    widthMm: 1954,
    heightMm: 1503,
    groundClearanceMm: 130,
    segment: 'Sedan',
    recommendedScale: 109,
    recommendedFloorOffset: 0,
  },
  {
    name: 'Mercedes-Benz GLC',
    lengthMm: 4716,
    widthMm: 1890,
    heightMm: 1639,
    groundClearanceMm: 180,
    segment: 'SUV/CUV',
    recommendedScale: 100,
    recommendedFloorOffset: 5,
  },
  {
    name: 'Mercedes-Benz GLE',
    lengthMm: 4924,
    widthMm: 2019,
    heightMm: 1796,
    groundClearanceMm: 200,
    segment: 'SUV/CUV',
    recommendedScale: 104,
    recommendedFloorOffset: 8,
  },
  // === BMW ===
  {
    name: 'BMW 3 Series',
    lengthMm: 4709,
    widthMm: 1827,
    heightMm: 1435,
    groundClearanceMm: 140,
    segment: 'Sedan',
    recommendedScale: 99,
    recommendedFloorOffset: 0,
  },
  {
    name: 'BMW 5 Series',
    lengthMm: 4963,
    widthMm: 1868,
    heightMm: 1479,
    groundClearanceMm: 140,
    segment: 'Sedan',
    recommendedScale: 105,
    recommendedFloorOffset: 0,
  },
  {
    name: 'BMW X3',
    lengthMm: 4708,
    widthMm: 1891,
    heightMm: 1676,
    groundClearanceMm: 204,
    segment: 'SUV/CUV',
    recommendedScale: 99,
    recommendedFloorOffset: 8,
  },
  {
    name: 'BMW X5',
    lengthMm: 4922,
    widthMm: 2004,
    heightMm: 1745,
    groundClearanceMm: 222,
    segment: 'SUV/CUV',
    recommendedScale: 104,
    recommendedFloorOffset: 10,
  },
  {
    name: 'BMW X7',
    lengthMm: 5151,
    widthMm: 2000,
    heightMm: 1805,
    groundClearanceMm: 233,
    segment: 'SUV/CUV',
    recommendedScale: 109,
    recommendedFloorOffset: 10,
  },
  // === AUDI ===
  {
    name: 'Audi A4',
    lengthMm: 4762,
    widthMm: 1847,
    heightMm: 1428,
    groundClearanceMm: 130,
    segment: 'Sedan',
    recommendedScale: 100,
    recommendedFloorOffset: 0,
  },
  {
    name: 'Audi A6',
    lengthMm: 4939,
    widthMm: 1886,
    heightMm: 1457,
    groundClearanceMm: 130,
    segment: 'Sedan',
    recommendedScale: 104,
    recommendedFloorOffset: 0,
  },
  {
    name: 'Audi Q5',
    lengthMm: 4663,
    widthMm: 1893,
    heightMm: 1659,
    groundClearanceMm: 200,
    segment: 'SUV/CUV',
    recommendedScale: 98,
    recommendedFloorOffset: 8,
  },
  {
    name: 'Audi Q7',
    lengthMm: 5063,
    widthMm: 1968,
    heightMm: 1741,
    groundClearanceMm: 210,
    segment: 'SUV/CUV',
    recommendedScale: 107,
    recommendedFloorOffset: 8,
  },
  // === TOYOTA ===
  {
    name: 'Toyota Camry',
    lengthMm: 4885,
    widthMm: 1840,
    heightMm: 1445,
    groundClearanceMm: 150,
    segment: 'Sedan',
    recommendedScale: 103,
    recommendedFloorOffset: 0,
  },
  {
    name: 'Toyota Fortuner',
    lengthMm: 4795,
    widthMm: 1855,
    heightMm: 1835,
    groundClearanceMm: 221,
    segment: 'SUV/CUV',
    recommendedScale: 101,
    recommendedFloorOffset: 10,
  },
  {
    name: 'Toyota Land Cruiser',
    lengthMm: 4950,
    widthMm: 1980,
    heightMm: 1925,
    groundClearanceMm: 235,
    segment: 'SUV/CUV',
    recommendedScale: 104,
    recommendedFloorOffset: 12,
  },
  {
    name: 'Toyota Vios',
    lengthMm: 4425,
    widthMm: 1730,
    heightMm: 1477,
    groundClearanceMm: 132,
    segment: 'Sedan',
    recommendedScale: 93,
    recommendedFloorOffset: 0,
  },
  {
    name: 'Toyota Corolla Cross',
    lengthMm: 4460,
    widthMm: 1825,
    heightMm: 1620,
    groundClearanceMm: 192,
    segment: 'SUV/CUV',
    recommendedScale: 94,
    recommendedFloorOffset: 5,
  },
  // === HONDA ===
  {
    name: 'Honda Civic',
    lengthMm: 4674,
    widthMm: 1802,
    heightMm: 1415,
    groundClearanceMm: 127,
    segment: 'Sedan',
    recommendedScale: 98,
    recommendedFloorOffset: 0,
  },
  {
    name: 'Honda CR-V',
    lengthMm: 4621,
    widthMm: 1866,
    heightMm: 1679,
    groundClearanceMm: 208,
    segment: 'SUV/CUV',
    recommendedScale: 97,
    recommendedFloorOffset: 8,
  },
  {
    name: 'Honda Accord',
    lengthMm: 4893,
    widthMm: 1862,
    heightMm: 1449,
    groundClearanceMm: 137,
    segment: 'Sedan',
    recommendedScale: 103,
    recommendedFloorOffset: 0,
  },
  // === VINFAST ===
  {
    name: 'VinFast VF8',
    lengthMm: 4750,
    widthMm: 1900,
    heightMm: 1660,
    groundClearanceMm: 175,
    segment: 'Electric',
    recommendedScale: 100,
    recommendedFloorOffset: 5,
  },
  {
    name: 'VinFast VF9',
    lengthMm: 5120,
    widthMm: 2000,
    heightMm: 1721,
    groundClearanceMm: 175,
    segment: 'Electric',
    recommendedScale: 108,
    recommendedFloorOffset: 5,
  },
  {
    name: 'VinFast VF6',
    lengthMm: 4238,
    widthMm: 1820,
    heightMm: 1594,
    groundClearanceMm: 175,
    segment: 'Electric',
    recommendedScale: 89,
    recommendedFloorOffset: 5,
  },
  {
    name: 'VinFast VF5',
    lengthMm: 4052,
    widthMm: 1720,
    heightMm: 1613,
    groundClearanceMm: 175,
    segment: 'Electric',
    recommendedScale: 85,
    recommendedFloorOffset: 5,
  },
  // === HYUNDAI ===
  {
    name: 'Hyundai Tucson',
    lengthMm: 4630,
    widthMm: 1865,
    heightMm: 1665,
    groundClearanceMm: 182,
    segment: 'SUV/CUV',
    recommendedScale: 97,
    recommendedFloorOffset: 8,
  },
  {
    name: 'Hyundai Santa Fe',
    lengthMm: 4785,
    widthMm: 1900,
    heightMm: 1685,
    groundClearanceMm: 185,
    segment: 'SUV/CUV',
    recommendedScale: 101,
    recommendedFloorOffset: 8,
  },
  {
    name: 'Hyundai Accent',
    lengthMm: 4440,
    widthMm: 1729,
    heightMm: 1460,
    groundClearanceMm: 130,
    segment: 'Sedan',
    recommendedScale: 93,
    recommendedFloorOffset: 0,
  },
  // === KIA ===
  {
    name: 'Kia Sportage',
    lengthMm: 4515,
    widthMm: 1865,
    heightMm: 1645,
    groundClearanceMm: 181,
    segment: 'SUV/CUV',
    recommendedScale: 95,
    recommendedFloorOffset: 8,
  },
  {
    name: 'Kia Sorento',
    lengthMm: 4810,
    widthMm: 1900,
    heightMm: 1700,
    groundClearanceMm: 185,
    segment: 'SUV/CUV',
    recommendedScale: 101,
    recommendedFloorOffset: 8,
  },
  {
    name: 'Kia K5',
    lengthMm: 4905,
    widthMm: 1860,
    heightMm: 1445,
    groundClearanceMm: 141,
    segment: 'Sedan',
    recommendedScale: 103,
    recommendedFloorOffset: 0,
  },
  // === FORD ===
  {
    name: 'Ford Ranger',
    lengthMm: 5362,
    widthMm: 1918,
    heightMm: 1815,
    groundClearanceMm: 237,
    segment: 'Pickup',
    recommendedScale: 113,
    recommendedFloorOffset: 12,
  },
  {
    name: 'Ford Everest',
    lengthMm: 4892,
    widthMm: 1923,
    heightMm: 1837,
    groundClearanceMm: 225,
    segment: 'SUV/CUV',
    recommendedScale: 103,
    recommendedFloorOffset: 10,
  },
  // === MAZDA ===
  {
    name: 'Mazda CX-5',
    lengthMm: 4550,
    widthMm: 1842,
    heightMm: 1676,
    groundClearanceMm: 192,
    segment: 'SUV/CUV',
    recommendedScale: 96,
    recommendedFloorOffset: 8,
  },
  {
    name: 'Mazda CX-8',
    lengthMm: 4900,
    widthMm: 1840,
    heightMm: 1730,
    groundClearanceMm: 222,
    segment: 'SUV/CUV',
    recommendedScale: 103,
    recommendedFloorOffset: 10,
  },
  {
    name: 'Mazda 3',
    lengthMm: 4662,
    widthMm: 1797,
    heightMm: 1440,
    groundClearanceMm: 140,
    segment: 'Sedan',
    recommendedScale: 98,
    recommendedFloorOffset: 0,
  },
  // === MITSUBISHI ===
  {
    name: 'Mitsubishi Xpander',
    lengthMm: 4475,
    widthMm: 1750,
    heightMm: 1730,
    groundClearanceMm: 205,
    segment: 'MPV',
    recommendedScale: 94,
    recommendedFloorOffset: 8,
  },
  {
    name: 'Mitsubishi Outlander',
    lengthMm: 4710,
    widthMm: 1862,
    heightMm: 1745,
    groundClearanceMm: 200,
    segment: 'SUV/CUV',
    recommendedScale: 99,
    recommendedFloorOffset: 8,
  },
  // === LEXUS ===
  {
    name: 'Lexus RX',
    lengthMm: 4890,
    widthMm: 1920,
    heightMm: 1695,
    groundClearanceMm: 200,
    segment: 'SUV/CUV',
    recommendedScale: 103,
    recommendedFloorOffset: 8,
  },
  {
    name: 'Lexus ES',
    lengthMm: 4975,
    widthMm: 1865,
    heightMm: 1445,
    groundClearanceMm: 140,
    segment: 'Sedan',
    recommendedScale: 105,
    recommendedFloorOffset: 0,
  },
  {
    name: 'Lexus LX',
    lengthMm: 5095,
    widthMm: 1990,
    heightMm: 1890,
    groundClearanceMm: 235,
    segment: 'SUV/CUV',
    recommendedScale: 107,
    recommendedFloorOffset: 12,
  },
  // === PORSCHE ===
  {
    name: 'Porsche Cayenne',
    lengthMm: 4918,
    widthMm: 1983,
    heightMm: 1696,
    groundClearanceMm: 193,
    segment: 'SUV/CUV',
    recommendedScale: 104,
    recommendedFloorOffset: 8,
  },
  {
    name: 'Porsche Macan',
    lengthMm: 4784,
    widthMm: 1923,
    heightMm: 1624,
    groundClearanceMm: 194,
    segment: 'SUV/CUV',
    recommendedScale: 101,
    recommendedFloorOffset: 5,
  },
  {
    name: 'Porsche 911',
    lengthMm: 4519,
    widthMm: 1852,
    heightMm: 1300,
    groundClearanceMm: 110,
    segment: 'Coupe',
    recommendedScale: 95,
    recommendedFloorOffset: 0,
  },
  // === RANGE ROVER / LAND ROVER ===
  {
    name: 'Range Rover',
    lengthMm: 5052,
    widthMm: 2073,
    heightMm: 1870,
    groundClearanceMm: 295,
    segment: 'SUV/CUV',
    recommendedScale: 106,
    recommendedFloorOffset: 15,
  },
  {
    name: 'Range Rover Sport',
    lengthMm: 4879,
    widthMm: 2073,
    heightMm: 1803,
    groundClearanceMm: 251,
    segment: 'SUV/CUV',
    recommendedScale: 103,
    recommendedFloorOffset: 12,
  },
  {
    name: 'Land Rover Defender',
    lengthMm: 4758,
    widthMm: 2008,
    heightMm: 1967,
    groundClearanceMm: 291,
    segment: 'SUV/CUV',
    recommendedScale: 100,
    recommendedFloorOffset: 15,
  },
];

/**
 * Tìm kích thước xe theo tên sản phẩm.
 * Dùng fuzzy match: tìm record có tên xuất hiện trong productName hoặc ngược lại.
 */
export const lookupVehicleDimensions = (productName: string): VehicleDimensions | null => {
  if (!productName || productName.trim().length < 3) return null;
  const query = productName.toLowerCase().trim();

  // Exact / partial match
  const found = VEHICLE_DIMENSIONS_DB.find((item) => {
    const dbName = item.name.toLowerCase();
    return query.includes(dbName) || dbName.includes(query.split(' ').slice(0, 3).join(' '));
  });

  return found ?? null;
};

/**
 * Trả về label hiển thị kích thước dạng "D × R × C mm"
 */
export const formatDimensions = (dim: VehicleDimensions): string =>
  `${dim.lengthMm} × ${dim.widthMm} × ${dim.heightMm} mm`;

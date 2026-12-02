export const formatPrice = (value: number): string => {
  const safe = Number.isFinite(value) ? Math.round(value) : 0;
  const grouped = safe.toLocaleString('de-DE');
  return `${grouped} đ`;
};

export const formatCompactNumber = (value: number): string => {
  if (value >= 1000000) return `${(value / 1000000).toFixed(1).replace('.0', '')}M`;
  if (value >= 1000) return `${(value / 1000).toFixed(1).replace('.0', '')}K`;
  return String(value);
};

export const formatNumberInput = (raw: string): string => {
  const digits = raw.replace(/[^0-9]/g, '');
  if (!digits) return '';
  return Number(digits).toLocaleString('de-DE');
};

export const parseNumberInput = (raw: string): number => {
  const digits = raw.replace(/[^0-9]/g, '');
  return digits ? Number(digits) : 0;
};

export const formatMeterValue = (value: number, decimals = 2): string => {
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(decimals)}m`;
};

export const formatSigned = (value: number): string => (value > 0 ? `+${value}` : `${value}`);

export const slugify = (text: string): string => {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
};

export const formatStoryCounter = (text: string): string => {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return `${words}/500 từ`;
};

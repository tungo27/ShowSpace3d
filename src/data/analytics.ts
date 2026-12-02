import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AnalyticsPoint, AnalyticsSummary } from '../types';

/**
 * Analytics THẬT — mọi lượt xem showroom, lượt mở QR và lượt chia sẻ đều được
 * ghi lại tại thiết bị thay vì dùng con số cứng trong mockData.
 */
const ANALYTICS_KEY = '@minhtu_showspace_analytics_v2';

export type AnalyticsEventType = 'view' | 'qr' | 'share';

export interface AnalyticsEvent {
  id: string;
  type: AnalyticsEventType;
  showroomId: string;
  at: string;
}

const isEventType = (value: unknown): value is AnalyticsEventType =>
  value === 'view' || value === 'qr' || value === 'share';

const normalizeEvent = (value: unknown): AnalyticsEvent | null => {
  if (!value || typeof value !== 'object') return null;
  const item = value as Partial<AnalyticsEvent>;
  if (!isEventType(item.type)) return null;
  const at = typeof item.at === 'string' && !Number.isNaN(Date.parse(item.at))
    ? item.at
    : new Date(0).toISOString();
  return {
    id: typeof item.id === 'string' ? item.id : `evt-${at}`,
    type: item.type,
    showroomId: typeof item.showroomId === 'string' ? item.showroomId : '',
    at,
  };
};

export const loadAnalyticsEvents = async (): Promise<AnalyticsEvent[]> => {
  try {
    const raw = await AsyncStorage.getItem(ANALYTICS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(normalizeEvent).filter((item): item is AnalyticsEvent => item !== null);
  } catch (error) {
    console.error('[loadAnalyticsEvents] Lỗi đọc analytics:', error);
    return [];
  }
};

export const recordAnalyticsEvent = async (
  type: AnalyticsEventType,
  showroomId: string
): Promise<void> => {
  try {
    const events = await loadAnalyticsEvents();
    const next: AnalyticsEvent = {
      id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      type,
      showroomId: showroomId || '',
      at: new Date().toISOString(),
    };
    await AsyncStorage.setItem(ANALYTICS_KEY, JSON.stringify([...events, next].slice(-2000)));
  } catch (error) {
    console.error('[recordAnalyticsEvent] Lỗi ghi analytics:', error);
  }
};

export interface ShowroomCounts {
  views: number;
  qrScans: number;
  shares: number;
}

export const getCountsFor = async (showroomId: string): Promise<ShowroomCounts> => {
  const events = await loadAnalyticsEvents();
  const scoped = events.filter((event) => event.showroomId === showroomId);
  return {
    views: scoped.filter((event) => event.type === 'view').length,
    qrScans: scoped.filter((event) => event.type === 'qr').length,
    shares: scoped.filter((event) => event.type === 'share').length,
  };
};

const formatDelta = (current: number, previous: number): string => {
  if (previous <= 0) return current > 0 ? '+100%' : '0%';
  const value = Math.round(((current - previous) / previous) * 100);
  return `${value >= 0 ? '+' : ''}${value}%`;
};

export const getAnalyticsSummary = async (): Promise<AnalyticsSummary> => {
  const events = await loadAnalyticsEvents();
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;
  const inRange = (event: AnalyticsEvent, from: number, to: number) => {
    const time = Date.parse(event.at);
    return time >= from && time < to;
  };
  const count = (type: AnalyticsEventType, from: number, to: number) =>
    events.filter((event) => event.type === type && inRange(event, from, to)).length;

  const views = count('view', now - 7 * day, now);
  const qrScans = count('qr', now - 7 * day, now);
  const shares = count('share', now - 7 * day, now);
  const prevViews = count('view', now - 14 * day, now - 7 * day);
  const prevQr = count('qr', now - 14 * day, now - 7 * day);
  const engagement = views > 0 ? Math.min(100, Math.round(((qrScans + shares) / views) * 100)) : 0;

  return {
    views,
    qrScans,
    shares,
    engagement,
    viewsDelta: formatDelta(views, prevViews),
    qrDelta: formatDelta(qrScans, prevQr),
    engagementDelta: engagement > 0 ? `+${engagement}%` : '0%',
  };
};

const DAY_LABELS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

export const getAnalyticsTrend = async (): Promise<AnalyticsPoint[]> => {
  const events = await loadAnalyticsEvents();
  const today = new Date();
  const dayMs = 24 * 60 * 60 * 1000;
  const points: AnalyticsPoint[] = [];

  for (let offset = 6; offset >= 0; offset -= 1) {
    const date = new Date(today.getTime() - offset * dayMs);
    const start = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
    const end = start + dayMs;
    const inDay = events.filter((event) => {
      const time = Date.parse(event.at);
      return time >= start && time < end;
    });
    points.push({
      label: DAY_LABELS[date.getDay()],
      views: inDay.filter((event) => event.type === 'view').length,
      scans: inDay.filter((event) => event.type === 'qr').length,
    });
  }
  return points;
};

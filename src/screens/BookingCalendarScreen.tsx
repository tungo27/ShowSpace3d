import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AppText from '../components/ui/AppText';
import AppButton from '../components/ui/AppButton';
import TextField from '../components/inputs/TextField';
import { StatusChip } from '../components/ui/Chip';
import TabHeading from '../components/navigation/TabHeading';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme';
import type { Booking, BookingStatus, RootStackParamList } from '../types';
import { showAlert, showConfirm } from '../utils/alertHelper';
import {
  WEEKDAY_LABELS,
  addDays,
  addMonths,
  formatDateKey,
  fromDateKey,
  isValidDateKey,
  startOfMonth,
  startOfWeek,
  toDateKey,
} from '../utils/dateKeys';
import { BOOKING_STATUS_META, useBooking } from '../store/bookingStore';

type ViewMode = 'list' | 'week' | 'month';

const MODES: { id: ViewMode; label: string; icon: React.ComponentProps<typeof Ionicons>['name'] }[] = [
  { id: 'list', label: 'Danh sách', icon: 'list-outline' },
  { id: 'week', label: 'Lịch tuần', icon: 'calendar-outline' },
  { id: 'month', label: 'Lịch tháng', icon: 'grid-outline' },
];

const TIME_SLOTS = ['08:00', '09:00', '10:00', '11:00', '13:30', '14:00', '15:00', '16:30', '17:00'];

const STATUS_ORDER: BookingStatus[] = ['pending', 'confirmed', 'rescheduled', 'rejected'];

const formatWeekRange = (anchor: Date): string => {
  const end = addDays(anchor, 6);
  return `${formatDateKey(toDateKey(anchor))} – ${formatDateKey(toDateKey(end))}`;
};

const formatMonthTitle = (anchor: Date): string =>
  `Tháng ${anchor.getMonth() + 1} / ${anchor.getFullYear()}`;

const BookingCard = ({
  item,
  onConfirm,
  onReject,
  onReschedule,
}: {
  item: Booking;
  onConfirm: (item: Booking) => void;
  onReject: (item: Booking) => void;
  onReschedule: (item: Booking) => void;
}) => {
  const meta = BOOKING_STATUS_META[item.status];
  return (
    <View style={styles.bookingCard}>
      <View style={styles.bookingTop}>
        <View style={styles.bookingAvatar}>
          <Ionicons name="person-circle-outline" size={22} color={COLORS.primary} />
        </View>
        <View style={styles.bookingMain}>
          <AppText variant="caption" style={styles.bookingName} numberOfLines={1}>
            {item.customerName}
          </AppText>
          <AppText variant="micro" style={styles.bookingCar} numberOfLines={1}>
            {item.carName}
          </AppText>
        </View>
        <StatusChip label={meta.label} tone={meta.tone} />
      </View>

      <View style={styles.detailGrid}>
        <View style={styles.detailItem}>
          <Ionicons name="calendar-outline" size={13} color={COLORS.textSecondary} />
          <AppText variant="micro" style={styles.detailText}>{formatDateKey(item.date)}</AppText>
        </View>
        <View style={styles.detailItem}>
          <Ionicons name="time-outline" size={13} color={COLORS.textSecondary} />
          <AppText variant="micro" style={styles.detailText}>{item.time}</AppText>
        </View>
        <View style={styles.detailItem}>
          <Ionicons name="call-outline" size={13} color={COLORS.textSecondary} />
          <AppText variant="micro" style={styles.detailText}>{item.phone || 'Chưa cung cấp'}</AppText>
        </View>
      </View>

      {item.note ? (
        <View style={styles.noteRow}>
          <AppText variant="micro" style={styles.noteText} numberOfLines={2}>
            Ghi chú: {item.note}
          </AppText>
        </View>
      ) : null}

      <View style={styles.bookingActions}>
        {item.status !== 'confirmed' ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => onConfirm(item)}
            style={({ pressed }) => [styles.actionBtn, styles.actionConfirm, pressed && styles.pressed]}
          >
            <Ionicons name="checkmark-outline" size={13} color={COLORS.onPrimary} />
            <AppText variant="micro" style={styles.actionBtnTextLight}>Xác nhận</AppText>
          </Pressable>
        ) : null}
        {item.status !== 'rejected' ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => onReject(item)}
            style={({ pressed }) => [styles.actionBtn, styles.actionReject, pressed && styles.pressed]}
          >
            <Ionicons name="close-outline" size={13} color={COLORS.error} />
            <AppText variant="micro" style={styles.actionBtnTextDark}>Từ chối</AppText>
          </Pressable>
        ) : null}
        <Pressable
          accessibilityRole="button"
          onPress={() => onReschedule(item)}
          style={({ pressed }) => [styles.actionBtn, styles.actionReschedule, pressed && styles.pressed]}
        >
          <Ionicons name="time-outline" size={13} color={COLORS.tealDeep} />
          <AppText variant="micro" style={styles.actionBtnTextDark}>Đổi giờ</AppText>
        </Pressable>
      </View>
    </View>
  );
};

const BookingCalendarScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { bookings, counts, dispatch } = useBooking();

  const today = useMemo(() => new Date(), []);
  const [mode, setMode] = useState<ViewMode>('list');
  const [selectedDate, setSelectedDate] = useState(toDateKey(today));
  const [weekAnchor, setWeekAnchor] = useState(startOfWeek(today));
  const [monthAnchor, setMonthAnchor] = useState(startOfMonth(today));
  const [rescheduling, setRescheduling] = useState<Booking | null>(null);
  const [newDate, setNewDate] = useState(toDateKey(today));
  const [newTime, setNewTime] = useState('10:00');

  const byDate = useMemo(() => {
    const map = new Map<string, Booking[]>();
    bookings.forEach((item) => {
      const list = map.get(item.date) ?? [];
      list.push(item);
      map.set(item.date, list);
    });
    map.forEach((list) => list.sort((a, b) => a.time.localeCompare(b.time)));
    return map;
  }, [bookings]);

  const sortedList = useMemo(
    () => [...bookings].sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)),
    [bookings]
  );

  const dayBookings = byDate.get(selectedDate) ?? [];
  const isWide = width > 560;

  const confirmBooking = (item: Booking) => {
    showConfirm(
      'Xác nhận lịch xem xe?',
      `Lịch của ${item.customerName} lúc ${item.time} ngày ${formatDateKey(item.date)} sẽ chuyển sang trạng thái “Đã xác nhận”.`,
      () => {
        dispatch({ type: 'UPDATE_STATUS', id: item.id, status: 'confirmed' });
        showAlert('Đã xác nhận', `Đã xác nhận lịch hẹn với ${item.customerName}.`);
      },
      'Xác nhận'
    );
  };

  const rejectBooking = (item: Booking) => {
    showConfirm(
      'Từ chối lịch này?',
      `Lịch của ${item.customerName} sẽ bị từ chối. Bạn có thể liên hệ lại qua số ${item.phone || 'đã lưu'}.`,
      () => {
        dispatch({ type: 'UPDATE_STATUS', id: item.id, status: 'rejected' });
        showAlert('Đã từ chối', `Lịch hẹn của ${item.customerName} đã được đánh dấu từ chối.`);
      },
      'Từ chối',
      true
    );
  };

  const openReschedule = (item: Booking) => {
    setRescheduling(item);
    setNewDate(item.date);
    setNewTime(item.time);
  };

  const submitReschedule = () => {
    if (!rescheduling) return;
    if (!isValidDateKey(newDate)) {
      showAlert('Ngày không hợp lệ', 'Hãy nhập đúng định dạng YYYY-MM-DD, ví dụ 2026-12-05.');
      return;
    }
    dispatch({ type: 'RESCHEDULE', id: rescheduling.id, date: newDate, time: newTime });
    setRescheduling(null);
    setSelectedDate(newDate);
    showAlert('Đã đổi giờ', `Lịch của ${rescheduling.customerName} chuyển sang ${newTime} ngày ${formatDateKey(newDate)}.`);
  };

  const renderDayDetail = (title: string) => (
    <View style={styles.dayDetailCard}>
      <View style={styles.dayDetailHeader}>
        <AppText variant="cardTitle" style={styles.dayDetailTitle}>{title}</AppText>
        <StatusChip label={`${dayBookings.length} LỊCH`} tone="teal" icon="calendar-outline" />
      </View>
      {dayBookings.length === 0 ? (
        <View style={styles.emptyDay}>
          <Ionicons name="calendar-clear-outline" size={22} color={COLORS.textSecondary} />
          <AppText variant="caption" align="center" style={styles.emptyDayText}>
            Không có lịch đặt nào trong ngày này.
          </AppText>
        </View>
      ) : (
        dayBookings.map((item) => (
          <BookingCard
            key={item.id}
            item={item}
            onConfirm={confirmBooking}
            onReject={rejectBooking}
            onReschedule={openReschedule}
          />
        ))
      )}
    </View>
  );

  const renderWeekView = () => {
    const days = Array.from({ length: 7 }, (_, index) => addDays(weekAnchor, index));
    return (
      <>
        <View style={styles.calendarNav}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tuần trước"
            onPress={() => setWeekAnchor((date) => addDays(date, -7))}
            style={({ pressed }) => [styles.navBtn, pressed && styles.pressed]}
          >
            <Ionicons name="chevron-back" size={17} color={COLORS.primary} />
          </Pressable>
          <View style={styles.navTitle}>
            <AppText variant="caption" style={styles.navTitleText}>LỊCH TUẦN</AppText>
            <AppText variant="micro" style={styles.navSubText}>{formatWeekRange(weekAnchor)}</AppText>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tuần sau"
            onPress={() => setWeekAnchor((date) => addDays(date, 7))}
            style={({ pressed }) => [styles.navBtn, pressed && styles.pressed]}
          >
            <Ionicons name="chevron-forward" size={17} color={COLORS.primary} />
          </Pressable>
        </View>

        <View style={styles.weekGrid}>
          {days.map((day, index) => {
            const key = toDateKey(day);
            const dayList = byDate.get(key) ?? [];
            const active = key === selectedDate;
            const dominant = [...dayList].sort(
              (a, b) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status)
            )[0];
            return (
              <Pressable
                key={key}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => setSelectedDate(key)}
                style={({ pressed }) => [
                  styles.weekDay,
                  active && styles.weekDayActive,
                  pressed && styles.pressed,
                ]}
              >
                <AppText variant="micro" style={[styles.weekLabel, active && styles.weekLabelActive]}>
                  {WEEKDAY_LABELS[index]}
                </AppText>
                <AppText variant="caption" style={[styles.weekNumber, active && styles.weekNumberActive]}>
                  {day.getDate()}
                </AppText>
                <View style={styles.weekDots}>
                  {dayList.slice(0, 4).map((item) => (
                    <View
                      key={item.id}
                      style={[styles.statusDot, { backgroundColor: BOOKING_STATUS_META[item.status].color }]}
                    />
                  ))}
                </View>
                <AppText variant="micro" style={[styles.weekCount, active && styles.weekCountActive]}>
                  {dayList.length > 0 ? `${dayList.length} lịch` : '—'}
                </AppText>
                {dominant ? <View style={[styles.weekAccent, { backgroundColor: BOOKING_STATUS_META[dominant.status].color }]} /> : null}
              </Pressable>
            );
          })}
        </View>

        <View style={styles.legendRow}>
          {STATUS_ORDER.map((status) => (
            <View key={status} style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: BOOKING_STATUS_META[status].color }]} />
              <AppText variant="micro" style={styles.legendText}>
                {BOOKING_STATUS_META[status].short}
              </AppText>
            </View>
          ))}
        </View>

        {renderDayDetail(`${WEEKDAY_LABELS[(fromDateKey(selectedDate).getDay() + 6) % 7]}, ${formatDateKey(selectedDate)}`)}
      </>
    );
  };

  const renderMonthView = () => {
    const first = monthAnchor;
    const mondayOffset = (first.getDay() + 6) % 7;
    const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    const cells: (Date | null)[] = [
      ...Array.from({ length: mondayOffset }, () => null),
      ...Array.from({ length: daysInMonth }, (_, index) => new Date(first.getFullYear(), first.getMonth(), index + 1)),
    ];
    while (cells.length % 7 !== 0) cells.push(null);

    return (
      <>
        <View style={styles.calendarNav}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tháng trước"
            onPress={() => setMonthAnchor((date) => addMonths(date, -1))}
            style={({ pressed }) => [styles.navBtn, pressed && styles.pressed]}
          >
            <Ionicons name="chevron-back" size={17} color={COLORS.primary} />
          </Pressable>
          <View style={styles.navTitle}>
            <AppText variant="caption" style={styles.navTitleText}>LỊCH THÁNG</AppText>
            <AppText variant="micro" style={styles.navSubText}>{formatMonthTitle(monthAnchor)}</AppText>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tháng sau"
            onPress={() => setMonthAnchor((date) => addMonths(date, 1))}
            style={({ pressed }) => [styles.navBtn, pressed && styles.pressed]}
          >
            <Ionicons name="chevron-forward" size={17} color={COLORS.primary} />
          </Pressable>
        </View>

        <View style={styles.monthWeekdays}>
          {WEEKDAY_LABELS.map((label) => (
            <AppText key={label} variant="micro" style={styles.monthWeekday} align="center">{label}</AppText>
          ))}
        </View>

        <View style={styles.monthGrid}>
          {cells.map((day, index) => {
            if (!day) return <View key={`blank-${index}`} style={styles.monthCellBlank} />;
            const key = toDateKey(day);
            const dayList = byDate.get(key) ?? [];
            const active = key === selectedDate;
            const isToday = key === toDateKey(today);
            const topStatus = dayList[0] ? BOOKING_STATUS_META[dayList[0].status].color : null;
            return (
              <Pressable
                key={key}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => setSelectedDate(key)}
                style={({ pressed }) => [
                  styles.monthCell,
                  active && styles.monthCellActive,
                  pressed && styles.pressed,
                ]}
              >
                <AppText
                  variant="caption"
                  style={[
                    styles.monthDay,
                    active && styles.monthDayActive,
                    isToday && !active && styles.monthDayToday,
                  ]}
                >
                  {day.getDate()}
                </AppText>
                <View style={styles.monthDots}>
                  {dayList.slice(0, 3).map((item) => (
                    <View
                      key={item.id}
                      style={[styles.monthDot, { backgroundColor: BOOKING_STATUS_META[item.status].color }]}
                    />
                  ))}
                </View>
                {dayList.length > 3 ? (
                  <AppText variant="micro" style={[styles.monthMore, active && styles.monthMoreActive]}>
                    +{dayList.length - 3}
                  </AppText>
                ) : null}
                {topStatus ? <View style={[styles.monthBar, { backgroundColor: topStatus }]} /> : null}
              </Pressable>
            );
          })}
        </View>

        <AppText variant="caption" style={styles.monthHint}>
          Nhấn vào một ngày để xem chi tiết các lịch đặt trong ngày đó.
        </AppText>
        {renderDayDetail(formatDateKey(selectedDate))}
      </>
    );
  };

  return (
    <View style={styles.root}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
      >
        <TabHeading
          eyebrow="VẬN HÀNH SHOWROOM"
          title="Lịch Đặt Xem Xe"
          subtitle="Quản lý lịch hẹn của khách theo danh sách, tuần hoặc tháng. Mọi xác nhận, từ chối và đổi giờ đều được lưu trên thiết bị."
        />

        <View style={styles.summaryRow}>
          <View style={styles.summaryCard}>
            <AppText variant="metric" style={[styles.summaryValue, { color: COLORS.accent }]}>
              {counts.pending}
            </AppText>
            <AppText variant="micro" style={styles.summaryLabel}>CHỜ XÁC NHẬN</AppText>
          </View>
          <View style={styles.summaryCard}>
            <AppText variant="metric" style={[styles.summaryValue, { color: COLORS.success }]}>
              {counts.confirmed}
            </AppText>
            <AppText variant="micro" style={styles.summaryLabel}>ĐÃ XÁC NHẬN</AppText>
          </View>
          <View style={styles.summaryCard}>
            <AppText variant="metric" style={[styles.summaryValue, { color: COLORS.primary }]}>
              {counts.all}
            </AppText>
            <AppText variant="micro" style={styles.summaryLabel}>TỔNG LỊCH</AppText>
          </View>
        </View>

        <View style={styles.modeRow}>
          {MODES.map((item) => {
            const active = mode === item.id;
            return (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => setMode(item.id)}
                style={({ pressed }) => [styles.modeBtn, active && styles.modeBtnActive, pressed && styles.pressed]}
              >
                <Ionicons name={item.icon} size={14} color={active ? COLORS.onPrimary : COLORS.textSecondary} />
                <AppText variant="caption" style={[styles.modeLabel, active && styles.modeLabelActive]}>
                  {item.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>

        {mode === 'list' ? (
          <View style={styles.listSection}>
            <View style={styles.listHeader}>
              <AppText variant="section" style={styles.listTitle}>Tất cả lịch đặt</AppText>
              <AppText variant="caption" style={styles.listCount}>{sortedList.length} lịch</AppText>
            </View>
            {sortedList.length === 0 ? (
              <View style={styles.emptyDay}>
                <Ionicons name="calendar-clear-outline" size={24} color={COLORS.textSecondary} />
                <AppText variant="caption" align="center" style={styles.emptyDayText}>
                  Chưa có lịch đặt nào. Lịch mới sẽ xuất hiện ở đây khi khách gửi yêu cầu.
                </AppText>
              </View>
            ) : (
              sortedList.map((item) => (
                <BookingCard
                  key={item.id}
                  item={item}
                  onConfirm={confirmBooking}
                  onReject={rejectBooking}
                  onReschedule={openReschedule}
                />
              ))
            )}
          </View>
        ) : null}

        {mode === 'week' ? renderWeekView() : null}
        {mode === 'month' ? renderMonthView() : null}

        <Pressable
          accessibilityRole="button"
          onPress={() => navigation.navigate('MainTabs', { screen: 'Showroom' })}
          style={({ pressed }) => [styles.backHome, pressed && styles.pressed]}
        >
          <Ionicons name="arrow-back-outline" size={15} color={COLORS.primary} />
          <AppText variant="caption" style={styles.backHomeText}>Về trang chủ doanh nghiệp</AppText>
        </Pressable>
      </ScrollView>

      <Modal visible={!!rescheduling} transparent animationType="slide" onRequestClose={() => setRescheduling(null)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { paddingBottom: insets.bottom + 16 }]}>
            <View style={styles.modalHeader}>
              <View>
                <AppText variant="section" style={styles.modalTitle}>Đổi giờ lịch hẹn</AppText>
                <AppText variant="caption" style={styles.modalSub}>
                  {rescheduling?.customerName} • {rescheduling?.carName}
                </AppText>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Đóng"
                onPress={() => setRescheduling(null)}
                style={({ pressed }) => [styles.modalClose, pressed && styles.pressed]}
              >
                <Ionicons name="close" size={18} color={COLORS.textSecondary} />
              </Pressable>
            </View>

            <TextField
              label="Ngày mới"
              value={newDate}
              onChangeText={setNewDate}
              placeholder="YYYY-MM-DD"
              helper={`Hôm nay: ${toDateKey(new Date())} • định dạng năm-tháng-ngày`}
              icon="calendar-outline"
            />
            <AppText variant="micro" style={styles.fieldLabel}>Giờ mới</AppText>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.timeRow}>
              {TIME_SLOTS.map((slot) => (
                <Pressable
                  key={slot}
                  accessibilityRole="button"
                  accessibilityState={{ selected: newTime === slot }}
                  onPress={() => setNewTime(slot)}
                  style={({ pressed }) => [styles.timeChip, newTime === slot && styles.timeChipActive, pressed && styles.pressed]}
                >
                  <AppText variant="micro" style={[styles.timeChipText, newTime === slot && styles.timeChipTextActive]}>
                    {slot}
                  </AppText>
                </Pressable>
              ))}
            </ScrollView>
            <View style={styles.modalActions}>
              <AppButton label="Hủy" variant="ghost" onPress={() => setRescheduling(null)} style={styles.modalCancel} />
              <AppButton label="Lưu đổi giờ" icon="checkmark-outline" onPress={submitReschedule} style={styles.modalSave} />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  content: { paddingBottom: 24 },
  summaryRow: { flexDirection: 'row', gap: 8, paddingHorizontal: SPACING.screenPadding },
  summaryCard: {
    flex: 1, alignItems: 'center', paddingVertical: 11, borderRadius: RADIUS.button,
    backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.borderAlt,
    ...SHADOWS.cardStyle,
  },
  summaryValue: { fontSize: 18, lineHeight: 22, fontVariant: ['tabular-nums'] },
  summaryLabel: { marginTop: 3, fontSize: 7.5, letterSpacing: 0.35, color: COLORS.textSecondary },
  modeRow: {
    flexDirection: 'row', gap: 6, marginHorizontal: SPACING.screenPadding, marginTop: 14,
    padding: 4, borderRadius: RADIUS.button, backgroundColor: COLORS.surfaceSubtle,
  },
  modeBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: 8, borderRadius: RADIUS.buttonSmall, gap: 5,
  },
  modeBtnActive: { backgroundColor: COLORS.primary, ...SHADOWS.cardStyle },
  modeLabel: { fontSize: 11, color: COLORS.textSecondary },
  modeLabelActive: { color: COLORS.onPrimary, fontFamily: 'OpenSans_600SemiBold' },
  pressed: { opacity: 0.78 },
  listSection: { marginTop: 16 },
  listHeader: {
    flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between',
    paddingHorizontal: SPACING.screenPadding, marginBottom: 8,
  },
  listTitle: { fontSize: 17, lineHeight: 22 },
  listCount: { color: COLORS.textSecondary },
  bookingCard: {
    marginHorizontal: SPACING.screenPadding, marginBottom: 10, padding: 12,
    borderRadius: RADIUS.card, backgroundColor: COLORS.surface,
    borderWidth: 1, borderColor: COLORS.borderAlt, ...SHADOWS.cardStyle,
  },
  bookingTop: { flexDirection: 'row', alignItems: 'center' },
  bookingAvatar: {
    width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
    backgroundColor: COLORS.surfaceSubtle, marginRight: 9,
  },
  bookingMain: { flex: 1, paddingRight: 8 },
  bookingName: { fontSize: 12.5, fontFamily: 'OpenSans_700Bold' },
  bookingCar: { marginTop: 2, fontSize: 9.5, color: COLORS.textSecondary },
  detailGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 10 },
  detailItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  detailText: { fontSize: 9.5, color: COLORS.textPrimary },
  noteRow: { marginTop: 8, padding: 8, borderRadius: RADIUS.small, backgroundColor: COLORS.surfaceSubtle },
  noteText: { fontSize: 9, lineHeight: 13, color: COLORS.textSecondary },
  bookingActions: { flexDirection: 'row', gap: 6, marginTop: 11 },
  actionBtn: {
    flex: 1, height: 34, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    borderRadius: RADIUS.buttonSmall, borderWidth: 1, gap: 4,
  },
  actionConfirm: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  actionReject: { backgroundColor: COLORS.surface, borderColor: COLORS.errorContainer },
  actionReschedule: { backgroundColor: COLORS.tealSoft, borderColor: '#B4E6EC' },
  actionBtnTextLight: { fontSize: 9.5, color: COLORS.onPrimary, fontFamily: 'OpenSans_600SemiBold' },
  actionBtnTextDark: { fontSize: 9.5, color: COLORS.textPrimary, fontFamily: 'OpenSans_600SemiBold' },
  calendarNav: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    marginHorizontal: SPACING.screenPadding, marginTop: 16,
  },
  navBtn: {
    width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center',
    backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border,
  },
  navTitle: { alignItems: 'center' },
  navTitleText: { fontSize: 9, letterSpacing: 0.8, color: COLORS.accent },
  navSubText: { marginTop: 2, fontSize: 10, color: COLORS.textPrimary },
  weekGrid: { flexDirection: 'row', gap: 4, marginHorizontal: SPACING.screenPadding, marginTop: 12 },
  weekDay: {
    flex: 1, minHeight: 104, paddingVertical: 8, paddingHorizontal: 2, borderRadius: RADIUS.button,
    backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.borderAlt, alignItems: 'center',
  },
  weekDayActive: { borderColor: COLORS.primary, backgroundColor: COLORS.warmCream, borderWidth: 2 },
  weekLabel: { fontSize: 8.5, color: COLORS.textSecondary },
  weekLabelActive: { color: COLORS.primary, fontFamily: 'OpenSans_700Bold' },
  weekNumber: { marginTop: 5, fontSize: 16, fontFamily: 'OpenSans_700Bold', color: COLORS.textPrimary },
  weekNumberActive: { color: COLORS.primary },
  weekDots: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 3, marginTop: 7, minHeight: 12 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  weekCount: { marginTop: 6, fontSize: 8, color: COLORS.textSecondary },
  weekCountActive: { color: COLORS.primary },
  weekAccent: { height: 3, width: 20, borderRadius: 2, marginTop: 6 },
  legendRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginTop: 10, paddingHorizontal: SPACING.screenPadding },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendDot: { width: 7, height: 7, borderRadius: 4 },
  legendText: { fontSize: 8.5, color: COLORS.textSecondary },
  dayDetailCard: { marginTop: 16 },
  dayDetailHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: SPACING.screenPadding, marginBottom: 8,
  },
  dayDetailTitle: { fontSize: 15, lineHeight: 20 },
  emptyDay: {
    alignItems: 'center', padding: 22, marginHorizontal: SPACING.screenPadding,
    borderRadius: RADIUS.card, borderWidth: 1, borderColor: COLORS.borderAlt,
    backgroundColor: COLORS.surface, borderStyle: 'dashed',
  },
  emptyDayText: { marginTop: 8, fontSize: 10.5, lineHeight: 15, maxWidth: 270, color: COLORS.textSecondary },
  monthWeekdays: { flexDirection: 'row', marginHorizontal: SPACING.screenPadding, marginTop: 12 },
  monthWeekday: { flex: 1, fontSize: 8.5, color: COLORS.textSecondary },
  monthGrid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: SPACING.screenPadding, marginTop: 6, gap: 3 },
  monthCellBlank: { width: '13.4%', aspectRatio: 1 },
  monthCell: {
    width: '13.4%', aspectRatio: 1, borderRadius: 8, padding: 3,
    backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.borderAlt, alignItems: 'center',
  },
  monthCellActive: { borderColor: COLORS.primary, borderWidth: 2, backgroundColor: COLORS.warmCream },
  monthDay: { fontSize: 11, color: COLORS.textPrimary, fontVariant: ['tabular-nums'] },
  monthDayActive: { color: COLORS.primary, fontFamily: 'OpenSans_700Bold' },
  monthDayToday: { color: COLORS.accent, fontFamily: 'OpenSans_700Bold' },
  monthDots: { flexDirection: 'row', gap: 2, marginTop: 3, minHeight: 5 },
  monthDot: { width: 4, height: 4, borderRadius: 2 },
  monthMore: { fontSize: 6.5, color: COLORS.textSecondary },
  monthMoreActive: { color: COLORS.primary },
  monthBar: { height: 2, width: 14, borderRadius: 1, marginTop: 2 },
  monthHint: { marginHorizontal: SPACING.screenPadding, marginTop: 10, fontSize: 9.5, color: COLORS.textSecondary },
  backHome: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    marginHorizontal: SPACING.screenPadding, marginTop: 18, paddingVertical: 10,
  },
  backHomeText: { marginLeft: 5, fontSize: 10.5, color: COLORS.primary },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'flex-end' },
  modalSheet: {
    backgroundColor: COLORS.background, borderTopLeftRadius: RADIUS.card, borderTopRightRadius: RADIUS.card,
    paddingHorizontal: SPACING.screenPadding, paddingTop: 16,
  },
  modalHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 },
  modalTitle: { fontSize: 17, lineHeight: 22 },
  modalSub: { marginTop: 3, fontSize: 10, color: COLORS.textSecondary },
  modalClose: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.surfaceSubtle },
  fieldLabel: { marginTop: 6, marginBottom: 6, fontSize: 9.5, color: COLORS.textSecondary },
  timeRow: { gap: 6, paddingVertical: 2 },
  timeChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: RADIUS.pill, borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.surface },
  timeChipActive: { backgroundColor: COLORS.tealDeep, borderColor: COLORS.tealDeep },
  timeChipText: { fontSize: 10, color: COLORS.textPrimary },
  timeChipTextActive: { color: COLORS.onPrimary, fontFamily: 'OpenSans_600SemiBold' },
  modalActions: { flexDirection: 'row', gap: 8, marginTop: 16 },
  modalCancel: { flex: 1 },
  modalSave: { flex: 1.6 },
});

export default BookingCalendarScreen;

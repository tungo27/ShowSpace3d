import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import StepHeader from '../components/navigation/StepHeader';
import TemplateScene from '../components/viewport/TemplateScene';
import AppButton from '../components/ui/AppButton';
import AppText from '../components/ui/AppText';
import Chip from '../components/ui/Chip';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme';
import { SHOWROOM_TEMPLATES } from '../data/mockData';
import type { RootStackParamList, TemplateCategory } from '../types';
import { useShowroom } from '../store/showroomStore';

type Filter = 'all' | TemplateCategory;

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'luxury', label: 'Sang trọng' },
  { id: 'studio', label: 'Studio' },
  { id: 'industrial', label: 'Industrial' },
  { id: 'cyber', label: 'Cyber' },
];

const Step4_ChooseShowroomTemplate = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const { showroom, dispatch } = useShowroom();
  const [filter, setFilter] = useState<Filter>('all');

  const templates = SHOWROOM_TEMPLATES.filter(
    (template) => filter === 'all' || template.category === filter
  );
  const selected = showroom.template;
  const popularId = SHOWROOM_TEMPLATES[0]?.id;

  return (
    <View style={styles.root}>
      <StepHeader
        step={4}
        title="CHỌN MẪU KHÔNG GIAN"
        statusLabel="THƯ VIỆN AI TEMPLATE"
        statusTone="teal"
        statusIcon="color-palette-outline"
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <AppText variant="section" style={styles.title}>
          Không gian trưng bày 3D
        </AppText>
        <AppText variant="caption" style={styles.description}>
          Chọn kiến trúc phù hợp với chiếc xe của bạn. Mỗi mẫu đã được tối ưu ánh sáng, độ bóng và vùng
          đệm cho trải nghiệm AR.
        </AppText>

        <View style={styles.filterWrapper}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            {FILTERS.map((item) => (
              <Chip
                key={item.id}
                label={item.label}
                active={filter === item.id}
                onPress={() => setFilter(item.id)}
                style={styles.filterChip}
              />
            ))}
          </ScrollView>
        </View>

        {templates.map((template) => {
          const isActive = selected?.id === template.id;
          return (
            <Pressable
              key={template.id}
              accessibilityRole="button"
              accessibilityState={{ selected: isActive }}
              onPress={() => dispatch({ type: 'SET_TEMPLATE', template })}
              style={({ pressed }) => [
                styles.card,
                isActive ? styles.cardActive : styles.cardIdle,
                pressed ? styles.cardPressed : null,
              ]}
            >
              <View style={styles.sceneWrap}>
                <TemplateScene
                  template={template}
                  floorMaterial={showroom.floorMaterial}
                  height={160}
                />
                {template.id === popularId ? (
                  <View style={styles.popularBadge}>
                    <Ionicons name="flash" size={11} color={COLORS.onPrimary} />
                    <AppText variant="caption" style={styles.popularText}>
                      Phổ biến nhất
                    </AppText>
                  </View>
                ) : null}
              </View>

              <View style={styles.cardBody}>
                <View style={styles.cardTitleRow}>
                  <AppText variant="cardTitle" style={styles.cardTitle} numberOfLines={2}>
                    {template.name}
                  </AppText>
                  {isActive ? (
                    <View style={styles.selectedMark}>
                      <Ionicons name="checkmark" size={13} color={COLORS.onPrimary} />
                    </View>
                  ) : null}
                </View>

                <View style={styles.tagsRow}>
                  <View style={styles.tag}>
                    <Ionicons name="sparkles-outline" size={10} color={COLORS.accent} />
                    <AppText variant="caption" style={styles.tagText}>
                      {template.contrast}
                    </AppText>
                  </View>
                  <View style={styles.tag}>
                    <Ionicons name="sunny-outline" size={10} color={COLORS.accent} />
                    <AppText variant="caption" style={styles.tagText}>
                      {template.lightTemp}
                    </AppText>
                  </View>
                  <View style={styles.tag}>
                    <Ionicons name="resize-outline" size={10} color={COLORS.tealDeep} />
                    <AppText variant="caption" style={styles.tagText}>
                      {template.area}
                    </AppText>
                  </View>
                </View>

                <AppText variant="caption" style={styles.cardDesc}>
                  {template.description}
                </AppText>
              </View>
            </Pressable>
          );
        })}

        <AppText variant="caption" align="center" style={styles.footnote}>
          Bạn có thể đổi mẫu không gian bất cứ lúc nào trước khi xuất bản showroom.
        </AppText>
      </ScrollView>

      <View style={[styles.summaryBar, { paddingBottom: Math.max(insets.bottom, 12) + 8 }]}>
        <View style={styles.summaryRow}>
          <View style={styles.summaryIcon}>
            <Ionicons name="layers-outline" size={16} color={COLORS.primary} />
          </View>
          <View style={styles.summaryText}>
            <AppText variant="micro" style={styles.summaryLabel}>
              Không gian đã chọn
            </AppText>
            <AppText variant="body" style={styles.summaryValue} numberOfLines={1}>
              {selected ? `${selected.name} • ${selected.area}` : 'Chưa chọn không gian'}
            </AppText>
          </View>
        </View>
        <AppButton
          label="Áp dụng & Xem bố cục AI"
          icon="arrow-forward"
          iconPosition="right"
          disabled={!selected}
          onPress={() => navigation.navigate('Step5_AISmartLayout')}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  content: {
    padding: SPACING.screenPadding,
    paddingBottom: 150,
  },
  title: { fontSize: 21, lineHeight: 27 },
  description: { marginTop: 5, lineHeight: 18 },
  filterWrapper: { height: 46, justifyContent: 'center', marginTop: 12, marginBottom: 2 },
  filterRow: { alignItems: 'center', paddingRight: 16 },
  filterChip: { height: 36, marginRight: 7, paddingHorizontal: 12 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    overflow: 'hidden',
    marginTop: 12,
    ...SHADOWS.cardStyle,
  },
  cardActive: { borderWidth: 2, borderColor: COLORS.primary },
  cardIdle: { borderWidth: 1, borderColor: COLORS.border },
  cardPressed: { opacity: 0.94, transform: [{ scale: 0.995 }] },
  sceneWrap: { height: 160, backgroundColor: COLORS.viewport3DBg },
  popularBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.accent,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 9,
    paddingVertical: 4,
    ...SHADOWS.orangeGlowStyle,
  },
  popularText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 9,
    lineHeight: 12,
    color: COLORS.onPrimary,
    marginLeft: 3,
  },
  cardBody: { padding: 13 },
  cardTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardTitle: { flex: 1, fontSize: 15, paddingRight: 8 },
  selectedMark: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tagsRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceSubtle,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  tagText: { fontSize: 10, color: COLORS.textSecondary, marginLeft: 3 },
  cardDesc: { marginTop: 8, lineHeight: 17, fontSize: 11.5 },
  footnote: { marginTop: 14, fontSize: 10.5, fontStyle: 'italic' },
  summaryBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderAlt,
    paddingHorizontal: SPACING.screenPadding,
    paddingTop: 10,
    ...SHADOWS.ctaBarStyle,
  },
  summaryRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 9 },
  summaryIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.warmCream,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 9,
  },
  summaryText: { flex: 1 },
  summaryLabel: { fontSize: 9, color: COLORS.textSecondary },
  summaryValue: { fontFamily: 'Inter_600SemiBold', fontSize: 12, lineHeight: 16, color: COLORS.textPrimary },
});

export default Step4_ChooseShowroomTemplate;

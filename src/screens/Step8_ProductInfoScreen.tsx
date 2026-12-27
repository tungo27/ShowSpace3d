import React, { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import StepHeader from '../components/navigation/StepHeader';
import Viewport3DContainer from '../components/viewport/Viewport3DContainer';
import Model3DViewer from '../components/viewport/Model3DViewer';
import { GlassHUD, HUDText } from '../components/viewport/GlassHUD';
import TextField from '../components/inputs/TextField';
import ToggleSwitch from '../components/inputs/ToggleSwitch';
import AppButton from '../components/ui/AppButton';
import AppText from '../components/ui/AppText';
import Chip, { StatusChip } from '../components/ui/Chip';
import { InfoNote } from '../components/ui/SectionHeading';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme';
import {
  AI_STORY_SUGGESTION,
  FEATURE_PRESETS,
  SEGMENT_OPTIONS,
  WORKSHOP_OPTIONS,
} from '../data/mockData';
import type { RootStackParamList } from '../types';
import { isProductInfoValid, useShowroom } from '../store/showroomStore';
import { formatNumberInput, formatPrice, formatStoryCounter, parseNumberInput } from '../utils/format';
import { normalizeProductInfo } from '../utils/normalizeShowroom';
import { showAlert, showConfirm } from '../utils/alertHelper';

const MAX_FEATURES = 20;

const Step8_ProductInfoForm = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { showroom, dispatch } = useShowroom();
  // Phòng vệ: bản nháp cũ có thể thiếu segment/features → .includes() crash trên iOS.
  // normalizeProductInfo luôn trả về mảng/string hợp lệ.
  const productInfo = normalizeProductInfo(showroom.productInfo);

  const scrollRef = useRef<ScrollViewInstance>(null);
  const [priceText, setPriceText] = useState(formatNumberInput(String(productInfo.price)));
  const [workshopModal, setWorkshopModal] = useState(false);
  const [featureModal, setFeatureModal] = useState(false);
  const [nameError, setNameError] = useState('');
  const [priceError, setPriceError] = useState('');
  const [segmentError, setSegmentError] = useState(false);
  const [aiApplied, setAiApplied] = useState(false);

  const availableFeatures = FEATURE_PRESETS.filter(
    (item) => !productInfo.features.includes(item)
  );

  const toggleSegment = (segment: string) => {
    const next = productInfo.segment.includes(segment)
      ? productInfo.segment.filter((item) => item !== segment)
      : [...productInfo.segment, segment];
    dispatch({ type: 'UPDATE_PRODUCT_INFO', patch: { segment: next } });
    setSegmentError(false);
  };

  const removeFeature = (feature: string) => {
    dispatch({
      type: 'UPDATE_PRODUCT_INFO',
      patch: { features: productInfo.features.filter((item) => item !== feature) },
    });
  };

  const openFeatureModal = () => {
    if (productInfo.features.length >= MAX_FEATURES) {
      showAlert('Đã đủ tính năng', `Mỗi xe chỉ hiển thị tối đa ${MAX_FEATURES} tính năng nổi bật.`);
      return;
    }
    if (availableFeatures.length === 0) {
      showAlert('Đã thêm toàn bộ gợi ý', 'Bạn đã chọn hết tính năng trong danh mục gợi ý.');
      return;
    }
    setFeatureModal(true);
  };

  const addFeature = (feature: string) => {
    if (productInfo.features.length >= MAX_FEATURES) {
      showAlert('Đã đủ tính năng', `Mỗi xe chỉ hiển thị tối đa ${MAX_FEATURES} tính năng nổi bật.`);
      return;
    }
    dispatch({
      type: 'UPDATE_PRODUCT_INFO',
      patch: { features: [...productInfo.features, feature] },
    });
    setFeatureModal(false);
  };

  const applyAiStory = () => {
    showConfirm(
      'Tối ưu câu chuyện bằng AI',
      'AI sẽ viết lại mô tả theo phong cách HosapiTech Đà Nẵng cao cấp. Bạn vẫn có thể chỉnh sửa sau.',
      () => {
        dispatch({ type: 'UPDATE_PRODUCT_INFO', patch: { story: AI_STORY_SUGGESTION } });
        setAiApplied(true);
      },
      'Áp dụng'
    );
  };

  const handleContinue = () => {
    if (!isProductInfoValid(showroom)) {
      setNameError(
        productInfo.name.trim().length >= 5 ? '' : 'Tên mẫu xe phải có ít nhất 5 ký tự.'
      );
      setPriceError(productInfo.price > 0 ? '' : 'Giá chào bán phải lớn hơn 0.');
      setSegmentError(productInfo.segment.length === 0);
      scrollRef.current?.scrollTo({ y: 0, animated: true });
      showAlert(
        'Thiếu thông tin bắt buộc',
        'Cần tên xe tối thiểu 5 ký tự, giá bán lớn hơn 0 và ít nhất 1 phân khúc.'
      );
      return;
    }
    navigation.navigate('Step9_LightingMaterials');
  };

  return (
    <View style={styles.root}>
      <StepHeader
        step={8}
        title="HỒ SƠ SẢN PHẨM 3D"
        statusLabel="SHOWSPACE ĐÃ XÁC THỰC"
        statusTone="success"
        statusIcon="shield-checkmark-outline"
      />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}
      >
        <ScrollView
          ref={scrollRef}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          stickyHeaderIndices={[0]}
          contentContainerStyle={styles.content}
        >
          {/* STICKY 3D PREVIEW */}
          <View style={styles.previewSticky}>
            <View style={styles.previewCard}>
              <Viewport3DContainer
                height={96}
                neon={false}
                showGrid={false}
                style={styles.previewViewport}
                environment="showroom"
                templateCategory={showroom.template?.category ?? 'luxury'}
                floorColor={showroom.floorMaterial?.swatch}
              >
                <View style={styles.previewCarSlot}>
                  <Model3DViewer
                    carId={showroom.coverCarId}
                    modelUri={showroom.model3D.modelUri}
                    height={72}
                    autoRotate={false}
                    interactive={false}
                    showAttribution={false}
                    style={{ width: 150 }}
                  />
                </View>
                <View style={styles.previewChip}>
                  <GlassHUD dark>
                    <Ionicons name="sync-outline" size={10} color={COLORS.teal} />
                    <HUDText>360° Sẵn sàng</HUDText>
                  </GlassHUD>
                </View>
              </Viewport3DContainer>

              <View style={styles.previewInfo}>
                <StatusChip
                  label="ShowSpace Verified"
                  tone="success"
                  icon="shield-checkmark-outline"
                />
                <AppText variant="cardTitle" style={styles.previewName} numberOfLines={2}>
                  {productInfo.name || 'Tên mẫu xe của bạn'}
                </AppText>
                <AppText variant="caption" numberOfLines={1} style={styles.previewWorkshop}>
                  {productInfo.workshop}
                </AppText>
                <AppText variant="price" style={styles.previewPrice}>
                  {productInfo.price > 0 ? formatPrice(productInfo.price) : 'Chưa cập nhật giá'}
                </AppText>
              </View>
            </View>
          </View>

          {/* IDENTITY */}
          <View style={styles.formCard}>
            <AppText variant="micro" style={styles.formEyebrow}>
              01 • THÔNG TIN ĐỊNH DANH
            </AppText>
            <TextField
              label="Tên mẫu xe"
              required
              value={productInfo.name}
              onChangeText={(text) => {
                dispatch({ type: 'UPDATE_PRODUCT_INFO', patch: { name: text } });
                if (text.trim().length >= 5) setNameError('');
              }}
              placeholder="Ví dụ: BMW M8 Competition 2020"
              icon="pricetag-outline"
              maxLength={90}
              error={nameError}
              helper={`${productInfo.name.trim().length}/90 ký tự • tối thiểu 5 ký tự`}
            />

            <AppText variant="caption" style={styles.fieldLabel}>
              Showroom đại diện <AppText style={styles.required}>*</AppText>
            </AppText>
            <Pressable
              accessibilityRole="button"
              onPress={() => setWorkshopModal(true)}
              style={({ pressed }) => [styles.workshopCard, pressed && styles.pressed]}
            >
              <View style={styles.workshopIcon}>
                <Ionicons name="business-outline" size={18} color={COLORS.primary} />
              </View>
              <View style={styles.workshopText}>
                <AppText variant="body" style={styles.workshopName} numberOfLines={2}>
                  {productInfo.workshop}
                </AppText>
                <AppText variant="caption" style={styles.workshopSub}>
                  ShowSpace Đã Xác Thực
                </AppText>
              </View>
              <Ionicons name="chevron-down" size={17} color={COLORS.textSecondary} />
            </Pressable>

            <TextField
              label="Giá chào bán (VNĐ)"
              required
              value={priceText}
              onChangeText={(text) => {
                const formatted = formatNumberInput(text);
                setPriceText(formatted);
                const parsed = parseNumberInput(formatted);
                dispatch({ type: 'UPDATE_PRODUCT_INFO', patch: { price: parsed } });
                if (parsed > 0) setPriceError('');
              }}
              placeholder="Ví dụ: 2.150.000.000"
              keyboardType="number-pad"
              prefix="đ"
              suffix="VNĐ"
              error={priceError}
              helper={
                productInfo.price > 0
                  ? `Hiển thị: ${formatPrice(productInfo.price)}`
                  : 'Nhập giá để hiển thị theo định dạng VNĐ'
              }
            />

            <ToggleSwitch
              value={productInfo.negotiable}
              onValueChange={(value) =>
                dispatch({ type: 'UPDATE_PRODUCT_INFO', patch: { negotiable: value } })
              }
              label="Giá có thỏa thuận"
              description="Bật huy hiệu “Có thỏa thuận” trên thẻ thông tin showroom."
            />
          </View>

          {/* SEGMENT & SPECS */}
          <View style={styles.formCard}>
            <AppText variant="micro" style={styles.formEyebrow}>
              02 • PHÂN KHÚC & THÔNG SỐ KỸ THUẬT
            </AppText>
            <View style={styles.chipWrap}>
              {SEGMENT_OPTIONS.map((segment) => (
                <Chip
                  key={segment}
                  label={segment}
                  active={productInfo.segment.includes(segment)}
                  onPress={() => toggleSegment(segment)}
                  style={styles.optionChip}
                />
              ))}
            </View>
            {segmentError && productInfo.segment.length === 0 ? (
              <AppText variant="caption" style={styles.segmentError}>
                Chọn ít nhất 1 phân khúc cho mẫu xe.
              </AppText>
            ) : (
              <AppText variant="caption" style={styles.fieldHint}>
                Có thể chọn nhiều phân khúc • Đã chọn {productInfo.segment.length}
              </AppText>
            )}

            <TextField
              label="Thông số động cơ"
              value={productInfo.engineSpecs}
              onChangeText={(text) =>
                dispatch({ type: 'UPDATE_PRODUCT_INFO', patch: { engineSpecs: text } })
              }
              placeholder="Ví dụ: 2.0L Turbo I4, 258HP/370Nm"
              icon="speedometer-outline"
              style={styles.fieldSpacing}
            />
            <TextField
              label="Hệ dẫn động & hộp số"
              value={productInfo.drivetrainSpecs}
              onChangeText={(text) =>
                dispatch({ type: 'UPDATE_PRODUCT_INFO', patch: { drivetrainSpecs: text } })
              }
              placeholder="Ví dụ: RWD, hộp số tự động 9G-Tronic"
              icon="git-branch-outline"
            />
          </View>

          {/* FEATURES */}
          <View style={styles.formCard}>
            <View style={styles.cardHeader}>
              <AppText variant="micro" style={styles.formEyebrowInline}>
                03 • TÍNH NĂNG NỔI BẬT
              </AppText>
              <AppText variant="caption" style={styles.featureCount}>
                {productInfo.features.length}/{MAX_FEATURES}
              </AppText>
            </View>

            {productInfo.features.length === 0 ? (
              <AppText variant="caption" style={styles.emptyFeatures}>
                Chưa có tính năng nào. Thêm các trang bị nổi bật để khách hàng hiểu rõ giá trị xe.
              </AppText>
            ) : (
              <View style={styles.chipWrap}>
                {productInfo.features.map((feature) => (
                  <Pressable
                    key={feature}
                    accessibilityRole="button"
                    accessibilityLabel={`Bỏ ${feature}`}
                    onPress={() => removeFeature(feature)}
                    style={styles.featureChip}
                  >
                    <AppText variant="caption" style={styles.featureText}>
                      {feature}
                    </AppText>
                    <Ionicons
                      name="close-circle"
                      size={14}
                      color={COLORS.textSecondary}
                      style={styles.featureClose}
                    />
                  </Pressable>
                ))}
              </View>
            )}

            <Pressable
              accessibilityRole="button"
              onPress={openFeatureModal}
              style={({ pressed }) => [styles.addFeature, pressed && styles.pressed]}
            >
              <Ionicons name="add-circle-outline" size={16} color={COLORS.accent} />
              <AppText variant="caption" style={styles.addFeatureText}>
                Thêm tính năng
              </AppText>
            </Pressable>
          </View>

          {/* STORY */}
          <View style={styles.formCard}>
            <View style={styles.storyHeader}>
              <AppText variant="micro" style={styles.formEyebrowInline}>
                04 • CÂU CHUYỆN SHOWROOM
              </AppText>
              <AppButton
                label="Tối ưu bằng AI"
                icon="sparkles-outline"
                size="sm"
                variant="accent"
                onPress={applyAiStory}
                fullWidth={false}
                style={styles.aiButton}
              />
            </View>
            <TextField
              value={productInfo.story}
              onChangeText={(text) => {
                dispatch({ type: 'UPDATE_PRODUCT_INFO', patch: { story: text } });
                setAiApplied(false);
              }}
              placeholder="Kể về mẫu xe: thiết kế, hiệu năng và điểm nổi bật của chiếc xe này..."
              multiline
              numberOfLines={6}
              maxLength={500}
              counter={formatStoryCounter(productInfo.story)}
            />
            {aiApplied ? (
              <View style={styles.aiApplied}>
                <Ionicons name="sparkles" size={12} color={COLORS.accent} />
                <AppText variant="caption" style={styles.aiAppliedText}>
                  AI đã viết lại câu chuyện theo phong cách HosapiTech Đà Nẵng cao cấp.
                </AppText>
              </View>
            ) : null}
          </View>

          <InfoNote
            icon="shield-checkmark-outline"
            tone="teal"
            text="Hồ sơ này hiển thị khi khách quét mã QR AR. Bạn có thể quay lại chỉnh sửa trước khi xuất bản."
            style={styles.note}
          />

          <AppButton
            label="Tiếp tục sang Tinh Chỉnh Ánh Sáng Studio"
            icon="arrow-forward"
            iconPosition="right"
            onPress={handleContinue}
            style={styles.cta}
          />
          <AppText variant="caption" align="center" style={styles.footnote}>
            Trường có dấu * là bắt buộc • Dữ liệu tự động lưu vào SQLite / AsyncStorage
          </AppText>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* WORKSHOP SELECT MODAL */}
      <Modal
        visible={workshopModal}
        transparent
        animationType="fade"
        onRequestClose={() => setWorkshopModal(false)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setWorkshopModal(false)}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <AppText variant="cardTitle">Chọn showroom đại diện</AppText>
              <Pressable onPress={() => setWorkshopModal(false)} style={styles.modalClose}>
                <Ionicons name="close" size={18} color={COLORS.textPrimary} />
              </Pressable>
            </View>
            {WORKSHOP_OPTIONS.map((workshop) => {
              const active = productInfo.workshop === workshop;
              return (
                <Pressable
                  key={workshop}
                  onPress={() => {
                    dispatch({ type: 'UPDATE_PRODUCT_INFO', patch: { workshop } });
                    setWorkshopModal(false);
                  }}
                  style={[styles.modalOption, active ? styles.modalOptionActive : null]}
                >
                  <Ionicons
                    name="business-outline"
                    size={18}
                    color={active ? COLORS.primary : COLORS.textSecondary}
                  />
                  <AppText variant="body" style={styles.modalOptionText}>
                    {workshop}
                  </AppText>
                  {active ? <Ionicons name="checkmark-circle" size={18} color={COLORS.primary} /> : null}
                </Pressable>
              );
            })}
            <AppText variant="caption" style={styles.modalNote}>
              Chọn showroom đại diện cho mẫu xe này.
            </AppText>
          </View>
        </Pressable>
      </Modal>

      {/* FEATURE MODAL */}
      <Modal
        visible={featureModal}
        transparent
        animationType="slide"
        onRequestClose={() => setFeatureModal(false)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setFeatureModal(false)}>
          <View style={[styles.modalCard, styles.modalBottom]}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <AppText variant="cardTitle">Thêm tính năng nổi bật</AppText>
              <Pressable onPress={() => setFeatureModal(false)} style={styles.modalClose}>
                <Ionicons name="close" size={18} color={COLORS.textPrimary} />
              </Pressable>
            </View>
            {availableFeatures.map((feature) => (
              <Pressable key={feature} onPress={() => addFeature(feature)} style={styles.modalOption}>
                <Ionicons name="add-circle-outline" size={18} color={COLORS.accent} />
                <AppText variant="body" style={styles.modalOptionText}>
                  {feature}
                </AppText>
                <AppText variant="micro" style={styles.modalOptionTag}>
                  GỢI Ý
                </AppText>
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  flex: { flex: 1 },
  content: { padding: SPACING.screenPadding, paddingBottom: 130 },
  previewSticky: { backgroundColor: COLORS.background, paddingBottom: 8 },
  previewCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.creamSand,
    padding: 10,
    ...SHADOWS.cardStyle,
  },
  previewViewport: { width: 150, borderRadius: RADIUS.button },
  previewCarSlot: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  previewChip: { position: 'absolute', top: 6, right: 6 },
  previewInfo: { flex: 1, paddingLeft: 10, justifyContent: 'center' },
  previewName: { fontSize: 13, lineHeight: 18, marginTop: 5, marginBottom: 2 },
  previewWorkshop: { fontSize: 9.5, lineHeight: 13 },
  previewPrice: { fontSize: 13.5, color: COLORS.primary, marginTop: 4, fontVariant: ['tabular-nums'] },
  formCard: {
    marginTop: 12,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    padding: 13,
    ...SHADOWS.cardStyle,
  },
  formEyebrow: { fontSize: 8.5, color: COLORS.primary, letterSpacing: 0.8, marginBottom: 10 },
  formEyebrowInline: { fontSize: 8.5, color: COLORS.primary, letterSpacing: 0.8 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  fieldLabel: {
    color: COLORS.textSecondary,
    fontFamily: 'OpenSans_600SemiBold',
    fontSize: 12,
    marginBottom: 6,
  },
  required: { color: COLORS.error },
  workshopCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceSubtle,
    borderRadius: RADIUS.input,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 10,
    marginBottom: 14,
  },
  workshopIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 9,
  },
  workshopText: { flex: 1, paddingRight: 8 },
  workshopName: { fontFamily: 'OpenSans_600SemiBold', fontSize: 12.5, lineHeight: 17, color: COLORS.textPrimary },
  workshopSub: { fontSize: 9.5, lineHeight: 13, marginTop: 1 },
  pressed: { opacity: 0.82 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginBottom: 8 },
  optionChip: { height: 34, paddingHorizontal: 11 },
  fieldHint: { fontSize: 9.5, color: COLORS.textSecondary, marginBottom: 14 },
  segmentError: { fontSize: 10, color: COLORS.error, marginBottom: 10 },
  fieldSpacing: { marginTop: 2 },
  featureCount: { fontSize: 10, color: COLORS.textSecondary, fontVariant: ['tabular-nums'] },
  emptyFeatures: { marginTop: 8, marginBottom: 10, fontStyle: 'italic', fontSize: 11 },
  featureChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.warmCream,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: '#ECD5BC',
    paddingLeft: 10,
    paddingRight: 7,
    paddingVertical: 6,
  },
  featureText: { fontSize: 10.5, color: COLORS.textPrimary },
  featureClose: { marginLeft: 5 },
  addFeature: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  addFeatureText: { color: COLORS.accent, fontFamily: 'OpenSans_700Bold', fontSize: 11, marginLeft: 5 },
  storyHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  aiButton: { height: 32, paddingHorizontal: 9, marginTop: -4 },
  aiApplied: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: -6,
    marginBottom: 4,
    backgroundColor: COLORS.warmCream,
    borderRadius: RADIUS.small,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  aiAppliedText: { flex: 1, marginLeft: 5, fontSize: 9.5, color: COLORS.accent },
  note: { marginTop: 12 },
  cta: { marginTop: 14 },
  footnote: { marginTop: 8, fontSize: 9.5, fontStyle: 'italic' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,20,32,0.55)',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.creamSand,
  },
  modalBottom: { justifyContent: 'flex-end' },
  modalHandle: {
    alignSelf: 'center',
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.creamSand,
    marginBottom: 10,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  modalClose: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: COLORS.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 9,
    borderRadius: RADIUS.button,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    marginTop: 7,
    backgroundColor: COLORS.surface,
  },
  modalOptionActive: { borderColor: COLORS.primary, backgroundColor: COLORS.warmCream },
  modalOptionText: { flex: 1, marginLeft: 9, fontFamily: 'OpenSans_500Medium', fontSize: 12.5, lineHeight: 17 },
  modalOptionTag: { fontSize: 8, color: COLORS.textSecondary, letterSpacing: 0.5 },
  modalNote: { marginTop: 10, fontSize: 9.5, lineHeight: 14, fontStyle: 'italic' },
});

export default Step8_ProductInfoForm;

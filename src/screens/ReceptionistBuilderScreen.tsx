import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Image,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AppText from '../components/ui/AppText';
import AppButton from '../components/ui/AppButton';
import TextField from '../components/inputs/TextField';
import ProgressBar from '../components/ui/ProgressBar';
import Viewport3DContainer from '../components/viewport/Viewport3DContainer';
import AvatarModelViewer from '../components/avatar/AvatarModelViewer';
import VoiceStudioCard from '../components/avatar/VoiceStudioCard';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme';
import type {
  AvatarId,
  IntonationId,
  Receptionist,
  RootStackParamList,
  ScriptAction,
  VoiceId,
} from '../types';
import {
  AVATAR_TEMPLATES,
  INTONATION_OPTIONS,
  OUTFIT_SWATCHES,
  STYLE_OPTIONS,
  VOICE_OPTIONS,
  applyBusinessName,
  createReceptionist,
  ensureVoiceMatchesAvatar,
  getAvatarTemplate,
  getDoorPosition,
  getVoicesForGender,
  normalizeReceptionist,
} from '../data/receptionistAvatars';
import { getAvatarModelAsset } from '../data/avatarModels';
import {
  playIntonationStudioSample,
  playVoiceStudioSample,
  speakReceptionist,
  stopReceptionistAudio,
} from '../data/receptionistAudio';
import { pickBestDeviceVoice } from '../data/speech';
import { getGreeting } from '../data/receptionistI18n';
import { loadBusinessProfile } from '../data/businessProfile';
import { BUSINESS_NAME } from '../data/mockData';
import { showAlert, showConfirm } from '../utils/alertHelper';
import { useReceptionist } from '../store/receptionistStore';
import { useShowroom } from '../store/showroomStore';

const STEP_LABELS = ['Người thật 3D', 'Giọng & Ngữ điệu', 'Lời chào', 'Gắn showroom'];

const ReceptionistBuilderScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'ReceptionistBuilder'>>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { receptionists, dispatch } = useReceptionist();
  const { showroom, published } = useShowroom();

  const existing = useMemo(
    () => receptionists.find((item) => item.id === route.params?.receptionistId) ?? null,
    [receptionists, route.params?.receptionistId]
  );
  const [draft, setDraft] = useState<Receptionist>(() =>
    existing ? normalizeReceptionist(existing) ?? createReceptionist('host') : createReceptionist('host')
  );
  const [step, setStep] = useState(1);
  const [viewMode, setViewMode] = useState<'3d' | 'photo'>('3d');
  const [businessName, setBusinessName] = useState<string>(BUSINESS_NAME);
  const [speaking, setSpeaking] = useState(false);
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);
  const [playingIntonationId, setPlayingIntonationId] = useState<string | null>(null);
  const [bestVoiceLabel, setBestVoiceLabel] = useState('');
  const [showBrandStyle, setShowBrandStyle] = useState(false);
  const [canvasWidth, setCanvasWidth] = useState(0);
  const [livePos, setLivePos] = useState<{ x: number; z: number } | null>(null);
  const latestDrag = useRef({ draft, canvasWidth });
  latestDrag.current = { draft, canvasWidth };

  const template = getAvatarTemplate(draft.avatarId);
  const avatarAsset = getAvatarModelAsset(template.modelId);
  const safeVoice: VoiceId = ensureVoiceMatchesAvatar(draft.voice, draft.avatarId);
  const activeIntonation: IntonationId = draft.intonation ?? template.intonation ?? 'inspiring';
  const floorWidth = Math.max(1, showroom.floorWidth);
  const floorDepth = Math.max(1, showroom.floorDepth);
  const isWide = width > 520;

  useEffect(() => {
    let active = true;
    loadBusinessProfile()
      .then((profile) => {
        if (!active || !profile.businessName) return;
        setBusinessName(profile.businessName);
        if (!existing) {
          setDraft((prev) => ({
            ...prev,
            outfit: { ...prev.outfit, brandLabel: profile.businessName },
            greeting: applyBusinessName(prev.greeting, profile.businessName),
          }));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
      stopReceptionistAudio();
    };
  }, [existing]);

  const patch = (value: Partial<Receptionist>) =>
    setDraft((prev) => ({
      ...prev,
      ...value,
      language: value.language ?? prev.language ?? 'vi',
      updatedAt: new Date().toISOString(),
    }));

  const resetSpeakState = () => {
    setSpeaking(false);
    setPlayingVoiceId(null);
    setPlayingIntonationId(null);
  };

  const isDefaultTemplateGreeting = (text: string) =>
    AVATAR_TEMPLATES.some(
      (item) => applyBusinessName(item.greeting, businessName).trim() === text.trim()
    );

  const handleSpeak = (
    text?: string,
    overrideVoice?: VoiceId,
    overrideIntonation?: IntonationId
  ) => {
    const activeLang = draft.language === 'en' ? 'en' : 'vi';
    const content = text?.trim()
      ? applyBusinessName(text.trim(), businessName)
      : getGreeting(draft.avatarId, activeLang, draft.greeting, businessName);
    if (!content) {
      showAlert('Chưa có lời thoại', 'Hãy nhập lời chào trước khi nghe thử.');
      return;
    }
    stopReceptionistAudio();
    setSpeaking(true);
    const useStudioGreeting =
      activeLang === 'vi' && !text?.trim() && isDefaultTemplateGreeting(content);
    const resolvedVoice = ensureVoiceMatchesAvatar(overrideVoice ?? safeVoice, draft.avatarId);
    void speakReceptionist(
      content,
      activeLang,
      resolvedVoice,
      {
        onDone: resetSpeakState,
        onError: resetSpeakState,
      },
      overrideIntonation ?? activeIntonation,
      { useStudioGreeting, businessName }
    );
  };

  const handlePlayVoiceSample = (voiceId: VoiceId, sampleText: string) => {
    if (speaking && playingVoiceId === voiceId) {
      handleStop();
      return;
    }
    patch({ voice: voiceId });
    stopReceptionistAudio();
    setSpeaking(true);
    setPlayingVoiceId(voiceId);
    setPlayingIntonationId(null);
    void playVoiceStudioSample(
      voiceId,
      applyBusinessName(sampleText, businessName),
      {
        onDone: resetSpeakState,
        onError: resetSpeakState,
      },
      businessName,
      activeIntonation
    );
  };

  const handlePlayIntonationSample = (intonationId: IntonationId, sampleText: string) => {
    if (speaking && playingIntonationId === intonationId) {
      handleStop();
      return;
    }
    patch({ intonation: intonationId });
    stopReceptionistAudio();
    setSpeaking(true);
    setPlayingIntonationId(intonationId);
    setPlayingVoiceId(null);
    void playIntonationStudioSample(
      intonationId,
      safeVoice,
      applyBusinessName(sampleText, businessName),
      {
        onDone: resetSpeakState,
        onError: resetSpeakState,
      },
      businessName
    );
  };

  const handleStop = () => {
    stopReceptionistAudio();
    resetSpeakState();
  };

  const chooseTemplate = (id: AvatarId) => {
    const item = getAvatarTemplate(id);
    patch({
      avatarId: id,
      name: item.name,
      outfit: { ...item.outfit, brandLabel: businessName },
      voice: item.voice,
      intonation: item.intonation,
      style: item.style,
      greeting: applyBusinessName(item.greeting, businessName),
      language: draft.language === 'en' ? 'en' : 'vi',
    });
  };

  const toggleAction = (id: string) => {
    const actions: ScriptAction[] = draft.actions.map((item) =>
      item.id === id ? { ...item, enabled: !item.enabled } : item
    );
    patch({ actions });
  };

  const updateFaq = (id: string, field: 'question' | 'answer', value: string) => {
    patch({
      faq: draft.faq.map((item) => (item.id === id ? { ...item, [field]: value } : item)),
    });
  };

  const addFaq = () => {
    patch({
      faq: [...draft.faq, { id: `faq-${Date.now()}`, question: '', answer: '' }],
    });
  };

  const removeFaq = (id: string) => {
    patch({ faq: draft.faq.filter((item) => item.id !== id) });
  };

  const canGoNext = () => {
    if (step === 2 && draft.name.trim().length < 2) {
      showAlert('Chưa đặt tên tiếp tân', 'Vui lòng nhập tên tiếp tân (từ 2 ký tự trở lên).');
      return false;
    }
    if (step === 3 && draft.greeting.trim().length === 0) {
      showAlert('Chưa có lời chào', 'Hãy nhập lời chào cho tiếp tân trước khi tiếp tục.');
      return false;
    }
    return true;
  };

  const saveDraftOnly = () => {
    const next: Receptionist = { ...draft, language: draft.language === 'en' ? 'en' : 'vi', published: false };
    patch({ published: false });
    dispatch({ type: 'UPSERT', item: next });
    showAlert('Đã lưu bản nháp', `“${draft.name}” đã được lưu lại.`);
  };

  const publishReceptionist = () => {
    if (draft.name.trim().length < 2 || !draft.greeting.trim()) {
      showAlert('Chưa hoàn tất', 'Cần có tên và lời chào trước khi gắn vào showroom.');
      return;
    }
    const showroomId = draft.attachedToShowroomId ?? published[0]?.id ?? showroom.id;
    const next: Receptionist = {
      ...draft,
      voice: safeVoice,
      language: draft.language === 'en' ? 'en' : 'vi',
      intonation: activeIntonation,
      attachedToShowroomId: showroomId,
      published: true,
      updatedAt: new Date().toISOString(),
    };
    dispatch({ type: 'UPSERT', item: next });
    const voiceLabel = VOICE_OPTIONS.find((v) => v.id === next.voice)?.label ?? 'Tiếng Việt';
    const toneLabel = INTONATION_OPTIONS.find((t) => t.id === activeIntonation)?.label ?? 'Truyền cảm hứng';
    showAlert(
      'Tiếp tân đã sẵn sàng!',
      `“${next.name}” đã được gắn vào showroom với giọng ${voiceLabel} (${toneLabel}).`
    );
    navigation.goBack();
  };

  const deleteReceptionist = (item: Receptionist) => {
    showConfirm(
      'Xóa tiếp tân này?',
      `“${item.name}” sẽ bị xóa khỏi danh sách tiếp tân.`,
      () => dispatch({ type: 'REMOVE', id: item.id }),
      'Xóa',
      true
    );
  };

  const startRef = useRef({ x: 0, z: 0 });
  const dragResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 2 || Math.abs(g.dy) > 2,
      onPanResponderGrant: () => {
        startRef.current = latestDrag.current.draft.position;
      },
      onPanResponderMove: (_e, g) => {
        const cur = latestDrag.current;
        const w = Math.max(1, cur.canvasWidth);
        const h = w * (floorDepth / floorWidth);
        setLivePos({
          x: Math.min(floorWidth, Math.max(0, startRef.current.x + (g.dx / w) * floorWidth)),
          z: Math.min(floorDepth, Math.max(0, startRef.current.z + (g.dy / h) * floorDepth)),
        });
      },
      onPanResponderRelease: (_e, g) => {
        const cur = latestDrag.current;
        const w = Math.max(1, cur.canvasWidth);
        const h = w * (floorDepth / floorWidth);
        patch({
          position: {
            x: Math.min(floorWidth, Math.max(0, startRef.current.x + (g.dx / w) * floorWidth)),
            z: Math.min(floorDepth, Math.max(0, startRef.current.z + (g.dy / h) * floorDepth)),
          },
        });
        setLivePos(null);
      },
      onPanResponderTerminate: () => setLivePos(null),
      onPanResponderTerminationRequest: () => false,
    })
  ).current;

  const shownPos = livePos ?? draft.position;
  const markerLeft = (shownPos.x / floorWidth) * Math.max(1, canvasWidth) - 24;
  const canvasHeight = Math.max(1, canvasWidth) * (floorDepth / floorWidth);
  const markerTop = (shownPos.z / floorDepth) * canvasHeight - 24;

  const showroomOptions = useMemo(() => {
    const options = [
      ...published.map((item) => ({
        id: item.id,
        label: item.name,
        detail: 'Showroom đang hoạt động',
      })),
      {
        id: showroom.id,
        label: showroom.productInfo.name || 'Showroom hiện tại',
        detail: 'Bản thiết kế hiện tại',
      },
    ];
    const seen = new Set<string>();
    return options.filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });
  }, [showroom.id, showroom.productInfo.name, published]);

  const filteredVoices = useMemo(
    () => getVoicesForGender(template.gender),
    [template.gender]
  );
  const activeVoiceMeta =
    filteredVoices.find((v) => v.id === safeVoice) ??
    VOICE_OPTIONS.find((v) => v.id === safeVoice) ??
    filteredVoices[0];
  const activeToneMeta = INTONATION_OPTIONS.find((t) => t.id === activeIntonation) ?? INTONATION_OPTIONS[0];

  return (
    <View style={styles.root}>
      <View style={[styles.topBar, { paddingTop: insets.top + 6 }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Đóng"
          onPress={() =>
            navigation.canGoBack() ? navigation.goBack() : navigation.navigate('MainTabs', { screen: 'Showroom' })
          }
          style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
        >
          <Ionicons name="close" size={19} color={COLORS.textPrimary} />
        </Pressable>
        <View style={styles.topTitle}>
          <AppText variant="micro" style={styles.topEyebrow}>TIẾP TÂN NGƯỜI THẬT 3D</AppText>
          <AppText variant="cardTitle" style={styles.topTitleText} numberOfLines={1}>
            {draft.name || template.name}
          </AppText>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Lưu nháp"
          onPress={saveDraftOnly}
          style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
        >
          <Ionicons name="save-outline" size={18} color={COLORS.primary} />
        </Pressable>
      </View>

      <View style={styles.progressWrap}>
        <View style={styles.progressLabels}>
          {STEP_LABELS.map((label, index) => (
            <Pressable
              key={label}
              accessibilityRole="button"
              onPress={() => {
                handleStop();
                setStep(index + 1);
              }}
              style={styles.progressStepBtn}
            >
              <AppText
                variant="micro"
                style={[styles.progressLabel, step === index + 1 && styles.progressLabelActive]}
                numberOfLines={1}
              >
                {index + 1}. {label}
              </AppText>
            </Pressable>
          ))}
        </View>
        <ProgressBar progress={(step / 4) * 100} height={5} color={COLORS.primary} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 28 }]}
      >
        {/* ==================== BƯỚC 1: ẢNH NGƯỜI THẬT → MÔ HÌNH 3D ==================== */}
        {step === 1 ? (
          <>
            <Viewport3DContainer
              height={isWide ? 310 : 276}
              showGrid={false}
              neon={false}
              style={styles.stageViewport}
              environment="showroom"
              templateCategory={showroom.template?.category ?? 'luxury'}
              floorColor={showroom.floorMaterial?.swatch}
            >
              {viewMode === '3d' ? (
                <View style={styles.stageHost} pointerEvents="box-none">
                  <AvatarModelViewer
                    modelId={template.modelId}
                    outfit={draft.outfit}
                    height={isWide ? 296 : 262}
                    autoRotate={false}
                    interactive
                    speaking={speaking}
                    showAttribution={false}
                  />
                </View>
              ) : (
                <View style={styles.photoCompareWrap}>
                  <Image
                    source={avatarAsset.photoImage}
                    style={styles.photoCompareImage}
                    resizeMode="contain"
                  />
                </View>
              )}
            </Viewport3DContainer>

            {/* CHUYỂN XEM MÔ HÌNH 3D / ẢNH NGƯỜI THẬT GỐC / NGHE THỬ */}
            <View style={styles.stageBar}>
              <Pressable
                accessibilityRole="button"
                onPress={() => setViewMode('3d')}
                style={({ pressed }) => [
                  styles.stageBarBtn,
                  viewMode === '3d' && styles.stageBarBtnActive,
                  pressed && styles.pressed,
                ]}
              >
                <Ionicons
                  name="cube-outline"
                  size={14}
                  color={viewMode === '3d' ? COLORS.onPrimary : COLORS.textPrimary}
                />
                <AppText
                  variant="caption"
                  style={[styles.stageBarText, viewMode === '3d' && styles.stageBarTextActive]}
                >
                  Mô hình 3D
                </AppText>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => setViewMode('photo')}
                style={({ pressed }) => [
                  styles.stageBarBtn,
                  viewMode === 'photo' && styles.stageBarBtnActive,
                  pressed && styles.pressed,
                ]}
              >
                <Ionicons
                  name="person-outline"
                  size={14}
                  color={viewMode === 'photo' ? COLORS.onPrimary : COLORS.textPrimary}
                />
                <AppText
                  variant="caption"
                  style={[styles.stageBarText, viewMode === 'photo' && styles.stageBarTextActive]}
                >
                  Ảnh người thật
                </AppText>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => (speaking ? handleStop() : handleSpeak())}
                style={({ pressed }) => [
                  styles.stageSpeakBtn,
                  speaking && styles.stageSpeakBtnActive,
                  pressed && styles.pressed,
                ]}
              >
                <Ionicons
                  name={speaking ? 'stop-outline' : 'volume-high-outline'}
                  size={14}
                  color={COLORS.onPrimary}
                />
                <AppText variant="caption" style={styles.stageSpeakText}>
                  {speaking ? 'Dừng' : 'Nghe thử'}
                </AppText>
              </Pressable>
            </View>

            {/* NHÃN TÊN SHOWROOM DOANH NGHIỆP ĐƯỢC ĐỌC TRỰC TIẾP */}
            <View style={styles.showroomVoiceBanner}>
              <View style={styles.showroomVoiceIcon}>
                <Ionicons name="radio-outline" size={15} color={COLORS.tealDeep} />
              </View>
              <View style={styles.showroomVoiceInfo}>
                <AppText variant="micro" style={styles.showroomVoiceEyebrow}>
                  GIỌNG NGƯỜI THẬT • ĐỌC ĐÚNG TÊN SHOWROOM
                </AppText>
                <AppText variant="caption" style={styles.showroomVoiceName} numberOfLines={1}>
                  {businessName} • {activeVoiceMeta.label}
                </AppText>
              </View>
            </View>

            {/* CHỌN MẪU TIẾP TÂN NGƯỜI THẬT DỰNG 3D */}
            <View style={styles.sectionHeader}>
              <AppText variant="cardTitle" style={styles.sectionTitle}>
                Chọn tiếp tân người thật
              </AppText>
              <AppText variant="micro" style={styles.sectionHint}>
                3D điêu khắc từ ảnh thật
              </AppText>
            </View>

            <View style={styles.avatarRow}>
              {AVATAR_TEMPLATES.map((item) => {
                const active = draft.avatarId === item.id;
                const itemAsset = getAvatarModelAsset(item.modelId);
                return (
                  <Pressable
                    key={item.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => chooseTemplate(item.id)}
                    style={({ pressed }) => [
                      styles.avatarCard,
                      active && styles.avatarCardActive,
                      pressed && styles.pressed,
                    ]}
                  >
                    <View style={styles.avatarPhotoWrap}>
                      <Image
                        source={itemAsset.photoImage}
                        style={styles.avatarPhoto}
                        resizeMode="cover"
                      />
                      <View
                        style={[
                          styles.avatarGenderTag,
                          item.gender === 'male' ? styles.avatarGenderMale : styles.avatarGenderFemale,
                        ]}
                      >
                        <AppText variant="micro" style={styles.avatarGenderTagText}>
                          {item.gender === 'male' ? 'Nam' : 'Nữ'}
                        </AppText>
                      </View>
                      {active ? (
                        <View style={styles.selectedCheck}>
                          <Ionicons name="checkmark" size={12} color={COLORS.onPrimary} />
                        </View>
                      ) : null}
                    </View>
                    <View style={styles.avatarCardBody}>
                      <AppText variant="caption" style={styles.avatarName} numberOfLines={1}>
                        {item.name}
                      </AppText>
                      <AppText variant="micro" style={styles.avatarRole} numberOfLines={1}>
                        {item.role}
                      </AppText>
                    </View>
                  </Pressable>
                );
              })}
            </View>

            {/* THẺ TẠO TỪ ẢNH NGƯỜI THẬT RIÊNG CỦA DOANH NGHIỆP */}
            <Pressable
              accessibilityRole="button"
              onPress={() =>
                showAlert(
                  'Tạo 3D từ ảnh người thật',
                  'Bạn có thể tải ảnh chân dung nhân viên hoặc MC đại diện thương hiệu lên để hệ thống tự dựng thành tiếp tân 3D riêng cho showroom.'
                )
              }
              style={({ pressed }) => [styles.uploadHostCard, pressed && styles.pressed]}
            >
              <View style={styles.uploadHostIcon}>
                <Ionicons name="camera-outline" size={20} color={COLORS.primary} />
              </View>
              <View style={styles.uploadHostInfo}>
                <AppText variant="cardTitle" style={styles.uploadHostTitle}>
                  Tạo từ ảnh nhân viên / MC của bạn
                </AppText>
                <AppText variant="caption" style={styles.uploadHostDesc}>
                  Chọn 1 ảnh chân dung rõ mặt để dựng thành mô hình tiếp tân 3D
                </AppText>
              </View>
              <Ionicons name="chevron-forward" size={18} color={COLORS.textSecondary} />
            </Pressable>

            {/* TÙY CHỈNH MÀU NHẬN DIỆN & NHÃN THƯƠNG HIỆU (GIỮ ĐỦ CHỨC NĂNG GỐC) */}
            <Pressable
              accessibilityRole="button"
              onPress={() => setShowBrandStyle((v) => !v)}
              style={({ pressed }) => [styles.brandToggle, pressed && styles.pressed]}
            >
              <AppText variant="caption" style={styles.brandToggleText}>
                Màu nhận diện & nhãn thương hiệu
              </AppText>
              <Ionicons
                name={showBrandStyle ? 'chevron-up' : 'chevron-down'}
                size={16}
                color={COLORS.textSecondary}
              />
            </Pressable>

            {showBrandStyle ? (
              <View style={styles.card}>
                <AppText variant="micro" style={styles.swatchLabel}>Màu chủ đạo</AppText>
                <View style={styles.swatchRow}>
                  {OUTFIT_SWATCHES.map((color) => (
                    <Pressable
                      key={`primary-${color}`}
                      accessibilityRole="button"
                      onPress={() => patch({ outfit: { ...draft.outfit, primary: color } })}
                      style={[
                        styles.swatch,
                        { backgroundColor: color },
                        draft.outfit.primary === color && styles.swatchActive,
                      ]}
                    />
                  ))}
                </View>
                <AppText variant="micro" style={styles.swatchLabel}>Màu nhấn</AppText>
                <View style={styles.swatchRow}>
                  {OUTFIT_SWATCHES.map((color) => (
                    <Pressable
                      key={`accent-${color}`}
                      accessibilityRole="button"
                      onPress={() => patch({ outfit: { ...draft.outfit, accent: color } })}
                      style={[
                        styles.swatch,
                        { backgroundColor: color },
                        draft.outfit.accent === color && styles.swatchActive,
                      ]}
                    />
                  ))}
                </View>
                <TextField
                  label="Tên nhãn thương hiệu"
                  value={draft.outfit.brandLabel}
                  onChangeText={(value) => patch({ outfit: { ...draft.outfit, brandLabel: value } })}
                  placeholder="vd: HOSAPITECH ĐÀ NẴNG"
                  maxLength={24}
                  icon="pricetag-outline"
                />
              </View>
            ) : null}

            {receptionists.length > 0 ? (
              <View style={styles.card}>
                <View style={styles.cardHeaderRow}>
                  <AppText variant="cardTitle" style={styles.cardTitle}>
                    Tiếp tân đã tạo ({receptionists.length})
                  </AppText>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setDraft(createReceptionist('host', businessName))}
                    style={({ pressed }) => [styles.addFaqBtn, pressed && styles.pressed]}
                  >
                    <Ionicons name="add" size={14} color={COLORS.primary} />
                    <AppText variant="micro" style={styles.addFaqText}>Tạo mới</AppText>
                  </Pressable>
                </View>
                {receptionists.map((item) => {
                  const itemAsset = getAvatarModelAsset(getAvatarTemplate(item.avatarId).modelId);
                  return (
                    <View key={item.id} style={styles.managedRow}>
                      <Image source={itemAsset.photoImage} style={styles.managedThumb} resizeMode="cover" />
                      <View style={styles.managedInfo}>
                        <AppText variant="caption" style={styles.managedName} numberOfLines={1}>
                          {item.name}
                        </AppText>
                        <AppText variant="micro" style={styles.managedMeta} numberOfLines={1}>
                          {item.published ? 'Đang hoạt động' : 'Bản nháp'}
                        </AppText>
                      </View>
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => {
                          const found = normalizeReceptionist(item);
                          if (found) setDraft(found);
                        }}
                        style={({ pressed }) => [styles.managedBtn, pressed && styles.pressed]}
                      >
                        <Ionicons name="create-outline" size={15} color={COLORS.primary} />
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => deleteReceptionist(item)}
                        style={({ pressed }) => [styles.managedBtn, pressed && styles.pressed]}
                      >
                        <Ionicons name="trash-outline" size={15} color={COLORS.error} />
                      </Pressable>
                    </View>
                  );
                })}
              </View>
            ) : null}
          </>
        ) : null}

        {/* ==================== BƯỚC 2: CHỌN GIỌNG NÓI & NGỮ ĐIỆU TIẾNG VIỆT ==================== */}
        {step === 2 ? (
          <>
            <View style={styles.card}>
              <TextField
                label="Tên tiếp tân"
                value={draft.name}
                onChangeText={(value) => patch({ name: value })}
                placeholder="vd: Minh Khang, Thanh Thảo…"
                maxLength={28}
                icon="person-outline"
              />
              <View style={styles.langRow}>
                <AppText variant="micro" style={styles.langLabel}>
                  Ngôn ngữ tiếp tân (Song ngữ)
                </AppText>
                <View style={styles.langPills}>
                  {([
                    { id: 'vi', label: 'Tiếng Việt (Chuẩn + xe EN)' },
                    { id: 'en', label: 'English (Bilingual)' },
                  ] as const).map((langOpt) => {
                    const active = (draft.language ?? 'vi') === langOpt.id;
                    return (
                      <Pressable
                        key={langOpt.id}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        onPress={() => patch({ language: langOpt.id })}
                        style={({ pressed }) => [
                          styles.langPill,
                          active && styles.langPillActive,
                          pressed && styles.pressed,
                        ]}
                      >
                        <AppText
                          variant="micro"
                          style={[styles.langPillText, active && styles.langPillTextActive]}
                        >
                          {langOpt.label}
                        </AppText>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </View>

            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <AppText variant="cardTitle" style={styles.cardTitle}>
                  {template.gender === 'male' ? 'Phòng thu Giọng Nam' : 'Phòng thu Giọng Nữ'}
                </AppText>
                <View style={styles.studioPill}>
                  <Ionicons name="sparkles" size={11} color={COLORS.onPrimary} />
                  <AppText variant="micro" style={styles.studioPillText}>
                    {template.gender === 'male' ? '3 GIỌNG NAM' : '3 GIỌNG NỮ'}
                  </AppText>
                </View>
              </View>
              <AppText variant="caption" style={styles.cardSub}>
                Tiếp tân {draft.name || template.name} là {template.gender === 'male' ? 'Nam' : 'Nữ'} — chỉ hiển thị các chất giọng {template.gender === 'male' ? 'Nam trầm ấm' : 'Nữ truyền cảm'} giới thiệu {businessName}.
              </AppText>

              <View style={styles.voiceGrid}>
                {filteredVoices.map((item) => {
                  const active = safeVoice === item.id;
                  return (
                    <VoiceStudioCard
                      key={item.id}
                      label={item.label}
                      detail={item.detail}
                      sample={applyBusinessName(item.sample, businessName)}
                      gender={item.gender}
                      genderLabel={item.genderLabel}
                      badge={item.badge}
                      active={active}
                      speaking={speaking && playingVoiceId === item.id}
                      onSelect={() => patch({ voice: item.id })}
                      onPlay={() => handlePlayVoiceSample(item.id, item.sample)}
                    />
                  );
                })}
              </View>
            </View>

            {/* CHỌN NGỮ ĐIỆU GIỌNG NÓI */}
            <View style={styles.card}>
              <AppText variant="cardTitle" style={styles.cardTitle}>
                Chọn ngữ điệu truyền đạt
              </AppText>
              <AppText variant="caption" style={styles.cardSub}>
                Tự động khớp giọng {activeVoiceMeta.gender === 'male' ? 'Nam' : 'Nữ'} — chạm “Nghe” để cảm nhận sắc thái.
              </AppText>
              <View style={styles.toneList}>
                {INTONATION_OPTIONS.map((item) => {
                  const active = activeIntonation === item.id;
                  const isPlaying = speaking && playingIntonationId === item.id;
                  return (
                    <View
                      key={item.id}
                      style={[styles.toneRowCard, active && styles.toneRowCardActive]}
                    >
                      <Pressable
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        onPress={() => patch({ intonation: item.id })}
                        style={styles.toneSelectArea}
                      >
                        <Ionicons
                          name={active ? 'radio-button-on' : 'ellipse-outline'}
                          size={18}
                          color={active ? COLORS.primary : COLORS.textSecondary}
                        />
                        <View style={styles.toneInfo}>
                          <AppText variant="caption" style={[styles.toneTitle, active && styles.toneTitleActive]}>
                            {item.label}
                          </AppText>
                          <AppText variant="micro" style={styles.toneDesc}>
                            {item.detail}
                          </AppText>
                        </View>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => handlePlayIntonationSample(item.id, item.sample)}
                        style={({ pressed }) => [
                          styles.tonePlayBtn,
                          isPlaying && styles.tonePlayBtnActive,
                          pressed && styles.pressed,
                        ]}
                      >
                        <Ionicons
                          name={isPlaying ? 'stop-outline' : 'play-outline'}
                          size={13}
                          color={isPlaying ? COLORS.onPrimary : COLORS.primary}
                        />
                        <AppText
                          variant="micro"
                          style={[styles.tonePlayText, isPlaying && styles.tonePlayTextActive]}
                        >
                          {isPlaying ? 'Dừng' : 'Nghe'}
                        </AppText>
                      </Pressable>
                    </View>
                  );
                })}
              </View>
            </View>

            {/* PHONG CÁCH GIAO TIẾP & GIỌNG TỐT NHẤT CỦA MÁY */}
            <View style={styles.card}>
              <AppText variant="cardTitle" style={styles.cardTitle}>
                Phong cách giao tiếp
              </AppText>
              <View style={styles.styleGrid}>
                {STYLE_OPTIONS.map((item) => {
                  const active = draft.style === item.id;
                  return (
                    <Pressable
                      key={item.id}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      onPress={() => patch({ style: item.id })}
                      style={({ pressed }) => [
                        styles.styleChip,
                        active && styles.styleChipActive,
                        pressed && styles.pressed,
                      ]}
                    >
                      <AppText
                        variant="caption"
                        style={[styles.styleChipTitle, active && styles.styleChipTitleActive]}
                      >
                        {item.label}
                      </AppText>
                      <AppText variant="micro" style={styles.styleChipDetail} numberOfLines={1}>
                        {item.detail}
                      </AppText>
                    </Pressable>
                  );
                })}
              </View>

              <Pressable
                accessibilityRole="button"
                onPress={async () => {
                  const identifier = await pickBestDeviceVoice('vi');
                  const message = identifier
                    ? 'Đã bật giọng Tiếng Việt chất lượng cao nhất trên thiết bị.'
                    : 'Đang dùng giọng Tiếng Việt mặc định của thiết bị.';
                  setBestVoiceLabel(message);
                  showAlert('Giọng đọc thiết bị', message);
                }}
                style={({ pressed }) => [styles.bestVoiceBtn, pressed && styles.pressed]}
              >
                <Ionicons name="sparkles-outline" size={16} color={COLORS.onPrimary} />
                <View style={styles.bestVoiceInfo}>
                  <AppText variant="caption" style={styles.bestVoiceTitle}>
                    Tự động chọn giọng Tiếng Việt hay nhất
                  </AppText>
                  <AppText variant="micro" style={styles.bestVoiceMeta} numberOfLines={1}>
                    {bestVoiceLabel || 'Ưu tiên giọng đọc rõ và tự nhiên nhất trên máy'}
                  </AppText>
                </View>
              </Pressable>
            </View>

            {/* TÓM TẮT NGƯỜI THẬT + GIỌNG + NGỮ ĐIỆU + NGHE THỬ NHANH */}
            <View style={styles.personaPreview}>
              <Image source={avatarAsset.photoImage} style={styles.personaPhoto} resizeMode="cover" />
              <View style={styles.personaInfo}>
                <AppText variant="cardTitle" style={styles.personaName} numberOfLines={1}>
                  {draft.name || template.name}
                </AppText>
                <AppText variant="caption" style={styles.personaMeta} numberOfLines={2}>
                  {activeVoiceMeta.label} • {activeToneMeta.label}
                </AppText>
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={() =>
                  speaking
                    ? handleStop()
                    : handlePlayVoiceSample(activeVoiceMeta.id, activeVoiceMeta.sample)
                }
                style={({ pressed }) => [styles.personaPlayBtn, pressed && styles.pressed]}
              >
                <Ionicons
                  name={speaking ? 'stop' : 'play'}
                  size={14}
                  color={COLORS.onPrimary}
                />
              </Pressable>
            </View>
          </>
        ) : null}

        {/* ==================== BƯỚC 3: LỜI CHÀO & HỎI ĐÁP ==================== */}
        {step === 3 ? (
          <>
            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <AppText variant="cardTitle" style={styles.cardTitle}>
                  Lời chào đón khách
                </AppText>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => (speaking ? handleStop() : handleSpeak())}
                  style={({ pressed }) => [styles.speakSmall, pressed && styles.pressed]}
                >
                  <Ionicons
                    name={speaking ? 'stop-outline' : 'volume-high-outline'}
                    size={13}
                    color={COLORS.onPrimary}
                  />
                  <AppText variant="micro" style={styles.speakSmallText}>
                    {speaking ? 'Dừng' : 'Nghe thử'}
                  </AppText>
                </Pressable>
              </View>
              <TextField
                value={draft.greeting}
                onChangeText={(value) => patch({ greeting: value })}
                placeholder="Nhập lời chào giàu năng lượng cho khách tham quan…"
                multiline
                numberOfLines={4}
              />
            </View>

            <View style={styles.card}>
              <AppText variant="cardTitle" style={styles.cardTitle}>
                Hỗ trợ khách tự động
              </AppText>
              {draft.actions.map((action) => (
                <Pressable
                  key={action.id}
                  accessibilityRole="switch"
                  accessibilityState={{ checked: action.enabled }}
                  onPress={() => toggleAction(action.id)}
                  style={({ pressed }) => [styles.actionRow, pressed && styles.pressed]}
                >
                  <AppText variant="caption" style={styles.actionLabel}>
                    {action.label}
                  </AppText>
                  <Ionicons
                    name={action.enabled ? 'checkmark-circle' : 'ellipse-outline'}
                    size={20}
                    color={action.enabled ? COLORS.success : COLORS.textSecondary}
                  />
                </Pressable>
              ))}
            </View>

            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <AppText variant="cardTitle" style={styles.cardTitle}>
                  Câu hỏi thường gặp
                </AppText>
                <Pressable
                  accessibilityRole="button"
                  onPress={addFaq}
                  style={({ pressed }) => [styles.addFaqBtn, pressed && styles.pressed]}
                >
                  <Ionicons name="add" size={14} color={COLORS.primary} />
                  <AppText variant="micro" style={styles.addFaqText}>Thêm câu</AppText>
                </Pressable>
              </View>
              {draft.faq.map((item, idx) => (
                <View key={item.id} style={styles.faqBox}>
                  <View style={styles.faqHeader}>
                    <AppText variant="micro" style={styles.faqIndex}>Câu {idx + 1}</AppText>
                    <View style={styles.faqActions}>
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => handleSpeak(item.answer)}
                        style={({ pressed }) => [styles.faqSpeakBtn, pressed && styles.pressed]}
                      >
                        <Ionicons name="volume-high-outline" size={12} color={COLORS.primary} />
                        <AppText variant="micro" style={styles.faqSpeakText}>Nghe</AppText>
                      </Pressable>
                      <Pressable onPress={() => removeFaq(item.id)}>
                        <Ionicons name="trash-outline" size={14} color={COLORS.error} />
                      </Pressable>
                    </View>
                  </View>
                  <TextField
                    value={item.question}
                    onChangeText={(value) => updateFaq(item.id, 'question', value)}
                    placeholder="Khách thường hỏi gì?"
                  />
                  <TextField
                    value={item.answer}
                    onChangeText={(value) => updateFaq(item.id, 'answer', value)}
                    placeholder="Tiếp tân trả lời như thế nào?"
                    multiline
                  />
                </View>
              ))}
            </View>
          </>
        ) : null}

        {/* ==================== BƯỚC 4: XEM TRƯỚC & GẮN SHOWROOM ==================== */}
        {step === 4 ? (
          <>
            <Viewport3DContainer
              height={isWide ? 300 : 264}
              showGrid={false}
              neon={false}
              style={styles.stageViewport}
              environment="showroom"
              templateCategory={showroom.template?.category ?? 'luxury'}
              floorColor={showroom.floorMaterial?.swatch}
            >
              <View style={styles.stageHost} pointerEvents="box-none">
                <AvatarModelViewer
                  modelId={template.modelId}
                  outfit={draft.outfit}
                  height={isWide ? 286 : 250}
                  speaking={speaking}
                  autoRotate={false}
                  showAttribution={false}
                />
              </View>
            </Viewport3DContainer>

            <View style={styles.previewSpeechCard}>
              <AppText variant="caption" style={styles.previewSpeechText}>
                “{draft.greeting}”
              </AppText>
              <View style={styles.previewAudioRow}>
                <AppButton
                  label={speaking ? 'Đang nói…' : 'Nghe lời chào'}
                  icon="volume-high-outline"
                  size="sm"
                  onPress={() => handleSpeak()}
                  style={styles.previewAudioBtn}
                />
                {speaking ? (
                  <AppButton
                    label="Dừng"
                    icon="stop-outline"
                    size="sm"
                    variant="secondary"
                    fullWidth={false}
                    onPress={handleStop}
                  />
                ) : null}
              </View>
            </View>

            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <AppText variant="cardTitle" style={styles.cardTitle}>
                  Vị trí đứng trong showroom
                </AppText>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => patch({ position: getDoorPosition(floorWidth, floorDepth) })}
                  style={({ pressed }) => [styles.doorReset, pressed && styles.pressed]}
                >
                  <Ionicons name="home-outline" size={12} color={COLORS.primary} />
                  <AppText variant="micro" style={styles.doorResetText}>Về cửa</AppText>
                </Pressable>
              </View>
              <View
                style={[styles.floorCanvas, { height: canvasHeight || 180 }]}
                onLayout={(event) => setCanvasWidth(event.nativeEvent.layout.width)}
              >
                <View style={styles.floorGrid} pointerEvents="none">
                  {Array.from({ length: 7 }).map((_, index) => (
                    <View key={`v-${index}`} style={[styles.gridV, { left: `${(index / 6) * 100}%` }]} />
                  ))}
                  {Array.from({ length: 6 }).map((_, index) => (
                    <View key={`h-${index}`} style={[styles.gridH, { top: `${(index / 5) * 100}%` }]} />
                  ))}
                </View>
                <View
                  style={[
                    styles.doorMarker,
                    {
                      left: (getDoorPosition(floorWidth, floorDepth).x / floorWidth) * Math.max(1, canvasWidth) - 18,
                      top: (getDoorPosition(floorWidth, floorDepth).z / floorDepth) * canvasHeight - 9,
                    },
                  ]}
                  pointerEvents="none"
                >
                  <AppText variant="micro" style={styles.doorMarkerText}>CỬA</AppText>
                </View>
                <View
                  {...dragResponder.panHandlers}
                  style={[styles.dragMarker, { left: markerLeft, top: markerTop }]}
                >
                  <Image source={avatarAsset.photoImage} style={styles.dragMarkerPhoto} resizeMode="cover" />
                </View>
              </View>
            </View>

            <View style={styles.card}>
              <AppText variant="cardTitle" style={styles.cardTitle}>
                Chọn showroom gắn tiếp tân
              </AppText>
              {showroomOptions.map((option) => {
                const active = (draft.attachedToShowroomId ?? showroomOptions[0]?.id) === option.id;
                return (
                  <Pressable
                    key={option.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => patch({ attachedToShowroomId: option.id })}
                    style={({ pressed }) => [
                      styles.showroomOption,
                      active && styles.showroomOptionActive,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Ionicons
                      name={active ? 'radio-button-on' : 'ellipse-outline'}
                      size={17}
                      color={active ? COLORS.primary : COLORS.textSecondary}
                    />
                    <View style={styles.showroomOptionInfo}>
                      <AppText variant="caption" style={styles.showroomOptionName} numberOfLines={1}>
                        {option.label}
                      </AppText>
                      <AppText variant="micro" style={styles.showroomOptionMeta}>
                        {option.detail}
                      </AppText>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </>
        ) : null}

        {/* ĐIỀU HƯỚNG BƯỚC */}
        <View style={styles.navRow}>
          {step > 1 ? (
            <AppButton
              label="Quay lại"
              variant="secondary"
              onPress={() => {
                handleStop();
                setStep((prev) => Math.max(1, prev - 1));
              }}
              style={styles.navBack}
            />
          ) : null}
          {step < 4 ? (
            <AppButton
              label="Tiếp tục"
              icon="arrow-forward"
              iconPosition="right"
              onPress={() => {
                if (!canGoNext()) return;
                handleStop();
                setStep((prev) => Math.min(4, prev + 1));
              }}
              style={styles.navNext}
            />
          ) : (
            <AppButton
              label="Gắn Tiếp Tân Vào Showroom"
              icon="checkmark-circle-outline"
              iconPosition="right"
              onPress={publishReceptionist}
              style={styles.navNext}
            />
          )}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.screenPadding,
    paddingBottom: 10,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderAlt,
  },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.buttonSmall,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: { flex: 1, alignItems: 'center', paddingHorizontal: 8 },
  topEyebrow: { fontSize: 8.5, letterSpacing: 0.9, color: COLORS.accent },
  topTitleText: { fontSize: 14, marginTop: 2 },
  progressWrap: {
    paddingHorizontal: SPACING.screenPadding,
    paddingVertical: 10,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderAlt,
  },
  progressLabels: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6, gap: 4 },
  progressStepBtn: { flex: 1, paddingVertical: 2 },
  progressLabel: { fontSize: 9, color: COLORS.textSecondary, textAlign: 'center' },
  progressLabelActive: { color: COLORS.primary, fontFamily: 'OpenSans_700Bold' },
  content: { padding: SPACING.screenPadding },
  stageViewport: { ...SHADOWS.cardStyle },
  stageHost: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  photoCompareWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    backgroundColor: 'rgba(10, 16, 28, 0.35)',
  },
  photoCompareImage: { width: '76%', height: '100%', borderRadius: RADIUS.card },
  stageBar: { flexDirection: 'row', gap: 8, marginTop: 10 },
  stageBarBtn: {
    flex: 1,
    height: 38,
    borderRadius: RADIUS.buttonSmall,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    ...SHADOWS.cardStyle,
  },
  stageBarBtnActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  stageBarText: { fontSize: 11, color: COLORS.textPrimary, fontFamily: 'OpenSans_600SemiBold' },
  stageBarTextActive: { color: COLORS.onPrimary },
  stageSpeakBtn: {
    height: 38,
    paddingHorizontal: 14,
    borderRadius: RADIUS.buttonSmall,
    backgroundColor: COLORS.accent,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  stageSpeakBtnActive: { backgroundColor: COLORS.primaryDark },
  stageSpeakText: { fontSize: 11, color: COLORS.onPrimary, fontFamily: 'OpenSans_600SemiBold' },
  showroomVoiceBanner: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.tealSoft,
    borderRadius: RADIUS.button,
    borderWidth: 1,
    borderColor: '#B6E5EA',
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  showroomVoiceIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  showroomVoiceInfo: { flex: 1 },
  showroomVoiceEyebrow: {
    fontSize: 8,
    letterSpacing: 0.7,
    color: COLORS.tealDeep,
    fontFamily: 'OpenSans_700Bold',
  },
  showroomVoiceName: {
    marginTop: 1,
    fontSize: 11.5,
    color: COLORS.textPrimary,
    fontFamily: 'OpenSans_700Bold',
  },
  avatarGenderTag: {
    position: 'absolute',
    left: 7,
    bottom: 7,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
  },
  avatarGenderMale: { backgroundColor: 'rgba(13, 115, 119, 0.88)' },
  avatarGenderFemale: { backgroundColor: 'rgba(122, 28, 52, 0.88)' },
  avatarGenderTagText: { fontSize: 8.5, color: COLORS.onPrimary, fontFamily: 'OpenSans_700Bold' },
  studioPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  studioPillText: { fontSize: 8, color: COLORS.onPrimary, fontFamily: 'OpenSans_700Bold' },
  genderFilterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  genderFilterChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceSubtle,
    alignItems: 'center',
  },
  genderFilterChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  genderFilterText: { fontSize: 10.5, color: COLORS.textPrimary, fontFamily: 'OpenSans_600SemiBold' },
  genderFilterTextActive: { color: COLORS.onPrimary, fontFamily: 'OpenSans_700Bold' },
  tonePlayBtnActive: { backgroundColor: COLORS.accent, borderColor: COLORS.accent },
  tonePlayTextActive: { color: COLORS.onPrimary },
  personaPlayBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 18,
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 15 },
  sectionHint: { fontSize: 10, color: COLORS.tealDeep, fontFamily: 'OpenSans_600SemiBold' },
  avatarRow: { flexDirection: 'row', gap: 10 },
  avatarCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    overflow: 'hidden',
    ...SHADOWS.cardStyle,
  },
  avatarCardActive: { borderWidth: 2, borderColor: COLORS.primary },
  avatarPhotoWrap: { width: '100%', height: 132, backgroundColor: COLORS.viewport3DBg },
  avatarPhoto: { width: '100%', height: '100%' },
  selectedCheck: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarCardBody: { padding: 8 },
  avatarName: { fontSize: 12, fontFamily: 'OpenSans_700Bold', color: COLORS.textPrimary },
  avatarRole: { fontSize: 9.5, color: COLORS.textSecondary, marginTop: 2 },
  uploadHostCard: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
    padding: 14,
  },
  uploadHostIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.warmCream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadHostInfo: { flex: 1 },
  uploadHostTitle: { fontSize: 13 },
  uploadHostDesc: { marginTop: 2, fontSize: 11, color: COLORS.textSecondary },
  card: {
    marginTop: 14,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    padding: 14,
    ...SHADOWS.cardStyle,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  cardTitle: { fontSize: 14.5 },
  cardSub: { marginTop: 3, marginBottom: 12, fontSize: 11.5, color: COLORS.textSecondary },
  managedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderAlt,
  },
  managedThumb: { width: 42, height: 42, borderRadius: 21, backgroundColor: COLORS.viewport3DBg },
  managedInfo: { flex: 1 },
  managedName: { fontSize: 12.5, fontFamily: 'OpenSans_600SemiBold' },
  managedMeta: { fontSize: 10, color: COLORS.textSecondary, marginTop: 2 },
  managedBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  voiceGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  toneList: { gap: 8 },
  toneRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.button,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    backgroundColor: COLORS.surfaceSubtle,
    padding: 10,
    gap: 8,
  },
  toneRowCardActive: {
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.warmCream,
  },
  toneSelectArea: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  toneInfo: { flex: 1 },
  toneTitle: { fontSize: 12.5, fontFamily: 'OpenSans_700Bold', color: COLORS.textPrimary },
  toneTitleActive: { color: COLORS.primary },
  toneDesc: { marginTop: 2, fontSize: 10, color: COLORS.textSecondary },
  tonePlayBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tonePlayText: { fontSize: 10, color: COLORS.primary, fontFamily: 'OpenSans_600SemiBold' },
  personaPreview: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    padding: 12,
    ...SHADOWS.cardStyle,
  },
  personaPhoto: { width: 56, height: 56, borderRadius: 28, backgroundColor: COLORS.viewport3DBg },
  personaInfo: { flex: 1 },
  personaName: { fontSize: 14.5 },
  personaMeta: { marginTop: 3, fontSize: 11.5, color: COLORS.textSecondary },
  speakSmall: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  speakSmallText: { fontSize: 10, color: COLORS.onPrimary, fontFamily: 'OpenSans_600SemiBold' },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderAlt,
  },
  actionLabel: { fontSize: 12.5, color: COLORS.textPrimary },
  addFaqBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.warmCream,
  },
  addFaqText: { fontSize: 10, color: COLORS.primary, fontFamily: 'OpenSans_600SemiBold' },
  faqBox: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderAlt,
    gap: 8,
  },
  faqHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  faqActions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  faqSpeakBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.warmCream,
  },
  faqSpeakText: { fontSize: 9.5, color: COLORS.primary, fontFamily: 'OpenSans_600SemiBold' },
  brandToggle: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.button,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  brandToggleText: { fontSize: 12, color: COLORS.textSecondary, fontFamily: 'OpenSans_600SemiBold' },
  swatchLabel: { fontSize: 10, color: COLORS.textSecondary, marginBottom: 6, marginTop: 4 },
  swatchRow: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  swatch: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: 'transparent' },
  swatchActive: { borderColor: COLORS.teal, transform: [{ scale: 1.1 }] },
  styleGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 8, marginTop: 10 },
  styleChip: {
    width: '48.5%',
    borderRadius: RADIUS.button,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    backgroundColor: COLORS.surfaceSubtle,
    padding: 10,
  },
  styleChipActive: { borderWidth: 1.5, borderColor: COLORS.primary, backgroundColor: COLORS.warmCream },
  styleChipTitle: { fontSize: 12, fontFamily: 'OpenSans_700Bold', color: COLORS.textPrimary },
  styleChipTitleActive: { color: COLORS.primary },
  styleChipDetail: { marginTop: 2, fontSize: 9.5, color: COLORS.textSecondary },
  bestVoiceBtn: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.primaryDark,
    borderRadius: RADIUS.button,
    padding: 11,
  },
  bestVoiceInfo: { flex: 1 },
  bestVoiceTitle: { fontSize: 12, color: COLORS.onPrimary, fontFamily: 'OpenSans_600SemiBold' },
  bestVoiceMeta: { marginTop: 2, fontSize: 9.5, color: 'rgba(255,255,255,0.75)' },
  faqIndex: { fontSize: 10, color: COLORS.textSecondary },
  previewSpeechCard: {
    marginTop: 12,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    padding: 14,
    gap: 10,
    ...SHADOWS.cardStyle,
  },
  previewSpeechText: { fontSize: 12, lineHeight: 18, color: COLORS.textBody, fontStyle: 'italic' },
  previewAudioRow: { flexDirection: 'row', gap: 8 },
  previewAudioBtn: { flex: 1 },
  doorReset: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.warmCream,
  },
  doorResetText: { fontSize: 10, color: COLORS.primary, fontFamily: 'OpenSans_600SemiBold' },
  floorCanvas: {
    width: '100%',
    borderRadius: RADIUS.button,
    backgroundColor: COLORS.viewport3DBg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.neonTeal,
  },
  floorGrid: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  gridV: { position: 'absolute', top: 0, bottom: 0, width: 1, backgroundColor: COLORS.viewport3DGrid },
  gridH: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: COLORS.viewport3DGrid },
  doorMarker: {
    position: 'absolute',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(10,16,32,0.8)',
  },
  doorMarkerText: { fontSize: 8, color: COLORS.accentLight },
  dragMarker: {
    position: 'absolute',
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2.5,
    borderColor: COLORS.accentLight,
    overflow: 'hidden',
    backgroundColor: COLORS.primary,
  },
  dragMarkerPhoto: { width: '100%', height: '100%' },
  showroomOption: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 11,
    borderRadius: RADIUS.button,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    backgroundColor: COLORS.surfaceSubtle,
  },
  showroomOptionActive: { borderColor: COLORS.primary, backgroundColor: COLORS.warmCream },
  showroomOptionInfo: { flex: 1 },
  showroomOptionName: { fontSize: 12.5, fontFamily: 'OpenSans_600SemiBold' },
  showroomOptionMeta: { fontSize: 10, color: COLORS.textSecondary, marginTop: 2 },
  navRow: { flexDirection: 'row', gap: 10, marginTop: 20 },
  navBack: { flex: 0.42 },
  navNext: { flex: 1 },
  langRow: { marginTop: 12 },
  langLabel: { color: COLORS.textSecondary, marginBottom: 6, fontFamily: 'OpenSans_600SemiBold' },
  langPills: { flexDirection: 'row', gap: 8 },
  langPill: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: RADIUS.button,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    backgroundColor: COLORS.surfaceSubtle,
    alignItems: 'center',
  },
  langPillActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.warmCream,
  },
  langPillText: { fontSize: 11, color: COLORS.textSecondary, fontFamily: 'OpenSans_600SemiBold' },
  langPillTextActive: { color: COLORS.primary },
  pressed: { opacity: 0.78 },
});

export default ReceptionistBuilderScreen;

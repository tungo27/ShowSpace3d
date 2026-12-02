import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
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
import { StatusChip } from '../components/ui/Chip';
import Viewport3DContainer from '../components/viewport/Viewport3DContainer';
import { GlassHUD, HUDText } from '../components/viewport/GlassHUD';
import Avatar3D from '../components/avatar/Avatar3D';
import AvatarModelViewer from '../components/avatar/AvatarModelViewer';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme';
import type {
  AvatarId,
  Receptionist,
  RootStackParamList,
  ScriptAction,
} from '../types';
import {
  ACTION_PRESETS,
  AVATAR_TEMPLATES,
  LANGUAGE_OPTIONS,
  OUTFIT_SWATCHES,
  STYLE_OPTIONS,
  VOICE_OPTIONS,
  createReceptionist,
  getAvatarTemplate,
  normalizeReceptionist,
} from '../data/receptionistAvatars';
import { speakText, stopSpeaking } from '../data/speech';
import { showAlert, showConfirm } from '../utils/alertHelper';
import { useReceptionist } from '../store/receptionistStore';
import { useShowroom } from '../store/showroomStore';

type IonIconName = React.ComponentProps<typeof Ionicons>['name'];

const STEP_LABELS = ['Avatar', 'Tính cách', 'Kịch bản', 'Gắn vào showroom'];

const STEPS: { id: number; eyebrow: string; title: string; subtitle: string }[] = [
  {
    id: 1,
    eyebrow: 'BƯỚC 1 / 4',
    title: 'Chọn avatar 3D',
    subtitle: 'Chạm để chọn mẫu, kéo để xoay xem trước và đổi màu trang phục theo nhận diện thương hiệu.',
  },
  {
    id: 2,
    eyebrow: 'BƯỚC 2 / 4',
    title: 'Thiết lập tính cách',
    subtitle: 'Đặt tên, chọn giọng nói, phong cách giao tiếp và ngôn ngữ tiếp tân sử dụng.',
  },
  {
    id: 3,
    eyebrow: 'BƯỚC 3 / 4',
    title: 'Viết kịch bản',
    subtitle: 'Soạn lời chào, câu hỏi thường gặp và bật các hành động đặc biệt như dẫn xem xe hay mở đặt lịch.',
  },
  {
    id: 4,
    eyebrow: 'BƯỚC 4 / 4',
    title: 'Preview & gắn vào showroom',
    subtitle: 'Nghe thử tiếp tân nói, kéo vị trí đứng trên sàn và xuất bản vào showroom.',
  },
];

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
  const [rotation, setRotation] = useState(20);
  const [speaking, setSpeaking] = useState(false);
  const [useRealModel, setUseRealModel] = useState(true);
  const [canvasWidth, setCanvasWidth] = useState(0);
  const [livePos, setLivePos] = useState<{ x: number; z: number } | null>(null);
  const latestDrag = useRef({ draft, canvasWidth });
  latestDrag.current = { draft, canvasWidth };

  const template = getAvatarTemplate(draft.avatarId);
  const floorWidth = Math.max(1, showroom.floorWidth);
  const floorDepth = Math.max(1, showroom.floorDepth);
  const isWide = width > 520;

  useEffect(() => () => stopSpeaking(), []);

  const patch = (value: Partial<Receptionist>) =>
    setDraft((prev) => ({ ...prev, ...value, updatedAt: new Date().toISOString() }));

  const handleSpeak = (text?: string) => {
    const content = (text ?? draft.greeting).trim();
    if (!content) {
      showAlert('Chưa có lời thoại', 'Hãy viết lời chào hoặc chọn câu mẫu trước khi nghe thử.');
      return;
    }
    stopSpeaking();
    setSpeaking(true);
    speakText(content, draft.voice, {
      onDone: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
  };

  const handleStop = () => {
    stopSpeaking();
    setSpeaking(false);
  };

  const chooseTemplate = (id: AvatarId) => {
    const item = getAvatarTemplate(id);
    patch({
      avatarId: id,
      outfit: { ...item.outfit },
      voice: item.voice,
      style: item.style,
      greeting: item.greeting,
      language: id === 'echo' ? 'en' : 'vi',
    });
    setRotation(18);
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
    if (step === 2 && draft.name.trim().length < 3) {
      showAlert('Chưa đủ thông tin', 'Tên tiếp tân cần ít nhất 3 ký tự.');
      return false;
    }
    if (step === 3 && draft.greeting.trim().length === 0) {
      showAlert('Chưa có lời chào', 'Hãy viết lời chào cho tiếp tân trước khi sang bước cuối.');
      return false;
    }
    return true;
  };

  const saveDraftOnly = () => {
    patch({ published: false });
    dispatch({ type: 'UPSERT', item: { ...draft, published: false } });
    showAlert('Đã lưu tiếp tân', `“${draft.name}” được lưu nháp. Bạn có thể quay lại chỉnh sửa bất kỳ lúc nào.`);
  };

  const publishReceptionist = () => {
    if (draft.name.trim().length < 3 || !draft.greeting.trim()) {
      showAlert('Chưa sẵn sàng xuất bản', 'Cần có tên (≥3 ký tự) và lời chào trước khi gắn vào showroom.');
      return;
    }
    const showroomId = draft.attachedToShowroomId ?? showroom.id;
    const next: Receptionist = {
      ...draft,
      attachedToShowroomId: showroomId,
      published: true,
      updatedAt: new Date().toISOString(),
    };
    dispatch({ type: 'UPSERT', item: next });
    showAlert(
      'Tiếp tân đã hoạt động',
      `“${next.name}” đã được gắn vào showroom và sẽ chào khách bằng giọng ${VOICE_OPTIONS.find((v) => v.id === next.voice)?.label ?? 'mặc định'}.`
    );
    navigation.goBack();
  };

  const deleteReceptionist = (item: Receptionist) => {
    showConfirm(
      'Xóa tiếp tân này?',
      `“${item.name}” sẽ bị xóa khỏi danh sách và không còn xuất hiện trong showroom.`,
      () => dispatch({ type: 'REMOVE', id: item.id }),
      'Xóa',
      true
    );
  };

  // PanResponder kéo vị trí tiếp tân trên sàn — dùng latest ref như ShowroomPlanner.
  const startRef = useRef({ x: 0, z: 0 });
  const dragResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 2 || Math.abs(g.dy) > 2,
      onPanResponderGrant: () => {
        const cur = latestDrag.current;
        startRef.current = cur.draft.position;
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
  const markerLeft = (shownPos.x / floorWidth) * Math.max(1, canvasWidth) - 25;
  const canvasHeight = Math.max(1, canvasWidth) * (floorDepth / floorWidth);
  const markerTop = (shownPos.z / floorDepth) * canvasHeight - 25;

  const showroomOptions = useMemo(() => {
    const options = [
      {
        id: showroom.id,
        label: showroom.productInfo.name || 'Showroom hiện tại',
        detail: 'Bản nháp đang chỉnh sửa',
      },
      ...published.map((item) => ({ id: item.id, label: item.name, detail: 'Showroom đã xuất bản' })),
    ];
    const seen = new Set<string>();
    return options.filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });
  }, [showroom.id, showroom.productInfo.name, published]);

  const currentStep = STEPS.find((item) => item.id === step) ?? STEPS[0];

  return (
    <View style={styles.root}>
      <View style={[styles.topBar, { paddingTop: insets.top + 6 }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Đóng trình tạo tiếp tân"
          onPress={() => navigation.canGoBack() ? navigation.goBack() : navigation.navigate('MainTabs', { screen: 'Showroom' })}
          style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
        >
          <Ionicons name="close" size={19} color={COLORS.textPrimary} />
        </Pressable>
        <View style={styles.topTitle}>
          <AppText variant="micro" style={styles.topEyebrow}>TIẾP TÂN ẢO 3D</AppText>
          <AppText variant="cardTitle" style={styles.topTitleText} numberOfLines={1}>
            {draft.name || 'Chưa đặt tên'}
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
            <AppText
              key={label}
              variant="micro"
              style={[styles.progressLabel, step === index + 1 && styles.progressLabelActive]}
              numberOfLines={1}
            >
              {index + 1}. {label}
            </AppText>
          ))}
        </View>
        <ProgressBar progress={(step / 4) * 100} height={6} color={COLORS.primary} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
      >
        <AppText variant="micro" style={styles.eyebrow}>{currentStep.eyebrow}</AppText>
        <AppText variant="section" style={styles.title}>{currentStep.title}</AppText>
        <AppText variant="caption" style={styles.subtitle}>{currentStep.subtitle}</AppText>

        {step === 1 ? (
          <>
            <View style={styles.avatarGrid}>
              {AVATAR_TEMPLATES.map((item) => {
                const active = draft.avatarId === item.id;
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
                    <View style={styles.avatarScene}>
                      <Avatar3D outfit={item.outfit} size={104} initialRotation={18} interactive={false} showWaveform={false} />
                    </View>
                    <View style={styles.avatarCardBody}>
                      <AppText variant="caption" style={styles.avatarName} numberOfLines={1}>{item.name}</AppText>
                      <AppText variant="micro" style={styles.avatarRole} numberOfLines={1}>{item.role}</AppText>
                      <View style={[styles.avatarBadge, { borderColor: active ? COLORS.primary : COLORS.border }]}>
                        <AppText variant="micro" style={[styles.avatarBadgeText, { color: active ? COLORS.primary : COLORS.textSecondary }]}>
                          {item.badge}
                        </AppText>
                      </View>
                    </View>
                    {active ? (
                      <View style={styles.selectedCheck}>
                        <Ionicons name="checkmark" size={12} color={COLORS.onPrimary} />
                      </View>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.stageCard}>
              <Viewport3DContainer height={isWide ? 300 : 246} showGrid gridOpacity={0.9} neon>
                <View style={styles.stageAvatar} pointerEvents="box-none">
                  {useRealModel ? (
                    <AvatarModelViewer
                      modelId={template.modelId}
                      outfit={draft.outfit}
                      height={isWide ? 280 : 226}
                      autoRotate={!speaking}
                      speaking={speaking}
                    />
                  ) : (
                    <Avatar3D
                      outfit={draft.outfit}
                      size={isWide ? 250 : 210}
                      initialRotation={rotation}
                      onRotationChange={setRotation}
                      speaking={speaking}
                      autoRotate={!speaking}
                    />
                  )}
                </View>
                <View style={styles.stageTop}>
                  <GlassHUD dark>
                    <View style={styles.tealDot} />
                    <HUDText style={styles.hudText}>MÔ HÌNH 3D • {template.name.toUpperCase()}</HUDText>
                  </GlassHUD>
                </View>
                <View style={styles.stageBottom}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setUseRealModel((value) => !value)}
                    style={({ pressed }) => [styles.stagePill, pressed && styles.pressed]}
                  >
                    <Ionicons name={useRealModel ? 'swap-horizontal-outline' : 'cube-outline'} size={13} color={COLORS.onPrimary} />
                    <AppText variant="micro" style={styles.stagePillText}>
                      {useRealModel ? 'Xem avatar View 3D' : 'Xem mô hình GLB'}
                    </AppText>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => handleSpeak()}
                    style={({ pressed }) => [styles.stagePillAccent, pressed && styles.pressed]}
                  >
                    <Ionicons name="volume-high-outline" size={13} color={COLORS.onPrimary} />
                    <AppText variant="micro" style={styles.stagePillText}>Nghe thử</AppText>
                  </Pressable>
                </View>
              </Viewport3DContainer>
              <AppText variant="micro" style={styles.stageHint}>
                Kéo trên mô hình để xoay 360° • chạm “Nghe thử” để tiếp tân nói bằng giọng đã chọn
              </AppText>
            </View>

            <View style={styles.card}>
              <AppText variant="cardTitle" style={styles.cardTitle}>Trang phục theo thương hiệu</AppText>
              <AppText variant="caption" style={styles.cardSub}>
                Màu áo, màu điểm nhấn và tên nhãn trên đồng phục.
              </AppText>
              <AppText variant="micro" style={styles.fieldLabel}>Màu áo chính</AppText>
              <View style={styles.swatchRow}>
                {OUTFIT_SWATCHES.map((color) => (
                  <Pressable
                    key={color}
                    accessibilityRole="button"
                    accessibilityLabel={`Chọn màu áo ${color}`}
                    onPress={() => patch({ outfit: { ...draft.outfit, primary: color } })}
                    style={({ pressed }) => [
                      styles.swatch,
                      { backgroundColor: color },
                      draft.outfit.primary === color && styles.swatchActive,
                      pressed && styles.pressed,
                    ]}
                  />
                ))}
              </View>
              <AppText variant="micro" style={styles.fieldLabel}>Màu điểm nhấn</AppText>
              <View style={styles.swatchRow}>
                {OUTFIT_SWATCHES.map((color) => (
                  <Pressable
                    key={color}
                    accessibilityRole="button"
                    accessibilityLabel={`Chọn màu nhấn ${color}`}
                    onPress={() => patch({ outfit: { ...draft.outfit, accent: color } })}
                    style={({ pressed }) => [
                      styles.swatch,
                      { backgroundColor: color },
                      draft.outfit.accent === color && styles.swatchActive,
                      pressed && styles.pressed,
                    ]}
                  />
                ))}
              </View>
              <TextField
                label="Tên nhãn trên đồng phục"
                value={draft.outfit.brandLabel}
                onChangeText={(value) => patch({ outfit: { ...draft.outfit, brandLabel: value } })}
                placeholder="vd: SHOWSPACE"
                maxLength={16}
                icon="shirt-outline"
              />
            </View>

            {receptionists.length > 0 ? (
              <View style={styles.card}>
                <AppText variant="cardTitle" style={styles.cardTitle}>Tiếp tân đã tạo ({receptionists.length})</AppText>
                {receptionists.map((item) => (
                  <View key={item.id} style={styles.managedRow}>
                    <View style={styles.managedThumb}>
                      <Avatar3D outfit={item.outfit} size={44} interactive={false} showWaveform={false} />
                    </View>
                    <View style={styles.managedInfo}>
                      <AppText variant="caption" style={styles.managedName} numberOfLines={1}>{item.name}</AppText>
                      <AppText variant="micro" style={styles.managedMeta} numberOfLines={1}>
                        {getAvatarTemplate(item.avatarId).role} • {item.published ? 'Đang gắn showroom' : 'Bản nháp'}
                      </AppText>
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Sửa ${item.name}`}
                      onPress={() => {
                        const found = normalizeReceptionist(item);
                        if (found) setDraft(found);
                        setStep(1);
                      }}
                      style={({ pressed }) => [styles.managedBtn, pressed && styles.pressed]}
                    >
                      <Ionicons name="create-outline" size={15} color={COLORS.primary} />
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Xóa ${item.name}`}
                      onPress={() => deleteReceptionist(item)}
                      style={({ pressed }) => [styles.managedBtn, styles.managedBtnDanger, pressed && styles.pressed]}
                    >
                      <Ionicons name="trash-outline" size={15} color={COLORS.error} />
                    </Pressable>
                  </View>
                ))}
                <AppButton
                  label="Tạo tiếp tân mới"
                  icon="add-circle-outline"
                  variant="secondary"
                  size="sm"
                  onPress={() => {
                    setDraft(createReceptionist('host'));
                    setStep(1);
                  }}
                  style={styles.newButton}
                />
              </View>
            ) : null}
          </>
        ) : null}

        {step === 2 ? (
          <>
            <View style={styles.card}>
              <TextField
                label="Tên tiếp tân"
                required
                value={draft.name}
                onChangeText={(value) => patch({ name: value })}
                placeholder="vd: Ngô Minh Tú"
                icon="person-outline"
                maxLength={28}
                helper="Tên sẽ hiển thị trên bảng tên trong showroom 3D."
              />
              <AppText variant="micro" style={styles.fieldLabel}>Phong cách giao tiếp</AppText>
              <View style={styles.styleGrid}>
                {STYLE_OPTIONS.map((item) => {
                  const active = draft.style === item.id;
                  return (
                    <Pressable
                      key={item.id}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      onPress={() => patch({ style: item.id })}
                      style={({ pressed }) => [styles.styleCard, active && styles.styleCardActive, pressed && styles.pressed]}
                    >
                      <Ionicons
                        name={active ? 'checkmark-circle' : 'ellipse-outline'}
                        size={15}
                        color={active ? COLORS.primary : COLORS.textSecondary}
                      />
                      <AppText variant="caption" style={[styles.styleLabel, active && styles.styleLabelActive]}>{item.label}</AppText>
                      <AppText variant="micro" style={styles.styleDetail} numberOfLines={2}>{item.detail}</AppText>
                    </Pressable>
                  );
                })}
              </View>
              <AppText variant="micro" style={styles.fieldLabel}>Ngôn ngữ</AppText>
              <View style={styles.chipRow}>
                {LANGUAGE_OPTIONS.map((item) => (
                  <Pressable
                    key={item.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: draft.language === item.id }}
                    onPress={() => patch({ language: item.id })}
                    style={({ pressed }) => [
                      styles.choiceChip,
                      draft.language === item.id && styles.choiceChipActive,
                      pressed && styles.pressed,
                    ]}
                  >
                    <AppText variant="caption" style={[styles.choiceChipText, draft.language === item.id && styles.choiceChipTextActive]}>
                      {item.label}
                    </AppText>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <AppText variant="cardTitle" style={styles.cardTitle}>Giọng nói (TTS thật)</AppText>
                <StatusChip label="THIẾT BỊ" tone="teal" icon="volume-high-outline" />
              </View>
              <AppText variant="caption" style={styles.cardSub}>
                Tiếp tân đọc to bằng công cụ chuyển giọng nói có sẵn trên điện thoại/trình duyệt.
              </AppText>
              {VOICE_OPTIONS.map((item) => {
                const active = draft.voice === item.id;
                return (
                  <View key={item.id} style={[styles.voiceRow, active && styles.voiceRowActive]}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      onPress={() => patch({ voice: item.id })}
                      style={styles.voiceMain}
                    >
                      <View style={[styles.radio, active && styles.radioActive]}>
                        {active ? <View style={styles.radioInner} /> : null}
                      </View>
                      <View style={styles.voiceInfo}>
                        <AppText variant="caption" style={styles.voiceLabel}>{item.label}</AppText>
                        <AppText variant="micro" style={styles.voiceDetail}>{item.detail}</AppText>
                      </View>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Nghe giọng ${item.label}`}
                      onPress={() => handleSpeak(item.sample)}
                      style={({ pressed }) => [styles.voicePlay, pressed && styles.pressed]}
                    >
                      <Ionicons name="play" size={13} color={COLORS.onPrimary} />
                    </Pressable>
                  </View>
                );
              })}
            </View>

            <View style={styles.personaPreview}>
              <View style={styles.personaAvatar}>
                <Avatar3D outfit={draft.outfit} size={82} interactive={false} showWaveform={false} />
              </View>
              <View style={styles.personaInfo}>
                <AppText variant="micro" style={styles.personaEyebrow}>XEM TRƯỚC TÍNH CÁCH</AppText>
                <AppText variant="cardTitle" style={styles.personaName} numberOfLines={1}>{draft.name || 'Chưa đặt tên'}</AppText>
                <AppText variant="caption" style={styles.personaMeta} numberOfLines={2}>
                  {template.role} • {STYLE_OPTIONS.find((item) => item.id === draft.style)?.label} •{' '}
                  {LANGUAGE_OPTIONS.find((item) => item.id === draft.language)?.label}
                </AppText>
              </View>
            </View>
          </>
        ) : null}

        {step === 3 ? (
          <>
            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <AppText variant="cardTitle" style={styles.cardTitle}>Lời chào đầu tiên</AppText>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => handleSpeak()}
                  style={({ pressed }) => [styles.speakSmall, pressed && styles.pressed]}
                >
                  <Ionicons name="volume-high-outline" size={13} color={COLORS.onPrimary} />
                  <AppText variant="micro" style={styles.speakSmallText}>Nghe</AppText>
                </Pressable>
              </View>
              <TextField
                value={draft.greeting}
                onChangeText={(value) => patch({ greeting: value })}
                placeholder={draft.language === 'en' ? 'Hello, welcome to our 3D showroom…' : 'vd: Xin chào, mời bạn tham quan showroom 3D…'}
                multiline
                numberOfLines={4}
                maxLength={400}
                counter={`${draft.greeting.length}/400`}
                helper="Đây là câu đầu tiên tiếp tân nói khi khách mở showroom."
              />
            </View>

            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <AppText variant="cardTitle" style={styles.cardTitle}>Câu hỏi thường gặp (FAQ)</AppText>
                <StatusChip label={`${draft.faq.length} CÂU`} tone="orange" icon="help-circle-outline" />
              </View>
              {draft.faq.map((item, index) => (
                <View key={item.id} style={styles.faqBlock}>
                  <View style={styles.faqHeader}>
                    <AppText variant="micro" style={styles.faqIndex}>CÂU {index + 1}</AppText>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Xóa câu hỏi"
                      onPress={() => removeFaq(item.id)}
                      style={({ pressed }) => [styles.faqDelete, pressed && styles.pressed]}
                    >
                      <Ionicons name="close-circle-outline" size={16} color={COLORS.error} />
                    </Pressable>
                  </View>
                  <TextField
                    label="Khách hỏi"
                    value={item.question}
                    onChangeText={(value) => updateFaq(item.id, 'question', value)}
                    placeholder="vd: Xe này có bảo hành mấy năm?"
                  />
                  <TextField
                    label="Tiếp tân trả lời"
                    value={item.answer}
                    onChangeText={(value) => updateFaq(item.id, 'answer', value)}
                    placeholder="vd: Xe được bảo hành 3 năm hoặc 100.000 km…"
                    multiline
                    numberOfLines={3}
                  />
                  {item.answer.trim() ? (
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => handleSpeak(item.answer)}
                      style={({ pressed }) => [styles.faqSpeak, pressed && styles.pressed]}
                    >
                      <Ionicons name="volume-low-outline" size={13} color={COLORS.tealDeep} />
                      <AppText variant="micro" style={styles.faqSpeakText}>Nghe câu trả lời</AppText>
                    </Pressable>
                  ) : null}
                </View>
              ))}
              <AppButton
                label="Thêm câu hỏi"
                icon="add-circle-outline"
                variant="secondary"
                size="sm"
                onPress={addFaq}
                style={styles.newButton}
              />
            </View>

            <View style={styles.card}>
              <AppText variant="cardTitle" style={styles.cardTitle}>Hành động đặc biệt</AppText>
              <AppText variant="caption" style={styles.cardSub}>
                Bật các hành động để tiếp tân dẫn khách xem xe, mở form đặt lịch hoặc gửi mã QR.
              </AppText>
              {ACTION_PRESETS.map((preset) => {
                const action = draft.actions.find((item) => item.id === preset.id) ?? preset;
                const icon: IonIconName =
                  action.type === 'tour' ? 'car-sport-outline'
                    : action.type === 'booking' ? 'calendar-outline'
                    : action.type === 'qr' ? 'qr-code-outline' : 'gift-outline';
                return (
                  <Pressable
                    key={action.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: action.enabled }}
                    onPress={() => toggleAction(action.id)}
                    style={({ pressed }) => [styles.actionRow, pressed && styles.pressed]}
                  >
                    <View style={[styles.actionIcon, action.enabled && styles.actionIconActive]}>
                      <Ionicons name={icon} size={16} color={action.enabled ? COLORS.onPrimary : COLORS.primary} />
                    </View>
                    <View style={styles.actionInfo}>
                      <AppText variant="caption" style={styles.actionLabel}>{action.label}</AppText>
                      <AppText variant="micro" style={styles.actionMeta}>
                        {action.enabled ? 'Đã bật — khách có thể chạm để dùng' : 'Chưa bật'}
                      </AppText>
                    </View>
                    <Ionicons
                      name={action.enabled ? 'checkbox' : 'square-outline'}
                      size={19}
                      color={action.enabled ? COLORS.primary : COLORS.textSecondary}
                    />
                  </Pressable>
                );
              })}
            </View>
          </>
        ) : null}

        {step === 4 ? (
          <>
            <View style={styles.stageCard}>
              <Viewport3DContainer height={isWide ? 310 : 262} showGrid gridOpacity={0.95} neon>
                <View style={styles.stageAvatar} pointerEvents="box-none">
                  <Avatar3D
                    outfit={draft.outfit}
                    size={isWide ? 252 : 216}
                    initialRotation={rotation}
                    onRotationChange={setRotation}
                    speaking={speaking}
                    autoRotate={!speaking}
                  />
                </View>
                <View style={styles.stageTop}>
                  <GlassHUD dark>
                    <View style={[styles.tealDot, speaking && styles.pulseDot]} />
                    <HUDText style={styles.hudText}>
                      {speaking ? 'ĐANG NÓI' : 'TIẾP TÂN SẴN SÀNG'}
                    </HUDText>
                  </GlassHUD>
                </View>
                <View style={styles.speechBubble}>
                  <AppText variant="caption" style={styles.speechText} numberOfLines={4}>
                    “{draft.greeting}”
                  </AppText>
                </View>
                <View style={styles.stageBottom}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => handleSpeak()}
                    style={({ pressed }) => [styles.stagePillAccent, pressed && styles.pressed]}
                  >
                    <Ionicons name="volume-high-outline" size={13} color={COLORS.onPrimary} />
                    <AppText variant="micro" style={styles.stagePillText}>Nghe lời chào</AppText>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    onPress={handleStop}
                    style={({ pressed }) => [styles.stagePill, pressed && styles.pressed]}
                  >
                    <Ionicons name="stop-outline" size={13} color={COLORS.onPrimary} />
                    <AppText variant="micro" style={styles.stagePillText}>Dừng</AppText>
                  </Pressable>
                </View>
              </Viewport3DContainer>
            </View>

            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <AppText variant="cardTitle" style={styles.cardTitle}>Vị trí đứng trong showroom</AppText>
                <StatusChip label={`X ${shownPos.x.toFixed(1)}m • Z ${shownPos.z.toFixed(1)}m`} tone="teal" icon="locate-outline" />
              </View>
              <AppText variant="caption" style={styles.cardSub}>
                Kéo biểu tượng tiếp tân trên sàn {floorWidth.toFixed(0)}m × {floorDepth.toFixed(0)}m để chọn vị trí đón khách.
              </AppText>
              <View
                style={[styles.floorCanvas, { height: canvasHeight || 190 }]}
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
                  {...dragResponder.panHandlers}
                  style={[styles.dragMarker, { left: markerLeft, top: markerTop }]}
                >
                  <Avatar3D outfit={draft.outfit} size={44} interactive={false} showWaveform={false} />
                </View>
              </View>
            </View>

            <View style={styles.card}>
              <AppText variant="cardTitle" style={styles.cardTitle}>Gắn vào showroom</AppText>
              <AppText variant="caption" style={styles.cardSub}>
                Chọn không gian sẽ hiển thị tiếp tân này cho khách xem qua mã QR.
              </AppText>
              {showroomOptions.map((option) => {
                const active = (draft.attachedToShowroomId ?? showroom.id) === option.id;
                return (
                  <Pressable
                    key={option.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => patch({ attachedToShowroomId: option.id })}
                    style={({ pressed }) => [styles.showroomOption, active && styles.showroomOptionActive, pressed && styles.pressed]}
                  >
                    <Ionicons name={active ? 'radio-button-on' : 'ellipse-outline'} size={16} color={active ? COLORS.primary : COLORS.textSecondary} />
                    <View style={styles.showroomOptionInfo}>
                      <AppText variant="caption" style={styles.showroomOptionName} numberOfLines={1}>{option.label}</AppText>
                      <AppText variant="micro" style={styles.showroomOptionMeta}>{option.detail}</AppText>
                    </View>
                  </Pressable>
                );
              })}
              <View style={styles.summaryBox}>
                <AppText variant="micro" style={styles.summaryLabel}>TÓM TẮT KỊCH BẢN</AppText>
                <AppText variant="caption" style={styles.summaryText} numberOfLines={3}>{draft.greeting}</AppText>
                <AppText variant="micro" style={styles.summaryMeta}>
                  {draft.faq.length} FAQ • {draft.actions.filter((item) => item.enabled).length} hành động •{' '}
                  {VOICE_OPTIONS.find((item) => item.id === draft.voice)?.label}
                </AppText>
              </View>
            </View>
          </>
        ) : null}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        {step > 1 ? (
          <AppButton
            label="Quay lại"
            icon="arrow-back-outline"
            variant="ghost"
            onPress={() => { handleStop(); setStep((value) => value - 1); }}
            style={styles.footerBack}
          />
        ) : (
          <AppButton
            label="Hủy"
            variant="ghost"
            onPress={() => navigation.canGoBack() ? navigation.goBack() : navigation.navigate('MainTabs', { screen: 'Showroom' })}
            style={styles.footerBack}
          />
        )}
        {step < 4 ? (
          <AppButton
            label="Tiếp theo"
            icon="arrow-forward-outline"
            iconPosition="right"
            onPress={() => { if (canGoNext()) setStep((value) => value + 1); }}
            style={styles.footerNext}
          />
        ) : (
          <AppButton
            label="Gắn & xuất bản"
            icon="checkmark-circle-outline"
            iconPosition="right"
            onPress={publishReceptionist}
            style={styles.footerNext}
          />
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  topBar: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: SPACING.screenPadding,
    paddingBottom: 10, backgroundColor: COLORS.surface, borderBottomWidth: 1,
    borderBottomColor: COLORS.borderAlt, zIndex: 5,
  },
  iconButton: {
    width: 38, height: 38, borderRadius: RADIUS.buttonSmall, borderWidth: 1,
    borderColor: COLORS.border, backgroundColor: COLORS.surfaceSubtle,
    alignItems: 'center', justifyContent: 'center',
  },
  topTitle: { flex: 1, alignItems: 'center', paddingHorizontal: 8 },
  topEyebrow: { fontSize: 8, letterSpacing: 1, color: COLORS.accent },
  topTitleText: { fontSize: 13.5, lineHeight: 18, marginTop: 2 },
  pressed: { opacity: 0.75 },
  progressWrap: { paddingHorizontal: SPACING.screenPadding, paddingTop: 10, backgroundColor: COLORS.surface },
  progressLabels: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  progressLabel: { fontSize: 7.5, color: COLORS.textSecondary, maxWidth: '24%' },
  progressLabelActive: { color: COLORS.primary, fontFamily: 'Inter_700Bold' },
  content: { padding: SPACING.screenPadding, paddingTop: 14 },
  eyebrow: { color: COLORS.primary, letterSpacing: 1 },
  title: { fontSize: 21, lineHeight: 27, marginTop: 2 },
  subtitle: { marginTop: 4, lineHeight: 16, color: COLORS.textSecondary },
  avatarGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  avatarCard: {
    width: '48.5%', minHeight: 184, borderRadius: RADIUS.card, overflow: 'hidden',
    backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.borderAlt,
    ...SHADOWS.cardStyle,
  },
  avatarCardActive: { borderColor: COLORS.primary, borderWidth: 2 },
  avatarScene: {
    height: 116, alignItems: 'center', justifyContent: 'flex-end',
    backgroundColor: COLORS.viewport3DDeep, borderBottomWidth: 1, borderBottomColor: COLORS.borderAlt,
  },
  avatarCardBody: { padding: 8 },
  avatarName: { fontSize: 12, fontFamily: 'Inter_700Bold', color: COLORS.textPrimary },
  avatarRole: { marginTop: 2, fontSize: 9, color: COLORS.textSecondary },
  avatarBadge: {
    alignSelf: 'flex-start', marginTop: 6, paddingHorizontal: 7, paddingVertical: 2,
    borderRadius: RADIUS.pill, borderWidth: 1,
  },
  avatarBadgeText: { fontSize: 8 },
  selectedCheck: {
    position: 'absolute', top: 7, right: 7, width: 20, height: 20, borderRadius: 10,
    backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center',
  },
  stageCard: { marginTop: 14 },
  stageAvatar: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  stageTop: { position: 'absolute', top: 10, left: 10, right: 10, flexDirection: 'row', justifyContent: 'space-between' },
  tealDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: COLORS.teal, marginRight: 5 },
  pulseDot: { backgroundColor: COLORS.accentLight },
  hudText: { fontSize: 8.5, letterSpacing: 0.4 },
  stageBottom: { position: 'absolute', left: 10, right: 10, bottom: 10, flexDirection: 'row', justifyContent: 'space-between', gap: 6 },
  stagePill: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 9, paddingVertical: 6,
    borderRadius: RADIUS.pill, backgroundColor: COLORS.viewportOverlay,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)',
  },
  stagePillAccent: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 9, paddingVertical: 6,
    borderRadius: RADIUS.pill, backgroundColor: COLORS.accent,
  },
  stagePillText: { marginLeft: 5, fontSize: 8.5, color: COLORS.onPrimary },
  stageHint: { marginTop: 6, fontSize: 9, lineHeight: 13, color: COLORS.textSecondary },
  speechBubble: {
    position: 'absolute', left: 12, right: 12, bottom: 52, padding: 10,
    borderRadius: RADIUS.button, backgroundColor: COLORS.glassDarkBg,
    borderWidth: 1, borderColor: COLORS.glassDarkBorder,
  },
  speechText: { color: COLORS.onPrimary, fontSize: 10, lineHeight: 15 },
  card: {
    marginTop: 14, padding: 13, borderRadius: RADIUS.card, backgroundColor: COLORS.surface,
    borderWidth: 1, borderColor: COLORS.borderAlt, ...SHADOWS.cardStyle,
  },
  cardTitle: { fontSize: 14, lineHeight: 19 },
  cardSub: { marginTop: 3, marginBottom: 8, fontSize: 10, lineHeight: 14, color: COLORS.textSecondary },
  cardHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  fieldLabel: { marginTop: 8, marginBottom: 6, fontSize: 9.5, color: COLORS.textSecondary, letterSpacing: 0.3 },
  swatchRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginBottom: 4 },
  swatch: { width: 27, height: 27, borderRadius: 9, borderWidth: 2, borderColor: 'transparent' },
  swatchActive: { borderColor: COLORS.primary, transform: [{ scale: 1.12 }] },
  managedRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: COLORS.borderAlt },
  managedThumb: { width: 46, height: 46, borderRadius: RADIUS.buttonSmall, backgroundColor: COLORS.viewport3DDeep, alignItems: 'center', justifyContent: 'center' },
  managedInfo: { flex: 1, paddingHorizontal: 8 },
  managedName: { fontSize: 11, fontFamily: 'Inter_600SemiBold' },
  managedMeta: { marginTop: 2, fontSize: 8.5, color: COLORS.textSecondary },
  managedBtn: { width: 32, height: 32, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.surfaceSubtle },
  managedBtnDanger: { backgroundColor: COLORS.errorContainer, marginLeft: 6 },
  newButton: { marginTop: 10 },
  styleGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  styleCard: {
    width: '48.5%', minHeight: 74, padding: 9, borderRadius: RADIUS.button,
    borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.surfaceSubtle,
  },
  styleCardActive: { borderColor: COLORS.primary, backgroundColor: COLORS.warmCream },
  styleLabel: { marginTop: 4, fontSize: 11, fontFamily: 'Inter_600SemiBold' },
  styleLabelActive: { color: COLORS.primary },
  styleDetail: { marginTop: 2, fontSize: 8.5, lineHeight: 12, color: COLORS.textSecondary },
  chipRow: { flexDirection: 'row', gap: 8 },
  choiceChip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: RADIUS.pill,
    borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.surfaceSubtle,
  },
  choiceChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  choiceChipText: { fontSize: 11, color: COLORS.textPrimary },
  choiceChipTextActive: { color: COLORS.onPrimary, fontFamily: 'Inter_600SemiBold' },
  voiceRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: COLORS.borderAlt },
  voiceRowActive: { backgroundColor: COLORS.warmCream, borderRadius: RADIUS.small },
  voiceMain: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4 },
  radio: { width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, borderColor: COLORS.textSecondary, alignItems: 'center', justifyContent: 'center', marginRight: 9 },
  radioActive: { borderColor: COLORS.primary },
  radioInner: { width: 9, height: 9, borderRadius: 5, backgroundColor: COLORS.primary },
  voiceInfo: { flex: 1 },
  voiceLabel: { fontSize: 11, fontFamily: 'Inter_600SemiBold' },
  voiceDetail: { marginTop: 2, fontSize: 8.5, color: COLORS.textSecondary },
  voicePlay: { width: 30, height: 30, borderRadius: 15, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  personaPreview: {
    flexDirection: 'row', alignItems: 'center', marginTop: 14, padding: 12,
    borderRadius: RADIUS.card, backgroundColor: COLORS.viewport3DBg, borderWidth: 1, borderColor: COLORS.neonTeal,
  },
  personaAvatar: { width: 82, height: 82, borderRadius: RADIUS.button, backgroundColor: COLORS.viewport3DDeep, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  personaInfo: { flex: 1 },
  personaEyebrow: { fontSize: 7.5, letterSpacing: 0.8, color: COLORS.accentLight },
  personaName: { marginTop: 3, fontSize: 14, color: COLORS.onPrimary },
  personaMeta: { marginTop: 3, fontSize: 9, color: 'rgba(255,255,255,0.76)' },
  speakSmall: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 9, paddingVertical: 5, borderRadius: RADIUS.pill, backgroundColor: COLORS.primary },
  speakSmallText: { marginLeft: 4, color: COLORS.onPrimary, fontSize: 9 },
  faqBlock: { paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: COLORS.borderAlt },
  faqHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  faqIndex: { fontSize: 8.5, letterSpacing: 0.6, color: COLORS.accent },
  faqDelete: { padding: 2 },
  faqSpeak: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', marginTop: 2 },
  faqSpeakText: { marginLeft: 4, fontSize: 9, color: COLORS.tealDeep },
  actionRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: COLORS.borderAlt },
  actionIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.surfaceSubtle, marginRight: 9 },
  actionIconActive: { backgroundColor: COLORS.primary },
  actionInfo: { flex: 1 },
  actionLabel: { fontSize: 11, fontFamily: 'Inter_600SemiBold' },
  actionMeta: { marginTop: 2, fontSize: 8.5, color: COLORS.textSecondary },
  floorCanvas: {
    marginTop: 6, width: '100%', borderRadius: RADIUS.card, overflow: 'hidden',
    backgroundColor: COLORS.viewport3DBg, borderWidth: 1, borderColor: COLORS.neonTeal,
  },
  floorGrid: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  gridV: { position: 'absolute', top: 0, bottom: 0, width: 1, backgroundColor: COLORS.viewport3DGrid },
  gridH: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: COLORS.viewport3DGrid },
  dragMarker: { position: 'absolute', width: 50, height: 50, borderRadius: 25, borderWidth: 2, borderColor: COLORS.teal, backgroundColor: COLORS.viewport3DDeep, alignItems: 'center', justifyContent: 'center' },
  showroomOption: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: COLORS.borderAlt },
  showroomOptionActive: { backgroundColor: COLORS.warmCream, borderRadius: RADIUS.small },
  showroomOptionInfo: { flex: 1, paddingLeft: 9 },
  showroomOptionName: { fontSize: 11, fontFamily: 'Inter_600SemiBold' },
  showroomOptionMeta: { marginTop: 2, fontSize: 8.5, color: COLORS.textSecondary },
  summaryBox: { marginTop: 12, padding: 10, borderRadius: RADIUS.button, backgroundColor: COLORS.surfaceSubtle },
  summaryLabel: { fontSize: 8, letterSpacing: 0.7, color: COLORS.accent },
  summaryText: { marginTop: 4, fontSize: 10.5, lineHeight: 15 },
  summaryMeta: { marginTop: 5, fontSize: 8.5, color: COLORS.textSecondary },
  footer: {
    flexDirection: 'row', gap: 8, paddingHorizontal: SPACING.screenPadding, paddingTop: 10,
    backgroundColor: COLORS.surface, borderTopWidth: 1, borderTopColor: COLORS.borderAlt,
  },
  footerBack: { flex: 1 },
  footerNext: { flex: 1.6 },
});

export default ReceptionistBuilderScreen;

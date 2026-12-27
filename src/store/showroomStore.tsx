import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from 'react';
import type {
  CapturedFrame,
  ColorTemperature,
  FloorMaterial,
  Model3DSource,
  FurnitureItem,
  LayoutOption,
  LightingConfig,
  ProductInfo,
  PublishedShowroom,
  PlacedProduct,
  Showroom,
  ShowroomTemplate,
} from '../types';
import { BUSINESS_NAME, createDraftShowroom, OWNER_NAME } from '../data/mockData';
import {
  clearDraftStorage,
  loadDraft,
  loadPublished,
  saveDraft,
  savePublished,
} from '../data/showroomDatabase';
import { slugify } from '../utils/format';
import { buildShowroomShareUrl } from '../utils/shareUrl';
import { normalizePublishedList, normalizeShowroom } from '../utils/normalizeShowroom';

type Action =
  | { type: 'HYDRATE'; draft: Showroom | null; published: PublishedShowroom[] }
  | { type: 'SET_SCAN'; capturedAngles: number }
  | { type: 'ADD_CAPTURED_FRAMES'; frames: CapturedFrame[] }
  | { type: 'RESET_SCAN' }
  | { type: 'SET_MODEL_URI'; uri: string; source: Model3DSource }
  | { type: 'SET_PROCESSING_STEP'; id: string; status: 'done' | 'running' | 'waiting'; progress: number }
  | { type: 'ADVANCE_PROCESSING' }
  | { type: 'COMPLETE_PROCESSING' }
  | { type: 'SET_TEMPLATE'; template: ShowroomTemplate }
  | { type: 'SET_LAYOUT'; layout: LayoutOption }
  | { type: 'TOGGLE_FURNITURE'; id: string }
  | { type: 'PLACE_ALL_FURNITURE' }
  | { type: 'REMOVE_ALL_FURNITURE' }
  | {
      type: 'SET_TRANSFORM';
      position?: Partial<Showroom['position']>;
      rotation?: number;
      scale?: number;
      floorOffset?: number;
    }
  | { type: 'SNAP_TO_FLOOR' }
  | { type: 'RESET_TRANSFORM' }
  | { type: 'UPDATE_PRODUCT_INFO'; patch: Partial<ProductInfo> }
  | { type: 'SET_LIGHTING'; patch: Partial<LightingConfig> }
  | { type: 'SET_FLOOR_MATERIAL'; material: FloorMaterial }
  | { type: 'SET_COVER_CAR'; id: string }
  | { type: 'ADD_PLACED_PRODUCT'; placement: PlacedProduct }
  | { type: 'UPDATE_PLACED_PRODUCT'; id: string; patch: Partial<PlacedProduct> }
  | { type: 'REMOVE_PLACED_PRODUCT'; id: string }
  | { type: 'REMOVE_PLACED_BY_PRODUCT'; productId: string }
  | { type: 'START_NEW_DRAFT' }
  | { type: 'PUBLISH' }
  | { type: 'RESET_DRAFT' };

export interface ShowroomState {
  showroom: Showroom;
  published: PublishedShowroom[];
  hydrated: boolean;
}

const initialState: ShowroomState = {
  showroom: createDraftShowroom(),
  published: [],
  hydrated: false,
};

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

const touch = (showroom: Showroom): Showroom => ({
  ...showroom,
  updatedAt: new Date().toISOString(),
});

const buildPublished = (showroom: Showroom): PublishedShowroom => {
  const shareSlug = slugify(showroom.productInfo.name) || showroom.id;
  const shareUrl = buildShowroomShareUrl(shareSlug);
  return {
    id: `pub-${Date.now()}`,
    sourceShowroomId: showroom.id,
    name: showroom.productInfo.name,
    price: showroom.productInfo.price,
    templateName: showroom.template?.name ?? BUSINESS_NAME,
    templateCategory: showroom.template?.category ?? 'industrial',
    floorMaterial: showroom.floorMaterial,
    lighting: showroom.lighting,
    shareUrl,
    qrPayload: shareUrl,
    publishedAt: new Date().toISOString(),
    segment: showroom.productInfo.segment,
    coverCarId: showroom.coverCarId,
    ownerName: OWNER_NAME,
    workshop: showroom.productInfo.workshop,
    snapshot: { ...showroom, status: 'published' },
  };
};

const reducer = (state: ShowroomState, action: Action): ShowroomState => {
  // Luôn cho phép chỉnh sửa qua đủ 10 bước để mọi nút chọn mẫu, bố cục, nội thất,
  // vị trí, thông tin và ánh sáng luôn hoạt động mượt ngay cả khi đã có showroom trước đó.
  switch (action.type) {
    case 'HYDRATE': {
      const defaults = createDraftShowroom();
      const normalizedDraft = action.draft ? normalizeShowroom(action.draft) : state.showroom;
      const existingPlaced = normalizedDraft.placedProducts ?? [];
      const existingPlacedIds = new Set(existingPlaced.map((item) => item.productId));
      const mergedPlaced =
        existingPlaced.length >= defaults.placedProducts.length
          ? existingPlaced
          : [
              ...existingPlaced,
              ...defaults.placedProducts.filter((item) => !existingPlacedIds.has(item.productId)),
            ];
      const hasAnyPlacedFurniture = (normalizedDraft.furniture ?? []).some((item) => item.isPlaced);
      const syncedFurniture = hasAnyPlacedFurniture
        ? normalizedDraft.furniture
        : (normalizedDraft.furniture ?? defaults.furniture).map((item) =>
            item.id === 'turntable-4m' ? { ...item, isPlaced: true } : item
          );
      const cleanedDraft: Showroom = {
        ...normalizedDraft,
        coverCarId: normalizedDraft.coverCarId || 'bmw-m8-2020',
        areaLimit: Math.max(100, normalizedDraft.areaLimit),
        floorWidth: Math.max(12, normalizedDraft.floorWidth),
        floorDepth: Math.max(8, normalizedDraft.floorDepth),
        furniture: syncedFurniture,
        placedProducts: mergedPlaced,
      };
      return {
        showroom: cleanedDraft,
        published: normalizePublishedList(action.published),
        hydrated: true,
      };
    }

    case 'SET_SCAN': {
      const captured = clamp(Math.round(action.capturedAngles), 0, state.showroom.scanData.totalAngles);
      const total = state.showroom.scanData.totalAngles;
      return {
        ...state,
        showroom: touch({
          ...state.showroom,
          scanData: {
            ...state.showroom.scanData,
            capturedAngles: captured,
            scanProgress: Math.round((captured / total) * 100),
          },
        }),
      };
    }

    case 'ADD_CAPTURED_FRAMES': {
      const total = state.showroom.scanData.totalAngles;
      const frames = (action.frames ?? []).filter(
        (frame) => !!frame && typeof frame.uri === 'string' && frame.uri.length > 0
      );
      if (frames.length === 0) return state;
      const roomLeft = Math.max(0, total - state.showroom.scanData.capturedAngles);
      const accepted = frames.slice(0, roomLeft);
      const captured = clamp(
        state.showroom.scanData.capturedAngles + accepted.length,
        0,
        total
      );
      return {
        ...state,
        showroom: touch({
          ...state.showroom,
          scanData: {
            ...state.showroom.scanData,
            capturedAngles: captured,
            scanProgress: Math.round((captured / total) * 100),
            capturedFrames: [...state.showroom.scanData.capturedFrames, ...accepted].slice(0, total),
          },
        }),
      };
    }

    case 'RESET_SCAN':
      return {
        ...state,
        showroom: touch({
          ...state.showroom,
          scanData: {
            ...state.showroom.scanData,
            capturedAngles: 0,
            scanProgress: 0,
            capturedFrames: [],
          },
        }),
      };

    case 'SET_MODEL_URI':
      return {
        ...state,
        showroom: touch({
          ...state.showroom,
          model3D: {
            ...state.showroom.model3D,
            modelUri: action.uri,
            modelSource: action.source,
          },
        }),
      };

    case 'SET_PROCESSING_STEP': {
      const steps = state.showroom.model3D.processingSteps.map((step) =>
        step.id === action.id
          ? { ...step, status: action.status, progress: clamp(action.progress, 0, 100) }
          : step
      );
      const allDone = steps.every((step) => step.status === 'done' || step.progress >= 100);
      return {
        ...state,
        showroom: touch({
          ...state.showroom,
          model3D: {
            ...state.showroom.model3D,
            processingSteps: steps,
            status: allDone ? 'ready' : 'processing',
          },
        }),
      };
    }

    case 'ADVANCE_PROCESSING': {
      const steps = [...state.showroom.model3D.processingSteps];
      const runningIndex = steps.findIndex((step) => step.status === 'running');
      let changed = false;

      if (runningIndex >= 0) {
        const running = steps[runningIndex];
        const nextProgress = Math.min(100, running.progress + 9);
        steps[runningIndex] = {
          ...running,
          progress: nextProgress,
          status: nextProgress >= 100 ? 'done' : 'running',
        };
        changed = true;
      }

      const nextWaitingIndex = steps.findIndex((step) => step.status === 'waiting');
      if (nextWaitingIndex >= 0 && (runningIndex < 0 || steps[runningIndex].status === 'done')) {
        steps[nextWaitingIndex] = { ...steps[nextWaitingIndex], status: 'running', progress: 6 };
        changed = true;
      }

      if (!changed) return state;

      const allDone = steps.every((step) => step.status === 'done');
      return {
        ...state,
        showroom: {
          ...state.showroom,
          model3D: {
            ...state.showroom.model3D,
            processingSteps: steps,
            status: allDone ? 'ready' : 'processing',
          },
        },
      };
    }

    case 'COMPLETE_PROCESSING':
      return {
        ...state,
        showroom: touch({
          ...state.showroom,
          model3D: {
            ...state.showroom.model3D,
            status: 'ready',
            processingSteps: state.showroom.model3D.processingSteps.map((step) => ({
              ...step,
              status: 'done',
              progress: 100,
            })),
          },
        }),
      };

    case 'SET_TEMPLATE':
      return {
        ...state,
        showroom: touch({ ...state.showroom, template: action.template }),
      };

    case 'SET_LAYOUT':
      return {
        ...state,
        showroom: touch({ ...state.showroom, layout: action.layout }),
      };

    case 'TOGGLE_FURNITURE': {
      const furniture: FurnitureItem[] = state.showroom.furniture.map((item) =>
        item.id === action.id ? { ...item, isPlaced: !item.isPlaced } : item
      );
      return {
        ...state,
        showroom: touch({ ...state.showroom, furniture }),
      };
    }

    case 'PLACE_ALL_FURNITURE':
      return {
        ...state,
        showroom: touch({
          ...state.showroom,
          furniture: state.showroom.furniture.map((item) => ({ ...item, isPlaced: true })),
        }),
      };

    case 'REMOVE_ALL_FURNITURE':
      return {
        ...state,
        showroom: touch({
          ...state.showroom,
          furniture: state.showroom.furniture.map((item) => ({ ...item, isPlaced: false })),
        }),
      };

    case 'SET_TRANSFORM': {
      const nextPosition = { ...state.showroom.position, ...action.position };
      return {
        ...state,
        showroom: touch({
          ...state.showroom,
          position: {
            x: clamp(nextPosition.x, -10, 10),
            y: clamp(nextPosition.y, -1, 5),
            z: clamp(nextPosition.z, -10, 10),
          },
          rotation:
            action.rotation === undefined
              ? state.showroom.rotation
              : clamp(Math.round(action.rotation), 0, 360),
          scale:
            action.scale === undefined ? state.showroom.scale : clamp(Math.round(action.scale), 50, 150),
          floorOffset:
            action.floorOffset === undefined
              ? state.showroom.floorOffset
              : clamp(Math.round(action.floorOffset), 0, 50),
        }),
      };
    }

    case 'SNAP_TO_FLOOR':
      return {
        ...state,
        showroom: touch({
          ...state.showroom,
          position: { ...state.showroom.position, y: 0 },
          floorOffset: 0,
        }),
      };

    case 'RESET_TRANSFORM':
      return {
        ...state,
        showroom: touch({
          ...state.showroom,
          position: { x: 0, y: 0.8, z: -0.6 },
          rotation: 45,
          scale: 100,
          floorOffset: 10,
        }),
      };

    case 'UPDATE_PRODUCT_INFO':
      return {
        ...state,
        showroom: touch({
          ...state.showroom,
          productInfo: { ...state.showroom.productInfo, ...action.patch },
        }),
      };

    case 'SET_LIGHTING':
      return {
        ...state,
        showroom: touch({
          ...state.showroom,
          lighting: { ...state.showroom.lighting, ...action.patch },
        }),
      };

    case 'SET_FLOOR_MATERIAL':
      return {
        ...state,
        showroom: touch({ ...state.showroom, floorMaterial: action.material }),
      };

    case 'SET_COVER_CAR':
      return {
        ...state,
        showroom: touch({ ...state.showroom, coverCarId: action.id }),
      };

    case 'ADD_PLACED_PRODUCT': {
      const { floorWidth, floorDepth } = state.showroom;
      const placement: PlacedProduct = {
        ...action.placement,
        x: clamp(action.placement.x, 0, floorWidth),
        z: clamp(action.placement.z, 0, floorDepth),
        rotation: clamp(action.placement.rotation, 0, 360),
        scale: clamp(action.placement.scale, 50, 150),
      };
      return {
        ...state,
        showroom: touch({
          ...state.showroom,
          placedProducts: [...state.showroom.placedProducts, placement],
        }),
      };
    }

    case 'UPDATE_PLACED_PRODUCT': {
      const { floorWidth, floorDepth } = state.showroom;
      return {
        ...state,
        showroom: touch({
          ...state.showroom,
          placedProducts: state.showroom.placedProducts.map((item) =>
            item.id === action.id
              ? {
                  ...item,
                  ...action.patch,
                  x: clamp(action.patch.x ?? item.x, 0, floorWidth),
                  z: clamp(action.patch.z ?? item.z, 0, floorDepth),
                  rotation: clamp(action.patch.rotation ?? item.rotation, 0, 360),
                  scale: clamp(action.patch.scale ?? item.scale, 50, 150),
                }
              : item
          ),
        }),
      };
    }

    case 'REMOVE_PLACED_PRODUCT':
      return {
        ...state,
        showroom: touch({
          ...state.showroom,
          placedProducts: state.showroom.placedProducts.filter((item) => item.id !== action.id),
        }),
      };

    case 'REMOVE_PLACED_BY_PRODUCT':
      return {
        ...state,
        showroom: touch({
          ...state.showroom,
          placedProducts: state.showroom.placedProducts.filter(
            (item) => item.productId !== action.productId
          ),
        }),
      };

    case 'START_NEW_DRAFT': {
      const now = new Date().toISOString();
      const baseName = state.showroom.name.replace(/\s*\(bản chỉnh sửa[^)]*\)$/i, '').trim();
      return {
        ...state,
        showroom: touch({
          ...state.showroom,
          id: `showroom-${Date.now()}`,
          name: `${baseName || 'Showroom'} (bản chỉnh sửa)`,
          status: 'draft',
          publishData: null,
          createdAt: now,
          updatedAt: now,
        }),
      };
    }

    case 'PUBLISH': {
      const publishedShowroom = buildPublished(state.showroom);
      const now = new Date().toISOString();
      return {
        ...state,
        published: [publishedShowroom, ...state.published],
        showroom: touch({
          ...state.showroom,
          status: 'published',
          name: state.showroom.productInfo.name,
          publishData: {
            qrCodeUrl: publishedShowroom.shareUrl,
            shareUrl: publishedShowroom.shareUrl,
            loadTime: '1.2s',
            fps: 60,
            fileSize: '8.5 MB',
            compressionRate: '78%',
            publishedAt: now,
          },
        }),
      };
    }

    case 'RESET_DRAFT':
      return {
        ...state,
        showroom: createDraftShowroom(),
      };

    default:
      return state;
  }
};

interface ShowroomContextValue extends ShowroomState {
  dispatch: React.Dispatch<Action>;
  resetDraft: () => void;
  lastSavedAt: string | null;
}

const ShowroomContext = createContext<ShowroomContextValue | null>(null);

export const ShowroomProvider = ({ children }: { children: ReactNode }) => {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [lastSavedAt, setLastSavedAt] = React.useState<string | null>(null);
  const hasHydrated = useRef(false);

  const persist = useCallback(async () => {
    try {
      await saveDraft(state.showroom);
      setLastSavedAt(new Date().toISOString());
    } catch (error) {
      console.error('[ShowroomProvider] Lỗi lưu bản nháp:', error);
    }
  }, [state.showroom]);

  const persistPublished = useCallback(async () => {
    try {
      await savePublished(state.published);
    } catch (error) {
      console.error('[ShowroomProvider] Lỗi lưu showroom đã xuất bản:', error);
    }
  }, [state.published]);

  useEffect(() => {
    let active = true;
    const hydrate = async () => {
      try {
        const [draft, published] = await Promise.all([loadDraft(), loadPublished()]);
        if (!active) return;
        dispatch({ type: 'HYDRATE', draft, published });
      } catch (error) {
        console.error('[ShowroomProvider] Lỗi khôi phục dữ liệu:', error);
        dispatch({ type: 'HYDRATE', draft: null, published: [] });
      } finally {
        hasHydrated.current = true;
      }
    };
    hydrate();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!state.hydrated || !hasHydrated.current) return;
    persist();
  }, [state.hydrated, state.showroom, persist]);

  useEffect(() => {
    if (!state.hydrated || !hasHydrated.current) return;
    persistPublished();
  }, [state.hydrated, state.published, persistPublished]);

  const resetDraft = useCallback(async () => {
    try {
      await clearDraftStorage();
    } catch (error) {
      console.error('[ShowroomProvider] Lỗi xoá bản nháp:', error);
    }
    dispatch({ type: 'RESET_DRAFT' });
    setLastSavedAt(null);
  }, []);

  const value = useMemo<ShowroomContextValue>(
    () => ({ ...state, dispatch, resetDraft, lastSavedAt }),
    [state, resetDraft, lastSavedAt]
  );

  return <ShowroomContext.Provider value={value}>{children}</ShowroomContext.Provider>;
};

export const useShowroom = (): ShowroomContextValue => {
  const context = useContext(ShowroomContext);
  if (!context) {
    throw new Error('useShowroom phải được dùng bên trong ShowroomProvider');
  }
  return context;
};

/* ==================== BUSINESS RULES ==================== */

/** Ô tô cần 48/60 góc (80%) — lớn hơn ngưỡng 40/50 của bản xe máy. */
export const SCAN_MIN_ANGLES = 48;

export const isScanComplete = (showroom: Showroom): boolean =>
  showroom.scanData.capturedAngles >= SCAN_MIN_ANGLES && showroom.scanData.scanProgress >= 80;

export const isProcessingComplete = (showroom: Showroom): boolean =>
  showroom.model3D.processingSteps.every((step) => step.status === 'done' || step.progress >= 100);

export const isProductInfoValid = (showroom: Showroom): boolean =>
  showroom.productInfo.name.trim().length >= 5 &&
  showroom.productInfo.price > 0 &&
  showroom.productInfo.segment.length >= 1;

export const isPublished = (showroom: Showroom): boolean =>
  showroom.status === 'published' && showroom.publishData !== null;

export const isStepComplete = (showroom: Showroom, step: number): boolean => {
  switch (step) {
    case 2:
      return isScanComplete(showroom);
    case 3:
      return isProcessingComplete(showroom);
    case 4:
      return showroom.template !== null;
    case 5:
      return showroom.layout !== null;
    case 6:
      return true;
    case 7:
      return showroom.scale >= 50 && showroom.scale <= 150;
    case 8:
      return isProductInfoValid(showroom);
    case 9:
      return showroom.lighting.luxIntensity > 0;
    case 10:
      return isPublished(showroom);
    default:
      return true;
  }
};

export const nextColorTemperature = (current: ColorTemperature): ColorTemperature => {
  if (current === 3200) return 5000;
  if (current === 5000) return 6500;
  return 3200;
};

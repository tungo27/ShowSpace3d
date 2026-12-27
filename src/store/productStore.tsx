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
import type { CapturedFrame, Product3D } from '../types';
import { createSeedProducts } from '../data/productCatalog';
import { loadProducts, saveProducts } from '../data/productDatabase';
import { normalizeProductList } from '../utils/normalizeProduct';

type Action =
  | { type: 'HYDRATE'; products: Product3D[] }
  | { type: 'ADD_PRODUCT'; product: Product3D }
  | { type: 'UPDATE_PRODUCT'; id: string; patch: Partial<Product3D> }
  | { type: 'ADD_FRAMES'; id: string; frames: CapturedFrame[] }
  | { type: 'REMOVE_PRODUCT'; id: string };

export interface ProductState {
  products: Product3D[];
  hydrated: boolean;
}

const initialState: ProductState = { products: [], hydrated: false };

const touch = (product: Product3D, patch: Partial<Product3D>): Product3D => ({
  ...product,
  ...patch,
  updatedAt: new Date().toISOString(),
});

const reducer = (state: ProductState, action: Action): ProductState => {
  switch (action.type) {
    case 'HYDRATE': {
      const normalized = normalizeProductList(action.products).filter(
        (item) => item.name.trim().length > 0 && item.name.trim() !== 'Sản phẩm chưa đặt tên'
      );
      const seeds = createSeedProducts();
      const existingIds = new Set(normalized.map((item) => item.id));
      const merged = [...normalized, ...seeds.filter((seed) => !existingIds.has(seed.id))];
      return {
        products: merged,
        hydrated: true,
      };
    }
    case 'ADD_PRODUCT':
      return { ...state, products: [action.product, ...state.products] };
    case 'UPDATE_PRODUCT':
      return {
        ...state,
        products: state.products.map((item) =>
          item.id === action.id ? touch(item, action.patch) : item
        ),
      };
    case 'ADD_FRAMES': {
      const frames = action.frames.filter((frame) => !!frame.uri);
      if (frames.length === 0) return state;
      return {
        ...state,
        products: state.products.map((item) =>
          item.id === action.id
            ? touch(item, {
                capturedFrames: [...item.capturedFrames, ...frames],
                status: 'processing',
              })
            : item
        ),
      };
    }
    case 'REMOVE_PRODUCT':
      return { ...state, products: state.products.filter((item) => item.id !== action.id) };
    default:
      return state;
  }
};

interface ProductContextValue extends ProductState {
  dispatch: React.Dispatch<Action>;
  findProduct: (id: string) => Product3D | undefined;
}

const ProductContext = createContext<ProductContextValue | null>(null);

export const ProductProvider = ({ children }: { children: ReactNode }) => {
  const [state, dispatch] = useReducer(reducer, initialState);
  const hydratedRef = useRef(false);

  useEffect(() => {
    let active = true;
    loadProducts()
      .then((stored) => {
        if (!active) return;
        dispatch({
          type: 'HYDRATE',
          products: stored !== null ? stored : createSeedProducts(),
        });
      })
      .catch((error) => {
        console.error('[ProductProvider] Lỗi khôi phục thư viện:', error);
        if (active) dispatch({ type: 'HYDRATE', products: createSeedProducts() });
      })
      .finally(() => {
        hydratedRef.current = true;
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!state.hydrated || !hydratedRef.current) return;
    void saveProducts(state.products);
  }, [state.products, state.hydrated]);

  const findProduct = useCallback(
    (id: string) => state.products.find((item) => item.id === id),
    [state.products]
  );

  const value = useMemo<ProductContextValue>(
    () => ({ ...state, dispatch, findProduct }),
    [state, findProduct]
  );

  return <ProductContext.Provider value={value}>{children}</ProductContext.Provider>;
};

export const useProducts = (): ProductContextValue => {
  const context = useContext(ProductContext);
  if (!context) throw new Error('useProducts phải được dùng bên trong ProductProvider');
  return context;
};

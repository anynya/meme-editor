import { create } from "zustand";

export type TextLayer = {
  id: string;
  kind: "text";
  text: string;
  color: string;
  fontSize: number;
  fontWeight: number;
  background?: string;
  align: "left" | "center" | "right";
  x: number;
  y: number;
};

export type StickerLayer = {
  id: string;
  kind: "sticker";
  emoji: string;
  label: string;
  size: number;
  x: number;
  y: number;
};

type MemeLayer = TextLayer | StickerLayer;

type MemeState = {
  prompt: string;
  background?: string;
  aiLoading: boolean;
  layers: MemeLayer[];
  selectedId: string | null;
  setPrompt: (value: string) => void;
  setBackground: (url?: string) => void;
  setAiLoading: (loading: boolean) => void;
  addText: (defaults?: Partial<TextLayer>) => void;
  addSticker: (sticker: Omit<StickerLayer, "id" | "x" | "y">) => void;
  updateLayer: (id: string, patch: Partial<MemeLayer>) => void;
  updateLayerPosition: (id: string, x: number, y: number) => void;
  removeLayer: (id: string) => void;
  selectLayer: (id: string | null) => void;
};

const randomId = () => crypto.randomUUID();

export const useMemeStore = create<MemeState>((set, get) => ({
  prompt: "可爱的猫咪在喝奶茶，漫画风格",
  background: undefined,
  aiLoading: false,
  layers: [
    {
      id: randomId(),
      kind: "text",
      text: "上班的我",
      color: "#ffffff",
      fontSize: 22,
      fontWeight: 800,
      align: "center",
      background: "#00000080",
      x: 24,
      y: 18
    }
  ],
  selectedId: null,
  setPrompt: (value) => set({ prompt: value }),
  setBackground: (url) => set({ background: url }),
  setAiLoading: (aiLoading) => set({ aiLoading }),
  addText: (defaults = {}) =>
    set((state) => ({
      layers: [
        ...state.layers,
        {
          id: randomId(),
          kind: "text",
          text: "新的文案",
          color: "#ffffff",
          fontSize: 20,
          fontWeight: 700,
          align: "center",
          x: 28,
          y: 28,
          ...defaults
        }
      ]
    })),
  addSticker: (sticker) =>
    set((state) => ({
      layers: [
        ...state.layers,
        {
          id: randomId(),
          kind: "sticker",
          x: 36,
          y: 36,
          ...sticker
        }
      ]
    })),
  updateLayer: (id, patch) =>
    set((state) => ({
      layers: state.layers.map((layer) =>
        layer.id === id ? { ...layer, ...patch } as MemeLayer : layer
      )
    })),
  updateLayerPosition: (id, x, y) =>
    set((state) => ({
      layers: state.layers.map((layer) =>
        layer.id === id ? { ...layer, x, y } : layer
      )
    })),
  removeLayer: (id) =>
    set((state) => ({
      layers: state.layers.filter((layer) => layer.id !== id),
      selectedId: state.selectedId === id ? null : state.selectedId
    })),
  selectLayer: (id) => set({ selectedId: id })
}));

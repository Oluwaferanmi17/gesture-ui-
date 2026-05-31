import { create } from 'zustand';
import type { GestureType, HandState } from '../gesture/gestureTypes';

interface GestureStore {
  handState: HandState | null;
  gesture: GestureType;
  cursorPosition: { x: number; y: number };
  isPinching: boolean;
  isMenuOpen: boolean;
  activePanel: 'media' | 'smarthome' | 'keyboard' | null;

  updateHandState: (state: HandState) => void;
  setActivePanel: (panel: GestureStore['activePanel']) => void;
}

export const useGestureStore = create<GestureStore>((set) => ({
  handState:      null,
  gesture:        'none',
  cursorPosition: { x: 0.5, y: 0.5 },
  isPinching:     false,
  isMenuOpen:     false,
  activePanel:    null,

  updateHandState: (state) => set({
    handState:      state,
    gesture:        state.gesture,
    cursorPosition: state.position,
    isPinching:     state.gesture === 'pinch',
    isMenuOpen:     state.gesture === 'open_palm',
  }),

  setActivePanel: (panel) => set({ activePanel: panel }),
}));

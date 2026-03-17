import {create} from 'zustand';

interface UIState {
  isLoading: boolean;
  toastMessage: string | null;
  toastType: 'success' | 'error' | 'info';
}

interface UIActions {
  setLoading: (loading: boolean) => void;
  showToast: (
    message: string,
    type?: 'success' | 'error' | 'info',
    durationMs?: number,
  ) => void;
  clearToast: () => void;
}

export const useUIStore = create<UIState & UIActions>((set, _get) => ({
  isLoading: false,
  toastMessage: null,
  toastType: 'info',

  setLoading: loading => set({isLoading: loading}),

  showToast: (message, type = 'info', durationMs = 3000) => {
    set({toastMessage: message, toastType: type});
    setTimeout(() => set({toastMessage: null}), durationMs);
  },

  clearToast: () => set({toastMessage: null}),
}));

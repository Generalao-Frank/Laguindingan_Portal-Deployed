import { create } from 'zustand';

const useUIStore = create((set) => ({
    appFullscreen: false,
    setAppFullscreen: (v) => set({ appFullscreen: v }),
    toggleAppFullscreen: () => set((s) => ({ appFullscreen: !s.appFullscreen })),
}));

export default useUIStore;

import { create } from 'zustand';
import type { Language } from '../types';

interface TimelineViewerState {
  language: Language;
  activeEventIndex: number;
  isAutoplay: boolean;
  isSearchOpen: boolean;
  searchQuery: string;
  searchResults: string[];
  isMediaViewerOpen: boolean;
  mediaViewerItems: { url: string; type: string; alt?: string }[];
  mediaViewerIndex: number;
  userInteracted: boolean;
  viewMode: 'timeline' | 'events' | 'departments';
  isKioskMode: boolean;
  setViewMode: (mode: 'timeline' | 'events' | 'departments') => void;
  toggleKioskMode: () => void;

  setLanguage: (lang: Language) => void;
  setActiveEvent: (index: number) => void;
  setAutoplay: (enabled: boolean) => void;
  setSearchOpen: (open: boolean) => void;
  setSearchQuery: (query: string) => void;
  setSearchResults: (ids: string[]) => void;
  openMediaViewer: (items: { url: string; type: string; alt?: string }[], index?: number) => void;
  closeMediaViewer: () => void;
  setMediaViewerIndex: (index: number) => void;
  markInteraction: () => void;
  resetInteraction: () => void;
}

export const useTimelineStore = create<TimelineViewerState>((set) => ({
  language: 'en',
  activeEventIndex: 0,
  isAutoplay: true,
  isSearchOpen: false,
  searchQuery: '',
  searchResults: [],
  isMediaViewerOpen: false,
  mediaViewerItems: [],
  mediaViewerIndex: 0,
  userInteracted: false,
  viewMode: 'timeline' as 'timeline' | 'events' | 'departments',
  isKioskMode: false,

  setViewMode: (mode) => set({ viewMode: mode, userInteracted: true }),

  toggleKioskMode: async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        set({ isKioskMode: true });
      } else {
        await document.exitFullscreen();
        set({ isKioskMode: false });
      }
    } catch {
      set((s) => ({ isKioskMode: !s.isKioskMode }));
    }
  },

  setLanguage: (lang) => set({ language: lang }),
  setActiveEvent: (index) => set({ activeEventIndex: index, userInteracted: true }),
  setAutoplay: (enabled) => set({ isAutoplay: enabled }),
  setSearchOpen: (open) => set({ isSearchOpen: open }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setSearchResults: (ids) => set({ searchResults: ids }),
  openMediaViewer: (items, index = 0) =>
    set({ isMediaViewerOpen: true, mediaViewerItems: items, mediaViewerIndex: index, userInteracted: true }),
  closeMediaViewer: () => set({ isMediaViewerOpen: false }),
  setMediaViewerIndex: (index) => set({ mediaViewerIndex: index }),
  markInteraction: () => set({ userInteracted: true, isAutoplay: false }),
  resetInteraction: () => set({ userInteracted: false }),
}));

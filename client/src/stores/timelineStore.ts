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
  mediaViewerItems: {
    url: string;
    type: string;
    alt?: string;
    mediaId?: string;
    clientDownloadable?: boolean;
    downloadName?: string;
  }[];
  mediaViewerIndex: number;
  userInteracted: boolean;
  viewMode: 'timeline' | 'events' | 'departments';
  isKioskMode: boolean;
  isCinemaMode: boolean;
  kioskAttract: boolean;
  filterYear: string;
  filterCategoryId: string;
  filterTagId: string;
  guidedTourActive: boolean;
  guidedTourStep: number;
  isPreviewMode: boolean;
  previewSlug: string | null;
  previewToken: string | null;
  mediaFeedbackEventId: string | null;
  mediaFeedbackMediaId: string | null;
  favoritesRevision: number;
  viewedRevision: number;

  setViewMode: (mode: 'timeline' | 'events' | 'departments') => void;
  toggleKioskMode: () => void;
  toggleCinemaMode: () => void;
  setKioskAttract: (enabled: boolean) => void;
  setFilterYear: (year: string) => void;
  setFilterCategoryId: (id: string) => void;
  setFilterTagId: (id: string) => void;
  clearFilters: () => void;
  startGuidedTour: () => void;
  stopGuidedTour: () => void;
  setGuidedTourStep: (step: number) => void;
  setPreviewMode: (slug: string, token: string | null, enabled: boolean) => void;
  bumpFavorites: () => void;
  bumpViewed: () => void;

  setLanguage: (lang: Language) => void;
  setActiveEvent: (index: number) => void;
  setAutoplay: (enabled: boolean) => void;
  setSearchOpen: (open: boolean) => void;
  setSearchQuery: (query: string) => void;
  setSearchResults: (ids: string[]) => void;
  openMediaViewer: (
    items: {
      url: string;
      type: string;
      alt?: string;
      mediaId?: string;
      clientDownloadable?: boolean;
      downloadName?: string;
    }[],
    index?: number,
    feedbackContext?: { eventId?: string; mediaId?: string }
  ) => void;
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
  isCinemaMode: false,
  kioskAttract: false,
  filterYear: '',
  filterCategoryId: '',
  filterTagId: '',
  guidedTourActive: false,
  guidedTourStep: 0,
  isPreviewMode: false,
  previewSlug: null,
  previewToken: null,
  mediaFeedbackEventId: null,
  mediaFeedbackMediaId: null,
  favoritesRevision: 0,
  viewedRevision: 0,

  setViewMode: (mode) => set({ viewMode: mode, userInteracted: true }),

  toggleCinemaMode: () => set((s) => ({ isCinemaMode: !s.isCinemaMode, userInteracted: true })),

  setKioskAttract: (enabled) => set({ kioskAttract: enabled }),

  startGuidedTour: () => set({ guidedTourActive: true, guidedTourStep: 0, viewMode: 'events', isAutoplay: false }),
  stopGuidedTour: () => set({ guidedTourActive: false, guidedTourStep: 0 }),
  setGuidedTourStep: (step) => set({ guidedTourStep: step }),

  setPreviewMode: (slug, token, enabled) =>
    set({ previewSlug: slug, previewToken: token, isPreviewMode: enabled }),

  bumpFavorites: () => set((s) => ({ favoritesRevision: s.favoritesRevision + 1 })),
  bumpViewed: () => set((s) => ({ viewedRevision: s.viewedRevision + 1 })),

  setFilterYear: (year) => set({ filterYear: year, activeEventIndex: 0, userInteracted: true }),
  setFilterCategoryId: (id) => set({ filterCategoryId: id, activeEventIndex: 0, userInteracted: true }),
  setFilterTagId: (id) => set({ filterTagId: id, activeEventIndex: 0, userInteracted: true }),
  clearFilters: () => set({ filterYear: '', filterCategoryId: '', filterTagId: '', activeEventIndex: 0 }),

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
  openMediaViewer: (items, index = 0, feedbackContext) =>
    set({
      isMediaViewerOpen: true,
      mediaViewerItems: items,
      mediaViewerIndex: index,
      userInteracted: true,
      mediaFeedbackEventId: feedbackContext?.eventId ?? null,
      mediaFeedbackMediaId: feedbackContext?.mediaId ?? null,
    }),
  closeMediaViewer: () => set({ isMediaViewerOpen: false }),
  setMediaViewerIndex: (index) => set({ mediaViewerIndex: index }),
  markInteraction: () => set({ userInteracted: true, isAutoplay: false }),
  resetInteraction: () => set({ userInteracted: false }),
}));

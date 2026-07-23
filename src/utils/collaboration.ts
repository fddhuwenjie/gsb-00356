import type { CollaborationState } from '@/types';

const STORAGE_KEY_PREFIX = 'slide-collaboration-';

export const generateSessionId = (): string => {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
};

export const getShareUrl = (sessionId: string): string => {
  const baseUrl = window.location.origin + window.location.pathname;
  return `${baseUrl}#/watch/${sessionId}`;
};

export const savePresentationState = (
  sessionId: string,
  currentSlide: number,
  currentFragment: number
): void => {
  const state: CollaborationState = {
    sessionId,
    currentSlide,
    currentFragment,
    timestamp: Date.now(),
  };
  localStorage.setItem(STORAGE_KEY_PREFIX + sessionId, JSON.stringify(state));
};

export const getPresentationState = (sessionId: string): CollaborationState | null => {
  const data = localStorage.getItem(STORAGE_KEY_PREFIX + sessionId);
  if (!data) return null;
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
};

export const subscribeToState = (
  sessionId: string,
  callback: (state: CollaborationState | null) => void
): (() => void) => {
  const handleStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY_PREFIX + sessionId) {
      if (e.newValue) {
        try {
          const state = JSON.parse(e.newValue);
          callback(state);
        } catch {
          callback(null);
        }
      } else {
        callback(null);
      }
    }
  };

  window.addEventListener('storage', handleStorage);

  const initialState = getPresentationState(sessionId);
  callback(initialState);

  return () => {
    window.removeEventListener('storage', handleStorage);
  };
};

export const clearSession = (sessionId: string): void => {
  localStorage.removeItem(STORAGE_KEY_PREFIX + sessionId);
};

import { useEffect, useCallback } from 'react';

interface KeyboardHandlers {
  onNext?: () => void;
  onPrev?: () => void;
  onEscape?: () => void;
  onToggleSpeakerView?: () => void;
  onToggleFullscreen?: () => void;
  onStartPresentation?: () => void;
}

export const useKeyboard = (
  handlers: KeyboardHandlers,
  enabled: boolean = true
): void => {
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!enabled) return;

      const {
        onNext,
        onPrev,
        onEscape,
        onToggleSpeakerView,
        onToggleFullscreen,
        onStartPresentation,
      } = handlers;

      if (e.key === 'F5' || (e.metaKey && e.key === 'Enter')) {
        e.preventDefault();
        onStartPresentation?.();
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        onEscape?.();
        return;
      }

      if (e.key === 's' || e.key === 'S') {
        e.preventDefault();
        onToggleSpeakerView?.();
        return;
      }

      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        onToggleFullscreen?.();
        return;
      }

      if (
        e.key === 'ArrowRight' ||
        e.key === 'ArrowDown' ||
        e.key === ' ' ||
        e.key === 'PageDown'
      ) {
        e.preventDefault();
        onNext?.();
        return;
      }

      if (
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowUp' ||
        e.key === 'PageUp'
      ) {
        e.preventDefault();
        onPrev?.();
        return;
      }
    },
    [handlers, enabled]
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);
};

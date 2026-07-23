import { useEffect, useRef, useCallback } from 'react';

interface TouchHandlers {
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  onPinch?: () => void;
}

export const useTouchGesture = (
  elementRef: React.RefObject<HTMLElement>,
  handlers: TouchHandlers,
  enabled: boolean = true
): void => {
  const touchStartX = useRef(0);
  const touchStartY = useRef(0);
  const initialDistance = useRef(0);

  const handleTouchStart = useCallback((e: TouchEvent) => {
    if (!enabled) return;
    if (e.touches.length === 1) {
      touchStartX.current = e.touches[0].clientX;
      touchStartY.current = e.touches[0].clientY;
    } else if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      initialDistance.current = Math.sqrt(dx * dx + dy * dy);
    }
  }, [enabled]);

  const handleTouchEnd = useCallback(
    (e: TouchEvent) => {
      if (!enabled) return;

      const { onSwipeLeft, onSwipeRight, onPinch } = handlers;

      if (e.changedTouches.length === 1 && initialDistance.current === 0) {
        const touchEndX = e.changedTouches[0].clientX;
        const touchEndY = e.changedTouches[0].clientY;
        const diffX = touchStartX.current - touchEndX;
        const diffY = touchStartY.current - touchEndY;

        if (Math.abs(diffX) > Math.abs(diffY) && Math.abs(diffX) > 50) {
          if (diffX > 0) {
            onSwipeLeft?.();
          } else {
            onSwipeRight?.();
          }
        }
      } else if (e.touches.length === 0 && initialDistance.current > 0) {
        initialDistance.current = 0;
        onPinch?.();
      }
    },
    [handlers, enabled]
  );

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    element.addEventListener('touchstart', handleTouchStart);
    element.addEventListener('touchend', handleTouchEnd);

    return () => {
      element.removeEventListener('touchstart', handleTouchStart);
      element.removeEventListener('touchend', handleTouchEnd);
    };
  }, [elementRef, handleTouchStart, handleTouchEnd]);
};

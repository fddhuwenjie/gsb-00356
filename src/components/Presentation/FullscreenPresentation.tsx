import { useCallback, useRef, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { SlideRenderer } from '../Preview/SlideRenderer';
import { DrawingCanvas } from './DrawingCanvas';
import { useAppStore } from '@/store';
import { useKeyboard } from '@/hooks/useKeyboard';
import { useTouchGesture } from '@/hooks/useTouchGesture';
import {
  subscribeToState,
  savePresentationState,
} from '@/utils/collaboration';

export const FullscreenPresentation = () => {
  const navigate = useNavigate();
  const { sessionId } = useParams<{ sessionId: string }>();
  const containerRef = useRef<HTMLDivElement>(null);

  const parsedData = useAppStore((state) => state.parsedData);
  const config = useAppStore((state) => state.config);
  const presentationState = useAppStore((state) => state.presentationState);
  const nextSlide = useAppStore((state) => state.nextSlide);
  const prevSlide = useAppStore((state) => state.prevSlide);
  const nextFragment = useAppStore((state) => state.nextFragment);
  const prevFragment = useAppStore((state) => state.prevFragment);
  const setCurrentSlide = useAppStore((state) => state.setCurrentSlide);
  const setIsFullscreen = useAppStore((state) => state.setIsFullscreen);
  const isDrawingMode = useAppStore((state) => state.drawing.isDrawingMode);
  const clearAnnotations = useAppStore((state) => state.clearAnnotations);
  const setDrawingMode = useAppStore((state) => state.setDrawingMode);

  const isWatchMode = !!sessionId;

  useEffect(() => {
    if (isWatchMode && sessionId) {
      const unsubscribe = subscribeToState(sessionId, (state) => {
        if (state) {
          setCurrentSlide(state.currentSlide);
        }
      });
      return unsubscribe;
    }
  }, [isWatchMode, sessionId, setCurrentSlide]);

  useEffect(() => {
    if (!isWatchMode && sessionId) {
      savePresentationState(
        sessionId,
        presentationState.currentSlide,
        presentationState.currentFragment
      );
    }
  }, [
    isWatchMode,
    sessionId,
    presentationState.currentSlide,
    presentationState.currentFragment,
  ]);

  const handleNext = useCallback(() => {
    if (isWatchMode || isDrawingMode) return;
    const hasMoreFragments = nextFragment();
    if (!hasMoreFragments) {
      nextSlide();
    }
  }, [isWatchMode, isDrawingMode, nextFragment, nextSlide]);

  const handlePrev = useCallback(() => {
    if (isWatchMode || isDrawingMode) return;
    const hasPrevFragments = prevFragment();
    if (!hasPrevFragments) {
      prevSlide();
    }
  }, [isWatchMode, isDrawingMode, prevFragment, prevSlide]);

  const handleEscape = useCallback(() => {
    navigate('/');
    setIsFullscreen(false);
    setDrawingMode(false);
    if (document.fullscreenElement) {
      document.exitFullscreen();
    }
  }, [navigate, setIsFullscreen, setDrawingMode]);

  const handleToggleFullscreen = useCallback(async () => {
    if (!document.fullscreenElement) {
      await containerRef.current?.requestFullscreen();
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen();
      setIsFullscreen(false);
    }
  }, [setIsFullscreen]);

  useKeyboard(
    {
      onNext: handleNext,
      onPrev: handlePrev,
      onEscape: handleEscape,
      onToggleFullscreen: handleToggleFullscreen,
    },
    true
  );

  useTouchGesture(
    containerRef,
    {
      onSwipeLeft: handleNext,
      onSwipeRight: handlePrev,
      onPinch: handleEscape,
    },
    true
  );

  useEffect(() => {
    const enterFullscreen = async () => {
      if (containerRef.current && !document.fullscreenElement) {
        try {
          await containerRef.current.requestFullscreen();
          setIsFullscreen(true);
        } catch {
          // ignore
        }
      }
    };
    enterFullscreen();

    return () => {
      setDrawingMode(false);
    };
  }, [setIsFullscreen, setDrawingMode]);

  if (!parsedData || parsedData.slides.length === 0) {
    return (
      <div className="w-screen h-screen bg-gray-900 flex items-center justify-center">
        <p className="text-gray-400">没有幻灯片内容</p>
      </div>
    );
  }

  const currentSlide = parsedData.slides[presentationState.currentSlide];
  const progress = ((presentationState.currentSlide + 1) / parsedData.slides.length) * 100;

  return (
    <div
      ref={containerRef}
      className="w-screen h-screen overflow-hidden relative"
      data-theme={config.theme}
    >
      <div
        className="absolute top-0 left-0 h-1 bg-gradient-to-r from-blue-500 to-purple-500 z-50 transition-all duration-300"
        style={{ width: `${progress}%` }}
      />

      <SlideRenderer
        slide={currentSlide}
        currentFragment={presentationState.currentFragment}
        transition={config.transition}
        aspectRatio={config.aspectRatio}
      />

      <DrawingCanvas
        slideIndex={presentationState.currentSlide}
        visible={true}
        containerRef={containerRef}
      />

      <div className="absolute bottom-6 right-6 flex items-center gap-2 text-white/60 text-sm bg-black/30 px-3 py-1.5 rounded-full backdrop-blur-sm">
        <span>
          {presentationState.currentSlide + 1} / {parsedData.slides.length}
        </span>
      </div>

      {isWatchMode && (
        <div className="absolute top-4 left-4 bg-blue-600 text-white text-sm px-3 py-1.5 rounded-full">
          观看模式
        </div>
      )}
    </div>
  );
};

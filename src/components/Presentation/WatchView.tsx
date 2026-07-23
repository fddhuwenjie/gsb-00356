import { useCallback, useRef, useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { SlideRenderer } from '../Preview/SlideRenderer';
import { useAppStore } from '@/store';
import { subscribeToState } from '@/utils/collaboration';
import type { CollaborationState } from '@/types';

export const WatchView = () => {
  const navigate = useNavigate();
  const { sessionId } = useParams<{ sessionId: string }>();
  const containerRef = useRef<HTMLDivElement>(null);

  const parsedData = useAppStore((state) => state.parsedData);
  const config = useAppStore((state) => state.config);
  const setCurrentSlide = useAppStore((state) => state.setCurrentSlide);
  const [remoteState, setRemoteState] = useState<CollaborationState | null>(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!sessionId) {
      navigate('/');
      return;
    }

    const unsubscribe = subscribeToState(sessionId, (state) => {
      setRemoteState(state);
      setConnected(!!state);
      if (state) {
        setCurrentSlide(state.currentSlide);
      }
    });

    return unsubscribe;
  }, [sessionId, navigate, setCurrentSlide]);

  const handleEscape = useCallback(() => {
    navigate('/');
  }, [navigate]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleEscape();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleEscape]);

  if (!parsedData || parsedData.slides.length === 0) {
    return (
      <div className="w-screen h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-400 text-lg mb-2">没有幻灯片内容</p>
          <p className="text-gray-500 text-sm">请先在编辑器中创建幻灯片</p>
        </div>
      </div>
    );
  }

  const displaySlideIndex = remoteState?.currentSlide ?? 0;
  const currentSlide = parsedData.slides[displaySlideIndex];
  const progress = ((displaySlideIndex + 1) / parsedData.slides.length) * 100;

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
        currentFragment={remoteState?.currentFragment ?? -1}
        transition={config.transition}
        aspectRatio={config.aspectRatio}
      />

      <div className="absolute top-4 left-4 flex items-center gap-2">
        <div
          className={`w-2 h-2 rounded-full ${
            connected ? 'bg-green-500 animate-pulse' : 'bg-red-500'
          }`}
        />
        <span className="text-white/70 text-sm bg-black/30 px-3 py-1 rounded-full backdrop-blur-sm">
          {connected ? '实时同步中' : '等待连接...'}
        </span>
      </div>

      <div className="absolute bottom-6 right-6 flex items-center gap-2 text-white/60 text-sm bg-black/30 px-3 py-1.5 rounded-full backdrop-blur-sm">
        <span>
          {displaySlideIndex + 1} / {parsedData.slides.length}
        </span>
      </div>

      <button
        onClick={handleEscape}
        className="absolute top-4 right-4 text-white/70 hover:text-white text-sm bg-black/30 hover:bg-black/50 px-4 py-2 rounded-full backdrop-blur-sm transition-colors"
      >
        退出观看
      </button>
    </div>
  );
};

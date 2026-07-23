import { useCallback } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { SlideRenderer } from './SlideRenderer';
import { useAppStore } from '@/store';
import type { Slide } from '@/types';

interface SlidePreviewProps {
  slides: Slide[];
  currentSlide: number;
  currentFragment: number;
  onSlideChange: (index: number) => void;
  theme: string;
}

export const SlidePreview = ({
  slides,
  currentSlide,
  currentFragment,
  onSlideChange,
  theme,
}: SlidePreviewProps) => {
  const config = useAppStore((state) => state.config);

  const handlePrev = useCallback(() => {
    if (currentSlide > 0) {
      onSlideChange(currentSlide - 1);
    }
  }, [currentSlide, onSlideChange]);

  const handleNext = useCallback(() => {
    if (currentSlide < slides.length - 1) {
      onSlideChange(currentSlide + 1);
    }
  }, [currentSlide, slides.length, onSlideChange]);

  const aspectRatioStyle =
    config.aspectRatio === '4:3' ? 'aspect-[4/3]' : 'aspect-video';

  return (
    <div className="h-full flex flex-col bg-gray-100 dark:bg-gray-800">
      <div className="flex items-center justify-between px-4 py-2 bg-white dark:bg-gray-700 border-b border-gray-200 dark:border-gray-600">
        <span className="text-sm text-gray-600 dark:text-gray-300 font-medium">
          实时预览
        </span>
        <span className="text-xs text-gray-500 dark:text-gray-400">
          {currentSlide + 1} / {slides.length}
        </span>
      </div>

      <div className="flex-1 flex items-center justify-center p-4 overflow-auto">
        <div
          className={`relative w-full max-w-4xl ${aspectRatioStyle} rounded-lg overflow-hidden shadow-2xl`}
          data-theme={theme}
        >
          <SlideRenderer
            slide={slides[currentSlide] || null}
            currentFragment={currentFragment}
            transition={config.transition}
            aspectRatio={config.aspectRatio}
          />

          <button
            onClick={handlePrev}
            disabled={currentSlide === 0}
            className="absolute left-2 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center rounded-full bg-black/30 hover:bg-black/50 text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>

          <button
            onClick={handleNext}
            disabled={currentSlide === slides.length - 1}
            className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center rounded-full bg-black/30 hover:bg-black/50 text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </div>
      </div>

      <div className="px-4 py-3 bg-white dark:bg-gray-700 border-t border-gray-200 dark:border-gray-600">
        <div className="flex gap-2 overflow-x-auto">
          {slides.map((slide, index) => (
            <button
              key={slide.id}
              onClick={() => onSlideChange(index)}
              className={`flex-shrink-0 w-24 h-16 rounded overflow-hidden border-2 transition-all ${
                index === currentSlide
                  ? 'border-blue-500 shadow-lg'
                  : 'border-transparent opacity-60 hover:opacity-100'
              }`}
            >
              <div
                className="w-full h-full scale-[0.15] origin-top-left"
                style={{
                  width: '666%',
                  height: '666%',
                  background: 'var(--slide-bg)',
                }}
                data-theme={theme}
              >
                <div
                  className="slide-content p-4 text-[0.12rem] w-full h-full overflow-hidden"
                  dangerouslySetInnerHTML={{
                    __html: slide.html.replace(
                      /class="fragment[^"]*"/g,
                      'class="fragment"'
                    ),
                  }}
                />
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

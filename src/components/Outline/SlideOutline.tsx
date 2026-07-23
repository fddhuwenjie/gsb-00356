import { useState, useRef, useCallback } from 'react';
import { GripVertical, FileText, ChevronRight } from 'lucide-react';
import { useAppStore } from '@/store';
import type { Slide } from '@/types';

interface SlideOutlineProps {
  slides: Slide[];
  currentSlide: number;
  onSlideClick: (index: number) => void;
}

export const SlideOutline = ({
  slides,
  currentSlide,
  onSlideClick,
}: SlideOutlineProps) => {
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const dragRef = useRef<{ startY: number; startIndex: number } | null>(null);

  const reorderSlides = useAppStore((state) => state.reorderSlides);
  const outlineVisible = useAppStore((state) => state.outlineVisible);
  const toggleOutline = useAppStore((state) => state.toggleOutline);

  const handleDragStart = useCallback(
    (e: React.DragEvent, index: number) => {
      setDraggedIndex(index);
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', index.toString());
    },
    []
  );

  const handleDragOver = useCallback(
    (e: React.DragEvent, index: number) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      if (draggedIndex === null || draggedIndex === index) return;
      setDragOverIndex(index);
    },
    [draggedIndex]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent, toIndex: number) => {
      e.preventDefault();
      if (draggedIndex === null || draggedIndex === toIndex) {
        setDraggedIndex(null);
        setDragOverIndex(null);
        return;
      }

      reorderSlides(draggedIndex, toIndex);
      setDraggedIndex(null);
      setDragOverIndex(null);
    },
    [draggedIndex, reorderSlides]
  );

  const handleDragEnd = useCallback(() => {
    setDraggedIndex(null);
    setDragOverIndex(null);
  }, []);

  if (!outlineVisible) {
    return (
      <button
        onClick={toggleOutline}
        className="absolute left-0 top-1/2 -translate-y-1/2 bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white p-2 rounded-r-lg transition-all z-30"
        title="显示大纲"
      >
        <ChevronRight className="w-4 h-4" />
      </button>
    );
  }

  return (
    <div className="w-64 bg-gray-800 border-r border-gray-700 flex flex-col h-full">
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-700">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-blue-500" />
          <span className="text-sm font-medium text-white">幻灯片大纲</span>
        </div>
        <button
          onClick={toggleOutline}
          className="p-1 text-gray-400 hover:text-white hover:bg-gray-700 rounded transition-colors"
          title="隐藏大纲"
        >
          <ChevronRight className="w-4 h-4 rotate-180" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {slides.map((slide, index) => {
          const isActive = index === currentSlide;
          const isDragging = draggedIndex === index;
          const isDragOver = dragOverIndex === index;

          return (
            <div
              key={slide.id}
              draggable
              onDragStart={(e) => handleDragStart(e, index)}
              onDragOver={(e) => handleDragOver(e, index)}
              onDrop={(e) => handleDrop(e, index)}
              onDragEnd={handleDragEnd}
              onClick={() => onSlideClick(index)}
              className={`group flex items-center gap-2 px-3 py-2.5 rounded-lg cursor-pointer transition-all ${
                isActive
                  ? 'bg-blue-600 text-white'
                  : isDragging
                    ? 'opacity-50 bg-gray-700'
                    : isDragOver
                      ? 'bg-blue-900/50 border-2 border-dashed border-blue-500'
                      : 'hover:bg-gray-700 text-gray-300 hover:text-white'
              }`}
            >
              <div
                className="flex-shrink-0 text-gray-500 group-hover:text-gray-300 cursor-grab active:cursor-grabbing"
                onMouseDown={(e) => e.stopPropagation()}
              >
                <GripVertical className="w-4 h-4" />
              </div>

              <div
                className={`w-6 h-6 rounded flex items-center justify-center text-xs font-medium flex-shrink-0 ${
                  isActive ? 'bg-white/20' : 'bg-gray-700 text-gray-400'
                }`}
              >
                {index + 1}
              </div>

              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium truncate">{slide.title}</div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="px-4 py-2 border-t border-gray-700 text-xs text-gray-500">
        拖拽调整顺序 · 点击跳转
      </div>
    </div>
  );
};

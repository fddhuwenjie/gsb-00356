import { useRef, useEffect, useCallback, useState } from 'react';
import { useAppStore } from '@/store';
import type { DrawingPath } from '@/types';

interface DrawingCanvasProps {
  slideIndex: number;
  visible: boolean;
  containerRef: React.RefObject<HTMLDivElement>;
}

export const DrawingCanvas = ({
  slideIndex,
  visible,
  containerRef,
}: DrawingCanvasProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentPath, setCurrentPath] = useState<{ x: number; y: number }[]>([]);

  const isDrawingMode = useAppStore((state) => state.drawing.isDrawingMode);
  const annotations = useAppStore((state) => state.drawing.annotations);
  const addAnnotationPath = useAppStore((state) => state.addAnnotationPath);
  const clearAnnotations = useAppStore((state) => state.clearAnnotations);
  const setDrawingMode = useAppStore((state) => state.setDrawingMode);

  const currentAnnotation = annotations.find((a) => a.slideIndex === slideIndex);

  const resizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const rect = container.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;

    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    canvas.style.width = `${rect.width}px`;
    canvas.style.height = `${rect.height}px`;

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.scale(dpr, dpr);
    }
  }, [containerRef]);

  const redrawAll = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    ctx.clearRect(0, 0, rect.width, rect.height);

    if (currentAnnotation) {
      currentAnnotation.paths.forEach((path) => {
        drawPath(ctx, path, rect.width, rect.height);
      });
    }

    if (currentPath.length > 1) {
      const tempPath: DrawingPath = {
        points: currentPath,
        color: '#ef4444',
        width: 3,
      };
      drawPath(ctx, tempPath, rect.width, rect.height);
    }
  }, [currentAnnotation, currentPath]);

  const drawPath = (
    ctx: CanvasRenderingContext2D,
    path: DrawingPath,
    width: number,
    height: number
  ) => {
    if (path.points.length < 2) return;

    ctx.beginPath();
    ctx.strokeStyle = path.color;
    ctx.lineWidth = path.width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const firstPoint = path.points[0];
    ctx.moveTo(firstPoint.x * width, firstPoint.y * height);

    for (let i = 1; i < path.points.length; i++) {
      const point = path.points[i];
      ctx.lineTo(point.x * width, point.y * height);
    }

    ctx.stroke();
  };

  const getRelativePosition = useCallback(
    (e: MouseEvent | TouchEvent) => {
      const canvas = canvasRef.current;
      if (!canvas) return { x: 0, y: 0 };

      const rect = canvas.getBoundingClientRect();
      let clientX: number, clientY: number;

      if ('touches' in e) {
        clientX = e.touches[0].clientX;
        clientY = e.touches[0].clientY;
      } else {
        clientX = e.clientX;
        clientY = e.clientY;
      }

      return {
        x: (clientX - rect.left) / rect.width,
        y: (clientY - rect.top) / rect.height,
      };
    },
    []
  );

  const handleMouseDown = useCallback(
    (e: MouseEvent | TouchEvent) => {
      if (!isDrawingMode) return;
      e.preventDefault();

      const pos = getRelativePosition(e);
      setIsDrawing(true);
      setCurrentPath([pos]);
    },
    [isDrawingMode, getRelativePosition]
  );

  const handleMouseMove = useCallback(
    (e: MouseEvent | TouchEvent) => {
      if (!isDrawingMode || !isDrawing) return;
      e.preventDefault();

      const pos = getRelativePosition(e);
      setCurrentPath((prev) => [...prev, pos]);
    },
    [isDrawingMode, isDrawing, getRelativePosition]
  );

  const handleMouseUp = useCallback(() => {
    if (!isDrawingMode || !isDrawing) return;

    if (currentPath.length > 1) {
      addAnnotationPath(slideIndex, currentPath);
    }

    setIsDrawing(false);
    setCurrentPath([]);
  }, [isDrawingMode, isDrawing, currentPath, slideIndex, addAnnotationPath]);

  useEffect(() => {
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    return () => {
      window.removeEventListener('resize', resizeCanvas);
    };
  }, [resizeCanvas]);

  useEffect(() => {
    redrawAll();
  }, [redrawAll]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'd') {
        e.preventDefault();
        setDrawingMode(!isDrawingMode);
      }
      if (e.key.toLowerCase() === 'c' && isDrawingMode) {
        e.preventDefault();
        clearAnnotations(slideIndex);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDrawingMode, slideIndex, setDrawingMode, clearAnnotations]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.addEventListener('mousedown', handleMouseDown);
    canvas.addEventListener('mousemove', handleMouseMove);
    canvas.addEventListener('mouseup', handleMouseUp);
    canvas.addEventListener('mouseleave', handleMouseUp);
    canvas.addEventListener('touchstart', handleMouseDown, { passive: false });
    canvas.addEventListener('touchmove', handleMouseMove, { passive: false });
    canvas.addEventListener('touchend', handleMouseUp);

    return () => {
      canvas.removeEventListener('mousedown', handleMouseDown);
      canvas.removeEventListener('mousemove', handleMouseMove);
      canvas.removeEventListener('mouseup', handleMouseUp);
      canvas.removeEventListener('mouseleave', handleMouseUp);
      canvas.removeEventListener('touchstart', handleMouseDown);
      canvas.removeEventListener('touchmove', handleMouseMove);
      canvas.removeEventListener('touchend', handleMouseUp);
    };
  }, [handleMouseDown, handleMouseMove, handleMouseUp]);

  if (!visible) return null;

  return (
    <>
      <canvas
        ref={canvasRef}
        className={`absolute inset-0 z-40 ${
          isDrawingMode ? 'cursor-crosshair' : 'pointer-events-none'
        }`}
        style={{ touchAction: 'none' }}
      />

      {isDrawingMode && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 bg-red-600 text-white px-4 py-2 rounded-full text-sm font-medium flex items-center gap-2 shadow-lg">
          <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
          绘图模式 - 按 D 退出，按 C 清除
        </div>
      )}
    </>
  );
};

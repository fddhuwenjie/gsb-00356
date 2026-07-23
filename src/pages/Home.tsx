import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { MarkdownEditor } from '@/components/Editor/MarkdownEditor';
import { SlidePreview } from '@/components/Preview/SlidePreview';
import { AppToolbar } from '@/components/Toolbar/AppToolbar';
import { ExportDialog } from '@/components/Export/ExportDialog';
import { SlideOutline } from '@/components/Outline/SlideOutline';
import { useAppStore, initializeTheme } from '@/store';
import { useKeyboard } from '@/hooks/useKeyboard';
import sampleSlides from '@/data/sampleSlides.md?raw';
import { savePresentationState, generateSessionId } from '@/utils/collaboration';

export default function Home() {
  const navigate = useNavigate();
  const [leftWidth, setLeftWidth] = useState(50);
  const isDragging = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const outlineVisible = useAppStore((state) => state.outlineVisible);

  const markdown = useAppStore((state) => state.markdown);
  const parsedData = useAppStore((state) => state.parsedData);
  const config = useAppStore((state) => state.config);
  const presentationState = useAppStore((state) => state.presentationState);
  const isExportDialogOpen = useAppStore((state) => state.isExportDialogOpen);
  const setMarkdown = useAppStore((state) => state.setMarkdown);
  const parseMarkdownContent = useAppStore((state) => state.parseMarkdownContent);
  const setCurrentSlide = useAppStore((state) => state.setCurrentSlide);
  const setExportDialogOpen = useAppStore((state) => state.setExportDialogOpen);
  const setTheme = useAppStore((state) => state.setTheme);

  useEffect(() => {
    const savedTheme = initializeTheme();
    setTheme(savedTheme);

    const savedMarkdown = localStorage.getItem('slide-markdown');
    const initialMarkdown = savedMarkdown || sampleSlides;
    setMarkdown(initialMarkdown);
    parseMarkdownContent(initialMarkdown);
  }, [setMarkdown, parseMarkdownContent, setTheme]);

  useEffect(() => {
    if (markdown) {
      localStorage.setItem('slide-markdown', markdown);
    }
  }, [markdown]);

  const handleEditorChange = useCallback(
    async (value: string) => {
      setMarkdown(value);
      await parseMarkdownContent(value);
    },
    [setMarkdown, parseMarkdownContent]
  );

  const handleSlideChange = useCallback(
    (index: number) => {
      setCurrentSlide(index);
    },
    [setCurrentSlide]
  );

  const handleStartPresentation = useCallback(() => {
    const sessionId = generateSessionId();
    savePresentationState(
      sessionId,
      presentationState.currentSlide,
      presentationState.currentFragment
    );
    navigate(`/present/${sessionId}`);
  }, [navigate, presentationState]);

  const handleStartSpeakerView = useCallback(() => {
    navigate('/speaker');
  }, [navigate]);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    isDragging.current = true;
    e.preventDefault();
  }, []);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging.current || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const newWidth = ((e.clientX - rect.left) / rect.width) * 100;
      setLeftWidth(Math.max(20, Math.min(80, newWidth)));
    };

    const handleMouseUp = () => {
      isDragging.current = false;
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  useKeyboard(
    {
      onStartPresentation: handleStartPresentation,
    },
    true
  );

  useEffect(() => {
    const syncInterval = setInterval(() => {
      const sessionId = localStorage.getItem('current-session-id');
      if (sessionId) {
        savePresentationState(
          sessionId,
          presentationState.currentSlide,
          presentationState.currentFragment
        );
      }
    }, 1000);

    return () => clearInterval(syncInterval);
  }, [presentationState]);

  return (
    <div className="h-screen flex flex-col bg-gray-900 overflow-hidden">
      <AppToolbar
        onStartPresentation={handleStartPresentation}
        onStartSpeakerView={handleStartSpeakerView}
      />

      <div ref={containerRef} className="flex-1 flex overflow-hidden relative">
        {parsedData && parsedData.slides.length > 0 && (
          <SlideOutline
            slides={parsedData.slides}
            currentSlide={presentationState.currentSlide}
            onSlideClick={handleSlideChange}
          />
        )}

        <div
          className="h-full overflow-hidden"
          style={{ width: `${leftWidth}%` }}
        >
          <MarkdownEditor value={markdown} onChange={handleEditorChange} />
        </div>

        <div
          className="w-1 bg-gray-700 hover:bg-blue-500 cursor-col-resize flex-shrink-0 transition-colors"
          onMouseDown={handleMouseDown}
        />

        <div
          className="h-full overflow-hidden flex-1 min-w-0"
          style={{ width: `${100 - leftWidth}%` }}
        >
          {parsedData && parsedData.slides.length > 0 ? (
            <SlidePreview
              slides={parsedData.slides}
              currentSlide={presentationState.currentSlide}
              currentFragment={presentationState.currentFragment}
              onSlideChange={handleSlideChange}
              theme={config.theme}
            />
          ) : (
            <div className="h-full flex items-center justify-center bg-gray-800 text-gray-500">
              <div className="text-center">
                <p className="text-lg mb-2">正在解析Markdown...</p>
                <p className="text-sm">在左侧编辑器输入内容开始创建幻灯片</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {isExportDialogOpen && <ExportDialog />}
    </div>
  );
}

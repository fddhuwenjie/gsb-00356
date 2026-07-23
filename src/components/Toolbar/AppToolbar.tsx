import { useState, useCallback } from 'react';
import {
  Play,
  Palette,
  Film,
  Download,
  Share2,
  ChevronDown,
  MonitorSpeaker,
  Mic,
  List,
} from 'lucide-react';
import { themes } from '@/themes';
import { useAppStore } from '@/store';
import type { TransitionType } from '@/types';
import { generateSessionId, getShareUrl } from '@/utils/collaboration';
import { RecordingPanel } from '@/components/Recording/RecordingPanel';

interface AppToolbarProps {
  onStartPresentation: () => void;
  onStartSpeakerView: () => void;
}

const transitions: { id: TransitionType; name: string }[] = [
  { id: 'fade', name: '淡入' },
  { id: 'slide', name: '滑动' },
  { id: 'zoom', name: '缩放' },
];

export const AppToolbar = ({
  onStartPresentation,
  onStartSpeakerView,
}: AppToolbarProps) => {
  const config = useAppStore((state) => state.config);
  const setTheme = useAppStore((state) => state.setTheme);
  const setTransition = useAppStore((state) => state.setTransition);
  const setExportDialogOpen = useAppStore((state) => state.setExportDialogOpen);
  const presentationState = useAppStore((state) => state.presentationState);
  const toggleOutline = useAppStore((state) => state.toggleOutline);
  const outlineVisible = useAppStore((state) => state.outlineVisible);
  const isRecording = useAppStore((state) => state.recording.isRecording);

  const [showThemeMenu, setShowThemeMenu] = useState(false);
  const [showTransitionMenu, setShowTransitionMenu] = useState(false);
  const [showShareDialog, setShowShareDialog] = useState(false);
  const [showRecordingPanel, setShowRecordingPanel] = useState(false);
  const [shareUrl, setShareUrl] = useState('');
  const [copied, setCopied] = useState(false);

  const handleGenerateShareLink = useCallback(() => {
    const sessionId = generateSessionId();
    const url = getShareUrl(sessionId);
    setShareUrl(url);
    setShowShareDialog(true);

    const { currentSlide, currentFragment } = presentationState;
    localStorage.setItem(
      `slide-collaboration-${sessionId}`,
      JSON.stringify({
        sessionId,
        currentSlide,
        currentFragment,
        timestamp: Date.now(),
      })
    );
  }, [presentationState]);

  const handleCopyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  }, [shareUrl]);

  return (
    <div className="h-14 bg-gray-800 border-b border-gray-700 flex items-center justify-between px-4">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
            <Film className="w-5 h-5 text-white" />
          </div>
          <span className="text-white font-semibold text-lg">Slide Maker</span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <div className="relative">
          <button
            onClick={() => setShowThemeMenu(!showThemeMenu)}
            onBlur={() => setTimeout(() => setShowThemeMenu(false), 200)}
            className="flex items-center gap-2 px-3 py-2 text-gray-300 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
          >
            <Palette className="w-4 h-4" />
            <span className="text-sm">
              {themes.find((t) => t.id === config.theme)?.name}
            </span>
            <ChevronDown className="w-3 h-3" />
          </button>
          {showThemeMenu && (
            <div className="absolute top-full left-0 mt-1 bg-gray-700 rounded-lg shadow-xl py-2 min-w-40 z-50">
              {themes.map((theme) => (
                <button
                  key={theme.id}
                  onClick={() => {
                    setTheme(theme.id);
                    setShowThemeMenu(false);
                  }}
                  className={`w-full px-4 py-2 text-left text-sm hover:bg-gray-600 transition-colors ${
                    config.theme === theme.id
                      ? 'text-blue-400 bg-gray-600/50'
                      : 'text-gray-200'
                  }`}
                >
                  {theme.name}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="relative">
          <button
            onClick={() => setShowTransitionMenu(!showTransitionMenu)}
            onBlur={() => setTimeout(() => setShowTransitionMenu(false), 200)}
            className="flex items-center gap-2 px-3 py-2 text-gray-300 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
          >
            <Film className="w-4 h-4" />
            <span className="text-sm">
              {transitions.find((t) => t.id === config.transition)?.name}
            </span>
            <ChevronDown className="w-3 h-3" />
          </button>
          {showTransitionMenu && (
            <div className="absolute top-full left-0 mt-1 bg-gray-700 rounded-lg shadow-xl py-2 min-w-32 z-50">
              {transitions.map((t) => (
                <button
                  key={t.id}
                  onClick={() => {
                    setTransition(t.id);
                    setShowTransitionMenu(false);
                  }}
                  className={`w-full px-4 py-2 text-left text-sm hover:bg-gray-600 transition-colors ${
                    config.transition === t.id
                      ? 'text-blue-400 bg-gray-600/50'
                      : 'text-gray-200'
                  }`}
                >
                  {t.name}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="h-6 w-px bg-gray-600 mx-1" />

        <button
          onClick={() => setExportDialogOpen(true)}
          className="flex items-center gap-2 px-3 py-2 text-gray-300 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
        >
          <Download className="w-4 h-4" />
          <span className="text-sm">导出</span>
        </button>

        <button
          onClick={handleGenerateShareLink}
          className="flex items-center gap-2 px-3 py-2 text-gray-300 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
        >
          <Share2 className="w-4 h-4" />
          <span className="text-sm">分享</span>
        </button>

        <div className="h-6 w-px bg-gray-600 mx-1" />

        <button
          onClick={toggleOutline}
          className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-colors ${
            outlineVisible
              ? 'text-blue-400 bg-blue-900/30'
              : 'text-gray-300 hover:text-white hover:bg-gray-700'
          }`}
          title="大纲面板"
        >
          <List className="w-4 h-4" />
          <span className="text-sm">大纲</span>
        </button>

        <button
          onClick={() => setShowRecordingPanel(true)}
          className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-colors ${
            isRecording
              ? 'text-red-400 bg-red-900/30 animate-pulse'
              : 'text-gray-300 hover:text-white hover:bg-gray-700'
          }`}
          title="录制与回放"
        >
          <Mic className="w-4 h-4" />
          <span className="text-sm">录制</span>
        </button>

        <div className="h-6 w-px bg-gray-600 mx-1" />

        <button
          onClick={onStartSpeakerView}
          className="flex items-center gap-2 px-4 py-2 text-gray-300 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
        >
          <MonitorSpeaker className="w-4 h-4" />
          <span className="text-sm">演讲者视图</span>
        </button>

        <button
          onClick={onStartPresentation}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors font-medium"
        >
          <Play className="w-4 h-4" />
          <span className="text-sm">开始演示</span>
        </button>
      </div>

      {showShareDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-gray-800 rounded-xl p-6 max-w-md w-full mx-4 shadow-2xl">
            <h3 className="text-white text-lg font-semibold mb-4">分享链接</h3>
            <p className="text-gray-400 text-sm mb-4">
              观众通过此链接可以实时同步观看您的演示
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                value={shareUrl}
                readOnly
                className="flex-1 px-3 py-2 bg-gray-700 text-gray-200 rounded-lg text-sm border border-gray-600 focus:outline-none"
              />
              <button
                onClick={handleCopyLink}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm transition-colors"
              >
                {copied ? '已复制' : '复制'}
              </button>
            </div>
            <button
              onClick={() => setShowShareDialog(false)}
              className="mt-4 w-full px-4 py-2 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-lg text-sm transition-colors"
            >
              关闭
            </button>
          </div>
        </div>
      )}

      {showRecordingPanel && (
        <RecordingPanel onClose={() => setShowRecordingPanel(false)} />
      )}
    </div>
  );
};

import { useState, useCallback, useEffect, useRef } from 'react';
import {
  Mic,
  Square,
  Play,
  Pause,
  Download,
  Upload,
  Trash2,
  Clock,
  FileJson,
  X,
} from 'lucide-react';
import { useAppStore } from '@/store';
import type { Recording } from '@/types';

const formatDuration = (ms: number): string => {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
};

interface RecordingPanelProps {
  onClose: () => void;
}

export const RecordingPanel = ({ onClose }: RecordingPanelProps) => {
  const [selectedRecording, setSelectedRecording] = useState<Recording | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isRecording = useAppStore((state) => state.recording.isRecording);
  const recordings = useAppStore((state) => state.recording.recordings);
  const playback = useAppStore((state) => state.playback);
  const startRecording = useAppStore((state) => state.startRecording);
  const stopRecording = useAppStore((state) => state.stopRecording);
  const saveRecording = useAppStore((state) => state.saveRecording);
  const loadRecording = useAppStore((state) => state.loadRecording);
  const startPlayback = useAppStore((state) => state.startPlayback);
  const stopPlayback = useAppStore((state) => state.stopPlayback);
  const setPlaybackTime = useAppStore((state) => state.setPlaybackTime);
  const deleteRecording = useAppStore((state) => state.deleteRecording);
  const presentationState = useAppStore((state) => state.presentationState);
  const setState = useAppStore.setState;

  const playbackIntervalRef = useRef<number | null>(null);

  useEffect(() => {
    if (playback.isPlaying && playback.recording) {
      playbackIntervalRef.current = window.setInterval(() => {
        const newTime = playback.currentTime + 100;
        if (newTime >= playback.recording!.duration) {
          stopPlayback();
        } else {
          setPlaybackTime(newTime);
        }
      }, 100);
    }

    return () => {
      if (playbackIntervalRef.current) {
        clearInterval(playbackIntervalRef.current);
        playbackIntervalRef.current = null;
      }
    };
  }, [playback.isPlaying, playback.recording, playback.currentTime, setPlaybackTime, stopPlayback]);

  const handleStartRecording = useCallback(() => {
    startRecording();
  }, [startRecording]);

  const handleStopRecording = useCallback(() => {
    stopRecording();
    saveRecording();
  }, [stopRecording, saveRecording]);

  const handleLoadRecording = useCallback(
    (recording: Recording) => {
      setSelectedRecording(recording);
      loadRecording(recording);
      stopPlayback();
    },
    [loadRecording, stopPlayback]
  );

  const handleExportRecording = useCallback(
    (recording: Recording) => {
      const dataStr = JSON.stringify(recording, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `recording-${new Date(recording.createdAt).toISOString().slice(0, 19)}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    },
    []
  );

  const handleImportRecording = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const recording = JSON.parse(event.target?.result as string) as Recording;
          if (recording && recording.timestamps && recording.duration) {
            const newRecording: Recording = {
              ...recording,
              id: `rec-${Date.now()}`,
              createdAt: Date.now(),
            };
            setSelectedRecording(newRecording);
            loadRecording(newRecording);
            setState((state) => ({
              recording: {
                ...state.recording,
                recordings: [...state.recording.recordings, newRecording],
              },
            }));
          }
        } catch {
          alert('无效的录制文件');
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    },
    [loadRecording]
  );

  const handleProgressClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!playback.recording) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const percentage = x / rect.width;
      const newTime = Math.floor(percentage * playback.recording.duration);
      setPlaybackTime(newTime);
    },
    [playback.recording, setPlaybackTime]
  );

  const playbackProgress = playback.recording
    ? (playback.currentTime / playback.recording.duration) * 100
    : 0;

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50">
      <div className="bg-gray-800 rounded-xl shadow-2xl w-full max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-700">
          <div className="flex items-center gap-3">
            <Mic className="w-6 h-6 text-red-500" />
            <h2 className="text-xl font-semibold text-white">录制与回放</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          <div className="bg-gray-700/50 rounded-lg p-4">
            <div className="text-sm text-gray-400 mb-3">录制控制</div>
            <div className="flex items-center gap-4">
              {!isRecording ? (
                <button
                  onClick={handleStartRecording}
                  className="flex items-center gap-2 px-6 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg transition-colors"
                >
                  <Mic className="w-5 h-5" />
                  开始录制
                </button>
              ) : (
                <button
                  onClick={handleStopRecording}
                  className="flex items-center gap-2 px-6 py-2 bg-gray-600 hover:bg-gray-500 text-white rounded-lg transition-colors"
                >
                  <Square className="w-5 h-5" />
                  停止并保存
                </button>
              )}

              {isRecording && (
                <div className="flex items-center gap-2 text-red-500">
                  <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                  <span className="font-mono">录制中...</span>
                </div>
              )}
            </div>
          </div>

          {playback.recording && (
            <div className="bg-gray-700/50 rounded-lg p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="text-sm text-gray-400">回放控制</div>
                <div className="flex items-center gap-2 text-sm text-gray-300">
                  <Clock className="w-4 h-4" />
                  <span className="font-mono">
                    {formatDuration(playback.currentTime)} /{' '}
                    {formatDuration(playback.recording.duration)}
                  </span>
                </div>
              </div>

              <div
                className="h-3 bg-gray-600 rounded-full cursor-pointer mb-4 overflow-hidden"
                onClick={handleProgressClick}
              >
                <div
                  className="h-full bg-gradient-to-r from-blue-500 to-purple-500 rounded-full transition-all"
                  style={{ width: `${playbackProgress}%` }}
                />
              </div>

              <div className="flex items-center justify-center gap-4">
                <button
                  onClick={() => setPlaybackTime(0)}
                  className="p-2 text-gray-400 hover:text-white hover:bg-gray-600 rounded-lg transition-colors"
                  title="回到开始"
                >
                  <Clock className="w-5 h-5" />
                </button>
                <button
                  onClick={playback.isPlaying ? stopPlayback : startPlayback}
                  className="flex items-center gap-2 px-6 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors"
                >
                  {playback.isPlaying ? (
                    <>
                      <Pause className="w-5 h-5" />
                      暂停
                    </>
                  ) : (
                    <>
                      <Play className="w-5 h-5" />
                      播放
                    </>
                  )}
                </button>
              </div>

              <div className="mt-4 text-center text-sm text-gray-400">
                当前页: {presentationState.currentSlide + 1} / {playback.recording.totalSlides}
              </div>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="text-sm text-gray-400">已保存的录制</div>
              <label className="flex items-center gap-2 px-3 py-1.5 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-lg cursor-pointer transition-colors text-sm">
                <Upload className="w-4 h-4" />
                导入
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json"
                  className="hidden"
                  onChange={handleImportRecording}
                />
              </label>
            </div>

            {recordings.length === 0 ? (
              <div className="bg-gray-700/30 rounded-lg p-8 text-center">
                <FileJson className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                <p className="text-gray-500">暂无录制记录</p>
                <p className="text-gray-600 text-sm mt-1">
                  点击"开始录制"按钮录制你的演讲
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {recordings.map((recording) => (
                  <div
                    key={recording.id}
                    className={`flex items-center justify-between p-3 rounded-lg transition-colors ${
                      selectedRecording?.id === recording.id
                        ? 'bg-blue-900/50 border border-blue-500'
                        : 'bg-gray-700/50 hover:bg-gray-700'
                    }`}
                  >
                    <div
                      className="flex-1 cursor-pointer"
                      onClick={() => handleLoadRecording(recording)}
                    >
                      <div className="text-white font-medium">
                        {new Date(recording.createdAt).toLocaleString('zh-CN')}
                      </div>
                      <div className="text-sm text-gray-400 mt-1">
                        {recording.totalSlides} 页 · 时长: {formatDuration(recording.duration)} ·{' '}
                        {recording.timestamps.length} 次翻页
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleExportRecording(recording)}
                        className="p-2 text-gray-400 hover:text-white hover:bg-gray-600 rounded transition-colors"
                        title="导出JSON"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => deleteRecording(recording.id)}
                        className="p-2 text-gray-400 hover:text-red-500 hover:bg-gray-600 rounded transition-colors"
                        title="删除"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="px-6 py-4 border-t border-gray-700 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
          >
            关闭
          </button>
        </div>
      </div>
    </div>
  );
};

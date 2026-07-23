import { X, Clock, AlertTriangle, CheckCircle } from 'lucide-react';
import type { TimeReport } from '@/types';

interface TimeReportDialogProps {
  report: TimeReport | null;
  onClose: () => void;
}

const formatTime = (seconds: number): string => {
  const absSeconds = Math.abs(seconds);
  const minutes = Math.floor(absSeconds / 60);
  const secs = absSeconds % 60;
  const prefix = seconds < 0 ? '-' : '';
  return `${prefix}${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

export const TimeReportDialog = ({ report, onClose }: TimeReportDialogProps) => {
  if (!report) return null;

  const getStatusIcon = (actual: number, suggested: number) => {
    if (suggested === 0) return null;
    const diff = actual - suggested;
    if (diff > 30) return <AlertTriangle className="w-4 h-4 text-red-500" />;
    if (diff > 0) return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
    return <CheckCircle className="w-4 h-4 text-green-500" />;
  };

  const getStatusClass = (actual: number, suggested: number) => {
    if (suggested === 0) return '';
    const diff = actual - suggested;
    if (diff > 30) return 'bg-red-900/30';
    if (diff > 0) return 'bg-yellow-900/30';
    return 'bg-green-900/30';
  };

  const totalDiff = report.totalTime - report.totalSuggestedTime;

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50">
      <div className="bg-gray-800 rounded-xl shadow-2xl w-full max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-700">
          <div className="flex items-center gap-3">
            <Clock className="w-6 h-6 text-blue-500" />
            <h2 className="text-xl font-semibold text-white">演讲时间报告</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1">
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="bg-gray-700/50 rounded-lg p-4 text-center">
              <div className="text-sm text-gray-400 mb-1">总用时</div>
              <div className="text-2xl font-mono font-bold text-white">
                {formatTime(report.totalTime)}
              </div>
            </div>
            <div className="bg-gray-700/50 rounded-lg p-4 text-center">
              <div className="text-sm text-gray-400 mb-1">计划用时</div>
              <div className="text-2xl font-mono font-bold text-gray-300">
                {report.totalSuggestedTime > 0
                  ? formatTime(report.totalSuggestedTime)
                  : '--:--'}
              </div>
            </div>
            <div className="bg-gray-700/50 rounded-lg p-4 text-center">
              <div className="text-sm text-gray-400 mb-1">时间差</div>
              <div
                className={`text-2xl font-mono font-bold ${
                  totalDiff > 30
                    ? 'text-red-500'
                    : totalDiff > 0
                      ? 'text-yellow-500'
                      : 'text-green-500'
                }`}
              >
                {report.totalSuggestedTime > 0 ? formatTime(totalDiff) : '--:--'}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-sm text-gray-400 mb-3">各页耗时详情</div>
            {report.slideTimings.map((timing) => (
              <div
                key={timing.slideIndex}
                className={`flex items-center justify-between px-4 py-3 rounded-lg ${getStatusClass(
                  timing.actualTime,
                  timing.suggestedTime
                )}`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-gray-500 text-sm w-8">
                    {timing.slideIndex + 1}
                  </span>
                  {getStatusIcon(timing.actualTime, timing.suggestedTime)}
                  <span className="text-gray-300">第 {timing.slideIndex + 1} 页</span>
                </div>
                <div className="flex items-center gap-4">
                  {timing.suggestedTime > 0 && (
                    <span className="text-gray-500 text-sm font-mono">
                      建议: {formatTime(timing.suggestedTime)}
                    </span>
                  )}
                  <span className="text-white font-mono font-medium">
                    实际: {formatTime(timing.actualTime)}
                  </span>
                  {timing.suggestedTime > 0 && (
                    <span
                      className={`text-sm font-mono w-16 text-right ${
                        timing.actualTime - timing.suggestedTime > 30
                          ? 'text-red-400'
                          : timing.actualTime - timing.suggestedTime > 0
                            ? 'text-yellow-400'
                            : 'text-green-400'
                      }`}
                    >
                      {timing.actualTime > timing.suggestedTime ? '+' : ''}
                      {formatTime(timing.actualTime - timing.suggestedTime)}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="px-6 py-4 border-t border-gray-700 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors"
          >
            关闭
          </button>
        </div>
      </div>
    </div>
  );
};

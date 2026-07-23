import { useCallback, useRef, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SlideRenderer } from '../Preview/SlideRenderer';
import { useAppStore } from '@/store';
import { useKeyboard } from '@/hooks/useKeyboard';
import { useTimer } from '@/hooks/useTimer';
import { TimeReportDialog } from './TimeReportDialog';
import {
  Clock,
  ChevronLeft,
  ChevronRight,
  X,
  Play,
  Pause,
  RotateCcw,
  Settings,
  FileText,
  Timer,
  AlertTriangle,
} from 'lucide-react';

const formatTime = (seconds: number): string => {
  const absSeconds = Math.abs(seconds);
  const minutes = Math.floor(absSeconds / 60);
  const secs = absSeconds % 60;
  const prefix = seconds < 0 ? '-' : '';
  return `${prefix}${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

export const SpeakerView = () => {
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);
  const [showTimerSettings, setShowTimerSettings] = useState(false);
  const [durationInput, setDurationInput] = useState('30');

  const parsedData = useAppStore((state) => state.parsedData);
  const config = useAppStore((state) => state.config);
  const presentationState = useAppStore((state) => state.presentationState);
  const slideTimings = useAppStore((state) => state.slideTimings);
  const isTimerReportOpen = useAppStore((state) => state.isTimerReportOpen);
  const timeReport = useAppStore((state) => state.timeReport);
  const nextSlide = useAppStore((state) => state.nextSlide);
  const prevSlide = useAppStore((state) => state.prevSlide);
  const nextFragment = useAppStore((state) => state.nextFragment);
  const prevFragment = useAppStore((state) => state.prevFragment);
  const setIsSpeakerView = useAppStore((state) => state.setIsSpeakerView);
  const startTimer = useAppStore((state) => state.startTimer);
  const stopTimer = useAppStore((state) => state.stopTimer);
  const resetTimer = useAppStore((state) => state.resetTimer);
  const updateTimer = useAppStore((state) => state.updateTimer);
  const setTotalDuration = useAppStore((state) => state.setTotalDuration);
  const setCountdownMode = useAppStore((state) => state.setCountdownMode);
  const generateTimeReport = useAppStore((state) => state.generateTimeReport);
  const setTimerReportOpen = useAppStore((state) => state.setTimerReportOpen);
  const timerState = useAppStore((state) => state.timer);

  const timer = useTimer(
    false,
    timerState.totalDuration,
    timerState.isCountdownMode,
    timerState.warningThreshold
  );

  useEffect(() => {
    if (timer.isRunning) {
      updateTimer();
    }
  }, [timer.elapsedTime, timer.isRunning, updateTimer]);

  const handleStartStop = useCallback(() => {
    if (timer.isRunning) {
      stopTimer();
      timer.stop();
    } else {
      startTimer();
      timer.start();
    }
  }, [timer.isRunning, startTimer, stopTimer, timer]);

  const handleReset = useCallback(() => {
    resetTimer();
    timer.reset();
  }, [resetTimer, timer]);

  const handleNext = useCallback(() => {
    const hasMoreFragments = nextFragment();
    if (!hasMoreFragments) {
      nextSlide();
    }
  }, [nextFragment, nextSlide]);

  const handlePrev = useCallback(() => {
    const hasPrevFragments = prevFragment();
    if (!hasPrevFragments) {
      prevSlide();
    }
  }, [prevFragment, prevSlide]);

  const handleEscape = useCallback(() => {
    navigate('/');
    setIsSpeakerView(false);
    timer.stop();
  }, [navigate, setIsSpeakerView, timer]);

  const handleGenerateReport = useCallback(() => {
    stopTimer();
    timer.stop();
    generateTimeReport();
  }, [stopTimer, timer, generateTimeReport]);

  const handleApplyDuration = useCallback(() => {
    const minutes = parseInt(durationInput, 10);
    if (!isNaN(minutes) && minutes > 0) {
      setTotalDuration(minutes);
      timer.setTotalDuration(minutes);
    }
    setShowTimerSettings(false);
  }, [durationInput, setTotalDuration, timer]);

  useKeyboard(
    {
      onNext: handleNext,
      onPrev: handlePrev,
      onEscape: handleEscape,
    },
    true
  );

  useEffect(() => {
    setIsSpeakerView(true);
    return () => setIsSpeakerView(false);
  }, [setIsSpeakerView]);

  if (!parsedData || parsedData.slides.length === 0) {
    return (
      <div className="w-screen h-screen bg-gray-900 flex items-center justify-center">
        <p className="text-gray-400">没有幻灯片内容</p>
      </div>
    );
  }

  const currentSlide = parsedData.slides[presentationState.currentSlide];
  const nextSlideData =
    presentationState.currentSlide < parsedData.slides.length - 1
      ? parsedData.slides[presentationState.currentSlide + 1]
      : null;

  const currentSlideTiming = slideTimings[presentationState.currentSlide];
  const suggestedTime = currentSlide?.directives.suggestedTime || 0;
  const currentPageActualTime = currentSlideTiming?.actualTime || 0;

  const getTimerColorClass = () => {
    if (timer.isOvertime) return 'text-red-500 animate-pulse';
    if (timer.isWarning) return 'text-yellow-500';
    return 'text-white';
  };

  const getPageTimeColorClass = () => {
    if (suggestedTime === 0) return 'text-gray-400';
    const diff = currentPageActualTime - suggestedTime;
    if (diff > 30) return 'text-red-400';
    if (diff > 0) return 'text-yellow-400';
    return 'text-green-400';
  };

  return (
    <div
      ref={containerRef}
      className="w-screen h-screen bg-gray-900 flex flex-col overflow-hidden"
    >
      <div className="h-14 bg-gray-800 border-b border-gray-700 flex items-center justify-between px-6">
        <div className="flex items-center gap-4">
          <span className="text-white font-medium">演讲者视图</span>

          <div className="relative">
            <div
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg ${
                timer.isOvertime
                  ? 'bg-red-900/50 animate-pulse'
                  : timer.isWarning
                    ? 'bg-yellow-900/50'
                    : 'bg-gray-700'
              }`}
            >
              {timer.isOvertime && (
                <AlertTriangle className="w-4 h-4 text-red-500" />
              )}
              <Clock className={`w-4 h-4 ${getTimerColorClass()}`} />
              <span className={`font-mono text-lg font-bold ${getTimerColorClass()}`}>
                {timer.formattedTime}
              </span>
              {timerState.isCountdownMode && (
                <Timer className="w-3.5 h-3.5 text-gray-500" />
              )}
            </div>

            <div className="flex gap-1 ml-2">
              <button
                onClick={handleStartStop}
                className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-700 rounded transition-colors"
              >
                {timer.isRunning ? (
                  <Pause className="w-4 h-4" />
                ) : (
                  <Play className="w-4 h-4" />
                )}
              </button>
              <button
                onClick={handleReset}
                className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-700 rounded transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                onClick={() => setShowTimerSettings(!showTimerSettings)}
                className={`p-1.5 rounded transition-colors ${
                  showTimerSettings
                    ? 'text-blue-400 bg-blue-900/50'
                    : 'text-gray-400 hover:text-white hover:bg-gray-700'
                }`}
              >
                <Settings className="w-4 h-4" />
              </button>
              <button
                onClick={handleGenerateReport}
                className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-700 rounded transition-colors"
                title="生成时间报告"
              >
                <FileText className="w-4 h-4" />
              </button>
            </div>

            {showTimerSettings && (
              <div className="absolute top-full left-0 mt-2 bg-gray-800 border border-gray-700 rounded-lg p-4 shadow-xl z-50 w-64">
                <div className="text-sm text-gray-300 mb-3">计时器设置</div>

                <div className="space-y-3">
                  <div>
                    <label className="text-xs text-gray-400 block mb-1">
                      总时长（分钟）
                    </label>
                    <input
                      type="number"
                      value={durationInput}
                      onChange={(e) => setDurationInput(e.target.value)}
                      className="w-full bg-gray-700 text-white px-3 py-2 rounded text-sm outline-none focus:ring-2 focus:ring-blue-500"
                      min="1"
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-400">倒计时模式</span>
                    <button
                      onClick={() => {
                        const newMode = !timerState.isCountdownMode;
                        setCountdownMode(newMode);
                        timer.setCountdownMode(newMode);
                      }}
                      className={`w-10 h-5 rounded-full transition-colors ${
                        timerState.isCountdownMode
                          ? 'bg-blue-500'
                          : 'bg-gray-600'
                      }`}
                    >
                      <div
                        className={`w-4 h-4 bg-white rounded-full transition-transform ${
                          timerState.isCountdownMode
                            ? 'translate-x-5'
                            : 'translate-x-0.5'
                        }`}
                      />
                    </button>
                  </div>

                  <button
                    onClick={handleApplyDuration}
                    className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white rounded text-sm transition-colors"
                  >
                    应用设置
                  </button>
                </div>
              </div>
            )}
          </div>

          {suggestedTime > 0 && (
            <div className="flex items-center gap-2 text-sm">
              <span className="text-gray-500">建议用时:</span>
              <span className="text-gray-300 font-mono">
                {formatTime(suggestedTime)}
              </span>
              <span className="text-gray-600">|</span>
              <span className="text-gray-500">实际:</span>
              <span className={`font-mono font-medium ${getPageTimeColorClass()}`}>
                {formatTime(currentPageActualTime)}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-4">
          <span className="text-gray-400 text-sm">
            {presentationState.currentSlide + 1} / {parsedData.slides.length}
          </span>
          <button
            onClick={handleEscape}
            className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        <div className="flex-1 p-4 flex flex-col">
          <div className="text-xs text-gray-500 mb-2 uppercase tracking-wider">当前页</div>
          <div
            className="flex-1 rounded-lg overflow-hidden shadow-2xl"
            data-theme={config.theme}
          >
            <SlideRenderer
              slide={currentSlide}
              currentFragment={presentationState.currentFragment}
              transition={config.transition}
              aspectRatio={config.aspectRatio}
            />
          </div>
          <div className="flex justify-center gap-4 mt-4">
            <button
              onClick={handlePrev}
              disabled={presentationState.currentSlide === 0 && presentationState.currentFragment < 0}
              className="flex items-center gap-2 px-6 py-2 bg-gray-700 hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
              上一页
            </button>
            <button
              onClick={handleNext}
              disabled={
                presentationState.currentSlide === parsedData.slides.length - 1 &&
                presentationState.currentFragment >= presentationState.totalFragments - 1
              }
              className="flex items-center gap-2 px-6 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
            >
              下一页
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="w-96 p-4 flex flex-col gap-4 border-l border-gray-700">
          <div>
            <div className="text-xs text-gray-500 mb-2 uppercase tracking-wider">
              下一页预览
            </div>
            <div
              className="aspect-video rounded-lg overflow-hidden opacity-70"
              data-theme={config.theme}
            >
              {nextSlideData ? (
                <div style={{ transform: 'scale(0.5)', transformOrigin: 'top left', width: '200%', height: '200%' }}>
                  <SlideRenderer
                    slide={nextSlideData}
                    currentFragment={-1}
                    transition="fade"
                    aspectRatio={config.aspectRatio}
                  />
                </div>
              ) : (
                <div className="w-full h-full bg-gray-800 flex items-center justify-center text-gray-500">
                  最后一页
                </div>
              )}
            </div>
          </div>

          <div className="flex-1 flex flex-col min-h-0">
            <div className="text-xs text-gray-500 mb-2 uppercase tracking-wider">
              演讲备注
            </div>
            <div className="flex-1 bg-gray-800 rounded-lg p-4 overflow-y-auto">
              {currentSlide.notes ? (
                <div className="text-gray-300 whitespace-pre-wrap leading-relaxed">
                  {currentSlide.notes}
                </div>
              ) : (
                <div className="text-gray-500 text-sm italic">
                  暂无备注
                  <br />
                  <br />
                  在Markdown中使用{' '}
                  <code className="bg-gray-700 px-1 rounded text-gray-400">
                    {'<!-- note: 备注内容 -->'}
                  </code>{' '}
                  添加备注
                </div>
              )}
            </div>
          </div>

          {presentationState.totalFragments > 0 && (
            <div className="bg-gray-800 rounded-lg p-3">
              <div className="text-xs text-gray-500 mb-2 uppercase tracking-wider">
                动画进度
              </div>
              <div className="flex gap-1">
                {Array.from({ length: presentationState.totalFragments }, (_, i) => (
                  <div
                    key={i}
                    className={`flex-1 h-2 rounded transition-colors ${
                      i <= presentationState.currentFragment
                        ? 'bg-blue-500'
                        : 'bg-gray-600'
                    }`}
                  />
                ))}
              </div>
            </div>
          )}

          <div className="bg-gray-800 rounded-lg p-3">
            <div className="text-xs text-gray-500 mb-2 uppercase tracking-wider">
              各页进度
            </div>
            <div className="flex flex-wrap gap-1">
              {slideTimings.map((timing, index) => {
                const isActive = index === presentationState.currentSlide;
                const hasSuggested = timing.suggestedTime > 0;
                const isOver =
                  hasSuggested && timing.actualTime > timing.suggestedTime + 30;
                const isWarning =
                  hasSuggested &&
                  timing.actualTime > timing.suggestedTime &&
                  timing.actualTime <= timing.suggestedTime + 30;

                return (
                  <div
                    key={index}
                    className={`w-8 h-8 rounded flex items-center justify-center text-xs font-medium transition-all ${
                      isActive
                        ? 'bg-blue-500 text-white scale-110'
                        : isOver
                          ? 'bg-red-900/50 text-red-400'
                          : isWarning
                            ? 'bg-yellow-900/50 text-yellow-400'
                            : timing.actualTime > 0
                              ? 'bg-green-900/50 text-green-400'
                              : 'bg-gray-700 text-gray-400'
                    }`}
                    title={`第 ${index + 1} 页: ${formatTime(timing.actualTime)}${
                      hasSuggested ? ` / ${formatTime(timing.suggestedTime)}` : ''
                    }`}
                  >
                    {index + 1}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {isTimerReportOpen && (
        <TimeReportDialog
          report={timeReport}
          onClose={() => setTimerReportOpen(false)}
        />
      )}
    </div>
  );
};

import { create } from 'zustand';
import type {
  Slide,
  PresentationConfig,
  PresentationState,
  ParsedMarkdown,
  SlideAnnotation,
  SlideTiming,
  TimeReport,
  Recording,
  PlaybackState,
} from '@/types';
import { parseMarkdown } from '@/utils/markdownParser';
import { applyTheme, getSavedTheme } from '@/themes';

interface TimerState {
  isRunning: boolean;
  elapsedTime: number;
  totalDuration: number;
  isCountdownMode: boolean;
  warningThreshold: number;
}

interface DrawingState {
  isDrawingMode: boolean;
  annotations: SlideAnnotation[];
  currentPath: { x: number; y: number }[] | null;
}

interface AppState {
  markdown: string;
  parsedData: ParsedMarkdown | null;
  presentationState: PresentationState;
  config: PresentationConfig;
  isParsing: boolean;
  isExportDialogOpen: boolean;
  error: string | null;
  timer: TimerState;
  drawing: DrawingState;
  slideTimings: SlideTiming[];
  slideStartTime: number;
  isTimerReportOpen: boolean;
  timeReport: TimeReport | null;
  outlineVisible: boolean;
  recording: {
    isRecording: boolean;
    startTime: number;
    timestamps: { slideIndex: number; timestamp: number }[];
    recordings: Recording[];
  };
  playback: PlaybackState;

  setMarkdown: (md: string) => void;
  parseMarkdownContent: (md: string) => Promise<void>;
  setTheme: (theme: string) => void;
  setTransition: (transition: PresentationConfig['transition']) => void;
  setCurrentSlide: (index: number) => void;
  nextSlide: () => void;
  prevSlide: () => void;
  nextFragment: () => boolean;
  prevFragment: () => boolean;
  resetFragments: () => void;
  setIsFullscreen: (value: boolean) => void;
  setIsSpeakerView: (value: boolean) => void;
  setExportDialogOpen: (value: boolean) => void;
  setError: (error: string | null) => void;

  startTimer: () => void;
  stopTimer: () => void;
  resetTimer: () => void;
  toggleTimer: () => void;
  setTotalDuration: (minutes: number) => void;
  setCountdownMode: (enabled: boolean) => void;
  updateTimer: () => void;
  generateTimeReport: () => TimeReport | null;
  setTimerReportOpen: (open: boolean) => void;

  toggleDrawingMode: () => void;
  setDrawingMode: (enabled: boolean) => void;
  addAnnotationPath: (slideIndex: number, path: { x: number; y: number }[]) => void;
  clearAnnotations: (slideIndex: number) => void;
  clearAllAnnotations: () => void;

  toggleOutline: () => void;
  setOutlineVisible: (visible: boolean) => void;
  reorderSlides: (fromIndex: number, toIndex: number) => void;

  startRecording: () => void;
  stopRecording: () => void;
  saveRecording: () => Recording | null;
  loadRecording: (recording: Recording) => void;
  startPlayback: () => void;
  stopPlayback: () => void;
  setPlaybackTime: (time: number) => void;
  deleteRecording: (id: string) => void;
}

const initialConfig: PresentationConfig = {
  theme: 'business-blue',
  transition: 'fade',
  aspectRatio: '16:9',
  title: '',
  author: '',
};

const initialPresentationState: PresentationState = {
  currentSlide: 0,
  totalSlides: 0,
  currentFragment: -1,
  totalFragments: 0,
  isFullscreen: false,
  isSpeakerView: false,
};

const initialTimerState: TimerState = {
  isRunning: false,
  elapsedTime: 0,
  totalDuration: 30 * 60,
  isCountdownMode: true,
  warningThreshold: 5 * 60,
};

const initialDrawingState: DrawingState = {
  isDrawingMode: false,
  annotations: [],
  currentPath: null,
};

export const useAppStore = create<AppState>((set, get) => ({
  markdown: '',
  parsedData: null,
  presentationState: initialPresentationState,
  config: initialConfig,
  isParsing: false,
  isExportDialogOpen: false,
  error: null,
  timer: initialTimerState,
  drawing: initialDrawingState,
  slideTimings: [],
  slideStartTime: 0,
  isTimerReportOpen: false,
  timeReport: null,
  outlineVisible: true,
  recording: {
    isRecording: false,
    startTime: 0,
    timestamps: [],
    recordings: [],
  },
  playback: {
    isPlaying: false,
    currentTime: 0,
    recording: null,
  },

  setMarkdown: (md: string) => {
    set({ markdown: md });
  },

  parseMarkdownContent: async (md: string) => {
    set({ isParsing: true, error: null });
    try {
      const parsed = await parseMarkdown(md);

      if (parsed.config.theme !== get().config.theme) {
        applyTheme(parsed.config.theme);
      }

      const slideTimings = parsed.slides.map((slide, index) => ({
        slideIndex: index,
        actualTime: 0,
        suggestedTime: slide.directives.suggestedTime || 0,
      }));

      set({
        parsedData: parsed,
        config: parsed.config,
        slideTimings,
        presentationState: {
          ...get().presentationState,
          totalSlides: parsed.slides.length,
          currentSlide: 0,
          currentFragment: -1,
          totalFragments: 0,
        },
      });
    } catch (err) {
      set({ error: err instanceof Error ? err.message : '解析失败' });
    } finally {
      set({ isParsing: false });
    }
  },

  setTheme: (theme: string) => {
    applyTheme(theme);
    set((state) => ({
      config: { ...state.config, theme },
    }));
  },

  setTransition: (transition: PresentationConfig['transition']) => {
    set((state) => ({
      config: { ...state.config, transition },
    }));
  },

  setCurrentSlide: (index: number) => {
    const { parsedData, timer, slideStartTime, slideTimings } = get();
    if (!parsedData) return;

    const totalSlides = parsedData.slides.length;
    const safeIndex = Math.max(0, Math.min(index, totalSlides - 1));
    const currentSlideData = parsedData.slides[safeIndex];

    if (timer.isRunning && slideStartTime > 0) {
      const currentIndex = get().presentationState.currentSlide;
      const timeSpent = Date.now() - slideStartTime;
      const updatedTimings = [...slideTimings];
      if (updatedTimings[currentIndex]) {
        updatedTimings[currentIndex] = {
          ...updatedTimings[currentIndex],
          actualTime: updatedTimings[currentIndex].actualTime + Math.floor(timeSpent / 1000),
        };
      }
      set({ slideTimings: updatedTimings });
    }

    const { recording } = get();
    if (recording.isRecording) {
      const newTimestamp = {
        slideIndex: safeIndex,
        timestamp: Date.now() - recording.startTime,
      };
      set((state) => ({
        recording: {
          ...state.recording,
          timestamps: [...state.recording.timestamps, newTimestamp],
        },
      }));
    }

    set((state) => ({
      slideStartTime: timer.isRunning ? Date.now() : 0,
      presentationState: {
        ...state.presentationState,
        currentSlide: safeIndex,
        currentFragment: -1,
        totalFragments: currentSlideData?.fragments.length || 0,
      },
    }));
  },

  nextSlide: () => {
    const { presentationState, parsedData } = get();
    if (!parsedData) return;

    if (presentationState.currentSlide < parsedData.slides.length - 1) {
      get().setCurrentSlide(presentationState.currentSlide + 1);
    }
  },

  prevSlide: () => {
    const { presentationState, parsedData } = get();
    if (!parsedData) return;

    if (presentationState.currentSlide > 0) {
      get().setCurrentSlide(presentationState.currentSlide - 1);
    }
  },

  nextFragment: () => {
    const { presentationState } = get();
    if (presentationState.currentFragment < presentationState.totalFragments - 1) {
      set((state) => ({
        presentationState: {
          ...state.presentationState,
          currentFragment: state.presentationState.currentFragment + 1,
        },
      }));
      return true;
    }
    return false;
  },

  prevFragment: () => {
    const { presentationState } = get();
    if (presentationState.currentFragment >= 0) {
      set((state) => ({
        presentationState: {
          ...state.presentationState,
          currentFragment: state.presentationState.currentFragment - 1,
        },
      }));
      return true;
    }
    return false;
  },

  resetFragments: () => {
    set((state) => ({
      presentationState: {
        ...state.presentationState,
        currentFragment: -1,
      },
    }));
  },

  setIsFullscreen: (value: boolean) => {
    set((state) => ({
      presentationState: {
        ...state.presentationState,
        isFullscreen: value,
      },
    }));
  },

  setIsSpeakerView: (value: boolean) => {
    set((state) => ({
      presentationState: {
        ...state.presentationState,
        isSpeakerView: value,
      },
    }));
  },

  setExportDialogOpen: (value: boolean) => {
    set({ isExportDialogOpen: value });
  },

  setError: (error: string | null) => {
    set({ error });
  },

  startTimer: () => {
    set((state) => ({
      timer: { ...state.timer, isRunning: true },
      slideStartTime: Date.now(),
    }));
  },

  stopTimer: () => {
    const { timer, slideStartTime, slideTimings, presentationState } = get();

    if (timer.isRunning && slideStartTime > 0) {
      const timeSpent = Date.now() - slideStartTime;
      const updatedTimings = [...slideTimings];
      if (updatedTimings[presentationState.currentSlide]) {
        updatedTimings[presentationState.currentSlide] = {
          ...updatedTimings[presentationState.currentSlide],
          actualTime:
            updatedTimings[presentationState.currentSlide].actualTime +
            Math.floor(timeSpent / 1000),
        };
      }
      set({ slideTimings: updatedTimings });
    }

    set((state) => ({
      timer: { ...state.timer, isRunning: false },
      slideStartTime: 0,
    }));
  },

  resetTimer: () => {
    const { parsedData } = get();
    const slideTimings =
      parsedData?.slides.map((slide, index) => ({
        slideIndex: index,
        actualTime: 0,
        suggestedTime: slide.directives.suggestedTime || 0,
      })) || [];

    set({
      timer: {
        ...get().timer,
        isRunning: false,
        elapsedTime: 0,
      },
      slideStartTime: 0,
      slideTimings,
      timeReport: null,
      isTimerReportOpen: false,
    });
  },

  toggleTimer: () => {
    if (get().timer.isRunning) {
      get().stopTimer();
    } else {
      get().startTimer();
    }
  },

  setTotalDuration: (minutes: number) => {
    set((state) => ({
      timer: { ...state.timer, totalDuration: minutes * 60 },
    }));
  },

  setCountdownMode: (enabled: boolean) => {
    set((state) => ({
      timer: { ...state.timer, isCountdownMode: enabled },
    }));
  },

  updateTimer: () => {
    set((state) => ({
      timer: {
        ...state.timer,
        elapsedTime: state.timer.elapsedTime + 1,
      },
    }));
  },

  generateTimeReport: (): TimeReport | null => {
    const { slideTimings, timer, parsedData } = get();
    if (!parsedData) return null;

    const totalTime = slideTimings.reduce((sum, t) => sum + t.actualTime, 0);
    const totalSuggestedTime = slideTimings.reduce((sum, t) => sum + t.suggestedTime, 0);

    const report: TimeReport = {
      totalTime,
      totalSuggestedTime,
      slideTimings,
    };

    set({ timeReport: report, isTimerReportOpen: true });
    return report;
  },

  setTimerReportOpen: (open: boolean) => {
    set({ isTimerReportOpen: open });
  },

  toggleDrawingMode: () => {
    set((state) => ({
      drawing: {
        ...state.drawing,
        isDrawingMode: !state.drawing.isDrawingMode,
      },
    }));
  },

  setDrawingMode: (enabled: boolean) => {
    set((state) => ({
      drawing: {
        ...state.drawing,
        isDrawingMode: enabled,
      },
    }));
  },

  addAnnotationPath: (slideIndex: number, path: { x: number; y: number }[]) => {
    if (path.length < 2) return;

    set((state) => {
      const existingIndex = state.drawing.annotations.findIndex(
        (a) => a.slideIndex === slideIndex
      );
      const newPath = {
        points: path,
        color: '#ef4444',
        width: 3,
      };

      let newAnnotations;
      if (existingIndex >= 0) {
        newAnnotations = [...state.drawing.annotations];
        newAnnotations[existingIndex] = {
          ...newAnnotations[existingIndex],
          paths: [...newAnnotations[existingIndex].paths, newPath],
        };
      } else {
        newAnnotations = [
          ...state.drawing.annotations,
          { slideIndex, paths: [newPath] },
        ];
      }

      return {
        drawing: {
          ...state.drawing,
          annotations: newAnnotations,
          currentPath: null,
        },
      };
    });
  },

  clearAnnotations: (slideIndex: number) => {
    set((state) => ({
      drawing: {
        ...state.drawing,
        annotations: state.drawing.annotations.filter(
          (a) => a.slideIndex !== slideIndex
        ),
      },
    }));
  },

  clearAllAnnotations: () => {
    set((state) => ({
      drawing: {
        ...state.drawing,
        annotations: [],
      },
    }));
  },

  toggleOutline: () => {
    set((state) => ({
      outlineVisible: !state.outlineVisible,
    }));
  },

  setOutlineVisible: (visible: boolean) => {
    set({ outlineVisible: visible });
  },

  reorderSlides: (fromIndex: number, toIndex: number) => {
    const { markdown, parsedData } = get();
    if (!parsedData || fromIndex === toIndex) return;

    const { parseFrontmatter } = require('@/utils/frontmatter');
    const { config, content } = parseFrontmatter(markdown);

    const slideContents = content
      .split(/^---\s*$/m)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    const [removed] = slideContents.splice(fromIndex, 1);
    slideContents.splice(toIndex, 0, removed);

    let frontmatterStr = '---\n';
    Object.entries(config).forEach(([key, value]) => {
      frontmatterStr += `${key}: ${value}\n`;
    });
    frontmatterStr += '---\n\n';

    const newMarkdown = frontmatterStr + slideContents.join('\n\n---\n\n');

    set({ markdown: newMarkdown });
    get().parseMarkdownContent(newMarkdown);
  },

  startRecording: () => {
    const { presentationState } = get();
    set((state) => ({
      recording: {
        ...state.recording,
        isRecording: true,
        startTime: Date.now(),
        timestamps: [
          {
            slideIndex: presentationState.currentSlide,
            timestamp: 0,
          },
        ],
      },
    }));
  },

  stopRecording: () => {
    set((state) => ({
      recording: {
        ...state.recording,
        isRecording: false,
      },
    }));
  },

  saveRecording: (): Recording | null => {
    const { recording, parsedData } = get();
    if (!parsedData || recording.timestamps.length === 0) return null;

    const newRecording: Recording = {
      id: `rec-${Date.now()}`,
      createdAt: Date.now(),
      totalSlides: parsedData.slides.length,
      timestamps: recording.timestamps,
      duration: Date.now() - recording.startTime,
    };

    set((state) => ({
      recording: {
        ...state.recording,
        recordings: [...state.recording.recordings, newRecording],
        timestamps: [],
        startTime: 0,
      },
    }));

    return newRecording;
  },

  loadRecording: (recording: Recording) => {
    set((state) => ({
      playback: {
        ...state.playback,
        recording,
        currentTime: 0,
        isPlaying: false,
      },
    }));
  },

  startPlayback: () => {
    const { playback } = get();
    if (!playback.recording) return;
    set((state) => ({
      playback: {
        ...state.playback,
        isPlaying: true,
      },
    }));
  },

  stopPlayback: () => {
    set((state) => ({
      playback: {
        ...state.playback,
        isPlaying: false,
      },
    }));
  },

  setPlaybackTime: (time: number) => {
    const { playback } = get();
    if (!playback.recording) return;

    const timestamps = playback.recording.timestamps;
    let targetSlide = 0;

    for (let i = timestamps.length - 1; i >= 0; i--) {
      if (time >= timestamps[i].timestamp) {
        targetSlide = timestamps[i].slideIndex;
        break;
      }
    }

    get().setCurrentSlide(targetSlide);

    set((state) => ({
      playback: {
        ...state.playback,
        currentTime: time,
      },
    }));
  },

  deleteRecording: (id: string) => {
    set((state) => ({
      recording: {
        ...state.recording,
        recordings: state.recording.recordings.filter((r) => r.id !== id),
      },
    }));
  },
}));

export const initializeTheme = () => {
  const savedTheme = getSavedTheme();
  applyTheme(savedTheme);
  return savedTheme;
};

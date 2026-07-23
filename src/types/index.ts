export interface Fragment {
  id: number;
  content: string;
  visible: boolean;
}

export interface SlideDirectives {
  layout?: 'default' | 'two-column';
  background?: string;
  class?: string;
  suggestedTime?: number;
}

export interface Slide {
  id: number;
  content: string;
  notes: string;
  fragments: Fragment[];
  html: string;
  directives: SlideDirectives;
  title: string;
}

export interface SlideTiming {
  slideIndex: number;
  actualTime: number;
  suggestedTime: number;
}

export interface TimeReport {
  totalTime: number;
  totalSuggestedTime: number;
  slideTimings: SlideTiming[];
}

export interface DrawingPoint {
  x: number;
  y: number;
}

export interface DrawingPath {
  points: DrawingPoint[];
  color: string;
  width: number;
}

export interface SlideAnnotation {
  slideIndex: number;
  paths: DrawingPath[];
}

export interface Recording {
  id: string;
  createdAt: number;
  totalSlides: number;
  timestamps: { slideIndex: number; timestamp: number }[];
  duration: number;
}

export interface PlaybackState {
  isPlaying: boolean;
  currentTime: number;
  recording: Recording | null;
}

export interface Theme {
  id: string;
  name: string;
  description: string;
}

export type TransitionType = 'fade' | 'slide' | 'zoom';
export type AspectRatio = '16:9' | '4:3';

export interface PresentationConfig {
  theme: string;
  transition: TransitionType;
  aspectRatio: AspectRatio;
  title: string;
  author: string;
}

export interface PresentationState {
  currentSlide: number;
  totalSlides: number;
  currentFragment: number;
  totalFragments: number;
  isFullscreen: boolean;
  isSpeakerView: boolean;
}

export interface ParsedMarkdown {
  slides: Slide[];
  config: PresentationConfig;
}

export interface CollaborationState {
  sessionId: string;
  currentSlide: number;
  currentFragment: number;
  timestamp: number;
}

export type ExportFormat = 'pdf' | 'html' | 'png';

export interface ExportOptions {
  format: ExportFormat;
  aspectRatio: AspectRatio;
  includeNotes?: boolean;
}

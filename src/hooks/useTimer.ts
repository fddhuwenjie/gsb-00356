import { useState, useEffect, useRef, useCallback } from 'react';

interface TimerState {
  elapsedTime: number;
  isRunning: boolean;
  totalDuration: number;
  isCountdownMode: boolean;
  warningThreshold: number;
}

interface TimerStatus {
  isWarning: boolean;
  isOvertime: boolean;
  remainingTime: number;
  displayTime: string;
}

export const useTimer = (
  autoStart: boolean = false,
  totalDuration: number = 30 * 60,
  isCountdownMode: boolean = true,
  warningThreshold: number = 5 * 60
) => {
  const [state, setState] = useState<TimerState>({
    elapsedTime: 0,
    isRunning: autoStart,
    totalDuration,
    isCountdownMode,
    warningThreshold,
  });
  const intervalRef = useRef<number | null>(null);
  const onTickRef = useRef<(() => void) | null>(null);

  const start = useCallback(() => {
    setState((s) => ({ ...s, isRunning: true }));
  }, []);

  const stop = useCallback(() => {
    setState((s) => ({ ...s, isRunning: false }));
  }, []);

  const reset = useCallback(() => {
    setState((s) => ({ ...s, elapsedTime: 0, isRunning: false }));
  }, []);

  const toggle = useCallback(() => {
    setState((s) => ({ ...s, isRunning: !s.isRunning }));
  }, []);

  const setTotalDuration = useCallback((minutes: number) => {
    setState((s) => ({ ...s, totalDuration: minutes * 60 }));
  }, []);

  const setCountdownMode = useCallback((enabled: boolean) => {
    setState((s) => ({ ...s, isCountdownMode: enabled }));
  }, []);

  const setWarningThreshold = useCallback((minutes: number) => {
    setState((s) => ({ ...s, warningThreshold: minutes * 60 }));
  }, []);

  const setOnTick = useCallback((callback: () => void) => {
    onTickRef.current = callback;
  }, []);

  useEffect(() => {
    if (state.isRunning) {
      intervalRef.current = window.setInterval(() => {
        setState((s) => ({ ...s, elapsedTime: s.elapsedTime + 1 }));
        if (onTickRef.current) {
          onTickRef.current();
        }
      }, 1000);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [state.isRunning]);

  const formatTime = useCallback((totalSeconds: number): string => {
    const absSeconds = Math.abs(totalSeconds);
    const hours = Math.floor(absSeconds / 3600);
    const minutes = Math.floor((absSeconds % 3600) / 60);
    const seconds = absSeconds % 60;

    const prefix = totalSeconds < 0 ? '-' : '';

    if (hours > 0) {
      return `${prefix}${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
    return `${prefix}${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }, []);

  const status: TimerStatus = {
    remainingTime: state.totalDuration - state.elapsedTime,
    isWarning:
      state.isCountdownMode &&
      state.totalDuration - state.elapsedTime <= state.warningThreshold &&
      state.totalDuration - state.elapsedTime > 0,
    isOvertime: state.isCountdownMode && state.elapsedTime >= state.totalDuration,
    displayTime: state.isCountdownMode
      ? formatTime(state.totalDuration - state.elapsedTime)
      : formatTime(state.elapsedTime),
  };

  return {
    ...state,
    ...status,
    formattedTime: status.displayTime,
    start,
    stop,
    reset,
    toggle,
    setTotalDuration,
    setCountdownMode,
    setWarningThreshold,
    setOnTick,
  };
};

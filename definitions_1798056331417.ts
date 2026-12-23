import type { PluginListenerHandle } from '@capacitor/core';

export type NativeTimerMode = 'pomodoro' | 'stopwatch';
export type NativeTimerPhase = 'focus' | 'shortBreak' | 'longBreak';
export type NativeTimerStatus = 'idle' | 'running' | 'paused' | 'completed';

export interface NativeTimerSnapshot {
  mode: NativeTimerMode;
  phase: NativeTimerPhase;
  status: NativeTimerStatus;
  durationSeconds: number;
  accumulatedSeconds: number;
  startedAtMs: number | null;
  targetEndAtMs: number | null;
  pomodoroCycle: number;
  cyclesBeforeLongBreak: number;
  activeTopic: string;
  activeSubjectName: string;
  sessionStartedAtIso: string;
  overlayEnabled: boolean;
  notificationsEnabled: boolean;
  soundAlertsEnabled: boolean;
  updatedAtMs: number;
  pendingCompletionId: string;
  pendingCompletionPhase: string;
  pendingCompletionFocusSeconds: number;
  pendingCompletionAtMs: number | null;
}

export interface SpaceTimerStatus {
  /** True only when running inside the native Android Capacitor shell */
  isNative: boolean;
  overlayPermission: boolean;
  notificationPermission: 'granted' | 'denied' | 'prompt' | 'unsupported';
  exactAlarmAllowed: boolean;
  overlayEnabled: boolean;
  state: NativeTimerSnapshot;
}

export interface SyncStateOptions {
  mode: NativeTimerMode;
  phase: NativeTimerPhase;
  status: NativeTimerStatus;
  durationSeconds: number;
  accumulatedSeconds: number;
  startedAtMs: number | null;
  pomodoroCycle: number;
  cyclesBeforeLongBreak: number;
  activeTopic: string;
  activeSubjectName: string;
  sessionStartedAtIso: string;
  overlayEnabled: boolean;
  notificationsEnabled: boolean;
  soundAlertsEnabled: boolean;
}

export interface SpaceTimerPlugin {
  getStatus(): Promise<SpaceTimerStatus>;
  requestOverlayPermission(): Promise<SpaceTimerStatus>;
  requestNotificationPermission(): Promise<SpaceTimerStatus>;
  requestExactAlarmPermission(): Promise<SpaceTimerStatus>;
  syncState(options: SyncStateOptions): Promise<SpaceTimerStatus>;
  setOverlayEnabled(options: { enabled: boolean }): Promise<SpaceTimerStatus>;
  clearPendingCompletion(options: { completionId: string }): Promise<SpaceTimerStatus>;
  notifyCompleted(options: {
    completionId: string;
    completedPhase: NativeTimerPhase;
    subjectName: string;
    allowSound: boolean;
  }): Promise<SpaceTimerStatus>;
  addListener(
    eventName: 'timerStateChanged',
    listenerFunc: (status: SpaceTimerStatus) => void
  ): Promise<PluginListenerHandle>;
}

import { WebPlugin } from '@capacitor/core';
import type {
  SpaceTimerPlugin,
  SpaceTimerStatus,
  SyncStateOptions,
} from './definitions';

/**
 * Honest web fallback: reports `isNative: false` and never simulates an Android
 * floating overlay window inside the browser preview.
 */
export class SpaceTimerWeb extends WebPlugin implements SpaceTimerPlugin {
  private lastState: SpaceTimerStatus['state'] = {
    mode: 'pomodoro',
    phase: 'focus',
    status: 'idle',
    durationSeconds: 3000,
    accumulatedSeconds: 0,
    startedAtMs: null,
    targetEndAtMs: null,
    pomodoroCycle: 1,
    cyclesBeforeLongBreak: 3,
    activeTopic: '',
    activeSubjectName: '',
    sessionStartedAtIso: '',
    overlayEnabled: false,
    notificationsEnabled: true,
    soundAlertsEnabled: true,
    updatedAtMs: 0,
    pendingCompletionId: '',
    pendingCompletionPhase: '',
    pendingCompletionFocusSeconds: 0,
    pendingCompletionAtMs: null,
  };

  private getWebNotifPerm(): SpaceTimerStatus['notificationPermission'] {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'unsupported';
    }
    if (Notification.permission === 'granted') return 'granted';
    if (Notification.permission === 'denied') return 'denied';
    return 'prompt';
  }

  private status(): SpaceTimerStatus {
    return {
      isNative: false,
      overlayPermission: false,
      notificationPermission: this.getWebNotifPerm(),
      exactAlarmAllowed: false,
      overlayEnabled: false,
      state: { ...this.lastState },
    };
  }

  async getStatus(): Promise<SpaceTimerStatus> {
    return this.status();
  }

  async requestOverlayPermission(): Promise<SpaceTimerStatus> {
    return this.status();
  }

  async requestNotificationPermission(): Promise<SpaceTimerStatus> {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      try {
        await Notification.requestPermission();
      } catch {
        // ignore
      }
    }
    return this.status();
  }

  async requestExactAlarmPermission(): Promise<SpaceTimerStatus> {
    return this.status();
  }

  async syncState(options: SyncStateOptions): Promise<SpaceTimerStatus> {
    this.lastState = {
      ...this.lastState,
      ...options,
      targetEndAtMs:
        options.status === 'running' && options.mode === 'pomodoro' && options.startedAtMs
          ? options.startedAtMs +
            Math.max(0, (options.durationSeconds - options.accumulatedSeconds) * 1000)
          : null,
      overlayEnabled: false,
      updatedAtMs: Date.now(),
    };
    return this.status();
  }

  async setOverlayEnabled(): Promise<SpaceTimerStatus> {
    return this.status();
  }

  async clearPendingCompletion(): Promise<SpaceTimerStatus> {
    return this.status();
  }

  async notifyCompleted(): Promise<SpaceTimerStatus> {
    return this.status();
  }
}

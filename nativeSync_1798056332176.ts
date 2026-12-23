import type { TimerState } from '../types/space';
import type { NativeTimerSnapshot, SyncStateOptions } from '../../plugins/space-timer/src/definitions';

/**
 * Generates a deterministic unique ID for a timer phase completion so both native
 * AlarmManager alerts and in-app session logs strictly avoid duplicates.
 */
export function buildCompletionId(timer: Pick<TimerState, 'sessionStartedAtIso' | 'startedAtMs' | 'phase' | 'pomodoroCycle'>): string {
  const anchor = timer.sessionStartedAtIso || (timer.startedAtMs ? String(timer.startedAtMs) : 'unknown');
  return `${anchor}_${timer.phase}_${timer.pomodoroCycle}`;
}

/**
 * Builds the payload sent from JS to the native Android SpaceTimer plugin.
 */
export function buildNativeSyncPayload(
  timer: TimerState,
  opts: {
    subjectName: string;
    overlayEnabled: boolean;
    notificationsEnabled: boolean;
    soundAlertsEnabled: boolean;
  }
): SyncStateOptions {
  return {
    mode: timer.mode,
    phase: timer.phase,
    status: timer.status,
    durationSeconds: timer.durationSeconds,
    accumulatedSeconds: timer.accumulatedSeconds,
    startedAtMs: timer.startedAtMs,
    pomodoroCycle: timer.pomodoroCycle,
    cyclesBeforeLongBreak: timer.cyclesBeforeLongBreak,
    activeTopic: timer.activeTopic,
    activeSubjectName: opts.subjectName,
    sessionStartedAtIso: timer.sessionStartedAtIso ?? '',
    overlayEnabled: opts.overlayEnabled,
    notificationsEnabled: opts.notificationsEnabled,
    soundAlertsEnabled: opts.soundAlertsEnabled,
  };
}

export interface ReconcileResult {
  shouldAdoptNativeState: boolean;
  nextTimer: TimerState;
  nextOverlayEnabled: boolean;
  pendingCompletion: {
    completionId: string;
    phase: TimerState['phase'];
    focusSeconds: number;
    completedAtMs: number;
  } | null;
}

/**
 * Reconciles authoritative native Android timer state (e.g. modified from floating overlay,
 * notification Pause/Resume/Close actions, or AlarmManager completion while app was killed)
 * back into the React timer state without losing local subject/task references.
 */
export function reconcileNativeSnapshot(
  localTimer: TimerState,
  localUpdatedAtMs: number,
  nativeSnap: NativeTimerSnapshot,
  lastHandledCompletionId: string | null
): ReconcileResult {
  const hasNewPendingCompletion =
    Boolean(nativeSnap.pendingCompletionId) &&
    nativeSnap.pendingCompletionId !== lastHandledCompletionId;

  const pendingCompletion = hasNewPendingCompletion
    ? {
        completionId: nativeSnap.pendingCompletionId,
        phase: (nativeSnap.pendingCompletionPhase as TimerState['phase']) || 'focus',
        focusSeconds: Math.max(0, Math.round(nativeSnap.pendingCompletionFocusSeconds || 0)),
        completedAtMs: nativeSnap.pendingCompletionAtMs ?? Date.now(),
      }
    : null;

  const nativeIsNewer = nativeSnap.updatedAtMs > localUpdatedAtMs;
  const shouldAdoptNativeState =
    nativeIsNewer &&
    (nativeSnap.status !== localTimer.status ||
      nativeSnap.mode !== localTimer.mode ||
      nativeSnap.phase !== localTimer.phase ||
      Math.abs(nativeSnap.accumulatedSeconds - localTimer.accumulatedSeconds) > 0.5 ||
      nativeSnap.startedAtMs !== localTimer.startedAtMs);

  const nextTimer: TimerState = shouldAdoptNativeState
    ? {
        ...localTimer,
        mode: nativeSnap.mode,
        phase: nativeSnap.phase,
        status: nativeSnap.status,
        durationSeconds: nativeSnap.durationSeconds,
        accumulatedSeconds: nativeSnap.accumulatedSeconds,
        startedAtMs: nativeSnap.startedAtMs,
        pomodoroCycle: nativeSnap.pomodoroCycle,
        cyclesBeforeLongBreak: nativeSnap.cyclesBeforeLongBreak,
        sessionStartedAtIso: nativeSnap.sessionStartedAtIso || localTimer.sessionStartedAtIso,
      }
    : localTimer;

  return {
    shouldAdoptNativeState,
    nextTimer,
    nextOverlayEnabled: nativeSnap.overlayEnabled,
    pendingCompletion,
  };
}

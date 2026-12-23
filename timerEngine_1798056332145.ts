import type {
  ActiveStudySession,
  StudySession,
  TimerPhase,
  TimerState,
  UserSettings,
} from '../types/space';

export const MIN_PHASE_SECONDS = 60;
export const MIN_TEST_PHASE_SECONDS = 10;
export const MAX_PHASE_SECONDS = 180 * 60;

export function isBreakPhase(phase: TimerPhase): boolean {
  return phase === 'shortBreak' || phase === 'longBreak';
}

export function getPhaseDurationSeconds(
  phase: TimerPhase,
  settings: Pick<UserSettings, 'focusDurationMinutes' | 'shortBreakMinutes' | 'longBreakMinutes'>,
  minSeconds: number = MIN_PHASE_SECONDS
): number {
  if (phase === 'focus') return clampSeconds(settings.focusDurationMinutes * 60, minSeconds);
  if (phase === 'shortBreak') return clampSeconds(settings.shortBreakMinutes * 60, minSeconds);
  return clampSeconds(settings.longBreakMinutes * 60, minSeconds);
}

export function clampSeconds(seconds: number, minSeconds: number = MIN_PHASE_SECONDS): number {
  if (!Number.isFinite(seconds)) return minSeconds;
  return Math.max(minSeconds, Math.min(MAX_PHASE_SECONDS, Math.round(seconds)));
}

/**
 * Returns the exact elapsed seconds at `nowMs`, strictly derived from wall-clock timestamps
 * so the timer stays accurate across minimized tabs, screen locks, and app restarts.
 */
export function computeElapsedSeconds(timer: TimerState, nowMs: number = Date.now()): number {
  if (timer.status === 'running' && timer.startedAtMs !== null) {
    const deltaSec = Math.max(0, (nowMs - timer.startedAtMs) / 1000);
    return timer.accumulatedSeconds + deltaSec;
  }
  return timer.accumulatedSeconds;
}

/**
 * Returns the displayed seconds (remaining for Pomodoro, elapsed for Stopwatch).
 */
export function computeDisplaySeconds(timer: TimerState, nowMs: number = Date.now()): number {
  const elapsed = computeElapsedSeconds(timer, nowMs);
  if (timer.mode === 'stopwatch') {
    return Math.floor(elapsed);
  }
  const remaining = Math.max(0, timer.durationSeconds - elapsed);
  return Math.ceil(remaining - 0.001);
}

/**
 * Checks whether a running Pomodoro phase has reached zero as of `nowMs`.
 */
export function isPhaseComplete(timer: TimerState, nowMs: number = Date.now()): boolean {
  if (timer.mode !== 'pomodoro' || timer.status !== 'running') return false;
  return computeElapsedSeconds(timer, nowMs) >= timer.durationSeconds;
}

/**
 * Returns fractional progress (0..1) of the active Pomodoro phase.
 */
export function computeTimerProgress(timer: TimerState, nowMs: number = Date.now()): number {
  if (timer.mode === 'stopwatch') {
    const elapsed = computeElapsedSeconds(timer, nowMs);
    return (elapsed % 60) / 60;
  }
  if (timer.durationSeconds <= 0) return 0;
  const elapsed = computeElapsedSeconds(timer, nowMs);
  return Math.max(0, Math.min(1, elapsed / timer.durationSeconds));
}

export function startTimerState(timer: TimerState, nowMs: number = Date.now()): TimerState {
  if (timer.status === 'running') return timer;
  const isFresh = timer.status === 'idle' || timer.status === 'completed';
  const accumulated = isFresh ? 0 : timer.accumulatedSeconds;
  return {
    ...timer,
    status: 'running',
    accumulatedSeconds: accumulated,
    startedAtMs: nowMs,
    sessionStartedAtIso:
      isFresh || !timer.sessionStartedAtIso
        ? new Date(nowMs).toISOString()
        : timer.sessionStartedAtIso,
  };
}

export function pauseTimerState(timer: TimerState, nowMs: number = Date.now()): TimerState {
  if (timer.status !== 'running') return timer;
  const elapsed = computeElapsedSeconds(timer, nowMs);
  return {
    ...timer,
    status: 'paused',
    accumulatedSeconds:
      timer.mode === 'pomodoro' ? Math.min(timer.durationSeconds, elapsed) : elapsed,
    startedAtMs: null,
  };
}

export function resetTimerState(timer: TimerState): TimerState {
  return {
    ...timer,
    status: 'idle',
    accumulatedSeconds: 0,
    startedAtMs: null,
    sessionStartedAtIso: null,
  };
}

export function adjustTimerDuration(
  timer: TimerState,
  deltaSeconds: number,
  minSeconds: number = MIN_PHASE_SECONDS
): TimerState {
  if (timer.mode !== 'pomodoro') return timer;
  const nextDuration = clampSeconds(timer.durationSeconds + deltaSeconds, minSeconds);
  const nextAccumulated = Math.min(timer.accumulatedSeconds, Math.max(0, nextDuration - 1));
  return {
    ...timer,
    durationSeconds: nextDuration,
    accumulatedSeconds: timer.status === 'idle' ? 0 : nextAccumulated,
  };
}

/**
 * Computes exact focused elapsed seconds for an active study session using wall-clock timestamps.
 * Always returns 0 for breaks so break time is never counted as focused study time.
 */
export function computeActiveSessionElapsed(
  session: ActiveStudySession | null,
  nowMs: number = Date.now()
): number {
  if (!session || isBreakPhase(session.phase)) return 0;
  let elapsed = session.accumulatedSeconds;
  if (session.status === 'running' && session.resumedAtMs !== null) {
    elapsed += Math.max(0, (nowMs - session.resumedAtMs) / 1000);
  }
  if (session.mode === 'pomodoro' && session.durationSeconds > 0) {
    return Math.min(session.durationSeconds, Math.max(0, elapsed));
  }
  return Math.max(0, elapsed);
}

export function createActiveSessionFromTimer(
  timer: TimerState,
  id: string,
  nowMs: number = Date.now()
): ActiveStudySession | null {
  if (isBreakPhase(timer.phase)) return null;
  const iso = new Date(nowMs).toISOString();
  return {
    id,
    subjectId: timer.activeSubjectId,
    taskId: timer.activeTaskId,
    topic: timer.activeTopic,
    mode: timer.mode,
    phase: 'focus',
    status: timer.status === 'paused' ? 'paused' : 'running',
    startedAt: timer.sessionStartedAtIso || iso,
    resumedAtMs: timer.status === 'paused' ? null : (timer.startedAtMs ?? nowMs),
    accumulatedSeconds: Math.max(0, timer.accumulatedSeconds),
    durationSeconds: timer.mode === 'pomodoro' ? timer.durationSeconds : 0,
    lastUpdatedAt: iso,
  };
}

export function pauseActiveSession(
  session: ActiveStudySession | null,
  nowMs: number = Date.now()
): ActiveStudySession | null {
  if (!session || isBreakPhase(session.phase)) return null;
  if (session.status === 'paused') return session;
  return {
    ...session,
    status: 'paused',
    accumulatedSeconds: computeActiveSessionElapsed(session, nowMs),
    resumedAtMs: null,
    lastUpdatedAt: new Date(nowMs).toISOString(),
  };
}

export function resumeActiveSession(
  session: ActiveStudySession | null,
  nowMs: number = Date.now()
): ActiveStudySession | null {
  if (!session || isBreakPhase(session.phase)) return null;
  if (session.status === 'running') return session;
  return {
    ...session,
    status: 'running',
    resumedAtMs: nowMs,
    lastUpdatedAt: new Date(nowMs).toISOString(),
  };
}

/**
 * Reconciles an active session record against an updated TimerState (for reload upgrades or native overlay sync).
 */
export function syncActiveSessionFromTimer(
  existing: ActiveStudySession | null,
  timer: TimerState,
  nowMs: number,
  createIdFn: () => string
): ActiveStudySession | null {
  if (isBreakPhase(timer.phase) || timer.status === 'idle' || timer.status === 'completed') {
    return null;
  }
  const iso = new Date(nowMs).toISOString();
  if (!existing || isBreakPhase(existing.phase)) {
    return createActiveSessionFromTimer(timer, createIdFn(), nowMs);
  }
  return {
    ...existing,
    subjectId: timer.activeSubjectId,
    taskId: timer.activeTaskId,
    topic: timer.activeTopic,
    mode: timer.mode,
    phase: 'focus',
    status: timer.status === 'running' ? 'running' : 'paused',
    resumedAtMs: timer.status === 'running' ? (timer.startedAtMs ?? nowMs) : null,
    accumulatedSeconds: Math.max(0, timer.accumulatedSeconds),
    durationSeconds: timer.mode === 'pomodoro' ? timer.durationSeconds : 0,
    startedAt: existing.startedAt || timer.sessionStartedAtIso || iso,
    lastUpdatedAt: iso,
  };
}

/**
 * Projects an active running/paused focus session onto the saved session list for real-time analytics
 * without mutating persisted history or creating duplicate session IDs.
 * Breaks are strictly excluded.
 */
export function buildLiveSessions(
  sessions: StudySession[],
  activeSession: ActiveStudySession | null,
  nowMs: number = Date.now()
): StudySession[] {
  if (!activeSession || isBreakPhase(activeSession.phase)) {
    return sessions;
  }
  if (sessions.some((s) => s.id === activeSession.id)) {
    return sessions;
  }
  const elapsedSeconds = Math.floor(computeActiveSessionElapsed(activeSession, nowMs));
  const projected: StudySession = {
    id: activeSession.id,
    subjectId: activeSession.subjectId,
    taskId: activeSession.taskId,
    topic: activeSession.topic,
    durationSeconds: elapsedSeconds,
    questionsSolved: 0,
    sessionType: 'focus',
    startedAt: activeSession.startedAt,
    endedAt:
      activeSession.status === 'running'
        ? new Date(nowMs).toISOString()
        : activeSession.lastUpdatedAt,
    notes: '',
    mode: activeSession.mode,
    completionId: activeSession.completionId,
    isActive: true,
    liveStatus: activeSession.status,
  };
  return [projected, ...sessions];
}

/**
 * Inserts or updates a finalized StudySession record while strictly preventing duplicates
 * by both `id` and optional `completionId`.
 */
export function finalizeSessionRecord(
  sessions: StudySession[],
  record: StudySession
): StudySession[] {
  const cleanRecord: StudySession = {
    ...record,
    isActive: undefined,
    liveStatus: undefined,
  };
  const existingIdx = sessions.findIndex(
    (s) =>
      s.id === cleanRecord.id ||
      (Boolean(cleanRecord.completionId) &&
        Boolean(s.completionId) &&
        s.completionId === cleanRecord.completionId)
  );
  if (existingIdx >= 0) {
    const next = [...sessions];
    next[existingIdx] = cleanRecord;
    return next;
  }
  return [cleanRecord, ...sessions];
}

export interface PhaseTransitionResult {
  nextTimer: TimerState;
  completedFocusSeconds: number;
  completedPhase: TimerPhase;
}

/**
 * Transitions a Pomodoro timer to the next phase (focus -> shortBreak/longBreak -> focus).
 */
export function advancePomodoroPhase(
  timer: TimerState,
  settings: Pick<
    UserSettings,
    | 'focusDurationMinutes'
    | 'shortBreakMinutes'
    | 'longBreakMinutes'
    | 'cyclesBeforeLongBreak'
    | 'autoStartBreaks'
    | 'autoStartFocus'
  >,
  nowMs: number = Date.now(),
  actualElapsedSeconds?: number,
  minSeconds: number = MIN_PHASE_SECONDS
): PhaseTransitionResult {
  const completedPhase = timer.phase;
  const elapsed =
    actualElapsedSeconds !== undefined
      ? Math.max(0, Math.round(actualElapsedSeconds))
      : Math.round(Math.min(timer.durationSeconds, computeElapsedSeconds(timer, nowMs)));

  const cyclesTarget = Math.max(1, settings.cyclesBeforeLongBreak || 3);
  let nextPhase: TimerPhase = 'focus';
  let nextCycle = timer.pomodoroCycle;
  let shouldAutoStart = false;

  if (completedPhase === 'focus') {
    if (timer.pomodoroCycle >= cyclesTarget) {
      nextPhase = 'longBreak';
    } else {
      nextPhase = 'shortBreak';
    }
    shouldAutoStart = settings.autoStartBreaks;
  } else if (completedPhase === 'shortBreak') {
    nextPhase = 'focus';
    nextCycle = Math.min(cyclesTarget, timer.pomodoroCycle + 1);
    shouldAutoStart = settings.autoStartFocus;
  } else {
    nextPhase = 'focus';
    nextCycle = 1;
    shouldAutoStart = settings.autoStartFocus;
  }

  const nextDuration = getPhaseDurationSeconds(nextPhase, settings, minSeconds);
  const nextTimer: TimerState = {
    ...timer,
    phase: nextPhase,
    durationSeconds: nextDuration,
    accumulatedSeconds: 0,
    startedAtMs: shouldAutoStart ? nowMs : null,
    status: shouldAutoStart ? 'running' : 'idle',
    pomodoroCycle: nextCycle,
    cyclesBeforeLongBreak: cyclesTarget,
    sessionStartedAtIso: shouldAutoStart ? new Date(nowMs).toISOString() : null,
    lastCompletedAtMs: nowMs,
  };

  return {
    nextTimer,
    completedFocusSeconds: completedPhase === 'focus' ? elapsed : 0,
    completedPhase,
  };
}

/**
 * Formats seconds like the reference dashboard: "50m 0s", "11h 30m 0s", "45s".
 */
export function formatHeroDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  if (hours > 0) {
    return `${hours}h ${minutes}m ${seconds}s`;
  }
  return `${minutes}m ${seconds}s`;
}

/**
 * Compact duration formatter for charts and tables: "1h 20m", "45m", "30s".
 */
export function formatCompactDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  if (safe < 60) return `${safe}s`;
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  if (hours > 0) {
    return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
  }
  return `${minutes}m`;
}

/**
 * Formats relative time ago for recent session rows.
 */
export function formatRelativeTime(isoDate: string, nowMs: number = Date.now(), isArabic = false): string {
  const then = new Date(isoDate).getTime();
  if (Number.isNaN(then)) return '';
  const diffSec = Math.max(0, Math.floor((nowMs - then) / 1000));
  if (diffSec < 60) return isArabic ? 'الآن' : 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return isArabic ? `منذ ${diffMin} د` : `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return isArabic ? `منذ ${diffHours} س` : `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return isArabic ? 'أمس' : 'yesterday';
  return isArabic ? `منذ ${diffDays} ي` : `${diffDays}d ago`;
}

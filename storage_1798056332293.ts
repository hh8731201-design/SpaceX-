import type {
  ActiveStudySession,
  SoundMixState,
  SpaceData,
  StudySession,
  TimerState,
  UserSettings,
} from '../types/space';
import { createActiveSessionFromTimer, isBreakPhase } from './timerEngine';

export const STORAGE_KEY = 'space_study_app_v1';
export const CURRENT_SCHEMA_VERSION = 2;

export const DEFAULT_SETTINGS: UserSettings = {
  displayName: 'Explorer',
  theme: 'dark',
  language: 'en',
  focusDurationMinutes: 50,
  shortBreakMinutes: 10,
  longBreakMinutes: 20,
  cyclesBeforeLongBreak: 3,
  autoStartBreaks: false,
  autoStartFocus: false,
  dailyStudyGoalMinutes: 240,
  dailyQuestionGoal: 60,
  soundAlertsEnabled: true,
  notificationsEnabled: true,
  floatingOverlayEnabled: false,
  ambientGlowEnabled: true,
  compactMode: false,
  testMode: false,
};

export const DEFAULT_SOUND_MIX: SoundMixState = {
  masterVolume: 0.75,
  muted: false,
  tracks: {
    rain: { enabled: false, volume: 0.65 },
    wind: { enabled: false, volume: 0.55 },
    thunderstorm: { enabled: false, volume: 0.5 },
    forest: { enabled: false, volume: 0.6 },
    ocean: { enabled: false, volume: 0.6 },
    'white-noise': { enabled: false, volume: 0.45 },
  },
};

export function createInitialTimerState(settings: UserSettings = DEFAULT_SETTINGS): TimerState {
  return {
    mode: 'pomodoro',
    phase: 'focus',
    status: 'idle',
    durationSeconds: settings.focusDurationMinutes * 60,
    accumulatedSeconds: 0,
    startedAtMs: null,
    pomodoroCycle: 1,
    cyclesBeforeLongBreak: settings.cyclesBeforeLongBreak,
    activeSubjectId: null,
    activeTaskId: null,
    activeTopic: '',
    sessionStartedAtIso: null,
    lastCompletedAtMs: null,
  };
}

/**
 * Clean empty initial state: strictly zero fake study hours, zero fake streaks,
 * zero fake question counts, and zero fake historical sessions.
 */
export function createEmptySpaceData(): SpaceData {
  return {
    version: CURRENT_SCHEMA_VERSION,
    settings: { ...DEFAULT_SETTINGS },
    subjects: [],
    tasks: [],
    sessions: [],
    schedules: [],
    goals: [],
    notes: [],
    sessionGoals: [],
    distractionPad: '',
    timer: createInitialTimerState(DEFAULT_SETTINGS),
    activeSession: null,
    soundMix: {
      masterVolume: DEFAULT_SOUND_MIX.masterVolume,
      muted: DEFAULT_SOUND_MIX.muted,
      tracks: {
        rain: { ...DEFAULT_SOUND_MIX.tracks.rain },
        wind: { ...DEFAULT_SOUND_MIX.tracks.wind },
        thunderstorm: { ...DEFAULT_SOUND_MIX.tracks.thunderstorm },
        forest: { ...DEFAULT_SOUND_MIX.tracks.forest },
        ocean: { ...DEFAULT_SOUND_MIX.tracks.ocean },
        'white-noise': { ...DEFAULT_SOUND_MIX.tracks['white-noise'] },
      },
    },
    notifications: [],
  };
}

export function sanitizeSpaceData(raw: unknown): SpaceData {
  const base = createEmptySpaceData();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Partial<SpaceData>;

  const settings: UserSettings = {
    ...DEFAULT_SETTINGS,
    ...(obj.settings && typeof obj.settings === 'object' ? obj.settings : {}),
  };

  const soundMix: SoundMixState = {
    masterVolume:
      typeof obj.soundMix?.masterVolume === 'number'
        ? Math.max(0, Math.min(1, obj.soundMix.masterVolume))
        : DEFAULT_SOUND_MIX.masterVolume,
    muted: Boolean(obj.soundMix?.muted),
    tracks: {
      rain: {
        ...DEFAULT_SOUND_MIX.tracks.rain,
        ...(obj.soundMix?.tracks?.rain ?? {}),
      },
      wind: {
        ...DEFAULT_SOUND_MIX.tracks.wind,
        ...(obj.soundMix?.tracks?.wind ?? {}),
      },
      thunderstorm: {
        ...DEFAULT_SOUND_MIX.tracks.thunderstorm,
        ...(obj.soundMix?.tracks?.thunderstorm ?? {}),
      },
      forest: {
        ...DEFAULT_SOUND_MIX.tracks.forest,
        ...(obj.soundMix?.tracks?.forest ?? {}),
      },
      ocean: {
        ...DEFAULT_SOUND_MIX.tracks.ocean,
        ...(obj.soundMix?.tracks?.ocean ?? {}),
      },
      'white-noise': {
        ...DEFAULT_SOUND_MIX.tracks['white-noise'],
        ...(obj.soundMix?.tracks?.['white-noise'] ?? {}),
      },
    },
  };

  const timer: TimerState = {
    ...createInitialTimerState(settings),
    ...(obj.timer && typeof obj.timer === 'object' ? obj.timer : {}),
  };

  // Deduplicate persisted finalized sessions by id and completionId
  const seenIds = new Set<string>();
  const seenCompletionIds = new Set<string>();
  const sessions: StudySession[] = [];
  if (Array.isArray(obj.sessions)) {
    for (const rawSess of obj.sessions) {
      if (!rawSess || typeof rawSess !== 'object' || typeof rawSess.id !== 'string') continue;
      if (seenIds.has(rawSess.id)) continue;
      if (rawSess.completionId && seenCompletionIds.has(rawSess.completionId)) continue;
      seenIds.add(rawSess.id);
      if (rawSess.completionId) seenCompletionIds.add(rawSess.completionId);
      sessions.push({
        ...rawSess,
        durationSeconds: Math.max(0, Number(rawSess.durationSeconds) || 0),
        questionsSolved: Math.max(0, Number(rawSess.questionsSolved) || 0),
        isActive: undefined,
        liveStatus: undefined,
      });
    }
  }

  // Validate activeSession; strictly exclude breaks; upgrade seamlessly if timer was running
  let activeSession: ActiveStudySession | null = null;
  const rawActive = obj.activeSession;
  if (
    rawActive &&
    typeof rawActive === 'object' &&
    typeof rawActive.id === 'string' &&
    !isBreakPhase(rawActive.phase) &&
    (rawActive.status === 'running' || rawActive.status === 'paused')
  ) {
    activeSession = {
      id: rawActive.id,
      subjectId: rawActive.subjectId ?? null,
      taskId: rawActive.taskId ?? null,
      topic: typeof rawActive.topic === 'string' ? rawActive.topic : '',
      mode: rawActive.mode === 'stopwatch' ? 'stopwatch' : 'pomodoro',
      phase: 'focus',
      status: rawActive.status,
      startedAt:
        typeof rawActive.startedAt === 'string' && rawActive.startedAt
          ? rawActive.startedAt
          : new Date().toISOString(),
      resumedAtMs:
        rawActive.status === 'running' && typeof rawActive.resumedAtMs === 'number'
          ? rawActive.resumedAtMs
          : null,
      accumulatedSeconds: Math.max(0, Number(rawActive.accumulatedSeconds) || 0),
      durationSeconds: Math.max(0, Number(rawActive.durationSeconds) || 0),
      lastUpdatedAt:
        typeof rawActive.lastUpdatedAt === 'string' && rawActive.lastUpdatedAt
          ? rawActive.lastUpdatedAt
          : new Date().toISOString(),
      completionId: typeof rawActive.completionId === 'string' ? rawActive.completionId : undefined,
    };
  } else if (
    !isBreakPhase(timer.phase) &&
    (timer.status === 'running' || timer.status === 'paused')
  ) {
    activeSession = createActiveSessionFromTimer(timer, createId('sess'), Date.now());
  }

  return {
    version: CURRENT_SCHEMA_VERSION,
    settings,
    subjects: Array.isArray(obj.subjects) ? obj.subjects : [],
    tasks: Array.isArray(obj.tasks) ? obj.tasks : [],
    sessions,
    schedules: Array.isArray(obj.schedules) ? obj.schedules : [],
    goals: Array.isArray(obj.goals) ? obj.goals : [],
    notes: Array.isArray(obj.notes) ? obj.notes : [],
    sessionGoals: Array.isArray(obj.sessionGoals) ? obj.sessionGoals : [],
    distractionPad: typeof obj.distractionPad === 'string' ? obj.distractionPad : '',
    timer,
    activeSession,
    soundMix,
    notifications: Array.isArray(obj.notifications) ? obj.notifications : [],
  };
}

export function loadSpaceData(): SpaceData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptySpaceData();
    const parsed = JSON.parse(raw);
    return sanitizeSpaceData(parsed);
  } catch {
    return createEmptySpaceData();
  }
}

export function saveSpaceData(data: SpaceData): { ok: boolean; error?: string } {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to save data locally',
    };
  }
}

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export function exportSpaceDataJson(data: SpaceData): string {
  return JSON.stringify(data, null, 2);
}

export function parseImportedSpaceData(jsonText: string): { ok: true; data: SpaceData } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'Backup file does not contain a valid JSON object.' };
    }
    return { ok: true, data: sanitizeSpaceData(parsed) };
  } catch {
    return { ok: false, error: 'Invalid JSON backup file.' };
  }
}

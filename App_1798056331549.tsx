import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AmbientSoundPanel, SoundMixerModal } from './components/AmbientSoundPanel';
import { DashboardView } from './components/DashboardView';
import {
  BreathingModal,
  FocusContextModal,
  LogSessionModal,
  SearchModal,
} from './components/FocusModals';
import { GoalsView } from './components/GoalsView';
import { NotesView } from './components/NotesView';
import { ScheduleView } from './components/ScheduleView';
import { SessionsView } from './components/SessionsView';
import { SettingsView } from './components/SettingsView';
import { Sidebar } from './components/Sidebar';
import { StatsView } from './components/StatsView';
import { SubjectsView } from './components/SubjectsView';
import { TasksView } from './components/TasksView';
import { TopBar } from './components/TopBar';
import { useAmbientAudio } from './hooks/useAmbientAudio';
import type {
  GoalItem,
  NavPage,
  Note,
  ScheduleBlock,
  SessionType,
  SoundTrackId,
  SpaceData,
  StudySession,
  Subject,
  Task,
  TimerMode,
  UserSettings,
} from './types/space';
import {
  calculateSubjectProgress,
  calculateTodayStats,
  getSubjectTotalSeconds,
  toLocalDateKey,
} from './utils/analytics';
import { TRANSLATIONS } from './utils/i18n';
import { playCompletionChime, showBrowserNotification } from './utils/notifications';
import {
  createEmptySpaceData,
  createId,
  loadSpaceData,
  saveSpaceData,
} from './utils/storage';
import {
  MIN_PHASE_SECONDS,
  MIN_TEST_PHASE_SECONDS,
  adjustTimerDuration,
  advancePomodoroPhase,
  buildLiveSessions,
  computeActiveSessionElapsed,
  computeDisplaySeconds,
  computeElapsedSeconds,
  computeTimerProgress,
  createActiveSessionFromTimer,
  finalizeSessionRecord,
  getPhaseDurationSeconds,
  isBreakPhase,
  isPhaseComplete,
  pauseActiveSession,
  pauseTimerState,
  resetTimerState,
  resumeActiveSession,
  startTimerState,
  syncActiveSessionFromTimer,
} from './utils/timerEngine';

import {
  SpaceTimer,
  type SpaceTimerStatus,
} from '../plugins/space-timer/src';
import {
  buildCompletionId,
  buildNativeSyncPayload,
  reconcileNativeSnapshot,
} from './utils/nativeSync';

// Keep AmbientSoundPanel referenced cleanly if needed by tree-shaking checks
void AmbientSoundPanel;

const LAST_COMPLETION_KEY = 'space_last_completion_id';

function readLastCompletionId(): string | null {
  try {
    return window.localStorage.getItem(LAST_COMPLETION_KEY);
  } catch {
    return null;
  }
}

function writeLastCompletionId(id: string): void {
  try {
    window.localStorage.setItem(LAST_COMPLETION_KEY, id);
  } catch {
    // ignore storage errors
  }
}

export default function App() {
  const [data, setData] = useState<SpaceData>(() => loadSpaceData());
  const [activePage, setActivePage] = useState<NavPage>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Modals
  const [mixerOpen, setMixerOpen] = useState(false);
  const [breathingOpen, setBreathingOpen] = useState(false);
  const [contextOpen, setContextOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [logSessionOpen, setLogSessionOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<StudySession | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [nativeStatus, setNativeStatus] = useState<SpaceTimerStatus | null>(null);

  const dataRef = useRef(data);
  dataRef.current = data;
  const nativeStatusRef = useRef<SpaceTimerStatus | null>(null);
  nativeStatusRef.current = nativeStatus;
  const lastLocalUpdateRef = useRef<number>(Date.now());
  const lastHandledCompletionIdRef = useRef<string | null>(
    typeof window !== 'undefined' ? readLastCompletionId() : null
  );
  const adoptingNativeRef = useRef(false);

  const rememberCompletionId = useCallback((id: string) => {
    lastHandledCompletionIdRef.current = id;
    writeLastCompletionId(id);
  }, []);

  const t = TRANSLATIONS[data.settings.language];
  const isRtl = data.settings.language === 'ar';

  // Real local ambient audio playback (6 bundled MP3 tracks)
  useAmbientAudio(data.soundMix);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2600);
  }, []);

  // Sync theme, direction, language, and theme-color meta
  useEffect(() => {
    const root = document.documentElement;
    if (data.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.dir = isRtl ? 'rtl' : 'ltr';
    root.lang = data.settings.language;

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', data.settings.theme === 'dark' ? '#070809' : '#f5f6f3');
    }
  }, [data.settings.theme, data.settings.language, isRtl]);

  // Persist every change locally
  useEffect(() => {
    saveSpaceData(data);
  }, [data]);

  // Fullscreen listener
  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  // Keyboard shortcuts (Ctrl/Cmd+K for search, Space to start/pause timer on dashboard)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setMixerOpen(false);
        setBreathingOpen(false);
        setContextOpen(false);
        setLogSessionOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Helper to commit a completed focus phase or saved stopwatch session
  const commitCompletedPhase = useCallback(
    (current: SpaceData, timestampMs: number, manualElapsed?: number): SpaceData => {
      const completionId = buildCompletionId(current.timer);
      if (completionId === lastHandledCompletionIdRef.current) {
        return current;
      }
      rememberCompletionId(completionId);
      lastLocalUpdateRef.current = timestampMs;

      const minSec = current.settings.testMode ? MIN_TEST_PHASE_SECONDS : MIN_PHASE_SECONDS;
      const { nextTimer, completedFocusSeconds, completedPhase } = advancePomodoroPhase(
        current.timer,
        current.settings,
        timestampMs,
        manualElapsed,
        minSec
      );

      let sessions = current.sessions;
      let notifications = current.notifications;
      const subject = current.subjects.find((s) => s.id === current.timer.activeSubjectId);

      // Strictly finalize only focus phases — never breaks!
      if (completedPhase === 'focus' && completedFocusSeconds >= 1) {
        const sessionId = current.activeSession?.id || createId('sess');
        const startIso =
          current.activeSession?.startedAt ||
          current.timer.sessionStartedAtIso ||
          new Date(timestampMs - completedFocusSeconds * 1000).toISOString();
        const finalized: StudySession = {
          id: sessionId,
          subjectId: current.timer.activeSubjectId,
          taskId: current.timer.activeTaskId,
          topic: current.timer.activeTopic || subject?.name || 'Focus session',
          durationSeconds: completedFocusSeconds,
          questionsSolved: 0,
          sessionType: 'focus',
          startedAt: startIso,
          endedAt: new Date(timestampMs).toISOString(),
          notes: '',
          mode: 'pomodoro',
          completionId,
        };
        sessions = finalizeSessionRecord(sessions, finalized);
      }

      // Create next activeSession only if autoStartFocus immediately began a new focus round
      const nextActiveSession =
        !isBreakPhase(nextTimer.phase) && nextTimer.status === 'running'
          ? createActiveSessionFromTimer(nextTimer, createId('sess'), timestampMs)
          : null;

      const title =
        completedPhase === 'focus'
          ? 'Focus session complete'
          : completedPhase === 'shortBreak'
            ? 'Short break finished'
            : 'Long break finished';
      const body =
        completedPhase === 'focus'
          ? 'Great work. Ready for your break.'
          : 'Break is over. Ready to focus again?';

      notifications = [
        {
          id: createId('notif'),
          title,
          body,
          createdAt: new Date(timestampMs).toISOString(),
          read: false,
        },
        ...notifications,
      ].slice(0, 30);

      const isNative = Boolean(nativeStatusRef.current?.isNative);
      if (isNative) {
        if (current.settings.notificationsEnabled) {
          SpaceTimer.notifyCompleted({
            completionId,
            completedPhase,
            subjectName: subject?.name || current.timer.activeTopic || '',
            allowSound: current.settings.soundAlertsEnabled,
          }).catch(() => {});
        } else if (current.settings.soundAlertsEnabled) {
          playCompletionChime();
        }
      } else {
        if (current.settings.soundAlertsEnabled) {
          playCompletionChime();
        }
        if (current.settings.notificationsEnabled) {
          showBrowserNotification(`SPACE — ${title}`, body);
        }
      }

      const nextState: SpaceData = {
        ...current,
        timer: nextTimer,
        activeSession: nextActiveSession,
        sessions,
        notifications,
      };
      saveSpaceData(nextState);
      return nextState;
    },
    [rememberCompletionId]
  );

  // Reconcile native Android timer state & pending AlarmManager completions
  const handleNativeStatusUpdate = useCallback(
    (status: SpaceTimerStatus) => {
      setNativeStatus(status);
      if (!status.isNative) return;

      const current = dataRef.current;
      const result = reconcileNativeSnapshot(
        current.timer,
        lastLocalUpdateRef.current,
        status.state,
        lastHandledCompletionIdRef.current
      );

      if (result.pendingCompletion) {
        const comp = result.pendingCompletion;
        rememberCompletionId(comp.completionId);
        adoptingNativeRef.current = true;
        lastLocalUpdateRef.current = Math.max(Date.now(), status.state.updatedAtMs);

        setData((prev) => {
          const subject = prev.subjects.find((s) => s.id === prev.timer.activeSubjectId);
          let sessions = prev.sessions;
          if (comp.phase === 'focus' && comp.focusSeconds >= 1) {
            const sessionId = prev.activeSession?.id || createId('sess');
            const startIso =
              prev.activeSession?.startedAt ||
              status.state.sessionStartedAtIso ||
              prev.timer.sessionStartedAtIso ||
              new Date(comp.completedAtMs - comp.focusSeconds * 1000).toISOString();
            const finalized: StudySession = {
              id: sessionId,
              subjectId: prev.timer.activeSubjectId,
              taskId: prev.timer.activeTaskId,
              topic: prev.timer.activeTopic || subject?.name || 'Focus session',
              durationSeconds: comp.focusSeconds,
              questionsSolved: 0,
              sessionType: 'focus',
              startedAt: startIso,
              endedAt: new Date(comp.completedAtMs).toISOString(),
              notes: '',
              mode: 'pomodoro',
              completionId: comp.completionId,
            };
            sessions = finalizeSessionRecord(sessions, finalized);
          }

          const title =
            comp.phase === 'focus'
              ? 'Focus session complete'
              : comp.phase === 'shortBreak'
                ? 'Short break finished'
                : 'Long break finished';
          const body =
            comp.phase === 'focus'
              ? 'Great work. Ready for your break.'
              : 'Break is over. Ready to focus again?';

          const notifications = [
            {
              id: createId('notif'),
              title,
              body,
              createdAt: new Date(comp.completedAtMs).toISOString(),
              read: false,
            },
            ...prev.notifications,
          ].slice(0, 30);

          const baseTimer = result.shouldAdoptNativeState ? result.nextTimer : prev.timer;
          const minSec = prev.settings.testMode ? MIN_TEST_PHASE_SECONDS : MIN_PHASE_SECONDS;
          const nextTimer =
            baseTimer.status === 'running' && baseTimer.phase === comp.phase
              ? advancePomodoroPhase(
                  baseTimer,
                  prev.settings,
                  comp.completedAtMs,
                  comp.focusSeconds,
                  minSec
                ).nextTimer
              : baseTimer;

          const nextActiveSession =
            !isBreakPhase(nextTimer.phase) && nextTimer.status === 'running'
              ? createActiveSessionFromTimer(nextTimer, createId('sess'), comp.completedAtMs)
              : null;

          const nextState: SpaceData = {
            ...prev,
            timer: nextTimer,
            activeSession: nextActiveSession,
            sessions,
            notifications,
            settings:
              prev.settings.floatingOverlayEnabled === result.nextOverlayEnabled
                ? prev.settings
                : { ...prev.settings, floatingOverlayEnabled: result.nextOverlayEnabled },
          };
          saveSpaceData(nextState);
          return nextState;
        });

        SpaceTimer.clearPendingCompletion({ completionId: comp.completionId })
          .then(setNativeStatus)
          .catch(() => {});
        return;
      }

      if (
        result.shouldAdoptNativeState ||
        current.settings.floatingOverlayEnabled !== result.nextOverlayEnabled
      ) {
        adoptingNativeRef.current = true;
        const syncNow = Math.max(lastLocalUpdateRef.current, status.state.updatedAtMs);
        lastLocalUpdateRef.current = syncNow;
        setData((prev) => {
          const nextTimer = result.shouldAdoptNativeState ? result.nextTimer : prev.timer;
          const nextActiveSession = result.shouldAdoptNativeState
            ? syncActiveSessionFromTimer(prev.activeSession, nextTimer, syncNow, () => createId('sess'))
            : prev.activeSession;
          const nextState: SpaceData = {
            ...prev,
            timer: nextTimer,
            activeSession: nextActiveSession,
            settings:
              prev.settings.floatingOverlayEnabled === result.nextOverlayEnabled
                ? prev.settings
                : { ...prev.settings, floatingOverlayEnabled: result.nextOverlayEnabled },
          };
          saveSpaceData(nextState);
          return nextState;
        });
      }
    },
    [rememberCompletionId]
  );

  // Initialize native Android plugin bridge and listen for overlay/notification actions
  useEffect(() => {
    let active = true;
    let removeListener: (() => void) | null = null;

    SpaceTimer.getStatus()
      .then((status) => {
        if (active) handleNativeStatusUpdate(status);
      })
      .catch(() => {});

    SpaceTimer.addListener('timerStateChanged', (status) => {
      if (active) handleNativeStatusUpdate(status);
    })
      .then((handle) => {
        if (active) {
          removeListener = () => {
            handle.remove().catch(() => {});
          };
        } else {
          handle.remove().catch(() => {});
        }
      })
      .catch(() => {});

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        SpaceTimer.getStatus()
          .then((status) => {
            if (active) handleNativeStatusUpdate(status);
          })
          .catch(() => {});
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      active = false;
      removeListener?.();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [handleNativeStatusUpdate]);

  // Push local timer/settings mutations to the native Android service & floating overlay
  const activeSubjectName = useMemo(() => {
    const sub = data.subjects.find((s) => s.id === data.timer.activeSubjectId);
    return sub?.name ?? '';
  }, [data.subjects, data.timer.activeSubjectId]);

  useEffect(() => {
    if (!nativeStatus?.isNative) return;
    if (adoptingNativeRef.current) {
      adoptingNativeRef.current = false;
      return;
    }
    lastLocalUpdateRef.current = Date.now();
    SpaceTimer.syncState(
      buildNativeSyncPayload(data.timer, {
        subjectName: activeSubjectName,
        overlayEnabled: data.settings.floatingOverlayEnabled,
        notificationsEnabled: data.settings.notificationsEnabled,
        soundAlertsEnabled: data.settings.soundAlertsEnabled,
      })
    ).catch(() => {});
  }, [
    nativeStatus?.isNative,
    data.timer,
    data.settings.floatingOverlayEnabled,
    data.settings.notificationsEnabled,
    data.settings.soundAlertsEnabled,
    activeSubjectName,
  ]);

  // Accurate wall-clock tick + background/visibility recovery
  useEffect(() => {
    const checkCompletion = () => {
      const now = Date.now();
      setNowMs(now);
      const curr = dataRef.current;
      if (isPhaseComplete(curr.timer, now)) {
        setData((prev) =>
          isPhaseComplete(prev.timer, now) ? commitCompletedPhase(prev, now) : prev
        );
      }
    };

    // Flush latest state synchronously on page hide/unload so no elapsed progress is ever lost
    const flushState = () => {
      saveSpaceData(dataRef.current);
    };

    // Always run immediately on mount/resume to recover timer if tab was closed or locked
    checkCompletion();

    const intervalMs = data.timer.status === 'running' ? 250 : 15000;
    const id = window.setInterval(checkCompletion, intervalMs);
    document.addEventListener('visibilitychange', checkCompletion);
    document.addEventListener('visibilitychange', flushState);
    window.addEventListener('focus', checkCompletion);
    window.addEventListener('pagehide', flushState);
    window.addEventListener('beforeunload', flushState);

    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', checkCompletion);
      document.removeEventListener('visibilitychange', flushState);
      window.removeEventListener('focus', checkCompletion);
      window.removeEventListener('pagehide', flushState);
      window.removeEventListener('beforeunload', flushState);
    };
  }, [data.timer.status, commitCompletedPhase]);

  const displaySeconds = useMemo(
    () => computeDisplaySeconds(data.timer, nowMs),
    [data.timer, nowMs]
  );

  const timerProgress = useMemo(
    () => computeTimerProgress(data.timer, nowMs),
    [data.timer, nowMs]
  );

  // Keep browser tab title updated while timer is running
  useEffect(() => {
    if (data.timer.status === 'running') {
      const mins = Math.floor(displaySeconds / 60);
      const secs = displaySeconds % 60;
      document.title = `${mins}:${String(secs).padStart(2, '0')} — SPACE`;
    } else {
      document.title = 'SPACE — Focus & Study Workspace';
    }
  }, [data.timer.status, displaySeconds]);

  // Project any running/paused focus activeSession onto saved sessions for immediate live analytics.
  // Breaks are strictly excluded inside buildLiveSessions.
  const liveSessions = useMemo(
    () => buildLiveSessions(data.sessions, data.activeSession, nowMs),
    [data.sessions, data.activeSession, nowMs]
  );

  const nowDate = useMemo(() => new Date(nowMs), [nowMs]);

  // Derived REAL analytics updated immediately from live timestamp deltas + finalized records
  const todayStats = useMemo(
    () => calculateTodayStats(liveSessions, data.tasks, nowDate),
    [liveSessions, data.tasks, nowDate]
  );

  const subjectProgress = useMemo(
    () => calculateSubjectProgress(data.subjects, liveSessions, nowDate),
    [data.subjects, liveSessions, nowDate]
  );

  const activeSubjectTotalSeconds = useMemo(
    () => getSubjectTotalSeconds(liveSessions, data.timer.activeSubjectId),
    [liveSessions, data.timer.activeSubjectId]
  );

  const recentSessions = useMemo(
    () =>
      [...liveSessions].sort((a, b) => {
        if (a.isActive && !b.isActive) return -1;
        if (!a.isActive && b.isActive) return 1;
        return new Date(b.endedAt).getTime() - new Date(a.endedAt).getTime();
      }),
    [liveSessions]
  );

  const activeSoundCount = useMemo(
    () =>
      data.soundMix.muted
        ? 0
        : Object.values(data.soundMix.tracks).filter((x) => x.enabled).length,
    [data.soundMix]
  );

  // Timer handlers with immediate synchronous localStorage persistence
  const handleToggleStartPause = () => {
    const now = Date.now();
    setNowMs(now);
    setData((prev) => {
      let nextTimer = prev.timer;
      let nextActiveSession = prev.activeSession;

      if (prev.timer.status === 'running') {
        nextTimer = pauseTimerState(prev.timer, now);
        nextActiveSession = pauseActiveSession(prev.activeSession, now);
      } else {
        const isFresh = prev.timer.status === 'idle' || prev.timer.status === 'completed';
        nextTimer = startTimerState(prev.timer, now);
        if (isBreakPhase(nextTimer.phase)) {
          // Breaks are strictly excluded from focus sessions & study analytics
          nextActiveSession = null;
        } else if (isFresh || !prev.activeSession) {
          nextActiveSession = createActiveSessionFromTimer(nextTimer, createId('sess'), now);
        } else {
          nextActiveSession = resumeActiveSession(prev.activeSession, now);
        }
      }

      const nextState: SpaceData = {
        ...prev,
        timer: nextTimer,
        activeSession: nextActiveSession,
      };
      saveSpaceData(nextState);
      return nextState;
    });
  };

  const handleSwitchMode = (mode: TimerMode) => {
    if (data.timer.mode === mode) return;
    const now = Date.now();
    setNowMs(now);
    setData((prev) => {
      let sessions = prev.sessions;
      // Preserve any real studied focus time instead of silently discarding on mode switch
      if (prev.activeSession && !isBreakPhase(prev.activeSession.phase)) {
        const elapsed = Math.floor(computeActiveSessionElapsed(prev.activeSession, now));
        if (elapsed >= 1) {
          const subject = prev.subjects.find((s) => s.id === prev.activeSession?.subjectId);
          sessions = finalizeSessionRecord(sessions, {
            id: prev.activeSession.id,
            subjectId: prev.activeSession.subjectId,
            taskId: prev.activeSession.taskId,
            topic: prev.activeSession.topic || subject?.name || 'Focus session',
            durationSeconds: elapsed,
            questionsSolved: 0,
            sessionType: 'focus',
            startedAt: prev.activeSession.startedAt,
            endedAt: new Date(now).toISOString(),
            notes: '',
            mode: prev.activeSession.mode,
          });
          showToast(`Saved ${elapsed < 60 ? `${elapsed}s` : `${Math.round(elapsed / 60)}m`} focus session`);
        }
      }
      const minSec = prev.settings.testMode ? MIN_TEST_PHASE_SECONDS : MIN_PHASE_SECONDS;
      const nextState: SpaceData = {
        ...prev,
        sessions,
        activeSession: null,
        timer: {
          ...resetTimerState(prev.timer),
          mode,
          phase: 'focus',
          durationSeconds:
            mode === 'pomodoro'
              ? getPhaseDurationSeconds('focus', prev.settings, minSec)
              : 0,
        },
      };
      saveSpaceData(nextState);
      return nextState;
    });
  };

  const handleResetTimer = () => {
    setData((prev) => {
      const nextState: SpaceData = {
        ...prev,
        activeSession: null,
        timer: resetTimerState(prev.timer),
      };
      saveSpaceData(nextState);
      return nextState;
    });
  };

  const handleSkipOrFinish = () => {
    const now = Date.now();
    setNowMs(now);
    setData((prev) => {
      if (prev.timer.mode === 'stopwatch') {
        const elapsed = Math.round(computeElapsedSeconds(prev.timer, now));
        let sessions = prev.sessions;
        if (elapsed >= 1) {
          const subject = prev.subjects.find((s) => s.id === prev.timer.activeSubjectId);
          const session: StudySession = {
            id: prev.activeSession?.id || createId('sess'),
            subjectId: prev.timer.activeSubjectId,
            taskId: prev.timer.activeTaskId,
            topic: prev.timer.activeTopic || subject?.name || 'Stopwatch session',
            durationSeconds: elapsed,
            questionsSolved: 0,
            sessionType: 'focus',
            startedAt:
              prev.activeSession?.startedAt ||
              prev.timer.sessionStartedAtIso ||
              new Date(now - elapsed * 1000).toISOString(),
            endedAt: new Date(now).toISOString(),
            notes: '',
            mode: 'stopwatch',
          };
          sessions = finalizeSessionRecord(sessions, session);
          showToast(`Saved ${elapsed < 60 ? `${elapsed}s` : `${Math.round(elapsed / 60)}m`} stopwatch session`);
        }
        const nextState: SpaceData = {
          ...prev,
          sessions,
          activeSession: null,
          timer: resetTimerState(prev.timer),
        };
        saveSpaceData(nextState);
        return nextState;
      }
      return commitCompletedPhase(prev, now);
    });
  };

  const handleAdjustDuration = (deltaSeconds: number) => {
    setData((prev) => {
      const minSec = prev.settings.testMode ? MIN_TEST_PHASE_SECONDS : MIN_PHASE_SECONDS;
      const nextTimer = adjustTimerDuration(prev.timer, deltaSeconds, minSec);
      const nextActiveSession =
        prev.activeSession && prev.activeSession.mode === 'pomodoro'
          ? { ...prev.activeSession, durationSeconds: nextTimer.durationSeconds }
          : prev.activeSession;
      const nextState: SpaceData = {
        ...prev,
        timer: nextTimer,
        activeSession: nextActiveSession,
      };
      saveSpaceData(nextState);
      return nextState;
    });
  };

  const handleApplyTestPreset = (
    focusSeconds: number,
    breakSeconds: number,
    phase: 'focus' | 'shortBreak' = 'focus'
  ) => {
    setData((prev) => {
      const nextSettings: UserSettings = {
        ...prev.settings,
        testMode: true,
        focusDurationMinutes: focusSeconds / 60,
        shortBreakMinutes: breakSeconds / 60,
      };
      const nextState: SpaceData = {
        ...prev,
        settings: nextSettings,
        activeSession: null,
        timer: {
          ...resetTimerState(prev.timer),
          mode: 'pomodoro',
          phase,
          durationSeconds: phase === 'focus' ? focusSeconds : breakSeconds,
        },
      };
      saveSpaceData(nextState);
      return nextState;
    });
    setActivePage('dashboard');
    showToast(
      phase === 'focus'
        ? `Test Mode: ${focusSeconds}s focus loaded`
        : `Test Mode: ${breakSeconds}s break loaded`
    );
  };

  // Ambient Sound Handlers
  const handleToggleSound = (id: SoundTrackId) => {
    setData((prev) => ({
      ...prev,
      soundMix: {
        ...prev.soundMix,
        muted: false,
        tracks: {
          ...prev.soundMix.tracks,
          [id]: {
            ...prev.soundMix.tracks[id],
            enabled: !prev.soundMix.tracks[id].enabled,
          },
        },
      },
    }));
  };

  const handleDisableAllSounds = () => {
    setData((prev) => ({
      ...prev,
      soundMix: {
        ...prev.soundMix,
        tracks: {
          rain: { ...prev.soundMix.tracks.rain, enabled: false },
          wind: { ...prev.soundMix.tracks.wind, enabled: false },
          thunderstorm: { ...prev.soundMix.tracks.thunderstorm, enabled: false },
          forest: { ...prev.soundMix.tracks.forest, enabled: false },
          ocean: { ...prev.soundMix.tracks.ocean, enabled: false },
          'white-noise': { ...prev.soundMix.tracks['white-noise'], enabled: false },
        },
      },
    }));
  };

  // Settings update
  const handleUpdateSettings = (patch: Partial<UserSettings>) => {
    setData((prev) => {
      const nextSettings: UserSettings = { ...prev.settings, ...patch };
      let nextTimer = prev.timer;
      if (
        prev.timer.status === 'idle' &&
        prev.timer.mode === 'pomodoro' &&
        (patch.focusDurationMinutes !== undefined ||
          patch.shortBreakMinutes !== undefined ||
          patch.longBreakMinutes !== undefined ||
          patch.cyclesBeforeLongBreak !== undefined)
      ) {
        const minSec = nextSettings.testMode ? MIN_TEST_PHASE_SECONDS : MIN_PHASE_SECONDS;
        nextTimer = {
          ...prev.timer,
          durationSeconds: getPhaseDurationSeconds(prev.timer.phase, nextSettings, minSec),
          cyclesBeforeLongBreak: nextSettings.cyclesBeforeLongBreak,
        };
      }
      return { ...prev, settings: nextSettings, timer: nextTimer };
    });
  };

  // Native Android floating overlay & permission handlers
  const handleToggleFloatingOverlay = useCallback(async () => {
    const status = nativeStatusRef.current;
    if (!status?.isNative) {
      showToast('Floating overlay requires the Android app — see Settings');
      setActivePage('settings');
      return;
    }
    if (!status.overlayPermission) {
      try {
        const updated = await SpaceTimer.requestOverlayPermission();
        setNativeStatus(updated);
      } catch {
        // ignore
      }
      showToast('Allow "Display over other apps" in Android Settings');
      return;
    }
    const next = !status.overlayEnabled;
    try {
      const updated = await SpaceTimer.setOverlayEnabled({ enabled: next });
      setNativeStatus(updated);
      handleUpdateSettings({ floatingOverlayEnabled: updated.overlayEnabled });
      showToast(updated.overlayEnabled ? 'Floating timer overlay enabled' : 'Floating timer overlay hidden');
    } catch {
      showToast('Could not update floating overlay');
    }
  }, [showToast]);

  const handleRequestOverlayPermission = useCallback(async () => {
    try {
      const updated = await SpaceTimer.requestOverlayPermission();
      setNativeStatus(updated);
    } catch {
      showToast('Could not open overlay permission settings');
    }
  }, [showToast]);

  const handleRequestNativeNotifications = useCallback(async () => {
    try {
      const updated = await SpaceTimer.requestNotificationPermission();
      setNativeStatus(updated);
      if (updated.notificationPermission === 'granted') {
        handleUpdateSettings({ notificationsEnabled: true });
        showToast('Android notifications enabled');
      }
    } catch {
      showToast('Could not request notification permission');
    }
  }, [showToast]);

  const handleRequestExactAlarmPermission = useCallback(async () => {
    try {
      const updated = await SpaceTimer.requestExactAlarmPermission();
      setNativeStatus(updated);
    } catch {
      showToast('Could not open exact alarm settings');
    }
  }, [showToast]);

  // Quick log questions (+1 / +5 directly creates/updates today's practice count cleanly)
  const handleQuickLogQuestion = (amount: number) => {
    const nowIso = new Date().toISOString();
    setData((prev) => {
      const todayKey = toLocalDateKey(nowIso);
      const existingIdx = prev.sessions.findIndex(
        (s) =>
          s.sessionType === 'practice' &&
          s.topic === 'Quick question log' &&
          toLocalDateKey(s.endedAt) === todayKey &&
          s.subjectId === prev.timer.activeSubjectId
      );
      if (existingIdx >= 0) {
        const updated = [...prev.sessions];
        updated[existingIdx] = {
          ...updated[existingIdx],
          questionsSolved: updated[existingIdx].questionsSolved + amount,
          endedAt: nowIso,
        };
        return { ...prev, sessions: updated };
      }
      const newSess: StudySession = {
        id: createId('sess'),
        subjectId: prev.timer.activeSubjectId,
        taskId: null,
        topic: 'Quick question log',
        durationSeconds: 0,
        questionsSolved: amount,
        sessionType: 'practice',
        startedAt: nowIso,
        endedAt: nowIso,
        notes: '',
        mode: 'pomodoro',
      };
      return { ...prev, sessions: [newSess, ...prev.sessions] };
    });
  };

  // CRUD Handlers
  const handleCreateSubject = (payload: Omit<Subject, 'id' | 'createdAt'>) => {
    const sub: Subject = { ...payload, id: createId('sub'), createdAt: new Date().toISOString() };
    setData((prev) => ({
      ...prev,
      subjects: [...prev.subjects, sub],
      timer: prev.timer.activeSubjectId ? prev.timer : { ...prev.timer, activeSubjectId: sub.id },
    }));
    showToast(`Added subject "${sub.name}"`);
  };

  const handleSaveSessionModal = (payload: {
    subjectId: string | null;
    topic: string;
    durationMinutes: number;
    questionsSolved: number;
    sessionType: SessionType;
    notes: string;
    dateIso: string;
  }) => {
    const durationSeconds = payload.durationMinutes * 60;
    const endedAt = payload.dateIso;
    const startedAt = new Date(new Date(endedAt).getTime() - durationSeconds * 1000).toISOString();

    if (editingSession) {
      setData((prev) => ({
        ...prev,
        sessions: prev.sessions.map((s) =>
          s.id === editingSession.id
            ? {
                ...s,
                subjectId: payload.subjectId,
                topic: payload.topic,
                durationSeconds,
                questionsSolved: payload.questionsSolved,
                sessionType: payload.sessionType,
                notes: payload.notes,
                startedAt,
                endedAt,
              }
            : s
        ),
      }));
      setEditingSession(null);
      showToast('Session updated');
    } else {
      const sess: StudySession = {
        id: createId('sess'),
        subjectId: payload.subjectId,
        taskId: null,
        topic: payload.topic,
        durationSeconds,
        questionsSolved: payload.questionsSolved,
        sessionType: payload.sessionType,
        startedAt,
        endedAt,
        notes: payload.notes,
        mode: 'pomodoro',
      };
      setData((prev) => ({ ...prev, sessions: [sess, ...prev.sessions] }));
      showToast('Study session logged');
    }
  };

  const handleConvertDistractionToTask = () => {
    const text = data.distractionPad.trim();
    if (!text) return;
    const task: Task = {
      id: createId('task'),
      title: text.slice(0, 140),
      subjectId: data.timer.activeSubjectId,
      priority: 'medium',
      dueDate: toLocalDateKey(new Date()),
      estimatedPomodoros: 1,
      completed: false,
      createdAt: new Date().toISOString(),
      completedAt: null,
    };
    setData((prev) => ({
      ...prev,
      tasks: [task, ...prev.tasks],
      distractionPad: '',
    }));
    showToast('Moved thought to Tasks');
  };

  return (
    <div className="h-screen w-full flex overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((v) => !v)}
        theme={data.settings.theme}
        onToggleTheme={() =>
          handleUpdateSettings({ theme: data.settings.theme === 'dark' ? 'light' : 'dark' })
        }
        displayName={data.settings.displayName}
        isRtl={isRtl}
        t={t}
      />

      <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
        <TopBar
          activePage={activePage}
          displayName={data.settings.displayName}
          studySecondsToday={todayStats.studySeconds}
          streakDays={todayStats.streakDays}
          tasksCompletedToday={todayStats.tasksCompletedToday}
          tasksTotalActive={todayStats.tasksTotalActive}
          language={data.settings.language}
          onToggleLanguage={() =>
            handleUpdateSettings({ language: data.settings.language === 'en' ? 'ar' : 'en' })
          }
          onOpenSearch={() => setSearchOpen(true)}
          onOpenMixer={() => setMixerOpen(true)}
          activeSoundCount={activeSoundCount}
          notifications={data.notifications}
          onMarkAllRead={() =>
            setData((prev) => ({
              ...prev,
              notifications: prev.notifications.map((n) => ({ ...n, read: true })),
            }))
          }
          onToggleSidebar={() => setSidebarCollapsed((v) => !v)}
          t={t}
        />

        <main className="flex-1 flex flex-col min-h-0 overflow-hidden">
          {activePage === 'dashboard' && (
            <DashboardView
              timer={data.timer}
              displaySeconds={displaySeconds}
              timerProgress={timerProgress}
              todayStats={todayStats}
              subjectProgress={subjectProgress}
              subjects={data.subjects}
              recentSessions={recentSessions}
              activeSubjectTotalSeconds={activeSubjectTotalSeconds}
              dailyStudyGoalMinutes={data.settings.dailyStudyGoalMinutes}
              dailyQuestionGoal={data.settings.dailyQuestionGoal}
              sessionGoals={data.sessionGoals}
              distractionPad={data.distractionPad}
              soundMix={data.soundMix}
              ambientGlowEnabled={data.settings.ambientGlowEnabled}
              isNativeAndroid={Boolean(nativeStatus?.isNative)}
              floatingOverlayEnabled={Boolean(nativeStatus?.overlayEnabled)}
              testMode={Boolean(data.settings.testMode)}
              nowMs={nowMs}
              isRtl={isRtl}
              isFullscreen={isFullscreen}
              onToggleFullscreen={handleToggleFullscreen}
              onToggleAmbientGlow={() =>
                handleUpdateSettings({ ambientGlowEnabled: !data.settings.ambientGlowEnabled })
              }
              onToggleFloatingOverlay={handleToggleFloatingOverlay}
              onSwitchMode={handleSwitchMode}
              onToggleStartPause={handleToggleStartPause}
              onReset={handleResetTimer}
              onSkip={handleSkipOrFinish}
              onAdjustDuration={handleAdjustDuration}
              onOpenFocusContext={() => setContextOpen(true)}
              onOpenBreathing={() => setBreathingOpen(true)}
              onOpenLogSession={() => {
                setEditingSession(null);
                setLogSessionOpen(true);
              }}
              onOpenMixer={() => setMixerOpen(true)}
              onToggleSound={handleToggleSound}
              onDisableAllSounds={handleDisableAllSounds}
              onAddSessionGoal={(text) =>
                setData((prev) => ({
                  ...prev,
                  sessionGoals: [
                    ...prev.sessionGoals,
                    { id: createId('sg'), text, completed: false, createdAt: new Date().toISOString() },
                  ],
                }))
              }
              onToggleSessionGoal={(id) =>
                setData((prev) => ({
                  ...prev,
                  sessionGoals: prev.sessionGoals.map((g) =>
                    g.id === id ? { ...g, completed: !g.completed } : g
                  ),
                }))
              }
              onDeleteSessionGoal={(id) =>
                setData((prev) => ({
                  ...prev,
                  sessionGoals: prev.sessionGoals.filter((g) => g.id !== id),
                }))
              }
              onUpdateDistractionPad={(val) =>
                setData((prev) => ({ ...prev, distractionPad: val }))
              }
              onConvertDistractionToTask={handleConvertDistractionToTask}
              onUpdateDailyGoals={(studyMinutes, questions) =>
                handleUpdateSettings({
                  dailyStudyGoalMinutes: studyMinutes,
                  dailyQuestionGoal: questions,
                })
              }
              onQuickLogQuestion={handleQuickLogQuestion}
              onNavigateSubjects={() => setActivePage('subjects')}
              onNavigateSessions={() => setActivePage('sessions')}
              t={t}
            />
          )}

          {activePage === 'subjects' && (
            <SubjectsView
              subjectProgress={subjectProgress}
              onCreate={handleCreateSubject}
              onUpdate={(id, patch) =>
                setData((prev) => ({
                  ...prev,
                  subjects: prev.subjects.map((s) => (s.id === id ? { ...s, ...patch } : s)),
                }))
              }
              onDelete={(id) =>
                setData((prev) => ({
                  ...prev,
                  subjects: prev.subjects.filter((s) => s.id !== id),
                  timer:
                    prev.timer.activeSubjectId === id
                      ? { ...prev.timer, activeSubjectId: null }
                      : prev.timer,
                }))
              }
              onFocusSubject={(id) => {
                setData((prev) => ({
                  ...prev,
                  timer: { ...prev.timer, activeSubjectId: id },
                  activeSession: prev.activeSession
                    ? { ...prev.activeSession, subjectId: id }
                    : null,
                }));
                setActivePage('dashboard');
              }}
              t={t}
            />
          )}

          {activePage === 'tasks' && (
            <TasksView
              tasks={data.tasks}
              subjects={data.subjects}
              onCreate={(payload) =>
                setData((prev) => ({
                  ...prev,
                  tasks: [
                    {
                      ...payload,
                      id: createId('task'),
                      completed: false,
                      createdAt: new Date().toISOString(),
                      completedAt: null,
                    },
                    ...prev.tasks,
                  ],
                }))
              }
              onUpdate={(id, patch) =>
                setData((prev) => ({
                  ...prev,
                  tasks: prev.tasks.map((item) => (item.id === id ? { ...item, ...patch } : item)),
                }))
              }
              onToggle={(id) =>
                setData((prev) => ({
                  ...prev,
                  tasks: prev.tasks.map((item) =>
                    item.id === id
                      ? {
                          ...item,
                          completed: !item.completed,
                          completedAt: !item.completed ? new Date().toISOString() : null,
                        }
                      : item
                  ),
                }))
              }
              onDelete={(id) =>
                setData((prev) => ({
                  ...prev,
                  tasks: prev.tasks.filter((item) => item.id !== id),
                }))
              }
              onFocusTask={(task) => {
                setData((prev) => ({
                  ...prev,
                  timer: {
                    ...prev.timer,
                    activeTaskId: task.id,
                    activeSubjectId: task.subjectId ?? prev.timer.activeSubjectId,
                    activeTopic: task.title,
                  },
                  activeSession: prev.activeSession
                    ? {
                        ...prev.activeSession,
                        taskId: task.id,
                        subjectId: task.subjectId ?? prev.activeSession.subjectId,
                        topic: task.title,
                      }
                    : null,
                }));
                setActivePage('dashboard');
              }}
              t={t}
            />
          )}

          {activePage === 'schedule' && (
            <ScheduleView
              schedules={data.schedules}
              subjects={data.subjects}
              isRtl={isRtl}
              onCreate={(payload) =>
                setData((prev) => ({
                  ...prev,
                  schedules: [
                    ...prev.schedules,
                    {
                      ...payload,
                      id: createId('sch'),
                      completedDates: [],
                      createdAt: new Date().toISOString(),
                    },
                  ],
                }))
              }
              onToggleDoneToday={(id) => {
                const todayKey = toLocalDateKey(new Date());
                setData((prev) => ({
                  ...prev,
                  schedules: prev.schedules.map((b) => {
                    if (b.id !== id) return b;
                    const exists = b.completedDates.includes(todayKey);
                    return {
                      ...b,
                      completedDates: exists
                        ? b.completedDates.filter((d) => d !== todayKey)
                        : [...b.completedDates, todayKey],
                    };
                  }),
                }));
              }}
              onDelete={(id) =>
                setData((prev) => ({
                  ...prev,
                  schedules: prev.schedules.filter((b) => b.id !== id),
                }))
              }
              onStartBlock={(block: ScheduleBlock) => {
                setData((prev) => ({
                  ...prev,
                  timer: {
                    ...prev.timer,
                    activeSubjectId: block.subjectId ?? prev.timer.activeSubjectId,
                    activeTopic: block.title,
                  },
                }));
                setActivePage('dashboard');
              }}
              t={t}
            />
          )}

          {activePage === 'sessions' && (
            <SessionsView
              sessions={liveSessions}
              subjects={data.subjects}
              onOpenNew={() => {
                setEditingSession(null);
                setLogSessionOpen(true);
              }}
              onEdit={(sess) => {
                setEditingSession(sess);
                setLogSessionOpen(true);
              }}
              onDelete={(id) =>
                setData((prev) => ({
                  ...prev,
                  sessions: prev.sessions.filter((s) => s.id !== id),
                }))
              }
              onFinishActive={handleSkipOrFinish}
              t={t}
            />
          )}

          {activePage === 'goals' && (
            <GoalsView
              goals={data.goals}
              subjects={data.subjects}
              sessions={liveSessions}
              tasks={data.tasks}
              dailyStudyGoalMinutes={data.settings.dailyStudyGoalMinutes}
              dailyQuestionGoal={data.settings.dailyQuestionGoal}
              onUpdateDailyGoals={(studyMinutes, questions) =>
                handleUpdateSettings({
                  dailyStudyGoalMinutes: studyMinutes,
                  dailyQuestionGoal: questions,
                })
              }
              onCreate={(payload: Omit<GoalItem, 'id' | 'createdAt' | 'completed' | 'currentManualValue'>) =>
                setData((prev) => ({
                  ...prev,
                  goals: [
                    ...prev.goals,
                    {
                      ...payload,
                      id: createId('goal'),
                      completed: false,
                      currentManualValue: 0,
                      createdAt: new Date().toISOString(),
                    },
                  ],
                }))
              }
              onIncrementMilestone={(id, delta) =>
                setData((prev) => ({
                  ...prev,
                  goals: prev.goals.map((g) =>
                    g.id === id
                      ? { ...g, currentManualValue: Math.max(0, g.currentManualValue + delta) }
                      : g
                  ),
                }))
              }
              onDelete={(id) =>
                setData((prev) => ({
                  ...prev,
                  goals: prev.goals.filter((g) => g.id !== id),
                }))
              }
              t={t}
            />
          )}

          {activePage === 'notes' && (
            <NotesView
              notes={data.notes}
              subjects={data.subjects}
              onCreate={(payload: Omit<Note, 'id' | 'createdAt' | 'updatedAt'>) => {
                const id = createId('note');
                const nowIso = new Date().toISOString();
                setData((prev) => ({
                  ...prev,
                  notes: [{ ...payload, id, createdAt: nowIso, updatedAt: nowIso }, ...prev.notes],
                }));
                return id;
              }}
              onUpdate={(id, patch) =>
                setData((prev) => ({
                  ...prev,
                  notes: prev.notes.map((n) =>
                    n.id === id ? { ...n, ...patch, updatedAt: new Date().toISOString() } : n
                  ),
                }))
              }
              onDelete={(id) =>
                setData((prev) => ({
                  ...prev,
                  notes: prev.notes.filter((n) => n.id !== id),
                }))
              }
              t={t}
            />
          )}

          {activePage === 'stats' && (
            <StatsView
              sessions={liveSessions}
              subjects={data.subjects}
              language={data.settings.language}
              t={t}
            />
          )}

          {activePage === 'settings' && (
            <SettingsView
              settings={data.settings}
              data={data}
              nativeStatus={nativeStatus}
              onToggleFloatingOverlay={handleToggleFloatingOverlay}
              onRequestOverlayPermission={handleRequestOverlayPermission}
              onRequestNativeNotifications={handleRequestNativeNotifications}
              onRequestExactAlarmPermission={handleRequestExactAlarmPermission}
              onApplyTestPreset={handleApplyTestPreset}
              onUpdateSettings={handleUpdateSettings}
              onImportData={(next) => {
                setData(next);
                showToast('Backup restored');
              }}
              onClearAllData={() => {
                lastHandledCompletionIdRef.current = null;
                try {
                  window.localStorage.removeItem(LAST_COMPLETION_KEY);
                } catch {
                  // ignore
                }
                const empty = createEmptySpaceData();
                saveSpaceData(empty);
                setData(empty);
                showToast('All local data cleared');
              }}
              t={t}
            />
          )}
        </main>
      </div>

      {/* Modals */}
      <SoundMixerModal
        open={mixerOpen}
        onClose={() => setMixerOpen(false)}
        mix={data.soundMix}
        onToggleTrack={handleToggleSound}
        onTrackVolume={(id, volume) =>
          setData((prev) => ({
            ...prev,
            soundMix: {
              ...prev.soundMix,
              tracks: {
                ...prev.soundMix.tracks,
                [id]: { ...prev.soundMix.tracks[id], volume },
              },
            },
          }))
        }
        onMasterVolume={(volume) =>
          setData((prev) => ({
            ...prev,
            soundMix: { ...prev.soundMix, masterVolume: volume, muted: false },
          }))
        }
        onToggleMute={() =>
          setData((prev) => ({
            ...prev,
            soundMix: { ...prev.soundMix, muted: !prev.soundMix.muted },
          }))
        }
        onDisableAll={handleDisableAllSounds}
        t={t}
      />

      <BreathingModal open={breathingOpen} onClose={() => setBreathingOpen(false)} t={t} />

      <FocusContextModal
        open={contextOpen}
        onClose={() => setContextOpen(false)}
        subjects={data.subjects}
        tasks={data.tasks}
        activeSubjectId={data.timer.activeSubjectId}
        activeTaskId={data.timer.activeTaskId}
        activeTopic={data.timer.activeTopic}
        onApply={(subjectId, taskId, topic) =>
          setData((prev) => {
            const nextState: SpaceData = {
              ...prev,
              timer: {
                ...prev.timer,
                activeSubjectId: subjectId,
                activeTaskId: taskId,
                activeTopic: topic,
              },
              activeSession: prev.activeSession
                ? {
                    ...prev.activeSession,
                    subjectId,
                    taskId,
                    topic,
                  }
                : null,
            };
            saveSpaceData(nextState);
            return nextState;
          })
        }
        onQuickCreateSubject={(name) =>
          handleCreateSubject({
            name,
            color: '#9fe03a',
            targetMinutesDaily: 60,
            targetQuestionsDaily: 20,
          })
        }
        t={t}
      />

      <LogSessionModal
        open={logSessionOpen}
        onClose={() => {
          setLogSessionOpen(false);
          setEditingSession(null);
        }}
        subjects={data.subjects}
        defaultSubjectId={data.timer.activeSubjectId}
        defaultTopic={data.timer.activeTopic}
        editingSession={editingSession}
        onSubmit={handleSaveSessionModal}
        t={t}
      />

      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        subjects={data.subjects}
        tasks={data.tasks}
        notes={data.notes}
        sessions={liveSessions}
        onNavigate={(page) => setActivePage(page)}
        t={t}
      />

      {/* Non-blocking Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--accent-border)] text-[13px] font-medium text-[var(--text-primary)] shadow-2xl whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

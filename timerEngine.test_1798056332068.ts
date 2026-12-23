import assert from 'node:assert/strict';
import test from 'node:test';
import type { TimerState, UserSettings } from '../types/space';
import {
  MIN_TEST_PHASE_SECONDS,
  adjustTimerDuration,
  advancePomodoroPhase,
  buildLiveSessions,
  computeActiveSessionElapsed,
  computeDisplaySeconds,
  computeElapsedSeconds,
  createActiveSessionFromTimer,
  finalizeSessionRecord,
  formatCompactDuration,
  formatHeroDuration,
  isBreakPhase,
  isPhaseComplete,
  pauseActiveSession,
  pauseTimerState,
  resetTimerState,
  resumeActiveSession,
  startTimerState,
} from './timerEngine';

const sampleSettings: Pick<
  UserSettings,
  | 'focusDurationMinutes'
  | 'shortBreakMinutes'
  | 'longBreakMinutes'
  | 'cyclesBeforeLongBreak'
  | 'autoStartBreaks'
  | 'autoStartFocus'
> = {
  focusDurationMinutes: 50,
  shortBreakMinutes: 10,
  longBreakMinutes: 20,
  cyclesBeforeLongBreak: 3,
  autoStartBreaks: false,
  autoStartFocus: false,
};

function makeTimer(overrides: Partial<TimerState> = {}): TimerState {
  return {
    mode: 'pomodoro',
    phase: 'focus',
    status: 'idle',
    durationSeconds: 3000,
    accumulatedSeconds: 0,
    startedAtMs: null,
    pomodoroCycle: 1,
    cyclesBeforeLongBreak: 3,
    activeSubjectId: null,
    activeTaskId: null,
    activeTopic: '',
    sessionStartedAtIso: null,
    lastCompletedAtMs: null,
    ...overrides,
  };
}

test('start, pause, resume, and background elapsed math stay drift-free', () => {
  const t0 = 1_700_000_000_000;
  const started = startTimerState(makeTimer(), t0);
  assert.equal(started.status, 'running');
  assert.equal(computeElapsedSeconds(started, t0 + 125_000), 125);
  assert.equal(computeDisplaySeconds(started, t0 + 125_000), 2875);

  const paused = pauseTimerState(started, t0 + 125_000);
  assert.equal(paused.status, 'paused');
  assert.equal(paused.accumulatedSeconds, 125);
  assert.equal(paused.startedAtMs, null);
  // While paused, elapsed does not grow
  assert.equal(computeElapsedSeconds(paused, t0 + 999_000), 125);

  // Resume and simulate app reopening 10 minutes later
  const resumed = startTimerState(paused, t0 + 300_000);
  assert.equal(computeElapsedSeconds(resumed, t0 + 900_000), 725);
  assert.equal(computeDisplaySeconds(resumed, t0 + 900_000), 2275);
});

test('stopwatch mode counts upward accurately across lock screen gaps', () => {
  const t0 = 1_700_000_000_000;
  const started = startTimerState(makeTimer({ mode: 'stopwatch', durationSeconds: 0 }), t0);
  assert.equal(computeDisplaySeconds(started, t0 + 3665_000), 3665);
  assert.equal(isPhaseComplete(started, t0 + 99_999_000), false);
});

test('pomodoro detects phase completion and transitions through cycles', () => {
  const t0 = 1_700_000_000_000;
  const running = startTimerState(makeTimer({ durationSeconds: 600, pomodoroCycle: 1 }), t0);
  assert.equal(isPhaseComplete(running, t0 + 599_000), false);
  assert.equal(isPhaseComplete(running, t0 + 600_000), true);

  const afterFocus1 = advancePomodoroPhase(running, sampleSettings, t0 + 600_000);
  assert.equal(afterFocus1.completedPhase, 'focus');
  assert.equal(afterFocus1.completedFocusSeconds, 600);
  assert.equal(afterFocus1.nextTimer.phase, 'shortBreak');
  assert.equal(afterFocus1.nextTimer.durationSeconds, 600);
  assert.equal(afterFocus1.nextTimer.pomodoroCycle, 1);

  const afterBreak1 = advancePomodoroPhase(afterFocus1.nextTimer, sampleSettings, t0 + 1_200_000);
  assert.equal(afterBreak1.nextTimer.phase, 'focus');
  assert.equal(afterBreak1.nextTimer.pomodoroCycle, 2);

  // Cycle 3 focus transitions to long break
  const cycle3Focus = makeTimer({ phase: 'focus', pomodoroCycle: 3, durationSeconds: 3000, status: 'running', startedAtMs: t0 });
  const afterCycle3 = advancePomodoroPhase(cycle3Focus, sampleSettings, t0 + 3_000_000);
  assert.equal(afterCycle3.nextTimer.phase, 'longBreak');
  assert.equal(afterCycle3.nextTimer.durationSeconds, 1200);

  const afterLongBreak = advancePomodoroPhase(afterCycle3.nextTimer, sampleSettings, t0 + 4_200_000);
  assert.equal(afterLongBreak.nextTimer.phase, 'focus');
  assert.equal(afterLongBreak.nextTimer.pomodoroCycle, 1);
});

test('duration adjustment clamps bounds and reset clears elapsed time', () => {
  const shortened = adjustTimerDuration(makeTimer({ durationSeconds: 120 }), -300);
  assert.equal(shortened.durationSeconds, 60);

  const lengthened = adjustTimerDuration(makeTimer({ durationSeconds: 3000 }), 300);
  assert.equal(lengthened.durationSeconds, 3300);

  const reset = resetTimerState(makeTimer({ status: 'paused', accumulatedSeconds: 450, sessionStartedAtIso: '2026-01-01T00:00:00.000Z' }));
  assert.equal(reset.status, 'idle');
  assert.equal(reset.accumulatedSeconds, 0);
  assert.equal(reset.sessionStartedAtIso, null);
});

test('duration formatters match dashboard specification', () => {
  assert.equal(formatHeroDuration(3000), '50m 0s');
  assert.equal(formatHeroDuration(41400), '11h 30m 0s');
  assert.equal(formatHeroDuration(45), '0m 45s');
  assert.equal(formatCompactDuration(4800), '1h 20m');
  assert.equal(formatCompactDuration(2700), '45m');
});

test('active session tracks elapsed immediately on start, freezes on pause, resumes seamlessly, and restores across reload', () => {
  const t0 = 1_700_000_000_000;
  const startedTimer = startTimerState(makeTimer({ durationSeconds: 600, activeSubjectId: 'sub_math' }), t0);
  const active = createActiveSessionFromTimer(startedTimer, 'sess_live_1', t0);
  assert.ok(active);

  // After 10 seconds running, liveSessions immediately exposes 10s
  const live10 = buildLiveSessions([], active, t0 + 10_000);
  assert.equal(live10.length, 1);
  assert.equal(live10[0].id, 'sess_live_1');
  assert.equal(live10[0].isActive, true);
  assert.equal(live10[0].durationSeconds, 10);
  assert.equal(live10[0].subjectId, 'sub_math');

  // Pause at 10s and wait 10s: elapsed stays strictly frozen at 10s
  const paused = pauseActiveSession(active, t0 + 10_000);
  assert.ok(paused);
  assert.equal(paused.status, 'paused');
  assert.equal(computeActiveSessionElapsed(paused, t0 + 20_000), 10);
  assert.equal(buildLiveSessions([], paused, t0 + 20_000)[0].durationSeconds, 10);

  // Resume at t0 + 20s and simulate app close/reopen 15s later (t0 + 35s)
  const resumed = resumeActiveSession(paused, t0 + 20_000);
  assert.ok(resumed);
  assert.equal(resumed.id, 'sess_live_1'); // preserves same id across pause/resume
  const reloadedSnapshot = JSON.parse(JSON.stringify(resumed));
  assert.equal(computeActiveSessionElapsed(reloadedSnapshot, t0 + 35_000), 25);
  assert.equal(buildLiveSessions([], reloadedSnapshot, t0 + 35_000)[0].durationSeconds, 25);
});

test('breaks are strictly excluded from active sessions and live analytics', () => {
  const t0 = 1_700_000_000_000;
  assert.equal(isBreakPhase('focus'), false);
  assert.equal(isBreakPhase('shortBreak'), true);
  assert.equal(isBreakPhase('longBreak'), true);

  const shortBreakTimer = startTimerState(makeTimer({ phase: 'shortBreak', durationSeconds: 300 }), t0);
  assert.equal(createActiveSessionFromTimer(shortBreakTimer, 'sess_brk', t0), null);

  // Even if a corrupt break activeSession somehow existed, buildLiveSessions drops it
  const corruptBreak = {
    id: 'sess_corrupt',
    subjectId: null,
    taskId: null,
    topic: 'Break',
    mode: 'pomodoro' as const,
    phase: 'shortBreak' as const,
    status: 'running' as const,
    startedAt: new Date(t0).toISOString(),
    resumedAtMs: t0,
    accumulatedSeconds: 0,
    durationSeconds: 300,
    lastUpdatedAt: new Date(t0).toISOString(),
  };
  assert.equal(computeActiveSessionElapsed(corruptBreak, t0 + 60_000), 0);
  assert.equal(buildLiveSessions([], corruptBreak, t0 + 60_000).length, 0);
});

test('finalizeSessionRecord strictly deduplicates by id and completionId', () => {
  const base = {
    id: 'sess_1',
    subjectId: 'sub1',
    taskId: null,
    topic: 'Physics',
    durationSeconds: 15,
    questionsSolved: 0,
    sessionType: 'focus' as const,
    startedAt: '2026-12-23T10:00:00.000Z',
    endedAt: '2026-12-23T10:00:15.000Z',
    notes: '',
    mode: 'pomodoro' as const,
    completionId: 'cmp_1',
  };
  const once = finalizeSessionRecord([], base);
  assert.equal(once.length, 1);
  // Same id again -> still 1 record
  const twice = finalizeSessionRecord(once, { ...base, durationSeconds: 15 });
  assert.equal(twice.length, 1);
  // Different id but same completionId -> still 1 record
  const dupComp = finalizeSessionRecord(twice, { ...base, id: 'sess_other', completionId: 'cmp_1' });
  assert.equal(dupComp.length, 1);

  // buildLiveSessions does not duplicate if finalized session with same id already exists
  const activeWithSameId = {
    id: 'sess_other',
    subjectId: 'sub1',
    taskId: null,
    topic: 'Physics',
    mode: 'pomodoro' as const,
    phase: 'focus' as const,
    status: 'running' as const,
    startedAt: '2026-12-23T10:00:00.000Z',
    resumedAtMs: 1_700_000_000_000,
    accumulatedSeconds: 15,
    durationSeconds: 60,
    lastUpdatedAt: '2026-12-23T10:00:15.000Z',
  };
  assert.equal(buildLiveSessions(dupComp, activeWithSameId, 1_700_000_010_000).length, 1);
});

test('test mode allows short durations down to 10s', () => {
  const shortened = adjustTimerDuration(makeTimer({ durationSeconds: 15 }), -10, MIN_TEST_PHASE_SECONDS);
  assert.equal(shortened.durationSeconds, 10);
});

import assert from 'node:assert/strict';
import test from 'node:test';
import type { NativeTimerSnapshot } from '../../plugins/space-timer/src/definitions';
import type { TimerState } from '../types/space';
import {
  buildCompletionId,
  buildNativeSyncPayload,
  reconcileNativeSnapshot,
} from './nativeSync';

const baseLocal: TimerState = {
  mode: 'pomodoro',
  phase: 'focus',
  status: 'running',
  durationSeconds: 3000,
  accumulatedSeconds: 120,
  startedAtMs: 1_700_000_000_000,
  pomodoroCycle: 1,
  cyclesBeforeLongBreak: 3,
  activeSubjectId: 'sub_1',
  activeTaskId: 'task_1',
  activeTopic: 'Kinematics',
  sessionStartedAtIso: '2026-12-23T10:00:00.000Z',
  lastCompletedAtMs: null,
};

function makeNativeSnap(overrides: Partial<NativeTimerSnapshot> = {}): NativeTimerSnapshot {
  return {
    mode: 'pomodoro',
    phase: 'focus',
    status: 'running',
    durationSeconds: 3000,
    accumulatedSeconds: 120,
    startedAtMs: 1_700_000_000_000,
    targetEndAtMs: 1_700_002_880_000,
    pomodoroCycle: 1,
    cyclesBeforeLongBreak: 3,
    activeTopic: 'Kinematics',
    activeSubjectName: 'Physics',
    sessionStartedAtIso: '2026-12-23T10:00:00.000Z',
    overlayEnabled: true,
    notificationsEnabled: true,
    soundAlertsEnabled: true,
    updatedAtMs: 1_700_000_050_000,
    pendingCompletionId: '',
    pendingCompletionPhase: '',
    pendingCompletionFocusSeconds: 0,
    pendingCompletionAtMs: null,
    ...overrides,
  };
}

test('buildCompletionId creates stable deduplication key per session phase', () => {
  const id1 = buildCompletionId(baseLocal);
  const id2 = buildCompletionId({ ...baseLocal });
  const id3 = buildCompletionId({ ...baseLocal, phase: 'shortBreak' });
  assert.equal(id1, id2);
  assert.notEqual(id1, id3);
});

test('reconcileNativeSnapshot adopts newer pause triggered from floating overlay', () => {
  const pausedSnap = makeNativeSnap({
    status: 'paused',
    accumulatedSeconds: 420,
    startedAtMs: null,
    targetEndAtMs: null,
    updatedAtMs: 2_000,
  });

  const res = reconcileNativeSnapshot(baseLocal, 1_000, pausedSnap, null);
  assert.equal(res.shouldAdoptNativeState, true);
  assert.equal(res.nextTimer.status, 'paused');
  assert.equal(res.nextTimer.accumulatedSeconds, 420);
  assert.equal(res.nextTimer.startedAtMs, null);
  // Preserves local subject/task references
  assert.equal(res.nextTimer.activeSubjectId, 'sub_1');
  assert.equal(res.nextTimer.activeTaskId, 'task_1');
});

test('reconcileNativeSnapshot ignores stale native snapshot older than local', () => {
  const staleSnap = makeNativeSnap({
    status: 'paused',
    accumulatedSeconds: 10,
    updatedAtMs: 500,
  });
  const res = reconcileNativeSnapshot(baseLocal, 1_000, staleSnap, null);
  assert.equal(res.shouldAdoptNativeState, false);
  assert.equal(res.nextTimer.status, 'running');
});

test('reconcileNativeSnapshot surfaces pending completion once and deduplicates repeats', () => {
  const compId = '2026-12-23T10:00:00.000Z_focus_1';
  const doneSnap = makeNativeSnap({
    status: 'completed',
    accumulatedSeconds: 3000,
    startedAtMs: null,
    pendingCompletionId: compId,
    pendingCompletionPhase: 'focus',
    pendingCompletionFocusSeconds: 3000,
    pendingCompletionAtMs: 1_700_003_000_000,
    updatedAtMs: 3_000,
  });

  const first = reconcileNativeSnapshot(baseLocal, 1_000, doneSnap, null);
  assert.ok(first.pendingCompletion);
  assert.equal(first.pendingCompletion.completionId, compId);
  assert.equal(first.pendingCompletion.focusSeconds, 3000);

  const duplicate = reconcileNativeSnapshot(baseLocal, 1_000, doneSnap, compId);
  assert.equal(duplicate.pendingCompletion, null);
});

test('buildNativeSyncPayload maps fields cleanly', () => {
  const payload = buildNativeSyncPayload(baseLocal, {
    subjectName: 'Physics',
    overlayEnabled: true,
    notificationsEnabled: true,
    soundAlertsEnabled: false,
  });
  assert.equal(payload.activeSubjectName, 'Physics');
  assert.equal(payload.overlayEnabled, true);
  assert.equal(payload.soundAlertsEnabled, false);
  assert.equal(payload.durationSeconds, 3000);
});

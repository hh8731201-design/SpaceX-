import assert from 'node:assert/strict';
import test from 'node:test';
import type { StudySession, Subject, Task } from '../types/space';
import {
  buildMonthlyChartData,
  buildWeeklyChartData,
  calculateStreak,
  calculateSubjectProgress,
  calculateTodayStats,
} from './analytics';

function makeSession(daysAgo: number, durationSeconds: number, questionsSolved = 0, subjectId: string | null = null): StudySession {
  const base = new Date(2026, 11, 23, 14, 0, 0); // Dec 23 2026 14:00 local
  base.setDate(base.getDate() - daysAgo);
  const start = new Date(base.getTime() - durationSeconds * 1000);
  return {
    id: `s_${daysAgo}_${durationSeconds}`,
    subjectId,
    taskId: null,
    topic: 'Test topic',
    durationSeconds,
    questionsSolved,
    sessionType: 'focus',
    startedAt: start.toISOString(),
    endedAt: base.toISOString(),
    notes: '',
    mode: 'pomodoro',
  };
}

const now = new Date(2026, 11, 23, 16, 0, 0);

test('empty data returns strictly zeros with no fake values', () => {
  const stats = calculateTodayStats([], [], now);
  assert.equal(stats.sessionsCount, 0);
  assert.equal(stats.studySeconds, 0);
  assert.equal(stats.questionsSolved, 0);
  assert.equal(stats.streakDays, 0);
  assert.equal(calculateStreak([], now), 0);
});

test('streak counts real consecutive days and resets when broken', () => {
  assert.equal(calculateStreak([makeSession(0, 1800)], now), 1);
  assert.equal(calculateStreak([makeSession(0, 1800), makeSession(1, 1800), makeSession(2, 1800)], now), 3);
  // Still alive if studied yesterday
  assert.equal(calculateStreak([makeSession(1, 1800), makeSession(2, 1800)], now), 2);
  // Gap of 1 day stops streak
  assert.equal(calculateStreak([makeSession(0, 1800), makeSession(2, 1800)], now), 1);
  // Broken older streak returns 0
  assert.equal(calculateStreak([makeSession(3, 1800), makeSession(4, 1800)], now), 0);
});

test('today stats and subject progress aggregate accurately', () => {
  const subjects: Subject[] = [
    { id: 'sub1', name: 'Physics', color: '#3b82f6', targetMinutesDaily: 60, targetQuestionsDaily: 20, createdAt: now.toISOString() },
    { id: 'sub2', name: 'Chemistry', color: '#84cc16', targetMinutesDaily: 60, targetQuestionsDaily: 40, createdAt: now.toISOString() },
  ];
  const sessions = [
    makeSession(0, 2700, 10, 'sub1'),
    makeSession(0, 900, 5, 'sub1'),
    makeSession(1, 1800, 20, 'sub2'),
  ];
  const tasks: Task[] = [
    {
      id: 't1',
      title: 'Solve problems',
      subjectId: 'sub1',
      priority: 'high',
      dueDate: '2026-12-23',
      estimatedPomodoros: 2,
      completed: true,
      createdAt: now.toISOString(),
      completedAt: now.toISOString(),
    },
  ];

  const today = calculateTodayStats(sessions, tasks, now);
  assert.equal(today.sessionsCount, 2);
  assert.equal(today.studySeconds, 3600);
  assert.equal(today.questionsSolved, 15);
  assert.equal(today.tasksCompletedToday, 1);
  assert.equal(today.streakDays, 2);

  const progress = calculateSubjectProgress(subjects, sessions, now);
  assert.equal(progress[0].todaySeconds, 3600);
  assert.equal(progress[0].todayQuestions, 15);
  assert.equal(progress[0].questionProgressPct, 75);
  assert.equal(progress[1].todaySeconds, 0);
  assert.equal(progress[1].totalQuestions, 20);
});

test('weekly and monthly chart buckets match exact real activity', () => {
  const sessions = [makeSession(0, 3600, 12), makeSession(6, 1800, 4), makeSession(29, 900, 2)];
  const weekly = buildWeeklyChartData(sessions, now);
  assert.equal(weekly.length, 7);
  assert.equal(weekly[6].minutes, 60);
  assert.equal(weekly[0].minutes, 30);

  const monthly = buildMonthlyChartData(sessions, now);
  assert.equal(monthly.length, 30);
  assert.equal(monthly[29].minutes, 60);
  assert.equal(monthly[0].minutes, 15);
  assert.equal(monthly[29].seconds, 3600);
});

test('sub-minute live study seconds appear in charts and 0s quick question logs do not inflate session count', () => {
  const liveSess: StudySession = {
    id: 'live_10s',
    subjectId: null,
    taskId: null,
    topic: 'Quick live check',
    durationSeconds: 10,
    questionsSolved: 0,
    sessionType: 'focus',
    startedAt: new Date(now.getTime() - 10_000).toISOString(),
    endedAt: now.toISOString(),
    notes: '',
    mode: 'pomodoro',
    isActive: true,
    liveStatus: 'running',
  };
  const qLog: StudySession = {
    id: 'qlog_1',
    subjectId: null,
    taskId: null,
    topic: 'Quick question log',
    durationSeconds: 0,
    questionsSolved: 5,
    sessionType: 'practice',
    startedAt: now.toISOString(),
    endedAt: now.toISOString(),
    notes: '',
    mode: 'pomodoro',
  };

  const today = calculateTodayStats([liveSess, qLog], [], now);
  assert.equal(today.studySeconds, 10);
  assert.equal(today.questionsSolved, 5);
  assert.equal(today.sessionsCount, 1);

  const weekly = buildWeeklyChartData([liveSess, qLog], now);
  assert.equal(weekly[6].seconds, 10);
  assert.equal(weekly[6].sessions, 1);
  assert.equal(weekly[6].questions, 5);
});

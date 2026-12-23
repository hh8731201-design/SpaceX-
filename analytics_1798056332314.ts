import type { StudySession, Subject, Task } from '../types/space';

export function toLocalDateKey(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDays(date: Date, delta: number): Date {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate() + delta);
  return next;
}

export interface TodayStats {
  sessionsCount: number;
  studySeconds: number;
  questionsSolved: number;
  tasksCompletedToday: number;
  tasksTotalActive: number;
  streakDays: number;
}

/**
 * Calculates the real current consecutive-day study streak from recorded sessions.
 * Returns 0 when no sessions exist or the user has not studied today or yesterday.
 */
export function calculateStreak(sessions: StudySession[], now: Date = new Date()): number {
  const activeDates = new Set<string>();
  for (const s of sessions) {
    if (s.durationSeconds > 0) {
      const key = toLocalDateKey(s.endedAt || s.startedAt);
      if (key) activeDates.add(key);
    }
  }
  if (activeDates.size === 0) return 0;

  const todayKey = toLocalDateKey(now);
  const yesterdayKey = toLocalDateKey(addDays(now, -1));

  let cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (activeDates.has(todayKey)) {
    // start from today
  } else if (activeDates.has(yesterdayKey)) {
    cursor = addDays(cursor, -1);
  } else {
    return 0;
  }

  let streak = 0;
  while (activeDates.has(toLocalDateKey(cursor))) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function calculateTodayStats(
  sessions: StudySession[],
  tasks: Task[],
  now: Date = new Date()
): TodayStats {
  const todayKey = toLocalDateKey(now);
  let sessionsCount = 0;
  let studySeconds = 0;
  let questionsSolved = 0;

  for (const s of sessions) {
    const key = toLocalDateKey(s.endedAt || s.startedAt);
    if (key === todayKey) {
      if (s.durationSeconds > 0 || s.isActive) {
        sessionsCount += 1;
      }
      studySeconds += Math.max(0, s.durationSeconds);
      questionsSolved += Math.max(0, s.questionsSolved);
    }
  }

  let tasksCompletedToday = 0;
  let tasksTotalActive = 0;
  for (const t of tasks) {
    const dueIsToday = t.dueDate === todayKey;
    const completedToday = t.completed && t.completedAt && toLocalDateKey(t.completedAt) === todayKey;
    if (completedToday) tasksCompletedToday += 1;
    if (!t.completed || dueIsToday || completedToday) {
      tasksTotalActive += 1;
    }
  }

  return {
    sessionsCount,
    studySeconds,
    questionsSolved,
    tasksCompletedToday,
    tasksTotalActive,
    streakDays: calculateStreak(sessions, now),
  };
}

export interface SubjectProgressItem {
  subject: Subject;
  todaySeconds: number;
  totalSeconds: number;
  todayQuestions: number;
  totalQuestions: number;
  sessionCount: number;
  questionProgressPct: number;
  timeProgressPct: number;
}

export function calculateSubjectProgress(
  subjects: Subject[],
  sessions: StudySession[],
  now: Date = new Date()
): SubjectProgressItem[] {
  const todayKey = toLocalDateKey(now);
  return subjects.map((subject) => {
    let todaySeconds = 0;
    let totalSeconds = 0;
    let todayQuestions = 0;
    let totalQuestions = 0;
    let sessionCount = 0;

    for (const s of sessions) {
      if (s.subjectId !== subject.id) continue;
      sessionCount += 1;
      totalSeconds += Math.max(0, s.durationSeconds);
      totalQuestions += Math.max(0, s.questionsSolved);
      if (toLocalDateKey(s.endedAt || s.startedAt) === todayKey) {
        todaySeconds += Math.max(0, s.durationSeconds);
        todayQuestions += Math.max(0, s.questionsSolved);
      }
    }

    const qTarget = Math.max(1, subject.targetQuestionsDaily || 1);
    const tTarget = Math.max(1, (subject.targetMinutesDaily || 1) * 60);

    return {
      subject,
      todaySeconds,
      totalSeconds,
      todayQuestions,
      totalQuestions,
      sessionCount,
      questionProgressPct: subject.targetQuestionsDaily > 0 ? Math.min(100, (todayQuestions / qTarget) * 100) : 0,
      timeProgressPct: subject.targetMinutesDaily > 0 ? Math.min(100, (todaySeconds / tTarget) * 100) : 0,
    };
  });
}

export interface TimeBucketPoint {
  key: string;
  label: string;
  seconds: number;
  minutes: number;
  questions: number;
  sessions: number;
}

/**
 * Generates real hourly buckets for today (daily chart).
 */
export function buildDailyChartData(
  sessions: StudySession[],
  now: Date = new Date()
): TimeBucketPoint[] {
  const todayKey = toLocalDateKey(now);
  const buckets: TimeBucketPoint[] = [];
  for (let h = 0; h < 24; h += 2) {
    const label = `${String(h).padStart(2, '0')}:00`;
    buckets.push({
      key: `${todayKey}-${h}`,
      label,
      seconds: 0,
      minutes: 0,
      questions: 0,
      sessions: 0,
    });
  }
  for (const s of sessions) {
    const d = new Date(s.endedAt || s.startedAt);
    if (toLocalDateKey(d) !== todayKey) continue;
    const idx = Math.min(11, Math.floor(d.getHours() / 2));
    const sec = Math.max(0, s.durationSeconds);
    buckets[idx].seconds += sec;
    buckets[idx].minutes += sec / 60;
    buckets[idx].questions += Math.max(0, s.questionsSolved);
    if (sec > 0 || s.isActive) buckets[idx].sessions += 1;
  }
  return buckets.map((b) => ({ ...b, minutes: Math.round(b.minutes) }));
}

/**
 * Generates real 7-day buckets ending today (weekly chart).
 */
export function buildWeeklyChartData(
  sessions: StudySession[],
  now: Date = new Date(),
  locale = 'en-US'
): TimeBucketPoint[] {
  const map = new Map<string, TimeBucketPoint>();
  const buckets: TimeBucketPoint[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = addDays(now, -i);
    const key = toLocalDateKey(d);
    const label = d.toLocaleDateString(locale, { weekday: 'short' });
    const pt: TimeBucketPoint = { key, label, seconds: 0, minutes: 0, questions: 0, sessions: 0 };
    buckets.push(pt);
    map.set(key, pt);
  }
  for (const s of sessions) {
    const key = toLocalDateKey(s.endedAt || s.startedAt);
    const pt = map.get(key);
    if (!pt) continue;
    const sec = Math.max(0, s.durationSeconds);
    pt.seconds += sec;
    pt.minutes += sec / 60;
    pt.questions += Math.max(0, s.questionsSolved);
    if (sec > 0 || s.isActive) pt.sessions += 1;
  }
  return buckets.map((b) => ({ ...b, minutes: Math.round(b.minutes) }));
}

/**
 * Generates real 30-day buckets ending today (monthly chart).
 */
export function buildMonthlyChartData(
  sessions: StudySession[],
  now: Date = new Date(),
  locale = 'en-US'
): TimeBucketPoint[] {
  const map = new Map<string, TimeBucketPoint>();
  const buckets: TimeBucketPoint[] = [];
  for (let i = 29; i >= 0; i--) {
    const d = addDays(now, -i);
    const key = toLocalDateKey(d);
    const label = d.toLocaleDateString(locale, { day: 'numeric', month: 'short' });
    const pt: TimeBucketPoint = { key, label, seconds: 0, minutes: 0, questions: 0, sessions: 0 };
    buckets.push(pt);
    map.set(key, pt);
  }
  for (const s of sessions) {
    const key = toLocalDateKey(s.endedAt || s.startedAt);
    const pt = map.get(key);
    if (!pt) continue;
    const sec = Math.max(0, s.durationSeconds);
    pt.seconds += sec;
    pt.minutes += sec / 60;
    pt.questions += Math.max(0, s.questionsSolved);
    if (sec > 0 || s.isActive) pt.sessions += 1;
  }
  return buckets.map((b) => ({ ...b, minutes: Math.round(b.minutes) }));
}

export function getPeriodMinutesAndQuestions(
  sessions: StudySession[],
  period: 'daily' | 'weekly' | 'monthly',
  subjectId: string | null = null,
  now: Date = new Date()
): { seconds: number; questions: number; count: number } {
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  let cutoff = todayStart;
  if (period === 'weekly') cutoff = todayStart - 6 * 86400 * 1000;
  if (period === 'monthly') cutoff = todayStart - 29 * 86400 * 1000;

  let seconds = 0;
  let questions = 0;
  let count = 0;

  for (const s of sessions) {
    if (subjectId && s.subjectId !== subjectId) continue;
    const t = new Date(s.endedAt || s.startedAt).getTime();
    if (Number.isNaN(t) || t < cutoff) continue;
    seconds += Math.max(0, s.durationSeconds);
    questions += Math.max(0, s.questionsSolved);
    count += 1;
  }

  return { seconds, questions, count };
}

export function getSubjectTotalSeconds(sessions: StudySession[], subjectId: string | null): number {
  if (!subjectId) return 0;
  let total = 0;
  for (const s of sessions) {
    if (s.subjectId === subjectId) total += Math.max(0, s.durationSeconds);
  }
  return total;
}

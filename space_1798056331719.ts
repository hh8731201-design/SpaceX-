export type ThemeMode = 'dark' | 'light';
export type LanguageCode = 'en' | 'ar';
export type NavPage =
  | 'dashboard'
  | 'subjects'
  | 'tasks'
  | 'schedule'
  | 'sessions'
  | 'goals'
  | 'notes'
  | 'stats'
  | 'settings';

export type TimerMode = 'pomodoro' | 'stopwatch';
export type TimerPhase = 'focus' | 'shortBreak' | 'longBreak';
export type TimerStatus = 'idle' | 'running' | 'paused' | 'completed';

export type SoundTrackId =
  | 'rain'
  | 'wind'
  | 'thunderstorm'
  | 'forest'
  | 'ocean'
  | 'white-noise';

export interface SoundMixState {
  masterVolume: number; // 0..1
  muted: boolean;
  tracks: Record<SoundTrackId, { enabled: boolean; volume: number }>;
}

export interface Subject {
  id: string;
  name: string;
  color: string; // hex
  targetMinutesDaily: number;
  targetQuestionsDaily: number;
  createdAt: string;
}

export type TaskPriority = 'low' | 'medium' | 'high';

export interface Task {
  id: string;
  title: string;
  subjectId: string | null;
  priority: TaskPriority;
  dueDate: string | null; // YYYY-MM-DD
  estimatedPomodoros: number;
  completed: boolean;
  createdAt: string;
  completedAt: string | null;
}

export type SessionType = 'focus' | 'practice' | 'review' | 'reading';

export interface StudySession {
  id: string;
  subjectId: string | null;
  taskId: string | null;
  topic: string;
  durationSeconds: number;
  questionsSolved: number;
  sessionType: SessionType;
  startedAt: string; // ISO
  endedAt: string; // ISO
  notes: string;
  mode: TimerMode;
  /** Optional deterministic completion key to strictly prevent duplicate finalized records */
  completionId?: string;
  /** True only on projected live in-progress session records (never saved directly in sessions array) */
  isActive?: boolean;
  /** Present only when isActive is true */
  liveStatus?: 'running' | 'paused';
}

export interface ActiveStudySession {
  id: string;
  subjectId: string | null;
  taskId: string | null;
  topic: string;
  mode: TimerMode;
  phase: TimerPhase;
  status: 'running' | 'paused';
  startedAt: string; // ISO
  /** Epoch ms when the session was last started/resumed; null while paused */
  resumedAtMs: number | null;
  /** Accumulated focus seconds prior to the current running span */
  accumulatedSeconds: number;
  /** Target duration in seconds for Pomodoro phases (0 for stopwatch) */
  durationSeconds: number;
  lastUpdatedAt: string; // ISO
  completionId?: string;
}

export interface ScheduleBlock {
  id: string;
  title: string;
  subjectId: string | null;
  dayOfWeek: number; // 0 = Sun ... 6 = Sat
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  completedDates: string[]; // YYYY-MM-DD list
  createdAt: string;
}

export type GoalPeriod = 'daily' | 'weekly' | 'monthly' | 'milestone';

export interface GoalItem {
  id: string;
  title: string;
  type: 'minutes' | 'questions' | 'tasks' | 'sessions';
  period: GoalPeriod;
  targetValue: number;
  currentManualValue: number; // Used only for milestone goals if manually incremented
  subjectId: string | null;
  completed: boolean;
  createdAt: string;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  subjectId: string | null;
  tags: string[];
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SessionGoal {
  id: string;
  text: string;
  completed: boolean;
  createdAt: string;
}

export interface TimerState {
  mode: TimerMode;
  phase: TimerPhase;
  status: TimerStatus;
  /** Target duration in seconds for Pomodoro phases */
  durationSeconds: number;
  /** Elapsed seconds accumulated before the latest start/resume */
  accumulatedSeconds: number;
  /** Epoch ms when the timer was last started/resumed, null if not running */
  startedAtMs: number | null;
  /** Number of completed focus rounds in the current cycle */
  pomodoroCycle: number;
  /** Total focus rounds before a long break */
  cyclesBeforeLongBreak: number;
  /** Currently focused subject / topic context */
  activeSubjectId: string | null;
  activeTaskId: string | null;
  activeTopic: string;
  /** Timestamp when current focus session began (for logging StudySession) */
  sessionStartedAtIso: string | null;
  /** Last phase completed notification marker */
  lastCompletedAtMs: number | null;
}

export interface UserSettings {
  displayName: string;
  theme: ThemeMode;
  language: LanguageCode;
  focusDurationMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  cyclesBeforeLongBreak: number;
  autoStartBreaks: boolean;
  autoStartFocus: boolean;
  dailyStudyGoalMinutes: number;
  dailyQuestionGoal: number;
  soundAlertsEnabled: boolean;
  notificationsEnabled: boolean;
  floatingOverlayEnabled: boolean;
  ambientGlowEnabled: boolean;
  compactMode: boolean;
  testMode: boolean;
}

export interface NotificationEntry {
  id: string;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
}

export interface SpaceData {
  version: number;
  settings: UserSettings;
  subjects: Subject[];
  tasks: Task[];
  sessions: StudySession[];
  schedules: ScheduleBlock[];
  goals: GoalItem[];
  notes: Note[];
  sessionGoals: SessionGoal[];
  distractionPad: string;
  timer: TimerState;
  activeSession: ActiveStudySession | null;
  soundMix: SoundMixState;
  notifications: NotificationEntry[];
}

import React, { useState } from 'react';
import {
  Atom,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  Maximize2,
  Minimize2,
  Minus,
  Pause,
  Pencil,
  PictureInPicture2,
  Play,
  Plus,
  RotateCcw,
  SkipForward,
  Sparkles,
  SquareCheck,
  Target,
  Timer,
  Trash2,
  Wind,
  History,
  Send,
} from 'lucide-react';
import type {
  SessionGoal,
  SoundMixState,
  SoundTrackId,
  StudySession,
  Subject,
  TimerMode,
  TimerState,
} from '../types/space';
import type { SubjectProgressItem, TodayStats } from '../utils/analytics';
import type { TranslationDict } from '../utils/i18n';
import {
  formatCompactDuration,
  formatHeroDuration,
  formatRelativeTime,
} from '../utils/timerEngine';
import { AmbientSoundPanel } from './AmbientSoundPanel';

interface DashboardViewProps {
  timer: TimerState;
  displaySeconds: number;
  timerProgress: number;
  todayStats: TodayStats;
  subjectProgress: SubjectProgressItem[];
  subjects: Subject[];
  recentSessions: StudySession[];
  activeSubjectTotalSeconds: number;
  dailyStudyGoalMinutes: number;
  dailyQuestionGoal: number;
  sessionGoals: SessionGoal[];
  distractionPad: string;
  soundMix: SoundMixState;
  ambientGlowEnabled: boolean;
  isNativeAndroid: boolean;
  floatingOverlayEnabled: boolean;
  testMode: boolean;
  nowMs: number;
  isRtl: boolean;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onToggleAmbientGlow: () => void;
  onToggleFloatingOverlay: () => void;
  onSwitchMode: (mode: TimerMode) => void;
  onToggleStartPause: () => void;
  onReset: () => void;
  onSkip: () => void;
  onAdjustDuration: (deltaSeconds: number) => void;
  onOpenFocusContext: () => void;
  onOpenBreathing: () => void;
  onOpenLogSession: () => void;
  onOpenMixer: () => void;
  onToggleSound: (id: SoundTrackId) => void;
  onDisableAllSounds: () => void;
  onAddSessionGoal: (text: string) => void;
  onToggleSessionGoal: (id: string) => void;
  onDeleteSessionGoal: (id: string) => void;
  onUpdateDistractionPad: (val: string) => void;
  onConvertDistractionToTask: () => void;
  onUpdateDailyGoals: (studyMinutes: number, questions: number) => void;
  onQuickLogQuestion: (amount: number) => void;
  onNavigateSubjects: () => void;
  onNavigateSessions: () => void;
  t: TranslationDict;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  timer,
  displaySeconds,
  timerProgress,
  todayStats,
  subjectProgress,
  subjects,
  recentSessions,
  activeSubjectTotalSeconds,
  dailyStudyGoalMinutes,
  dailyQuestionGoal,
  sessionGoals,
  distractionPad,
  soundMix,
  ambientGlowEnabled,
  isNativeAndroid,
  floatingOverlayEnabled,
  testMode,
  nowMs,
  isRtl,
  isFullscreen,
  onToggleFullscreen,
  onToggleAmbientGlow,
  onToggleFloatingOverlay,
  onSwitchMode,
  onToggleStartPause,
  onReset,
  onSkip,
  onAdjustDuration,
  onOpenFocusContext,
  onOpenBreathing,
  onOpenLogSession,
  onOpenMixer,
  onToggleSound,
  onDisableAllSounds,
  onAddSessionGoal,
  onToggleSessionGoal,
  onDeleteSessionGoal,
  onUpdateDistractionPad,
  onConvertDistractionToTask,
  onUpdateDailyGoals,
  onQuickLogQuestion,
  onNavigateSubjects,
  onNavigateSessions,
  t,
}) => {
  const [miniGoalText, setMiniGoalText] = useState('');
  const [editingGoal, setEditingGoal] = useState<'study' | 'question' | null>(null);
  const [goalDraft, setGoalDraft] = useState('');
  const [zenCompact, setZenCompact] = useState(false);

  const activeSubject = subjects.find((s) => s.id === timer.activeSubjectId) ?? null;

  const statusLabel =
    timer.status === 'running'
      ? timer.phase === 'focus' || timer.mode === 'stopwatch'
        ? t.focusing
        : t.onBreak
      : timer.status === 'paused'
        ? t.paused
        : t.readyToFocus;

  const phaseCaption =
    timer.mode === 'stopwatch'
      ? t.stopwatch.toUpperCase()
      : timer.phase === 'focus'
        ? `${t.focusSessionLabel} • ${t.pomodoroOf} ${timer.pomodoroCycle} / ${timer.cyclesBeforeLongBreak}`
        : timer.phase === 'shortBreak'
          ? t.shortBreakLabel
          : t.longBreakLabel;

  const studyGoalSeconds = Math.max(60, dailyStudyGoalMinutes * 60);
  const studyPct = Math.min(100, (todayStats.studySeconds / studyGoalSeconds) * 100);
  const questionPct =
    dailyQuestionGoal > 0 ? Math.min(100, (todayStats.questionsSolved / dailyQuestionGoal) * 100) : 0;

  const handleMiniGoalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = miniGoalText.trim();
    if (!trimmed) return;
    onAddSessionGoal(trimmed);
    setMiniGoalText('');
  };

  const commitGoalEdit = () => {
    const val = Number(goalDraft);
    if (Number.isFinite(val) && val >= 1) {
      if (editingGoal === 'study') {
        onUpdateDailyGoals(Math.min(1440, Math.round(val)), dailyQuestionGoal);
      } else if (editingGoal === 'question') {
        onUpdateDailyGoals(dailyStudyGoalMinutes, Math.min(5000, Math.round(val)));
      }
    }
    setEditingGoal(null);
  };

  const ContextChevron = isRtl ? ChevronLeft : ChevronRight;

  return (
    <div
      className={`relative flex-1 min-h-0 overflow-y-auto px-3.5 sm:px-5 lg:px-6 pb-20 md:pb-6 pt-3 ${
        ambientGlowEnabled ? 'focus-stage-glow' : ''
      }`}
    >
      {/* Top workspace sub-strip */}
      <div className="flex items-center justify-between mb-3.5">
        <span className="text-[12.5px] font-medium text-[var(--text-muted)]">{statusLabel}</span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleAmbientGlow}
            title="Toggle ambient glow"
            aria-label="Toggle ambient glow"
            aria-pressed={ambientGlowEnabled}
            className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
              ambientGlowEnabled
                ? 'text-[var(--accent)] bg-[var(--accent-soft)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)]'
            }`}
          >
            <Sparkles className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setZenCompact((v) => !v)}
            title={zenCompact ? 'Show side panels' : 'Focus canvas only'}
            aria-label={zenCompact ? 'Show side panels' : 'Focus canvas only'}
            aria-pressed={zenCompact}
            className={`hidden lg:flex w-8 h-8 rounded-lg items-center justify-center transition-colors ${
              zenCompact
                ? 'text-[var(--accent)] bg-[var(--accent-soft)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)]'
            }`}
          >
            <Target className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onToggleFloatingOverlay}
            title={
              isNativeAndroid
                ? floatingOverlayEnabled
                  ? 'Disable floating timer overlay'
                  : 'Enable floating timer overlay'
                : 'Floating overlay settings (Android native)'
            }
            aria-label={
              isNativeAndroid
                ? floatingOverlayEnabled
                  ? 'Disable floating timer overlay'
                  : 'Enable floating timer overlay'
                : 'Floating overlay settings'
            }
            aria-pressed={isNativeAndroid ? floatingOverlayEnabled : false}
            className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
              isNativeAndroid && floatingOverlayEnabled
                ? 'text-[var(--accent)] bg-[var(--accent-soft)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)]'
            }`}
          >
            <PictureInPicture2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onToggleFullscreen}
            title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)] transition-colors"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Main 3-column Focus Workspace matching uploaded screenshot */}
      <div
        className={`grid gap-4 lg:gap-5 items-start ${
          zenCompact
            ? 'grid-cols-1 max-w-2xl mx-auto'
            : 'grid-cols-1 lg:grid-cols-[268px_minmax(0,1fr)_286px] xl:grid-cols-[288px_minmax(0,1fr)_308px]'
        }`}
      >
        {/* LEFT COLUMN: Ambient Sounds, Take a Breath, Session Goals, Distraction Pad */}
        {!zenCompact && (
          <div className="order-2 lg:order-1 flex flex-col gap-3.5 min-w-0">
            <AmbientSoundPanel
              mix={soundMix}
              onToggleTrack={onToggleSound}
              onDisableAll={onDisableAllSounds}
              onOpenMixer={onOpenMixer}
              t={t}
            />

            <button
              type="button"
              onClick={onOpenBreathing}
              className="breath-button w-full h-[46px] rounded-xl flex items-center justify-center gap-2 text-[13.5px] font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              <Wind className="w-4 h-4" />
              <span>{t.takeABreath}</span>
            </button>

            {/* Session Goals */}
            <section className="space-card rounded-2xl p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.06em] text-[var(--text-secondary)]">
                  <SquareCheck className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                  {t.sessionGoals}
                </span>
                {sessionGoals.length > 0 && (
                  <span className="text-[11px] font-mono-tabular text-[var(--text-muted)]">
                    {sessionGoals.filter((g) => g.completed).length}/{sessionGoals.length}
                  </span>
                )}
              </div>

              {sessionGoals.length === 0 ? (
                <p className="text-[12px] italic text-[var(--text-muted)] text-center py-2 leading-relaxed">
                  {t.noSessionGoals}
                </p>
              ) : (
                <ul className="flex flex-col gap-1.5 max-h-[160px] overflow-y-auto">
                  {sessionGoals.map((goal) => (
                    <li
                      key={goal.id}
                      className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-[var(--bg-card-hover)] group"
                    >
                      <button
                        type="button"
                        onClick={() => onToggleSessionGoal(goal.id)}
                        aria-label={`Toggle goal ${goal.text}`}
                        className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 transition-colors ${
                          goal.completed
                            ? 'bg-[var(--accent)] border-[var(--accent)] text-[#090d06]'
                            : 'border-[var(--border-strong)] text-transparent'
                        }`}
                      >
                        <Check className="w-3 h-3" />
                      </button>
                      <span
                        className={`text-[12.5px] flex-1 min-w-0 truncate ${
                          goal.completed
                            ? 'line-through text-[var(--text-muted)]'
                            : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {goal.text}
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteSessionGoal(goal.id)}
                        aria-label={`Delete goal ${goal.text}`}
                        className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-0.5 text-[var(--text-muted)] hover:text-rose-400 transition-opacity"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <form onSubmit={handleMiniGoalSubmit} className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={miniGoalText}
                  onChange={(e) => setMiniGoalText(e.target.value)}
                  placeholder={t.addMiniGoal}
                  aria-label={t.addMiniGoal}
                  className="flex-1 min-w-0 h-9 px-3 rounded-xl text-[12.5px] bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-border)]"
                />
                {miniGoalText.trim() && (
                  <button
                    type="submit"
                    aria-label={t.add}
                    className="w-9 h-9 rounded-xl bg-[var(--accent)] text-[#090d06] flex items-center justify-center shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                )}
              </form>
            </section>

            {/* Distraction Pad */}
            <section className="space-card rounded-2xl p-4 flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="distraction-pad"
                  className="text-[11px] font-semibold tracking-[0.06em] text-[var(--text-secondary)]"
                >
                  {t.distractionPad}
                </label>
                {distractionPad.trim() && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={onConvertDistractionToTask}
                      title={t.convertToTask}
                      className="inline-flex items-center gap-1 text-[10.5px] font-medium text-[var(--accent)] hover:underline"
                    >
                      <Send className="w-3 h-3" />
                      {t.convertToTask}
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateDistractionPad('')}
                      className="text-[10.5px] font-medium text-[var(--text-muted)] hover:text-rose-400"
                    >
                      {t.clearPad}
                    </button>
                  </div>
                )}
              </div>
              <textarea
                id="distraction-pad"
                rows={4}
                value={distractionPad}
                onChange={(e) => onUpdateDistractionPad(e.target.value)}
                placeholder={t.distractionPlaceholder}
                className="w-full rounded-xl bg-[var(--bg-inset)]/60 border border-transparent focus:border-[var(--border-subtle)] p-2.5 text-[12.5px] text-[var(--text-primary)] placeholder:italic placeholder:text-[var(--text-muted)] resize-none focus:outline-none leading-relaxed"
              />
            </section>
          </div>
        )}

        {/* CENTER COLUMN: Mode Switcher, Subject Name, Giant Hero Timer, Focus Context, Transport Controls */}
        <div className="order-1 lg:order-2 flex flex-col items-center justify-center min-h-[430px] sm:min-h-[520px] py-4 sm:py-8 px-2">
          {/* Segmented Mode Switcher */}
          <div
            role="tablist"
            aria-label="Timer mode"
            className="inline-flex items-center p-1 rounded-full bg-[var(--bg-card)] border border-[var(--border-subtle)] mb-6"
          >
            <button
              type="button"
              role="tab"
              aria-selected={timer.mode === 'pomodoro'}
              onClick={() => onSwitchMode('pomodoro')}
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-[13px] font-semibold transition-all whitespace-nowrap ${
                timer.mode === 'pomodoro'
                  ? 'bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[var(--accent)]'
                  : 'text-[var(--text-muted)] border border-transparent hover:text-[var(--text-primary)]'
              }`}
            >
              <Timer className="w-3.5 h-3.5" />
              {t.pomodoro}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={timer.mode === 'stopwatch'}
              onClick={() => onSwitchMode('stopwatch')}
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-[13px] font-semibold transition-all whitespace-nowrap ${
                timer.mode === 'stopwatch'
                  ? 'bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[var(--accent)]'
                  : 'text-[var(--text-muted)] border border-transparent hover:text-[var(--text-primary)]'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              {t.stopwatch}
            </button>
          </div>

          {/* Active Subject Title */}
          <button
            type="button"
            onClick={onOpenFocusContext}
            className="text-[20px] sm:text-[23px] font-bold text-[var(--accent)] hover:opacity-85 transition-opacity mb-1 text-center max-w-md truncate"
          >
            {activeSubject ? activeSubject.name : t.selectSubject}
          </button>

          {/* Giant Hero Timer Display */}
          <div
            data-testid="timer-display"
            dir="ltr"
            aria-live="off"
            className="timer-numerals font-extrabold tracking-[-0.03em] leading-[1.02] text-center select-none my-1 sm:my-2"
            style={{ fontSize: 'clamp(3.6rem, 7vw, 6.2rem)' }}
          >
            {formatHeroDuration(displaySeconds)}
          </div>

          {/* Subtle progress hairline beneath timer */}
          <div className="w-44 h-[3px] rounded-full bg-[var(--bg-inset)] overflow-hidden mt-1 mb-3">
            <div
              className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
              style={{ width: `${Math.max(timer.status === 'running' ? 2 : 0, timerProgress * 100)}%` }}
            />
          </div>

          {/* Phase caption */}
          <p className="text-[11px] sm:text-[12px] font-semibold tracking-[0.14em] text-[var(--text-secondary)] text-center mb-6 flex items-center justify-center gap-2">
            <span data-testid="timer-phase-caption">{phaseCaption}</span>
            {testMode && (
              <span className="px-1.5 py-0.5 rounded text-[9.5px] font-bold tracking-[0.1em] bg-amber-500/15 text-amber-400 border border-amber-500/30">
                TEST
              </span>
            )}
          </p>

          {/* Focus Context Card */}
          <button
            type="button"
            onClick={onOpenFocusContext}
            className="w-full max-w-[390px] rounded-2xl space-card hover:bg-[var(--bg-card-hover)] transition-colors px-4 py-3 flex items-center gap-3.5 text-start mb-7 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border border-[var(--border-subtle)]"
              style={{
                backgroundColor: activeSubject ? `${activeSubject.color}22` : 'var(--accent-soft)',
                color: activeSubject ? activeSubject.color : 'var(--accent)',
              }}
            >
              <Atom className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-[10px] font-bold tracking-[0.08em] text-[var(--accent)]">
                {t.focusContext}
              </div>
              <div className="text-[13.5px] font-semibold text-[var(--text-primary)] truncate mt-0.5">
                {timer.activeTopic || activeSubject?.name || t.noSubjectSelected}
                {activeSubject && (
                  <span className="font-normal text-[var(--text-secondary)]">
                    {' '}
                    ({formatHeroDuration(activeSubjectTotalSeconds)} {t.spent})
                  </span>
                )}
              </div>
            </div>
            <span className="w-7 h-7 rounded-lg bg-[var(--bg-inset)] flex items-center justify-center text-[var(--text-secondary)] shrink-0">
              <ContextChevron className="w-4 h-4" />
            </span>
          </button>

          {/* 5 Transport Controls matching uploaded screenshot */}
          <div className="flex items-center justify-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => onAdjustDuration(-300)}
              disabled={timer.mode === 'stopwatch'}
              title="-5 min"
              aria-label="Subtract 5 minutes"
              className="w-11 h-11 rounded-xl space-card flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)] disabled:opacity-35 transition-colors"
            >
              <Minus className="w-4 h-4" />
            </button>

            <button
              type="button"
              data-testid="timer-reset"
              onClick={onReset}
              title={t.reset}
              aria-label={t.reset}
              className="w-11 h-11 rounded-xl space-card flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)] transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <button
              type="button"
              data-testid="timer-start-pause"
              onClick={onToggleStartPause}
              aria-label={
                timer.status === 'running'
                  ? t.pause
                  : timer.status === 'paused'
                    ? t.resume
                    : t.start
              }
              className="lime-play-btn w-[78px] h-[54px] rounded-2xl flex items-center justify-center text-[#0a0f05] transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              {timer.status === 'running' ? (
                <Pause className="w-6 h-6 fill-current" />
              ) : (
                <Play className="w-6 h-6 fill-current ml-0.5" />
              )}
            </button>

            <button
              type="button"
              data-testid="timer-skip"
              onClick={onSkip}
              title={t.skip}
              aria-label={t.skip}
              className="w-11 h-11 rounded-xl space-card flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)] transition-colors"
            >
              <SkipForward className={`w-4 h-4 ${isRtl ? 'rotate-180' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => onAdjustDuration(300)}
              disabled={timer.mode === 'stopwatch'}
              title="+5 min"
              aria-label="Add 5 minutes"
              className="w-11 h-11 rounded-xl space-card flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)] disabled:opacity-35 transition-colors"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* RIGHT COLUMN: Today Stats, Daily Goals & Subject Progress, Recent Sessions */}
        {!zenCompact && (
          <div className="order-3 flex flex-col gap-3.5 min-w-0">
            {/* 3-stat Summary Card */}
            <section className="space-card rounded-2xl p-4 grid grid-cols-3 gap-2 text-center">
              <div className="flex flex-col items-center justify-center">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 mb-1.5" />
                <span
                  data-testid="today-sessions-count"
                  className="text-[19px] font-bold text-[var(--text-primary)] tabular-nums leading-tight"
                >
                  {todayStats.sessionsCount}
                </span>
                <span className="text-[10px] font-semibold tracking-[0.06em] text-[var(--text-muted)] mt-1">
                  {t.today}
                </span>
              </div>
              <div className="flex flex-col items-center justify-center px-1 border-x border-[var(--border-subtle)]">
                <Clock className="w-4 h-4 text-[var(--accent)] mb-1.5" />
                <span
                  data-testid="today-focus-time"
                  dir="ltr"
                  className="text-[15.5px] font-bold text-[var(--text-primary)] tabular-nums leading-tight"
                >
                  {formatHeroDuration(todayStats.studySeconds)}
                </span>
                <span className="text-[10px] font-semibold tracking-[0.06em] text-[var(--text-muted)] mt-1">
                  {t.focusTime}
                </span>
              </div>
              <div className="flex flex-col items-center justify-center">
                <Flame className="w-4 h-4 text-amber-400 mb-1.5" />
                <span
                  data-testid="today-streak"
                  className="text-[16px] font-bold text-[var(--text-primary)] tabular-nums leading-tight whitespace-nowrap"
                >
                  {todayStats.streakDays}{' '}
                  <span className="text-[12px] font-semibold">
                    {todayStats.streakDays === 1 ? t.day : t.days}
                  </span>
                </span>
                <span className="text-[10px] font-semibold tracking-[0.06em] text-[var(--text-muted)] mt-1">
                  {t.streak}
                </span>
              </div>
            </section>

            {/* Daily Study Goal + Daily Question Goal + Subject-Wise Progress */}
            <section className="space-card rounded-2xl p-4 flex flex-col gap-4">
              {/* Daily Study Goal */}
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <span className="text-[11px] font-semibold tracking-[0.05em] text-[var(--text-secondary)]">
                    {t.dailyStudyGoal}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {editingGoal === 'study' ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          commitGoalEdit();
                        }}
                        className="flex items-center gap-1"
                      >
                        <input
                          type="number"
                          min={10}
                          max={1440}
                          autoFocus
                          value={goalDraft}
                          onChange={(e) => setGoalDraft(e.target.value)}
                          onBlur={commitGoalEdit}
                          aria-label="Daily study goal minutes"
                          className="w-16 h-6 px-1.5 text-[11px] rounded bg-[var(--bg-inset)] border border-[var(--accent)] text-[var(--text-primary)] tabular-nums"
                        />
                      </form>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingGoal('study');
                            setGoalDraft(String(dailyStudyGoalMinutes));
                          }}
                          aria-label="Edit daily study goal"
                          className="text-[var(--text-muted)] hover:text-[var(--accent)]"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                        <span
                          data-testid="study-goal-ratio"
                          dir="ltr"
                          className="text-[11.5px] font-semibold tabular-nums text-[var(--text-primary)]"
                        >
                          {formatCompactDuration(todayStats.studySeconds)} /{' '}
                          <span className="text-[var(--text-muted)]">
                            {formatCompactDuration(studyGoalSeconds)}
                          </span>
                        </span>
                      </>
                    )}
                  </div>
                </div>
                <div className="h-[6px] rounded-full bg-[var(--bg-inset)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#84cc16] to-[#bef264] transition-all duration-300"
                    style={{
                      width: `${studyPct}%`,
                      minWidth: todayStats.studySeconds > 0 ? '3px' : '0px',
                    }}
                  />
                </div>
                {todayStats.studySeconds >= studyGoalSeconds && dailyStudyGoalMinutes > 0 && (
                  <p className="text-[11px] font-semibold text-[var(--accent)] text-center mt-1.5">
                    {t.studyGoalAchieved}
                  </p>
                )}
              </div>

              {/* Daily Question Goal */}
              <div className="pt-3 border-t border-[var(--border-subtle)]">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.05em] text-[var(--accent)]">
                    <Target className="w-3.5 h-3.5 shrink-0" />
                    {t.dailyQuestionGoal}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {editingGoal === 'question' ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          commitGoalEdit();
                        }}
                      >
                        <input
                          type="number"
                          min={1}
                          max={5000}
                          autoFocus
                          value={goalDraft}
                          onChange={(e) => setGoalDraft(e.target.value)}
                          onBlur={commitGoalEdit}
                          aria-label="Daily question goal"
                          className="w-16 h-6 px-1.5 text-[11px] rounded bg-[var(--bg-inset)] border border-[var(--accent)] text-[var(--text-primary)] tabular-nums"
                        />
                      </form>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingGoal('question');
                            setGoalDraft(String(dailyQuestionGoal));
                          }}
                          aria-label="Edit daily question goal"
                          className="text-[var(--text-muted)] hover:text-[var(--accent)]"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                        <span dir="ltr" className="text-[11.5px] font-semibold tabular-nums text-[var(--text-primary)]">
                          {todayStats.questionsSolved} /{' '}
                          <span className="text-[var(--text-muted)]">{dailyQuestionGoal}</span>
                        </span>
                      </>
                    )}
                  </div>
                </div>
                <div className="h-[6px] rounded-full bg-[var(--bg-inset)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#84cc16] to-[#bef264] transition-all duration-300"
                    style={{ width: `${questionPct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between mt-2">
                  {dailyQuestionGoal > 0 && todayStats.questionsSolved >= dailyQuestionGoal ? (
                    <span className="text-[11px] font-semibold text-amber-400">
                      {t.questionGoalAchieved}
                    </span>
                  ) : (
                    <span className="text-[10.5px] text-[var(--text-muted)] tabular-nums">
                      {Math.round(questionPct)}%
                    </span>
                  )}
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onQuickLogQuestion(1)}
                      className="px-2 py-0.5 rounded-md text-[10.5px] font-semibold bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--accent)] hover:border-[var(--accent-border)] tabular-nums"
                    >
                      +1
                    </button>
                    <button
                      type="button"
                      onClick={() => onQuickLogQuestion(5)}
                      className="px-2 py-0.5 rounded-md text-[10.5px] font-semibold bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--accent)] hover:border-[var(--accent-border)] tabular-nums"
                    >
                      +5
                    </button>
                  </div>
                </div>
              </div>

              {/* Subject-wise progress */}
              <div className="pt-3 border-t border-[var(--border-subtle)]">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.05em] text-[var(--text-secondary)]">
                    <BookOpen className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                    {t.subjectWiseProgress}
                  </span>
                  <button
                    type="button"
                    onClick={onNavigateSubjects}
                    aria-label={t.addSubject}
                    className="text-[var(--text-muted)] hover:text-[var(--accent)]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                {subjectProgress.length === 0 ? (
                  <div className="text-center py-3">
                    <p className="text-[11.5px] text-[var(--text-muted)] mb-2">{t.noSubjectsYet}</p>
                    <button
                      type="button"
                      onClick={onNavigateSubjects}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11.5px] font-semibold bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[var(--accent)] hover:opacity-90"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      {t.addSubject}
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2.5">
                    {subjectProgress.slice(0, 5).map((item) => (
                      <div key={item.subject.id}>
                        <div className="flex items-center justify-between text-[12px] mb-1">
                          <span className="inline-flex items-center gap-2 font-medium text-[var(--text-primary)] truncate">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: item.subject.color }}
                            />
                            <span className="truncate">{item.subject.name}</span>
                          </span>
                          <span dir="ltr" className="text-[11px] font-mono-tabular text-[var(--text-muted)] shrink-0">
                            {item.todaySeconds > 0 ? `${formatCompactDuration(item.todaySeconds)} · ` : ''}
                            {item.todayQuestions} / {item.subject.targetQuestionsDaily}
                          </span>
                        </div>
                        <div className="h-[5px] rounded-full bg-[var(--bg-inset)] overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${Math.max(item.questionProgressPct, item.timeProgressPct)}%`,
                              minWidth:
                                item.todaySeconds > 0 || item.todayQuestions > 0 ? '3px' : '0px',
                              backgroundColor: item.subject.color,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* Recent Sessions */}
            <section className="space-card rounded-2xl p-4">
              <div className="flex items-center justify-between mb-3">
                <button
                  type="button"
                  onClick={onNavigateSessions}
                  className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.05em] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <History className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                  {t.recentSessions}
                </button>
                <button
                  type="button"
                  onClick={onOpenLogSession}
                  aria-label={t.logSession}
                  title={t.logSession}
                  className="w-6 h-6 rounded-md flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--accent)] hover:bg-[var(--bg-card-hover)]"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              {recentSessions.length === 0 ? (
                <div className="text-center py-3">
                  <p className="text-[11.5px] text-[var(--text-muted)] leading-relaxed">
                    {t.noSessionsYet}
                  </p>
                </div>
              ) : (
                <div data-testid="recent-sessions-list" className="flex flex-col gap-2">
                  {recentSessions.slice(0, 4).map((sess) => {
                    const subj = subjects.find((s) => s.id === sess.subjectId);
                    return (
                      <div
                        key={sess.id}
                        className={`rounded-xl bg-[var(--bg-inset)]/70 border px-3 py-2.5 flex items-center justify-between gap-2 ${
                          sess.isActive
                            ? 'border-[var(--accent-border)]'
                            : 'border-[var(--border-subtle)]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-[12.5px] font-semibold text-[var(--text-primary)] truncate">
                            {sess.topic || subj?.name || 'Focus session'}
                          </div>
                          <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)] tabular-nums mt-0.5">
                            <Clock className="w-3 h-3 shrink-0" />
                            <span dir="ltr">{formatHeroDuration(sess.durationSeconds)}</span>
                            <span>·</span>
                            <span>
                              {sess.isActive
                                ? sess.liveStatus === 'running'
                                  ? 'in progress'
                                  : 'paused'
                                : formatRelativeTime(sess.endedAt, nowMs, isRtl)}
                            </span>
                          </div>
                        </div>
                        {sess.isActive ? (
                          <span
                            data-testid="active-session-badge"
                            className={`inline-flex items-center gap-1 text-[10px] font-bold tracking-wider uppercase shrink-0 ${
                              sess.liveStatus === 'running'
                                ? 'text-[var(--accent)]'
                                : 'text-amber-400'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                sess.liveStatus === 'running'
                                  ? 'bg-[var(--accent)] animate-pulse'
                                  : 'bg-amber-400'
                              }`}
                            />
                            {sess.liveStatus === 'running' ? 'LIVE' : 'PAUSED'}
                          </span>
                        ) : (
                          <span className="text-[10px] font-semibold tracking-wider text-[var(--text-secondary)] uppercase shrink-0">
                            {sess.sessionType}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
};

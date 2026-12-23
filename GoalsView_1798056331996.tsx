import React, { useState } from 'react';
import { CheckCircle2, Plus, Target, Trash2, X } from 'lucide-react';
import type { GoalItem, GoalPeriod, StudySession, Subject, Task } from '../types/space';
import { getPeriodMinutesAndQuestions } from '../utils/analytics';
import type { TranslationDict } from '../utils/i18n';

interface GoalsViewProps {
  goals: GoalItem[];
  subjects: Subject[];
  sessions: StudySession[];
  tasks: Task[];
  dailyStudyGoalMinutes: number;
  dailyQuestionGoal: number;
  onUpdateDailyGoals: (studyMinutes: number, questions: number) => void;
  onCreate: (goal: Omit<GoalItem, 'id' | 'createdAt' | 'completed' | 'currentManualValue'>) => void;
  onIncrementMilestone: (id: string, delta: number) => void;
  onDelete: (id: string) => void;
  t: TranslationDict;
}

export const GoalsView: React.FC<GoalsViewProps> = ({
  goals,
  subjects,
  sessions,
  tasks,
  dailyStudyGoalMinutes,
  dailyQuestionGoal,
  onUpdateDailyGoals,
  onCreate,
  onIncrementMilestone,
  onDelete,
  t,
}) => {
  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [type, setType] = useState<GoalItem['type']>('minutes');
  const [period, setPeriod] = useState<GoalPeriod>('weekly');
  const [targetValue, setTargetValue] = useState('300');
  const [subjectId, setSubjectId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const [studyDraft, setStudyDraft] = useState(String(dailyStudyGoalMinutes));
  const [questionDraft, setQuestionDraft] = useState(String(dailyQuestionGoal));
  const [dailySavedMsg, setDailySavedMsg] = useState(false);

  const handleSaveDaily = (e: React.FormEvent) => {
    e.preventDefault();
    const sm = Math.max(10, Math.min(1440, Math.round(Number(studyDraft) || dailyStudyGoalMinutes)));
    const dq = Math.max(1, Math.min(5000, Math.round(Number(questionDraft) || dailyQuestionGoal)));
    onUpdateDailyGoals(sm, dq);
    setStudyDraft(String(sm));
    setQuestionDraft(String(dq));
    setDailySavedMsg(true);
    window.setTimeout(() => setDailySavedMsg(false), 1800);
  };

  const handleCreateGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Goal title is required.');
      return;
    }
    const target = Number(targetValue);
    if (!Number.isFinite(target) || target < 1) {
      setError('Target must be at least 1.');
      return;
    }
    onCreate({ title: title.trim(), type, period, targetValue: Math.round(target), subjectId });
    setFormOpen(false);
  };

  const computeActualValue = (g: GoalItem): number => {
    if (g.period === 'milestone') return g.currentManualValue;
    const stats = getPeriodMinutesAndQuestions(sessions, g.period, g.subjectId);
    if (g.type === 'minutes') return Math.round(stats.seconds / 60);
    if (g.type === 'questions') return stats.questions;
    if (g.type === 'sessions') return stats.count;
    // tasks completed
    return tasks.filter((item) => item.completed && (!g.subjectId || item.subjectId === g.subjectId)).length;
  };

  return (
    <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-8">
      <div className="max-w-4xl mx-auto flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[22px] font-bold text-[var(--text-primary)]">{t.goals}</h2>
            <p className="text-[13px] text-[var(--text-muted)] mt-0.5">
              Progress updates automatically from real recorded activity.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setTitle('');
              setError('');
              setTargetValue('300');
              setFormOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-[13px] font-semibold bg-[var(--accent)] text-[#090d06] hover:opacity-90"
          >
            <Plus className="w-4 h-4" />
            {t.add}
          </button>
        </div>

        {/* Core Daily Targets */}
        <form onSubmit={handleSaveDaily} className="space-card rounded-2xl p-5">
          <h3 className="text-[13px] font-bold text-[var(--text-primary)] mb-4">Core Daily Targets</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            <div>
              <label htmlFor="daily-study-target" className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1">
                Daily study target (min)
              </label>
              <input
                id="daily-study-target"
                type="number"
                min={10}
                max={1440}
                value={studyDraft}
                onChange={(e) => setStudyDraft(e.target.value)}
                className="w-full h-10 px-3 rounded-xl text-[13px] tabular-nums bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label htmlFor="daily-q-target" className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1">
                Daily question target
              </label>
              <input
                id="daily-q-target"
                type="number"
                min={1}
                max={5000}
                value={questionDraft}
                onChange={(e) => setQuestionDraft(e.target.value)}
                className="w-full h-10 px-3 rounded-xl text-[13px] tabular-nums bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
              />
            </div>
            <button
              type="submit"
              className="h-10 px-4 rounded-xl text-[13px] font-semibold bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[var(--accent)] hover:opacity-90"
            >
              {dailySavedMsg ? 'Saved' : t.save}
            </button>
          </div>
        </form>

        {goals.length === 0 ? (
          <div className="space-card rounded-2xl p-10 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[var(--accent)] flex items-center justify-center mx-auto mb-3">
              <Target className="w-6 h-6" />
            </div>
            <p className="text-[14px] text-[var(--text-secondary)] max-w-sm mx-auto">
              {t.emptyGoals}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {goals.map((g) => {
              const actual = computeActualValue(g);
              const pct = Math.min(100, (actual / Math.max(1, g.targetValue)) * 100);
              const achieved = actual >= g.targetValue;
              const subj = subjects.find((s) => s.id === g.subjectId);
              return (
                <div key={g.id} className="space-card rounded-2xl p-5 flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        {achieved && <CheckCircle2 className="w-4 h-4 text-[var(--accent)] shrink-0" />}
                        <h4 className="text-[15px] font-bold text-[var(--text-primary)] truncate">
                          {g.title}
                        </h4>
                      </div>
                      <div className="text-[11.5px] text-[var(--text-muted)] capitalize mt-0.5">
                        {g.period} · {g.type} {subj ? `· ${subj.name}` : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDelete(g.id)}
                      aria-label={`Delete goal ${g.title}`}
                      className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-rose-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-baseline justify-between tabular-nums">
                    <span className="text-[20px] font-bold text-[var(--text-primary)]">
                      {actual} <span className="text-[13px] font-normal text-[var(--text-muted)]">/ {g.targetValue}</span>
                    </span>
                    <span className="text-[12px] font-semibold text-[var(--accent)]">
                      {Math.round(pct)}%
                    </span>
                  </div>

                  <div className="h-[6px] rounded-full bg-[var(--bg-inset)] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: subj?.color ?? 'var(--accent)',
                      }}
                    />
                  </div>

                  {g.period === 'milestone' && (
                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onIncrementMilestone(g.id, -1)}
                        className="px-2.5 py-1 rounded-lg text-[12px] font-semibold bg-[var(--bg-inset)] text-[var(--text-secondary)]"
                      >
                        -1
                      </button>
                      <button
                        type="button"
                        onClick={() => onIncrementMilestone(g.id, 1)}
                        className="px-2.5 py-1 rounded-lg text-[12px] font-semibold bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[var(--accent)]"
                      >
                        +1
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <form
            onSubmit={handleCreateGoal}
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md rounded-2xl space-card p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[15px] font-bold text-[var(--text-primary)]">New Goal</h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                aria-label={t.close}
                className="p-1 text-[var(--text-muted)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex flex-col gap-3">
              <div>
                <label htmlFor="goal-title" className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1">
                  Title
                </label>
                <input
                  id="goal-title"
                  type="text"
                  autoFocus
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Weekly Physics Deep Work"
                  className="w-full h-10 px-3 rounded-xl text-[13px] bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="goal-period" className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1">
                    Period
                  </label>
                  <select
                    id="goal-period"
                    value={period}
                    onChange={(e) => setPeriod(e.target.value as GoalPeriod)}
                    className="w-full h-10 px-3 rounded-xl text-[13px] bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                  >
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                    <option value="milestone">Milestone (manual)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="goal-type" className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1">
                    Metric
                  </label>
                  <select
                    id="goal-type"
                    value={type}
                    onChange={(e) => setType(e.target.value as GoalItem['type'])}
                    className="w-full h-10 px-3 rounded-xl text-[13px] bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                  >
                    <option value="minutes">Minutes</option>
                    <option value="questions">Questions</option>
                    <option value="sessions">Sessions</option>
                    <option value="tasks">Tasks completed</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="goal-target" className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1">
                    Target
                  </label>
                  <input
                    id="goal-target"
                    type="number"
                    min={1}
                    value={targetValue}
                    onChange={(e) => setTargetValue(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl text-[13px] tabular-nums bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label htmlFor="goal-subject" className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1">
                    {t.subjects}
                  </label>
                  <select
                    id="goal-subject"
                    value={subjectId ?? ''}
                    onChange={(e) => setSubjectId(e.target.value || null)}
                    className="w-full h-10 px-3 rounded-xl text-[13px] bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                  >
                    <option value="">All subjects</option>
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              {error && <p className="text-[12px] text-rose-400">{error}</p>}
            </div>
            <div className="flex justify-end gap-2 mt-5 pt-3 border-t border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="px-4 py-2 rounded-xl text-[12.5px] font-medium text-[var(--text-secondary)]"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-[12.5px] font-semibold bg-[var(--accent)] text-[#090d06]"
              >
                {t.save}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

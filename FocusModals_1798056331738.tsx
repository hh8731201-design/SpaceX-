import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  ClipboardList,
  Clock,
  FileText,
  Plus,
  Search,
  Wind,
  X,
  Check,
} from 'lucide-react';
import type {
  Note,
  SessionType,
  StudySession,
  Subject,
  Task,
} from '../types/space';
import { formatCompactDuration } from '../utils/timerEngine';
import type { TranslationDict } from '../utils/i18n';

interface BreathingModalProps {
  open: boolean;
  onClose: () => void;
  t: TranslationDict;
}

export const BreathingModal: React.FC<BreathingModalProps> = ({ open, onClose, t }) => {
  const [phaseIdx, setPhaseIdx] = useState(0); // 0 inhale (4s), 1 hold (4s), 2 exhale (4s)
  const [secondsLeft, setSecondsLeft] = useState(4);
  const [cycles, setCycles] = useState(0);

  useEffect(() => {
    if (!open) {
      setPhaseIdx(0);
      setSecondsLeft(4);
      setCycles(0);
      return;
    }
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setPhaseIdx((p) => {
            const next = (p + 1) % 3;
            if (next === 0) setCycles((c) => c + 1);
            return next;
          });
          return 4;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [open]);

  if (!open) return null;

  const label = phaseIdx === 0 ? t.inhale : phaseIdx === 1 ? t.hold : t.exhale;
  const scaleClass =
    phaseIdx === 0 ? 'scale-115 opacity-100' : phaseIdx === 1 ? 'scale-115 opacity-95' : 'scale-85 opacity-70';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.breathingGuide}
        className="w-full max-w-sm rounded-3xl space-card p-6 text-center shadow-2xl"
      >
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2 text-[var(--breath-text)]">
            <Wind className="w-4 h-4" />
            <span className="text-[13px] font-semibold">{t.breathingGuide}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--bg-card-hover)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="relative h-52 flex items-center justify-center my-2">
          <div
            className={`absolute w-40 h-40 rounded-full bg-[var(--breath-bg)] border border-[var(--breath-border)] transition-transform duration-[3800ms] ease-in-out ${scaleClass}`}
          />
          <div
            className={`relative w-28 h-28 rounded-full border-2 border-[var(--breath-text)]/60 flex flex-col items-center justify-center transition-transform duration-[3800ms] ease-in-out ${scaleClass}`}
          >
            <span className="text-3xl font-bold tabular-nums text-[var(--text-primary)]">
              {secondsLeft}
            </span>
          </div>
        </div>

        <p className="text-[17px] font-semibold text-[var(--text-primary)] mt-2">{label}</p>
        <p className="text-[12px] text-[var(--text-muted)] mt-1 tabular-nums">
          4-4-4 · {cycles} {cycles === 1 ? 'cycle' : 'cycles'}
        </p>

        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full py-2.5 rounded-xl text-[13px] font-semibold bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)] transition-colors"
        >
          {t.close}
        </button>
      </div>
    </div>
  );
};

interface FocusContextModalProps {
  open: boolean;
  onClose: () => void;
  subjects: Subject[];
  tasks: Task[];
  activeSubjectId: string | null;
  activeTaskId: string | null;
  activeTopic: string;
  onApply: (subjectId: string | null, taskId: string | null, topic: string) => void;
  onQuickCreateSubject: (name: string) => void;
  t: TranslationDict;
}

export const FocusContextModal: React.FC<FocusContextModalProps> = ({
  open,
  onClose,
  subjects,
  tasks,
  activeSubjectId,
  activeTaskId,
  activeTopic,
  onApply,
  onQuickCreateSubject,
  t,
}) => {
  const [subjectId, setSubjectId] = useState<string | null>(activeSubjectId);
  const [taskId, setTaskId] = useState<string | null>(activeTaskId);
  const [topic, setTopic] = useState(activeTopic);
  const [newSubjectName, setNewSubjectName] = useState('');

  useEffect(() => {
    if (open) {
      setSubjectId(activeSubjectId);
      setTaskId(activeTaskId);
      setTopic(activeTopic);
      setNewSubjectName('');
    }
  }, [open, activeSubjectId, activeTaskId, activeTopic]);

  if (!open) return null;

  const openTasks = tasks.filter((item) => !item.completed);

  const handleQuickAdd = () => {
    const trimmed = newSubjectName.trim();
    if (!trimmed) return;
    onQuickCreateSubject(trimmed);
    setNewSubjectName('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.focusContext}
        className="w-full max-w-md rounded-2xl space-card p-5 shadow-2xl"
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-[15px] font-bold text-[var(--text-primary)]">{t.focusContext}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--bg-card-hover)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-col gap-4">
          {/* Subject selector */}
          <div>
            <label className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-2">
              {t.subjects}
            </label>
            {subjects.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSubjectId(null)}
                  className={`px-3 py-1.5 rounded-lg text-[12px] font-medium border transition-colors ${
                    subjectId === null
                      ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent)]'
                      : 'bg-[var(--bg-inset)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                  }`}
                >
                  {t.off}
                </button>
                {subjects.map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setSubjectId(sub.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium border transition-colors ${
                      subjectId === sub.id
                        ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--text-primary)]'
                        : 'bg-[var(--bg-inset)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: sub.color }} />
                    {sub.name}
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-[12px] text-[var(--text-muted)] mb-2">{t.noSubjectsYet}</p>
            )}

            <div className="flex gap-2 mt-2.5">
              <input
                type="text"
                value={newSubjectName}
                onChange={(e) => setNewSubjectName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleQuickAdd()}
                placeholder={t.addSubject}
                className="flex-1 h-9 px-3 rounded-xl text-[12.5px] bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
              />
              <button
                type="button"
                onClick={handleQuickAdd}
                className="px-3 h-9 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors inline-flex items-center gap-1 text-[12px] font-medium"
              >
                <Plus className="w-3.5 h-3.5" />
                {t.add}
              </button>
            </div>
          </div>

          {/* Topic text */}
          <div>
            <label
              htmlFor="focus-topic-input"
              className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1.5"
            >
              Topic / Chapter
            </label>
            <input
              id="focus-topic-input"
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Kinematics, Organic Synthesis, Essay Draft..."
              className="w-full h-10 px-3 rounded-xl text-[13px] bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
            />
          </div>

          {/* Optional Task link */}
          {openTasks.length > 0 && (
            <div>
              <label
                htmlFor="focus-task-select"
                className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1.5"
              >
                {t.tasks}
              </label>
              <select
                id="focus-task-select"
                value={taskId ?? ''}
                onChange={(e) => {
                  const val = e.target.value || null;
                  setTaskId(val);
                  if (val) {
                    const found = openTasks.find((item) => item.id === val);
                    if (found) {
                      if (!topic) setTopic(found.title);
                      if (!subjectId && found.subjectId) setSubjectId(found.subjectId);
                    }
                  }
                }}
                className="w-full h-10 px-3 rounded-xl text-[13px] bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
              >
                <option value="">—</option>
                {openTasks.map((task) => (
                  <option key={task.id} value={task.id}>
                    {task.title}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 mt-5 pt-3 border-t border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-[12.5px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)]"
          >
            {t.cancel}
          </button>
          <button
            type="button"
            onClick={() => {
              onApply(subjectId, taskId, topic.trim());
              onClose();
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-[12.5px] font-semibold bg-[var(--accent)] text-[#090d06] hover:opacity-90"
          >
            <Check className="w-4 h-4" />
            {t.save}
          </button>
        </div>
      </div>
    </div>
  );
};

interface LogSessionModalProps {
  open: boolean;
  onClose: () => void;
  subjects: Subject[];
  defaultSubjectId?: string | null;
  defaultDurationMinutes?: number;
  defaultTopic?: string;
  editingSession?: StudySession | null;
  onSubmit: (payload: {
    subjectId: string | null;
    topic: string;
    durationMinutes: number;
    questionsSolved: number;
    sessionType: SessionType;
    notes: string;
    dateIso: string;
  }) => void;
  t: TranslationDict;
}

export const LogSessionModal: React.FC<LogSessionModalProps> = ({
  open,
  onClose,
  subjects,
  defaultSubjectId = null,
  defaultDurationMinutes = 30,
  defaultTopic = '',
  editingSession = null,
  onSubmit,
  t,
}) => {
  const [subjectId, setSubjectId] = useState<string | null>(defaultSubjectId);
  const [topic, setTopic] = useState(defaultTopic);
  const [durationMinutes, setDurationMinutes] = useState(String(defaultDurationMinutes));
  const [questionsSolved, setQuestionsSolved] = useState('0');
  const [sessionType, setSessionType] = useState<SessionType>('focus');
  const [notes, setNotes] = useState('');
  const [dateStr, setDateStr] = useState(() => new Date().toISOString().slice(0, 10));
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingSession) {
      setSubjectId(editingSession.subjectId);
      setTopic(editingSession.topic);
      setDurationMinutes(String(Math.max(1, Math.round(editingSession.durationSeconds / 60))));
      setQuestionsSolved(String(editingSession.questionsSolved));
      setSessionType(editingSession.sessionType);
      setNotes(editingSession.notes);
      setDateStr(new Date(editingSession.endedAt).toISOString().slice(0, 10));
    } else {
      setSubjectId(defaultSubjectId);
      setTopic(defaultTopic);
      setDurationMinutes(String(Math.max(1, defaultDurationMinutes)));
      setQuestionsSolved('0');
      setSessionType('focus');
      setNotes('');
      setDateStr(new Date().toISOString().slice(0, 10));
    }
  }, [open, editingSession, defaultSubjectId, defaultDurationMinutes, defaultTopic]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const mins = Number(durationMinutes);
    const qs = Number(questionsSolved);
    if (!Number.isFinite(mins) || mins < 1 || mins > 720) {
      setError('Duration must be between 1 and 720 minutes.');
      return;
    }
    if (!Number.isFinite(qs) || qs < 0 || qs > 2000) {
      setError('Questions solved must be 0 or greater.');
      return;
    }
    if (!topic.trim() && !subjectId) {
      setError('Please enter a topic or select a subject.');
      return;
    }
    const now = new Date();
    const [y, m, d] = dateStr.split('-').map(Number);
    const targetDate = new Date(y, (m || 1) - 1, d || 1, now.getHours(), now.getMinutes(), now.getSeconds());

    onSubmit({
      subjectId,
      topic: topic.trim() || subjects.find((s) => s.id === subjectId)?.name || 'Study session',
      durationMinutes: Math.round(mins),
      questionsSolved: Math.round(qs),
      sessionType,
      notes: notes.trim(),
      dateIso: targetDate.toISOString(),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        aria-label={t.logSession}
        className="w-full max-w-md rounded-2xl space-card p-5 shadow-2xl"
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-[15px] font-bold text-[var(--text-primary)]">
            {editingSession ? t.edit : t.logSession}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--bg-card-hover)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-col gap-3">
          <div>
            <label htmlFor="log-subject" className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1">
              {t.subjects}
            </label>
            <select
              id="log-subject"
              value={subjectId ?? ''}
              onChange={(e) => setSubjectId(e.target.value || null)}
              className="w-full h-10 px-3 rounded-xl text-[13px] bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
            >
              <option value="">General</option>
              {subjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="log-topic" className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1">
              Topic
            </label>
            <input
              id="log-topic"
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Calculus problem set"
              className="w-full h-10 px-3 rounded-xl text-[13px] bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="log-mins" className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1">
                Minutes
              </label>
              <input
                id="log-mins"
                type="number"
                min={1}
                max={720}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                className="w-full h-10 px-3 rounded-xl text-[13px] tabular-nums bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label htmlFor="log-questions" className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1">
                Questions Solved
              </label>
              <input
                id="log-questions"
                type="number"
                min={0}
                max={2000}
                value={questionsSolved}
                onChange={(e) => setQuestionsSolved(e.target.value)}
                className="w-full h-10 px-3 rounded-xl text-[13px] tabular-nums bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="log-type" className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1">
                Type
              </label>
              <select
                id="log-type"
                value={sessionType}
                onChange={(e) => setSessionType(e.target.value as SessionType)}
                className="w-full h-10 px-3 rounded-xl text-[13px] bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
              >
                <option value="focus">Focus</option>
                <option value="practice">Practice</option>
                <option value="review">Review</option>
                <option value="reading">Reading</option>
              </select>
            </div>
            <div>
              <label htmlFor="log-date" className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1">
                Date
              </label>
              <input
                id="log-date"
                type="date"
                value={dateStr}
                onChange={(e) => setDateStr(e.target.value)}
                className="w-full h-10 px-3 rounded-xl text-[13px] bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="log-notes" className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1">
              Notes
            </label>
            <textarea
              id="log-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional summary..."
              className="w-full px-3 py-2 rounded-xl text-[13px] bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-primary)] resize-none"
            />
          </div>

          {error && <p className="text-[12px] text-rose-400 font-medium">{error}</p>}
        </div>

        <div className="flex items-center justify-end gap-2 mt-5 pt-3 border-t border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-[12.5px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)]"
          >
            {t.cancel}
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl text-[12.5px] font-semibold bg-[var(--accent)] text-[#090d06] hover:opacity-90"
          >
            {t.save}
          </button>
        </div>
      </form>
    </div>
  );
};

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
  subjects: Subject[];
  tasks: Task[];
  notes: Note[];
  sessions: StudySession[];
  onNavigate: (page: 'subjects' | 'tasks' | 'notes' | 'sessions') => void;
  t: TranslationDict;
}

export const SearchModal: React.FC<SearchModalProps> = ({
  open,
  onClose,
  subjects,
  tasks,
  notes,
  sessions,
  onNavigate,
  t,
}) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (open) setQuery('');
  }, [open]);

  if (!open) return null;

  const q = query.trim().toLowerCase();
  const matchSubjects = q ? subjects.filter((s) => s.name.toLowerCase().includes(q)) : subjects.slice(0, 3);
  const matchTasks = q ? tasks.filter((item) => item.title.toLowerCase().includes(q)) : tasks.slice(0, 4);
  const matchNotes = q
    ? notes.filter((n) => n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q))
    : notes.slice(0, 3);
  const matchSessions = q ? sessions.filter((s) => s.topic.toLowerCase().includes(q)) : sessions.slice(0, 3);

  const totalMatches =
    matchSubjects.length + matchTasks.length + matchNotes.length + matchSessions.length;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] p-4 bg-black/70 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search"
        className="w-full max-w-lg rounded-2xl space-card overflow-hidden shadow-2xl"
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-[var(--border-subtle)]">
          <Search className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="flex-1 bg-transparent text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[380px] overflow-y-auto p-3 flex flex-col gap-3">
          {totalMatches === 0 ? (
            <p className="py-8 text-center text-[13px] text-[var(--text-muted)]">{t.searchEmpty}</p>
          ) : (
            <>
              {matchSubjects.length > 0 && (
                <div>
                  <div className="px-2 pb-1 text-[10.5px] font-semibold tracking-wider text-[var(--text-muted)]">
                    {t.subjects}
                  </div>
                  {matchSubjects.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        onNavigate('subjects');
                        onClose();
                      }}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-[var(--bg-card-hover)] text-start text-[13px] text-[var(--text-primary)]"
                    >
                      <BookOpen className="w-4 h-4 text-[var(--accent)]" />
                      <span className="truncate">{s.name}</span>
                    </button>
                  ))}
                </div>
              )}

              {matchTasks.length > 0 && (
                <div>
                  <div className="px-2 pb-1 text-[10.5px] font-semibold tracking-wider text-[var(--text-muted)]">
                    {t.tasks}
                  </div>
                  {matchTasks.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onNavigate('tasks');
                        onClose();
                      }}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-[var(--bg-card-hover)] text-start text-[13px] text-[var(--text-primary)]"
                    >
                      <ClipboardList className="w-4 h-4 text-[var(--text-muted)]" />
                      <span className={`truncate ${item.completed ? 'line-through text-[var(--text-muted)]' : ''}`}>
                        {item.title}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {matchNotes.length > 0 && (
                <div>
                  <div className="px-2 pb-1 text-[10.5px] font-semibold tracking-wider text-[var(--text-muted)]">
                    {t.notes}
                  </div>
                  {matchNotes.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        onNavigate('notes');
                        onClose();
                      }}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-[var(--bg-card-hover)] text-start text-[13px] text-[var(--text-primary)]"
                    >
                      <FileText className="w-4 h-4 text-[var(--text-muted)]" />
                      <span className="truncate">{n.title}</span>
                    </button>
                  ))}
                </div>
              )}

              {matchSessions.length > 0 && (
                <div>
                  <div className="px-2 pb-1 text-[10.5px] font-semibold tracking-wider text-[var(--text-muted)]">
                    {t.sessions}
                  </div>
                  {matchSessions.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        onNavigate('sessions');
                        onClose();
                      }}
                      className="w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl hover:bg-[var(--bg-card-hover)] text-start text-[13px] text-[var(--text-primary)]"
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Clock className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                        <span className="truncate">{s.topic}</span>
                      </span>
                      <span className="text-[11px] font-mono-tabular text-[var(--text-muted)] shrink-0">
                        {formatCompactDuration(s.durationSeconds)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

interface ConfirmModalProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  danger?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel,
  danger = true,
  onConfirm,
  onClose,
}) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-sm rounded-2xl space-card p-5 shadow-2xl"
      >
        <h3 className="text-[15px] font-bold text-[var(--text-primary)]">{title}</h3>
        <p className="text-[13px] text-[var(--text-secondary)] mt-2">{message}</p>
        <div className="flex justify-end gap-2 mt-5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-[12.5px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)]"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={`px-4 py-2 rounded-xl text-[12.5px] font-semibold ${
              danger
                ? 'bg-rose-500 text-white hover:bg-rose-600'
                : 'bg-[var(--accent)] text-[#090d06] hover:opacity-90'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

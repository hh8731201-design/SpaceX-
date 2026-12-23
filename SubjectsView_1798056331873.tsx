import React, { useState } from 'react';
import { BookOpen, Pencil, Play, Plus, Trash2, X } from 'lucide-react';
import type { Subject } from '../types/space';
import type { SubjectProgressItem } from '../utils/analytics';
import type { TranslationDict } from '../utils/i18n';
import { formatCompactDuration } from '../utils/timerEngine';
import { ConfirmModal } from './FocusModals';

const SUBJECT_COLORS = [
  '#9fe03a',
  '#3b82f6',
  '#a855f7',
  '#f59e0b',
  '#ec4899',
  '#14b8a6',
  '#f97316',
  '#06b6d4',
];

interface SubjectsViewProps {
  subjectProgress: SubjectProgressItem[];
  onCreate: (subject: Omit<Subject, 'id' | 'createdAt'>) => void;
  onUpdate: (id: string, patch: Partial<Omit<Subject, 'id' | 'createdAt'>>) => void;
  onDelete: (id: string) => void;
  onFocusSubject: (id: string) => void;
  t: TranslationDict;
}

export const SubjectsView: React.FC<SubjectsViewProps> = ({
  subjectProgress,
  onCreate,
  onUpdate,
  onDelete,
  onFocusSubject,
  t,
}) => {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Subject | null>(null);
  const [name, setName] = useState('');
  const [color, setColor] = useState(SUBJECT_COLORS[0]);
  const [targetMins, setTargetMins] = useState('60');
  const [targetQuestions, setTargetQuestions] = useState('20');
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Subject | null>(null);

  const openNew = () => {
    setEditing(null);
    setName('');
    setColor(SUBJECT_COLORS[subjectProgress.length % SUBJECT_COLORS.length]);
    setTargetMins('60');
    setTargetQuestions('20');
    setError('');
    setFormOpen(true);
  };

  const openEdit = (sub: Subject) => {
    setEditing(sub);
    setName(sub.name);
    setColor(sub.color);
    setTargetMins(String(sub.targetMinutesDaily));
    setTargetQuestions(String(sub.targetQuestionsDaily));
    setError('');
    setFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Subject name is required.');
      return;
    }
    const mins = Math.max(0, Math.round(Number(targetMins) || 0));
    const qs = Math.max(0, Math.round(Number(targetQuestions) || 0));
    if (editing) {
      onUpdate(editing.id, { name: trimmed, color, targetMinutesDaily: mins, targetQuestionsDaily: qs });
    } else {
      onCreate({ name: trimmed, color, targetMinutesDaily: mins, targetQuestionsDaily: qs });
    }
    setFormOpen(false);
  };

  return (
    <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-8">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div>
            <h2 className="text-[22px] font-bold text-[var(--text-primary)]">{t.subjects}</h2>
            <p className="text-[13px] text-[var(--text-muted)] mt-0.5 tabular-nums">
              {subjectProgress.length} {subjectProgress.length === 1 ? 'subject' : 'subjects'}
            </p>
          </div>
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-[13px] font-semibold bg-[var(--accent)] text-[#090d06] hover:opacity-90 transition-opacity"
          >
            <Plus className="w-4 h-4" />
            {t.addSubject}
          </button>
        </div>

        {subjectProgress.length === 0 ? (
          <div className="space-card rounded-2xl p-10 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[var(--accent)] flex items-center justify-center mx-auto mb-3">
              <BookOpen className="w-6 h-6" />
            </div>
            <p className="text-[14px] text-[var(--text-secondary)] max-w-sm mx-auto">
              {t.noSubjectsYet}
            </p>
            <button
              type="button"
              onClick={openNew}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-[13px] font-semibold bg-[var(--accent)] text-[#090d06]"
            >
              <Plus className="w-4 h-4" />
              {t.addSubject}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {subjectProgress.map((item) => {
              const { subject } = item;
              return (
                <div
                  key={subject.id}
                  className="space-card rounded-2xl p-5 flex flex-col gap-4 hover:bg-[var(--bg-card-hover)] transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-3.5 h-3.5 rounded-full shrink-0"
                        style={{ backgroundColor: subject.color }}
                      />
                      <h3 className="text-[16px] font-bold text-[var(--text-primary)] truncate">
                        {subject.name}
                      </h3>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEdit(subject)}
                        aria-label={`Edit ${subject.name}`}
                        className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-inset)]"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(subject)}
                        aria-label={`Delete ${subject.name}`}
                        className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-rose-400 hover:bg-[var(--bg-inset)]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-[12px]">
                    <div className="space-inset rounded-xl p-2.5">
                      <div className="text-[var(--text-muted)]">Total Time</div>
                      <div className="text-[15px] font-bold text-[var(--text-primary)] tabular-nums mt-0.5">
                        {formatCompactDuration(item.totalSeconds)}
                      </div>
                    </div>
                    <div className="space-inset rounded-xl p-2.5">
                      <div className="text-[var(--text-muted)]">Sessions</div>
                      <div className="text-[15px] font-bold text-[var(--text-primary)] tabular-nums mt-0.5">
                        {item.sessionCount}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <div>
                      <div className="flex justify-between text-[11px] mb-1 tabular-nums">
                        <span className="text-[var(--text-muted)]">Today time</span>
                        <span className="text-[var(--text-primary)] font-medium">
                          {formatCompactDuration(item.todaySeconds)} / {subject.targetMinutesDaily}m
                        </span>
                      </div>
                      <div className="h-[5px] rounded-full bg-[var(--bg-inset)] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{ width: `${item.timeProgressPct}%`, backgroundColor: subject.color }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-[11px] mb-1 tabular-nums">
                        <span className="text-[var(--text-muted)]">Today questions</span>
                        <span className="text-[var(--text-primary)] font-medium">
                          {item.todayQuestions} / {subject.targetQuestionsDaily}
                        </span>
                      </div>
                      <div className="h-[5px] rounded-full bg-[var(--bg-inset)] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{ width: `${item.questionProgressPct}%`, backgroundColor: subject.color }}
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onFocusSubject(subject.id)}
                    className="mt-auto w-full py-2 rounded-xl text-[12.5px] font-semibold bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-border)] hover:text-[var(--accent)] inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    {t.nav.dashboard}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add/Edit Subject Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <form
            onSubmit={handleSubmit}
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md rounded-2xl space-card p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[15px] font-bold text-[var(--text-primary)]">
                {editing ? t.edit : t.addSubject}
              </h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                aria-label={t.close}
                className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-3.5">
              <div>
                <label htmlFor="sub-name" className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1">
                  Name
                </label>
                <input
                  id="sub-name"
                  type="text"
                  autoFocus
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Physics, Biology, Arabic Literature"
                  className="w-full h-10 px-3 rounded-xl text-[13px] bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                />
              </div>

              <div>
                <span className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1.5">
                  Color
                </span>
                <div className="flex flex-wrap gap-2">
                  {SUBJECT_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      aria-label={`Color ${c}`}
                      className={`w-7 h-7 rounded-full transition-transform ${
                        color === c ? 'ring-2 ring-white ring-offset-2 ring-offset-[var(--bg-card)] scale-110' : ''
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="sub-mins" className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1">
                    Daily goal (min)
                  </label>
                  <input
                    id="sub-mins"
                    type="number"
                    min={0}
                    max={1440}
                    value={targetMins}
                    onChange={(e) => setTargetMins(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl text-[13px] tabular-nums bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label htmlFor="sub-qs" className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1">
                    Daily questions
                  </label>
                  <input
                    id="sub-qs"
                    type="number"
                    min={0}
                    max={2000}
                    value={targetQuestions}
                    onChange={(e) => setTargetQuestions(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl text-[13px] tabular-nums bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                  />
                </div>
              </div>

              {error && <p className="text-[12px] text-rose-400">{error}</p>}
            </div>

            <div className="flex justify-end gap-2 mt-5 pt-3 border-t border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="px-4 py-2 rounded-xl text-[12.5px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)]"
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

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.name ?? ''}?`}
        message="This removes the subject from your list. Existing study sessions will remain in your history."
        confirmLabel={t.delete}
        cancelLabel={t.cancel}
        onConfirm={() => {
          if (deleteTarget) onDelete(deleteTarget.id);
        }}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
};

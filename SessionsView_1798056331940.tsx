import React, { useState } from 'react';
import { Clock, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import type { StudySession, Subject } from '../types/space';
import type { TranslationDict } from '../utils/i18n';
import { formatCompactDuration, formatHeroDuration } from '../utils/timerEngine';
import { ConfirmModal } from './FocusModals';

interface SessionsViewProps {
  sessions: StudySession[];
  subjects: Subject[];
  onOpenNew: () => void;
  onEdit: (session: StudySession) => void;
  onDelete: (id: string) => void;
  onFinishActive?: () => void;
  t: TranslationDict;
}

export const SessionsView: React.FC<SessionsViewProps> = ({
  sessions,
  subjects,
  onOpenNew,
  onEdit,
  onDelete,
  onFinishActive,
  t,
}) => {
  const [query, setQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [deleteTarget, setDeleteTarget] = useState<StudySession | null>(null);

  const sorted = [...sessions].sort((a, b) => {
    if (a.isActive && !b.isActive) return -1;
    if (!a.isActive && b.isActive) return 1;
    return new Date(b.endedAt).getTime() - new Date(a.endedAt).getTime();
  });

  const filtered = sorted.filter((s) => {
    if (subjectFilter !== 'all' && s.subjectId !== subjectFilter) return false;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      const subj = subjects.find((x) => x.id === s.subjectId);
      return (
        s.topic.toLowerCase().includes(q) ||
        s.notes.toLowerCase().includes(q) ||
        (subj?.name.toLowerCase().includes(q) ?? false)
      );
    }
    return true;
  });

  const totalSeconds = filtered.reduce((acc, s) => acc + s.durationSeconds, 0);
  const totalQuestions = filtered.reduce((acc, s) => acc + s.questionsSolved, 0);

  return (
    <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-8">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-[22px] font-bold text-[var(--text-primary)]">{t.sessions}</h2>
            <p className="text-[13px] text-[var(--text-muted)] mt-0.5 tabular-nums">
              {filtered.length} sessions · {formatCompactDuration(totalSeconds)} · {totalQuestions} questions
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenNew}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-[13px] font-semibold bg-[var(--accent)] text-[#090d06] hover:opacity-90"
          >
            <Plus className="w-4 h-4" />
            {t.logSession}
          </button>
        </div>

        <div className="flex flex-wrap gap-2.5 mb-5">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute top-1/2 -translate-y-1/2 start-3" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search sessions..."
              className="w-full h-10 ps-9 pe-3 rounded-xl text-[13px] bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
            />
          </div>
          {subjects.length > 0 && (
            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              aria-label="Filter by subject"
              className="h-10 px-3 rounded-xl text-[12.5px] bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
            >
              <option value="all">All subjects</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          )}
        </div>

        {filtered.length === 0 ? (
          <div className="space-card rounded-2xl p-10 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[var(--accent)] flex items-center justify-center mx-auto mb-3">
              <Clock className="w-6 h-6" />
            </div>
            <p className="text-[14px] text-[var(--text-secondary)] max-w-sm mx-auto">
              {sessions.length === 0 ? t.noSessionsYet : t.searchEmpty}
            </p>
          </div>
        ) : (
          <div className="space-card rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-start text-[13px]">
                <thead className="border-b border-[var(--border-subtle)] text-[11px] font-semibold tracking-wider text-[var(--text-muted)]">
                  <tr>
                    <th className="text-start py-3 px-4">Topic</th>
                    <th className="text-start py-3 px-4">Subject</th>
                    <th className="text-start py-3 px-4">Type</th>
                    <th className="text-end py-3 px-4">Duration</th>
                    <th className="text-end py-3 px-4">Questions</th>
                    <th className="text-start py-3 px-4">Date</th>
                    <th className="text-end py-3 px-4">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {filtered.map((sess) => {
                    const subj = subjects.find((x) => x.id === sess.subjectId);
                    return (
                      <tr
                        key={sess.id}
                        className={`hover:bg-[var(--bg-card-hover)] transition-colors ${
                          sess.isActive ? 'bg-[var(--accent-soft)]/35' : ''
                        }`}
                      >
                        <td className="py-3 px-4 font-medium text-[var(--text-primary)] max-w-[240px]">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="truncate">{sess.topic || 'Focus session'}</span>
                            {sess.isActive && (
                              <span
                                className={`inline-flex items-center gap-1 text-[9.5px] font-bold tracking-wider uppercase shrink-0 ${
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
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-[var(--text-secondary)] whitespace-nowrap">
                          {subj ? (
                            <span className="inline-flex items-center gap-1.5">
                              <span
                                className="w-2 h-2 rounded-full"
                                style={{ backgroundColor: subj.color }}
                              />
                              {subj.name}
                            </span>
                          ) : (
                            'General'
                          )}
                        </td>
                        <td className="py-3 px-4 text-[var(--text-muted)] capitalize">
                          {sess.sessionType}
                        </td>
                        <td className="py-3 px-4 text-end font-mono-tabular text-[var(--text-primary)] whitespace-nowrap">
                          {formatHeroDuration(sess.durationSeconds)}
                        </td>
                        <td className="py-3 px-4 text-end font-mono-tabular text-[var(--text-secondary)]">
                          {sess.questionsSolved}
                        </td>
                        <td className="py-3 px-4 text-[var(--text-muted)] tabular-nums whitespace-nowrap">
                          {sess.isActive ? 'Now' : new Date(sess.endedAt).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-4 text-end whitespace-nowrap">
                          {sess.isActive ? (
                            onFinishActive && (
                              <button
                                type="button"
                                onClick={onFinishActive}
                                className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[var(--accent)] hover:opacity-90"
                              >
                                Finish & Save
                              </button>
                            )
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => onEdit(sess)}
                                aria-label={`Edit session ${sess.topic}`}
                                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-inset)]"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(sess)}
                                aria-label={`Delete session ${sess.topic}`}
                                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-rose-400 hover:bg-[var(--bg-inset)]"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete study session?"
        message="Analytics and streaks will be recalculated immediately without this session."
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

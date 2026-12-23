import React, { useState } from 'react';
import { FileText, Pin, Plus, Search, Trash2 } from 'lucide-react';
import type { Note, Subject } from '../types/space';
import type { TranslationDict } from '../utils/i18n';

interface NotesViewProps {
  notes: Note[];
  subjects: Subject[];
  onCreate: (note: Omit<Note, 'id' | 'createdAt' | 'updatedAt'>) => string;
  onUpdate: (id: string, patch: Partial<Note>) => void;
  onDelete: (id: string) => void;
  t: TranslationDict;
}

export const NotesView: React.FC<NotesViewProps> = ({
  notes,
  subjects,
  onCreate,
  onUpdate,
  onDelete,
  t,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(notes[0]?.id ?? null);
  const [query, setQuery] = useState('');

  const filtered = [...notes]
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt))
    .filter((n) => {
      if (!query.trim()) return true;
      const q = query.trim().toLowerCase();
      return (
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        n.tags.some((tag) => tag.toLowerCase().includes(q))
      );
    });

  const activeNote = notes.find((n) => n.id === selectedId) ?? filtered[0] ?? null;

  const handleNew = () => {
    const id = onCreate({
      title: 'Untitled note',
      content: '',
      subjectId: null,
      tags: [],
      pinned: false,
    });
    setSelectedId(id);
  };

  return (
    <div className="flex-1 min-h-0 overflow-hidden px-4 sm:px-6 lg:px-8 py-5 pb-20 md:pb-6">
      <div className="max-w-6xl mx-auto h-full flex flex-col">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4 shrink-0">
          <h2 className="text-[22px] font-bold text-[var(--text-primary)]">{t.notes}</h2>
          <button
            type="button"
            onClick={handleNew}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-[13px] font-semibold bg-[var(--accent)] text-[#090d06] hover:opacity-90"
          >
            <Plus className="w-4 h-4" />
            {t.add}
          </button>
        </div>

        {notes.length === 0 ? (
          <div className="space-card rounded-2xl p-10 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[var(--accent)] flex items-center justify-center mx-auto mb-3">
              <FileText className="w-6 h-6" />
            </div>
            <p className="text-[14px] text-[var(--text-secondary)] max-w-sm mx-auto">
              {t.emptyNotes}
            </p>
            <button
              type="button"
              onClick={handleNew}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-[13px] font-semibold bg-[var(--accent)] text-[#090d06]"
            >
              <Plus className="w-4 h-4" />
              New Note
            </button>
          </div>
        ) : (
          <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-[280px_minmax(0,1fr)] gap-4">
            {/* List column */}
            <div className="space-card rounded-2xl p-3 flex flex-col min-h-0 max-h-[260px] md:max-h-none">
              <div className="relative mb-2.5 shrink-0">
                <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute top-1/2 -translate-y-1/2 start-3" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search notes..."
                  className="w-full h-9 ps-8 pe-3 rounded-xl text-[12.5px] bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                />
              </div>
              <div className="flex-1 overflow-y-auto flex flex-col gap-1.5">
                {filtered.map((n) => {
                  const active = activeNote?.id === n.id;
                  const subj = subjects.find((s) => s.id === n.subjectId);
                  return (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => setSelectedId(n.id)}
                      className={`text-start p-3 rounded-xl border transition-colors ${
                        active
                          ? 'bg-[var(--accent-soft)] border-[var(--accent-border)]'
                          : 'bg-transparent border-transparent hover:bg-[var(--bg-card-hover)]'
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        {n.pinned && <Pin className="w-3 h-3 text-[var(--accent)] shrink-0" />}
                        <span className="text-[13px] font-semibold text-[var(--text-primary)] truncate">
                          {n.title || 'Untitled'}
                        </span>
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)] truncate mt-0.5">
                        {subj ? `${subj.name} · ` : ''}
                        {n.content.slice(0, 60) || 'Empty note'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Editor column */}
            {activeNote && (
              <div className="space-card rounded-2xl p-4 sm:p-5 flex flex-col min-h-0">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)] shrink-0">
                  <input
                    type="text"
                    value={activeNote.title}
                    onChange={(e) => onUpdate(activeNote.id, { title: e.target.value })}
                    aria-label="Note title"
                    placeholder="Note title..."
                    className="flex-1 min-w-[160px] bg-transparent text-[18px] font-bold text-[var(--text-primary)] focus:outline-none"
                  />
                  <div className="flex items-center gap-1.5">
                    <select
                      value={activeNote.subjectId ?? ''}
                      onChange={(e) => onUpdate(activeNote.id, { subjectId: e.target.value || null })}
                      aria-label="Note subject"
                      className="h-8 px-2.5 rounded-lg text-[12px] bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                    >
                      <option value="">General</option>
                      {subjects.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => onUpdate(activeNote.id, { pinned: !activeNote.pinned })}
                      aria-label={activeNote.pinned ? 'Unpin note' : 'Pin note'}
                      className={`w-8 h-8 rounded-lg flex items-center justify-center border transition-colors ${
                        activeNote.pinned
                          ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent)]'
                          : 'bg-[var(--bg-inset)] border-[var(--border-subtle)] text-[var(--text-muted)]'
                      }`}
                    >
                      <Pin className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onDelete(activeNote.id);
                        setSelectedId(null);
                      }}
                      aria-label="Delete note"
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-rose-400 hover:bg-[var(--bg-inset)]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <textarea
                  value={activeNote.content}
                  onChange={(e) => onUpdate(activeNote.id, { content: e.target.value })}
                  placeholder="Write your study notes, formulas, summaries, or key takeaways..."
                  className="flex-1 min-h-[220px] w-full bg-transparent pt-3.5 text-[14px] leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] resize-none focus:outline-none"
                />

                <div className="pt-2.5 border-t border-[var(--border-subtle)] flex items-center justify-between text-[11px] text-[var(--text-muted)] shrink-0">
                  <span className="tabular-nums">
                    {activeNote.content.trim()
                      ? activeNote.content.trim().split(/\s+/).length
                      : 0}{' '}
                    words
                  </span>
                  <span className="tabular-nums">
                    Updated {new Date(activeNote.updatedAt).toLocaleString()}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

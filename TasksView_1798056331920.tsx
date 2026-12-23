import React, { useState } from 'react';
import {
  Check,
  ClipboardList,
  Pencil,
  Play,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { Subject, Task, TaskPriority } from '../types/space';
import type { TranslationDict } from '../utils/i18n';

interface TasksViewProps {
  tasks: Task[];
  subjects: Subject[];
  onCreate: (task: Omit<Task, 'id' | 'createdAt' | 'completedAt' | 'completed'>) => void;
  onUpdate: (id: string, patch: Partial<Task>) => void;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onFocusTask: (task: Task) => void;
  t: TranslationDict;
}

export const TasksView: React.FC<TasksViewProps> = ({
  tasks,
  subjects,
  onCreate,
  onUpdate,
  onToggle,
  onDelete,
  onFocusTask,
  t,
}) => {
  const [filter, setFilter] = useState<'all' | 'active' | 'done'>('all');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState<string | null>(null);
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueDate, setDueDate] = useState('');
  const [estPomodoros, setEstPomodoros] = useState('1');
  const [error, setError] = useState('');

  const openNew = () => {
    setEditing(null);
    setTitle('');
    setSubjectId(null);
    setPriority('medium');
    setDueDate('');
    setEstPomodoros('1');
    setError('');
    setFormOpen(true);
  };

  const openEdit = (task: Task) => {
    setEditing(task);
    setTitle(task.title);
    setSubjectId(task.subjectId);
    setPriority(task.priority);
    setDueDate(task.dueDate ?? '');
    setEstPomodoros(String(task.estimatedPomodoros));
    setError('');
    setFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Task title is required.');
      return;
    }
    const poms = Math.max(1, Math.min(20, Math.round(Number(estPomodoros) || 1)));
    if (editing) {
      onUpdate(editing.id, {
        title: title.trim(),
        subjectId,
        priority,
        dueDate: dueDate || null,
        estimatedPomodoros: poms,
      });
    } else {
      onCreate({
        title: title.trim(),
        subjectId,
        priority,
        dueDate: dueDate || null,
        estimatedPomodoros: poms,
      });
    }
    setFormOpen(false);
  };

  const filtered = tasks
    .filter((item) => {
      if (filter === 'active' && item.completed) return false;
      if (filter === 'done' && !item.completed) return false;
      if (subjectFilter !== 'all' && item.subjectId !== subjectFilter) return false;
      if (query.trim() && !item.title.toLowerCase().includes(query.trim().toLowerCase())) return false;
      return true;
    })
    .sort((a, b) => Number(a.completed) - Number(b.completed));

  return (
    <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-[22px] font-bold text-[var(--text-primary)]">{t.tasks}</h2>
            <p className="text-[13px] text-[var(--text-muted)] mt-0.5 tabular-nums">
              {tasks.filter((x) => x.completed).length} / {tasks.length} completed
            </p>
          </div>
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-[13px] font-semibold bg-[var(--accent)] text-[#090d06] hover:opacity-90"
          >
            <Plus className="w-4 h-4" />
            {t.add}
          </button>
        </div>

        {/* Search & filters */}
        <div className="flex flex-wrap items-center gap-2.5 mb-5">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute top-1/2 -translate-y-1/2 start-3" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter tasks..."
              className="w-full h-10 ps-9 pe-3 rounded-xl text-[13px] bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-border)]"
            />
          </div>

          <div className="inline-flex p-1 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)]">
            {(['all', 'active', 'done'] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold capitalize transition-colors ${
                  filter === key
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {key}
              </button>
            ))}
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
              <ClipboardList className="w-6 h-6" />
            </div>
            <p className="text-[14px] text-[var(--text-secondary)] max-w-sm mx-auto">
              {tasks.length === 0 ? t.emptyTasks : t.searchEmpty}
            </p>
          </div>
        ) : (
          <div className="space-card rounded-2xl divide-y divide-[var(--border-subtle)] overflow-hidden">
            {filtered.map((task) => {
              const subj = subjects.find((s) => s.id === task.subjectId);
              const priorityLabel =
                task.priority === 'high' ? 'High' : task.priority === 'medium' ? 'Medium' : 'Low';
              const priorityClass =
                task.priority === 'high'
                  ? 'text-rose-400'
                  : task.priority === 'medium'
                    ? 'text-amber-400'
                    : 'text-[var(--text-muted)]';

              return (
                <div
                  key={task.id}
                  className="flex items-center gap-3 px-4 py-3.5 hover:bg-[var(--bg-card-hover)] transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onToggle(task.id)}
                    aria-label={task.completed ? `Mark '${task.title}' incomplete` : `Complete '${task.title}'`}
                    className={`w-5 h-5 rounded-md flex items-center justify-center border shrink-0 transition-colors ${
                      task.completed
                        ? 'bg-[var(--accent)] border-[var(--accent)] text-[#090d06]'
                        : 'border-[var(--border-strong)] hover:border-[var(--accent)]'
                    }`}
                  >
                    {task.completed && <Check className="w-3.5 h-3.5" />}
                  </button>

                  <div className="flex-1 min-w-0">
                    <div
                      className={`text-[14px] font-medium truncate ${
                        task.completed
                          ? 'line-through text-[var(--text-muted)]'
                          : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {task.title}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] text-[var(--text-muted)] mt-0.5">
                      {subj && (
                        <span className="inline-flex items-center gap-1">
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: subj.color }}
                          />
                          {subj.name}
                        </span>
                      )}
                      {subj && <span>·</span>}
                      <span className={priorityClass}>{priorityLabel}</span>
                      <span>·</span>
                      <span className="tabular-nums">{task.estimatedPomodoros} pom</span>
                      {task.dueDate && (
                        <>
                          <span>·</span>
                          <span className="tabular-nums">{task.dueDate}</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {!task.completed && (
                      <button
                        type="button"
                        onClick={() => onFocusTask(task)}
                        title="Focus on this task"
                        aria-label={`Focus on '${task.title}'`}
                        className="p-2 rounded-lg text-[var(--accent)] hover:bg-[var(--accent-soft)] transition-colors"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openEdit(task)}
                      aria-label={`Edit '${task.title}'`}
                      className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-inset)]"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(task.id)}
                      aria-label={`Delete '${task.title}'`}
                      className="p-2 rounded-lg text-[var(--text-muted)] hover:text-rose-400 hover:bg-[var(--bg-inset)]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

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
                {editing ? t.edit : 'New Task'}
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

            <div className="flex flex-col gap-3">
              <div>
                <label htmlFor="task-title" className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1">
                  Title
                </label>
                <input
                  id="task-title"
                  type="text"
                  autoFocus
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Complete Chapter 4 exercises"
                  className="w-full h-10 px-3 rounded-xl text-[13px] bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="task-subject" className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1">
                    {t.subjects}
                  </label>
                  <select
                    id="task-subject"
                    value={subjectId ?? ''}
                    onChange={(e) => setSubjectId(e.target.value || null)}
                    className="w-full h-10 px-3 rounded-xl text-[13px] bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                  >
                    <option value="">None</option>
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="task-priority" className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1">
                    Priority
                  </label>
                  <select
                    id="task-priority"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as TaskPriority)}
                    className="w-full h-10 px-3 rounded-xl text-[13px] bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="task-due" className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1">
                    Due Date
                  </label>
                  <input
                    id="task-due"
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl text-[13px] bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label htmlFor="task-poms" className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1">
                    Pomodoros
                  </label>
                  <input
                    id="task-poms"
                    type="number"
                    min={1}
                    max={20}
                    value={estPomodoros}
                    onChange={(e) => setEstPomodoros(e.target.value)}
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
    </div>
  );
};

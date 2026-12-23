import React, { useState } from 'react';
import { CalendarDays, Check, Play, Plus, Trash2, X } from 'lucide-react';
import type { ScheduleBlock, Subject } from '../types/space';
import { toLocalDateKey } from '../utils/analytics';
import type { TranslationDict } from '../utils/i18n';

const DAY_NAMES_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_NAMES_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

interface ScheduleViewProps {
  schedules: ScheduleBlock[];
  subjects: Subject[];
  isRtl: boolean;
  onCreate: (block: Omit<ScheduleBlock, 'id' | 'createdAt' | 'completedDates'>) => void;
  onToggleDoneToday: (id: string) => void;
  onDelete: (id: string) => void;
  onStartBlock: (block: ScheduleBlock) => void;
  t: TranslationDict;
}

export const ScheduleView: React.FC<ScheduleViewProps> = ({
  schedules,
  subjects,
  isRtl,
  onCreate,
  onToggleDoneToday,
  onDelete,
  onStartBlock,
  t,
}) => {
  const dayNames = isRtl ? DAY_NAMES_AR : DAY_NAMES_EN;
  const todayIdx = new Date().getDay();
  const todayKey = toLocalDateKey(new Date());

  const [selectedDay, setSelectedDay] = useState<number>(todayIdx);
  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState<string | null>(null);
  const [dayOfWeek, setDayOfWeek] = useState<number>(todayIdx);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:30');
  const [error, setError] = useState('');

  const openNew = () => {
    setTitle('');
    setSubjectId(null);
    setDayOfWeek(selectedDay);
    setStartTime('09:00');
    setEndTime('10:30');
    setError('');
    setFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Block title is required.');
      return;
    }
    if (startTime >= endTime) {
      setError('End time must be after start time.');
      return;
    }
    onCreate({ title: title.trim(), subjectId, dayOfWeek, startTime, endTime });
    setSelectedDay(dayOfWeek);
    setFormOpen(false);
  };

  const blocksForDay = schedules
    .filter((b) => b.dayOfWeek === selectedDay)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  return (
    <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-[22px] font-bold text-[var(--text-primary)]">{t.schedule}</h2>
            <p className="text-[13px] text-[var(--text-muted)] mt-0.5 tabular-nums">
              {schedules.length} planned {schedules.length === 1 ? 'block' : 'blocks'}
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

        {/* Day switcher */}
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2 mb-5">
          {dayNames.map((name, idx) => {
            const count = schedules.filter((b) => b.dayOfWeek === idx).length;
            const active = selectedDay === idx;
            const isToday = idx === todayIdx;
            return (
              <button
                key={name}
                type="button"
                onClick={() => setSelectedDay(idx)}
                className={`flex flex-col items-center justify-center rounded-xl py-2.5 px-1 border transition-colors ${
                  active
                    ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent)]'
                    : 'space-card text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span className="text-[11.5px] font-semibold truncate max-w-full">{name}</span>
                <span className="text-[10.5px] tabular-nums text-[var(--text-muted)] mt-0.5">
                  {count > 0 ? count : isToday ? '•' : '—'}
                </span>
              </button>
            );
          })}
        </div>

        {blocksForDay.length === 0 ? (
          <div className="space-card rounded-2xl p-10 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[var(--accent)] flex items-center justify-center mx-auto mb-3">
              <CalendarDays className="w-6 h-6" />
            </div>
            <p className="text-[14px] text-[var(--text-secondary)] max-w-sm mx-auto">
              {t.emptySchedules}
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {blocksForDay.map((block) => {
              const subj = subjects.find((s) => s.id === block.subjectId);
              const doneToday = block.completedDates.includes(todayKey);
              return (
                <div
                  key={block.id}
                  className="space-card rounded-2xl p-4 flex items-center gap-4"
                >
                  <div className="text-center shrink-0 w-[64px] font-mono-tabular">
                    <div className="text-[13px] font-bold text-[var(--text-primary)]">
                      {block.startTime}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)]">{block.endTime}</div>
                  </div>
                  <div
                    className="w-1 self-stretch rounded-full shrink-0"
                    style={{ backgroundColor: subj?.color ?? 'var(--accent)' }}
                  />
                  <div className="flex-1 min-w-0">
                    <div
                      className={`text-[14.5px] font-semibold truncate ${
                        doneToday ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {block.title}
                    </div>
                    {subj && (
                      <div className="text-[12px] text-[var(--text-muted)] mt-0.5">{subj.name}</div>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleDoneToday(block.id)}
                      aria-label={`Mark ${block.title} done today`}
                      className={`w-9 h-9 rounded-xl flex items-center justify-center border transition-colors ${
                        doneToday
                          ? 'bg-[var(--accent)] border-[var(--accent)] text-[#090d06]'
                          : 'bg-[var(--bg-inset)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--accent)]'
                      }`}
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartBlock(block)}
                      aria-label={`Start focus for ${block.title}`}
                      className="w-9 h-9 rounded-xl flex items-center justify-center bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[var(--accent)]"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(block.id)}
                      aria-label={`Delete ${block.title}`}
                      className="w-9 h-9 rounded-xl flex items-center justify-center text-[var(--text-muted)] hover:text-rose-400 hover:bg-[var(--bg-inset)]"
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
              <h3 className="text-[15px] font-bold text-[var(--text-primary)]">New Study Block</h3>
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
                <label htmlFor="sch-title" className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1">
                  Title
                </label>
                <input
                  id="sch-title"
                  type="text"
                  autoFocus
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Morning Physics Practice"
                  className="w-full h-10 px-3 rounded-xl text-[13px] bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="sch-day" className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1">
                    Day
                  </label>
                  <select
                    id="sch-day"
                    value={dayOfWeek}
                    onChange={(e) => setDayOfWeek(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-xl text-[13px] bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                  >
                    {dayNames.map((n, i) => (
                      <option key={n} value={i}>
                        {n}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="sch-subject" className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1">
                    {t.subjects}
                  </label>
                  <select
                    id="sch-subject"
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
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="sch-start" className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1">
                    Start
                  </label>
                  <input
                    id="sch-start"
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl text-[13px] bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label htmlFor="sch-end" className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1">
                    End
                  </label>
                  <input
                    id="sch-end"
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl text-[13px] bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                  />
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

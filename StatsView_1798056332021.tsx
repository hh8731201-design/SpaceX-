import React, { useMemo, useState } from 'react';
import { BarChart3, Clock, Flame, Target, HelpCircle } from 'lucide-react';
import type { LanguageCode, StudySession, Subject } from '../types/space';
import {
  buildDailyChartData,
  buildMonthlyChartData,
  buildWeeklyChartData,
  calculateStreak,
  calculateSubjectProgress,
  type TimeBucketPoint,
} from '../utils/analytics';
import type { TranslationDict } from '../utils/i18n';
import { formatCompactDuration } from '../utils/timerEngine';

interface StatsViewProps {
  sessions: StudySession[];
  subjects: Subject[];
  language: LanguageCode;
  t: TranslationDict;
}

export const StatsView: React.FC<StatsViewProps> = ({ sessions, subjects, language, t }) => {
  const [range, setRange] = useState<'daily' | 'weekly' | 'monthly'>('weekly');
  const [metric, setMetric] = useState<'minutes' | 'questions'>('minutes');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const locale = language === 'ar' ? 'ar-EG' : 'en-US';

  const chartData: TimeBucketPoint[] = useMemo(() => {
    if (range === 'daily') return buildDailyChartData(sessions);
    if (range === 'weekly') return buildWeeklyChartData(sessions, new Date(), locale);
    return buildMonthlyChartData(sessions, new Date(), locale);
  }, [sessions, range, locale]);

  const subjectStats = useMemo(() => calculateSubjectProgress(subjects, sessions), [subjects, sessions]);
  const totalSeconds = sessions.reduce((acc, s) => acc + s.durationSeconds, 0);
  const totalQuestions = sessions.reduce((acc, s) => acc + s.questionsSolved, 0);
  const streak = calculateStreak(sessions);

  const maxVal = Math.max(
    1,
    ...chartData.map((d) => (metric === 'minutes' ? d.seconds : d.questions))
  );

  const rangeTotalSeconds = chartData.reduce((acc, d) => acc + d.seconds, 0);
  const rangeTotalQuestions = chartData.reduce((acc, d) => acc + d.questions, 0);

  const hovered = hoveredIdx !== null ? chartData[hoveredIdx] : null;

  return (
    <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-8">
      <div className="max-w-5xl mx-auto flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[22px] font-bold text-[var(--text-primary)]">{t.stats}</h2>
            <p className="text-[13px] text-[var(--text-muted)] mt-0.5">
              Calculated strictly from your real recorded study sessions.
            </p>
          </div>
          <div className="inline-flex p-1 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)]">
            {(['daily', 'weekly', 'monthly'] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setRange(key);
                  setHoveredIdx(null);
                }}
                className={`px-3.5 py-1.5 rounded-lg text-[12.5px] font-semibold transition-colors ${
                  range === key
                    ? 'bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[var(--accent)]'
                    : 'text-[var(--text-muted)] border border-transparent hover:text-[var(--text-primary)]'
                }`}
              >
                {t[key]}
              </button>
            ))}
          </div>
        </div>

        {/* Real Summary KPI Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="space-card rounded-2xl p-4">
            <div className="flex items-center justify-between text-[var(--text-muted)] text-[12px] mb-2">
              <span>Total Study Time</span>
              <Clock className="w-4 h-4 text-[var(--accent)]" />
            </div>
            <div className="text-[22px] font-bold text-[var(--text-primary)] tabular-nums">
              {formatCompactDuration(totalSeconds)}
            </div>
          </div>

          <div className="space-card rounded-2xl p-4">
            <div className="flex items-center justify-between text-[var(--text-muted)] text-[12px] mb-2">
              <span>Total Sessions</span>
              <BarChart3 className="w-4 h-4 text-sky-400" />
            </div>
            <div className="text-[22px] font-bold text-[var(--text-primary)] tabular-nums">
              {sessions.length}
            </div>
          </div>

          <div className="space-card rounded-2xl p-4">
            <div className="flex items-center justify-between text-[var(--text-muted)] text-[12px] mb-2">
              <span>Questions Solved</span>
              <HelpCircle className="w-4 h-4 text-violet-400" />
            </div>
            <div className="text-[22px] font-bold text-[var(--text-primary)] tabular-nums">
              {totalQuestions}
            </div>
          </div>

          <div className="space-card rounded-2xl p-4">
            <div className="flex items-center justify-between text-[var(--text-muted)] text-[12px] mb-2">
              <span>Current Streak</span>
              <Flame className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-[22px] font-bold text-[var(--text-primary)] tabular-nums">
              {streak} {streak === 1 ? t.day : t.days}
            </div>
          </div>
        </div>

        {/* Interactive Chart */}
        {sessions.length === 0 ? (
          <div className="space-card rounded-2xl p-12 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[var(--accent)] flex items-center justify-center mx-auto mb-3">
              <BarChart3 className="w-6 h-6" />
            </div>
            <p className="text-[14px] text-[var(--text-secondary)] max-w-md mx-auto">
              {t.emptyStats}
            </p>
          </div>
        ) : (
          <>
            <section className="space-card rounded-2xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <div>
                  <h3 className="text-[15px] font-bold text-[var(--text-primary)]">
                    {t[range]} {metric === 'minutes' ? 'Study Minutes' : 'Questions Solved'}
                  </h3>
                  <p className="text-[12px] text-[var(--text-muted)] tabular-nums mt-0.5">
                    {hovered
                      ? `${hovered.label}: ${formatCompactDuration(hovered.seconds)} · ${hovered.questions} questions · ${hovered.sessions} sessions`
                      : metric === 'minutes'
                        ? `Period total: ${formatCompactDuration(rangeTotalSeconds)}`
                        : `Period total: ${rangeTotalQuestions} questions`}
                  </p>
                </div>

                <div className="inline-flex p-1 rounded-lg bg-[var(--bg-inset)] border border-[var(--border-subtle)]">
                  <button
                    type="button"
                    onClick={() => setMetric('minutes')}
                    className={`px-3 py-1 rounded-md text-[11.5px] font-semibold ${
                      metric === 'minutes'
                        ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-sm'
                        : 'text-[var(--text-muted)]'
                    }`}
                  >
                    Minutes
                  </button>
                  <button
                    type="button"
                    onClick={() => setMetric('questions')}
                    className={`px-3 py-1 rounded-md text-[11.5px] font-semibold ${
                      metric === 'questions'
                        ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-sm'
                        : 'text-[var(--text-muted)]'
                    }`}
                  >
                    Questions
                  </button>
                </div>
              </div>

              {/* Clean Responsive SVG Bar Chart */}
              <div className="w-full h-[220px] flex items-end gap-1 sm:gap-2 pt-4 pb-1">
                {chartData.map((pt, idx) => {
                  const val = metric === 'minutes' ? pt.seconds : pt.questions;
                  const heightPct = val > 0 ? Math.max(6, (val / maxVal) * 100) : 2;
                  const showLabel =
                    range === 'weekly' ||
                    (range === 'daily' && idx % 2 === 0) ||
                    (range === 'monthly' && (idx === 0 || idx === 7 || idx === 14 || idx === 21 || idx === 29));
                  return (
                    <div
                      key={pt.key}
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      className="flex-1 flex flex-col items-center justify-end h-full min-w-0 group"
                    >
                      <div className="w-full flex-1 flex items-end justify-center">
                        <div
                          className={`w-full max-w-[36px] rounded-t-md transition-all duration-200 ${
                            val > 0
                              ? hoveredIdx === idx
                                ? 'bg-[var(--accent-bright)]'
                                : 'bg-[var(--accent)]/85'
                              : 'bg-[var(--bg-inset)]'
                          }`}
                          style={{ height: `${heightPct}%` }}
                          title={`${pt.label}: ${metric === 'minutes' ? formatCompactDuration(pt.seconds) : `${pt.questions} questions`}`}
                        />
                      </div>
                      <span className="h-5 mt-1.5 text-[9.5px] sm:text-[10.5px] text-[var(--text-muted)] tabular-nums truncate max-w-full">
                        {showLabel ? pt.label : ''}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Subject Breakdown */}
            <section className="space-card rounded-2xl p-5">
              <div className="flex items-center gap-2 mb-4">
                <Target className="w-4 h-4 text-[var(--accent)]" />
                <h3 className="text-[15px] font-bold text-[var(--text-primary)]">
                  Subject Breakdown
                </h3>
              </div>

              {subjectStats.length === 0 ? (
                <p className="text-[13px] text-[var(--text-muted)]">{t.noSubjectsYet}</p>
              ) : (
                <div className="flex flex-col gap-3.5">
                  {subjectStats
                    .sort((a, b) => b.totalSeconds - a.totalSeconds)
                    .map((item) => {
                      const share = totalSeconds > 0 ? (item.totalSeconds / totalSeconds) * 100 : 0;
                      return (
                        <div key={item.subject.id}>
                          <div className="flex items-center justify-between text-[13px] mb-1.5">
                            <span className="inline-flex items-center gap-2 font-semibold text-[var(--text-primary)]">
                              <span
                                className="w-2.5 h-2.5 rounded-full"
                                style={{ backgroundColor: item.subject.color }}
                              />
                              {item.subject.name}
                            </span>
                            <span className="text-[12px] font-mono-tabular text-[var(--text-secondary)]">
                              {formatCompactDuration(item.totalSeconds)} · {item.totalQuestions} Q ·{' '}
                              {Math.round(share)}%
                            </span>
                          </div>
                          <div className="h-[7px] rounded-full bg-[var(--bg-inset)] overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-300"
                              style={{
                                width: `${share}%`,
                                backgroundColor: item.subject.color,
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
};

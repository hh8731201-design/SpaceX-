import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Clock,
  Flame,
  Globe,
  Menu,
  Search,
  CheckCheck,
  Volume2,
} from 'lucide-react';
import type { LanguageCode, NavPage, NotificationEntry } from '../types/space';
import { formatHeroDuration } from '../utils/timerEngine';
import { getGreetingKey, type TranslationDict } from '../utils/i18n';
import { SpaceLogo } from './SpaceLogo';

interface TopBarProps {
  activePage: NavPage;
  displayName: string;
  studySecondsToday: number;
  streakDays: number;
  tasksCompletedToday: number;
  tasksTotalActive: number;
  language: LanguageCode;
  onToggleLanguage: () => void;
  onOpenSearch: () => void;
  onOpenMixer: () => void;
  activeSoundCount: number;
  notifications: NotificationEntry[];
  onMarkAllRead: () => void;
  onToggleSidebar: () => void;
  t: TranslationDict;
}

export const TopBar: React.FC<TopBarProps> = ({
  displayName,
  studySecondsToday,
  streakDays,
  tasksCompletedToday,
  tasksTotalActive,
  language,
  onToggleLanguage,
  onOpenSearch,
  onOpenMixer,
  activeSoundCount,
  notifications,
  onMarkAllRead,
  onToggleSidebar,
  t,
}) => {
  const [now, setNow] = useState(() => new Date());
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000 * 15);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!notifOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [notifOpen]);

  const greeting = t.greetings[getGreetingKey(now.getHours())];
  const locale = language === 'ar' ? 'ar-EG' : 'en-US';
  const timeStr = now.toLocaleTimeString(locale, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const dateStr = now
    .toLocaleDateString(locale, {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    })
    .toUpperCase();

  const unreadCount = notifications.filter((n) => !n.read).length;
  const progressPct =
    tasksTotalActive > 0 ? Math.min(100, (tasksCompletedToday / tasksTotalActive) * 100) : 0;

  return (
    <header className="h-[64px] shrink-0 bg-[var(--bg-header)] border-b border-[var(--border-subtle)] px-3 sm:px-5 flex items-center justify-between gap-3 z-20 pt-safe">
      {/* Left: Greeting + real streak + real daily duration */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label="Toggle sidebar"
          className="hidden md:hidden w-9 h-9 rounded-lg items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)]"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="md:hidden w-8 h-8 rounded-lg flex items-center justify-center bg-[var(--accent-soft)] border border-[var(--accent-border)] shrink-0">
          <SpaceLogo size={20} />
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <h1 className="text-[14.5px] sm:text-[16px] font-bold text-[var(--text-primary)] truncate leading-tight">
              {greeting}, {displayName}
            </h1>
            <span
              className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11.5px] font-semibold tabular-nums shrink-0 bg-amber-500/12 text-amber-500 border border-amber-500/20"
              title={`${streakDays} ${streakDays === 1 ? t.day : t.days}`}
            >
              <Flame className="w-3 h-3" />
              {streakDays}d
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] sm:text-[11.5px] text-[var(--text-muted)] tabular-nums mt-0.5">
            <Clock className="w-3 h-3 text-[var(--accent)] shrink-0" />
            <span className="truncate">
              <span data-testid="topbar-studied-today" dir="ltr" className="inline-block">
                {formatHeroDuration(studySecondsToday)}
              </span>{' '}
              {t.studiedToday}
            </span>
          </div>
        </div>
      </div>

      {/* Right: Search, Ambient mixer, Clock/Date, Progress, Language, Notifications */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onOpenSearch}
          aria-label="Quick search"
          title="Search (Ctrl+K)"
          className="w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
        >
          <Search className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onOpenMixer}
          aria-label={t.soundMixer}
          title={t.soundMixer}
          className={`hidden sm:flex relative w-9 h-9 rounded-full items-center justify-center border transition-colors ${
            activeSoundCount > 0
              ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent)]'
              : 'bg-[var(--bg-inset)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Volume2 className="w-4 h-4" />
          {activeSoundCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[var(--accent)] text-[#090d06] text-[10px] font-bold flex items-center justify-center tabular-nums">
              {activeSoundCount}
            </span>
          )}
        </button>

        {/* Live Clock & Date */}
        <div className="hidden lg:flex flex-col items-end leading-tight px-1">
          <span dir="ltr" className="text-[14px] font-bold text-[var(--text-primary)] tabular-nums">
            {timeStr}
          </span>
          <span className="text-[10px] font-medium text-[var(--text-muted)] tracking-wide whitespace-nowrap">
            {dateStr}
          </span>
        </div>

        {/* Daily Task Progress */}
        <div className="hidden xl:flex flex-col gap-1 w-[108px] px-1">
          <div className="flex items-center justify-between text-[10px] font-semibold tracking-wide text-[var(--text-muted)]">
            <span>{t.progress}</span>
            <span dir="ltr" className="tabular-nums text-[var(--text-secondary)]">
              {tasksCompletedToday}/{tasksTotalActive}
            </span>
          </div>
          <div className="h-[4px] rounded-full bg-[var(--bg-inset)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Language Toggle (EN LTR / AR RTL) */}
        <button
          type="button"
          onClick={onToggleLanguage}
          aria-label={t.language}
          title={language === 'en' ? 'Switch to Arabic (RTL)' : 'Switch to English (LTR)'}
          className="h-8 sm:h-9 px-2 sm:px-2.5 rounded-full flex items-center gap-1 bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[11px] sm:text-[11.5px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap"
        >
          <Globe className="w-3.5 h-3.5" />
          <span>{language === 'en' ? 'EN' : 'ع'}</span>
        </button>

        {/* Notifications */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setNotifOpen((v) => !v)}
            aria-label={t.notifications}
            className="relative w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div
              className={`absolute top-11 ${
                language === 'ar' ? 'left-0' : 'right-0'
              } w-[300px] sm:w-[330px] rounded-2xl space-card p-3.5 shadow-2xl z-50`}
            >
              <div className="flex items-center justify-between pb-2.5 border-b border-[var(--border-subtle)]">
                <span className="text-[13px] font-semibold text-[var(--text-primary)]">
                  {t.notifications}
                </span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={onMarkAllRead}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent)] hover:underline"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    {t.markAllRead}
                  </button>
                )}
              </div>
              <div className="max-h-[260px] overflow-y-auto pt-2 flex flex-col gap-1.5">
                {notifications.length === 0 ? (
                  <p className="py-6 text-center text-[12px] text-[var(--text-muted)]">
                    {t.noNotifications}
                  </p>
                ) : (
                  notifications.slice(0, 12).map((n) => (
                    <div
                      key={n.id}
                      className={`rounded-xl p-2.5 text-[12px] ${
                        n.read ? 'bg-transparent' : 'bg-[var(--accent-soft)]'
                      }`}
                    >
                      <div className="font-semibold text-[var(--text-primary)]">{n.title}</div>
                      <div className="text-[var(--text-secondary)] mt-0.5">{n.body}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

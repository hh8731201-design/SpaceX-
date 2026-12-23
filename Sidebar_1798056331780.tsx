import React, { useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckSquare,
  ClipboardList,
  Clock,
  FileText,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Sun,
  Zap,
  MoreHorizontal,
  X,
} from 'lucide-react';
import type { NavPage, ThemeMode } from '../types/space';
import type { TranslationDict } from '../utils/i18n';
import { SpaceLogo } from './SpaceLogo';

interface SidebarProps {
  activePage: NavPage;
  onNavigate: (page: NavPage) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  displayName: string;
  isRtl: boolean;
  t: TranslationDict;
}

const PRIMARY_ITEMS: { page: NavPage; icon: React.ComponentType<{ className?: string }> }[] = [
  { page: 'dashboard', icon: Zap },
  { page: 'subjects', icon: BookOpen },
  { page: 'tasks', icon: ClipboardList },
  { page: 'schedule', icon: CalendarDays },
  { page: 'goals', icon: CheckSquare },
  { page: 'sessions', icon: Clock },
  { page: 'stats', icon: BarChart3 },
  { page: 'notes', icon: FileText },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activePage,
  onNavigate,
  collapsed,
  onToggleCollapse,
  theme,
  onToggleTheme,
  displayName,
  isRtl,
  t,
}) => {
  const [moreOpen, setMoreOpen] = useState(false);

  const initials = (displayName.trim() || 'S')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  const borderSide = isRtl ? 'border-l' : 'border-r';

  return (
    <>
      {/* Desktop & Tablet Sidebar */}
      <aside
        aria-label={t.brand}
        className={`hidden md:flex flex-col shrink-0 h-full bg-[var(--bg-sidebar)] ${borderSide} border-[var(--border-subtle)] transition-[width] duration-200 ease-out z-30 ${
          collapsed ? 'w-[68px]' : 'w-[224px]'
        }`}
      >
        {/* Brand mark */}
        <div
          className={`flex items-center h-[64px] shrink-0 ${
            collapsed ? 'justify-center px-2' : 'gap-3 px-4'
          }`}
        >
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            aria-label={t.brand}
            className="flex items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-[var(--accent-soft)] border border-[var(--accent-border)] shrink-0">
              <SpaceLogo size={24} />
            </div>
            {!collapsed && (
              <span className="text-[17px] font-bold tracking-[0.08em] text-[var(--text-primary)] whitespace-nowrap">
                {t.brand}
              </span>
            )}
          </button>
        </div>

        {/* Navigation links */}
        <nav className="flex-1 flex flex-col gap-1.5 px-2.5 py-3 overflow-y-auto">
          {PRIMARY_ITEMS.map(({ page, icon: Icon }) => {
            const active = activePage === page;
            return (
              <button
                key={page}
                type="button"
                onClick={() => onNavigate(page)}
                title={collapsed ? t.nav[page] : undefined}
                aria-label={t.nav[page]}
                aria-current={active ? 'page' : undefined}
                className={`group relative flex items-center rounded-xl transition-all duration-150 min-h-[42px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                  collapsed ? 'justify-center w-full' : 'gap-3 px-3 w-full'
                } ${
                  active
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent-border)] shadow-[0_0_20px_rgba(159,224,58,0.12)]'
                    : 'text-[var(--text-muted)] border border-transparent hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)]'
                }`}
              >
                <Icon className="w-[19px] h-[19px] shrink-0" />
                {!collapsed && (
                  <span className="text-[13.5px] font-medium whitespace-nowrap truncate">
                    {t.nav[page]}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom utilities */}
        <div className="flex flex-col gap-1.5 px-2.5 py-3 border-t border-[var(--border-subtle)] shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            title={collapsed ? t.nav.settings : undefined}
            aria-label={t.nav.settings}
            aria-current={activePage === 'settings' ? 'page' : undefined}
            className={`flex items-center rounded-xl min-h-[40px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
              collapsed ? 'justify-center w-full' : 'gap-3 px-3 w-full'
            } ${
              activePage === 'settings'
                ? 'bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent-border)]'
                : 'text-[var(--text-muted)] border border-transparent hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)]'
            }`}
          >
            <Settings className="w-[18px] h-[18px] shrink-0" />
            {!collapsed && (
              <span className="text-[13px] font-medium whitespace-nowrap">{t.nav.settings}</span>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            title={theme === 'dark' ? t.lightMode : t.darkMode}
            aria-label={theme === 'dark' ? t.lightMode : t.darkMode}
            className={`flex items-center rounded-xl min-h-[40px] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
              collapsed ? 'justify-center w-full' : 'gap-3 px-3 w-full'
            }`}
          >
            {theme === 'dark' ? (
              <Sun className="w-[18px] h-[18px] shrink-0" />
            ) : (
              <Moon className="w-[18px] h-[18px] shrink-0" />
            )}
            {!collapsed && (
              <span className="text-[13px] font-medium whitespace-nowrap">
                {theme === 'dark' ? t.lightMode : t.darkMode}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onNavigate('settings')}
            title={displayName}
            aria-label={displayName}
            className={`flex items-center rounded-xl min-h-[40px] hover:bg-[var(--bg-card-hover)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
              collapsed ? 'justify-center w-full' : 'gap-3 px-2.5 w-full'
            }`}
          >
            <div className="w-8 h-8 rounded-full flex items-center justify-center text-[12px] font-bold bg-gradient-to-br from-[#bef264] to-[#65a30d] text-[#090d06] shrink-0">
              {initials}
            </div>
            {!collapsed && (
              <span className="text-[13px] font-medium text-[var(--text-primary)] truncate">
                {displayName}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={`flex items-center rounded-xl min-h-[36px] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
              collapsed ? 'justify-center w-full' : 'gap-3 px-3 w-full'
            }`}
          >
            {collapsed ? (
              <PanelLeftOpen className={`w-[17px] h-[17px] shrink-0 ${isRtl ? 'rotate-180' : ''}`} />
            ) : (
              <PanelLeftClose className={`w-[17px] h-[17px] shrink-0 ${isRtl ? 'rotate-180' : ''}`} />
            )}
            {!collapsed && (
              <span className="text-[12px] font-medium whitespace-nowrap">
                {isRtl ? 'طي القائمة' : 'Collapse'}
              </span>
            )}
          </button>
        </div>
      </aside>

      {/* Mobile Bottom Navigation Bar (portrait phones < 768px) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--bg-sidebar)]/95 backdrop-blur-md border-t border-[var(--border-subtle)] pb-safe"
      >
        <div className="grid grid-cols-5 h-[58px]">
          {(['dashboard', 'tasks', 'subjects', 'stats'] as NavPage[]).map((page) => {
            const Icon =
              page === 'dashboard'
                ? Zap
                : page === 'tasks'
                  ? ClipboardList
                  : page === 'subjects'
                    ? BookOpen
                    : BarChart3;
            const active = activePage === page;
            return (
              <button
                key={page}
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  onNavigate(page);
                }}
                className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors min-h-[44px] ${
                  active ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                }`}
              >
                <Icon className="w-[20px] h-[20px]" />
                <span className="truncate max-w-full px-1">{t.nav[page]}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors min-h-[44px] ${
              moreOpen || ['schedule', 'goals', 'sessions', 'notes', 'settings'].includes(activePage)
                ? 'text-[var(--accent)]'
                : 'text-[var(--text-muted)]'
            }`}
            aria-label="More pages"
          >
            <MoreHorizontal className="w-[20px] h-[20px]" />
            <span>{isRtl ? 'المزيد' : 'More'}</span>
          </button>
        </div>
      </nav>

      {/* Mobile More Sheet */}
      {moreOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex items-end bg-black/60 backdrop-blur-sm">
          <div className="w-full rounded-t-3xl bg-[var(--bg-card)] border-t border-[var(--border-subtle)] p-5 pb-8">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <SpaceLogo size={22} />
                <span className="text-[16px] font-bold tracking-wide text-[var(--text-primary)]">
                  {t.brand}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label={t.close}
                className="w-9 h-9 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--bg-card-hover)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {(['schedule', 'goals', 'sessions', 'notes', 'settings'] as NavPage[]).map((page) => {
                const Icon =
                  page === 'schedule'
                    ? CalendarDays
                    : page === 'goals'
                      ? CheckSquare
                      : page === 'sessions'
                        ? Clock
                        : page === 'notes'
                          ? FileText
                          : Settings;
                const active = activePage === page;
                return (
                  <button
                    key={page}
                    type="button"
                    onClick={() => {
                      setMoreOpen(false);
                      onNavigate(page);
                    }}
                    className={`flex flex-col items-center justify-center gap-1.5 rounded-2xl p-3.5 min-h-[76px] border transition-colors ${
                      active
                        ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent)]'
                        : 'bg-[var(--bg-inset)] border-[var(--border-subtle)] text-[var(--text-primary)]'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="text-[12px] font-medium">{t.nav[page]}</span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  onToggleTheme();
                  setMoreOpen(false);
                }}
                className="flex flex-col items-center justify-center gap-1.5 rounded-2xl p-3.5 min-h-[76px] border bg-[var(--bg-inset)] border-[var(--border-subtle)] text-[var(--text-primary)]"
              >
                {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                <span className="text-[12px] font-medium">
                  {theme === 'dark' ? t.lightMode : t.darkMode}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

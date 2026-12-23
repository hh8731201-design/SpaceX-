import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  Download,
  FlaskConical,
  Globe,
  Layers,
  Moon,
  Smartphone,
  Sun,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import type { SpaceTimerStatus } from '../../plugins/space-timer/src/definitions';
import type { SpaceData, UserSettings } from '../types/space';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { TranslationDict } from '../utils/i18n';
import {
  getNotificationPermission,
  requestNotificationPermission,
  showBrowserNotification,
} from '../utils/notifications';
import { exportSpaceDataJson, parseImportedSpaceData } from '../utils/storage';
import { ConfirmModal } from './FocusModals';

interface SettingsViewProps {
  settings: UserSettings;
  data: SpaceData;
  nativeStatus: SpaceTimerStatus | null;
  onToggleFloatingOverlay: () => void;
  onRequestOverlayPermission: () => void;
  onRequestNativeNotifications: () => void;
  onRequestExactAlarmPermission: () => void;
  onApplyTestPreset: (focusSeconds: number, breakSeconds: number, phase?: 'focus' | 'shortBreak') => void;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onImportData: (next: SpaceData) => void;
  onClearAllData: () => void;
  t: TranslationDict;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  data,
  nativeStatus,
  onToggleFloatingOverlay,
  onRequestOverlayPermission,
  onRequestNativeNotifications,
  onRequestExactAlarmPermission,
  onApplyTestPreset,
  onUpdateSettings,
  onImportData,
  onClearAllData,
  t,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [notifStatus, setNotifStatus] = useState(getNotificationPermission());
  const [statusMessage, setStatusMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const flash = (type: 'ok' | 'err', text: string) => {
    setStatusMessage({ type, text });
    window.setTimeout(() => setStatusMessage(null), 3200);
  };

  const handleRequestNotifications = async () => {
    const res = await requestNotificationPermission();
    setNotifStatus(res);
    if (res === 'granted') {
      showBrowserNotification('SPACE', 'Timer completion notifications are now enabled.');
      flash('ok', 'Notifications enabled.');
    } else if (res === 'denied') {
      flash('err', 'Notification permission was denied in browser settings.');
    }
  };

  const handleExport = () => {
    const json = exportSpaceDataJson(data);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `space-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    flash('ok', 'Backup exported successfully.');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const parsed = parseImportedSpaceData(text);
      if (parsed.ok) {
        onImportData(parsed.data);
        flash('ok', 'Backup restored successfully.');
      } else {
        flash('err', parsed.error);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-8">
      <div className="max-w-3xl mx-auto flex flex-col gap-5">
        <div>
          <h2 className="text-[22px] font-bold text-[var(--text-primary)]">{t.settings}</h2>
          <p className="text-[13px] text-[var(--text-muted)] mt-0.5">{t.offlineReady}</p>
        </div>

        {statusMessage && (
          <div
            className={`rounded-xl px-4 py-2.5 text-[13px] font-medium border ${
              statusMessage.type === 'ok'
                ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent)]'
                : 'bg-rose-500/12 border-rose-500/30 text-rose-400'
            }`}
          >
            {statusMessage.text}
          </div>
        )}

        {/* Profile & Appearance */}
        <section className="space-card rounded-2xl p-5 flex flex-col gap-4">
          <div className="flex items-center gap-2 text-[14px] font-bold text-[var(--text-primary)]">
            <User className="w-4 h-4 text-[var(--accent)]" />
            Profile & Appearance
          </div>

          <div>
            <label htmlFor="display-name" className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1">
              Display name
            </label>
            <input
              id="display-name"
              type="text"
              value={settings.displayName}
              onChange={(e) => onUpdateSettings({ displayName: e.target.value })}
              className="w-full h-10 px-3 rounded-xl text-[13.5px] bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <span className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
                Theme
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ theme: 'dark' })}
                  className={`h-10 rounded-xl flex items-center justify-center gap-2 text-[12.5px] font-semibold border ${
                    settings.theme === 'dark'
                      ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent)]'
                      : 'bg-[var(--bg-inset)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                  }`}
                >
                  <Moon className="w-4 h-4" />
                  Dark
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ theme: 'light' })}
                  className={`h-10 rounded-xl flex items-center justify-center gap-2 text-[12.5px] font-semibold border ${
                    settings.theme === 'light'
                      ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent)]'
                      : 'bg-[var(--bg-inset)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                  }`}
                >
                  <Sun className="w-4 h-4" />
                  Light
                </button>
              </div>
            </div>

            <div>
              <span className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
                {t.language}
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ language: 'en' })}
                  className={`h-10 rounded-xl flex items-center justify-center gap-1.5 text-[12.5px] font-semibold border ${
                    settings.language === 'en'
                      ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent)]'
                      : 'bg-[var(--bg-inset)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                  }`}
                >
                  <Globe className="w-3.5 h-3.5" />
                  English (LTR)
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ language: 'ar' })}
                  className={`h-10 rounded-xl flex items-center justify-center gap-1.5 text-[12.5px] font-semibold border ${
                    settings.language === 'ar'
                      ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent)]'
                      : 'bg-[var(--bg-inset)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                  }`}
                >
                  <Globe className="w-3.5 h-3.5" />
                  العربية (RTL)
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Focus Timer Configuration */}
        <section className="space-card rounded-2xl p-5 flex flex-col gap-4">
          <h3 className="text-[14px] font-bold text-[var(--text-primary)]">Focus Timer</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label htmlFor="cfg-focus" className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1">
                Focus (min)
              </label>
              <input
                id="cfg-focus"
                type="number"
                min={1}
                max={180}
                value={settings.focusDurationMinutes}
                onChange={(e) =>
                  onUpdateSettings({
                    focusDurationMinutes: Math.max(1, Math.min(180, Number(e.target.value) || 50)),
                  })
                }
                className="w-full h-10 px-3 rounded-xl text-[13px] tabular-nums bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label htmlFor="cfg-short" className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1">
                Short break
              </label>
              <input
                id="cfg-short"
                type="number"
                min={1}
                max={60}
                value={settings.shortBreakMinutes}
                onChange={(e) =>
                  onUpdateSettings({
                    shortBreakMinutes: Math.max(1, Math.min(60, Number(e.target.value) || 10)),
                  })
                }
                className="w-full h-10 px-3 rounded-xl text-[13px] tabular-nums bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label htmlFor="cfg-long" className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1">
                Long break
              </label>
              <input
                id="cfg-long"
                type="number"
                min={1}
                max={90}
                value={settings.longBreakMinutes}
                onChange={(e) =>
                  onUpdateSettings({
                    longBreakMinutes: Math.max(1, Math.min(90, Number(e.target.value) || 20)),
                  })
                }
                className="w-full h-10 px-3 rounded-xl text-[13px] tabular-nums bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label htmlFor="cfg-cycles" className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1">
                Rounds / cycle
              </label>
              <input
                id="cfg-cycles"
                type="number"
                min={1}
                max={10}
                value={settings.cyclesBeforeLongBreak}
                onChange={(e) =>
                  onUpdateSettings({
                    cyclesBeforeLongBreak: Math.max(1, Math.min(10, Number(e.target.value) || 3)),
                  })
                }
                className="w-full h-10 px-3 rounded-xl text-[13px] tabular-nums bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div className="flex flex-col gap-2.5 pt-1">
            <label className="flex items-center justify-between text-[13px] text-[var(--text-primary)] cursor-pointer">
              <span>Auto-start breaks</span>
              <input
                type="checkbox"
                checked={settings.autoStartBreaks}
                onChange={(e) => onUpdateSettings({ autoStartBreaks: e.target.checked })}
                className="accent-[#9fe03a] w-4 h-4"
              />
            </label>
            <label className="flex items-center justify-between text-[13px] text-[var(--text-primary)] cursor-pointer">
              <span>Auto-start next focus session</span>
              <input
                type="checkbox"
                checked={settings.autoStartFocus}
                onChange={(e) => onUpdateSettings({ autoStartFocus: e.target.checked })}
                className="accent-[#9fe03a] w-4 h-4"
              />
            </label>
            <label className="flex items-center justify-between text-[13px] text-[var(--text-primary)] cursor-pointer">
              <span>Completion sound chime</span>
              <input
                type="checkbox"
                checked={settings.soundAlertsEnabled}
                onChange={(e) => onUpdateSettings({ soundAlertsEnabled: e.target.checked })}
                className="accent-[#9fe03a] w-4 h-4"
              />
            </label>
          </div>
        </section>

        {/* Notifications & PWA Install */}
        <section className="space-card rounded-2xl p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-[14px] font-bold text-[var(--text-primary)]">
              <Bell className="w-4 h-4 text-[var(--accent)]" />
              Notifications
            </div>
            <span className="text-[11.5px] font-medium text-[var(--text-muted)] capitalize">
              {notifStatus}
            </span>
          </div>
          <p className="text-[12.5px] text-[var(--text-secondary)]">
            Uses standard web notifications when focus sessions finish while the browser allows alerts.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleRequestNotifications}
              className="px-4 py-2 rounded-xl text-[12.5px] font-semibold bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[var(--accent)]"
            >
              {notifStatus === 'granted' ? 'Send Test Notification' : 'Enable Notifications'}
            </button>
            {!isInstalled && isInstallable && (
              <button
                type="button"
                onClick={install}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-[12.5px] font-semibold bg-[var(--accent)] text-[#090d06]"
              >
                <Smartphone className="w-4 h-4" />
                {t.installApp}
              </button>
            )}
            {!isInstalled && isIOS && (
              <button
                type="button"
                onClick={() => setShowIOSGuide(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-[12.5px] font-semibold bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
              >
                <Smartphone className="w-4 h-4" />
                Add to Home Screen
              </button>
            )}
          </div>
        </section>

        {/* Native Android Background Timer & Floating Overlay */}
        <section className="space-card rounded-2xl p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-[14px] font-bold text-[var(--text-primary)]">
              <Layers className="w-4 h-4 text-[var(--accent)]" />
              Native Android Timer & Floating Overlay
            </div>
            <span className="text-[11px] font-semibold text-[var(--text-muted)]">
              {nativeStatus?.isNative ? 'Android Native Active' : 'Web Preview'}
            </span>
          </div>

          {nativeStatus?.isNative ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[12px]">
                <div className="space-inset rounded-xl p-3 flex items-center justify-between gap-2">
                  <span className="text-[var(--text-secondary)]">Overlay</span>
                  {nativeStatus.overlayPermission ? (
                    <span className="inline-flex items-center gap-1 text-[var(--accent)] font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Granted
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-amber-400 font-semibold">
                      <AlertCircle className="w-3.5 h-3.5" /> Required
                    </span>
                  )}
                </div>

                <div className="space-inset rounded-xl p-3 flex items-center justify-between gap-2">
                  <span className="text-[var(--text-secondary)]">Notifications</span>
                  {nativeStatus.notificationPermission === 'granted' ? (
                    <span className="inline-flex items-center gap-1 text-[var(--accent)] font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Granted
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-amber-400 font-semibold">
                      <AlertCircle className="w-3.5 h-3.5" /> Required
                    </span>
                  )}
                </div>

                <div className="space-inset rounded-xl p-3 flex items-center justify-between gap-2">
                  <span className="text-[var(--text-secondary)]">Exact Alarms</span>
                  {nativeStatus.exactAlarmAllowed ? (
                    <span className="inline-flex items-center gap-1 text-[var(--accent)] font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Allowed
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-amber-400 font-semibold">
                      <AlertCircle className="w-3.5 h-3.5" /> Optional
                    </span>
                  )}
                </div>
              </div>

              <label className="flex items-center justify-between text-[13px] text-[var(--text-primary)] cursor-pointer pt-1">
                <span>Show draggable floating timer over other apps</span>
                <input
                  type="checkbox"
                  checked={nativeStatus.overlayEnabled}
                  onChange={onToggleFloatingOverlay}
                  className="accent-[#9fe03a] w-4 h-4"
                />
              </label>

              <div className="flex flex-wrap gap-2">
                {!nativeStatus.overlayPermission && (
                  <button
                    type="button"
                    onClick={onRequestOverlayPermission}
                    className="px-3.5 py-2 rounded-xl text-[12px] font-semibold bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[var(--accent)]"
                  >
                    Grant Overlay Permission
                  </button>
                )}
                {nativeStatus.notificationPermission !== 'granted' && (
                  <button
                    type="button"
                    onClick={onRequestNativeNotifications}
                    className="px-3.5 py-2 rounded-xl text-[12px] font-semibold bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                  >
                    Grant Notifications
                  </button>
                )}
                {!nativeStatus.exactAlarmAllowed && (
                  <button
                    type="button"
                    onClick={onRequestExactAlarmPermission}
                    className="px-3.5 py-2 rounded-xl text-[12px] font-semibold bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                  >
                    Allow Exact Alarms
                  </button>
                )}
              </div>
            </>
          ) : (
            <p className="text-[12.5px] text-[var(--text-secondary)] leading-relaxed">
              This browser preview does not simulate Android system overlays. Genuine native functionality is implemented in the local Capacitor Android plugin (<code className="font-mono-tabular text-[var(--text-primary)]">plugins/space-timer/</code>) with a Foreground Service, draggable <code className="font-mono-tabular text-[var(--text-primary)]">SYSTEM_ALERT_WINDOW</code> overlay, <code className="font-mono-tabular text-[var(--text-primary)]">AlarmManager</code> completion receiver, persistent <code className="font-mono-tabular text-[var(--text-primary)]">SharedPreferences</code> state, and two Android notification channels. Run the GitHub Actions workflow (<code className="font-mono-tabular text-[var(--text-primary)]">.github/workflows/build-android-apk.yml</code>) to build and test the APK on Android.
            </p>
          )}
        </section>

        {/* Timer Test Mode */}
        <section className="space-card rounded-2xl p-5 flex flex-col gap-3.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-[14px] font-bold text-[var(--text-primary)]">
              <FlaskConical className="w-4 h-4 text-amber-400" />
              Test Mode
            </div>
            <input
              type="checkbox"
              aria-label="Enable timer test mode"
              checked={Boolean(settings.testMode)}
              onChange={(e) => onUpdateSettings({ testMode: e.target.checked })}
              className="accent-[#9fe03a] w-4 h-4 cursor-pointer"
            />
          </div>
          <p className="text-[12.5px] text-[var(--text-secondary)] leading-relaxed">
            Allows short focus and break durations (down to 10s) so you can verify live study time tracking, pause freeze, resume continuity, reload persistence, and break exclusion without waiting a full Pomodoro cycle.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onApplyTestPreset(15, 10, 'focus')}
              className="px-3.5 py-2 rounded-xl text-[12px] font-semibold bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[var(--accent)] hover:opacity-90"
            >
              Load 15s Focus
            </button>
            <button
              type="button"
              onClick={() => onApplyTestPreset(30, 10, 'focus')}
              className="px-3.5 py-2 rounded-xl text-[12px] font-semibold bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-border)]"
            >
              Load 30s Focus
            </button>
            <button
              type="button"
              onClick={() => onApplyTestPreset(15, 10, 'shortBreak')}
              className="px-3.5 py-2 rounded-xl text-[12px] font-semibold bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-amber-400/50"
            >
              Load 10s Break
            </button>
          </div>
        </section>

        {/* Local Data Backup */}
        <section className="space-card rounded-2xl p-5 flex flex-col gap-3">
          <h3 className="text-[14px] font-bold text-[var(--text-primary)]">Local Data & Backup</h3>
          <p className="text-[12.5px] text-[var(--text-secondary)]">
            All tasks, subjects, notes, schedules, goals, and sessions are stored strictly on this device.
          </p>
          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-[12.5px] font-semibold bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-border)]"
            >
              <Download className="w-4 h-4" />
              Export JSON
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-[12.5px] font-semibold bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-border)]"
            >
              <Upload className="w-4 h-4" />
              Import JSON
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              onChange={handleImportFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => setConfirmClearOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-[12.5px] font-semibold bg-rose-500/10 border border-rose-500/25 text-rose-400 hover:bg-rose-500/20 ms-auto"
            >
              <Trash2 className="w-4 h-4" />
              Clear All Data
            </button>
          </div>
        </section>
      </div>

      <ConfirmModal
        open={confirmClearOpen}
        title="Clear all local data?"
        message="This permanently removes every subject, task, session, goal, note, and schedule stored on this device."
        confirmLabel="Clear Everything"
        cancelLabel={t.cancel}
        onConfirm={onClearAllData}
        onClose={() => setConfirmClearOpen(false)}
      />

      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl space-card p-5">
            <h3 className="text-[15px] font-bold text-[var(--text-primary)]">Install on iPhone / iPad</h3>
            <p className="text-[13px] text-[var(--text-secondary)] mt-2 leading-relaxed">
              1. Tap the <strong>Share</strong> button in Safari toolbar.<br />
              2. Scroll down and tap <strong>Add to Home Screen</strong>.
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-4 w-full py-2 rounded-xl text-[13px] font-semibold bg-[var(--bg-inset)] text-[var(--text-primary)]"
            >
              {t.close}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

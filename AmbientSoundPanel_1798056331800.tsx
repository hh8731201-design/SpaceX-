import React from 'react';
import {
  CloudLightning,
  CloudRain,
  SlidersHorizontal,
  Trees,
  Volume2,
  VolumeX,
  Waves,
  Wind,
  Radio,
  X,
} from 'lucide-react';
import type { SoundMixState, SoundTrackId } from '../types/space';
import type { TranslationDict } from '../utils/i18n';

interface AmbientSoundPanelProps {
  mix: SoundMixState;
  onToggleTrack: (id: SoundTrackId) => void;
  onDisableAll: () => void;
  onOpenMixer: () => void;
  t: TranslationDict;
}

const QUICK_TRACKS: { id: SoundTrackId; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'rain', icon: CloudRain },
  { id: 'wind', icon: Wind },
  { id: 'thunderstorm', icon: CloudLightning },
];

export const AmbientSoundPanel: React.FC<AmbientSoundPanelProps> = ({
  mix,
  onToggleTrack,
  onDisableAll,
  onOpenMixer,
  t,
}) => {
  const anyActive =
    !mix.muted && Object.values(mix.tracks).some((track) => track.enabled);
  const activeCount = Object.values(mix.tracks).filter((track) => track.enabled).length;

  return (
    <section className="space-card rounded-2xl p-3.5">
      <div className="flex items-center justify-between mb-3">
        <span className="text-[11px] font-semibold tracking-[0.06em] text-[var(--text-secondary)]">
          {t.ambientSounds}
        </span>
        <button
          type="button"
          onClick={onOpenMixer}
          aria-label="Open full sound mixer"
          title={t.soundMixer}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>{activeCount > 0 ? `${activeCount}/6` : '6'}</span>
        </button>
      </div>

      <div className="grid grid-cols-4 gap-1.5">
        <button
          type="button"
          onClick={onDisableAll}
          aria-pressed={!anyActive}
          className={`flex flex-col items-center justify-center gap-1.5 rounded-xl py-2.5 px-1 border transition-all min-h-[60px] ${
            !anyActive
              ? 'bg-[var(--bg-inset)] border-[var(--border-strong)] text-[var(--text-primary)]'
              : 'bg-transparent border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)]'
          }`}
        >
          <VolumeX className="w-4 h-4 shrink-0" />
          <span className="text-[10.5px] font-medium whitespace-nowrap truncate max-w-full">
            {t.off}
          </span>
        </button>

        {QUICK_TRACKS.map(({ id, icon: Icon }) => {
          const active = !mix.muted && mix.tracks[id].enabled;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onToggleTrack(id)}
              aria-pressed={active}
              className={`flex flex-col items-center justify-center gap-1.5 rounded-xl py-2.5 px-1 border transition-all min-h-[60px] ${
                active
                  ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent)] shadow-[0_0_16px_rgba(159,224,58,0.12)]'
                  : 'bg-transparent border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="text-[10.5px] font-medium whitespace-nowrap truncate max-w-full">
                {t.sounds[id]}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
};

interface SoundMixerModalProps {
  open: boolean;
  onClose: () => void;
  mix: SoundMixState;
  onToggleTrack: (id: SoundTrackId) => void;
  onTrackVolume: (id: SoundTrackId, volume: number) => void;
  onMasterVolume: (volume: number) => void;
  onToggleMute: () => void;
  onDisableAll: () => void;
  t: TranslationDict;
}

const ALL_TRACKS: { id: SoundTrackId; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'rain', icon: CloudRain },
  { id: 'wind', icon: Wind },
  { id: 'thunderstorm', icon: CloudLightning },
  { id: 'forest', icon: Trees },
  { id: 'ocean', icon: Waves },
  { id: 'white-noise', icon: Radio },
];

export const SoundMixerModal: React.FC<SoundMixerModalProps> = ({
  open,
  onClose,
  mix,
  onToggleTrack,
  onTrackVolume,
  onMasterVolume,
  onToggleMute,
  onDisableAll,
  t,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.soundMixer}
        className="w-full max-w-md rounded-2xl space-card p-5 shadow-2xl"
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] flex items-center justify-center text-[var(--accent)]">
              <Volume2 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-[15px] font-bold text-[var(--text-primary)]">{t.soundMixer}</h2>
              <p className="text-[11.5px] text-[var(--text-muted)]">{t.offlineReady}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-primary)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Master Volume */}
        <div className="space-inset rounded-xl p-3.5 mb-4">
          <div className="flex items-center justify-between mb-2">
            <label
              htmlFor="master-volume-slider"
              className="text-[12px] font-semibold text-[var(--text-primary)]"
            >
              {t.masterVolume}
            </label>
            <div className="flex items-center gap-2">
              <span className="text-[12px] font-mono-tabular text-[var(--text-secondary)]">
                {mix.muted ? '0%' : `${Math.round(mix.masterVolume * 100)}%`}
              </span>
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={mix.muted ? 'Unmute' : 'Mute'}
                className="p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                {mix.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <input
            id="master-volume-slider"
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={mix.masterVolume}
            onChange={(e) => onMasterVolume(Number(e.target.value))}
            className="w-full space-slider"
          />
        </div>

        {/* 6 Simultaneous Tracks */}
        <div className="flex flex-col gap-2.5">
          {ALL_TRACKS.map(({ id, icon: Icon }) => {
            const state = mix.tracks[id];
            return (
              <div
                key={id}
                className={`flex items-center gap-3 rounded-xl p-2.5 border transition-colors ${
                  state.enabled && !mix.muted
                    ? 'bg-[var(--accent-soft)] border-[var(--accent-border)]'
                    : 'bg-transparent border-[var(--border-subtle)]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onToggleTrack(id)}
                  aria-pressed={state.enabled}
                  aria-label={t.sounds[id]}
                  className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                    state.enabled
                      ? 'bg-[var(--accent)] text-[#090d06]'
                      : 'bg-[var(--bg-inset)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </button>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[12.5px] font-medium text-[var(--text-primary)]">
                      {t.sounds[id]}
                    </span>
                    <span className="text-[11px] font-mono-tabular text-[var(--text-muted)]">
                      {Math.round(state.volume * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    aria-label={`${t.sounds[id]} volume`}
                    value={state.volume}
                    onChange={(e) => onTrackVolume(id, Number(e.target.value))}
                    className="w-full space-slider"
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between mt-4 pt-3 border-t border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={onDisableAll}
            className="text-[12px] font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            {t.off}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-[12.5px] font-semibold bg-[var(--accent)] text-[#090d06] hover:opacity-90 transition-opacity"
          >
            {t.close}
          </button>
        </div>
      </div>
    </div>
  );
};

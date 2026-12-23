import { useEffect, useRef } from 'react';
import type { SoundMixState, SoundTrackId } from '../types/space';

export const SOUND_TRACKS: { id: SoundTrackId; src: string }[] = [
  { id: 'rain', src: '/audio/rain.mp3' },
  { id: 'wind', src: '/audio/wind.mp3' },
  { id: 'thunderstorm', src: '/audio/thunderstorm.mp3' },
  { id: 'forest', src: '/audio/forest.mp3' },
  { id: 'ocean', src: '/audio/ocean.mp3' },
  { id: 'white-noise', src: '/audio/white-noise.mp3' },
];

/**
 * Manages 6 real locally-bundled HTML5 Audio loops playing simultaneously
 * with individual volume sliders and a master volume control.
 */
export function useAmbientAudio(mix: SoundMixState): void {
  const audioMapRef = useRef<Partial<Record<SoundTrackId, HTMLAudioElement>>>({});

  useEffect(() => {
    const map = audioMapRef.current;
    for (const track of SOUND_TRACKS) {
      if (!map[track.id]) {
        const el = new Audio(track.src);
        el.loop = true;
        el.preload = 'none';
        el.volume = 0;
        map[track.id] = el;
      }
    }

    return () => {
      for (const track of SOUND_TRACKS) {
        const el = map[track.id];
        if (el) {
          el.pause();
          el.src = '';
          delete map[track.id];
        }
      }
    };
  }, []);

  useEffect(() => {
    const map = audioMapRef.current;
    for (const track of SOUND_TRACKS) {
      const el = map[track.id];
      if (!el) continue;
      const state = mix.tracks[track.id];
      const targetVol = mix.muted ? 0 : Math.max(0, Math.min(1, mix.masterVolume * state.volume));
      el.volume = targetVol;

      if (state.enabled && !mix.muted && targetVol > 0.001) {
        if (el.paused) {
          el.play().catch(() => {
            // Browser autoplay policy may pause until user gesture
          });
        }
      } else {
        if (!el.paused) {
          el.pause();
        }
      }
    }
  }, [mix]);
}

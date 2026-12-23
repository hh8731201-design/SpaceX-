import { registerPlugin } from '@capacitor/core';
import type { SpaceTimerPlugin } from './definitions';

const SpaceTimer = registerPlugin<SpaceTimerPlugin>('SpaceTimer', {
  web: () => import('./web').then((m) => new m.SpaceTimerWeb()),
});

export * from './definitions';
export { SpaceTimer };

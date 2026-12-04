import type { AppDetection } from './types';

// Messenger is only ever blocked as a whole app, so it needs no section matchers.
export const messenger: AppDetection = {
  appId: 'messenger',
  tabBarViewIds: [],
  sections: {},
};

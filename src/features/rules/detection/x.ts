import type { AppDetection } from './types';

// Captured on the Xiaomi 14T (X, Dec 2026): no view ids on tabs. The selected flag sits on an unlabelled box and the
// tab's name on a child inside it. Top row: "For you" / "Following"; bottom bar: "Home" / "Explore" / "Grok" /
// "Notifications tab" / "Messages".
export const x: AppDetection = {
  appId: 'x',
  tabBarViewIds: [],
  sections: {
    'x.foryou': { selectedTabLabels: ['For you'] },
    'x.following': { selectedTabLabels: ['Following'] },
    'x.explore': { selectedTabLabels: ['Explore'] },
    'x.messages': { selectedTabLabels: ['Messages'] },
  },
};

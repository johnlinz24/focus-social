import type { AppDetection } from './types';

// Tab bar captured on the Xiaomi 14T (Dec 2026): at the TOP of the screen, view ids hidden ("(name removed)"),
// labels "Home, tab 1 of 6", "Reels, tab 2 of 6", "Friends", "Marketplace", "Notifications", "Profile". The native
// matcher compares the part before the comma, and places the cover below a top tab bar.
// TODO(capture): stories and videos inside the feed still use guesses.
export const facebook: AppDetection = {
  appId: 'facebook',
  tabBarViewIds: ['com.facebook.katana:id/tab_bar'],
  sections: {
    'facebook.feed': { selectedTabLabels: ['Home'] },
    'facebook.reels': { selectedTabLabels: ['Video', 'Reels'] },
    'facebook.stories': { contentDescriptions: ['Story viewer'] },
    'facebook.marketplace': { selectedTabLabels: ['Marketplace'] },
  },
};

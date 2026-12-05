import type { AppDetection } from './types';

// Captured on the Xiaomi 14T (TikTok, Dec 2026): view ids are obfuscated, so sections match on selected tab labels.
// Two tab rows: "Friends" / "Following" / "For You" at the top, "Home" / "Shop" / "Inbox" / "Profile" at the
// bottom. The native side covers the space between the rows, so both stay usable.
export const tiktok: AppDetection = {
  appId: 'tiktok',
  tabBarViewIds: [],
  sections: {
    'tiktok.foryou': { selectedTabLabels: ['For You'] },
    'tiktok.following': { selectedTabLabels: ['Following'] },
    'tiktok.friends': { selectedTabLabels: ['Friends'] },
    'tiktok.inbox': { selectedTabLabels: ['Inbox'] },
  },
};

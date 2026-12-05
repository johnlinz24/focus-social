import type { AppDetection } from './types';

// Captured on the Xiaomi 14T (LinkedIn, Dec 2026). Bottom tabs: tab_feed "Home 1 of 5", tab_jobs, tab_relationships,
// tab_notifications, tab_more; the selected tab's label ("Home") is selected too. The Messaging button
// (home_messaging, "messaging") is on the Home screen, so Messaging matches the inbox screen itself, never the button.
// LinkedIn no longer has a Video tab, so linkedin.video has nothing to match until a video screen is captured.
export const linkedin: AppDetection = {
  appId: 'linkedin',
  tabBarViewIds: [],
  sections: {
    'linkedin.feed': { selectedTabLabels: ['Home'] },
    'linkedin.video': { selectedTabLabels: ['Video'] },
    'linkedin.messaging': { viewIds: ['com.linkedin.android:id/conversation_list_container'] },
  },
};

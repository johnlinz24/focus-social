import type { AppDetection } from './types';

// Tab bar captured on the Xiaomi 14T (Dec 2026): feed_tab "Home", clips_tab "Reels", direct_tab "Message",
// search_tab "Search and explore", profile_tab "Profile". Every tab button is on screen on every tab, so sections
// match on the SELECTED tab, never on a tab button's id or label alone.
// TODO(capture): screens opened outside the tab bar (a Reel from the feed, a story, a chat thread) still use
// guessed view ids.
export const instagram: AppDetection = {
  appId: 'instagram',
  tabBarViewIds: ['com.instagram.android:id/tab_bar'],
  sections: {
    'instagram.reels': {
      viewIds: ['com.instagram.android:id/clips_viewer_view_pager'],
      selectedTabLabels: ['Reels'],
    },
    'instagram.feed': {
      selectedTabLabels: ['Home'],
    },
    'instagram.stories': {
      viewIds: ['com.instagram.android:id/reel_viewer_root'],
    },
    'instagram.explore': {
      selectedTabLabels: ['Search and explore'],
    },
    'instagram.messages': {
      viewIds: ['com.instagram.android:id/direct_inbox_container'],
      selectedTabLabels: ['Message'],
    },
  },
};

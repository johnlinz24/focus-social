import type { AppDetection } from './types';

// TODO(capture): placeholder matchers; Task 11 replaces them with ids captured on the phone.
export const instagram: AppDetection = {
  appId: 'instagram',
  tabBarViewIds: ['com.instagram.android:id/tab_bar'],
  sections: {
    'instagram.reels': {
      viewIds: ['com.instagram.android:id/clips_viewer_view_pager'],
      selectedTabLabels: ['Reels'],
    },
    'instagram.feed': {
      viewIds: ['com.instagram.android:id/feed_tab'],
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
      contentDescriptions: ['Messenger', 'Direct'],
    },
  },
};

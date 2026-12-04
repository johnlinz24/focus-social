import type { AppDetection } from './types';

// TODO(capture): placeholder matchers; Task 11 replaces them with ids captured on the phone.
export const tiktok: AppDetection = {
  appId: 'tiktok',
  tabBarViewIds: ['com.zhiliaoapp.musically:id/main_bottom_tab', 'com.ss.android.ugc.trill:id/main_bottom_tab'],
  sections: {
    'tiktok.foryou': { selectedTabLabels: ['For You'] },
    'tiktok.following': { selectedTabLabels: ['Following'] },
    'tiktok.friends': { selectedTabLabels: ['Friends'] },
    'tiktok.inbox': { selectedTabLabels: ['Inbox'] },
  },
};

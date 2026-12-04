import type { AppDetection } from './types';

// TODO(capture): placeholder matchers; Task 11 replaces them with ids captured on the phone.
export const x: AppDetection = {
  appId: 'x',
  tabBarViewIds: ['com.twitter.android:id/bottom_navigation'],
  sections: {
    'x.foryou': { selectedTabLabels: ['For you'] },
    'x.following': { selectedTabLabels: ['Following'] },
    'x.explore': { selectedTabLabels: ['Search and Explore'] },
    'x.messages': { selectedTabLabels: ['Direct Messages'] },
  },
};

import type { AppDetection } from './types';

// TODO(capture): placeholder matchers; Task 11 replaces them with ids captured on the phone.
export const linkedin: AppDetection = {
  appId: 'linkedin',
  tabBarViewIds: ['com.linkedin.android:id/bottom_navigation'],
  sections: {
    'linkedin.feed': { selectedTabLabels: ['Home'] },
    'linkedin.video': { selectedTabLabels: ['Video'] },
    'linkedin.messaging': { contentDescriptions: ['Messaging'] },
  },
};

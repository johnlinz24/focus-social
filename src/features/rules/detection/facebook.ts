import type { AppDetection } from './types';

// TODO(capture): placeholder matchers; Task 11 replaces them with ids captured on the phone.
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

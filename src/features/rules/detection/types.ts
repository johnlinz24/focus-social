import type { AppId, SectionId } from '../catalog';

/** Any one list matching is enough. Lists are compared against the active window's accessibility nodes. */
export interface SectionMatcher {
  viewIds?: string[];
  contentDescriptions?: string[];
  /** Matches only a tab-bar node that is selected. */
  selectedTabLabels?: string[];
}

export interface AppDetection {
  appId: AppId;
  tabBarViewIds: string[];
  sections: Partial<Record<SectionId, SectionMatcher>>;
}

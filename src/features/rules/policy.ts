import { APPS, getSection, type AppId, type SectionId } from './catalog';
import { DETECTION, type SectionMatcher } from './detection';
import type { BlockRule } from './rulesRepo';

/** The JSON contract the native blocker parses (Policy.kt). Field names are fixed. */
export interface BlockerPolicy {
  version: 1;
  apps: { appId: AppId; packages: string[]; tabBarViewIds: string[] }[];
  sections: {
    id: SectionId;
    appId: AppId;
    label: string;
    isMessages: boolean;
    wholeApp: boolean;
    matcher: SectionMatcher | null;
  }[];
  normalBlocks: { sectionId: SectionId; note: string | null }[];
}

/** Focus sets are not part of the policy: they travel with startSession, so a running session is frozen. */
export function compilePolicy(rules: BlockRule[]): BlockerPolicy {
  const detection = new Map(DETECTION.map((d) => [d.appId, d]));
  return {
    version: 1,
    apps: APPS.map((a) => ({
      appId: a.id,
      packages: a.packages,
      tabBarViewIds: detection.get(a.id)?.tabBarViewIds ?? [],
    })),
    sections: APPS.flatMap((a) =>
      a.sections.map((s) => ({
        id: s.id,
        appId: s.appId,
        label: s.label,
        isMessages: s.isMessages,
        wholeApp: s.wholeApp,
        matcher: detection.get(a.id)?.sections[s.id] ?? null,
      }))
    ),
    normalBlocks: rules
      .filter((r) => r.blocked && getSection(r.sectionId))
      .map((r) => ({ sectionId: r.sectionId, note: r.note })),
  };
}

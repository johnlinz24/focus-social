// Public API of the rules feature. Import from '@/features/rules' only.
export { APPS, getSection, sectionName, sectionTitle } from './catalog';
export type { AppDef, AppId, SectionDef, SectionId } from './catalog';
export { DETECTION } from './detection';
export type { AppDetection, SectionMatcher } from './detection';
export { rulesRepo } from './rulesRepo';
export type { BlockRule } from './rulesRepo';
export { compilePolicy } from './policy';
export type { BlockerPolicy } from './policy';
export { RULES_QUERY_KEY, useRules } from './useRules';
export { BlockerBootstrap } from './BlockerBootstrap';
export { RulesScreen } from './RulesScreen';

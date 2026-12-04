// Public API of the focus feature. Import from '@/features/focus' only.
export { BREAK_RANGE, MAX_LAPS, WORK_RANGE, useFocusSets } from './focusSetsStore';
export { FocusScreen } from './FocusScreen';
export { FocusSetSheet } from './FocusSetSheet';
export { describeSet } from './format';
export { phaseAt } from './phase';
export type { FocusSet, Phase, PhaseInfo, SessionSnapshot } from './types';

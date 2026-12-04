import { facebook } from './facebook';
import { instagram } from './instagram';
import { linkedin } from './linkedin';
import { messenger } from './messenger';
import { tiktok } from './tiktok';
import type { AppDetection } from './types';
import { x } from './x';

export type { AppDetection, SectionMatcher } from './types';

export const DETECTION: AppDetection[] = [instagram, tiktok, facebook, messenger, x, linkedin];

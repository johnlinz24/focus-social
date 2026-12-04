import fs from 'fs';
import path from 'path';

import { compilePolicy, type BlockRule } from '@/features/rules';

/**
 * The Kotlin unit tests parse this file. Keeping it equal to compilePolicy's output pins the JSON contract
 * between JS and native. Regenerate with UPDATE_POLICY_FIXTURE=1 npx jest features-rules-policy-fixture.
 */
const FIXTURE = path.join(__dirname, '../modules/focus-blocker/android/src/test/resources/policy.json');

const FIXTURE_RULES: BlockRule[] = [
  { sectionId: 'instagram.reels', blocked: true, note: 'I lose an hour every night.', blockedSince: null },
  { sectionId: 'tiktok.app', blocked: true, note: null, blockedSince: null },
  { sectionId: 'x.foryou', blocked: false, note: 'old', blockedSince: null },
];

describe('policy fixture for the native tests', () => {
  it('matches compilePolicy output', () => {
    const json = JSON.stringify(compilePolicy(FIXTURE_RULES), null, 2) + '\n';
    if (process.env.UPDATE_POLICY_FIXTURE) fs.writeFileSync(FIXTURE, json);
    expect(fs.readFileSync(FIXTURE, 'utf8').replace(/\r\n/g, '\n')).toBe(json);
  });
});

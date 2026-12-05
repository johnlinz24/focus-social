import { APPS, DETECTION, getSection } from '@/features/rules';

const allSections = APPS.flatMap((a) => a.sections);

describe('rules catalog', () => {
  it('every app has a whole-app section first', () => {
    expect(APPS.every((a) => a.sections[0].wholeApp && a.sections[0].id === `${a.id}.app`)).toBe(true);
    expect(allSections.filter((s) => s.wholeApp)).toHaveLength(APPS.length);
  });

  it('messages sections are exactly the five inboxes', () => {
    expect(allSections.filter((s) => s.isMessages).map((s) => s.id)).toEqual([
      'instagram.messages',
      'tiktok.inbox',
      'messenger.app',
      'x.messages',
      'linkedin.messaging',
    ]);
  });

  it('tiktok has both packages', () => {
    expect(APPS.find((a) => a.id === 'tiktok')?.packages).toEqual([
      'com.zhiliaoapp.musically',
      'com.ss.android.ugc.trill',
    ]);
  });

  it('every non-whole-app section has a detection matcher with at least one non-empty list', () => {
    for (const section of allSections.filter((s) => !s.wholeApp)) {
      const detection = DETECTION.find((d) => d.appId === section.appId);
      const matcher = detection?.sections[section.id];
      const lists = [matcher?.viewIds, matcher?.contentDescriptions, matcher?.selectedTabLabels];
      expect({ id: section.id, ok: lists.some((l) => (l?.length ?? 0) > 0) }).toEqual({ id: section.id, ok: true });
    }
  });

  it('every section below the whole app has something to match on', () => {
    // Tab bar ids are optional: most apps hide them, and the cover finds tab rows from the selected tabs instead.
    for (const app of APPS.filter((a) => a.sections.length > 1)) {
      const detection = DETECTION.find((d) => d.appId === app.id);
      for (const section of app.sections.filter((s) => !s.id.endsWith('.app'))) {
        const m = detection?.sections[section.id];
        const lists = [m?.viewIds, m?.contentDescriptions, m?.selectedTabLabels].filter((l) => (l?.length ?? 0) > 0);
        expect([section.id, lists.length > 0]).toEqual([section.id, true]);
      }
    }
  });

  it('section ids are unique and findable', () => {
    const ids = allSections.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(getSection('instagram.reels')?.label).toBe('Reels');
    expect(getSection('instagram.nope')).toBeUndefined();
  });
});

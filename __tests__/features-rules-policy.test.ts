import { APPS, compilePolicy } from '@/features/rules';

describe('compilePolicy', () => {
  it('with no rules lists every app and section and blocks nothing', () => {
    const p = compilePolicy([]);
    expect(p.version).toBe(1);
    expect(p.normalBlocks).toEqual([]);
    expect(p.apps.map((a) => a.appId)).toEqual(['instagram', 'tiktok', 'facebook', 'messenger', 'x', 'linkedin']);
    expect(p.sections.map((s) => s.id)).toEqual(APPS.flatMap((a) => a.sections.map((s) => s.id)));
  });

  it('carries packages, tab bar ids and matchers', () => {
    const p = compilePolicy([]);
    expect(p.apps.find((a) => a.appId === 'tiktok')?.packages).toHaveLength(2);
    expect(p.apps.find((a) => a.appId === 'instagram')?.tabBarViewIds.length).toBeGreaterThan(0);
    expect(p.sections.find((s) => s.id === 'instagram.app')?.matcher).toBeNull();
    expect(p.sections.find((s) => s.id === 'instagram.reels')?.matcher).not.toBeNull();
  });

  it('puts only blocked rules, with their notes, in normalBlocks', () => {
    const p = compilePolicy([
      { sectionId: 'instagram.reels', blocked: true, note: 'sleep', blockedSince: null },
      { sectionId: 'x.foryou', blocked: false, note: 'old note', blockedSince: null },
    ]);
    expect(p.normalBlocks).toEqual([{ sectionId: 'instagram.reels', note: 'sleep' }]);
  });

  it('ignores rules for sections that are no longer in the catalog', () => {
    const p = compilePolicy([{ sectionId: 'instagram.gone', blocked: true, note: null, blockedSince: null }]);
    expect(p.normalBlocks).toEqual([]);
  });

  it('survives a JSON round trip unchanged', () => {
    const p = compilePolicy([{ sectionId: 'tiktok.app', blocked: true, note: null, blockedSince: null }]);
    expect(JSON.parse(JSON.stringify(p))).toEqual(p);
  });
});

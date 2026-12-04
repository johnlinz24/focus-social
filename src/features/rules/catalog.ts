export type AppId = 'instagram' | 'tiktok' | 'facebook' | 'messenger' | 'x' | 'linkedin';

/** `${appId}.${section}`; the whole-app section of every app is `${appId}.app`. */
export type SectionId = `${AppId}.${string}`;

export interface SectionDef {
  id: SectionId;
  appId: AppId;
  label: string;
  isMessages: boolean;
  wholeApp: boolean;
}

export interface AppDef {
  id: AppId;
  label: string;
  packages: string[];
  /** The whole-app section is always first. */
  sections: SectionDef[];
}

type SectionSpec = [key: string, label: string, isMessages?: boolean];

function app(id: AppId, label: string, packages: string[], sections: SectionSpec[], wholeAppIsMessages = false): AppDef {
  return {
    id,
    label,
    packages,
    sections: [
      { id: `${id}.app`, appId: id, label: 'Whole app', isMessages: wholeAppIsMessages, wholeApp: true },
      ...sections.map(([key, sectionLabel, isMessages = false]) => ({
        id: `${id}.${key}` as SectionId,
        appId: id,
        label: sectionLabel,
        isMessages,
        wholeApp: false,
      })),
    ],
  };
}

export const APPS: AppDef[] = [
  app('instagram', 'Instagram', ['com.instagram.android'], [
    ['reels', 'Reels'],
    ['feed', 'Home feed'],
    ['stories', 'Stories'],
    ['explore', 'Explore'],
    ['messages', 'Messages', true],
  ]),
  app('tiktok', 'TikTok', ['com.zhiliaoapp.musically', 'com.ss.android.ugc.trill'], [
    ['foryou', 'For You'],
    ['following', 'Following'],
    ['friends', 'Friends'],
    ['inbox', 'Inbox', true],
  ]),
  app('facebook', 'Facebook', ['com.facebook.katana'], [
    ['feed', 'Feed'],
    ['reels', 'Reels & Video'],
    ['stories', 'Stories'],
    ['marketplace', 'Marketplace'],
  ]),
  app('messenger', 'Messenger', ['com.facebook.orca'], [], true),
  app('x', 'X', ['com.twitter.android'], [
    ['foryou', 'For You'],
    ['following', 'Following'],
    ['explore', 'Explore'],
    ['messages', 'Messages', true],
  ]),
  app('linkedin', 'LinkedIn', ['com.linkedin.android'], [
    ['feed', 'Feed'],
    ['video', 'Video'],
    ['messaging', 'Messaging', true],
  ]),
];

const byId = new Map(APPS.flatMap((a) => a.sections).map((s) => [s.id, s]));

export function getSection(id: SectionId): SectionDef | undefined {
  return byId.get(id);
}

/** "Instagram Reels", or "Instagram" for the whole app. */
export function sectionTitle(id: SectionId): string {
  const s = getSection(id);
  const app = APPS.find((a) => a.id === s?.appId);
  if (!s || !app) return id;
  return s.wholeApp ? app.label : `${app.label} ${s.label}`;
}

/** "Reels", or "Instagram" for the whole app. */
export function sectionName(id: SectionId): string {
  const s = getSection(id);
  if (!s) return id;
  return s.wholeApp ? (APPS.find((a) => a.id === s.appId)?.label ?? id) : s.label;
}

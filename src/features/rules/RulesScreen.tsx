import React, { useState } from 'react';
import { Text, View } from 'react-native';

import { NoteText } from '@/shared/ui/NoteText';
import { PaperSwitch } from '@/shared/ui/PaperSwitch';
import { Banner, Screen } from '@/shared/ui/Screen';
import { showToast } from '@/shared/ui/toastStore';

import { APPS, sectionTitle, type SectionId } from './catalog';
import { NoteSheet } from './NoteSheet';
import { UnblockDialog } from './UnblockDialog';
import { useRules } from './useRules';

type Pending = { kind: 'block' | 'unblock'; id: SectionId } | null;

export function RulesScreen() {
  const { rules, locked, block, unblock } = useRules();
  const [pending, setPending] = useState<Pending>(null);

  const run = (p: Promise<void>) =>
    p.catch((err: Error) => showToast(err.message, 'error')).finally(() => setPending(null));

  return (
    <Screen title="Rules">
      {locked ? <Banner>Rules are locked until the focus session ends.</Banner> : null}
      {APPS.map((app, i) => (
        <View key={app.id}>
          <Text accessibilityRole="header" className={`${i === 0 ? 'mt-1.5' : 'mt-[30px]'} mb-0.5 font-sans-bold text-lg text-app-ink`}>
            {app.label}
          </Text>
          {app.sections.map((s, j) => {
            const r = rules[s.id];
            const on = !!r?.blocked;
            return (
              <View
                key={s.id}
                className={`flex-row items-start gap-4 py-3.5 ${j < app.sections.length - 1 ? 'border-b border-app-hair' : ''}`}>
                <View className="min-w-0 flex-1">
                  <Text className="font-sans-semibold text-base text-app-ink">{s.label}</Text>
                  {on && r?.note ? <NoteText className="mt-0.5">{r.note}</NoteText> : null}
                  {!on && r?.note ? <Text className="text-sm text-app-graphite">Off. Your note is kept.</Text> : null}
                </View>
                <PaperSwitch
                  value={on}
                  disabled={locked}
                  label={`Block ${sectionTitle(s.id)}`}
                  onValueChange={(next) => setPending({ kind: next ? 'block' : 'unblock', id: s.id })}
                />
              </View>
            );
          })}
        </View>
      ))}

      {pending?.kind === 'block' ? (
        <NoteSheet
          sectionId={pending.id}
          initialNote={rules[pending.id]?.note ?? null}
          onClose={() => setPending(null)}
          onBlock={(note) => run(block(pending.id, note))}
        />
      ) : null}
      {pending?.kind === 'unblock' ? (
        <UnblockDialog
          sectionId={pending.id}
          rule={rules[pending.id]}
          onKeep={() => setPending(null)}
          onTurnOff={() => run(unblock(pending.id))}
        />
      ) : null}
    </Screen>
  );
}

import React from 'react';
import { Text } from 'react-native';

/** The owner's own words: the only handwriting in the app, in ballpoint blue. */
export function NoteText({ children, size = 18, className = '' }: { children: string; size?: number; className?: string }) {
  return (
    <Text className={`font-hand text-app-pen ${className}`} style={{ fontSize: size, lineHeight: Math.round(size * 1.35) }}>
      {children}
    </Text>
  );
}

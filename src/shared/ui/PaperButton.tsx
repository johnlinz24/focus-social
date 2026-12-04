import React from 'react';
import { Pressable, Text, type PressableProps } from 'react-native';

type Variant = 'fill' | 'line' | 'text';

const BOX: Record<Variant, string> = {
  fill: 'bg-app-ink',
  line: 'border-[1.5px] border-app-edge',
  text: '',
};

const LABEL: Record<Variant, string> = {
  fill: 'text-app-paper',
  line: 'text-app-ink',
  text: 'text-app-ink',
};

interface Props extends Omit<PressableProps, 'children'> {
  label: string;
  variant?: Variant;
  /** Smaller row button (44 dp) instead of the 52 dp main button. */
  compact?: boolean;
  className?: string;
}

/** The app's one button: pill, bold label, three weights. */
export function PaperButton({ label, variant = 'fill', compact, disabled, className = '', ...rest }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      className={`${compact ? 'h-11 px-[18px]' : 'h-[52px] px-[22px]'} items-center justify-center rounded-full ${BOX[variant]} ${disabled ? 'opacity-40' : 'active:opacity-80'} ${className}`}
      {...rest}>
      <Text className={`font-sans-bold text-base ${LABEL[variant]}`} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

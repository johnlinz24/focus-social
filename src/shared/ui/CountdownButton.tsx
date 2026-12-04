import React, { useEffect, useState } from 'react';

import { PaperButton } from './PaperButton';

interface Props {
  seconds: number;
  label: string;
  onPress(): void;
  variant?: 'fill' | 'line' | 'text';
  className?: string;
}

/** A button that stays disabled, showing "{label} ({n}s)", until its wait has run out. The wait starts on mount. */
export function CountdownButton({ seconds, label, onPress, variant = 'text', className }: Props) {
  const [left, setLeft] = useState(seconds);

  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);

  const ready = left <= 0;
  return (
    <PaperButton
      label={ready ? label : `${label} (${left}s)`}
      variant={variant}
      disabled={!ready}
      onPress={onPress}
      className={className}
      accessibilityHint={ready ? undefined : `Available in ${left} seconds`}
    />
  );
}

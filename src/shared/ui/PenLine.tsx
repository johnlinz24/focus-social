import React, { useEffect } from 'react';
import Animated, { Easing, useAnimatedProps, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import palette from '@/shared/theme/palette';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const LENGTH = 310; // a little over the path's real length, so the dash fully hides it

/**
 * The signature move: a ballpoint underline that draws itself across [durationMs], under the owner's note, while a
 * countdown runs. Starts on mount; drawn at once when reduce motion is on.
 */
export function PenLine({ durationMs }: { durationMs: number }) {
  const reduce = useReducedMotion();
  const offset = useSharedValue(reduce ? 0 : LENGTH);

  useEffect(() => {
    if (reduce) return;
    offset.value = withTiming(0, { duration: durationMs, easing: Easing.linear });
  }, [durationMs, offset, reduce]);

  const props = useAnimatedProps(() => ({ strokeDashoffset: offset.value }));

  return (
    <Svg width="100%" height={14} viewBox="0 0 300 14" preserveAspectRatio="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <AnimatedPath
        d="M2 8 C 60 4, 120 11, 180 7 S 270 5, 298 8"
        fill="none"
        stroke={palette.pen}
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeDasharray={[LENGTH, LENGTH]}
        animatedProps={props}
      />
    </Svg>
  );
}

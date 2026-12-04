import { BottomTabBarButtonProps } from 'expo-router/js-tabs';
import { PlatformPressable } from 'expo-router/react-navigation';
import { Platform } from 'react-native';

export function HapticTab(props: BottomTabBarButtonProps) {
  return (
    <PlatformPressable
      {...props}
      onPressIn={(ev) => {
        if (Platform.OS === 'ios') {
          // Dynamically import haptics only on native iOS
          void import('expo-haptics').then((Haptics) => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          });
        }
        props.onPressIn?.(ev);
      }}
    />
  );
}

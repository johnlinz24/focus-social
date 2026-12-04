import React, { useEffect, useState } from "react";
import {
  Animated,
  Easing,
  Modal,
  useWindowDimensions,
  View,
} from "react-native";

interface SlideUpModalProps {
  visible: boolean;
  onRequestClose?: () => void;
  children: React.ReactNode;
}

/**
 * Modal where the dark backdrop fades in place and only the content slides up,
 * unlike the native `slide` animation that drags the backdrop along with it.
 * Children render full-screen; they should lay out the sheet (e.g. `justify-end`)
 * and must not draw their own backdrop colour.
 */
export function SlideUpModal({
  visible,
  onRequestClose,
  children,
}: SlideUpModalProps) {
  const { height } = useWindowDimensions();
  const [mounted, setMounted] = useState(visible);
  const [progress] = useState(() => new Animated.Value(visible ? 1 : 0));

  if (visible && !mounted) setMounted(true);

  useEffect(() => {
    Animated.timing(progress, {
      toValue: visible ? 1 : 0,
      duration: visible ? 260 : 200,
      easing: visible ? Easing.out(Easing.cubic) : Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished && !visible) setMounted(false);
    });
  }, [visible, progress]);

  return (
    <Modal
      visible={mounted}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="none"
      onRequestClose={onRequestClose}
    >
      <View style={{ flex: 1 }}>
        <Animated.View
          pointerEvents="none"
          style={{
            position: "absolute",
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            backgroundColor: "rgba(0,0,0,0.5)",
            opacity: progress,
          }}
        />
        <Animated.View
          style={{
            flex: 1,
            transform: [
              {
                translateY: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [height, 0],
                }),
              },
            ],
          }}
        >
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
}

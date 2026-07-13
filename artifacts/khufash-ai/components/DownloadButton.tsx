import React, { useEffect } from 'react';
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useColors } from '@/hooks/useColors';

interface DownloadButtonProps {
  onPress: () => void;
  isActive: boolean;
  isBusy: boolean;
  disabled: boolean;
  testID?: string;
}

export function DownloadButton({
  onPress,
  isActive,
  isBusy,
  disabled,
  testID,
}: DownloadButtonProps) {
  const colors = useColors();
  const pulse = useSharedValue(0);
  const pressScale = useSharedValue(1);

  useEffect(() => {
    if (isActive) {
      pulse.value = withRepeat(
        withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.ease) }),
        -1,
        true,
      );
    } else {
      pulse.value = withTiming(0, { duration: 200 });
    }
  }, [isActive, pulse]);

  const glowStyle = useAnimatedStyle(() => ({
    opacity: 0.35 + pulse.value * 0.45,
    transform: [{ scale: 1 + pulse.value * 0.12 }],
  }));

  const pressStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pressScale.value }],
  }));

  const handlePressIn = () => {
    pressScale.value = withTiming(0.94, { duration: 90 });
  };
  const handlePressOut = () => {
    pressScale.value = withTiming(1, { duration: 120 });
  };
  const handlePress = () => {
    if (disabled || isBusy) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    onPress();
  };

  return (
    <Pressable
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled || isBusy}
      testID={testID}
      style={styles.wrapper}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          styles.glow,
          glowStyle,
          { backgroundColor: colors.primary, shadowColor: colors.primary },
        ]}
      />
      <Animated.View
        style={[
          styles.button,
          pressStyle,
          {
            backgroundColor: disabled ? colors.muted : colors.primary,
            shadowColor: colors.primary,
          },
        ]}
      >
        {isBusy ? (
          <ActivityIndicator color={colors.primaryForeground} />
        ) : (
          <Feather
            name="arrow-down-circle"
            size={26}
            color={disabled ? colors.mutedForeground : colors.primaryForeground}
          />
        )}
      </Animated.View>
    </Pressable>
  );
}

const SIZE = 64;

const styles = StyleSheet.create({
  wrapper: {
    width: SIZE,
    height: SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glow: {
    position: 'absolute',
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    shadowOpacity: 0.9,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 0 },
  },
  button: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.5,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
});

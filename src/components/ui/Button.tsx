import React from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { colors, fontSize, fontWeight, radii, spacing } from '@/theme';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success' | 'accent';
type Size = 'sm' | 'md' | 'lg';

interface Props {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  size?: Size;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  disabled?: boolean;
  style?: ViewStyle;
  fullWidth?: boolean;
  testID?: string;
}

const VARIANT_BG: Record<Variant, string> = {
  primary: colors.primary,
  secondary: colors.bgSurface,
  ghost: 'transparent',
  danger: colors.danger,
  success: colors.success,
  accent: colors.accent,
};

const VARIANT_FG: Record<Variant, string> = {
  primary: '#0B1722',
  secondary: colors.text,
  ghost: colors.text,
  danger: '#1A0606',
  success: '#062017',
  accent: '#1F1500',
};

const SIZE_PADDING: Record<Size, { v: number; h: number; f: number }> = {
  sm: { v: 6, h: 12, f: fontSize.sm },
  md: { v: 10, h: 16, f: fontSize.md },
  lg: { v: 14, h: 20, f: fontSize.lg },
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  leading,
  trailing,
  disabled,
  style,
  fullWidth,
  testID,
}: Props) {
  const sz = SIZE_PADDING[size];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      testID={testID}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: VARIANT_BG[variant],
          paddingVertical: sz.v,
          paddingHorizontal: sz.h,
          opacity: disabled ? 0.4 : pressed ? 0.85 : 1,
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
          borderColor:
            variant === 'secondary' || variant === 'ghost'
              ? colors.border
              : 'transparent',
        },
        style,
      ]}
    >
      {leading ? <View style={styles.adornment}>{leading}</View> : null}
      <Text
        style={{
          color: VARIANT_FG[variant],
          fontSize: sz.f,
          fontWeight: fontWeight.semibold,
        }}
        numberOfLines={1}
      >
        {label}
      </Text>
      {trailing ? <View style={styles.adornment}>{trailing}</View> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  adornment: {
    marginHorizontal: 2,
  },
});
